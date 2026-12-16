"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Bookmark, Heart, MessageCircle, Monitor, MoreHorizontal, Send, Smartphone } from "lucide-react";

import { destinationFormatLabel } from "@/lib/format";
import type { DestinationFormat, MediaRef, Platform } from "@/lib/api/types";
import { platformMeta } from "@/config/platforms";
import { cn } from "@/lib/utils";
import { MediaThumb } from "@/components/shared/media-thumb";
import { Panel, PanelTitle } from "@/components/shared/panel";
import { PlatformIcon, platformTextColor } from "@/components/shared/platform-icon";
import { Button } from "@/components/ui/button";

/** These networks show the text above the media. */
const textFirst: Platform[] = ["linkedin", "facebook", "x"];

export function PostPreview({
  platforms,
  active,
  onActive,
  initials,
  name,
  caption,
  title,
  format,
  media,
}: {
  platforms: Platform[];
  active?: Platform;
  onActive: (p: Platform) => void;
  initials: string;
  name?: string;
  caption: string;
  title?: string;
  format?: DestinationFormat;
  media: MediaRef[];
}) {
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const index = active ? platforms.indexOf(active) : -1;
  const step = (by: number) => onActive(platforms[(index + by + platforms.length) % platforms.length]);
  const cover = media[0];
  const account = (name ?? "").replace(/^@/, "");
  const above = active && textFirst.includes(active);

  const text = (
    <p className="line-clamp-6 px-2 text-[15px] leading-relaxed break-words whitespace-pre-wrap">
      {!above && <strong className="font-semibold">{account} </strong>}
      {caption || <span className="text-muted-foreground">Your caption will appear here.</span>}
    </p>
  );

  return (
    <Panel className="p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <PanelTitle className="text-xl">Preview</PanelTitle>
        <div className="flex rounded-2xl border" role="radiogroup" aria-label="Preview size">
          {(
            [
              ["desktop", Monitor],
              ["mobile", Smartphone],
            ] as const
          ).map(([id, Icon]) => (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={device === id}
              aria-label={id === "desktop" ? "Desktop" : "Mobile"}
              onClick={() => setDevice(id)}
              className={cn("flex h-11 w-[52px] items-center justify-center rounded-2xl", device === id ? "bg-primary-soft" : "hover:bg-muted")}
            >
              <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            </button>
          ))}
        </div>
      </div>

      {!active ? (
        <p className="mt-4 rounded-2xl border border-dashed py-20 text-center text-sm text-muted-foreground">
          Pick a platform to see your post.
        </p>
      ) : (
        <>
          <div className="mt-4 flex rounded-2xl border" role="tablist" aria-label="Preview platform">
            {platforms.map((p) => (
              <button
                key={p}
                type="button"
                role="tab"
                aria-selected={p === active}
                onClick={() => onActive(p)}
                className={cn("flex h-[52px] flex-1 items-center justify-center rounded-2xl", p === active ? "bg-primary-soft" : "hover:bg-muted")}
              >
                <PlatformIcon platform={p} title={platformMeta[p].name} strokeWidth={2} className={platformTextColor[p]} />
              </button>
            ))}
          </div>

          <article className={cn("mx-auto mt-5 space-y-3 rounded-[20px] border p-3.5 pb-5 transition-[max-width]", device === "mobile" && "max-w-[290px]")}>
            <div className="flex items-center gap-3 px-1.5 pt-1">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-black text-xs font-bold text-white">{initials}</span>
              <p className="min-w-0 truncate text-[15px] font-semibold">
                {account} <span className="font-normal text-muted-foreground">· {format ? destinationFormatLabel[format] : "now"}</span>
              </p>
              <MoreHorizontal className="ml-auto size-5 shrink-0" aria-hidden />
            </div>
            {above && text}
            {cover ? (
              <div className="relative">
                <MediaThumb
                  asset={cover}
                  className={cn("w-full rounded-2xl", cover.kind === "video" ? "aspect-square" : "aspect-[5/3]", device === "mobile" && "aspect-[4/5]")}
                  iconClassName="size-12"
                />
                {media.length > 1 && (
                  <span className="absolute top-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-xs font-medium text-white">
                    1/{media.length}
                  </span>
                )}
              </div>
            ) : (
              !above && (
                <div className="flex aspect-[5/3] items-center justify-center rounded-2xl bg-muted text-sm text-muted-foreground">
                  Add media to see it here
                </div>
              )
            )}
            {active === "youtube" && title && <p className="px-2 text-base font-bold">{title}</p>}
            <div aria-hidden className="flex items-center gap-4 px-2 [&_svg]:size-6 [&_svg]:stroke-[1.6]">
              <Heart /> <MessageCircle /> <Send /> <Bookmark className="ml-auto" />
            </div>
            {!above && text}
          </article>

          <div className="mt-5 flex items-center justify-center gap-5 text-base text-muted-foreground tabular-nums">
            <Button variant="ghost" size="icon-sm" aria-label="Previous platform" disabled={platforms.length < 2} onClick={() => step(-1)}>
              <ArrowLeft className="size-5" aria-hidden />
            </Button>
            {index + 1} / {platforms.length}
            <Button variant="ghost" size="icon-sm" aria-label="Next platform" disabled={platforms.length < 2} onClick={() => step(1)}>
              <ArrowRight className="size-5" aria-hidden />
            </Button>
          </div>
        </>
      )}
    </Panel>
  );
}
