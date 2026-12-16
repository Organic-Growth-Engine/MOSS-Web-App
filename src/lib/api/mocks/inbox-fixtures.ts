/** Mock conversations from the Inbox design, placed just before the fixtures' "now" (noon, Mar 23). */
import type { Conversation, ConversationKind, ConversationLabel, InboxMessage, Product } from "@/lib/api/inbox-types"
import type { Platform } from "@/lib/api/types"

export const products: Product[] = [
  { id: "prd_hoodie", name: "Shadowless Hoodie", price: "₹2,499", inStock: true, imageUrl: "/mock/hoodie.svg" },
  { id: "prd_tee", name: "Everyday Tee", price: "₹999", inStock: true, imageUrl: null },
  { id: "prd_cap", name: "Midday Cap", price: "₹799", inStock: false, imageUrl: null },
]

let seq = 0
const at = (time: string, day = 23) => `2026-03-${day}T${time}:00-07:00`
const message = (from: InboxMessage["from"], sentAt: string, body: Partial<InboxMessage>): InboxMessage => ({
  id: `msg_${++seq}`, from, sentAt, ...(from !== "contact" && { author: "Maya Chen" }), ...body,
})
const says = (text: string, sentAt: string) => [message("contact", sentAt, { text })]

function conversation(c: {
  id: string; name: string; handle: string; platform: Platform; kind: ConversationKind; label: ConversationLabel
  interactions: number; messages: InboxMessage[]; initials?: string; unread?: boolean; starred?: boolean
  archived?: boolean; assigneeId?: string; followUpAt?: string; tags?: string[]
}): Conversation {
  const initials = c.initials ?? c.name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase()
  return {
    id: c.id, kind: c.kind, platform: c.platform, label: c.label,
    contact: { name: c.name, handle: c.handle, initials, avatarUrl: null, interactions: c.interactions },
    tags: c.tags ?? [], unread: c.unread ?? false, starred: c.starred ?? false, archived: c.archived ?? false,
    assigneeId: c.assigneeId ?? null, followUpAt: c.followUpAt ?? null, inCrm: false, messages: c.messages,
  }
}

export const conversations: Conversation[] = [
  conversation({
    id: "cnv_riya", name: "Riya Mehta", handle: "@riyamehta", platform: "instagram", kind: "dm", label: "lead",
    interactions: 42, unread: true, starred: true, assigneeId: "usr_maya", tags: ["Lead", "Hoodie"],
    messages: [
      message("contact", at("11:54"), { text: "Do you have this in black?", imageUrl: "/mock/hoodie.svg" }),
      message("team", at("11:56"), { text: "Yes! The Shadowless Hoodie is available in black. Would you like the link to check it out? 🔥" }),
      message("contact", at("11:57"), { text: "Yes, please!" }),
      message("team", at("11:58"), { product: products[0] }),
    ],
  }),
  conversation({ id: "cnv_buildwear", name: "BuildWear", handle: "BuildWear", initials: "B", platform: "facebook", kind: "dm", label: "inquiry", interactions: 8, unread: true, messages: says("When is the next drop?", at("11:52")) }),
  conversation({ id: "cnv_arjun", name: "Arjun Khanna", handle: "Arjun Khanna", platform: "linkedin", kind: "dm", label: "partnership", interactions: 5, unread: true, starred: true, messages: says("Can we collaborate for the summer collection? We run a 40-store retail network.", at("11:45")) }),
  conversation({ id: "cnv_sneha", name: "Sneha R.", handle: "@sneha.r", platform: "x", kind: "mention", label: "engagement", interactions: 17, messages: says("Loved the new design! 🔥", at("11:28")) }),
  conversation({ id: "cnv_midday", name: "Midday Club", handle: "@MiddayClub", initials: "M", platform: "youtube", kind: "comment", label: "inquiry", interactions: 3, unread: true, messages: says("What's the price for bulk orders?", at("11:00")) }),
  conversation({ id: "cnv_kabir", name: "Kabir S.", handle: "@kabir.s", platform: "instagram", kind: "comment", label: "lead", interactions: 11, followUpAt: at("09:00", 24), messages: says("Is COD available?", at("10:00")) }),
  conversation({ id: "cnv_noor", name: "Noor Ali", handle: "@noor.ali", platform: "instagram", kind: "comment", label: "engagement", interactions: 26, messages: says("This colour is everything 😍", at("08:20")) }),
  conversation({ id: "cnv_hana", name: "Hana Mori", handle: "Hana Mori", platform: "facebook", kind: "comment", label: "inquiry", interactions: 4, assigneeId: "usr_maya", messages: says("Do you ship to Japan?", at("07:40")) }),
  conversation({ id: "cnv_tess", name: "Tess Walker", handle: "@tesswalks", platform: "instagram", kind: "dm", label: "lead", interactions: 9, messages: says("Can you hold a medium for me until Friday?", at("18:10", 22)) }),
  conversation({ id: "cnv_elena", name: "Elena Costa", handle: "Elena Costa", platform: "linkedin", kind: "comment", label: "partnership", interactions: 6, messages: says("Great story. Who handles wholesale on your side?", at("15:30", 22)) }),
  conversation({ id: "cnv_leo", name: "Leo Park", handle: "@leopark", platform: "instagram", kind: "mention", label: "engagement", interactions: 14, messages: says("Wearing mine for the third day straight.", at("11:15", 22)) }),
  conversation({ id: "cnv_omar", name: "Omar Haddad", handle: "Omar Haddad", platform: "facebook", kind: "comment", label: "engagement", interactions: 2, messages: says("Congrats on the launch, team!", at("09:05", 21)) }),
  conversation({ id: "cnv_ida", name: "Ida Berg", handle: "@idaberg", platform: "instagram", kind: "dm", label: "inquiry", interactions: 7, archived: true, messages: says("Thanks, the exchange arrived!", at("16:00", 19)) }),
]
