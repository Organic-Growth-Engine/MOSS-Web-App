"use client"

import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

export type SegmentedItem<T extends string> = {
  value: T
  label: string
  icon?: LucideIcon
  /** Count or short note after the label. */
  meta?: React.ReactNode
  disabled?: boolean
}

/**
 * The pill group used for tabs, filters and modes. `soft` highlights the active item in peach,
 * `solid` in near-black. Pass `role="radiogroup"` when it picks a value rather than a view.
 */
export function Segmented<T extends string>({
  items,
  value,
  onChange,
  label,
  tone = "soft",
  role = "tablist",
  grow = false,
  className,
  itemClassName,
}: {
  items: SegmentedItem<T>[]
  value: T
  onChange: (value: T) => void
  label: string
  tone?: "soft" | "solid"
  role?: "tablist" | "radiogroup"
  /** Stretch items to share the full width. */
  grow?: boolean
  className?: string
  itemClassName?: string
}) {
  return (
    <div
      role={role}
      aria-label={label}
      className={cn(
        "flex max-w-full gap-1 overflow-x-auto rounded-2xl border bg-card p-1 [scrollbar-width:none]",
        !grow && "w-fit",
        className
      )}
    >
      {items.map(({ value: v, label: text, icon: Icon, meta, disabled }) => {
        const active = v === value
        return (
          <button
            key={v}
            type="button"
            role={role === "tablist" ? "tab" : "radio"}
            aria-selected={role === "tablist" ? active : undefined}
            aria-checked={role === "radiogroup" ? active : undefined}
            disabled={disabled}
            onClick={() => onChange(v)}
            className={cn(
              "inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-offset-[-2px] disabled:cursor-not-allowed disabled:text-muted-foreground",
              grow && "flex-1",
              active
                ? tone === "solid"
                  ? "bg-primary text-primary-foreground"
                  : "bg-primary-soft text-accent-foreground"
                : "text-foreground enabled:hover:bg-muted",
              itemClassName
            )}
          >
            {Icon && <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />}
            {text}
            {meta !== undefined && (
              <span className={cn("text-[13px] font-normal", !active && "text-muted-foreground")}>{meta}</span>
            )}
          </button>
        )
      })}
    </div>
  )
}
