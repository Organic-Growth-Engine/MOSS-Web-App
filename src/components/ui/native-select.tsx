import { ChevronDown } from "lucide-react"

import { cn } from "@/lib/utils"

/** A native <select> styled like the other fields. `className` sizes the wrapper. */
export function NativeSelect({ className, children, ...props }: React.ComponentProps<"select">) {
  return (
    <span className={cn("relative inline-flex h-11 rounded-xl text-sm font-normal", className)}>
      <select
        {...props}
        className="size-full min-w-0 cursor-pointer appearance-none truncate rounded-[inherit] border border-input bg-card pr-9 pl-3.5 text-foreground hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {children}
      </select>
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" aria-hidden />
    </span>
  )
}
