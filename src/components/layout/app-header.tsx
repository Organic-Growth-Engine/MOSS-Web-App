"use client"

import { Suspense, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { MoreHorizontal } from "lucide-react"

import { cn } from "@/lib/utils"
import { isActive, mainNav, mobileTabs, titleFor } from "@/config/nav"
import { useInboxUnread } from "@/lib/api/hooks/inbox"
import { useWorkspace } from "@/lib/api/hooks/workspace-context"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { NavLinks } from "@/components/layout/app-sidebar"
import { Notifications } from "@/components/layout/notifications"
import { SearchTrigger } from "@/components/layout/search-dialog"
import { UserMenu } from "@/components/layout/user-menu"
import { WhatsNew } from "@/components/layout/whats-new"
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher"
import { brand } from "@/config/brand"

/** Desktop top bar (lg+): search on the left; notifications, what's new and account on the right. */
export function AppTopbar() {
  return (
    <header className="sticky top-0 z-20 hidden h-20 items-center gap-6 bg-background/90 px-7 backdrop-blur lg:flex">
      <SearchTrigger />
      <div className="ml-auto flex items-center gap-4">
        <Notifications />
        <span aria-hidden className="h-6 w-px bg-border" />
        <WhatsNew />
        <span aria-hidden className="h-6 w-px bg-border" />
        <UserMenu />
      </div>
    </header>
  )
}

/** Mobile header (< lg): page title with the workspace underneath. */
function MobileTitle() {
  const pathname = usePathname()
  return <>{titleFor(pathname) ?? brand.name}</>
}

export function MobileHeader() {
  const { data: workspace } = useWorkspace()
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-2 border-b bg-background/95 px-4 backdrop-blur lg:hidden">
      <div className="min-w-0 flex-1">
        <p className="truncate text-xl leading-tight font-bold tracking-tight">
          {/* The pathname is unknown while prerendering dynamic routes. */}
          <Suspense fallback={brand.name}>
            <MobileTitle />
          </Suspense>
        </p>
        <p className="truncate text-xs text-muted-foreground">{workspace?.name ?? " "}</p>
      </div>
      <Notifications />
      <UserMenu />
    </header>
  )
}

/** Mobile bottom tab bar: Home, Create, Schedule, Inbox, More. */
export function MobileTabBar() {
  return (
    <Suspense fallback={<TabBar pathname={null} />}>
      <CurrentTabBar />
    </Suspense>
  )
}

function CurrentTabBar() {
  return <TabBar pathname={usePathname()} />
}

function TabBar({ pathname }: { pathname: string | null }) {
  const [moreOpen, setMoreOpen] = useState(false)
  const unread = useInboxUnread()
  const tabs = mainNav.filter((n) => mobileTabs.includes(n.href))
  const moreActive = pathname !== null && !tabs.some((t) => isActive(pathname, t))

  const tabClass = (active: boolean) =>
    cn(
      "flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
      active ? "text-foreground" : "text-muted-foreground"
    )
  const iconClass = (active: boolean) =>
    cn("relative flex h-7 w-12 items-center justify-center rounded-full", active && "bg-primary-soft")

  return (
    <>
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-30 flex border-t bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {tabs.map((t) => {
          const active = pathname !== null && isActive(pathname, t)
          return (
            <Link key={t.href} href={t.href} className={tabClass(active)} aria-current={active ? "page" : undefined}>
              <span className={iconClass(active)}>
                <t.icon className="size-5" strokeWidth={1.75} aria-hidden />
                {t.badge === "inbox" && Boolean(unread) && (
                  <span className="absolute top-0.5 right-2.5 size-2 rounded-full bg-brand ring-2 ring-card" />
                )}
              </span>
              {t.title}
            </Link>
          )
        })}
        <button type="button" onClick={() => setMoreOpen(true)} className={tabClass(moreActive)}>
          <span className={iconClass(moreActive)}>
            <MoreHorizontal className="size-5" aria-hidden />
          </span>
          More
        </button>
      </nav>
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="max-h-[85dvh] overflow-y-auto rounded-t-3xl p-4">
          <SheetTitle className="px-3 pt-2">Menu</SheetTitle>
          <NavLinks onNavigate={() => setMoreOpen(false)} />
          <WorkspaceSwitcher />
        </SheetContent>
      </Sheet>
    </>
  )
}
