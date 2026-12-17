/**
 * Domain models — mirror `../ai-blogging-backend/prisma/schema.prisma` and the
 * shapes actually serialized by the API (relations included, dates as ISO strings).
 */

export type Role = "ADMIN" | "EDITOR";
export type Provider = "CREDENTIALS" | "GOOGLE";
export type PostStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED" | "ARCHIVED";
/** Editorial review (TECHSAHI_QUALITY_STANDARDS.md §2). Only PASS may go live. */
export type ReviewStatus = "PASS" | "NEEDS_REVISION" | "FAIL";

/** ISO-8601 timestamp string (dates serialize as strings over JSON). */
export type ISODateString = string;

/** Full user minus password — returned by /auth/* endpoints. */
export interface User {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  bio: string | null;
  role: Role;
  provider: Provider;
  googleId: string | null;
  emailVerified: boolean;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

/** Public-safe author subset embedded in Post responses (no email/role). */
export interface PublicAuthor {
  id: string;
  name: string;
  avatar: string | null;
  bio: string | null;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  createdAt: ISODateString;
  /** Present on list/detail endpoints — count of PUBLISHED posts only. */
  _count?: { posts: number };
}

export interface Tag {
  id: string;
  name: string;
  slug: string;
  _count?: { posts: number };
}

export interface Post {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  coverImage: string | null;
  coverImageAlt: string | null;
  coverImageCredit?: string | null;
  metaTitle: string | null;
  metaDescription: string | null;
  keywords: string[];
  status: PostStatus;
  isFeatured: boolean;
  isAIGenerated: boolean;
  aiProvider: string | null;
  aiModel: string | null;
  authorId: string;
  categoryId: string;
  views: number;
  readingTime: number | null;
  publishedAt: ISODateString | null;
  scheduledFor: ISODateString | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  /** Latest editorial review; null for posts never reviewed (e.g. hand-written). */
  reviewStatus?: ReviewStatus | null;
  // Relations (always included by the API):
  author: PublicAuthor;
  category: Category;
  tags: Tag[];
}

export interface CronJob {
  id: string;
  name: string;
  description: string | null;
  cronExpression: string;
  enabled: boolean;
  config: CronJobConfig;
  lastRunAt: ISODateString | null;
  lastRunStatus: string | null;
  nextRunAt: ISODateString | null;
  runCount: number;
  createdAt: ISODateString;
  updatedAt: ISODateString;
}

export interface CronJobConfig {
  topic?: string;
  topics?: string[];
  categoryId: string;
  tagIds?: string[];
  provider?: AiProvider;
  contentModel?: string;
  autoPublish?: boolean;
}

/** "local" = free open-weight model on the TechSahi server (Ollama). */
export type AiProvider = "local" | "anthropic" | "openai";

export interface GenerationLog {
  id: string;
  postId: string | null;
  cronJobId: string | null;
  status: string;
  provider: string;
  model: string;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  cost: number | null;
  durationMs: number | null;
  error: string | null;
  metadata: Record<string, unknown> | null;
  createdAt: ISODateString;
}

// ─── Topic campaigns ─────────────────────────────────────────────────────
export type CampaignStatus =
  "RESEARCHING" | "READY" | "SCHEDULED" | "COMPLETED" | "CANCELLED" | "FAILED";
export type ResearchMode = "WEB_SEARCH" | "GOOGLE_TRENDS" | "MANUAL";
export type CampaignItemStatus =
  | "PENDING"
  | "GENERATING"
  | "AWAITING_APPROVAL"
  | "SCHEDULED"
  | "PUBLISHED"
  | "FAILED"
  | "CANCELLED";

export interface CampaignSource {
  title?: string;
  url: string;
}

export interface CampaignItem {
  id: string;
  campaignId: string;
  position: number;
  title: string;
  angle: string;
  whyTrending: string | null;
  sources: CampaignSource[] | null;
  slotAt: ISODateString | null;
  status: CampaignItemStatus;
  postId: string | null;
  error: string | null;
  post?: {
    id: string;
    slug: string;
    status: PostStatus;
    publishedAt: ISODateString | null;
    scheduledFor: ISODateString | null;
  } | null;
}

export interface TopicCampaign {
  id: string;
  seedTopic: string;
  researchMode: ResearchMode;
  geo: string;
  days: number;
  postsPerDay: number;
  timeSlots: string[];
  timezone: string;
  startDate: string | null;
  categoryId: string;
  tagIds: string[];
  provider: AiProvider | null;
  contentModel: string | null;
  status: CampaignStatus;
  error: string | null;
  researchMeta: { cost?: number; mode?: ResearchMode } | null;
  createdAt: ISODateString;
  updatedAt: ISODateString;
  /** Present on GET /admin/campaigns/:id. */
  items?: CampaignItem[];
  /** Present on the list endpoint. */
  itemCount?: number;
}

/* ── Google Analytics (admin) ─────────────────────────────── */

export type GaRange = "7d" | "28d" | "90d";

/** GET /admin/analytics/ga — website traffic from GA4 (public pages only). */
export interface GaOverviewData {
  configured: true;
  range: GaRange;
  generatedAt: ISODateString;
  realtimeActiveUsers: number;
  totals: {
    activeUsers: number;
    newUsers: number;
    sessions: number;
    pageViews: number;
    avgEngagementSeconds: number;
  };
  daily: Array<{ date: string; activeUsers: number; pageViews: number }>;
  topPages: Array<{ path: string; title: string; pageViews: number; activeUsers: number }>;
  sources: Array<{ channel: string; sessions: number }>;
  countries: Array<{ country: string; activeUsers: number }>;
  devices: Array<{ device: string; activeUsers: number }>;
}

/** `configured: false` until GA4 credentials are set on the backend. */
export type GaOverview = GaOverviewData | { configured: false; range: GaRange };

/** GET /admin/analytics/audience — what brings US/UK readers (last 90 days). */
export interface AudienceInsights {
  generatedAt: ISODateString;
  sources: { ga: boolean; searchConsole: boolean };
  /** score = 3 × US/UK views + other views */
  posts: Array<{
    slug: string;
    title: string;
    category: string;
    usUkViews: number;
    otherViews: number;
    score: number;
  }>;
  categories: Array<{
    name: string;
    slug: string;
    usUkViews: number;
    otherViews: number;
    score: number;
  }>;
  queries: Array<{
    query: string;
    country: string;
    page: string;
    impressions: number;
    clicks: number;
    position: number;
  }>;
  hasData: boolean;
}

// ─── Editorial review ───────────────────────────────────────────────────
export type ClaimVerdict = "verified" | "not_found" | "unverifiable" | "unsourced" | "dead_link";

export interface ReviewClaim {
  text: string;
  urls: string[];
  verdict: ClaimVerdict;
  missing: string[];
}

export interface ArticleReview {
  id: string;
  postId: string;
  status: ReviewStatus;
  /** "gate" (automated), "recheck" (post-publication check) or "editor:<userId>". */
  decidedBy: string;
  reasons: string[];
  claims: {
    summary?: Record<string, number>;
    claims?: ReviewClaim[];
    flagged?: ReviewClaim[];
    unattributedBenchmarks?: string[];
    factCheck?: Array<{ claim: string; verdict: "supported" | "unsupported" | "overstated"; why: string }> | null;
  } | null;
  research: {
    available: boolean;
    brief?: { objective: string; searchIntent: string; originalValue: string } | null;
    sources?: Array<{ title: string; url: string; publisher?: string; publishedAt?: string }>;
    gaps?: string[];
  } | null;
  note: string | null;
  createdAt: ISODateString;
}
