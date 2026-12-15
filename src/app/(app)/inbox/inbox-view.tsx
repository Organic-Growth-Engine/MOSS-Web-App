"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { AtSign, MessageCircle, Send, SlidersHorizontal, UserRound } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/lib/api/errors"
import type { Conversation, ConversationKind, UpdateConversationRequest } from "@/lib/api/inbox-types"
import type { Platform } from "@/lib/api/types"
import { useConversations, useSendMessage, useUpdateConversation } from "@/lib/api/hooks/inbox"
import { useCurrentUser, useWorkspace } from "@/lib/api/hooks/workspace-context"
import { cn } from "@/lib/utils"
import { ContactPanel } from "@/components/inbox/contact-panel"
import { ConversationList, type ListTab } from "@/components/inbox/conversation-list"
import { AccountFilter, FlagFilters, type FilterFlags } from "@/components/inbox/inbox-filters"
import { ReplyBox, type ReplyMode } from "@/components/inbox/reply-box"
import { Thread } from "@/components/inbox/thread"
import { PageHeader } from "@/components/layout/page-header"
import { Panel } from "@/components/shared/panel"
import { ErrorState, LoadingBlock } from "@/components/shared/query-state"
import { Segmented, type SegmentedItem } from "@/components/shared/segmented"
import { buttonVariants } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

type KindTab = "all" | ConversationKind | "lead"
const matchesKind = (c: Conversation, tab: KindTab) =>
  tab === "all" || (tab === "lead" ? c.label === "lead" : c.kind === tab)

/** The open conversation lives in ?c= so it can be linked to and survives a reload. */
function openConversation(id: string | null) {
  window.history.replaceState(null, "", id ? `/inbox?c=${id}` : "/inbox")
}

export function InboxView() {
  const opened = useSearchParams().get("c")
  const { data: me } = useCurrentUser()
  const tz = useWorkspace().data?.timezone ?? "UTC"
  const query = useConversations()
  const update = useUpdateConversation()
  const send = useSendMessage()
  const [kind, setKind] = useState<KindTab>("all")
  const [platform, setPlatform] = useState<Platform | "">("")
  const [tab, setTab] = useState<ListTab>("all")
  const [flags, setFlags] = useState<Omit<FilterFlags, "unread">>({ leads: false, mine: false, followUp: false, archived: false })
  const [mode, setMode] = useState<ReplyMode>("reply")

  const header = (tabs?: React.ReactNode) => (
    <PageHeader
      title="Inbox"
      description="All your messages, comments and mentions in one place."
      actions={tabs}
      className="max-lg:gap-3"
    />
  )
  if (query.isError)
    return (
      <div className="space-y-6">
        {header()}
        <ErrorState error={query.error} onRetry={() => query.refetch()} />
      </div>
    )
  if (!query.data)
    return (
      <div className="space-y-6">
        {header()}
        <LoadingBlock className="h-[65dvh]" />
      </div>
    )

  const everything = query.data.data
  // Archived conversations are a separate pile: counts and lists cover one or the other.
  const pile = everything.filter((c) => c.archived === flags.archived)
  const scoped = pile.filter(
    (c) =>
      matchesKind(c, kind) &&
      (!platform || c.platform === platform) &&
      (!flags.leads || c.label === "lead") &&
      (!flags.mine || c.assigneeId === me?.id) &&
      (!flags.followUp || c.followUpAt)
  )
  const visible = scoped.filter(
    (c) =>
      tab === "all" ||
      (tab === "starred" ? c.starred : c.unread) ||
      // Opening an unread conversation marks it read; keep it in view until you move on.
      c.id === opened
  )
  const selected = everything.find((c) => c.id === opened) ?? visible[0]

  const patch = (c: Conversation, body: UpdateConversationRequest) =>
    update.mutate({ conversationId: c.id, body }, { onError: (e) => toast.error(errorMessage(e)) })
  const select = (c: Conversation) => {
    openConversation(c.id)
    setMode("reply")
    if (c.unread) patch(c, { unread: false })
  }
  const toggleDone = (c: Conversation) => {
    patch(c, { archived: !c.archived, unread: false })
    openConversation(null)
    toast.success(c.archived ? "Back in your inbox." : `Conversation with ${c.contact.name} archived.`, {
      action: { label: "Undo", onClick: () => patch(c, { archived: c.archived, unread: c.unread }) },
    })
  }

  const count = (k: KindTab) => `(${pile.filter((c) => matchesKind(c, k)).length})`
  const kinds: SegmentedItem<KindTab>[] = [
    { value: "all", label: "All", meta: count("all") },
    { value: "comment", label: "Comments", icon: MessageCircle, meta: count("comment") },
    { value: "dm", label: "DMs", icon: Send, meta: count("dm") },
    { value: "mention", label: "Mentions", icon: AtSign, meta: count("mention") },
    { value: "lead", label: "Leads", icon: UserRound, meta: count("lead") },
  ]
  const platformCounts: Partial<Record<Platform, number>> = {}
  for (const c of pile) platformCounts[c.platform] = (platformCounts[c.platform] ?? 0) + 1

  const accountFilter = <AccountFilter platform={platform} onPlatform={setPlatform} counts={platformCounts} />
  const flagFilters = (
    <FlagFilters
      flags={{ ...flags, unread: tab === "unread" }}
      onChange={({ unread, ...rest }) => {
        if (unread !== undefined) setTab(unread ? "unread" : "all")
        setFlags((f) => ({ ...f, ...rest }))
      }}
    />
  )
  const filtering = Boolean(platform) || Object.values(flags).some(Boolean)
  const column = "flex min-h-0 flex-col overflow-hidden p-0 sm:p-0"

  return (
    <div className="flex flex-col gap-5 lg:h-[calc(100dvh-7.75rem)] lg:min-h-[600px]">
      <div className={cn(opened && "max-lg:hidden")}>
        {header(
          <Segmented tone="solid" label="Filter by type" items={kinds} value={kind} onChange={setKind} className="rounded-full" itemClassName="rounded-full h-11 px-4 2xl:px-6" />
        )}
      </div>
      <div className="grid min-h-0 flex-1 gap-2.5 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[300px_minmax(0,1fr)_300px] 2xl:grid-cols-[220px_300px_minmax(0,1fr)_312px]">
        <div className="hidden min-h-0 flex-col gap-2.5 overflow-y-auto 2xl:flex">
          <Panel className="p-4 sm:p-4">{accountFilter}</Panel>
          <Panel className="flex-1 p-4 sm:p-4">{flagFilters}</Panel>
        </div>

        <Panel className={cn(column, opened && "max-lg:hidden")} aria-label="Conversations">
          <ConversationList
            conversations={visible}
            selectedId={selected?.id}
            tab={tab}
            onTab={setTab}
            unreadCount={scoped.filter((c) => c.unread).length}
            onSelect={select}
            filters={
              <Popover>
                <PopoverTrigger
                  aria-label="Filters"
                  className={cn(buttonVariants({ variant: "ghost", size: "icon-sm" }), filtering && "bg-primary-soft")}
                >
                  <SlidersHorizontal aria-hidden />
                </PopoverTrigger>
                <PopoverContent align="end" className="max-h-[75dvh] gap-5 overflow-y-auto p-4">
                  {accountFilter}
                  {flagFilters}
                </PopoverContent>
              </Popover>
            }
          />
        </Panel>

        {selected ? (
          <>
            <Panel className={cn(column, "max-lg:h-[calc(100dvh-10.75rem)]", !opened && "max-lg:hidden")} aria-label="Conversation">
              <Thread
                conversation={selected}
                tz={tz}
                meId={me?.id}
                onUpdate={(body) => patch(selected, body)}
                onDone={() => toggleDone(selected)}
                onBack={() => openConversation(null)}
              >
                <ReplyBox
                  key={selected.id}
                  mode={mode}
                  onMode={setMode}
                  sending={send.isPending}
                  onSend={(body) => send.mutateAsync({ conversationId: selected.id, body })}
                />
              </Thread>
            </Panel>
            <aside aria-label="Contact" className={cn("min-h-0 flex-col gap-2.5 overflow-y-auto lg:hidden xl:flex", opened ? "flex" : "hidden")}>
              <ContactPanel
                conversation={selected}
                tz={tz}
                onUpdate={(body) => patch(selected, body)}
                onAddNote={() => setMode("note")}
                onSendProduct={(productId) =>
                  send.mutate(
                    { conversationId: selected.id, body: { productId } },
                    { onError: (e) => toast.error(errorMessage(e)) }
                  )
                }
              />
            </aside>
          </>
        ) : (
          <Panel className="hidden items-center justify-center text-sm text-muted-foreground lg:flex xl:col-span-2">
            Pick a conversation to read it here.
          </Panel>
        )}
      </div>
    </div>
  )
}
