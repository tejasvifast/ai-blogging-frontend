/**
 * API envelope + request DTOs — mirror `../ai-blogging-backend/src/utils/apiResponse.ts`
 * and the module validators.
 */
import type { AiProvider, PostStatus, ResearchMode, ReviewStatus } from "./models";

/** Pagination block returned in the sibling `meta` of list responses. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown; // e.g. Zod .flatten(): { formErrors, fieldErrors }
    stack?: string; // non-production only
  };
}

export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "INTERNAL_ERROR"
  | "DB_ERROR"
  | "DB_VALIDATION_ERROR";

/** Convenience: a list payload together with its pagination meta. */
export interface Paginated<T> {
  items: T[];
  meta: PaginationMeta;
}

// ─── Sort / query params ────────────────────────────────────────────────
export type PostSort = "newest" | "oldest" | "popular";

export interface PostListParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string; // slug
  tag?: string; // slug
  sort?: PostSort;
  featured?: boolean;
}

export interface AdminPostListParams extends PostListParams {
  status?: PostStatus;
  review?: ReviewStatus;
}

// ─── Post write DTOs (createPostSchema / updatePostSchema) ───────────────
export interface CreatePostInput {
  title: string;
  content: string;
  excerpt?: string;
  slug?: string;
  coverImage?: string;
  coverImageAlt?: string;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string[];
  categoryId: string;
  tagIds?: string[];
  status?: PostStatus;
  isFeatured?: boolean;
  scheduledFor?: string; // ISO date; must be future when status=SCHEDULED
}

export type UpdatePostInput = Partial<CreatePostInput>;

// ─── Category / Tag write DTOs ───────────────────────────────────────────
export interface CreateCategoryInput {
  name: string;
  description?: string;
  icon?: string;
  color?: string; // hex
  slug?: string;
}
export type UpdateCategoryInput = Partial<CreateCategoryInput>;

export interface CreateTagInput {
  name: string;
  slug?: string;
}
export type UpdateTagInput = Partial<CreateTagInput>;

// ─── AI generation (generateArticleSchema) ──────────────────────────────
export interface GenerateArticleInput {
  topic: string;
  categoryId: string;
  tagIds?: string[];
  provider?: AiProvider;
  contentModel?: string;
  autoPublish?: boolean;
}

export interface EnqueuedJob {
  jobId: string;
  status: "queued";
}

export type JobState = "waiting" | "active" | "completed" | "failed" | "delayed";

export interface AiJobStatus {
  jobId: string;
  state: JobState;
  progress: number | Record<string, unknown>;
  attemptsMade: number;
  result: { postId: string; slug: string; status: string } | null;
  failedReason: string | null;
}

export interface GenerationLogListParams {
  page?: number;
  limit?: number;
  status?: "SUCCESS" | "FAILED";
}

// ─── Scheduler / cron write DTOs ─────────────────────────────────────────
export interface CreateCronJobInput {
  name: string;
  description?: string;
  cronExpression: string;
  enabled?: boolean;
  config: {
    topic?: string;
    topics?: string[];
    categoryId: string;
    tagIds?: string[];
    provider?: AiProvider;
    contentModel?: string;
    autoPublish?: boolean;
  };
}
export type UpdateCronJobInput = Partial<CreateCronJobInput>;
export type MaintenanceTask = "publish-scheduled" | "cleanup-drafts";

// ─── Topic campaigns (campaigns.validator.ts) ────────────────────────────
export interface CreateCampaignInput {
  /** Required for WEB_SEARCH / GOOGLE_TRENDS. */
  seedTopic?: string;
  researchMode: ResearchMode;
  /** MANUAL only: your own topics, one post each. */
  topics?: string[];
  /** Required for WEB_SEARCH / GOOGLE_TRENDS (MANUAL derives it). */
  days?: number;
  postsPerDay?: number;
  geo?: string;
  categoryId: string;
  tagIds?: string[];
  provider?: AiProvider;
  contentModel?: string;
}

export interface ScheduleCampaignInput {
  timeSlots: string[];
  timezone: string;
  startDate?: string;
}

export interface UpdateCampaignItemInput {
  title?: string;
  angle?: string;
}

// ─── Newsletter ──────────────────────────────────────────────────────────
export interface NewsletterSubscribeResponse {
  message: string;
  status: string; // 'verified' if already subscribed, else pending
}

// ─── Server activity (admin) ─────────────────────────────────────────────
/** A section the backend couldn't read comes back as { error } (the rest still render). */
export type ActivitySection<T> = T | { error: string };

export interface ActivityJob {
  id?: string;
  name: string;
  startedAt?: string | null;
  elapsedSeconds?: number | null;
}

export interface ActivityFinishedJob {
  id?: string;
  name: string;
  state: "completed" | "failed";
  finishedAt: string | null;
  durationSeconds: number | null;
  result: string | null;
}

export interface ActivityQueue {
  counts: Record<string, number>;
  active: ActivityJob[];
  recent: ActivityFinishedJob[];
}

export interface ActivityTopic {
  id: string;
  title: string;
  /** SELECTED = in progress, WRITTEN = passed, HELD = draft that didn't pass, FAILED = not written,
   *  INTERRUPTED = a stopped run left it unfinished (tried again later). */
  status: string;
  note: string | null;
  postId: string | null;
  createdAt: string;
}

export interface LogLine {
  time: string;
  level: string;
  message: string;
  details: string | null;
}

export interface ServerActivity {
  generatedAt: string;
  services: ActivitySection<{
    api: { ok: boolean; uptimeSeconds: number };
    database: { ok: boolean };
    redis: { ok: boolean };
    localModel: { ok: boolean; loaded: Array<{ name: string; sizeGb: number | null; unloadsAt: string | null }> };
  }>;
  settings: {
    writer: string;
    writerModel: string;
    localModels: string[];
    dailyArticles: number;
    autoPublish: boolean;
    autoReview: boolean;
    webResearch: boolean;
  };
  jobs: ActivitySection<{
    scheduler: ActivityQueue;
    generation: ActivityQueue;
    schedules: Array<{ id: string; name: string; pattern: string | null; timezone: string | null; nextRunAt: string | null }>;
  }>;
  today: ActivitySection<{ day: string; target: number; passed: number; topics: ActivityTopic[] }>;
  publishing: ActivitySection<{
    scheduled: Array<{ id: string; title: string; slug: string; scheduledFor: string | null; reviewStatus: string | null }>;
    publishedToday: Array<{ id: string; title: string; slug: string; publishedAt: string | null; isAIGenerated: boolean }>;
  }>;
  recent: ActivitySection<{
    reviews: Array<{ id: string; status: string; decidedBy: string; reasons: string[]; createdAt: string; post: { id: string; title: string } | null }>;
    generations: Array<{ id: string; status: string; provider: string; model: string; durationMs: number | null; cost: number | null; error: string | null; postId: string | null; createdAt: string }>;
  }>;
  log: ActivitySection<LogLine[] | null>;
}
