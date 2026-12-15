import { now } from "@/lib/clock"
import { workspaceFor } from "@/lib/api/mocks/db"
import { products } from "@/lib/api/mocks/inbox-fixtures"
import { fail, newId, respond } from "@/lib/api/mocks/util"
import type { InboxService } from "@/lib/api/services/inbox-service"

async function find(workspaceId: string, conversationId: string) {
  const { data, user } = await workspaceFor(workspaceId, "editor")
  const conversation = data.conversations.find((c) => c.id === conversationId)
  return conversation ? { conversation, user } : fail("NOT_FOUND", "Conversation not found.")
}

const lastAt = (c: { messages: { sentAt: string }[] }) => Date.parse(c.messages.at(-1)?.sentAt ?? "") || 0

export const inboxMock: InboxService = {
  async listConversations(id) {
    const { data } = await workspaceFor(id)
    return respond({ data: [...data.conversations].sort((a, b) => lastAt(b) - lastAt(a)) })
  },

  async updateConversation(id, conversationId, body) {
    const { conversation } = await find(id, conversationId)
    Object.assign(conversation, body)
    return respond(conversation)
  },

  async sendMessage(id, conversationId, { text, imageUrl, productId, internal }) {
    const { conversation, user } = await find(id, conversationId)
    const product = products.find((p) => p.id === productId)
    if (!text?.trim() && !imageUrl && !product)
      return fail("VALIDATION_FAILED", "Some fields need attention.", [{ field: "text", message: "Write a message first." }])
    conversation.messages.push({
      id: newId("msg"),
      from: internal ? "note" : "team",
      author: user.name,
      sentAt: now().toISOString(),
      ...(text?.trim() && { text: text.trim() }),
      ...(imageUrl && { imageUrl }),
      ...(product && { product }),
    })
    return respond(conversation)
  },

  async listProducts(id) {
    await workspaceFor(id)
    return respond({ data: products })
  },
}
