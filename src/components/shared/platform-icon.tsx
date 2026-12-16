import { cn } from "@/lib/utils"
import { platformMeta, type PlatformId } from "@/config/platforms"

export { platformMeta }

type IconProps = { className?: string; strokeWidth?: number }

const paths: Record<PlatformId, (p: { sw: number }) => React.ReactNode> = {
  instagram: ({ sw }) => (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" strokeWidth={sw} />
      <circle cx="12" cy="12" r="3.75" strokeWidth={sw} />
      <circle cx="17.2" cy="6.8" r="1.1" fill="currentColor" stroke="none" />
    </>
  ),
  linkedin: () => (
    <path
      fill="currentColor"
      stroke="none"
      d="M6.94 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0zM7 8.48H3V21h4zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91z"
    />
  ),
  facebook: () => (
    <path
      fill="currentColor"
      stroke="none"
      d="M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14C17.17 2.1 15.94 2 14.64 2 11.93 2 10 3.66 10 6.7v2.8H7v4h3V22h4z"
    />
  ),
  x: () => (
    <path
      fill="currentColor"
      stroke="none"
      transform="translate(1.8 1.8) scale(.85)"
      d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.41l-5.8-7.59-6.64 7.59H.47l8.6-9.83L0 1.15h7.59l5.25 6.94ZM17.61 20.64h2.04L6.49 3.24H4.3Z"
    />
  ),
  youtube: () => (
    <path
      fill="currentColor"
      stroke="none"
      d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19C0 8.07 0 12 0 12s0 3.93.5 5.81a3.02 3.02 0 0 0 2.12 2.14c1.87.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14C24 15.93 24 12 24 12s0-3.93-.5-5.81zM9.55 15.57V8.43L15.82 12z"
    />
  ),
  tiktok: () => (
    <path
      fill="currentColor"
      stroke="none"
      transform="translate(1.8 1.8) scale(.85)"
      d="M12.53.02C13.84 0 15.14.01 16.44 0c.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z"
    />
  ),
  pinterest: ({ sw }) => (
    <>
      <path d="M6 5h12M8 5v.5c0 2 1.5 3 4 3s4-1 4-3V5" strokeWidth={sw} />
      <path d="M12 8.5 10 20" strokeWidth={sw} />
    </>
  ),
  threads: ({ sw }) => (
    <>
      <circle cx="12" cy="12" r="3.25" strokeWidth={sw} />
      <path d="M15.25 12v1.25a2.4 2.4 0 0 0 4.75 0V12a8 8 0 1 0-3.2 6.4" strokeWidth={sw} />
    </>
  ),
}

/** White glyph on the platform's own color. */
const tileColor: Record<PlatformId, string> = {
  instagram: "bg-[linear-gradient(45deg,#fdb53c,#f5504b_40%,#d62f86_65%,#7a3fd0)]",
  linkedin: "bg-[#0a66c2]",
  facebook: "bg-[#1877f2]",
  x: "bg-black dark:ring-1 dark:ring-white/20",
  youtube: "bg-[#f03232]",
  tiktok: "bg-black dark:ring-1 dark:ring-white/20",
  pinterest: "bg-[#c8102e]",
  threads: "bg-black dark:ring-1 dark:ring-white/20",
}

/** Glyph color for a platform shown without a tile. */
export const platformTextColor: Record<PlatformId, string> = {
  instagram: "text-[#dc2f7a]",
  linkedin: "text-[#0a66c2] dark:text-[#5ba4ee]",
  facebook: "text-[#1877f2]",
  x: "text-foreground",
  youtube: "text-[#f00]",
  tiktok: "text-foreground",
  pinterest: "text-[#c8102e]",
  threads: "text-foreground",
}

/** Platform glyph that inherits text color. */
export function PlatformIcon({
  platform,
  className,
  strokeWidth = 1.75,
  title,
}: IconProps & { platform: PlatformId; title?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("size-5 shrink-0", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {paths[platform]({ sw: strokeWidth })}
    </svg>
  )
}

/** Platform app tile, as used on cards, rows and pickers. */
export function PlatformTile({
  platform,
  size = "md",
  className,
}: {
  platform: PlatformId
  size?: "xs" | "sm" | "md" | "lg"
  className?: string
}) {
  const box = { xs: "size-[18px] rounded-[5px]", sm: "size-7 rounded-lg", md: "size-10 rounded-xl", lg: "size-12 rounded-[14px]" }[size]
  const icon = { xs: "size-3", sm: "size-4", md: "size-[22px]", lg: "size-7" }[size]
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center text-white",
        tileColor[platform],
        box,
        className
      )}
    >
      <PlatformIcon platform={platform} className={icon} title={platformMeta[platform].name} />
    </span>
  )
}

/** A compact row of platform glyphs (posts list, calendar, etc.). */
export function PlatformRow({
  platforms,
  max,
  className,
}: {
  platforms: PlatformId[]
  max?: number
  className?: string
}) {
  const shown = max ? platforms.slice(0, max) : platforms
  const rest = platforms.length - shown.length
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      {shown.map((p) => (
        <PlatformTile key={p} platform={p} size="sm" className="size-6" />
      ))}
      {rest > 0 && <span className="text-xs text-muted-foreground">+{rest}</span>}
    </span>
  )
}
