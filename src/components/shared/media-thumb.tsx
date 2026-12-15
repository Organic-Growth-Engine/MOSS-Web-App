import { Image as ImageIcon, Play } from "lucide-react"

import type { MediaRef } from "@/lib/api/types"
import { formatDuration } from "@/lib/format"
import { cn } from "@/lib/utils"

const tints = [
  "from-[#fde9d7] to-[#f8d3b0] text-[#8a5526]",
  "from-[#ffe9a8] to-[#fbd35c] text-[#6d5200]",
  "from-[#e9e2fa] to-[#d3c4f3] text-[#553a94]",
  "from-[#e2ebe0] to-[#bfd2bd] text-[#3c5c3b]",
  "from-[#3a3634] to-[#1c1918] text-[#d8c9bb]",
]

/** Stable tint per asset, so the same file looks the same on every screen. */
const tintFor = (id: string) => tints[[...id].reduce((n, c) => n + c.charCodeAt(0), 0) % tints.length]

/** An asset's thumbnail, or a tinted placeholder when the API has none for it. */
export function MediaThumb({
  asset,
  className,
  iconClassName,
  showDuration = true,
}: {
  asset: Pick<MediaRef, "id" | "name" | "kind" | "thumbnailUrl" | "durationSeconds">
  className?: string
  iconClassName?: string
  showDuration?: boolean
}) {
  const Icon = asset.kind === "video" ? Play : ImageIcon
  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-xl bg-gradient-to-br",
        tintFor(asset.id),
        className
      )}
    >
      {asset.thumbnailUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={asset.thumbnailUrl} alt={asset.name} className="absolute inset-0 size-full object-cover" />
      ) : (
        <Icon className={cn("size-7 opacity-70", iconClassName)} strokeWidth={1.4} aria-hidden />
      )}
      {showDuration && asset.kind === "video" && (
        <span className="absolute right-2 bottom-2 rounded-md bg-black/70 px-1.5 py-0.5 text-[11px] font-medium text-white tabular-nums">
          {formatDuration(asset.durationSeconds)}
        </span>
      )}
    </div>
  )
}
