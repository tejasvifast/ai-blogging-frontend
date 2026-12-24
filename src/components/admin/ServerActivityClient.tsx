"use client";

import Link from "next/link";
import { Activity, Bot, Database, RefreshCw, Server, Zap } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ACTIVITY_REFRESH_MS, useServerActivity } from "@/hooks/useServerActivity";
import { cn } from "@/lib/utils";
import type { ActivitySection, ServerActivity } from "@/types";

const IST = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
});
const IST_TIME = new Intl.DateTimeFormat("en-IN", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const when = (iso?: string | null) => (iso ? `${IST.format(new Date(iso))} IST` : "—");

function duration(seconds?: number | null) {
  if (seconds === null || seconds === undefined) return "—";
  if (seconds < 60) return `${seconds}s`;
  const m = Math.floor(seconds / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

const failed = <T,>(s: ActivitySection<T>): s is { error: string } =>
  typeof s === "object" && s !== null && "error" in s && typeof (s as { error: unknown }).error === "string";

/** Friendly names for job and schedule ids. */
const JOB_LABELS: Record<string, string> = {
  "daily-local-article": "Daily articles (01:30 IST)",
  "daily-local-article-catchup": "Daily articles catch-up (08:30 IST)",
  "publish-scheduled": "Publish scheduled posts",
  "cleanup-drafts": "Report stale drafts",
  "recheck-published": "Re-check live articles",
  "campaign-research": "Campaign research",
  "generate-post": "Generate article",
};
const jobLabel = (name: string) => JOB_LABELS[name] ?? name;

const TOPIC_STATUS: Record<string, { label: string; className: string }> = {
  SELECTED: { label: "in progress", className: "bg-blue-500/15 text-blue-600 dark:text-blue-400" },
  WRITTEN: { label: "passed", className: "bg-green-500/15 text-green-600 dark:text-green-400" },
  HELD: { label: "held as draft", className: "bg-amber-500/15 text-amber-600 dark:text-amber-400" },
  FAILED: { label: "not written", className: "bg-red-500/15 text-red-600 dark:text-red-400" },
  INTERRUPTED: { label: "interrupted", className: "bg-slate-500/15 text-slate-600 dark:text-slate-300" },
};
const OK_STYLE = "bg-green-500/15 text-green-600 dark:text-green-400";
const WARN_STYLE = "bg-amber-500/15 text-amber-600 dark:text-amber-400";
const BAD_STYLE = "bg-red-500/15 text-red-600 dark:text-red-400";

function Pill({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", className)}>
      {children}
    </span>
  );
}

function SectionError({ error }: { error: string }) {
  return <p className="text-sm text-red-600 dark:text-red-400">Couldn&apos;t read this section: {error}</p>;
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-[var(--color-muted-foreground)]">{children}</p>;
}

function ServiceCard({
  label,
  icon: Icon,
  ok,
  detail,
  loading,
}: {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  ok?: boolean;
  detail?: string;
  loading?: boolean;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 pt-6">
        <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-[var(--color-primary)]/10 text-[var(--color-primary)]">
          <Icon className="size-5" />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-[var(--color-muted-foreground)]">{label}</p>
          {loading ? (
            <Skeleton className="mt-1 h-6 w-20" />
          ) : (
            <div className="mt-0.5 flex flex-wrap items-center gap-2">
              <Pill className={ok ? OK_STYLE : BAD_STYLE}>{ok ? "up" : "down"}</Pill>
              {detail && <span className="truncate text-xs text-[var(--color-muted-foreground)]">{detail}</span>}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function Services({ data, loading }: { data?: ServerActivity; loading: boolean }) {
  const s = data?.services;
  if (s && failed(s)) return <SectionError error={s.error} />;
  const model = s?.localModel.loaded[0];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <ServiceCard label="API" icon={Server} ok={s?.api.ok} detail={s ? `up ${duration(s.api.uptimeSeconds)}` : undefined} loading={loading} />
      <ServiceCard label="Database" icon={Database} ok={s?.database.ok} loading={loading} />
      <ServiceCard label="Redis (queues)" icon={Zap} ok={s?.redis.ok} loading={loading} />
      <ServiceCard
        label="Local AI model"
        icon={Bot}
        ok={s?.localModel.ok}
        detail={s ? (model ? `${model.name} loaded` : "idle") : undefined}
        loading={loading}
      />
    </div>
  );
}

function RunningNow({ data }: { data: ServerActivity }) {
  const { jobs, today } = data;
  if (failed(jobs)) return <SectionError error={jobs.error} />;
  const active = [...jobs.scheduler.active, ...jobs.generation.active];
  const current = !failed(today) ? today.topics.find((t) => t.status === "SELECTED") : undefined;
  if (!active.length) return <Empty>Nothing running right now.</Empty>;
  return (
    <ul className="space-y-3">
      {active.map((job) => (
        <li key={`${job.name}-${job.id}`} className="rounded-lg border border-[var(--color-border)] p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium">{jobLabel(job.name)}</span>
            <span className="text-xs text-[var(--color-muted-foreground)]">
              running {duration(job.elapsedSeconds)} · started {when(job.startedAt)}
            </span>
          </div>
          {job.name === "daily-local-article" && current && (
            <p className="mt-2 text-sm">
              <span className="text-[var(--color-muted-foreground)]">Topic:</span> {current.title}
              <br />
              <span className="text-[var(--color-muted-foreground)]">Step:</span> {current.note ?? "starting"}
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

function TodaysArticles({ data }: { data: ServerActivity }) {
  const { today, settings } = data;
  if (failed(today)) return <SectionError error={today.error} />;
  return (
    <div className="space-y-3">
      <p className="text-sm">
        <span className="text-2xl font-bold">{today.passed}</span>
        <span className="text-[var(--color-muted-foreground)]"> / {today.target} passed today ({today.day})</span>
        <span className="ml-2 text-xs text-[var(--color-muted-foreground)]">
          writer: {settings.writer} ({settings.writerModel}) · {settings.autoPublish ? "passing articles publish automatically" : "passing articles wait for approval"}
        </span>
      </p>
      {today.topics.length === 0 ? (
        <Empty>No topics tried yet today.</Empty>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Topic</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Step / reason</TableHead>
              <TableHead>Started</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {today.topics.map((t) => {
              const st = TOPIC_STATUS[t.status] ?? { label: t.status.toLowerCase(), className: WARN_STYLE };
              return (
                <TableRow key={t.id}>
                  <TableCell className="max-w-[22rem]">
                    {t.postId ? (
                      <Link href={`/admin/posts/${t.postId}/edit`} className="font-medium hover:underline">
                        {t.title}
                      </Link>
                    ) : (
                      <span className="font-medium">{t.title}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Pill className={st.className}>{st.label}</Pill>
                  </TableCell>
                  <TableCell className="max-w-[28rem] text-sm text-[var(--color-muted-foreground)]">{t.note ?? "—"}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm">{when(t.createdAt)}</TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
    </div>
  );
}

function GoingLive({ data }: { data: ServerActivity }) {
  const { publishing } = data;
  if (failed(publishing)) return <SectionError error={publishing.error} />;
  return (
    <div className="space-y-4">
      <div>
        <h3 className="mb-2 text-sm font-semibold">Scheduled</h3>
        {publishing.scheduled.length === 0 ? (
          <Empty>Nothing scheduled.</Empty>
        ) : (
          <ul className="space-y-2">
            {publishing.scheduled.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <Link href={`/admin/posts/${p.id}/edit`} className="hover:underline">
                  {p.title}
                </Link>
                <Pill className={WARN_STYLE}>goes live {when(p.scheduledFor)}</Pill>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="mb-2 text-sm font-semibold">Published today</h3>
        {publishing.publishedToday.length === 0 ? (
          <Empty>Nothing published yet today.</Empty>
        ) : (
          <ul className="space-y-2">
            {publishing.publishedToday.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <Link href={`/blog/${p.slug}`} target="_blank" className="hover:underline">
                  {p.title}
                </Link>
                <Pill className={OK_STYLE}>live {when(p.publishedAt)}</Pill>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function Schedules({ data }: { data: ServerActivity }) {
  const { jobs } = data;
  if (failed(jobs)) return <SectionError error={jobs.error} />;
  return (
    <ul className="space-y-2 text-sm">
      {jobs.schedules.map((s) => (
        <li key={s.id} className="flex flex-wrap items-center justify-between gap-2">
          <span>{jobLabel(s.id)}</span>
          <span className="text-[var(--color-muted-foreground)]">next {when(s.nextRunAt)}</span>
        </li>
      ))}
    </ul>
  );
}

function RecentJobs({ data }: { data: ServerActivity }) {
  const { jobs } = data;
  if (failed(jobs)) return <SectionError error={jobs.error} />;
  const recent = [...jobs.scheduler.recent, ...jobs.generation.recent]
    .sort((a, b) => (b.finishedAt ?? "").localeCompare(a.finishedAt ?? ""))
    .slice(0, 10);
  if (!recent.length) return <Empty>No finished jobs in the last day.</Empty>;
  return (
    <ul className="space-y-3 text-sm">
      {recent.map((j) => (
        <li key={`${j.name}-${j.id}`}>
          <div className="flex flex-wrap items-center gap-2">
            <Pill className={j.state === "failed" ? BAD_STYLE : OK_STYLE}>{j.state}</Pill>
            <span className="font-medium">{jobLabel(j.name)}</span>
            <span className="text-xs text-[var(--color-muted-foreground)]">
              {when(j.finishedAt)} · took {duration(j.durationSeconds)}
            </span>
          </div>
          {j.result && <p className="mt-1 break-words font-mono text-xs text-[var(--color-muted-foreground)]">{j.result}</p>}
        </li>
      ))}
    </ul>
  );
}

const REVIEW_STYLE: Record<string, string> = { PASS: OK_STYLE, NEEDS_REVISION: WARN_STYLE, FAIL: BAD_STYLE };

function RecentReviews({ data }: { data: ServerActivity }) {
  const { recent } = data;
  if (failed(recent)) return <SectionError error={recent.error} />;
  if (!recent.reviews.length) return <Empty>No reviews yet.</Empty>;
  return (
    <ul className="space-y-3 text-sm">
      {recent.reviews.map((r) => (
        <li key={r.id}>
          <div className="flex flex-wrap items-center gap-2">
            <Pill className={REVIEW_STYLE[r.status] ?? WARN_STYLE}>{r.status.toLowerCase().replace("_", " ")}</Pill>
            {r.post ? (
              <Link href={`/admin/posts/${r.post.id}/edit`} className="font-medium hover:underline">
                {r.post.title}
              </Link>
            ) : null}
            <span className="text-xs text-[var(--color-muted-foreground)]">
              {when(r.createdAt)} · {r.decidedBy.startsWith("editor") ? "editor" : r.decidedBy}
            </span>
          </div>
          {r.reasons.length > 0 && (
            <ul className="mt-1 list-disc pl-5 text-xs text-[var(--color-muted-foreground)]">
              {r.reasons.map((reason) => (
                <li key={reason}>{reason}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
}

const LEVEL_STYLE: Record<string, string> = {
  error: "text-red-600 dark:text-red-400",
  warn: "text-amber-600 dark:text-amber-400",
};

function WorkerLog({ data }: { data: ServerActivity }) {
  const { log } = data;
  if (log && failed(log)) return <SectionError error={log.error} />;
  if (!log) return <Empty>Worker log isn&apos;t configured on this server (WORKER_LOG_FILES).</Empty>;
  if (!log.length) return <Empty>No log lines yet.</Empty>;
  return (
    <div className="max-h-[32rem] overflow-y-auto rounded-lg border border-[var(--color-border)] bg-[var(--color-muted)]/40 p-3">
      <ul className="space-y-1.5 font-mono text-xs">
        {log.map((line, i) => (
          <li key={`${line.time}-${i}`} className="break-words">
            <span className="text-[var(--color-muted-foreground)]">{line.time ? IST_TIME.format(new Date(line.time)) : ""}</span>{" "}
            <span className={cn("font-semibold uppercase", LEVEL_STYLE[line.level])}>{line.level}</span>{" "}
            <span>{line.message}</span>
            {line.details && <span className="text-[var(--color-muted-foreground)]"> {line.details}</span>}
          </li>
        ))}
      </ul>
    </div>
  );
}

function Panel({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

export function ServerActivityClient() {
  const { data, isLoading, isFetching, error, refetch, dataUpdatedAt } = useServerActivity();

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Server activity"
        description={
          dataUpdatedAt
            ? `Updated ${IST_TIME.format(new Date(dataUpdatedAt))} IST · refreshes every ${ACTIVITY_REFRESH_MS / 1000} s`
            : "What the server is doing right now"
        }
        actions={
          <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
            <RefreshCw className={cn("mr-2 size-4", isFetching && "animate-spin")} />
            Refresh
          </Button>
        }
      />

      {error && !data && (
        <p className="text-sm text-red-600 dark:text-red-400">Couldn&apos;t load server activity: {error.message}</p>
      )}

      <Services data={data} loading={isLoading} />

      {isLoading && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      )}

      {data && (
        <>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Running now">
              <RunningNow data={data} />
            </Panel>
            <Panel title="Going live">
              <GoingLive data={data} />
            </Panel>
          </div>

          <Panel title="Today's articles">
            <TodaysArticles data={data} />
          </Panel>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Recent jobs">
              <RecentJobs data={data} />
            </Panel>
            <Panel title="Recent reviews">
              <RecentReviews data={data} />
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Panel title="Schedules">
              <Schedules data={data} />
            </Panel>
            <Panel title="Worker log (newest first)" className="lg:col-span-2">
              <WorkerLog data={data} />
            </Panel>
          </div>
        </>
      )}

      <p className="flex items-center gap-2 text-xs text-[var(--color-muted-foreground)]">
        <Activity className="size-3.5" />
        Read-only view. Run jobs from the Scheduler page.
      </p>
    </div>
  );
}
