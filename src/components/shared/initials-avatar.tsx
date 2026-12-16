import { cn } from "@/lib/utils"

const tones = {
  soft: "bg-primary-soft text-accent-foreground",
  solid: "bg-primary text-primary-foreground",
  violet: "bg-violet-soft text-violet",
  blue: "bg-info-soft text-info",
  green: "bg-success-soft text-success",
  yellow: "bg-[#fbd35c] text-[#3d2e00]",
}
export type AvatarTone = keyof typeof tones

/** Circle with initials, for people and workspaces without a photo. */
export function InitialsAvatar({
  initials,
  size = "md",
  tone = "soft",
  className,
  label,
}: {
  initials: string
  size?: "xs" | "sm" | "md" | "lg" | "xl"
  tone?: AvatarTone
  className?: string
  label?: string
}) {
  const sizes = {
    xs: "size-6 text-[10px]",
    sm: "size-9 text-xs",
    md: "size-10 text-[13px]",
    lg: "size-12 text-[15px]",
    xl: "size-14 text-base",
  }
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full font-semibold",
        tones[tone],
        sizes[size],
        className
      )}
    >
      <span aria-hidden={label ? true : undefined}>{initials}</span>
    </span>
  )
}
