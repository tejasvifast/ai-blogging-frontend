import { cn } from "@/lib/utils";
import type { PostStatus, ReviewStatus } from "@/types";

const STYLES: Record<PostStatus, string> = {
  PUBLISHED: "bg-green-500/15 text-green-600 dark:text-green-400",
  DRAFT: "bg-slate-500/15 text-slate-600 dark:text-slate-300",
  SCHEDULED: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  ARCHIVED: "bg-red-500/15 text-red-600 dark:text-red-400",
};

export function StatusBadge({ status, className }: { status: PostStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize",
        STYLES[status],
        className,
      )}
    >
      {status.toLowerCase()}
    </span>
  );
}

const REVIEW_STYLES: Record<ReviewStatus, string> = {
  PASS: "bg-green-500/15 text-green-600 dark:text-green-400",
  NEEDS_REVISION: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
  FAIL: "bg-red-500/15 text-red-600 dark:text-red-400",
};
const REVIEW_LABELS: Record<ReviewStatus, string> = {
  PASS: "review: pass",
  NEEDS_REVISION: "needs revision",
  FAIL: "review: fail",
};

/** Editorial review status (only shown for reviewed posts). */
export function ReviewBadge({ status, className }: { status?: ReviewStatus | null; className?: string }) {
  if (!status) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
        REVIEW_STYLES[status],
        className,
      )}
    >
      {REVIEW_LABELS[status]}
    </span>
  );
}
