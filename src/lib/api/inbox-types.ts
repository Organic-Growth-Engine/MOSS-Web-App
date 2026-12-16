/**
 * Types for the unified inbox.
 *
 * PROPOSED: the inbox isn't in docs/api/openapi.yaml yet, so these live apart from types.ts (which
 * mirrors the spec one-to-one). Move them there once the endpoints are agreed.
 */
import type { DateTimeString, Platform } from "@/lib/api/types"

export type ConversationKind = "comment" | "dm" | "mention"
export type ConversationLabel = "lead" | "inquiry" | "partnership" | "engagement"

export type Product = { id: string; name: string; price: string; inStock: boolean; imageUrl?: string | null }

export type InboxMessage = {
  id: string
  /** `note` is internal: teammates see it, the contact never does. */
  from: "contact" | "team" | "note"
  text?: string
  imageUrl?: string
  product?: Product
  sentAt: DateTimeString
  author?: string
}

export type Contact = {
  name: string
  handle: string
  initials: string
  avatarUrl?: string | null
  /** Likes, comments and messages across every post. */
  interactions: number
}

export type Conversation = {
  id: string
  kind: ConversationKind
  platform: Platform
  contact: Contact
  label: ConversationLabel
  tags: string[]
  unread: boolean
  starred: boolean
  archived: boolean
  assigneeId: string | null
  followUpAt: DateTimeString | null
  inCrm: boolean
  messages: InboxMessage[]
}

export type UpdateConversationRequest = Partial<
  Pick<Conversation, "label" | "tags" | "unread" | "starred" | "archived" | "assigneeId" | "followUpAt" | "inCrm">
>
export type SendMessageRequest = {
  text?: string
  imageUrl?: string
  productId?: string
  /** Save as an internal note instead of sending it to the contact. */
  internal?: boolean
}
