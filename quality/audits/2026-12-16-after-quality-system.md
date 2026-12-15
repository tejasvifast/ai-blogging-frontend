# Quality audit: after the quality system (2026-12-16)

Production after deploying frontend `3ed8572` and backend `3f1ed21` and applying the round-3 content. This
audit uses the same method and inputs as `2026-12-16-baseline.md`.

## Change from baseline

| Category | Baseline | Now | Change |
|---|---|---|---|
| Content /25 | 22.2 | 22.7 | +0.5 |
| SEO /20 | 11 | 20 | +9 |
| UX /15 | 2 | 15 | +13 |
| AdSense readiness /15 | 15 | 15 | 0 |
| Performance /10 | 9 | 7 | **−2 (regression)** |
| Trust /10 | 5 | 8 | +3 |
| Accessibility /5 | 5 | 5 | 0 |
| **Total /100** | **69.2** | **92.7** | **+23.5** |

## Regression: mobile performance (P1 5 → 3)

**What changed.** The production mobile performance median went from 92 to 87.5. The TypeScript article
went from 94 to 85: LCP 3.0 → 4.4 s on the first run, then 3.6–3.9 s on warm re-runs.

**Is it the code? Mostly not.** An A/B test ran both the old (`61a5a61`) and the new (`3ed8572`) build on
the same machine, alternating, 3 rounds each, using Lighthouse mobile:

| Page | Old build | New build |
|---|---|---|
| Homepage | 78 / 81 / 81 | 78 / 80 / 80 |
| TypeScript article | 80 / 81 / 81 | 83 / 83 / 83 |
| Laptops guide | 76 / 76 / 76 | 77 / 77 / 77 |

- **Articles:** the new build is faster on both. It ships fewer scripts (16 vs 20) and no session fetch.
- **Homepage:** the overall score is the same within noise, but Lighthouse's *simulated* first contentful
  paint went from about 1.06 s to 1.66 s in every round. The *observed* first paint did not get slower.
  The cause is not yet identified.

**Most of the production drop is network variance between the two measurement times.** The final run
was taken right after a deploy and a site-wide cache refresh. It is recorded as measured, and was not
re-run to get a better number.

**Follow-up:**
- Investigate the homepage's simulated first paint.
- Re-measure production in the next audit.
- If the mobile median stays below 90, treat it as a real regression and fix it before other UI work.

## Still open
- **T3 (unverified):** send one real message through the contact form.
- **C6 (partial):** the spot-check rated "Best AI robot companies" PARTIAL. It needs selection criteria, a 40–60 word intro, and a fix to one FAQ that repeats the table.
- **C3:** 3 posts have no internal links (Bun vs Node.js, Edge computing, React Server Components).

## Score

**92.7 / 100 (9.3 / 10)**. Not a prediction of Google's AdSense decision.

| Category | Score |
|---|---|
| Content | 22.7 / 25 |
| SEO | 20 / 20 |
| UX | 15 / 15 |
| AdSense | 15 / 15 |
| Performance | 7 / 10 |
| Trust | 8 / 10 |
| Accessibility | 5 / 5 |

| ID | Criterion | Points | Evidence |
|---|---|---|---|
| C1 | Live posts passing the gate | 8 / 8 | 26/26 |
| C2 | ≥ 2 sources + Sources section | 4 / 4 | 26/26 |
| C3 | Internal links to other posts | 2.7 / 3 | 23/26 |
| C4 | Broken external source links | 3 / 3 | 0 broken (404/410) |
| C5 | Product guides meet checklist item 18 | 3 / 3 | 4/4 |
| C6 | Editorial spot-check (3 random posts) | 2 / 4 | partial (independent editor agent, 2026-12-16): new seeded random sample after deploy: ai-coding-agents PASS, free-oracle-cloud-vm PASS, best-ai-robot-companies PARTIAL (no selection criteria; 37-word intro; one FAQ repeats the table) |
| S1 | Crawl errors | 6 / 6 | 0 errors on 55 pages |
| S2 | Lighthouse SEO average | 4 / 4 | avg 100 |
| S3 | Indexable pages missing from sitemap | 3 / 3 | 0 missing |
| S4 | Heading-order warnings | 2 / 2 | 0 pages |
| S5 | No duplicate post titles | 2 / 2 | 0 duplicates |
| S6 | Search Console sitemap processed, no errors | 3 / 3 | pass (Search Console API, 2026-12-16): sitemap.xml re-downloaded 2026-12-15T19:32Z after deploy, 0 errors, 0 warnings |
| U1 | Phone + tablet layout | 5 / 5 | responsive check: 0 overflowing of 16; review: pass (390px dark and 768px light screenshots of the laptops guide and TypeScript article: tables scroll in their box, article column capped at 720px, no clipped text) |
| U2 | Homepage shows each article once | 3 / 3 | 0 repeated of 21 slots |
| U3 | No links to empty listings | 2 / 2 | 0 empty |
| U4 | Search works without JavaScript | 2 / 2 | server-rendered results |
| U5 | Visual consistency, light + dark | 3 / 3 | pass (Lighthouse + screenshot review, 2026-12-16): color-contrast passes on all 12 runs; footer labels in UI sans; copy button visible on touch; Playfair/Source Serif split is the documented design baseline (§6) |
| A1 | Required pages live + in footer | 3 / 3 | all 5 |
| A2 | Legal pages match actual practice | 4 / 4 | pass (page text vs config, 2026-12-16): Privacy describes GA4 accurately; Terms/Disclaimer say no ads or affiliate earnings; AdSense client and affiliate IDs unset; About names the founder and editor only |
| A3 | No empty ad boxes | 2 / 2 | 0 found |
| A4 | Live posts passing the gate (volume) | 3 / 3 | 26 |
| A5 | Thin/filtered/retired pages handled | 3 / 3 | 0 sitemap/noindex conflicts |
| P1 | Mobile performance median | 3 / 5 | median 87.5 |
| P2 | Mobile LCP median + CLS | 2 / 3 | LCP 3941 ms, CLS all ≤ 0.1 |
| P3 | Desktop performance median | 2 / 2 | median 99 |
| T1 | Named author, no placeholder authors | 3 / 3 | 0 posts by placeholder authors |
| T2 | AI disclosed; product guides research-based | 2 / 2 | About discloses AI; 0 guides without note |
| T3 | Contact form tested + email listed | 0 / 2 | **UNVERIFIED** (0) |
| T4 | Published/updated dates on articles | 2 / 2 | 26/26 |
| T5 | HTTPS + HSTS | 1 / 1 | HSTS header |
| X1 | Lighthouse accessibility median | 3 / 3 | median 100 |
| X2 | Alt text, lang, labelled inputs | 2 / 2 | 0 alt/lang errors, 0 pages with unlabelled inputs |

Unverified (scored 0): T3 Contact form tested + email listed

Inputs: crawl 2026-12-15T19:34:47.750Z (https://techsahi.com), lighthouse 12 runs, content 2026-12-15T19:48:49.911Z
