"use client";

import { useEffect, useState } from "react";
import { Eye } from "lucide-react";
import { postsApi } from "@/lib/api/posts";
import { formatViews } from "@/lib/format";

/** Counts below this aren't shown ("3 views" reads as a deserted site). */
export const MIN_VISIBLE_VIEWS = 10;

/**
 * Eye icon + compact view count. Server-safe; used on cards and the hero.
 * Renders nothing for small counts; `separator` adds a leading "·" when shown.
 */
export function Views({ views, separator = false }: { views: number; separator?: boolean }) {
  if (views < MIN_VISIBLE_VIEWS) return null;
  return (
    <>
      {separator && <span aria-hidden>·</span>}
      <span className="inline-flex items-center gap-1" aria-label={`${views} views`}>
        <Eye className="h-4 w-4" aria-hidden />
        {formatViews(views)}
      </span>
    </>
  );
}

/**
 * Article-page view count. Pings the backend once per browser session to count
 * this reader (the page itself is ISR-cached, so the server can't count), then
 * shows the live total.
 */
export function ViewCount({ slug, initial }: { slug: string; initial: number }) {
  const [views, setViews] = useState(initial);

  useEffect(() => {
    if (navigator.webdriver) return;
    const key = `viewed:${slug}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked (private mode) — the backend still dedupes per IP.
    }
    postsApi
      .recordView(slug)
      .then((r) => setViews(r.views))
      .catch(() => {});
  }, [slug]);

  return <Views views={views} separator />;
}
