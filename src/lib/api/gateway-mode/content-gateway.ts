/**
 * content-service in gateway mode: publishing and AI captions are real, and posts are kept in this
 * browser (see store.ts). Filtering, editing and exports reuse the in-memory service.
 */
import { apiConfig } from "@/lib/api/config"
import { ApiError } from "@/lib/api/errors"
import {
  explain,
  gateway,
  isGatewayPlatform,
  isMisroutedFacebookPost,
  type FacebookPost,
  type GatewayPlatform,
  type GatewayPost,
  type InstagramPost,
} from "@/lib/api/gateway"
import { syncAccounts } from "@/lib/api/gateway-mode/accounts-gateway"
import { isLinkedMedia, save } from "@/lib/api/gateway-mode/store"
import { contentMock, finishPublishing, rollUp } from "@/lib/api/mocks/content-mock"
import { workspaceFor, type WorkspaceData } from "@/lib/api/mocks/db"
import { fail, respond } from "@/lib/api/mocks/util"
import type { ContentService } from "@/lib/api/services/content-service"
import type { Destination, MediaAsset, Platform, Post, PostMetadata } from "@/lib/api/types"
import { platformMeta } from "@/config/platforms"

const nameOf = (p: Platform) => platformMeta[p].name
const invalid = (field: string, message: string) =>
  fail("VALIDATION_FAILED", "Some fields need attention.", [{ field, message }])

/** Runs an operation that changes posts, then saves them. */
async function saving<T>(workspaceId: string, operation: Promise<T>): Promise<T> {
  const result = await operation
  save((await workspaceFor(workspaceId)).data)
  return result
}

/** Posts can only be addressed to accounts that are loaded, which a fresh page hasn't done yet. */
async function ensureAccounts(workspaceId: string) {
  if (!(await workspaceFor(workspaceId)).data.accounts.length) await syncAccounts(workspaceId)
}

// ── Publishing ──────────────────────────────────────────────────────────

function mediaOf(data: WorkspaceData, post: Post): MediaAsset[] {
  return post.media.flatMap((ref) => data.media.find((m) => m.id === ref.id) ?? [])
}

/** The caption for one destination. Facebook has its own link field, but only on posts without media. */
function textFor(post: Post, d: Destination) {
  const text = (d.captionOverride ?? post.caption).trim()
  const separate = d.platform === "facebook" && !post.media.length
  return post.link && !separate && !text.includes(post.link) ? `${text}\n\n${post.link}`.trim() : text
}

/** What is certain to fail, as a message, so nothing is posted anywhere before it's fixed. */
function problemWith(data: WorkspaceData, post: Post, d: Destination): [field: string, message: string] | null {
  const name = nameOf(d.platform)
  const videos = post.media.filter((m) => m.kind === "video").length
  if (!isGatewayPlatform(d.platform)) return ["destinations", `The posting gateway can't publish to ${name}.`]
  if (!post.media.every(isLinkedMedia) || mediaOf(data, post).length !== post.media.length)
    return ["mediaIds", "Platforms download media from the web. Remove uploaded files and add them from a public link instead."]
  if (!textFor(post, d) && !post.media.length && !post.link) return ["caption", "Write a caption or add media first."]
  if (d.platform === "instagram") {
    if (!post.media.length) return ["mediaIds", "Instagram posts need at least one image."]
    // The gateway always sends `collaborators`, which Instagram's service refuses on a single video.
    if (videos && post.media.length === 1) return ["mediaIds", "The posting gateway can't publish a single video to Instagram yet."]
  }
  if (d.platform === "facebook" && videos && post.media.length > 1)
    return ["mediaIds", "Facebook takes either one video or several images."]
  if (d.platform === "x") {
    if (videos ? post.media.length > 1 : post.media.length > 4) return ["mediaIds", "X takes either one video or up to 4 images."]
    if (!apiConfig.xAllowLinks && /https?:\/\//i.test(textFor(post, d)))
      return ["link", "X charges more for posts with links. Remove the link for X, or set NEXT_PUBLIC_X_ALLOW_LINKS=true."]
  }
  return null
}

function payloadFor(data: WorkspaceData, post: Post, d: Destination): GatewayPost {
  const media = mediaOf(data, post)
  const text = textFor(post, d)
  switch (d.platform as GatewayPlatform) {
    case "x":
      return {
        platform: "x",
        data: {
          text,
          media: media.map((m) => ({ type: m.kind, url: m.url, alt_text: m.name })),
          made_with_ai: false,
          paid_partnership: false,
          thread: [],
          allow_url: apiConfig.xAllowLinks,
        },
      }
    case "instagram":
      return {
        platform: "instagram",
        data: {
          caption: text,
          location_id: "",
          collaborators: [],
          media: media.map((m): InstagramPost["media"][number] =>
            m.kind === "video"
              ? { type: "VIDEO", url: m.url, thumb_offset: 0, user_tags: [] }
              : { type: "IMAGE", url: m.url, alt_text: m.name, user_tags: [] }
          ),
        },
      }
    case "facebook":
      return {
        platform: "facebook",
        data: {
          message: text,
          link: media.length ? null : (post.link ?? null),
          place_id: null,
          media: media.map((m): FacebookPost["media"][number] =>
            m.kind === "video"
              ? { type: "REELS", url: m.url, title: "", description: text, is_ai_generated: false }
              : { type: "IMAGE", url: m.url, alt_text: m.name }
          ),
        },
      }
  }
}

/** The post's public address, where the platform's answer contains enough to build it. */
function liveUrl(platform: Platform, body: unknown): string | null {
  const { posts, post_ids, permalink } = body as { posts?: { id?: string }[]; post_ids?: string[]; permalink?: unknown }
  if (platform === "x" && posts?.[0]?.id) return `https://x.com/i/status/${posts[0].id}`
  if (platform === "facebook" && post_ids?.[0]) return `https://www.facebook.com/${post_ids[0]}`
  // Instagram's media ids aren't part of a post's address, so its service has to look the address up.
  if (platform === "instagram" && typeof permalink === "string" && permalink.startsWith("https://www.instagram.com/")) return permalink
  return null
}

async function publishTo(data: WorkspaceData, post: Post, d: Destination) {
  const name = nameOf(d.platform)
  const failed = (code: string, title: string, detail: string) =>
    Object.assign(d, { status: "failed", error: { code, title, detail } })

  if (!(await gateway.isHealthy(d.platform as GatewayPlatform)))
    return failed("service_offline", `${name} is offline`, `The ${name} service in End-Services isn't running. Nothing was posted.`)
  try {
    const { ok, body } = await gateway.publish(payloadFor(data, post, d))
    if (!ok && d.platform === "facebook" && isMisroutedFacebookPost(body))
      return failed("misrouted", "The server sent this to the wrong service", "The gateway's /post/facebook route passes posts to its Instagram service, which refused it. Nothing was posted. This has to be fixed on the server.")
    if (!ok) return failed("rejected", `${name} didn't publish this`, explain(body) ?? "No reason was given.")
    Object.assign(d, { status: "published", publishedAt: new Date().toISOString(), externalUrl: liveUrl(d.platform, body), error: null })
  } catch (error) {
    if (error instanceof ApiError && error.status >= 400 && error.status < 500)
      return failed("rejected", `The posting gateway refused this ${name} post`, `${error.message} Nothing was posted.`)
    // The gateway gives up on slow platforms after a few seconds, while the post can still go through.
    failed("unknown_result", "No confirmation received", `It may be live, so check ${name} before retrying.`)
  }
}

/** Publishes in the background, one destination at a time. Never retried: that could post twice. */
async function publishAll(data: WorkspaceData, post: Post, destinations: Destination[]) {
  for (const d of destinations) {
    await publishTo(data, post, d)
    save(data)
  }
  finishPublishing(data, post)
  save(data)
}

// ── AI ──────────────────────────────────────────────────────────────────

async function generate(caption: string, title: string | undefined, platforms: GatewayPlatform[]): Promise<PostMetadata[]> {
  const result = await gateway.generate({
    // The gateway requires a title and a media address, but only passes them to the model as text.
    data: { title: title?.trim() || caption.trim().slice(0, 60), description: caption, media_type: "image", media_url: "https://example.com/" },
    platforms,
  })
  return platforms.flatMap((platform) => {
    const text = result[platform]
    return text ? [{ platform, caption: text, title: title || caption.slice(0, 60) }] : []
  })
}

const emptyAnswer = () => new ApiError({ status: 500, code: "INTERNAL", message: "The AI didn't write anything. Please try again." })

// ── Service ─────────────────────────────────────────────────────────────

export const contentGateway: ContentService = {
  ...contentMock,

  /** Counts connected platforms, so the accounts have to be loaded first. */
  getPublishingStats: async (id, range) => {
    await ensureAccounts(id)
    return contentMock.getPublishingStats(id, range)
  },
  createPost: async (id, body) => {
    await ensureAccounts(id)
    return saving(id, contentMock.createPost(id, body))
  },
  updatePost: async (id, postId, body) => {
    await ensureAccounts(id)
    return saving(id, contentMock.updatePost(id, postId, body))
  },
  deletePost: (id, postId) => saving(id, contentMock.deletePost(id, postId)),
  duplicatePost: (id, postId) => saving(id, contentMock.duplicatePost(id, postId)),
  schedulePost: () => fail("INVALID_STATE", "The posting gateway can't schedule posts yet. Publish now, or save a draft."),

  async publishPost(id, postId) {
    const { data } = await workspaceFor(id, "editor")
    const post = data.posts.find((p) => p.id === postId)
    if (!post) return fail("NOT_FOUND", "Post not found.")
    if (post.status !== "draft") return fail("INVALID_STATE", "This post was already published.")
    if (!post.destinations.length) return invalid("destinations", "Choose at least one destination.")
    for (const d of post.destinations) {
      const problem = problemWith(data, post, d)
      if (problem) return invalid(...problem)
    }
    const at = new Date().toISOString()
    Object.assign(post, { status: "publishing", publishAt: at, updatedAt: at })
    post.destinations.forEach((d) => (d.status = "publishing"))
    save(data)
    void publishAll(data, post, post.destinations)
    return respond(post)
  },

  async retryDestination(id, postId, destinationId) {
    const { data } = await workspaceFor(id, "editor")
    const post = data.posts.find((p) => p.id === postId)
    const destination = post?.destinations.find((d) => d.id === destinationId)
    if (!post || !destination) return fail("NOT_FOUND", "Destination not found.")
    if (post.status === "publishing") return fail("INVALID_STATE", "This post is still publishing.")
    if (destination.status !== "failed") return fail("INVALID_STATE", "Only failed destinations can be retried.")
    const problem = problemWith(data, post, destination)
    if (problem) return invalid(...problem)
    Object.assign(destination, { status: "publishing", error: null })
    rollUp(post)
    save(data)
    void publishAll(data, post, [destination])
    return respond(post)
  },

  async generateMetadata(id, { caption, title, platforms }) {
    await workspaceFor(id, "editor")
    if (!caption.trim()) return invalid("caption", "Write a caption first.")
    const supported = platforms.filter(isGatewayPlatform)
    if (!supported.length) return invalid("platforms", "Choose Instagram, Facebook or X first.")
    const data = await generate(caption, title, supported)
    if (!data.length) throw emptyAnswer()
    return { data }
  },

  /** The gateway has no hashtag endpoint, so this takes them from a generated caption. */
  async suggestHashtags(id, { caption, platforms }) {
    await workspaceFor(id, "editor")
    if (!caption.trim()) return invalid("caption", "Write a caption first.")
    const [written] = await generate(caption, undefined, [platforms?.find(isGatewayPlatform) ?? "instagram"])
    const hashtags = [...new Set(written?.caption.match(/#[\p{L}\p{N}_]+/gu) ?? [])]
    if (!hashtags.length) throw emptyAnswer()
    return { hashtags }
  },
}
