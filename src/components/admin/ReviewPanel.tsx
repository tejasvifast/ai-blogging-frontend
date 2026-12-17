"use client";

import { useState } from "react";
import { CheckCircle2, RefreshCw, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ReviewBadge } from "./StatusBadge";
import { useAuth } from "@/hooks/useAuth";
import { useApprovePost, usePostReviews, useRerunReview } from "@/hooks/usePosts";
import { ApiError } from "@/lib/api/errors";
import { formatDate } from "@/lib/format";
import type { ArticleReview, ClaimVerdict, Post } from "@/types";

const VERDICT_STYLE: Record<ClaimVerdict, string> = {
  verified: "text-green-600 dark:text-green-400",
  not_found: "text-red-600 dark:text-red-400",
  unsourced: "text-red-600 dark:text-red-400",
  dead_link: "text-red-600 dark:text-red-400",
  unverifiable: "text-amber-600 dark:text-amber-400",
};

const who = (r: ArticleReview) =>
  r.decidedBy === "gate"
    ? "Automated review"
    : r.decidedBy === "recheck"
      ? "Post-publication re-check"
      : "Editor decision";

/**
 * Editorial review for a post (TECHSAHI_QUALITY_STANDARDS.md §2): the latest verdict and
 * reasons, claim-by-claim source check, and the Approve & publish / Re-run review actions.
 * AI articles can only go live from a PASS — or an admin override with a written note.
 */
export function ReviewPanel({ post }: { post: Post }) {
  const { isAdmin } = useAuth();
  const { data: reviews, isLoading } = usePostReviews(post.id);
  const rerun = useRerunReview();
  const approve = useApprovePost();
  const [overrideNote, setOverrideNote] = useState("");
  const [showOverride, setShowOverride] = useState(false);

  const latest = reviews?.find((r) => r.decidedBy !== "recheck" || r.status !== "PASS") ?? reviews?.[0];
  const claims = latest?.claims?.claims ?? latest?.claims?.flagged ?? [];
  const problems = claims.filter((c) => c.verdict !== "verified");
  const live = post.status === "PUBLISHED";
  const canApprove = !live && post.status !== "ARCHIVED" && (!post.isAIGenerated || post.reviewStatus === "PASS");
  const proposed = post.scheduledFor && new Date(post.scheduledFor) > new Date() ? post.scheduledFor : null;

  const onError = (err: unknown) => toast.error(err instanceof ApiError ? err.message : "Something went wrong");

  if (!post.isAIGenerated && !reviews?.length) return null;

  return (
    <Card className="mb-6">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
        <CardTitle className="flex items-center gap-2 text-base">
          Editorial review{" "}
          {post.reviewStatus ? (
            <ReviewBadge status={post.reviewStatus} />
          ) : (
            <span className="rounded-full bg-slate-500/15 px-2.5 py-0.5 text-xs font-medium">not reviewed</span>
          )}
        </CardTitle>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={rerun.isPending}
            onClick={() =>
              rerun.mutate(post.id, {
                onSuccess: (r) => toast.success(`Review: ${r.status.replace("_", " ").toLowerCase()}`),
                onError,
              })
            }
          >
            <RefreshCw className={rerun.isPending ? "animate-spin" : ""} />
            {rerun.isPending ? "Reviewing… (checks every source)" : "Run review (uses API credit)"}
          </Button>
          {!live && (
            <Button
              size="sm"
              disabled={!canApprove || approve.isPending}
              onClick={() =>
                approve.mutate(
                  { id: post.id },
                  {
                    onSuccess: (p) =>
                      toast.success(p.status === "SCHEDULED" ? "Approved — scheduled for its slot" : "Approved and published"),
                    onError,
                  },
                )
              }
            >
              <CheckCircle2 />
              {proposed ? `Approve (goes live ${formatDate(proposed)})` : "Approve & publish"}
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        {isLoading ? (
          <p className="text-[var(--color-muted-foreground)]">Loading review…</p>
        ) : !latest ? (
          <p className="text-[var(--color-muted-foreground)]">
            Not reviewed yet. Run the review before publishing.
          </p>
        ) : (
          <>
            <div>
              <p className="text-xs text-[var(--color-muted-foreground)]">
                {who(latest)} · {formatDate(latest.createdAt)}
                {latest.note ? ` · ${latest.note}` : ""}
              </p>
              <ul className="mt-2 list-disc space-y-1 pl-5">
                {(latest.reasons.length ? latest.reasons : ["No problems found."]).map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </div>

            {latest.claims?.summary && (
              <p className="text-[var(--color-muted-foreground)]">
                Claims: {latest.claims.summary.verified ?? 0} verified on their source ·{" "}
                {latest.claims.summary.notFound ?? 0} not found · {latest.claims.summary.unsourced ?? 0} unsourced ·{" "}
                {latest.claims.summary.unverifiable ?? 0} source unreadable ·{" "}
                {latest.claims.summary.deadLinks ?? 0} dead links
              </p>
            )}

            {problems.length > 0 && (
              <details open={post.reviewStatus !== "PASS"}>
                <summary className="cursor-pointer font-medium">Claims to check ({problems.length})</summary>
                <ul className="mt-2 space-y-2">
                  {problems.map((c, i) => (
                    <li key={i} className="rounded-md border border-[var(--color-border)] p-2">
                      <span className={`font-medium ${VERDICT_STYLE[c.verdict]}`}>{c.verdict.replace("_", " ")}</span>
                      {c.missing.length > 0 && c.verdict === "not_found" && (
                        <span className="text-[var(--color-muted-foreground)]"> · missing on page: {c.missing.join(", ")}</span>
                      )}
                      <p className="mt-1">{c.text}</p>
                      {c.urls.map((u) => (
                        <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="block truncate text-xs underline">
                          {u}
                        </a>
                      ))}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {(latest.claims?.factCheck ?? []).some((f) => f.verdict !== "supported") && (
              <details>
                <summary className="cursor-pointer font-medium">Fact-check notes</summary>
                <ul className="mt-2 list-disc space-y-1 pl-5">
                  {latest.claims!.factCheck!
                    .filter((f) => f.verdict !== "supported")
                    .map((f, i) => (
                      <li key={i}>
                        <span className="font-medium">{f.verdict}</span>: {f.claim} — {f.why}
                      </li>
                    ))}
                </ul>
              </details>
            )}

            {latest.research?.brief && (
              <details>
                <summary className="cursor-pointer font-medium">Research brief and sources</summary>
                <p className="mt-2">
                  <span className="font-medium">Intent:</span> {latest.research.brief.searchIntent}
                </p>
                <p>
                  <span className="font-medium">Original value:</span> {latest.research.brief.originalValue}
                </p>
                {latest.research.gaps?.length ? (
                  <p className="mt-1">
                    <span className="font-medium">Couldn&rsquo;t verify:</span> {latest.research.gaps.join("; ")}
                  </p>
                ) : null}
              </details>
            )}
          </>
        )}

        {!live && post.isAIGenerated && post.reviewStatus !== "PASS" && isAdmin && (
          <div className="rounded-md border border-amber-500/40 p-3">
            {!showOverride ? (
              <Button variant="ghost" size="sm" onClick={() => setShowOverride(true)}>
                <ShieldAlert /> Publish anyway (admin override)
              </Button>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-[var(--color-muted-foreground)]">
                  The review isn&rsquo;t PASS. Explain why this is safe to publish — the note is kept in the
                  review history.
                </p>
                <Textarea
                  value={overrideNote}
                  onChange={(e) => setOverrideNote(e.target.value)}
                  placeholder="e.g. Checked the flagged prices manually on Flipkart on 16 Dec; all correct."
                  rows={3}
                />
                <Button
                  size="sm"
                  variant="outline"
                  disabled={overrideNote.trim().length < 10 || approve.isPending}
                  onClick={() =>
                    approve.mutate(
                      { id: post.id, note: overrideNote.trim() },
                      { onSuccess: () => toast.success("Published with override"), onError },
                    )
                  }
                >
                  Confirm override
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
