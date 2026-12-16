"use client"

import { useEffect, useRef } from "react"
import { ArrowLeft, Check, CheckCheck, Lock, MoreHorizontal, Star, Undo2 } from "lucide-react"

import { now } from "@/lib/clock"
import { dateKeyInTz, formatTime, platformName, relativeDay } from "@/lib/format"
import type { Conversation, InboxMessage, Product, UpdateConversationRequest } from "@/lib/api/inbox-types"
import { cn } from "@/lib/utils"
import { ContactAvatar } from "@/components/inbox/contact-avatar"
import { kindName } from "@/components/inbox/labels"
import { PlatformTile } from "@/components/shared/platform-icon"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

export function Thread({
  conversation: c,
  tz,
  meId,
  onUpdate,
  onDone,
  onBack,
  children,
}: {
  conversation: Conversation
  tz: string
  meId?: string
  onUpdate: (body: UpdateConversationRequest) => void
  onDone: () => void
  onBack: () => void
  /** The reply box. */
  children: React.ReactNode
}) {
  const end = useRef<HTMLDivElement>(null)
  useEffect(() => {
    end.current?.parentElement?.scrollTo({ top: end.current.offsetTop })
  }, [c.id, c.messages.length])
  const days = [...new Set(c.messages.map((m) => dateKeyInTz(m.sentAt, tz)))]
  const mine = Boolean(meId) && c.assigneeId === meId
  const round = "size-11 rounded-full"

  return (
    <>
      <div className="flex items-center gap-3 border-b px-4 py-3.5">
        <Button variant="ghost" size="icon-sm" aria-label="Back to conversations" className="lg:hidden" onClick={onBack}>
          <ArrowLeft aria-hidden />
        </Button>
        <ContactAvatar conversation={c} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[19px] leading-tight font-bold tracking-tight">{c.contact.name}</h2>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted-foreground">
            <PlatformTile platform={c.platform} size="xs" />
            <span className="truncate">
              {platformName(c.platform)} · {c.contact.handle !== c.contact.name ? c.contact.handle : kindName[c.kind]}
            </span>
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          className={round}
          aria-label={c.archived ? "Move back to inbox" : "Mark as done"}
          title={c.archived ? "Move back to inbox" : "Mark as done"}
          onClick={onDone}
        >
          {c.archived ? <Undo2 aria-hidden /> : <Check className="size-5" aria-hidden />}
        </Button>
        <Button
          variant="outline"
          size="icon"
          className={cn(round, "max-sm:hidden")}
          aria-label="Prioritise"
          title="Prioritise"
          aria-pressed={c.starred}
          onClick={() => onUpdate({ starred: !c.starred })}
        >
          <Star className={cn("size-5", c.starred && "fill-brand text-brand")} strokeWidth={1.75} aria-hidden />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="More actions" className={cn(buttonVariants({ variant: "outline", size: "icon" }), round)}>
            <MoreHorizontal className="size-5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-48">
            <DropdownMenuItem onClick={() => onUpdate({ unread: !c.unread })}>
              {c.unread ? "Mark as read" : "Mark as unread"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => onUpdate({ starred: !c.starred })}>
              {c.starred ? "Remove priority" : "Prioritise"}
            </DropdownMenuItem>
            <DropdownMenuItem disabled={!meId} onClick={() => onUpdate({ assigneeId: mine ? null : meId })}>
              {mine ? "Unassign from me" : "Assign to me"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onDone}>{c.archived ? "Move back to inbox" : "Archive"}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="relative min-h-0 flex-1 overflow-y-auto px-4 pb-4" role="log" aria-label={`Messages with ${c.contact.name}`} tabIndex={0}>
        {days.map((day) => (
          <section key={day}>
            <p className="my-5 flex items-center gap-4 text-[13px] text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
              {relativeDay(`${day}T19:00:00Z`, tz, now())}
            </p>
            <div className="space-y-5">
              {c.messages
                .filter((m) => dateKeyInTz(m.sentAt, tz) === day)
                .map((m) => (
                  <Message key={m.id} message={m} conversation={c} tz={tz} />
                ))}
            </div>
          </section>
        ))}
        <div ref={end} />
      </div>
      {children}
    </>
  )
}

function Message({ message: m, conversation, tz }: { message: InboxMessage; conversation: Conversation; tz: string }) {
  const time = <span className="shrink-0 text-[13px] text-muted-foreground">{formatTime(m.sentAt, tz)}</span>
  if (m.from === "contact") {
    return (
      <div className="flex gap-3">
        <ContactAvatar conversation={conversation} size="sm" />
        <div className="min-w-0 space-y-2">
          {m.text && (
            <div className="flex items-end gap-3">
              <p className="max-w-md rounded-2xl bg-muted px-3.5 py-2 text-[15px] leading-snug break-words whitespace-pre-wrap">{m.text}</p>
              {time}
            </div>
          )}
          {m.imageUrl && <MessageImage src={m.imageUrl} />}
          {!m.text && time}
        </div>
      </div>
    )
  }
  if (m.from === "note") {
    return (
      <div className="ml-auto w-fit max-w-md rounded-2xl border border-dashed border-warning/40 bg-warning-soft px-3.5 py-2.5">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-warning">
          <Lock className="size-3" aria-hidden /> Internal note · {m.author}
        </p>
        <p className="mt-1 text-[15px] leading-snug break-words whitespace-pre-wrap">{m.text}</p>
        <p className="mt-1 text-right">{time}</p>
      </div>
    )
  }
  const sent = (
    <span className="flex items-center justify-end gap-2">
      {time} <CheckCheck className="size-4" aria-label="Sent" />
    </span>
  )
  return (
    <div className="flex flex-col items-end gap-2">
      {m.imageUrl && <MessageImage src={m.imageUrl} />}
      {m.text && (
        <div className="max-w-md rounded-2xl bg-primary-soft px-3.5 py-2.5">
          <p className="text-[15px] leading-snug break-words whitespace-pre-wrap">{m.text}</p>
          <div className="mt-1">{sent}</div>
        </div>
      )}
      {m.product && <ProductCard product={m.product} />}
      {!m.text && sent}
    </div>
  )
}

function MessageImage({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt="Photo in the conversation" className="size-28 rounded-2xl object-cover" />
  )
}

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  return (
    <div className={cn("flex w-full max-w-sm items-center gap-3.5 rounded-2xl border-2 border-primary-soft bg-card p-2", className)}>
      {product.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={product.imageUrl} alt="" className="size-16 rounded-xl object-cover" />
      ) : (
        <span className="flex size-16 items-center justify-center rounded-xl bg-muted text-lg font-bold">{product.name[0]}</span>
      )}
      <div className="min-w-0 text-left">
        <p className="truncate text-[15px] font-bold">{product.name}</p>
        <p className="mt-0.5 text-sm">
          {product.price} <span className="px-1 text-muted-foreground">·</span>
          <span className={product.inStock ? "text-success" : "text-muted-foreground"}>{product.inStock ? "In stock" : "Sold out"}</span>
        </p>
      </div>
    </div>
  )
}
