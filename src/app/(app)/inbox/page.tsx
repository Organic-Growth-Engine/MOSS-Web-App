import { Suspense } from "react"
import type { Metadata } from "next"

import { LoadingBlock } from "@/components/shared/query-state"
import { InboxView } from "./inbox-view"

export const metadata: Metadata = { title: "Inbox" }

export default function InboxPage() {
  return (
    <Suspense fallback={<LoadingBlock className="h-[70dvh]" />}>
      <InboxView />
    </Suspense>
  )
}
