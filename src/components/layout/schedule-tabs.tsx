"use client"

import { useRouter } from "next/navigation"
import { CalendarDays, Rows3 } from "lucide-react"

import { usePostCounts } from "@/lib/api/hooks/queries"
import { Segmented } from "@/components/shared/segmented"

/** Schedule has two views of the same posts: the calendar and the full list. */
export function ScheduleTabs({ current }: { current: "/calendar" | "/posts" }) {
  const router = useRouter()
  const total = usePostCounts().data?.all
  return (
    <Segmented
      label="Schedule view"
      value={current}
      onChange={(href) => router.push(href)}
      items={[
        { value: "/calendar", label: "Calendar", icon: CalendarDays },
        { value: "/posts", label: "All posts", icon: Rows3, meta: total },
      ]}
    />
  )
}
