import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "./constants";
import type { Post } from "@/types";

export function absoluteUrl(path: string): string {
  return new URL(path, SITE_URL).toString();
}

/**
 * RSS feed link for <head>. Pages that set `alternates` (canonical) replace the
 * root layout's, so every page builder includes it.
 */
export const RSS_ALTERNATE = {
  "application/rss+xml": [{ url: "/rss.xml", title: SITE_NAME }],
};

/** Dynamic OG image URL (served by src/app/api/og/route.tsx). */
export function ogImageUrl(title: string, extra?: { category?: string }): string {
  const params = new URLSearchParams({ title });
  if (extra?.category) params.set("category", extra.category);
  return absoluteUrl(`/api/og?${params.toString()}`);
}

/** Canonical path for a paginated listing: page 1 is the bare path, others keep `?page=N`. */
export function pagedPath(path: string, page: number): string {
  return page > 1 ? `${path}?page=${page}` : path;
}

/** Page number from a `?page=` search param (invalid → 1). */
export function parsePage(value?: string): number {
  return Math.max(1, Math.floor(Number(value)) || 1);
}

/** Build Next Metadata for a single post. */
export function buildPostMetadata(post: Post): Metadata {
  const url = absoluteUrl(`/blog/${post.slug}`);
  const title = post.metaTitle ?? post.title;
  const description = post.metaDescription ?? post.excerpt ?? undefined;
  const image = post.coverImage ?? ogImageUrl(post.title, { category: post.category.name });
  const published = post.publishedAt ?? post.createdAt;

  return {
    title,
    description,
    keywords: post.keywords.length ? post.keywords : undefined,
    alternates: { canonical: url, types: RSS_ALTERNATE },
    authors: [{ name: post.author.name }],
    openGraph: {
      type: "article",
      url,
      title,
      description,
      siteName: SITE_NAME,
      publishedTime: published,
      modifiedTime: post.updatedAt,
      authors: [post.author.name],
      section: post.category.name,
      tags: post.tags.map((t) => t.name),
      images: [{ url: image, width: 1200, height: 630, alt: post.coverImageAlt ?? post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

/** Generic metadata builder for listing/static pages. */
export function buildPageMetadata(opts: {
  title: string;
  description?: string;
  path: string;
  noIndex?: boolean;
  /** Thin or filtered listings: keep out of the index but let crawlers follow links. */
  noIndexFollow?: boolean;
}): Metadata {
  const url = absoluteUrl(opts.path);
  // Paginated listings share page 1's description; number them so each page's is unique.
  const pageNo = opts.path.match(/[?&]page=(\d+)/)?.[1];
  const description =
    opts.description && pageNo ? `${opts.description} Page ${pageNo}.` : opts.description;
  return {
    title: opts.title,
    description,
    alternates: { canonical: url, types: RSS_ALTERNATE },
    robots: opts.noIndex
      ? { index: false, follow: false }
      : opts.noIndexFollow
        ? { index: false, follow: true }
        : undefined,
    openGraph: {
      title: opts.title,
      description,
      url,
      siteName: SITE_NAME,
      images: [{ url: ogImageUrl(opts.title), width: 1200, height: 630 }],
    },
    twitter: { card: "summary_large_image", title: opts.title, description },
  };
}
