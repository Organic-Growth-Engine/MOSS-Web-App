"use client"

import { useEffect, useRef, useState } from "react"
import { Image as ImageIcon, Link2, SendHorizontal, X, Zap } from "lucide-react"
import { toast } from "sonner"

import { errorMessage } from "@/lib/api/errors"
import type { SendMessageRequest } from "@/lib/api/inbox-types"
import { cn } from "@/lib/utils"
import { EmojiPicker } from "@/components/shared/emoji-picker"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const quickReplies = [
  "Thanks for reaching out! Let me check and get right back to you.",
  "Yes, that's available. Would you like the link?",
  "We ship within 2 business days. Anything else I can help with?",
]
const tool =
  "inline-flex size-10 items-center justify-center rounded-full hover:bg-muted [&_svg]:size-5 [&_svg]:stroke-[1.6]"

export type ReplyMode = "reply" | "note"

export function ReplyBox({
  mode,
  onMode,
  sending,
  onSend,
}: {
  mode: ReplyMode
  onMode: (m: ReplyMode) => void
  sending: boolean
  onSend: (body: SendMessageRequest) => Promise<unknown>
}) {
  const [text, setText] = useState("")
  const [image, setImage] = useState<string | null>(null)
  const [link, setLink] = useState("")
  const [linkOpen, setLinkOpen] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)
  // "Add Note" in the contact panel switches the mode from outside; take the cursor along.
  useEffect(() => {
    if (mode === "note") input.current?.focus()
  }, [mode])
  const canSend = Boolean(text.trim() || image) && !sending

  const insert = (value: string) => {
    setText((t) => (t && !/\s$/.test(t) ? `${t} ${value}` : t + value))
    input.current?.focus()
  }
  const send = async () => {
    if (!canSend) return
    try {
      await onSend({ text, imageUrl: image ?? undefined, internal: mode === "note" })
      setText("")
      setImage(null)
    } catch (e) {
      toast.error(errorMessage(e))
    }
  }

  return (
    <div className="border-t p-4 pt-2">
      <div className="flex gap-2" role="tablist" aria-label="Message type">
        {(["reply", "note"] as const).map((m) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => onMode(m)}
            className={cn(
              "border-b-2 px-4 py-2.5 text-[15px]",
              mode === m ? "border-foreground font-semibold" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {m === "reply" ? "Reply" : "Internal Note"}
          </button>
        ))}
      </div>
      <div
        className={cn(
          "mt-3 rounded-2xl border p-3 focus-within:border-ring/60",
          mode === "note" ? "bg-warning-soft/60" : "bg-card"
        )}
      >
        {image && (
          <span className="relative mb-2 inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={image} alt="Attachment" className="size-16 rounded-xl object-cover" />
            <button
              type="button"
              aria-label="Remove attachment"
              onClick={() => setImage(null)}
              className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-ink text-white"
            >
              <X className="size-3" aria-hidden />
            </button>
          </span>
        )}
        <textarea
          ref={input}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault()
              send()
            }
          }}
          aria-label={mode === "note" ? "Internal note" : "Message"}
          placeholder={mode === "note" ? "Add a note only your team can see…" : "Type a message…"}
          className="field-sizing-content max-h-36 min-h-7 w-full resize-none bg-transparent px-1.5 text-[15px] outline-none focus-visible:shadow-none focus-visible:outline-none"
        />
        <div className="mt-2 flex items-center gap-1">
          <label className={cn(tool, "cursor-pointer focus-within:outline-2 focus-within:outline-ring")} title="Attach an image">
            <ImageIcon aria-hidden />
            <span className="sr-only">Attach an image</span>
            <input
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                if (file) setImage(URL.createObjectURL(file))
                e.target.value = ""
              }}
            />
          </label>
          <EmojiPicker onPick={insert} className={tool} />
          <Popover open={linkOpen} onOpenChange={setLinkOpen}>
            <PopoverTrigger aria-label="Insert a link" title="Insert a link" className={tool}>
              <Link2 aria-hidden />
            </PopoverTrigger>
            <PopoverContent align="start">
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault()
                  insert(link)
                  setLink("")
                  setLinkOpen(false)
                }}
              >
                <input
                  type="url"
                  required
                  value={link}
                  onChange={(e) => setLink(e.target.value)}
                  placeholder="https://"
                  aria-label="Link address"
                  className="h-9 min-w-0 flex-1 rounded-lg border border-input bg-card px-3 text-sm"
                />
                <Button type="submit" size="sm">
                  Insert
                </Button>
              </form>
            </PopoverContent>
          </Popover>
          <DropdownMenu>
            <DropdownMenuTrigger aria-label="Quick replies" title="Quick replies" className={cn(tool, "border")}>
              <Zap aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" side="top" className="w-80">
              {quickReplies.map((r) => (
                <DropdownMenuItem key={r} onClick={() => setText(r)}>
                  {r}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <Button
            size="icon"
            className="ml-auto h-10 w-12"
            aria-label={mode === "note" ? "Save note" : "Send message"}
            disabled={!canSend}
            onClick={send}
          >
            <SendHorizontal className="size-5" strokeWidth={1.75} aria-hidden />
          </Button>
        </div>
      </div>
    </div>
  )
}
