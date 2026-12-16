"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Bookmark,
  CalendarDays,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  Clock,
  Hash,
  Image as ImageIcon,
  Images,
  Layers,
  Link2,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Video,
  X,
  Zap,
} from "lucide-react";

import { apiConfig } from "@/lib/api/config";
import { errorMessage } from "@/lib/api/errors";
import { isLinkedMedia } from "@/lib/api/gateway-mode/store";
import { now } from "@/lib/clock";
import {
  addDays,
  dateKeyInTz,
  destinationFormatLabel,
  formatInTz,
  formatTime,
  timeAgo,
  timezoneLabel,
  zonedToIso,
} from "@/lib/format";
import type { MediaRef, Platform, Post, PostInput, SocialAccount, Workspace } from "@/lib/api/types";
import {
  useBestTimes,
  useCreatePost,
  useGenerateMetadata,
  usePost,
  usePublishPost,
  useSchedulePost,
  useSocialAccounts,
  useSuggestHashtags,
  useUpdatePost,
  useUploadMedia,
} from "@/lib/api/hooks/queries";
import { useWorkspace } from "@/lib/api/hooks/workspace-context";
import { LIVE_PLATFORMS, defaultFormat, platformMeta } from "@/config/platforms";
import { cn } from "@/lib/utils";
import { BulkUpload } from "@/components/compose/bulk-upload";
import { LibraryDialog } from "@/components/compose/library-dialog";
import { LinkMediaDialog } from "@/components/compose/link-media-dialog";
import { PostPreview } from "@/components/compose/post-preview";
import { PageHeader } from "@/components/layout/page-header";
import { isEditable } from "@/components/posts/post-actions";
import { Callout } from "@/components/shared/callout";
import { EmojiPicker } from "@/components/shared/emoji-picker";
import { MediaThumb } from "@/components/shared/media-thumb";
import { Panel } from "@/components/shared/panel";
import { PlatformTile } from "@/components/shared/platform-icon";
import { ErrorState, LoadingBlock, Notice, type NoticeState } from "@/components/shared/query-state";
import { Segmented } from "@/components/shared/segmented";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Override = { captionOverride: string | null; title: string | null };
/** What the main button does with the post. */
type PostingMode = "publish" | "schedule" | "draft";
type Draft = {
  title: string;
  caption: string;
  link: string;
  media: MediaRef[];
  selected: Platform[];
  overrides: Partial<Record<Platform, Override>>;
  mode: PostingMode;
  date: string;
  time: string;
};

const usable = (a?: SocialAccount) => a && (a.status === "connected" || a.status === "expires_soon");

export default function ComposePage() {
  return (
    <Suspense fallback={<LoadingBlock className="h-96" />}>
      <Compose />
    </Suspense>
  );
}

function Compose() {
  const params = useSearchParams();
  const postId = params.get("postId");
  // A post this composer just created keeps the same composer instance (no reload, no remount).
  const [ownId, setOwnId] = useState<string | null>(null);
  const [draftSession, setDraftSession] = useState(0);
  // Navigating from ?postId=… back to a plain /compose starts a fresh composer.
  const [prevPostId, setPrevPostId] = useState(postId);
  if (postId !== prevPostId) {
    setPrevPostId(postId);
    if (!postId) {
      setOwnId(null);
      setDraftSession((n) => n + 1);
    }
  }
  const openedId = postId && postId !== ownId ? postId : null;
  const workspace = useWorkspace();
  const accounts = useSocialAccounts();
  const post = usePost(openedId);
  const failed = [workspace, accounts, ...(openedId ? [post] : [])].find((q) => q.isError);

  if (failed) return <ErrorState error={failed.error} onRetry={() => failed.refetch()} />;
  if (!workspace.data || !accounts.data || (openedId && !post.data)) {
    return (
      <div className="space-y-6">
        <LoadingBlock className="h-16 max-w-md" />
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_370px] 2xl:grid-cols-[minmax(0,1fr)_500px]">
          <LoadingBlock className="h-[640px]" />
          <LoadingBlock className="h-[520px]" />
        </div>
      </div>
    );
  }
  if (openedId && post.data && !isEditable(post.data)) {
    return (
      <Callout
        tone="info"
        title="This post can't be edited"
        action={
          <Link href={`/posts/${post.data.id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            View post
          </Link>
        }
      >
        It has already been published. Duplicate it to reuse the content.
      </Callout>
    );
  }
  return (
    <Composer
      key={openedId ?? `new-${draftSession}`}
      workspace={workspace.data}
      accounts={accounts.data.data}
      post={openedId ? (post.data ?? null) : null}
      onCreated={setOwnId}
      startInBulk={!postId && params.get("mode") === "bulk"}
    />
  );
}

function initialDraft(post: Post | null, workspace: Workspace, defaults: Record<Platform, SocialAccount | undefined>): Draft {
  const tz = workspace.timezone;
  const at = post?.publishAt ?? zonedToIso(addDays(dateKeyInTz(now(), tz), 1), "10:00", tz);
  return {
    title: post?.title ?? "",
    caption: post?.caption ?? "",
    link: post?.link ?? "",
    media: post?.media ?? [],
    selected: post ? post.destinations.map((d) => d.platform) : LIVE_PLATFORMS.filter((p) => usable(defaults[p])),
    overrides: Object.fromEntries(
      (post?.destinations ?? []).map((d) => [d.platform, { captionOverride: d.captionOverride ?? null, title: d.title ?? null }]),
    ),
    mode: !apiConfig.canSchedule
      ? "publish"
      : post && post.status !== "scheduled" && !post.publishAt
        ? "draft"
        : "schedule",
    date: dateKeyInTz(at, tz),
    time: formatInTz(at, tz, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" }),
  };
}

function Composer({
  workspace,
  accounts,
  post,
  onCreated,
  startInBulk,
}: {
  workspace: Workspace;
  accounts: SocialAccount[];
  post: Post | null;
  onCreated: (id: string) => void;
  startInBulk: boolean;
}) {
  const router = useRouter();
  const tz = workspace.timezone;
  const defaults = useMemo(
    () =>
      Object.fromEntries(LIVE_PLATFORMS.map((p) => [p, accounts.find((a) => a.platform === p && a.isDefault)])) as Record<
        Platform,
        SocialAccount | undefined
      >,
    [accounts],
  );
  const [draft, setDraft] = useState<Draft>(() => initialDraft(post, workspace, defaults));
  const [postId, setPostId] = useState(post?.id ?? null);
  const [status, setStatus] = useState(post?.status ?? "draft");
  const [savedAt, setSavedAt] = useState<string | null>(post?.updatedAt ?? null);
  const [dirty, setDirty] = useState(false);
  const [notice, setNotice] = useState<NoticeState>(null);
  const [activePreview, setActivePreview] = useState<Platform | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [bulk, setBulk] = useState(startInBulk && !apiConfig.gatewayMode);
  // Follow ?mode=bulk when it arrives while the composer is already open (the "What's new" link).
  const [prevStartInBulk, setPrevStartInBulk] = useState(startInBulk);
  if (startInBulk !== prevStartInBulk) {
    setPrevStartInBulk(startInBulk);
    setBulk(startInBulk && !apiConfig.gatewayMode);
  }
  const captionInput = useRef<HTMLTextAreaElement>(null);
  const bestTimes = useBestTimes().data;

  const create = useCreatePost();
  const update = useUpdatePost();
  const schedulePost = useSchedulePost();
  const publishPost = usePublishPost();
  const hashtags = useSuggestHashtags();
  const metadata = useGenerateMetadata();
  const thinking = hashtags.isPending || metadata.isPending;
  const upload = useUploadMedia();
  const busy = [create, update, schedulePost, publishPost].some((m) => m.isPending);

  const autosaveTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const edit = (patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
    clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => autosave.current(), 2000);
  };
  useEffect(() => () => clearTimeout(autosaveTimer.current), []);
  const setOverride = (p: Platform, patch: Partial<Override>) =>
    edit({
      overrides: {
        ...draft.overrides,
        [p]: { captionOverride: null, title: null, ...draft.overrides[p], ...patch },
      },
    });

  const { selected, caption, media } = draft;
  const preview = activePreview && selected.includes(activePreview) ? activePreview : selected[0];
  const formatOf = (p: Platform) => defaultFormat(p, media[0]?.kind ?? null);
  const captionFor = (p: Platform) => draft.overrides[p]?.captionOverride ?? caption;
  const needsReconnect = selected.filter((p) => !usable(defaults[p]));
  const publishAt = zonedToIso(draft.date, draft.time, tz);
  const zone = timezoneLabel(tz, new Date(publishAt));
  const mediaProblem =
    media[0] && media[0].kind !== "video" && selected.includes("youtube")
      ? "YouTube Shorts need a video. Put one first, or leave YouTube out."
      : apiConfig.gatewayMode && !media.every(isLinkedMedia)
        ? "Uploaded files can't be published yet. Remove them and add the media from a public link."
        : null;
  // The counter follows the strictest platform that uses the shared caption.
  const strictest = selected
    .filter((p) => draft.overrides[p]?.captionOverride == null)
    .sort((a, b) => (platformMeta[a].charLimit ?? Infinity) - (platformMeta[b].charLimit ?? Infinity))[0];
  const limit = strictest ? (platformMeta[strictest].charLimit ?? 2200) : 2200;

  const slotOf = (key: string) => new Date(`${key}T12:00:00Z`).getUTCDay();
  const isBestTime = bestTimes?.slots.some((s) => s.weekday === slotOf(draft.date) && `${String(s.hour).padStart(2, "0")}:00` === draft.time);
  const applyBestTime = () => {
    const today = dateKeyInTz(now(), tz);
    const next = Array.from({ length: 8 }, (_, i) => addDays(today, i))
      .flatMap((date) =>
        (bestTimes?.slots ?? [])
          .filter((s) => s.weekday === slotOf(date))
          .map((s) => ({ date, time: `${String(s.hour).padStart(2, "0")}:00` })),
      )
      .sort((a, b) => `${a.date}${a.time}`.localeCompare(`${b.date}${b.time}`))
      .find((s) => new Date(zonedToIso(s.date, s.time, tz)) > now());
    if (next) edit(next);
  };

  const body = (): PostInput => ({
    title: draft.title.trim() || "Untitled post",
    caption,
    link: draft.link.trim() || null,
    mediaIds: media.map((m) => m.id),
    publishAt: draft.mode === "schedule" || status === "scheduled" ? publishAt : null,
    destinations: selected.map((p) => ({
      platform: p,
      format: formatOf(p),
      captionOverride: draft.overrides[p]?.captionOverride ?? null,
      title: p === "youtube" ? (draft.overrides.youtube?.title ?? null) : null,
    })),
  });

  const persist = async () => {
    const saved = postId
      ? await update.mutateAsync({ postId, body: body() })
      : await create.mutateAsync(body());
    if (!postId) {
      setPostId(saved.id);
      onCreated(saved.id);
      router.replace(`/compose?postId=${saved.id}`, { scroll: false });
    }
    setSavedAt(new Date().toISOString());
    setDirty(false);
    return saved;
  };

  const run = async (action: "draft" | "schedule" | "publish") => {
    setNotice(null);
    try {
      const saved = await persist();
      if (action === "draft") {
        setNotice({ tone: "info", text: status === "scheduled" ? "Changes saved." : "Draft saved." });
      } else if (action === "schedule") {
        const scheduled = await schedulePost.mutateAsync({ postId: saved.id, publishAt });
        setStatus(scheduled.status);
        setNotice({
          tone: "success",
          text: `Scheduled for ${formatInTz(publishAt, tz, { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} to ${selected.length} ${selected.length === 1 ? "account" : "accounts"}.`,
        });
      } else {
        await publishPost.mutateAsync(saved.id);
        router.push(`/posts/${saved.id}`);
      }
    } catch (error) {
      setNotice({ tone: "danger", text: errorMessage(error) });
    }
  };

  // Autosave edits to an existing draft, 2s after the last change.
  const autosave = useRef<() => void>(() => {});
  useEffect(() => {
    autosave.current = () => {
      if (dirty && postId && status === "draft" && !busy) persist().catch(() => {});
    };
  });

  const canSelect = (p: Platform) =>
    selected.includes(p) ||
    // An offline gateway service shouldn't stop anyone from writing drafts for it.
    Boolean(defaults[p] && (apiConfig.gatewayMode || defaults[p].status !== "not_connected"));
  const togglePlatform = (platform: Platform) =>
    edit({
      selected: selected.includes(platform)
        ? selected.filter((item) => item !== platform)
        : LIVE_PLATFORMS.filter((p) => p === platform || selected.includes(p)),
    });

  const addMedia = (assets: MediaRef[]) =>
    setDraft((d) => ({ ...d, media: [...d.media, ...assets.filter((a) => !d.media.some((m) => m.id === a.id))] }));
  const onUpload = async (files: FileList | null) => {
    // Copy first: the input is cleared right after, which empties its live FileList.
    const picked = [...(files ?? [])];
    for (const file of picked) {
      try {
        addMedia([await upload.mutateAsync({ file })]);
        edit({});
      } catch (e) {
        setNotice({ tone: "danger", text: errorMessage(e) });
      }
    }
  };
  const uploadInput = (accept: string) => (
    <input
      type="file"
      multiple
      accept={accept}
      className="sr-only"
      disabled={upload.isPending}
      onChange={(e) => {
        onUpload(e.target.files);
        e.target.value = "";
      }}
    />
  );
  const insert = (text: string) => {
    const el = captionInput.current;
    const [start, end] = [el?.selectionStart ?? caption.length, el?.selectionEnd ?? caption.length];
    edit({ caption: caption.slice(0, start) + text + caption.slice(end) });
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + text.length, start + text.length);
    });
  };
  const suggestHashtags = () =>
    hashtags.mutate(
      { caption, platforms: selected },
      {
        onSuccess: ({ hashtags: tags }) => edit({ caption: `${caption.replace(/(\s*#\S+)+\s*$/, "")} ${tags.join(" ")}` }),
        onError: (e) => setNotice({ tone: "danger", text: errorMessage(e) }),
      },
    );

  const writeCaptions = () => {
    setNotice(null);
    metadata.mutate(
      { caption, title: draft.title, platforms: selected },
      {
        onSuccess: ({ data }) => {
          if (data.length === 1 && selected.length === 1) return edit({ caption: data[0].caption });
          edit({
            overrides: {
              ...draft.overrides,
              ...Object.fromEntries(
                data.map((m) => [m.platform, { captionOverride: m.caption, title: draft.overrides[m.platform]?.title ?? null }]),
              ),
            },
          });
          setNotice({ tone: "success", text: `Wrote a caption for ${data.length} platforms. Check each one in the preview before you post.` });
        },
        onError: (e) => setNotice({ tone: "danger", text: errorMessage(e) }),
      },
    );
  };

  const saveLabel =
    busy || (dirty && postId && status === "draft")
      ? "Saving…"
      : dirty
        ? "Unsaved changes"
        : savedAt
          ? `Saved ${timeAgo(savedAt, post && savedAt === post.updatedAt ? now() : new Date())}`
          : "Not saved yet";
  const primary = {
    publish: { label: "Publish Now", icon: Send },
    schedule: { label: "Schedule Post", icon: CalendarDays },
    draft: { label: "Save Draft", icon: Bookmark },
  }[draft.mode];
  const tool =
    "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl border bg-card hover:bg-muted focus-within:outline-2 focus-within:outline-ring [&_svg]:size-[22px] [&_svg]:stroke-[1.6]";

  return (
    <div className="space-y-4">
      <PageHeader
        title={post ? "Edit post" : "Create"}
        description="Craft, customise and publish across all your platforms."
      />
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_370px] 2xl:grid-cols-[minmax(0,1fr)_500px]">
        <div className="min-w-0 space-y-4">
          {!post && (
            <Segmented
              grow
              label="Ways to create"
              value={bulk ? "bulk" : "new"}
              onChange={(v) => {
                if (v === "assets") {
                  setBulk(false);
                  setLibraryOpen(true);
                } else setBulk(v === "bulk");
              }}
              className="rounded-[20px] p-0"
              itemClassName="h-[52px] rounded-[20px] px-3 sm:text-[15px] 2xl:text-base"
              items={[
                { value: "new", label: "New Post", icon: Pencil },
                { value: "ai", label: "AI Create", icon: Sparkles, meta: "Soon", disabled: true },
                {
                  value: "bulk",
                  label: "Bulk Upload",
                  icon: Layers,
                  ...(apiConfig.gatewayMode && { meta: "Soon", disabled: true }),
                },
                { value: "assets", label: "From Assets", icon: ImageIcon },
              ]}
            />
          )}

          {bulk ? (
            <BulkUpload platforms={selected} />
          ) : (
            <Panel className="space-y-5 p-4 sm:p-6">
              <div>
                <h2 className="text-base font-semibold">Post to</h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-4">
                  <DropdownMenu>
                    <DropdownMenuTrigger className="flex h-12 w-full items-center gap-3 rounded-2xl border bg-card px-3.5 text-left shadow-xs sm:w-[264px]">
                      <span className="flex">
                        {selected.slice(0, 3).map((p) => (
                          <PlatformTile key={p} platform={p} size="xs" className="-ml-1.5 size-6 rounded-full ring-2 ring-card first:ml-0" />
                        ))}
                      </span>
                      <span className="truncate font-medium">
                        {selected.length === 0
                          ? "Choose accounts"
                          : selected.length === LIVE_PLATFORMS.filter((p) => usable(defaults[p])).length && !needsReconnect.length
                            ? `All Selected (${selected.length})`
                            : `${selected.length} selected`}
                      </span>
                      <ChevronDown className="ml-auto size-4 shrink-0" aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="min-w-72">
                      {LIVE_PLATFORMS.map((p) => (
                        <DropdownMenuCheckboxItem
                          key={p}
                          checked={selected.includes(p)}
                          disabled={!canSelect(p)}
                          onCheckedChange={() => togglePlatform(p)}
                        >
                          <PlatformTile platform={p} size="sm" />
                          <span className="min-w-0">
                            <span className="block truncate">{defaults[p]?.displayName ?? platformMeta[p].name}</span>
                            <span className="block text-xs text-muted-foreground">
                              {platformMeta[p].name}
                              {defaults[p]?.status === "expired" && " · Needs reconnecting"}
                              {!canSelect(p) ? " · Not connected" : defaults[p]?.status === "not_connected" && " · Offline"}
                            </span>
                          </span>
                        </DropdownMenuCheckboxItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                  <div className="flex flex-wrap items-center gap-[11px] sm:gap-6">
                    {LIVE_PLATFORMS.map((p) => {
                      const on = selected.includes(p);
                      return (
                        <button
                          key={p}
                          type="button"
                          aria-pressed={on}
                          disabled={!canSelect(p)}
                          title={canSelect(p) ? platformMeta[p].name : `Connect ${platformMeta[p].name} in Accounts first`}
                          onClick={() => togglePlatform(p)}
                          className="relative rounded-xl disabled:cursor-not-allowed"
                        >
                          <PlatformTile platform={p} className={cn("size-11 transition", !on && "opacity-35 grayscale")} />
                          {on && (
                            <span className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-ink text-white ring-2 ring-card">
                              <Check className="size-3" strokeWidth={3} aria-hidden />
                            </span>
                          )}
                        </button>
                      );
                    })}
                    <Link href="/accounts" aria-label="Connect another account" title="Connect another account" className={cn(tool, "shadow-xs")}>
                      <Plus aria-hidden />
                    </Link>
                  </div>
                </div>
                {needsReconnect.length > 0 && apiConfig.gatewayMode && (
                  <p className="mt-3 text-sm text-warning">
                    {needsReconnect.map((p) => platformMeta[p].name).join(", ")} {needsReconnect.length === 1 ? "is" : "are"} offline
                    in End-Services. You can save a draft, but not publish there yet.
                  </p>
                )}
                {needsReconnect.length > 0 && !apiConfig.gatewayMode && (
                  <p className="mt-3 text-sm text-warning">
                    {needsReconnect.map((p) => platformMeta[p].name).join(", ")} {needsReconnect.length === 1 ? "needs" : "need"}{" "}
                    <Link href="/accounts" className="font-semibold underline underline-offset-2">
                      reconnecting
                    </Link>{" "}
                    before this can publish there.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border bg-background/60 p-3 focus-within:border-ring/60 dark:bg-muted/30">
                <textarea
                  ref={captionInput}
                  aria-label="Caption"
                  value={caption}
                  onChange={(e) => edit({ caption: e.target.value })}
                  placeholder="What would you like to share?"
                  className="field-sizing-content max-h-80 min-h-24 w-full resize-none bg-transparent px-1 py-1.5 text-[17px] leading-relaxed outline-none focus-visible:shadow-none focus-visible:outline-none"
                />
                <p className={cn("text-right text-sm tabular-nums", caption.length > limit ? "text-destructive" : "text-muted-foreground")}>
                  {strictest && caption.length > limit && `Too long for ${platformMeta[strictest].name} · `}
                  {caption.length.toLocaleString()} / {limit.toLocaleString()}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {apiConfig.gatewayMode ? (
                    <button type="button" aria-label="Add media from a link" title="Add media from a link" className={tool} onClick={() => setLinkOpen(true)}>
                      <Link2 aria-hidden />
                    </button>
                  ) : (
                    <>
                      <label className={tool} title="Add images">
                        <ImageIcon aria-hidden />
                        <span className="sr-only">Add images</span>
                        {uploadInput("image/*")}
                      </label>
                      <label className={tool} title="Add a video">
                        <Video aria-hidden />
                        <span className="sr-only">Add a video</span>
                        {uploadInput("video/*")}
                      </label>
                    </>
                  )}
                  <button type="button" aria-label="Add from assets" title="Add from assets" className={tool} onClick={() => setLibraryOpen(true)}>
                    <Images aria-hidden />
                  </button>
                  <EmojiPicker onPick={insert} className={tool} />
                  <button type="button" aria-label="Add a hashtag" title="Add a hashtag" className={tool} onClick={() => insert("#")}>
                    <Hash aria-hidden />
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      disabled={!caption.trim() || thinking}
                      title={caption.trim() ? undefined : "Write a caption first"}
                      className={buttonVariants({ variant: "secondary" })}
                    >
                      <Sparkles aria-hidden /> {thinking ? "Thinking…" : "AI Assist"}
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="min-w-64">
                      <DropdownMenuItem disabled={!selected.length} onClick={writeCaptions}>
                        Write a caption for each platform
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={suggestHashtags}>Suggest hashtags</DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              <div>
                <ul className="flex flex-wrap gap-4">
                  {media.map((m) => (
                    <li key={m.id} className="relative w-[calc(50%-0.5rem)] sm:w-[142px]">
                      <MediaThumb asset={m} className="h-[104px] w-full rounded-2xl" />
                      <button
                        type="button"
                        aria-label={`Remove ${m.name}`}
                        onClick={() => edit({ media: media.filter((x) => x.id !== m.id) })}
                        className="absolute -top-2 -right-2 flex size-6 items-center justify-center rounded-full bg-ink text-white ring-2 ring-card"
                      >
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </li>
                  ))}
                  <li className="w-[calc(50%-0.5rem)] sm:w-[142px]">
                    {apiConfig.gatewayMode ? (
                      <button
                        type="button"
                        aria-label="Add media from a link"
                        title="Add media from a link"
                        onClick={() => setLinkOpen(true)}
                        className="flex h-[104px] w-full items-center justify-center rounded-2xl border border-dashed border-foreground/20 bg-background/60 hover:bg-muted"
                      >
                        <Plus className="size-6" strokeWidth={1.6} aria-hidden />
                      </button>
                    ) : (
                      <label
                        title="Add media"
                        className="flex h-[104px] w-full cursor-pointer items-center justify-center rounded-2xl border border-dashed border-foreground/20 bg-background/60 text-sm text-muted-foreground focus-within:outline-2 focus-within:outline-ring hover:bg-muted"
                      >
                        {upload.isPending ? "Uploading…" : <Plus className="size-6 text-foreground" strokeWidth={1.6} aria-hidden />}
                        <span className="sr-only">Add media</span>
                        {uploadInput("image/*,video/*")}
                      </label>
                    )}
                  </li>
                </ul>
                {mediaProblem && <p className="mt-3 text-sm text-warning">{mediaProblem}</p>}
              </div>

              <div className="space-y-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-6">
                  <h2 className="shrink-0 text-base font-semibold">Posting Mode</h2>
                  <Segmented
                    grow
                    role="radiogroup"
                    label="Posting mode"
                    value={draft.mode}
                    onChange={(mode) => edit({ mode })}
                    className="w-full rounded-[18px] p-0"
                    itemClassName="h-11 rounded-[18px] text-[15px] max-sm:px-2.5"
                    items={[
                      { value: "publish", label: "Publish Now", icon: Send },
                      {
                        value: "schedule",
                        label: "Schedule",
                        icon: CalendarDays,
                        ...(!apiConfig.canSchedule && { meta: "Soon", disabled: true }),
                      },
                      // The API can't unschedule a post, so a scheduled one can't go back to a draft.
                      { value: "draft", label: "Save Draft", icon: Bookmark, disabled: status === "scheduled" },
                    ]}
                  />
                </div>
                {draft.mode === "schedule" && (
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <PickerField
                        type="date"
                        label="Date"
                        icon={CalendarDays}
                        value={draft.date}
                        min={dateKeyInTz(now(), tz)}
                        display={formatInTz(publishAt, tz, { weekday: "short", month: "short", day: "numeric", year: "numeric" })}
                        onChange={(date) => edit({ date })}
                        className="w-full sm:w-auto sm:flex-[1.2]"
                      />
                      <PickerField
                        type="time"
                        label="Time"
                        icon={Clock}
                        value={draft.time}
                        display={formatTime(publishAt, tz)}
                        onChange={(time) => edit({ time })}
                        className="flex-1"
                      />
                      {bestTimes && (
                        <button
                          type="button"
                          onClick={applyBestTime}
                          disabled={isBestTime}
                          title={bestTimes.summary}
                          className="ml-auto inline-flex h-9 items-center gap-2 rounded-full bg-success-soft px-3.5 text-[15px] font-medium text-success enabled:hover:opacity-80"
                        >
                          <ChartNoAxesColumn className="size-[18px]" strokeWidth={1.75} aria-hidden />
                          {isBestTime ? "Best time" : "Use best time"}
                        </button>
                      )}
                    </div>
                    <p className="mt-2.5 text-[13px] text-muted-foreground">{zone}</p>
                  </div>
                )}
              </div>

              <details className="group rounded-2xl border">
                <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl px-4 py-3 text-[15px] font-medium hover:bg-muted/50">
                  Name, link and per-platform versions
                  <ChevronDown className="ml-auto size-4 transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <div className="space-y-5 border-t p-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block text-[13px] font-medium">
                      Internal post name
                      <input
                        value={draft.title}
                        placeholder="Untitled post"
                        onChange={(e) => edit({ title: e.target.value })}
                        className="mt-1.5 h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm"
                      />
                    </label>
                    <label className="block text-[13px] font-medium">
                      Link
                      <input
                        type="url"
                        value={draft.link}
                        placeholder="https://"
                        onChange={(e) => edit({ link: e.target.value })}
                        className="mt-1.5 h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm"
                      />
                    </label>
                  </div>
                  <ul className="divide-y">
                    {selected.map((platform) => {
                      const name = platformMeta[platform].name;
                      const override = draft.overrides[platform];
                      const own = override?.captionOverride != null;
                      const text = captionFor(platform);
                      const max = platformMeta[platform].charLimit ?? Infinity;
                      return (
                        <li key={platform} className="space-y-3 py-3.5 first:pt-0 last:pb-0">
                          <div className="flex flex-wrap items-center gap-3">
                            <PlatformTile platform={platform} size="sm" />
                            <span className="text-sm font-medium">
                              {name} · {destinationFormatLabel[formatOf(platform)]}
                            </span>
                            <span className={cn("text-xs tabular-nums", text.length > max ? "text-destructive" : "text-muted-foreground")}>
                              {text.length.toLocaleString()} / {max.toLocaleString()}
                            </span>
                            <label className="ml-auto flex items-center gap-2 text-[13px]">
                              <input
                                type="checkbox"
                                className="size-4 accent-primary"
                                checked={own}
                                onChange={(e) => setOverride(platform, { captionOverride: e.target.checked ? caption : null })}
                              />
                              Own caption
                            </label>
                          </div>
                          {own && (
                            <textarea
                              aria-label={`${name} caption`}
                              value={text}
                              rows={3}
                              onChange={(e) => setOverride(platform, { captionOverride: e.target.value })}
                              className="w-full rounded-xl border border-input bg-card p-3 text-sm leading-relaxed"
                            />
                          )}
                          {platform === "youtube" && (
                            <label className="block text-[13px] font-medium">
                              Video title
                              <input
                                value={override?.title ?? draft.title}
                                onChange={(e) => setOverride("youtube", { title: e.target.value })}
                                className="mt-1.5 h-11 w-full rounded-xl border border-input bg-card px-3.5 text-sm"
                              />
                            </label>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </details>
            </Panel>
          )}
        </div>

        <div className="min-w-0">
          {!bulk && (
            <PostPreview
              platforms={selected}
              active={preview}
              onActive={setActivePreview}
              initials={workspace.initials}
              name={preview && defaults[preview]?.displayName}
              caption={preview ? captionFor(preview) : caption}
              title={draft.overrides.youtube?.title ?? draft.title}
              format={preview && formatOf(preview)}
              media={media}
            />
          )}
        </div>
      </div>

      {!bulk && (
        <div className="sticky bottom-[4.75rem] z-10 flex flex-wrap items-center gap-3 rounded-[20px] border bg-card p-2.5 shadow-panel sm:pl-5 lg:bottom-4">
          <span className="flex items-center gap-3 text-[15px] text-muted-foreground max-sm:hidden">
            <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft">
              <Zap className="size-4 fill-brand text-brand" aria-hidden />
            </span>
            <span role="status">{saveLabel}</span>
          </span>
          <div className="ml-auto flex gap-2.5 max-sm:w-full max-sm:*:flex-1">
            {draft.mode !== "draft" && (
              <Button variant="outline" size="lg" disabled={busy} onClick={() => run("draft")}>
                <Bookmark aria-hidden /> {status === "scheduled" ? "Save Changes" : "Save Draft"}
              </Button>
            )}
            <Button size="lg" disabled={busy || (draft.mode !== "draft" && !selected.length)} onClick={() => run(draft.mode)}>
              <primary.icon aria-hidden /> {primary.label}
            </Button>
          </div>
        </div>
      )}

      <LinkMediaDialog
        open={linkOpen}
        onOpenChange={setLinkOpen}
        onAdd={(assets) => {
          addMedia(assets);
          edit({});
        }}
      />
      <LibraryDialog
        open={libraryOpen}
        onOpenChange={setLibraryOpen}
        onAdd={(assets) => {
          addMedia(assets);
          edit({});
        }}
      />
    </div>
  );
}

/** Native date/time input behind a friendlier label ("Tue, Mar 24, 2026"). */
function PickerField({
  type,
  label,
  icon: Icon,
  value,
  min,
  display,
  onChange,
  className,
}: {
  type: "date" | "time";
  label: string;
  icon: typeof Clock;
  value: string;
  min?: string;
  display: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  return (
    <label
      className={cn(
        "relative flex h-12 items-center gap-3 rounded-2xl border bg-background/60 px-4 text-[15px] whitespace-nowrap focus-within:outline-2 focus-within:outline-ring hover:bg-muted dark:bg-muted/30",
        className,
      )}
    >
      <Icon className="size-5 shrink-0" strokeWidth={1.6} aria-hidden />
      <span aria-hidden>{display}</span>
      <ChevronDown className="ml-auto size-4 shrink-0" aria-hidden />
      <input
        type={type}
        aria-label={label}
        value={value}
        min={min}
        required
        // Clearing a segment while typing yields ""; keep the last valid value.
        onChange={(e) => e.target.value && onChange(e.target.value)}
        onClick={(e) => e.currentTarget.showPicker?.()}
        className="absolute inset-0 size-full cursor-pointer opacity-0"
      />
    </label>
  );
}
