/**
 * Inbox: comments, DMs and mentions from every connected platform.
 *
 * There's no backend for this yet (see inbox-types.ts), so it always uses the mock. The mock only
 * knows the fixture workspace; a real workspace gets an error state, never someone else's messages.
 */
import { inboxMock } from "@/lib/api/mocks/inbox-mock"
import type { Conversation, Product, SendMessageRequest, UpdateConversationRequest } from "@/lib/api/inbox-types"
import type { List } from "@/lib/api/types"

export interface InboxService {
  listConversations(workspaceId: string): Promise<List<Conversation>>
  updateConversation(workspaceId: string, conversationId: string, body: UpdateConversationRequest): Promise<Conversation>
  sendMessage(workspaceId: string, conversationId: string, body: SendMessageRequest): Promise<Conversation>
  listProducts(workspaceId: string): Promise<List<Product>>
}

export const inboxService: InboxService = inboxMock
