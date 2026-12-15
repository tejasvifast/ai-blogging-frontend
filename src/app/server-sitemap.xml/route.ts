import { API_INTERNAL_URL, CACHE_TAGS } from "@/lib/constants";

/**
 * Dynamic sitemap for posts, categories and tags. The backend builds it from the
 * database (`GET /sitemap.xml`, URLs already on the public site domain); this
 * route serves it from the site's own host so it can be listed in the
 * next-sitemap index and robots.txt.
 */
export async function GET() {
  const res = await fetch(`${API_INTERNAL_URL}/sitemap.xml`, {
    headers: { "x-internal-key": process.env.REVALIDATE_SECRET ?? "" },
    // 5 min, so new posts reach search engines quickly.
    next: { revalidate: 300, tags: [CACHE_TAGS.posts] },
  });

  if (!res.ok) {
    return new Response("Sitemap temporarily unavailable", { status: 503 });
  }

  return new Response(await res.text(), {
    headers: { "Content-Type": "application/xml; charset=utf-8" },
  });
}
