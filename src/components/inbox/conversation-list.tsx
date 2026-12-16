"use client"

import { Star } from "lucide-react"

import { now } from "@/lib/clock"
import { timeAgo } from "@/lib/format"
import type { Conversation } from "@/lib/api/inbox-types"
import { cn } from "@/lib/utils"
import { ContactAvatar } from "@/components/inbox/contact-avatar"
import { labelMeta, messagePreview } from "@/components/inbox/labels"
import { StatusPill } from "@/components/shared/status-pill"

export type ListTab = "all" | "unread" | "starred"

export function ConversationList({
  conversations,
  selectedId,
  tab,
  onTab,
  unreadCount,
  onSelect,
  filters,
}: {
  conversations: Conversation[]
  selectedId?: string
  tab: ListTab
  onTab: (tab: ListTab) => void
  unreadCount: number
  onSelect: (c: Conversation) => void
  /** Filters button, shown when the filter column doesn't fit. */
  filters: React.ReactNode
}) {
  const tabClass = (active: boolean) =>
    cn(
      "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-sm transition-colors",
      active ? "bg-primary-soft font-semibold" : "text-muted-foreground hover:text-foreground"
    )
  return (
    <>
      <div className="flex items-center gap-0.5 border-b p-3">
        <button type="button" aria-pressed={tab === "all"} onClick={() => onTab("all")} className={cn(tabClass(tab === "all"), "px-3.5")}>
          All
        </button>
        <button type="button" aria-pressed={tab === "unread"} onClick={() => onTab("unread")} className={tabClass(tab === "unread")}>
          Unread
          <span className="rounded-full bg-muted px-2 py-0.5 text-[13px] text-foreground tabular-nums">{unreadCount}</span>
        </button>
        <button type="button" aria-pressed={tab === "starred"} onClick={() => onTab("starred")} className={tabClass(tab === "starred")}>
          <Star className="size-4" strokeWidth={1.75} aria-hidden /> Prioritised
        </button>
        <span className="ml-auto 2xl:hidden">{filters}</span>
      </div>
      {conversations.length === 0 ? (
        <p className="px-5 py-16 text-center text-sm text-muted-foreground">
          Nothing matches these filters. You&apos;re all caught up here.
        </p>
      ) : (
        <ul className="min-h-0 flex-1 overflow-y-auto">
          {conversations.map((c) => {
            const label = labelMeta[c.label]
            // Show what they last said, timed by the latest message either way (which is also the sort order).
            const latest = c.messages.at(-1)
            const last = c.messages.filter((m) => m.from === "contact").at(-1) ?? latest
            return (
              <li key={c.id}>
                <button
                  type="button"
                  aria-current={c.id === selectedId ? "true" : undefined}
                  onClick={() => onSelect(c)}
                  className={cn(
                    "flex w-full gap-3 border-b px-3.5 py-3.5 text-left transition-colors focus-visible:outline-offset-[-2px]",
                    c.id === selectedId ? "bg-primary-soft/75" : "hover:bg-muted/60"
                  )}
                >
                  <ContactAvatar conversation={c} showPlatform />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className={cn("truncate text-[15px]", c.unread ? "font-bold" : "font-semibold")}>{c.contact.name}</span>
                      <span className="ml-auto shrink-0 text-[13px] text-muted-foreground">
                        {latest && timeAgo(latest.sentAt, now(), "short").replace(" ago", "")}
                      </span>
                    </span>
                    <span className="mt-0.5 flex items-center gap-2">
                      <span className={cn("truncate text-sm", c.unread ? "text-foreground" : "text-muted-foreground")}>
                        {messagePreview(last)}
                      </span>
                      {c.unread && (
                        <span className="ml-auto size-2.5 shrink-0 rounded-full bg-brand">
                          <span className="sr-only">Unread</span>
                        </span>
                      )}
                    </span>
                    <StatusPill tone={label.tone} className="mt-2 h-7">
                      <label.icon className="size-3.5" strokeWidth={1.75} aria-hidden /> {label.name}
                    </StatusPill>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
