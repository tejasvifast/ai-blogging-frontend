# CLAUDE.md — AI Blogging Frontend

Guide for working in this repo. Keep it current when architecture changes.

## MANDATORY TECHSAHI QUALITY RULES (read before any change)

1. Read `TECHSAHI_QUALITY_STANDARDS.md`. It is the same file in both repos; edit both copies together.
2. Follow all established editorial, SEO, design, performance and accessibility standards.
3. Never lower existing website quality for convenience or development speed.
4. Never publish low-quality, repetitive, generic or factually unverified articles.
5. Never fabricate sources, statistics, product testing or personal experiences.
6. Preserve existing SEO, responsive design and functionality.
7. Run the relevant checks after implementation:
   - `npm run quality` in each repo;
   - frontend `npm run quality:check` against a local `next start` or production;
   - backend `npm run quality:content` after content changes.
8. Check for regressions against `quality/score-history.md` (frontend repo) before calling a task done.

**New blog posts:**
- Follow the mandatory checklist (standards §2).
- Research reliable sources and verify every technical claim.
- Add original insight and practical value, in natural, readable language.
- Satisfy the search intent fully.
- Review the final article before publishing. The pipeline's gate never auto-publishes a failing draft.

**Pre-writing rule (mandatory):**
- **Research first.** Don't start writing. Research the topic in authoritative sources; verify facts, statistics, technical explanations, dates, prices and specs; prepare a research brief; verify that sources are authentic.
- **Separate audit.** After writing, run a separate factual audit. Remove any claim that can't be verified, or disclose the uncertainty.
- **Never publish** an article with fabricated references, unsupported statistics or major factual errors.
- **Priority:** accuracy and research quality always come before SEO, length and publishing frequency.
- **After publishing:** follow the post-publication accuracy policy (standards §7). Correct mistakes, keep the record, and keep "Updated" honest.

**Website changes:**
- Evaluate the impact on the quality baseline.
- Keep branding and UX consistent and avoid unnecessary dependencies.
- Verify mobile (390px), tablet (768px) and desktop.

**Quality gate:**
- A task is not complete if it introduces an unresolved quality regression.
- If a request conflicts with the standards, explain the conflict and propose a solution that keeps quality.
- Never manipulate quality scores. Report real improvements and regressions honestly.

## What this is
Next.js 15 (App Router) frontend for the AI blogging platform: a public editorial
blog plus an **admin panel** for managing posts, taxonomy, AI generation, scheduling,
and analytics. Talks to the Express API in `../ai-blogging-backend`.

## Stack
- **Next.js 15.1 (App Router)** + **React 19** + TypeScript (strict)
- **NextAuth v5 (Auth.js beta)** — JWT sessions, Google + Credentials providers
- **@tanstack/react-query 5** for client data/mutations; **axios** client
- **react-hook-form** + **zod** (`@hookform/resolvers`) for forms
- **Tailwind CSS 4** (+ `@tailwindcss/typography`), **CVA** for variants,
  design tokens in `src/styles/globals.css`
- **Radix UI** primitives (dialog, dropdown, label, slot), **lucide-react** icons
- **react-markdown** (+ remark-gfm, rehype-*) renders post content
- **Tiptap** (installed, available for rich editing), **recharts** (charts),
  **sonner** (toasts), **next-themes** (dark mode via `.dark` on `<html>`)

## Run
```bash
npm run dev        # next dev (localhost:3000)
npm run build      # next build
npm run start      # production server
npx tsc --noEmit   # typecheck
```
Env in `.env.local` (see `.env.example`). Key vars: `NEXT_PUBLIC_API_URL`
(backend base, **no /api prefix**), `AUTH_SECRET`, `AUTH_GOOGLE_ID/SECRET`
(must match backend's Google client), `REVALIDATE_SECRET` (must match backend).
NextAuth reads env **only at startup — restart dev after changing `.env.local`.**

## Layout
```
src/
  app/
    (public)/     # blog, post detail, category/tag/author, search, static pages + layout
    (auth)/login  # sign in / register
    (admin)/      # admin panel — layout.tsx gates auth; admin/<section>/page.tsx
    api/          # auth/[...nextauth], revalidate (ISR webhook), og image
  components/
    ui/           # design-system primitives (button, input, label, badge, card,
                  #   table, textarea, select, dialog, tabs, switch, skeleton…)
    admin/        # admin panel components (AdminSidebar, PostForm, per-section clients)
    public/       # blog UI (Header, PostCard, MarkdownContent, Pagination…)
    shared/       # Providers (Theme+Toaster, all pages), AppProviders (Session+Query: admin/login only), ThemeToggle
    auth/         # LoginForm
  lib/
    auth.ts       # NextAuth instance: handlers, auth(), signIn/out, callbacks
    auth.config.ts# edge-safe config (used by middleware.ts) — authorized() gates /admin
    api/          # client.ts (axios+Bearer), server.ts (fetch+ISR), + per-domain clients
    query-keys.ts # TanStack query key factory
    utils.ts      # cn()
  hooks/          # useAuth, usePosts, useCategories, useAi, useScheduler, useCampaigns
  types/          # models.ts, api.ts, auth.ts, next-auth.d.ts, index.ts
```

## API layer — two clients
- **`lib/api/client.ts`** (axios, `"use client"` paths): `baseURL = NEXT_PUBLIC_API_URL`,
  `withCredentials`. A request interceptor auto-attaches `Authorization: Bearer
  <accessToken>` from the NextAuth session (cached 30s); 401 → signs out. Helpers
  `unwrap<T>` (→ `data.data`) and `unwrapList<T>` (→ `{ items, meta }`).
- **`lib/api/server.ts`** (`server-only`, native fetch + Next cache): `serverFetch`,
  `serverFetchList`, `serverFetchOrNull` with `revalidate`/`tags` for ISR.
- Per-domain clients (reuse these — don't re-fetch raw): `posts.ts` (`postsApi`),
  `categories.ts` (`categoriesApi`, `tagsApi`), `ai.ts` (`aiApi`), `scheduler.ts`
  (`schedulerApi`), `campaigns.ts` (`campaignsApi`), `auth.ts` (`authApi`), `newsletter.ts`, `public.server.ts`.
- Errors normalize to `ApiError` (`lib/api/errors.ts`); `fieldErrors(err)` extracts
  Zod field errors for `form.setError`.

## Auth & role gating
- Server components: `const session = await auth()` (`@/lib/auth`); `session.user.role`
  is `"ADMIN" | "EDITOR"`, `session.accessToken` is the backend JWT.
- Client: `useAuth()` (`@/hooks/useAuth`) → `{ user, role, accessToken, isAuthenticated,
  isAdmin, isEditor, isLoading }`.
- `middleware.ts` runs `authorized()` on `/admin/:path*` (redirects anon to `/login`).
  Admin pages/layout also re-check with `auth()` (belt + suspenders).

## Conventions for new pages
1. Route = **Server Component** `page.tsx`; call `auth()`, redirect if unauthorized;
   render a `"use client"` component for interactivity.
2. Data via existing react-query hooks (`useAdminPosts`, `useCategories`, …); mutations
   invalidate `queryKeys.*`.
3. Forms: react-hook-form + zodResolver, mirror `components/auth/LoginForm.tsx`;
   surface errors with `fieldErrors()` + `toast`.
4. Style with `var(--color-*)` tokens (background, foreground, primary, muted, border,
   card, accent, ring) so light/dark both work. No `destructive` token — use red-* for
   dangerous actions. Merge classes with `cn()`.
5. Import via `@/` alias. Co-locate admin components under `components/admin/`.

## Rendering / caching
Public pages are Server Components with ISR (`export const revalidate`) and resilient
`.catch()` fallbacks. Post content is Markdown, rendered by
`components/public/MarkdownContent.tsx` (`{content}` prop) — reuse it for admin preview.
Backend mutations POST `/api/revalidate` (secret-guarded) to invalidate cache tags.

## Gotchas
- Backend has **no `/api` prefix** — `NEXT_PUBLIC_API_URL` points at the root.
- Restart `next dev` after `.env.local` changes.
- Google OAuth: the Console client needs redirect `…/api/auth/callback/google` and
  origin for the running host, and `AUTH_GOOGLE_ID` must match the backend's
  `GOOGLE_CLIENT_ID` (backend verifies the id_token audience).

## Content rules
Any article work (writing, editing, fixing posts) must follow the backend's
`../ai-blogging-backend/docs/content-rules.md` — research first, never invent facts/sources/testing,
cite sources, pass the quality gate. Legal pages (privacy, terms, disclaimer, about) must describe only
what the site really does: update them before enabling ads, affiliate tags or new tracking.

## Project status & history
Full session log (shared with the backend): `docs/claude-session-history.md`.
Update it when you finish a significant piece of work.

- New Post has two tabs: **Write manually** (`PostForm`) and **From topic (AI)**
  (`TopicCampaignWizard` — "My topics" daily list by default, or web-search / Google-Trends research).
- Post pages show `coverImageCredit` under the cover (Unsplash license).
- `lib/api/server.ts` sends `x-internal-key` (= `REVALIDATE_SECRET`) so the backend skips its
  per-IP rate limit for SSR.
- SEO routes in `src/app/`: `api/og` (1200×630 share image; `ogImageUrl()` in `lib/seo.ts`), `icon`,
  `apple-icon`, `manifest.ts`, `rss.xml` (proxies the backend feed) and `indexnow-key.txt` (serves
  `INDEXNOW_KEY`, which must match the backend's). Page metadata builders include `RSS_ALTERNATE` because a
  page-level `alternates` replaces the root layout's.
- Post views: `ViewCount` pings `POST /posts/:slug/view` once per session; cards show the cached count.
- Don't run `next build` while `npm run dev` is running here — both use `.next` and dev breaks.
- Public pages ship no session/React Query code: `AppProviders` wraps only `(admin)` and `(auth)`. Public
  components must not use `useSession`, `useAuth` or react-query hooks (search is server-rendered).
- `htmlLimitedBots: /.*/` in `next.config.ts` puts metadata in `<head>` for every client (Next otherwise
  streams it into `<body>` for non-bots); `scripts/quality-check.mjs` relies on it.
- Post cards, the hero and Popular items carry `data-post="<slug>"`; the quality crawl uses it to catch
  homepage duplicates. Keep it when changing those components.

## Working rules (learned the hard way)
- **Repo is public — never commit `.env.local`, keys, or raw Claude transcripts.**
- Locally run **`npm run dev`**. A stale `npm run start` build once hid weeks of changes — if the
  UI doesn't match the code, check what's serving port 3000.
- New remote image hosts must be added to `images.remotePatterns` in `next.config.ts`
  (otherwise `_next/image` returns 400).
- Admin pages need a real sign-in; Claude can't enter passwords — ask the user to sign in in
  the Chrome tab before UI testing.
- **Production is self-hosted** on the same Oracle VM as the backend (pm2 `web` behind Nginx):
  https://techsahi.com. We don't use Vercel, because Vercel Hobby forbids commercial use (ads).
  - Deploy with `../oracle-deploy/server/deploy.sh frontend`. It builds `origin/master`, so merge and push first.
  - `NEXT_PUBLIC_*` values are baked in at build time.
  - See **`DEPLOYMENT.md`**.
- Default branch is `master`; do feature work on a branch.
