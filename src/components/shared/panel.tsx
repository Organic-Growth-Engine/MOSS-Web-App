import { cn } from "@/lib/utils"

/** Soft white card used for every section in the design. */
export function Panel({
  className,
  as: Comp = "section",
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: "section" | "div" | "article" }) {
  return (
    <Comp
      className={cn("rounded-[20px] border bg-card p-5 text-card-foreground shadow-panel sm:p-6", className)}
      {...props}
    />
  )
}

export function PanelTitle({
  className,
  as: Comp = "h2",
  ...props
}: React.HTMLAttributes<HTMLHeadingElement> & { as?: "h2" | "h3" }) {
  return <Comp className={cn("text-[17px] font-bold tracking-tight", className)} {...props} />
}

/** Uppercase table/section label ("WHAT YOU'LL AUTHORIZE", "PLATFORM"). */
export function Eyebrow({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      className={cn("text-[11px] font-medium tracking-wider text-muted-foreground uppercase", className)}
      {...props}
    />
  )
}
