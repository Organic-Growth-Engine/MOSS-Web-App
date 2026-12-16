"use client"

import { useState } from "react"
import Link from "next/link"
import { Clock, Gift, Layers, MessageSquareText } from "lucide-react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const updates = [
  { icon: MessageSquareText, title: "One inbox for everything", detail: "Comments, DMs and mentions together.", href: "/inbox" },
  { icon: Layers, title: "Bulk upload", detail: "Drop in several files, get a draft for each.", href: "/compose?mode=bulk" },
  { icon: Clock, title: "Best time", detail: "Schedule for when your audience is most active.", href: "/compose" },
]

/** Product updates behind the gift icon in the top bar. */
export function WhatsNew() {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        aria-label="What's new"
        className="inline-flex size-11 items-center justify-center rounded-full hover:bg-muted"
      >
        <Gift className="size-6" strokeWidth={1.6} aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-3">
        <p className="px-2 pt-1 text-[15px] font-bold">What&apos;s new</p>
        <ul>
          {updates.map((u) => (
            <li key={u.title}>
              <Link href={u.href} onClick={() => setOpen(false)} className="flex gap-3 rounded-xl p-2 hover:bg-muted">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft">
                  <u.icon className="size-4" aria-hidden />
                </span>
                <span>
                  <span className="block font-medium">{u.title}</span>
                  <span className="block text-xs text-muted-foreground">{u.detail}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </PopoverContent>
    </Popover>
  )
}
