import { Handshake, MessageCircleQuestionMark, Shield, Sparkles, type LucideIcon } from "lucide-react"

import type { Conversation, ConversationKind, ConversationLabel, InboxMessage } from "@/lib/api/inbox-types"
import type { AvatarTone } from "@/components/shared/initials-avatar"
import type { Tone } from "@/components/shared/status-pill"

export const labelMeta: Record<ConversationLabel, { name: string; tone: Tone; icon: LucideIcon }> = {
  lead: { name: "Lead", tone: "primary", icon: Sparkles },
  inquiry: { name: "Inquiry", tone: "violet", icon: MessageCircleQuestionMark },
  partnership: { name: "Partnership", tone: "info", icon: Handshake },
  engagement: { name: "Engagement", tone: "success", icon: Shield },
}

export const kindName: Record<ConversationKind, string> = { comment: "Comment", dm: "Direct message", mention: "Mention" }

const avatarTones: AvatarTone[] = ["soft", "violet", "blue", "green", "yellow"]
export const avatarTone = (c: Conversation) =>
  avatarTones[[...c.id].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 0) % avatarTones.length]

/** One-line preview of a message for the list. */
export const messagePreview = (m?: InboxMessage) =>
  m ? (m.text ?? (m.product ? `Sent ${m.product.name}` : m.imageUrl ? "Sent a photo" : "")) : ""

