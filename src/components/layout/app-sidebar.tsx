"use client"

import { Suspense } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"

import { cn } from "@/lib/utils"
import { isActive, mainNav } from "@/config/nav"
import { useInboxUnread } from "@/lib/api/hooks/inbox"
import { Logo } from "@/components/shared/logo"
import { WorkspaceSwitcher } from "@/components/layout/workspace-switcher"

export function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  // The pathname is unknown while prerendering dynamic routes; render without a highlight then.
  return (
    <Suspense fallback={<NavList pathname={null} onNavigate={onNavigate} />}>
      <CurrentNavLinks onNavigate={onNavigate} />
    </Suspense>
  )
}

function CurrentNavLinks({ onNavigate }: { onNavigate?: () => void }) {
  return <NavList pathname={usePathname()} onNavigate={onNavigate} />
}

function NavList({ pathname, onNavigate }: { pathname: string | null; onNavigate?: () => void }) {
  const badges = { inbox: useInboxUnread() }
  return (
    <nav aria-label="Main" className="flex flex-col gap-1.5">
      {mainNav.map((item) => {
        const active = pathname !== null && isActive(pathname, item)
        const count = item.badge && badges[item.badge]
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-12 items-center gap-5 rounded-full px-4 text-[17px] font-medium transition-colors",
              active ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-muted"
            )}
          >
            <item.icon className="size-[22px]" strokeWidth={1.6} aria-hidden />
            <span>{item.title}</span>
            {Boolean(count) && (
              <span className="ml-auto inline-flex h-7 min-w-7 items-center justify-center rounded-full bg-brand-soft/60 px-2 text-sm font-medium tabular-nums">
                {count}
                <span className="sr-only"> unread</span>
              </span>
            )}
          </Link>
        )
      })}
    </nav>
  )
}

export function AppSidebar() {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-sidebar px-[18px] pt-6 pb-8 lg:flex">
      <div className="px-2">
        <Logo />
      </div>
      <div className="mt-8 flex-1 overflow-y-auto p-0.5">
        <NavLinks />
      </div>
      <div className="mt-4">
        <WorkspaceSwitcher />
      </div>
    </aside>
  )
}
