"use client";

import { useState } from "react";

import { errorMessage } from "@/lib/api/errors";
import { useAddMediaFromLink } from "@/lib/api/hooks/queries";
import type { MediaRef } from "@/lib/api/types";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

/** Gateway mode: adds an image or video that is already on the web. */
export function LinkMediaDialog({
  open,
  onOpenChange,
  onAdd,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onAdd: (assets: MediaRef[]) => void;
}) {
  const [url, setUrl] = useState("");
  const add = useAddMediaFromLink();
  const change = (o: boolean) => {
    onOpenChange(o);
    if (!o) {
      setUrl("");
      add.reset();
    }
  };
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add media from a link</DialogTitle>
          <DialogDescription>
            Each platform downloads the file itself, so the address has to be public.
          </DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            add.mutate(url, {
              onSuccess: (asset) => {
                onAdd([asset]);
                change(false);
              },
            });
          }}
          className="space-y-4"
        >
          <label className="block text-[13px] font-medium">
            Image or video address
            <input
              type="url"
              autoFocus
              value={url}
              placeholder="https://example.com/photo.jpg"
              onChange={(e) => setUrl(e.target.value)}
              aria-invalid={add.isError}
              aria-describedby={add.isError ? "link-media-error" : undefined}
              className="mt-1.5 h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm"
            />
          </label>
          {add.isError && (
            <p id="link-media-error" role="alert" className="text-sm text-destructive">
              {errorMessage(add.error)}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => change(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!url.trim() || add.isPending}>
              {add.isPending ? "Checking…" : "Add media"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
