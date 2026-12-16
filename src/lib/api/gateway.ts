/**
 * Client for the End-Services posting gateway (FastAPI, port 8000 — see its /docs).
 * Requests go through the /gateway proxy in next.config.ts, because the gateway sends no CORS headers.
 *
 * Each platform publishes through its own documented route, /post/{platform}. /metadata/post isn't used:
 * it answers 422 ("Atleast one of the platform data should be supplied") to valid posts.
 */
import { apiConfig } from "@/lib/api/config"
import { ApiError } from "@/lib/api/errors"
import type { Platform } from "@/lib/api/types"

export type GatewayPlatform = Extract<Platform, "instagram" | "facebook" | "x">
export const GATEWAY_PLATFORMS: GatewayPlatform[] = ["instagram", "facebook", "x"]
export const isGatewayPlatform = (p: Platform): p is GatewayPlatform => (GATEWAY_PLATFORMS as Platform[]).includes(p)

// ── Request bodies (the gateway's OpenAPI schemas) ──────────────────────

export type XPost = {
  text: string
  media: { type: "image" | "gif" | "video"; url: string; alt_text: string }[]
  made_with_ai: boolean
  paid_partnership: boolean
  thread: { text?: string; media: XPost["media"][number] | null }[]
  allow_url: boolean
}
export type InstagramPost = {
  caption: string
  location_id: string
  collaborators: string[]
  media: (
    | { type: "IMAGE"; url: string; alt_text: string; user_tags: [] }
    | { type: "VIDEO"; url: string; thumb_offset: number; user_tags: [] }
  )[]
}
export type FacebookPost = {
  message: string
  link: string | null
  place_id: string | null
  media: (
    | { type: "IMAGE"; url: string; alt_text: string }
    | { type: "REELS"; url: string; title: string; description: string; is_ai_generated: boolean }
  )[]
}
/** One platform per request, so each destination gets its own result. */
export type GatewayPost =
  | { platform: "x"; data: XPost }
  | { platform: "instagram"; data: InstagramPost }
  | { platform: "facebook"; data: FacebookPost }

export type MetadataRequest = {
  data: { title: string; description: string; media_type: "image" | "video"; media_url: string }
  platforms: GatewayPlatform[]
}
/** The AI-written text per platform. A platform is missing when the model left its text out. */
export type GeneratedMetadata = Partial<Record<GatewayPlatform, string>>
/** The field that holds the text in each platform's post shape. */
const TEXT_FIELD: Record<GatewayPlatform, string> = { instagram: "caption", facebook: "message", x: "text" }

// ── Responses ───────────────────────────────────────────────────────────

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null

/**
 * Some gateway errors are returned as a serialized httpx response with HTTP status 200, and the
 * real body as a string in `_content`. Turns those back into the body they carry.
 */
export function unwrap(value: unknown): unknown {
  if (!isObject(value) || typeof value.status_code !== "number" || typeof value._content !== "string") return value
  try {
    return JSON.parse(value._content)
  } catch {
    return { status: "fail", error: value._content }
  }
}

/**
 * True when the gateway handed a Facebook post to its Instagram service, which refuses the Facebook-only
 * fields. Its validation would otherwise read as if this app had sent the wrong parameters.
 */
export function isMisroutedFacebookPost(body: unknown) {
  return (
    isObject(body) &&
    Array.isArray(body.detail) &&
    body.detail.some((e) => isObject(e) && e.type === "extra_forbidden" && Array.isArray(e.loc) && e.loc.includes("message"))
  )
}

/** The readable part of a gateway or platform error: text, or FastAPI's validation list. */
export function explain(body: unknown): string | undefined {
  if (!isObject(body)) return undefined
  const reason = body.error ?? body.detail ?? body.message
  if (typeof reason === "string") return reason.slice(0, 500)
  if (Array.isArray(reason))
    return reason.map((e) => (isObject(e) && typeof e.msg === "string" ? e.msg : String(e))).join("; ").slice(0, 500)
  if (isObject(reason)) return explain(reason)
  return undefined
}

const internal = (message: string, status = 500) => new ApiError({ status, code: "INTERNAL", message })

async function call(method: "GET" | "POST", path: string, body?: unknown, timeoutMs = apiConfig.timeoutMs) {
  let response: Response
  let text: string
  try {
    response = await fetch(`/gateway${path}`, {
      method,
      headers: {
        // Free ngrok addresses answer browsers with a warning page unless this is set.
        "ngrok-skip-browser-warning": "1",
        ...(body !== undefined && { "Content-Type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
    text = await response.text()
  } catch (cause) {
    const timedOut = cause instanceof DOMException && cause.name === "TimeoutError"
    throw new ApiError({
      status: 0,
      code: timedOut ? "TIMEOUT" : "NETWORK_ERROR",
      message: timedOut ? "The posting gateway took too long to answer." : "Can't reach the posting gateway.",
    })
  }
  let payload: unknown
  try {
    payload = JSON.parse(text)
  } catch {
    payload = undefined // FastAPI and the proxy answer crashes with plain text
  }
  payload = unwrap(payload)
  if (!response.ok) throw internal(explain(payload) ?? "The posting gateway isn't answering. Check that it's running.", response.status)
  return payload
}

// ── Endpoints ───────────────────────────────────────────────────────────

export const gateway = {
  /** GET /platform — the platforms this gateway supports. */
  async platforms(): Promise<GatewayPlatform[]> {
    const names = await call("GET", "/platform")
    if (!Array.isArray(names)) throw internal("The posting gateway sent an unexpected answer.")
    const supported = names.map((n) => String(n).toLowerCase())
    return GATEWAY_PLATFORMS.filter((p) => supported.includes(p))
  },

  /** GET /health/{platform} — whether the service that posts to the platform is running. */
  async isHealthy(platform: GatewayPlatform): Promise<boolean> {
    try {
      const body = await call("GET", `/health/${platform}`, undefined, 8_000)
      return isObject(body) && body.status === "ok"
    } catch {
      return false
    }
  },

  /** POST /metadata/gen — runs a local model once per platform, so it can be slow. */
  async generate(request: MetadataRequest): Promise<GeneratedMetadata> {
    const body = await call("POST", "/metadata/gen", request, 180_000)
    if (!isObject(body) || body.status === "fail") throw internal(explain(body) ?? "The AI couldn't write this. Please try again.")
    // The gateway can return results under the wrong platform's name, so go by each result's shape.
    const results = Object.values(body).filter(isObject)
    const written: GeneratedMetadata = {}
    for (const platform of request.platforms) {
      const text = results.map((r) => r[TEXT_FIELD[platform]]).find((t) => typeof t === "string" && t.trim())
      if (typeof text === "string") written[platform] = text.trim()
    }
    return written
  },

  /**
   * Publishes for real. Resolves with the platform's answer. A thrown 4xx means the gateway refused
   * the request; any other error means no answer came, so the post may or may not be live.
   */
  async publish(post: GatewayPost): Promise<{ ok: boolean; body: unknown }> {
    const body = await call("POST", `/post/${post.platform}`, post.data, 180_000)
    if (!isObject(body)) throw internal("The posting gateway sent an unexpected answer.")
    return { ok: body.status === "success", body }
  },
}
