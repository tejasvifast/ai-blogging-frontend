import type { Metadata } from "next";
import Link from "next/link";
import { Search as SearchIcon } from "lucide-react";
import { Container } from "@/components/public/Container";
import { PostGrid } from "@/components/public/PostGrid";
import { publicApi } from "@/lib/api/public.server";
import { buildPageMetadata } from "@/lib/seo";
import type { Post } from "@/types";

export const metadata: Metadata = buildPageMetadata({
  title: "Search",
  description: "Search TechSahi's guides to AI, software and gadgets.",
  path: "/search",
  noIndex: true, // search result pages shouldn't be indexed
});

const MIN_QUERY = 2;
const MAX_RESULTS = 12;

/** Server-rendered search: a plain GET form, so it works without JavaScript. */
export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const q = (await searchParams).q?.trim().slice(0, 100) ?? "";
  const searched = q.length >= MIN_QUERY;
  const results = searched
    ? await publicApi
        .listPosts({ search: q, limit: MAX_RESULTS, sort: "newest" })
        .then((r) => r.items)
        .catch(() => null)
    : [];

  return (
    <Container className="py-12 sm:py-16">
      <h1 className="mb-8 text-center font-serif text-4xl font-bold sm:text-5xl">Search</h1>

      <form action="/search" method="get" role="search" className="relative mx-auto max-w-2xl">
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[var(--color-muted-foreground)]"
        />
        <input
          type="search"
          name="q"
          defaultValue={q}
          minLength={MIN_QUERY}
          maxLength={100}
          required
          autoFocus={!searched}
          placeholder="Search articles…"
          aria-label="Search articles"
          className="h-14 w-full rounded-full border border-[var(--color-border)] bg-transparent pl-12 pr-28 text-base text-[var(--color-foreground)] placeholder:text-[var(--color-muted-foreground)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-ring)]"
        />
        <button
          type="submit"
          className="absolute right-2 top-1/2 h-10 -translate-y-1/2 rounded-full bg-[var(--color-primary)] px-5 text-sm font-medium text-[var(--color-primary-foreground)] hover:opacity-90"
        >
          Search
        </button>
      </form>

      <div className="mt-10" aria-live="polite">
        {!searched ? (
          <p className="text-center text-[var(--color-muted-foreground)]">
            Search by topic, product or keyword — or{" "}
            <Link href="/blog" className="underline underline-offset-4">
              browse all articles
            </Link>
            .
          </p>
        ) : results === null ? (
          <p className="text-center text-red-600 dark:text-red-400">
            Search is unavailable right now. Please try again later.
          </p>
        ) : results.length === 0 ? (
          <div className="text-center">
            <p className="font-serif text-xl font-bold">No results for “{q}”</p>
            <p className="mt-2 text-[var(--color-muted-foreground)]">
              Try different keywords or{" "}
              <Link href="/blog" className="underline underline-offset-4">
                browse the blog
              </Link>
              .
            </p>
          </div>
        ) : (
          <>
            <p className="mb-6 text-sm text-[var(--color-muted-foreground)]">
              {results.length === MAX_RESULTS ? `Top ${MAX_RESULTS}` : results.length} result
              {results.length === 1 ? "" : "s"} for “{q}”
            </p>
            <PostGrid posts={results as Post[]} headingLevel={2} />
          </>
        )}
      </div>
    </Container>
  );
}
