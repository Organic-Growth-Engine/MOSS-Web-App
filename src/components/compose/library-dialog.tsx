"use client";

import { useState } from "react";
import { Check, Search } from "lucide-react";

import { formatBytes, mediaFormatLabel } from "@/lib/format";
import type { MediaRef } from "@/lib/api/types";
import { useMediaList } from "@/lib/api/hooks/queries";
import { useDebounced } from "@/hooks/use-debounced";
import { cn } from "@/lib/utils";
import { MediaThumb } from "@/components/shared/media-thumb";
import { ErrorState, LoadingBlock } from "@/components/shared/query-state";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Pick one or more assets that are already in the library. */
export function LibraryDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: (assets: MediaRef[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<MediaRef[]>([]);
  const q = useDebounced(query.trim());
  const media = useMediaList({ q: q || undefined, pageSize: 24 }, open);
  const change = (o: boolean) => {
    onOpenChange(o);
    if (!o) setPicked([]);
  };
  const toggle = (asset: MediaRef) =>
    setPicked((p) => (p.some((m) => m.id === asset.id) ? p.filter((m) => m.id !== asset.id) : [...p, asset]));

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add from your assets</DialogTitle>
          <DialogDescription>Pick the images and videos for this post, in order.</DialogDescription>
        </DialogHeader>
        <label className="relative block">
          <Search className="absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search your assets…"
            aria-label="Search your assets"
            className="h-11 w-full rounded-xl border border-input bg-card pr-3 pl-10 text-sm"
          />
        </label>
        <div className="max-h-[50dvh] overflow-y-auto p-1">
          {media.isError ? (
            <ErrorState error={media.error} onRetry={() => media.refetch()} />
          ) : media.isPending ? (
            <LoadingBlock className="h-64" />
          ) : media.data.data.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">No assets found.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {media.data.data.map((asset) => {
                const order = picked.findIndex((m) => m.id === asset.id) + 1;
                return (
                  <li key={asset.id}>
                    <button type="button" aria-pressed={order > 0} onClick={() => toggle(asset)} className="block w-full rounded-xl text-left">
                      <span className="relative block">
                        <MediaThumb asset={asset} className={cn("aspect-[4/3] w-full", order > 0 && "ring-2 ring-brand")} />
                        {order > 0 && (
                          <span className="absolute top-2 right-2 flex size-6 items-center justify-center rounded-full bg-ink text-xs font-semibold text-white">
                            {order}
                          </span>
                        )}
                      </span>
                      <span className="mt-1.5 block truncate text-[13px] font-medium">{asset.name}</span>
                      <span className="text-xs text-muted-foreground">
                        {mediaFormatLabel(asset.format)} · {formatBytes(asset.sizeBytes)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => change(false)}>
            Cancel
          </Button>
          <Button
            disabled={!picked.length}
            onClick={() => {
              onAdd(picked);
              change(false);
            }}
          >
            <Check aria-hidden /> Add {picked.length || ""} {picked.length === 1 ? "asset" : "assets"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
