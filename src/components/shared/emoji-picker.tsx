"use client"

import { useState } from "react"
import { Smile } from "lucide-react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

const emoji = "😀 😊 😍 🥳 😎 🤔 🙌 👏 🙏 👍 💪 👀 🔥 ✨ ⚡ 🎉 ❤️ 🧡 💛 💚 💙 💜 🌿 🌸 ☀️ 📸 🎥 🛍️ 📦 🚀 ✅ 👉".split(" ")

/** Emoji button + small grid. Calls `onPick` with the chosen character. */
export function EmojiPicker({ onPick, className }: { onPick: (emoji: string) => void; className?: string }) {
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label="Add emoji" title="Add emoji" className={className}>
        <Smile aria-hidden />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto">
        <div className="grid grid-cols-8 gap-0.5">
          {emoji.map((e) => (
            <button
              key={e}
              type="button"
              aria-label={e}
              onClick={() => {
                onPick(e)
                setOpen(false)
              }}
              className="flex size-9 items-center justify-center rounded-lg text-xl hover:bg-muted"
            >
              {e}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}
