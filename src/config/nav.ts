import {
  ChartNoAxesColumn,
  CalendarDays,
  Folder,
  House,
  LayoutGrid,
  MessageSquareText,
  Plus,
  UsersRound,
  type LucideIcon,
} from "lucide-react"

export type NavItem = {
  title: string
  href: string
  icon: LucideIcon
  /** Which live count to show next to the item. */
  badge?: "inbox"
  /** Other routes that belong to this section (they highlight the item too). */
  also?: string[]
}

export const mainNav: NavItem[] = [
  { title: "Home", href: "/", icon: House },
  { title: "Create", href: "/compose", icon: Plus },
  { title: "Schedule", href: "/calendar", icon: CalendarDays, also: ["/posts"] },
  { title: "Inbox", href: "/inbox", icon: MessageSquareText, badge: "inbox" },
  { title: "Analytics", href: "/analytics", icon: ChartNoAxesColumn },
  { title: "Accounts", href: "/accounts", icon: UsersRound },
  { title: "Assets", href: "/media", icon: Folder },
  { title: "Workspaces", href: "/settings", icon: LayoutGrid },
]

/** Pages the search palette offers, including ones that live inside another section. */
export const searchablePages: { title: string; href: string }[] = [
  ...mainNav,
  { title: "All posts", href: "/posts" },
  { title: "Members", href: "/settings?tab=members" },
  { title: "Billing", href: "/settings?tab=billing" },
  { title: "Settings", href: "/settings" },
]

/** Bottom tab bar on mobile; everything else lives under "More". */
export const mobileTabs = ["/", "/calendar", "/compose", "/inbox"]

const within = (pathname: string, href: string) =>
  href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)

export function isActive(pathname: string, item: Pick<NavItem, "href" | "also">) {
  return within(pathname, item.href) || Boolean(item.also?.some((href) => within(pathname, href)))
}

export function titleFor(pathname: string) {
  if (within(pathname, "/posts")) return "Posts"
  return mainNav.find((n) => isActive(pathname, n))?.title
}
