/** Adds media by web address, because the gateway has no uploads and platforms fetch media by URL. */
import { linkedMediaId, save } from "@/lib/api/gateway-mode/store"
import { workspaceFor } from "@/lib/api/mocks/db"
import { fail } from "@/lib/api/mocks/util"
import type { MediaAsset, MediaFormat } from "@/lib/api/types"

const invalid = (message: string) => fail("VALIDATION_FAILED", "Some fields need attention.", [{ field: "url", message }])
const formats: Record<string, MediaFormat> = { jpg: "jpg", jpeg: "jpg", png: "png", webp: "webp", mp4: "mp4", mov: "mov" }
const mimeTypes: Record<MediaFormat, string> = {
  jpg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4", mov: "video/quicktime",
}

type Details = { width: number; height: number; durationSeconds: number | null }

/** Loads the file like any web page would, which also proves the address works. */
function inspect(url: string, video: boolean): Promise<Details | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(null), 15_000)
    const done = (details: Details | null) => {
      clearTimeout(timer)
      resolve(details)
    }
    if (video) {
      const el = document.createElement("video")
      el.preload = "metadata"
      el.onloadedmetadata = () => done({ width: el.videoWidth, height: el.videoHeight, durationSeconds: Math.round(el.duration) })
      el.onerror = () => done(null)
      el.src = url
    } else {
      const el = new Image()
      el.onload = () => done({ width: el.naturalWidth, height: el.naturalHeight, durationSeconds: null })
      el.onerror = () => done(null)
      el.src = url
    }
  })
}

export async function addMediaFromLink(workspaceId: string, address: string): Promise<MediaAsset> {
  const { data, user } = await workspaceFor(workspaceId, "editor")
  const url = URL.parse(address.trim())
  if (!url || url.protocol !== "https:" || !url.hostname.includes(".")) return invalid("Enter a public https:// address.")
  const name = decodeURIComponentSafe(url.pathname.split("/").pop() || url.hostname)
  const extension = /\.(\w+)$/.exec(name)?.[1].toLowerCase() ?? ""
  if (extension === "gif") return invalid("GIFs aren't supported yet. Use an image or a video.")
  const format = formats[extension] ?? "jpg"
  const video = format === "mp4" || format === "mov"
  const details = await inspect(url.href, video)
  if (!details) return invalid(`We couldn't load ${video ? "a video" : "an image"} from that address.`)
  const asset: MediaAsset = {
    id: linkedMediaId(),
    name,
    kind: video ? "video" : "image",
    format,
    mimeType: mimeTypes[format],
    sizeBytes: 0,
    ...details,
    folderId: null,
    url: url.href,
    thumbnailUrl: video ? null : url.href,
    status: "ready",
    usage: { scheduledPostCount: 0, postIds: [] },
    createdBy: { userId: user.id, name: user.name },
    createdAt: new Date().toISOString(),
  }
  data.media.unshift(asset)
  save(data)
  return structuredClone(asset)
}

function decodeURIComponentSafe(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}
