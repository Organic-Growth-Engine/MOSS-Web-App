"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, CircleX, Layers, LoaderCircle } from "lucide-react";

import { errorMessage } from "@/lib/api/errors";
import { formatBytes } from "@/lib/format";
import type { Platform } from "@/lib/api/types";
import { useCreatePost, useUploadMedia } from "@/lib/api/hooks/queries";
import { defaultFormat } from "@/config/platforms";
import { cn } from "@/lib/utils";
import { Panel, PanelTitle } from "@/components/shared/panel";

type Row = { id: number; name: string; size: number; state: "working" | "done" | "failed"; detail?: string; postId?: string };

/** "spring-still_life.jpg" → "Spring still life" */
function titleFrom(fileName: string) {
  const words = fileName.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1, 120) : "Untitled post";
}

/** Uploads several files and makes one draft per file, addressed to the platforms picked in the composer. */
export function BulkUpload({ platforms }: { platforms: Platform[] }) {
  const upload = useUploadMedia();
  const create = useCreatePost();
  const [rows, setRows] = useState<Row[]>([]);
  const [over, setOver] = useState(false);
  const busy = rows.some((r) => r.state === "working");

  const start = async (files: File[]) => {
    const batch = files.map((file, i) => ({ file, id: rows.length + i }));
    setRows((r) => [...r, ...batch.map(({ file, id }) => ({ id, name: file.name, size: file.size, state: "working" as const }))]);
    const set = (id: number, patch: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    for (const { file, id } of batch) {
      try {
        const asset = await upload.mutateAsync({ file });
        const post = await create.mutateAsync({
          title: titleFrom(file.name),
          caption: "",
          mediaIds: [asset.id],
          destinations: platforms.map((platform) => ({ platform, format: defaultFormat(platform, asset.kind) })),
        });
        set(id, { state: "done", postId: post.id });
      } catch (e) {
        set(id, { state: "failed", detail: errorMessage(e) });
      }
    }
  };

  return (
    <Panel>
      <PanelTitle>Bulk Upload</PanelTitle>
      <p className="mt-1 text-sm text-muted-foreground">
        Each file becomes its own draft, ready for a caption and a time.
      </p>
      <label
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          if (!busy) start([...e.dataTransfer.files]);
        }}
        className={cn(
          "mt-5 flex min-h-56 cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-within:border-ring",
          over ? "border-brand bg-primary-soft" : "hover:bg-muted/50",
        )}
      >
        <span className="flex size-12 items-center justify-center rounded-2xl bg-primary-soft">
          <Layers className="size-6" strokeWidth={1.6} aria-hidden />
        </span>
        <span className="mt-1 text-base font-semibold">{busy ? "Uploading…" : "Drop files here or choose them"}</span>
        <span className="text-sm text-muted-foreground">JPG, PNG, WEBP, MP4 or MOV</span>
        <input
          type="file"
          multiple
          accept="image/*,video/*"
          className="sr-only"
          disabled={busy}
          onChange={(e) => {
            start([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </label>
      {rows.length > 0 && (
        <ul className="mt-5 divide-y" aria-live="polite">
          {rows.map((r) => (
            <li key={r.id} className="flex items-center gap-3 py-3 text-sm">
              {r.state === "working" ? (
                <LoaderCircle className="size-5 shrink-0 animate-spin text-muted-foreground" aria-label="Uploading" />
              ) : r.state === "done" ? (
                <CircleCheck className="size-5 shrink-0 text-success" aria-label="Draft created" />
              ) : (
                <CircleX className="size-5 shrink-0 text-destructive" aria-label="Failed" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{r.name}</span>
                <span className={cn("text-xs", r.detail ? "text-destructive" : "text-muted-foreground")}>
                  {r.detail ?? formatBytes(r.size)}
                </span>
              </span>
              {r.postId && (
                <Link href={`/compose?postId=${r.postId}`} className="font-semibold underline-offset-4 hover:underline">
                  Edit draft
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
