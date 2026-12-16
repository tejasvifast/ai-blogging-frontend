import { apiClient, unwrap, unwrapList } from "./client";
import type {
  AdminPostListParams,
  ApiSuccess,
  ArticleReview,
  CreatePostInput,
  Post,
  PostListParams,
  UpdatePostInput,
} from "@/types";

/**
 * Client-side Post API (Axios + Auth.js session). Public reads here are used by
 * interactive client components (search, infinite scroll); server-rendered pages
 * should use `lib/api/public.server.ts` for ISR caching + SEO.
 */
export const postsApi = {
  // ── Public ──
  list: (params?: PostListParams) =>
    unwrapList<Post>(apiClient.get<ApiSuccess<Post[]>>("/posts", { params })),

  getBySlug: (slug: string) =>
    unwrap<Post>(apiClient.get<ApiSuccess<Post>>(`/posts/${slug}`)),

  /** Count a reader view (the backend counts each IP once per post per 24h). */
  recordView: (slug: string) =>
    unwrap<{ views: number }>(
      apiClient.post<ApiSuccess<{ views: number }>>(`/posts/${slug}/view`),
    ),

  // ── Admin (require Bearer) ──
  adminList: (params?: AdminPostListParams) =>
    unwrapList<Post>(apiClient.get<ApiSuccess<Post[]>>("/admin/posts", { params })),

  adminGet: (id: string) =>
    unwrap<Post>(apiClient.get<ApiSuccess<Post>>(`/admin/posts/${id}`)),

  create: (input: CreatePostInput) =>
    unwrap<Post>(apiClient.post<ApiSuccess<Post>>("/admin/posts", input)),

  update: (id: string, input: UpdatePostInput) =>
    unwrap<Post>(apiClient.patch<ApiSuccess<Post>>(`/admin/posts/${id}`, input)),

  publish: (id: string) =>
    unwrap<Post>(apiClient.post<ApiSuccess<Post>>(`/admin/posts/${id}/publish`)),

  /** Approve & publish (or schedule for its proposed slot). Admins may override with a note. */
  approve: (id: string, override?: { note: string }) =>
    unwrap<Post>(
      apiClient.post<ApiSuccess<Post>>(
        `/admin/posts/${id}/approve`,
        override ? { override: true, note: override.note } : {},
      ),
    ),

  /** Re-run the editorial review on the current content. */
  rerunReview: (id: string) =>
    unwrap<ArticleReview>(apiClient.post<ApiSuccess<ArticleReview>>(`/admin/posts/${id}/review`)),

  reviews: (id: string) =>
    unwrap<ArticleReview[]>(apiClient.get<ApiSuccess<ArticleReview[]>>(`/admin/posts/${id}/reviews`)),

  remove: (id: string) => apiClient.delete(`/admin/posts/${id}`).then(() => undefined),
};
