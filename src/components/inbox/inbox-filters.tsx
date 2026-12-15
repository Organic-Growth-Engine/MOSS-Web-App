"use client"

import { Archive, CalendarClock, Mail, MessageCircleMore, UsersRound } from "lucide-react"

import type { Platform } from "@/lib/api/types"
import { LIVE_PLATFORMS, platformMeta } from "@/config/platforms"
import { cn } from "@/lib/utils"
import { PlatformTile } from "@/components/shared/platform-icon"
import { NativeSelect } from "@/components/ui/native-select"
import { Switch } from "@/components/ui/switch"

export type FilterFlags = { unread: boolean; leads: boolean; mine: boolean; followUp: boolean; archived: boolean }

const rows = [
  { key: "unread", label: "Unread", icon: Mail },
  { key: "leads", label: "Leads only", icon: MessageCircleMore },
  { key: "mine", label: "Assigned to me", icon: UsersRound },
  { key: "followUp", label: "Follow-up", icon: CalendarClock },
  { key: "archived", label: "Archived", icon: Archive },
] as const

export function AccountFilter({
  platform,
  onPlatform,
  counts,
}: {
  platform: Platform | ""
  onPlatform: (p: Platform | "") => void
  counts: Partial<Record<Platform, number>>
}) {
  return (
    <div>
      <NativeSelect
        aria-label="Filter by account"
        className="w-full font-medium"
        value={platform}
        onChange={(e) => onPlatform(e.target.value as Platform | "")}
      >
        <option value="">All Accounts</option>
        {LIVE_PLATFORMS.map((p) => (
          <option key={p} value={p}>
            {platformMeta[p].name}
          </option>
        ))}
      </NativeSelect>
      <ul className="mt-3 space-y-0.5">
        {LIVE_PLATFORMS.map((p) => (
          <li key={p}>
            <button
              type="button"
              aria-pressed={platform === p}
              onClick={() => onPlatform(platform === p ? "" : p)}
              className={cn(
                "flex h-11 w-full items-center gap-3 rounded-xl px-2 text-[15px] transition-colors",
                platform === p ? "bg-primary-soft" : "hover:bg-muted"
              )}
            >
              <PlatformTile platform={p} size="sm" />
              {platformMeta[p].name}
              <span className="ml-auto inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-muted px-1.5 text-[13px] tabular-nums">
                {counts[p] ?? 0}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function FlagFilters({ flags, onChange }: { flags: FilterFlags; onChange: (f: Partial<FilterFlags>) => void }) {
  return (
    <div>
      <h2 className="text-[17px] font-bold tracking-tight">Filters</h2>
      <div className="mt-3 space-y-1">
        {rows.map(({ key, label, icon: Icon }) => (
          <label key={key} className="flex h-10 cursor-pointer items-center gap-3 text-[15px]">
            <Icon className="size-[18px] shrink-0" strokeWidth={1.6} aria-hidden />
            {label}
            <Switch className="ml-auto" checked={flags[key]} onCheckedChange={(checked) => onChange({ [key]: checked })} />
          </label>
        ))}
      </div>
    </div>
  )
}
