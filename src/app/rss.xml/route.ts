import { API_INTERNAL_URL, CACHE_TAGS } from "@/lib/constants";

/**
 * RSS feed on the site's own host (linked in the footer and the <head>). The
 * backend builds it from the database (`GET /rss.xml`); same pattern as
 * server-sitemap.xml.
 */
export async function GET() {
  const res = await fetch(`${API_INTERNAL_URL}/rss.xml`, {
    headers: { "x-internal-key": process.env.REVALIDATE_SECRET ?? "" },
    // 5 min, so new posts reach search engines quickly.
    next: { revalidate: 300, tags: [CACHE_TAGS.posts] },
  });

  if (!res.ok) {
    return new Response("Feed temporarily unavailable", { status: 503 });
  }

  return new Response(await res.text(), {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
}
