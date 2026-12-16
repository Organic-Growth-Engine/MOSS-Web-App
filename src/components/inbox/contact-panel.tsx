"use client"

import { useState } from "react"
import { CalendarDays, Check, ChevronDown, Database, NotebookPen, Plus, ShoppingBag, X } from "lucide-react"

import { now } from "@/lib/clock"
import { addDays, dateKeyInTz, formatTime, platformName, relativeDay, zonedToIso } from "@/lib/format"
import type { Conversation, ConversationLabel, UpdateConversationRequest } from "@/lib/api/inbox-types"
import { useProducts } from "@/lib/api/hooks/inbox"
import { cn } from "@/lib/utils"
import { ContactAvatar } from "@/components/inbox/contact-avatar"
import { kindName, labelMeta } from "@/components/inbox/labels"
import { ProductCard } from "@/components/inbox/thread"
import { Panel, PanelTitle } from "@/components/shared/panel"
import { PlatformTile } from "@/components/shared/platform-icon"
import { LoadingBlock } from "@/components/shared/query-state"
import { StatusPill, toneClasses } from "@/components/shared/status-pill"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const action =
  "flex flex-col items-center justify-center gap-2 rounded-2xl px-1 py-3.5 text-xs font-medium whitespace-nowrap transition-opacity hover:opacity-80 [&_svg]:size-6 [&_svg]:stroke-[1.6]"

/** Everything about the person you're talking to: status, quick actions, details and tags. */
export function ContactPanel({
  conversation: c,
  tz,
  onUpdate,
  onAddNote,
  onSendProduct,
}: {
  conversation: Conversation
  tz: string
  onUpdate: (body: UpdateConversationRequest) => void
  onAddNote: () => void
  onSendProduct: (productId: string) => void
}) {
  const [picking, setPicking] = useState(false)
  const label = labelMeta[c.label]
  const today = dateKeyInTz(now(), tz)
  const when = (iso?: string | null) => (iso ? `${relativeDay(iso, tz, now())}, ${formatTime(iso, tz)}` : "—")
  const stats = [
    [c.contact.interactions, "Interactions"],
    [c.messages.filter((m) => m.from !== "note").length, "Messages"],
    [c.label === "lead" ? 1 : 0, "Lead"],
  ] as const

  return (
    <>
      <Panel className="p-4 sm:p-4">
        <div className="flex items-center gap-3">
          <ContactAvatar conversation={c} />
          <div className="min-w-0">
            <h2 className="truncate text-[19px] leading-tight font-bold tracking-tight">{c.contact.name}</h2>
            <p className="mt-1 truncate text-sm text-muted-foreground">{c.contact.handle}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-3 divide-x border-t pt-4 text-center">
          {stats.map(([value, name]) => (
            <div key={name} className="flex flex-col-reverse">
              <dt className="text-[13px] text-muted-foreground">{name}</dt>
              <dd className="text-lg font-bold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label={`Conversation type: ${label.name}. Change`}
            className={cn("relative mt-4 flex h-11 w-full items-center justify-center rounded-xl text-[15px] font-semibold", toneClasses[label.tone])}
          >
            {label.name}
            <ChevronDown className="absolute right-4 size-4" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            {(Object.keys(labelMeta) as ConversationLabel[]).map((id) => {
              const { name, icon: Icon } = labelMeta[id]
              return (
                <DropdownMenuItem key={id} onClick={() => onUpdate({ label: id })}>
                  <Icon /> {name} {id === c.label && <Check className="ml-auto" />}
                </DropdownMenuItem>
              )
            })}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="outline" className="mt-3 w-full" onClick={() => onUpdate({ inCrm: !c.inCrm })}>
          {c.inCrm ? <Check aria-hidden /> : <Database aria-hidden />}
          {c.inCrm ? "In your CRM" : "Add to CRM"}
        </Button>
      </Panel>

      <Panel className="p-4 sm:p-4">
        <PanelTitle>Quick Actions</PanelTitle>
        <div className="mt-3 grid grid-cols-3 gap-2.5">
          <button type="button" className={cn(action, "bg-warning-soft")} onClick={() => setPicking(true)}>
            <ShoppingBag aria-hidden /> Send Product
          </button>
          <button type="button" className={cn(action, "bg-muted")} onClick={onAddNote}>
            <NotebookPen aria-hidden /> Add Note
          </button>
          <DropdownMenu>
            <DropdownMenuTrigger className={cn(action, "bg-violet-soft text-violet")}>
              <CalendarDays aria-hidden /> Set Follow-up
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              {(
                [
                  ["Tomorrow, 9 AM", 1],
                  ["In 3 days, 9 AM", 3],
                  ["Next week, 9 AM", 7],
                ] as const
              ).map(([text, days]) => (
                <DropdownMenuItem key={days} onClick={() => onUpdate({ followUpAt: zonedToIso(addDays(today, days), "09:00", tz) })}>
                  {text}
                </DropdownMenuItem>
              ))}
              {c.followUpAt && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => onUpdate({ followUpAt: null })}>Clear follow-up</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </Panel>

      <Panel className="p-4 sm:p-4">
        <PanelTitle>Details</PanelTitle>
        <dl className="mt-1 divide-y text-sm">
          <Detail name="Platform">
            <span className="inline-flex items-center gap-2">
              <PlatformTile platform={c.platform} size="xs" /> {platformName(c.platform)}
            </span>
          </Detail>
          <Detail name="Type">{kindName[c.kind]}</Detail>
          <Detail name="First message">{when(c.messages[0]?.sentAt)}</Detail>
          <Detail name="Last activity">{when(c.messages.at(-1)?.sentAt)}</Detail>
          {c.followUpAt && <Detail name="Follow-up">{when(c.followUpAt)}</Detail>}
        </dl>
        <div className="flex items-start gap-4 border-t pt-3 text-sm">
          <span className="pt-1 text-muted-foreground">Tags</span>
          <Tags key={c.id} tags={c.tags} onChange={(tags) => onUpdate({ tags })} />
        </div>
      </Panel>

      <ProductDialog
        open={picking}
        onOpenChange={setPicking}
        name={c.contact.name}
        onPick={(id) => {
          setPicking(false)
          onSendProduct(id)
        }}
      />
    </>
  )
}

function Detail({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2.5">
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="text-right">{children}</dd>
    </div>
  )
}

function Tags({ tags, onChange }: { tags: string[]; onChange: (tags: string[]) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const add = () => {
    const tag = draft?.trim()
    if (tag && !tags.includes(tag)) onChange([...tags, tag])
    setDraft(null)
  }
  return (
    <div className="flex flex-1 flex-wrap justify-end gap-2">
      {tags.map((tag) => (
        <StatusPill key={tag} tone={tag === "Lead" ? "primary" : "violet"} className="h-7">
          {tag}
          <button type="button" aria-label={`Remove tag ${tag}`} onClick={() => onChange(tags.filter((t) => t !== tag))} className="rounded-full">
            <X className="size-3.5" aria-hidden />
          </button>
        </StatusPill>
      ))}
      {draft === null ? (
        <button
          type="button"
          onClick={() => setDraft("")}
          className="inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <Plus className="size-3.5" aria-hidden /> Add tag
        </button>
      ) : (
        <input
          autoFocus
          aria-label="New tag"
          value={draft}
          maxLength={24}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={add}
          onKeyDown={(e) => {
            if (e.key === "Enter") add()
            if (e.key === "Escape") setDraft(null)
          }}
          className="h-7 w-28 rounded-full border border-input bg-card px-3 text-xs"
        />
      )}
    </div>
  )
}

function ProductDialog({
  open,
  onOpenChange,
  name,
  onPick,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  name: string
  onPick: (id: string) => void
}) {
  const products = useProducts(open)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send a product</DialogTitle>
          <DialogDescription>Pick one to share with {name}.</DialogDescription>
        </DialogHeader>
        {products.data ? (
          <ul className="space-y-2">
            {products.data.data.map((p) => (
              <li key={p.id}>
                <button type="button" className="w-full rounded-2xl" onClick={() => onPick(p.id)}>
                  <ProductCard product={p} className="max-w-none border transition-colors hover:border-brand" />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <LoadingBlock className="h-48" />
        )}
      </DialogContent>
    </Dialog>
  )
}
