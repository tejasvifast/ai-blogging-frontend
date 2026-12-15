#!/usr/bin/env node
/**
 * Site quality crawl (TECHSAHI_QUALITY_STANDARDS.md §5). No dependencies: fetch + regex.
 *
 *   node scripts/quality-check.mjs [baseUrl] [--external] [--json=out.json]
 *
 * baseUrl defaults to https://techsahi.com. Against a local `next start`, pass
 * http://localhost:3000; canonical/sitemap URLs still point at SITE (production) and
 * are mapped back to baseUrl for fetching.
 *
 * Fails (exit 1) on: broken internal links, sitemap URLs that aren't indexable 200 pages,
 * missing/duplicate titles or meta descriptions, missing/foreign canonicals, invalid
 * JSON-LD, <img> without alt, not exactly one <h1>, missing lang/viewport, Open Graph /
 * Twitter card gaps, and article problems (URL in meta description, no Sources section).
 * Warns on: external link failures (--external; bot-blocking makes them noisy),
 * indexable pages missing from the sitemap, heading-level skips, long titles/descriptions.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const BASE = (args.find((a) => a.startsWith("http")) ?? "https://techsahi.com").replace(/\/$/, "");
const SITE = "https://techsahi.com";
const CHECK_EXTERNAL = args.includes("--external");
const JSON_OUT = args.find((a) => a.startsWith("--json="))?.slice(7);
const MAX_PAGES = 400;
const CONCURRENCY = 6;
const SKIP = /^\/(admin|api|login|_next)(\/|$)|\.(xml|txt|png|jpe?g|webp|svg|ico|js|css)$/i;
const UA = "Mozilla/5.0 (compatible; TechSahiQualityCheck/1.0)";
// Some sites (government portals, Google Support) answer unknown bots with 404, so
// external links are checked as a regular browser.
const BROWSER_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

const errors = [];
const warnings = [];
const err = (page, msg) => errors.push(`${page}: ${msg}`);
const warn = (page, msg) => warnings.push(`${page}: ${msg}`);

/** Production URL → the URL we actually fetch (same path on BASE). */
const toBase = (url) => (url.startsWith(SITE) ? BASE + url.slice(SITE.length) : url);
const pathOf = (url) => {
  const u = new URL(url, SITE);
  return u.pathname.replace(/\/$/, "") + u.search || "/";
};

async function get(url, timeoutMs = 30_000) {
  try {
    const res = await fetch(url, {
      redirect: "manual",
      headers: { "user-agent": UA },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const type = res.headers.get("content-type") ?? "";
    const body = /html|xml|text\/plain/.test(type) ? await res.text() : "";
    return {
      status: res.status,
      location: res.headers.get("location"),
      body,
      type,
      hsts: res.headers.get("strict-transport-security"),
    };
  } catch (e) {
    return { status: 0, error: String(e.cause?.code ?? e.name), body: "" };
  }
}

const attr = (tag, name) =>
  tag
    .match(new RegExp(`\\s${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, "i"))
    ?.slice(2)
    .find((v) => v !== undefined);
const decode = (s = "") =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
const metaContent = (html, key) => {
  for (const tag of html.match(/<meta\s[^>]*>/gi) ?? []) {
    if ([attr(tag, "name"), attr(tag, "property")].some((v) => v?.toLowerCase() === key))
      return decode(attr(tag, "content"));
  }
  return undefined;
};
const stripTags = (s) => decode(s.replace(/<[^>]+>/g, "")).trim();

const REQUIRED_LD = {
  Organization: ["name", "url", "logo"],
  WebSite: ["name", "url"],
  Person: ["name"],
  BlogPosting: ["headline", "datePublished", "author", "image", "mainEntityOfPage"],
  Article: ["headline", "datePublished", "author", "image"],
  BreadcrumbList: ["itemListElement"],
  CollectionPage: ["name", "url"],
  FAQPage: ["mainEntity"],
};

function checkJsonLd(page, html) {
  const blocks = [
    ...html.matchAll(/<script[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi),
  ];
  const types = [];
  for (const [, raw] of blocks) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      err(page, "JSON-LD does not parse");
      continue;
    }
    const nodes = (Array.isArray(data) ? data : (data["@graph"] ?? [data])).flat();
    for (const node of nodes) {
      const type = [node["@type"]].flat()[0];
      types.push(type);
      for (const field of REQUIRED_LD[type] ?? []) {
        const v = node[field];
        if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length))
          err(page, `JSON-LD ${type} missing "${field}"`);
      }
      if (type === "BreadcrumbList") {
        for (const item of node.itemListElement ?? []) {
          if (!item.position || !item.name)
            err(page, "JSON-LD BreadcrumbList item missing position/name");
        }
      }
      if (node.aggregateRating || node.review)
        err(page, `JSON-LD ${type} has ratings/reviews (TechSahi publishes none)`);
    }
  }
  return types;
}

/** Checks one HTML page; returns what the crawl needs. */
function checkPage(page, html) {
  // Next.js streams metadata into <body> for clients it doesn't treat as bots, so read
  // the tags from the whole document (bots get them in <head>).
  const head = html.replace(/<script[\s\S]*?<\/script>/gi, "");
  const robots = metaContent(head, "robots") ?? "";
  const noindex = /noindex/i.test(robots);
  const title = stripTags(head.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "");
  const description = metaContent(head, "description");
  const canonicalTag = head.match(/<link\s[^>]*rel="canonical"[^>]*>/i)?.[0];
  const canonical = canonicalTag ? decode(attr(canonicalTag, "href")) : undefined;

  if (!/<html[^>]*\slang="[a-z]/i.test(html)) err(page, "missing <html lang>");
  if (!metaContent(head, "viewport")) err(page, "missing viewport meta");
  if (!title) err(page, "missing <title>");
  else if (title.length > 70) warn(page, `title is ${title.length} chars (Google shows ~60)`);

  if (!noindex) {
    if (!description) err(page, "missing meta description");
    else {
      if (description.length > 170) warn(page, `meta description is ${description.length} chars`);
      if (/https?:\/\/|\]\(/.test(description))
        err(page, "meta description contains a URL or Markdown");
    }
    if (!canonical) err(page, "missing canonical");
    else if (!canonical.startsWith(SITE)) err(page, `canonical on another origin: ${canonical}`);
    for (const key of ["og:title", "og:description", "og:url", "og:image", "twitter:card"]) {
      if (!metaContent(head, key)) err(page, `missing ${key}`);
    }
  }

  const body = html.replace(/<head[\s\S]*?<\/head>/i, "").replace(/<title[\s\S]*?<\/title>/gi, "");
  const h1s = body.match(/<h1[\s>]/gi)?.length ?? 0;
  if (h1s !== 1) err(page, `${h1s} <h1> elements (expected 1)`);
  let last = 1;
  for (const [, level] of body.matchAll(/<h([1-6])[\s>]/gi)) {
    if (Number(level) > last + 1) {
      warn(page, `heading skips from h${last} to h${level}`);
      break;
    }
    last = Number(level);
  }
  for (const img of body.match(/<img\s[^>]*>/gi) ?? []) {
    if (!/\salt\s*=/.test(img))
      err(page, `<img> without alt: ${(attr(img, "src") ?? "").slice(0, 80)}`);
  }
  const ldTypes = checkJsonLd(page, html);

  if (/^\/blog\/[^/?]+$/.test(page) && !noindex) {
    if (!ldTypes.includes("BlogPosting") && !ldTypes.includes("Article"))
      err(page, "article has no BlogPosting JSON-LD");
    if (!ldTypes.includes("BreadcrumbList")) err(page, "article has no BreadcrumbList JSON-LD");
    if (!/<h2[^>]*>(?:<[^>]+>)*\s*Sources\s*(?:<\/[^>]+>)*<\/h2>/i.test(body))
      err(page, "article has no Sources section");
    if (/>\s*Advertisement\s*</i.test(body)) err(page, "empty ad placeholder rendered");
  }

  const links = [];
  for (const a of body.match(/<a\s[^>]*>/gi) ?? []) {
    const href = attr(a, "href");
    if (href) links.push(decode(href));
  }
  return { noindex, title, description, canonical, links };
}

async function sitemapUrls() {
  const urls = new Set();
  const queue = [`${BASE}/sitemap.xml`];
  while (queue.length) {
    const url = queue.shift();
    const res = await get(url);
    if (res.status !== 200) {
      err("sitemap", `${pathOf(url)} returned ${res.status || res.error}`);
      continue;
    }
    for (const [, loc] of res.body.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      const u = decode(loc);
      if (/<sitemapindex/i.test(res.body)) queue.push(toBase(u));
      else urls.add(u);
    }
  }
  return urls;
}

/** Page-level facts the quality score needs (TECHSAHI_QUALITY_STANDARDS.md §4). */
async function collectSignals(seen) {
  const html = async (path) => (await get(BASE + path)).body;
  const home = await get(`${BASE}/`);
  const main = home.body.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? home.body;
  // Each card, hero and popular item carries data-post="<slug>".
  const cards = [...main.matchAll(/data-post="([^"]+)"/g)].map((m) => m[1]);
  const homepageDuplicates = cards.length ? cards.length - new Set(cards).size : null;

  // Category links in the header and on /blog must not lead to empty listings.
  const blog = await html("/blog");
  const listingLinks = new Set(
    [
      ...`${home.body}${blog}`.matchAll(/href="(\/category\/[^"?#]+|\/blog\?category=[^"#]+)"/g),
    ].map((m) => decode(m[1])),
  );
  let emptyListings = 0;
  for (const path of listingLinks) {
    if (/No posts (found|in this category)/i.test(await html(path))) {
      emptyListings += 1;
      warn(path, "linked listing has no posts");
    }
  }

  const search = await html("/search?q=ai");
  const searchWithoutJs = /data-post="/.test(search);

  const legal = ["/about", "/contact", "/privacy-policy", "/terms", "/disclaimer"];
  const footer = home.body.match(/<footer[\s\S]*?<\/footer>/i)?.[0] ?? "";
  const legalPagesOk = legal.every(
    (p) => seen.get(p)?.status === 200 && footer.includes(`href="${p}"`),
  );

  const about = await html("/about");
  const aiDisclosed = /\bAI\b[^.]{0,120}\b(research|draft|writ)/i.test(stripTags(about));

  const articles = [...seen]
    .filter(([p, r]) => /^\/blog\/[^/?]+$/.test(p) && r.status === 200 && !r.noindex)
    .map(([p]) => p);
  let dated = 0;
  for (const p of articles) {
    const page = await html(p);
    if (
      /"datePublished"/.test(page) &&
      /"dateModified"/.test(page) &&
      /<time[^>]+dateTime=/i.test(page)
    )
      dated += 1;
  }

  return {
    homepageCards: cards.length,
    homepageDuplicates,
    emptyListings,
    searchWithoutJs,
    legalPagesOk,
    aiDisclosed,
    adPlaceholders: errors.filter((e) => e.includes("ad placeholder")).length,
    articles: articles.length,
    articlesWithDates: dated,
    hsts: Boolean(home.hsts),
  };
}

async function main() {
  console.log(`Quality check: ${BASE}${BASE === SITE ? "" : ` (canonical site ${SITE})`}`);
  const robots = await get(`${BASE}/robots.txt`);
  if (robots.status !== 200) err("/robots.txt", `status ${robots.status || robots.error}`);
  else {
    if (!/Sitemap:\s*https:\/\/techsahi\.com\/sitemap\.xml/i.test(robots.body))
      err("/robots.txt", "no Sitemap line");
    if (/Disallow:\s*\/\s*$/m.test(robots.body)) err("/robots.txt", "disallows the whole site");
  }

  const inSitemap = await sitemapUrls();
  const seen = new Map(); // path → result
  const linkedFrom = new Map(); // path → first page linking to it
  const external = new Map();
  const queue = ["/", ...[...inSitemap].map(pathOf)];

  const visit = async (path) => {
    const res = await get(BASE + path);
    const result = { status: res.status, error: res.error };
    if (res.status >= 300 && res.status < 400 && res.location) {
      result.redirect = pathOf(new URL(res.location, BASE + path).href);
      enqueue(result.redirect, path);
    } else if (res.status === 200 && res.type.includes("html")) {
      Object.assign(result, checkPage(path, res.body));
      for (const href of result.links) {
        if (href.startsWith("#") || /^(mailto|tel|javascript):/i.test(href)) continue;
        const abs = new URL(href, SITE + path);
        if (abs.origin === SITE || abs.origin === BASE) enqueue(pathOf(abs.href), path);
        else if (/^https?:$/.test(abs.protocol) && !external.has(abs.href))
          external.set(abs.href, path);
      }
      delete result.links;
    }
    seen.set(path, result);
  };
  const enqueue = (path, from) => {
    if (SKIP.test(new URL(path, SITE).pathname)) return;
    if (!linkedFrom.has(path)) linkedFrom.set(path, from);
    if (!seen.has(path) && !queue.includes(path)) queue.push(path);
  };

  while (queue.length && seen.size < MAX_PAGES) {
    const batch = queue.splice(0, CONCURRENCY).filter((p) => !seen.has(p));
    batch.forEach((p) => seen.set(p, { pending: true }));
    await Promise.all(batch.map(visit));
  }
  if (queue.length) warn("crawl", `stopped at ${MAX_PAGES} pages; ${queue.length} not checked`);

  // Broken internal links
  for (const [path, r] of seen) {
    if (r.status === 404 || r.status >= 500 || r.status === 0) {
      err(path, `${r.status || r.error} (linked from ${linkedFrom.get(path) ?? "sitemap"})`);
    }
  }

  // Sitemap entries must be indexable 200 pages with a self canonical
  for (const url of inSitemap) {
    const path = pathOf(url);
    const r = seen.get(path);
    if (!r) continue;
    if (r.status !== 200)
      err(path, `in sitemap but returns ${r.status}${r.redirect ? ` → ${r.redirect}` : ""}`);
    else if (r.noindex) err(path, "in sitemap but noindex");
    else if (r.canonical && pathOf(r.canonical) !== path)
      err(path, `in sitemap but canonical is ${pathOf(r.canonical)}`);
  }

  // Indexable, self-canonical pages: unique titles/descriptions, listed in the sitemap
  const indexable = [...seen].filter(
    ([p, r]) =>
      r.status === 200 &&
      r.title !== undefined &&
      !r.noindex &&
      r.canonical &&
      pathOf(r.canonical) === p,
  );
  const sitemapPaths = new Set([...inSitemap].map(pathOf));
  for (const field of ["title", "description"]) {
    const byValue = new Map();
    for (const [p, r] of indexable) {
      if (!r[field]) continue;
      byValue.set(r[field], [...(byValue.get(r[field]) ?? []), p]);
    }
    for (const [value, pages] of byValue) {
      if (pages.length > 1) err(pages.join(", "), `duplicate ${field}: "${value.slice(0, 70)}"`);
    }
  }
  for (const [p] of indexable) {
    if (!p.includes("?") && !sitemapPaths.has(p)) warn(p, "indexable but not in the sitemap");
  }
  // Pages pointing their canonical at a page that isn't a 200
  for (const [p, r] of seen) {
    if (!r.canonical || r.noindex) continue;
    const target = seen.get(pathOf(r.canonical));
    if (target && target.status !== 200)
      err(p, `canonical target ${pathOf(r.canonical)} returns ${target.status}`);
  }

  if (CHECK_EXTERNAL) {
    const entries = [...external];
    for (let i = 0; i < entries.length; i += 10) {
      await Promise.all(
        entries.slice(i, i + 10).map(async ([url, from]) => {
          let res = await fetch(url, {
            method: "HEAD",
            redirect: "follow",
            headers: { "user-agent": BROWSER_UA },
            signal: AbortSignal.timeout(20_000),
          }).catch(() => null);
          // Some servers answer HEAD with 403/404/405 but serve GET fine: confirm with GET.
          if (!res || res.status >= 400)
            res = await fetch(url, {
              redirect: "follow",
              headers: { "user-agent": BROWSER_UA },
              signal: AbortSignal.timeout(20_000),
            }).catch(() => null);
          if (!res) warn(from, `external link unreachable: ${url}`);
          else if (res.status === 404 || res.status === 410)
            warn(from, `external link ${res.status}: ${url}`);
        }),
      );
    }
  }

  // The standards doc lives in both repos; the copies must match.
  const here = new URL("../TECHSAHI_QUALITY_STANDARDS.md", import.meta.url);
  const mirror = new URL(
    "../../ai-blogging-backend/TECHSAHI_QUALITY_STANDARDS.md",
    import.meta.url,
  );
  if (
    existsSync(here) &&
    existsSync(mirror) &&
    readFileSync(here, "utf8") !== readFileSync(mirror, "utf8")
  ) {
    err("TECHSAHI_QUALITY_STANDARDS.md", "frontend and backend copies differ");
  }

  const signals = await collectSignals(seen);

  const summary = {
    date: new Date().toISOString(),
    base: BASE,
    pages: seen.size,
    indexable: indexable.length,
    sitemapUrls: inSitemap.size,
    externalLinks: external.size,
    brokenExternal: warnings.filter((w) => /external link (404|410)/.test(w)).length,
    headingWarnings: warnings.filter((w) => w.includes("heading skips")).length,
    missingFromSitemap: warnings.filter((w) => w.includes("not in the sitemap")).length,
    signals,
    errors,
    warnings,
  };
  if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(summary, null, 1) + "\n");
  console.log(
    `${seen.size} pages crawled, ${indexable.length} indexable, ${inSitemap.size} in sitemap, ${external.size} external links${CHECK_EXTERNAL ? " checked" : ""}`,
  );
  if (warnings.length) console.log(`\n${warnings.length} warning(s):\n  ${warnings.join("\n  ")}`);
  if (errors.length) {
    console.log(`\n✗ ${errors.length} error(s):\n  ${errors.join("\n  ")}`);
    process.exitCode = 1;
  } else console.log("\n✓ no errors");
}

main();
