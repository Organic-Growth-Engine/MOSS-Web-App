"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useWorkspaceId } from "@/lib/api/hooks/workspace-context"
import { inboxService } from "@/lib/api/services/inbox-service"
import type { Conversation, SendMessageRequest, UpdateConversationRequest } from "@/lib/api/inbox-types"
import type { List } from "@/lib/api/types"

const conversationsKey = (workspaceId?: string) => ["inbox", workspaceId, "conversations"]

export function useConversations(enabled = true) {
  const id = useWorkspaceId()
  return useQuery({
    queryKey: conversationsKey(id),
    queryFn: () => inboxService.listConversations(id!),
    enabled: Boolean(id) && enabled,
  })
}

/** Unread conversations, for the navigation badge. */
export function useInboxUnread() {
  return useConversations().data?.data.filter((c) => c.unread && !c.archived).length
}

export function useProducts(enabled = true) {
  const id = useWorkspaceId()
  return useQuery({
    queryKey: ["inbox", id, "products"],
    queryFn: () => inboxService.listProducts(id!),
    enabled: Boolean(id) && enabled,
  })
}

/** Applies the change to the cached list right away, then reconciles with the server. */
export function useUpdateConversation() {
  const id = useWorkspaceId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { conversationId: string; body: UpdateConversationRequest }) =>
      inboxService.updateConversation(id!, v.conversationId, v.body),
    onMutate: async ({ conversationId, body }) => {
      await qc.cancelQueries({ queryKey: conversationsKey(id) })
      qc.setQueryData<List<Conversation>>(conversationsKey(id), (old) =>
        old && { data: old.data.map((c) => (c.id === conversationId ? { ...c, ...body } : c)) }
      )
    },
    onSettled: () => qc.invalidateQueries({ queryKey: conversationsKey(id) }),
  })
}

export function useSendMessage() {
  const id = useWorkspaceId()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { conversationId: string; body: SendMessageRequest }) =>
      inboxService.sendMessage(id!, v.conversationId, v.body),
    onSettled: () => qc.invalidateQueries({ queryKey: conversationsKey(id) }),
  })
}
