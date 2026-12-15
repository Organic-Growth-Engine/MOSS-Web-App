/**
 * Gateway mode's storage. The gateway publishes but keeps nothing, so posts and linked media are
 * saved in this browser. Everything else (members, folders…) still comes from the sample data.
 */
import type { MediaAsset, Post } from "@/lib/api/types"

const KEY = "origin.gateway.v1"
type Saved = { posts: Post[]; media: MediaAsset[] }

/** Media added by web address. Only these can be published: the platforms download media themselves. */
const LINKED = "med_link_"
export const linkedMediaId = () => `${LINKED}${crypto.randomUUID().slice(0, 8)}`
export const isLinkedMedia = (media: { id: string }) => media.id.startsWith(LINKED)

export function loadSaved(): Saved {
  const empty: Saved = { posts: [], media: [] }
  if (typeof window === "undefined") return empty
  try {
    const saved: Saved = { ...empty, ...JSON.parse(window.localStorage.getItem(KEY) ?? "{}") }
    saved.posts.forEach(settleInterrupted)
    return saved
  } catch {
    return empty
  }
}

export function save({ posts, media }: Saved) {
  try {
    const saved: Saved = {
      // Previews of uploaded files are blob: addresses, which stop working after a reload.
      posts: posts.map((p) => ({
        ...p,
        media: p.media.map((m) => (m.thumbnailUrl?.startsWith("blob:") ? { ...m, thumbnailUrl: null } : m)),
      })),
      media: media.filter(isLinkedMedia),
    }
    window.localStorage.setItem(KEY, JSON.stringify(saved))
  } catch {
    // Storage is full or blocked: posts then last until the page is reloaded.
  }
}

/** The page closed while publishing, so the result never arrived. */
function settleInterrupted(post: Post) {
  if (post.status !== "publishing") return
  for (const d of post.destinations) {
    if (d.status !== "publishing") continue
    d.status = "failed"
    d.error = {
      code: "unknown_result",
      title: "No confirmation received",
      detail: "The page closed while this was publishing. It may be live, so check the platform before retrying.",
    }
  }
  const live = post.destinations.filter((d) => d.status === "published").length
  post.status = live === post.destinations.length ? "published" : live ? "partially_published" : "failed"
}
