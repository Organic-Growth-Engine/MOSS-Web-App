import type { Conversation } from "@/lib/api/inbox-types"
import { cn } from "@/lib/utils"
import { avatarTone } from "@/components/inbox/labels"
import { InitialsAvatar } from "@/components/shared/initials-avatar"
import { PlatformTile } from "@/components/shared/platform-icon"

export function ContactAvatar({
  conversation: c,
  size = "lg",
  showPlatform = false,
}: {
  conversation: Conversation
  size?: "sm" | "lg" | "xl"
  showPlatform?: boolean
}) {
  const box = { sm: "size-9", lg: "size-12", xl: "size-14" }[size]
  return (
    <span className="relative inline-flex shrink-0 self-start">
      {c.contact.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={c.contact.avatarUrl} alt="" className={cn("rounded-full object-cover", box)} />
      ) : (
        <InitialsAvatar initials={c.contact.initials} size={size} tone={avatarTone(c)} />
      )}
      {showPlatform && (
        <PlatformTile platform={c.platform} size="xs" className="absolute -right-1 -bottom-0.5 ring-2 ring-card" />
      )}
    </span>
  )
}
