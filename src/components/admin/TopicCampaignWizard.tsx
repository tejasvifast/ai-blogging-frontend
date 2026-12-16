"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  CalendarClock,
  ExternalLink,
  Globe,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
  TrendingUp,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ConfirmDialog } from "./ConfirmDialog";
import { useCategories, useTags } from "@/hooks/useCategories";
import {
  useCampaign,
  useCampaigns,
  useCancelCampaign,
  useCreateCampaign,
  useDeleteCampaignItem,
  useRegenerateCampaignItem,
  useScheduleCampaign,
  useUpdateCampaignItem,
} from "@/hooks/useCampaigns";
import { ApiError } from "@/lib/api/errors";
import { cn } from "@/lib/utils";
import type {
  AiProvider,
  CampaignItem,
  CampaignItemStatus,
  CampaignStatus,
  ResearchMode,
  TopicCampaign,
} from "@/types";

const DEFAULT_SLOTS = ["09:00", "13:00", "17:00", "21:00"];
const TIMEZONES = [
  "Asia/Kolkata",
  "UTC",
  "Europe/London",
  "America/New_York",
  "America/Los_Angeles",
];

const MODE_LABELS: Record<ResearchMode, string> = {
  WEB_SEARCH: "Web search",
  GOOGLE_TRENDS: "Google Trends",
  MANUAL: "Your topics",
};

/** One topic per line → trimmed, non-empty, de-duplicated. */
function parseTopics(text: string): string[] {
  const seen = new Set<string>();
  return text
    .split("\n")
    .map((t) => t.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim())
    .filter((t) => {
      const key = t.toLowerCase();
      if (!t || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
}

const errMsg = (err: unknown, fallback: string) =>
  err instanceof ApiError ? err.message : fallback;

/** YYYY-MM-DD for today in the given timezone (en-CA formats as ISO date). */
function todayIn(tz: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(new Date());
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += Math.max(1, size)) out.push(arr.slice(i, i + size));
  return out;
}

const STATUS_STYLES: Record<CampaignStatus | CampaignItemStatus, string> = {
  RESEARCHING: "bg-blue-500/10 text-blue-600",
  READY: "bg-amber-500/10 text-amber-600",
  SCHEDULED: "bg-indigo-500/10 text-indigo-600",
  COMPLETED: "bg-green-500/10 text-green-600",
  CANCELLED: "bg-[var(--color-muted)] text-[var(--color-muted-foreground)]",
  FAILED: "bg-red-500/10 text-red-600",
  PENDING: "bg-[var(--color-muted)] text-[var(--color-muted-foreground)]",
  GENERATING: "bg-blue-500/10 text-blue-600",
  AWAITING_APPROVAL: "bg-amber-500/10 text-amber-600",
  PUBLISHED: "bg-green-500/10 text-green-600",
};

function StatusPill({ status }: { status: CampaignStatus | CampaignItemStatus }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STATUS_STYLES[status])}>
      {(status.charAt(0) + status.slice(1).toLowerCase()).replace(/_/g, " ")}
    </span>
  );
}

/**
 * New Post → "From topic (AI)": paste a topic, research what's trending around
 * it, review the ideas, then schedule N days × 4 auto-published AI posts.
 */
export function TopicCampaignWizard() {
  const [campaignId, setCampaignId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {campaignId ? (
        <CampaignView id={campaignId} onReset={() => setCampaignId(null)} />
      ) : (
        <SetupForm onCreated={setCampaignId} />
      )}
      <CampaignList activeId={campaignId} onOpen={setCampaignId} />
    </div>
  );
}

// ── Step 1: setup ─────────────────────────────────────────────────────────

type SetupValues = {
  seedTopic: string;
  topicsText: string;
  days: number;
  geo: string;
  categoryId: string;
  provider: AiProvider;
  contentModel?: string;
};

function SetupForm({ onCreated }: { onCreated: (id: string) => void }) {
  const { data: categories } = useCategories();
  const { data: tags } = useTags();
  const create = useCreateCampaign();
  const [mode, setMode] = useState<ResearchMode>("MANUAL");
  const [tagIds, setTagIds] = useState<string[]>([]);

  const form = useForm<SetupValues>({
    defaultValues: {
      seedTopic: "",
      topicsText: "",
      days: 1,
      geo: "US",
      categoryId: "",
      provider: "anthropic",
      contentModel: "",
    },
  });
  const days = Number(form.watch("days")) || 0;
  const manual = mode === "MANUAL";
  const topics = parseTopics(form.watch("topicsText") ?? "");

  const onSubmit = form.handleSubmit(async (v) => {
    const shared = {
      categoryId: v.categoryId,
      provider: v.provider,
      ...(tagIds.length ? { tagIds } : {}),
      ...(v.contentModel ? { contentModel: v.contentModel } : {}),
    };
    try {
      if (manual) {
        const list = parseTopics(v.topicsText);
        if (list.length === 0) return toast.error("Add at least one topic");
        const tooShort = list.find((t) => t.length < 5);
        if (tooShort) return toast.error(`"${tooShort}" is too short — at least 5 characters`);
        const res = await create.mutateAsync({ ...shared, researchMode: "MANUAL", topics: list });
        toast.success(`${list.length} topics added — pick times and schedule`);
        onCreated(res.id);
        return;
      }
      const res = await create.mutateAsync({
        ...shared,
        seedTopic: v.seedTopic.trim(),
        researchMode: mode,
        days: Number(v.days),
        postsPerDay: DEFAULT_SLOTS.length,
        geo: v.geo.trim().toUpperCase(),
      });
      toast.success("Researching trending topics…");
      onCreated(res.id);
    } catch (err) {
      toast.error(errMsg(err, manual ? "Failed to add topics" : "Failed to start research"));
    }
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Plan AI posts</CardTitle>
        <CardDescription>
          Paste your own topics, or let AI find what&apos;s trending around one topic. Posts are
          written and auto-published at the times you choose.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={onSubmit} className="space-y-5">
          <div className="space-y-1.5">
            <Label>Topics</Label>
            <div className="grid gap-2 sm:grid-cols-3">
              {(
                [
                  {
                    value: "MANUAL",
                    icon: ListChecks,
                    title: "My topics",
                    hint: "Paste the topics you want written. No research cost.",
                  },
                  {
                    value: "WEB_SEARCH",
                    icon: Globe,
                    title: "Web search",
                    hint: "Claude searches news, forums & trends live. ~$0.10–0.30 per run.",
                  },
                  {
                    value: "GOOGLE_TRENDS",
                    icon: TrendingUp,
                    title: "Google Trends",
                    hint: "Free rising search queries. Can be rate-limited by Google.",
                  },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setMode(opt.value)}
                  aria-pressed={mode === opt.value}
                  className={cn(
                    "flex items-start gap-3 rounded-md border p-3 text-left transition-colors",
                    mode === opt.value
                      ? "border-[var(--color-primary)] bg-[var(--color-primary)]/5"
                      : "border-[var(--color-border)] hover:bg-[var(--color-muted)]",
                  )}
                >
                  <opt.icon className="mt-0.5 size-4 shrink-0 text-[var(--color-primary)]" />
                  <span>
                    <span className="block text-sm font-medium">{opt.title}</span>
                    <span className="block text-xs text-[var(--color-muted-foreground)]">
                      {opt.hint}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          {manual ? (
            <div className="space-y-1.5">
              <Label htmlFor="topicsText">Your topics (one per line)</Label>
              <Textarea
                id="topicsText"
                rows={6}
                placeholder={
                  "Best budget laptops for students in 2026\nChatGPT vs Claude vs Gemini for writing\n…"
                }
                {...form.register("topicsText")}
              />
              <p className="text-xs text-[var(--color-muted-foreground)]">
                {topics.length} {topics.length === 1 ? "post" : "posts"} — one per topic.
                You&apos;ll set the times next. Articles are written for US/UK readers unless a
                topic names another country (e.g. &quot;in India&quot;).
              </p>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="seedTopic">Topic</Label>
              <Input
                id="seedTopic"
                placeholder="e.g. AI gadgets, budget laptops, smart home"
                {...form.register("seedTopic", {
                  validate: (v) =>
                    manual || v.trim().length >= 3 || "Enter a topic (at least 3 characters)",
                })}
              />
              {form.formState.errors.seedTopic && (
                <p className="text-xs text-red-500">{form.formState.errors.seedTopic.message}</p>
              )}
            </div>
          )}

          <div className={cn("grid gap-4", manual ? "sm:grid-cols-1" : "sm:grid-cols-3")}>
            {!manual && (
              <>
                <div className="space-y-1.5">
                  <Label htmlFor="days">Days</Label>
                  <Input
                    id="days"
                    type="number"
                    min={1}
                    max={30}
                    {...form.register("days", {
                      validate: (v) => manual || (v >= 1 && v <= 30),
                      valueAsNumber: true,
                    })}
                  />
                  <p className="text-xs text-[var(--color-muted-foreground)]">
                    = {days * DEFAULT_SLOTS.length} posts
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="geo">Country</Label>
                  <Input
                    id="geo"
                    maxLength={2}
                    placeholder="US"
                    {...form.register("geo", {
                      validate: (v) => manual || /^[A-Za-z]{2}$/.test(v),
                    })}
                  />
                  <p className="text-xs text-[var(--color-muted-foreground)]">
                    2-letter code. Ideas lean US/UK either way, using what US/UK readers already read.
                  </p>
                </div>
              </>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="categoryId">Category</Label>
              <Select
                id="categoryId"
                {...form.register("categoryId", { required: "Pick a category" })}
              >
                <option value="">Select…</option>
                {categories?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
              {form.formState.errors.categoryId && (
                <p className="text-xs text-red-500">{form.formState.errors.categoryId.message}</p>
              )}
            </div>
          </div>

          {tags && tags.length > 0 && (
            <div className="space-y-1.5">
              <Label>Tags (optional)</Label>
              <div className="flex flex-wrap gap-2">
                {tags.map((t) => {
                  const active = tagIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() =>
                        setTagIds((p) =>
                          p.includes(t.id) ? p.filter((x) => x !== t.id) : [...p, t.id],
                        )
                      }
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium",
                        active
                          ? "border-transparent bg-[var(--color-primary)] text-[var(--color-primary-foreground)]"
                          : "border-[var(--color-border)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]",
                      )}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <details className="rounded-md border border-[var(--color-border)] px-3 py-2">
            <summary className="cursor-pointer text-sm font-medium">
              Writing model (optional)
            </summary>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="provider">Provider</Label>
                <Select id="provider" {...form.register("provider")}>
                  <option value="anthropic">Anthropic</option>
                  <option value="openai">OpenAI</option>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contentModel">Model</Label>
                <Input id="contentModel" placeholder="default" {...form.register("contentModel")} />
              </div>
            </div>
          </details>

          <Button type="submit" className="w-full" disabled={create.isPending}>
            {create.isPending ? (
              <Loader2 className="animate-spin" />
            ) : manual ? (
              <ListChecks />
            ) : (
              <Sparkles />
            )}
            {manual ? `Add ${topics.length || ""} topics`.replace("  ", " ") : "Find viral topics"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

// ── Step 2/3: review → schedule → progress ───────────────────────────────

function CampaignView({ id, onReset }: { id: string; onReset: () => void }) {
  const { data: campaign, isLoading } = useCampaign(id);

  if (isLoading || !campaign) {
    return (
      <Card>
        <CardContent className="space-y-3 p-6">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="min-w-0">
          <CardTitle className="flex flex-wrap items-center gap-2 text-base">
            <span className="truncate">{campaign.seedTopic}</span>
            <StatusPill status={campaign.status} />
          </CardTitle>
          <CardDescription>
            {MODE_LABELS[campaign.researchMode]}
            {campaign.researchMode !== "MANUAL" && ` · ${campaign.geo}`}
            {typeof campaign.researchMeta?.cost === "number" &&
              ` · research cost $${campaign.researchMeta.cost.toFixed(3)}`}
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={onReset}>
          <Plus /> New topic
        </Button>
      </CardHeader>
      <CardContent>
        {campaign.status === "RESEARCHING" && (
          <div className="flex flex-col items-center gap-3 py-10 text-center">
            <Loader2 className="size-6 animate-spin text-[var(--color-primary)]" />
            <p className="text-sm font-medium">Researching what&apos;s trending…</p>
            <p className="max-w-sm text-xs text-[var(--color-muted-foreground)]">
              Usually 30–90 seconds. Needs the backend <code>npm run worker</code> process running.
            </p>
          </div>
        )}
        {campaign.status === "FAILED" && (
          <div className="flex items-start gap-2 rounded-md bg-red-500/10 p-3 text-sm text-red-600">
            <XCircle className="mt-0.5 size-4 shrink-0" />
            <span className="flex-1">{campaign.error ?? "Research failed."}</span>
            <Button size="sm" variant="outline" onClick={onReset}>
              Try again
            </Button>
          </div>
        )}
        {campaign.status === "READY" && <ReviewStep campaign={campaign} />}
        {(campaign.status === "SCHEDULED" ||
          campaign.status === "COMPLETED" ||
          campaign.status === "CANCELLED") && <ProgressStep campaign={campaign} />}
      </CardContent>
    </Card>
  );
}

function ReviewStep({ campaign }: { campaign: TopicCampaign }) {
  const items = campaign.items ?? [];
  const schedule = useScheduleCampaign(campaign.id);
  const [slots, setSlots] = useState<string[]>(
    campaign.timeSlots.length ? campaign.timeSlots : DEFAULT_SLOTS,
  );
  const [timezone, setTimezone] = useState(campaign.timezone || "Asia/Kolkata");
  const [startDate, setStartDate] = useState(() => todayIn(campaign.timezone || "Asia/Kolkata"));

  const validSlots = slots.filter((s) => /^\d{2}:\d{2}$/.test(s));
  const uniqueSlots = [...new Set(validSlots)].sort();
  const days = chunk(items, uniqueSlots.length || 1);

  const onSchedule = async () => {
    if (uniqueSlots.length === 0) return toast.error("Add at least one time slot");
    try {
      await schedule.mutateAsync({ timeSlots: uniqueSlots, timezone, startDate });
      toast.success(`Scheduled ${items.length} posts`);
    } catch (err) {
      toast.error(errMsg(err, "Failed to schedule"));
    }
  };

  return (
    <div className="space-y-6">
      <p className="text-sm text-[var(--color-muted-foreground)]">
        {campaign.researchMode === "MANUAL"
          ? `${items.length} topics. Edit or remove any, then pick the times below.`
          : `${items.length} ideas found. Edit, regenerate or remove any before scheduling — and skim the facts in each title against its sources, since AI research can get numbers wrong.`}
      </p>

      <div className="space-y-5">
        {days.map((dayItems, d) => (
          <div key={d}>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-[var(--color-muted-foreground)]">
              Day {d + 1}
            </h3>
            <div className="space-y-2">
              {dayItems.map((item, i) => (
                <IdeaRow
                  key={item.id}
                  campaignId={campaign.id}
                  item={item}
                  slot={uniqueSlots[i]}
                  canRegenerate={campaign.researchMode !== "MANUAL"}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4 rounded-md border border-[var(--color-border)] p-4">
        <div className="flex items-center gap-2 text-sm font-medium">
          <CalendarClock className="size-4" /> Publishing schedule
        </div>
        <div className="space-y-1.5">
          <Label>Daily time slots</Label>
          <div className="flex flex-wrap items-center gap-2">
            {slots.map((s, i) => (
              <div key={i} className="flex items-center gap-1">
                <Input
                  type="time"
                  value={s}
                  aria-label={`Time slot ${i + 1}`}
                  onChange={(e) => setSlots((p) => p.map((x, j) => (j === i ? e.target.value : x)))}
                  className="w-32"
                />
                {slots.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Remove slot"
                    onClick={() => setSlots((p) => p.filter((_, j) => j !== i))}
                  >
                    <X />
                  </Button>
                )}
              </div>
            ))}
            {slots.length < 8 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSlots((p) => [...p, "12:00"])}
              >
                <Plus /> Slot
              </Button>
            )}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="startDate">Start date</Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="timezone">Timezone</Label>
            <Select id="timezone" value={timezone} onChange={(e) => setTimezone(e.target.value)}>
              {TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <p className="text-xs text-[var(--color-muted-foreground)]">
          Each post is written about an hour before its slot and goes live automatically. Slots
          already past today are skipped.
        </p>
        <Button
          className="w-full"
          onClick={onSchedule}
          disabled={schedule.isPending || items.length === 0}
        >
          {schedule.isPending ? <Loader2 className="animate-spin" /> : <CalendarClock />}
          Schedule {items.length} posts ({days.length} {days.length === 1 ? "day" : "days"})
        </Button>
      </div>
    </div>
  );
}

function IdeaRow({
  campaignId,
  item,
  slot,
  canRegenerate,
}: {
  campaignId: string;
  item: CampaignItem;
  slot?: string | undefined;
  canRegenerate: boolean;
}) {
  const update = useUpdateCampaignItem(campaignId);
  const remove = useDeleteCampaignItem(campaignId);
  const regenerate = useRegenerateCampaignItem(campaignId);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [angle, setAngle] = useState(item.angle);

  const save = async () => {
    try {
      // Angle is optional (empty for your own topics); only send it when filled in.
      await update.mutateAsync({
        itemId: item.id,
        input: {
          title: title.trim(),
          ...(angle.trim().length >= 5 ? { angle: angle.trim() } : {}),
        },
      });
      setEditing(false);
    } catch (err) {
      toast.error(errMsg(err, "Failed to save"));
    }
  };

  const busy = update.isPending || remove.isPending || regenerate.isPending;

  return (
    <div className={cn("rounded-md border border-[var(--color-border)] p-3", busy && "opacity-60")}>
      {editing ? (
        <div className="space-y-2">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
          <Textarea
            value={angle}
            onChange={(e) => setAngle(e.target.value)}
            rows={2}
            aria-label="Angle"
            placeholder="Optional: the angle or focus for this post"
          />
          <div className="flex gap-2">
            <Button size="sm" onClick={save} disabled={busy || title.trim().length < 5}>
              Save
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setTitle(item.title);
                setAngle(item.angle);
                setEditing(false);
              }}
            >
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          {slot && (
            <span className="mt-0.5 shrink-0 rounded bg-[var(--color-muted)] px-1.5 py-0.5 font-mono text-xs">
              {slot}
            </span>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{item.title}</p>
            {item.angle && (
              <p className="mt-0.5 text-xs text-[var(--color-muted-foreground)]">{item.angle}</p>
            )}
            {item.whyTrending && (
              <p className="mt-1 flex items-start gap-1 text-xs text-amber-600">
                <TrendingUp className="mt-0.5 size-3 shrink-0" /> {item.whyTrending}
              </p>
            )}
            {item.sources && item.sources.length > 0 && (
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
                {item.sources.map((s, i) => (
                  <a
                    key={i}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex max-w-[16rem] items-center gap-1 truncate text-xs text-[var(--color-primary)] hover:underline"
                  >
                    <ExternalLink className="size-3 shrink-0" />
                    <span className="truncate">{s.title || new URL(s.url).hostname}</span>
                  </a>
                ))}
              </div>
            )}
          </div>
          <div className="flex shrink-0 gap-1">
            <Button
              variant="ghost"
              size="icon"
              aria-label="Edit idea"
              disabled={busy}
              onClick={() => setEditing(true)}
            >
              <Pencil />
            </Button>
            {canRegenerate && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Regenerate idea"
                disabled={busy}
                onClick={() =>
                  regenerate.mutateAsync(item.id).then(
                    (fresh) => {
                      setTitle(fresh.title);
                      setAngle(fresh.angle);
                    },
                    (err) => toast.error(errMsg(err, "Couldn't regenerate")),
                  )
                }
              >
                {regenerate.isPending ? <Loader2 className="animate-spin" /> : <RefreshCw />}
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              aria-label="Remove idea"
              disabled={busy}
              onClick={() =>
                remove
                  .mutateAsync(item.id)
                  .catch((err) => toast.error(errMsg(err, "Couldn't remove")))
              }
            >
              <Trash2 />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ProgressStep({ campaign }: { campaign: TopicCampaign }) {
  const cancel = useCancelCampaign(campaign.id);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const items = campaign.items ?? [];
  const live = items.filter((i) => i.status === "PUBLISHED").length;
  const failed = items.filter((i) => i.status === "FAILED").length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <span className="font-medium">{live}</span> of {items.length} live
          {failed > 0 && <span className="text-red-500"> · {failed} failed</span>}
          <span className="text-[var(--color-muted-foreground)]">
            {" "}
            · {campaign.timeSlots.join(", ")} ({campaign.timezone})
          </span>
        </p>
        {campaign.status === "SCHEDULED" && (
          <Button variant="outline" size="sm" onClick={() => setConfirmOpen(true)}>
            <XCircle /> Cancel campaign
          </Button>
        )}
      </div>

      <div className="rounded-md border border-[var(--color-border)]">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-44">Goes live</TableHead>
              <TableHead>Title</TableHead>
              <TableHead className="w-28">Status</TableHead>
              <TableHead className="w-16" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="text-xs text-[var(--color-muted-foreground)]">
                  {item.slotAt
                    ? new Date(item.slotAt).toLocaleString(undefined, {
                        timeZone: campaign.timezone,
                        dateStyle: "medium",
                        timeStyle: "short",
                      })
                    : "—"}
                </TableCell>
                <TableCell>
                  <p className="text-sm font-medium">{item.title}</p>
                  {item.error && <p className="text-xs text-red-500">{item.error}</p>}
                </TableCell>
                <TableCell>
                  <StatusPill status={item.status} />
                </TableCell>
                <TableCell>
                  {item.postId && (
                    <Button asChild variant="ghost" size="icon" aria-label="Open post">
                      <Link href={`/admin/posts/${item.postId}/edit`}>
                        <ExternalLink />
                      </Link>
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Cancel this campaign?"
        description="Posts not yet written won't be generated, and written-but-not-live posts go back to drafts. Posts already live stay published."
        confirmLabel="Cancel campaign"
        destructive
        loading={cancel.isPending}
        onConfirm={() =>
          cancel.mutateAsync().then(
            () => {
              setConfirmOpen(false);
              toast.success("Campaign cancelled");
            },
            (err) => toast.error(errMsg(err, "Failed to cancel")),
          )
        }
      />
    </div>
  );
}

// ── Existing campaigns ───────────────────────────────────────────────────

function CampaignList({
  activeId,
  onOpen,
}: {
  activeId: string | null;
  onOpen: (id: string) => void;
}) {
  const { data: campaigns } = useCampaigns();
  if (!campaigns || campaigns.length === 0) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Your campaigns</CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Topic</TableHead>
              <TableHead className="hidden w-24 sm:table-cell">Posts</TableHead>
              <TableHead className="w-28">Status</TableHead>
              <TableHead className="hidden md:table-cell">Created</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {campaigns.map((c) => (
              <TableRow
                key={c.id}
                onClick={() => onOpen(c.id)}
                className={cn("cursor-pointer", c.id === activeId && "bg-[var(--color-muted)]")}
              >
                <TableCell className="font-medium">{c.seedTopic}</TableCell>
                <TableCell className="hidden sm:table-cell">
                  {c.itemCount ?? c.days * c.postsPerDay}
                </TableCell>
                <TableCell>
                  <StatusPill status={c.status} />
                </TableCell>
                <TableCell className="hidden text-sm text-[var(--color-muted-foreground)] md:table-cell">
                  {new Date(c.createdAt).toLocaleDateString()}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
