#!/usr/bin/env node
/**
 * TechSahi quality score: the rubric in TECHSAHI_QUALITY_STANDARDS.md §4, computed the
 * same way every time from measured inputs.
 *
 *   node scripts/quality-score.mjs --crawl=crawl.json --lighthouse=lh.json \
 *     --content=content.json --responsive=responsive.json [--manual=quality/manual-checks.json] [--label="…"]
 *
 *   crawl.json       node scripts/quality-check.mjs https://techsahi.com --external --json=crawl.json
 *   lh.json          the summary.json printed by node scripts/lighthouse.mjs
 *   content.json     backend: npm run quality:content -- --json=content.json
 *   manual-checks    { "C6": { "result": "pass|partial|fail", "date", "by", "evidence" }, … }
 *
 * A criterion with no data scores 0 and is reported as UNVERIFIED. Prints a Markdown
 * table (paste into quality/audits/<date>.md) and the total.
 */
import { existsSync, readFileSync } from "node:fs";

const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const load = (path) => (path && existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : null);
const crawl = load(arg("crawl"));
const lh = load(arg("lighthouse"));
const content = load(arg("content"));
const responsive = load(arg("responsive"));
const manual =
  load(arg("manual") ?? new URL("../quality/manual-checks.json", import.meta.url).pathname) ?? {};

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length
    ? s.length % 2
      ? s[(s.length - 1) / 2]
      : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
    : NaN;
};
const lhRuns = (preset) =>
  Object.entries(lh ?? {})
    .filter(([k]) => k.startsWith(preset))
    .map(([, v]) => v);
const lhMedian = (preset, key) => median(lhRuns(preset).map((r) => r[key]));
const lhAll = (key) => Object.values(lh ?? {}).map((r) => r[key]);
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const steps = (value, table) => {
  for (const [min, pts] of table) if (value >= min) return pts;
  return 0;
};
const round1 = (x) => Math.round(x * 10) / 10;
const posts = content?.posts ?? [];
const rate = (n) => (content?.published ? n / content.published : 0);

/** [id, category, max, label, () => [points, evidence] | null (= unverified)] */
const manualItem = (id, max, partial) => () => {
  const m = manual[id];
  if (!m) return null;
  const pts = m.result === "pass" ? max : m.result === "partial" ? partial : 0;
  return [pts, `${m.result} (${m.by}, ${m.date}): ${m.evidence}`];
};
const needs = (input, fn) => () => (input ? fn() : null);

const CRITERIA = [
  // Content quality and originality — 25
  [
    "C1",
    "Content",
    8,
    "Live posts passing the gate",
    needs(content, () => [
      8 * rate(content.passingGate),
      `${content.passingGate}/${content.published}`,
    ]),
  ],
  [
    "C2",
    "Content",
    4,
    "≥ 2 sources + Sources section",
    needs(content, () => {
      const ok = posts.filter(
        (p) => p.externalSources >= 2 && !p.problems.includes("no Sources section"),
      ).length;
      return [4 * rate(ok), `${ok}/${content.published}`];
    }),
  ],
  [
    "C3",
    "Content",
    3,
    "Internal links to other posts",
    needs(content, () => [
      3 * rate(content.withInternalLinks),
      `${content.withInternalLinks}/${content.published}`,
    ]),
  ],
  [
    "C4",
    "Content",
    3,
    "Broken external source links",
    needs(crawl, () => [
      steps(-crawl.brokenExternal, [
        [0, 3],
        [-2, 2],
        [-5, 1],
      ]),
      `${crawl.brokenExternal} broken (404/410)`,
    ]),
  ],
  [
    "C5",
    "Content",
    3,
    "Product guides meet checklist item 18",
    needs(content, () =>
      content.productGuides
        ? [
            3 * (content.productGuidesOk / content.productGuides),
            `${content.productGuidesOk}/${content.productGuides}`,
          ]
        : [3, "no product guides"],
    ),
  ],
  ["C6", "Content", 4, "Editorial spot-check (3 random posts)", manualItem("C6", 4, 2)],
  // SEO — 20
  [
    "S1",
    "SEO",
    6,
    "Crawl errors",
    needs(crawl, () => [
      steps(-crawl.errors.length, [
        [0, 6],
        [-3, 3],
      ]),
      `${crawl.errors.length} errors on ${crawl.pages} pages`,
    ]),
  ],
  [
    "S2",
    "SEO",
    4,
    "Lighthouse SEO average",
    needs(lh, () => {
      const a = avg(lhAll("seo"));
      return [
        steps(a, [
          [98, 4],
          [95, 3],
          [90, 2],
        ]),
        `avg ${round1(a)}`,
      ];
    }),
  ],
  [
    "S3",
    "SEO",
    3,
    "Indexable pages missing from sitemap",
    needs(crawl, () => [
      steps(-crawl.missingFromSitemap, [
        [0, 3],
        [-3, 1],
      ]),
      `${crawl.missingFromSitemap} missing`,
    ]),
  ],
  [
    "S4",
    "SEO",
    2,
    "Heading-order warnings",
    needs(crawl, () => [
      steps(-crawl.headingWarnings, [
        [0, 2],
        [-5, 1],
      ]),
      `${crawl.headingWarnings} pages`,
    ]),
  ],
  [
    "S5",
    "SEO",
    2,
    "No duplicate post titles",
    needs(content, () => [
      content.duplicateTitles.length ? 0 : 2,
      `${content.duplicateTitles.length} duplicates`,
    ]),
  ],
  ["S6", "SEO", 3, "Search Console sitemap processed, no errors", manualItem("S6", 3, 1)],
  // UX — 15
  [
    "U1",
    "UX",
    5,
    "Phone + tablet layout",
    () => {
      if (!responsive && !manual.U1) return null;
      const auto = responsive ? (responsive.failures ? 0 : 3) : 0;
      const review = manual.U1
        ? manual.U1.result === "pass"
          ? 2
          : manual.U1.result === "partial"
            ? 1
            : 0
        : 0;
      return [
        auto + review,
        `responsive check: ${responsive ? `${responsive.failures} overflowing of ${responsive.results.length}` : "not run"}; review: ${manual.U1 ? `${manual.U1.result} (${manual.U1.evidence})` : "not done"}`,
      ];
    },
  ],
  [
    "U2",
    "UX",
    3,
    "Homepage shows each article once",
    () => {
      const d = crawl?.signals?.homepageDuplicates;
      if (d === null || d === undefined) return manual.U2 ? manualItem("U2", 3, 1)() : null;
      return [d === 0 ? 3 : 0, `${d} repeated of ${crawl.signals.homepageCards} slots`];
    },
  ],
  [
    "U3",
    "UX",
    2,
    "No links to empty listings",
    needs(crawl?.signals, () => [
      crawl.signals.emptyListings ? 0 : 2,
      `${crawl.signals.emptyListings} empty`,
    ]),
  ],
  [
    "U4",
    "UX",
    2,
    "Search works without JavaScript",
    needs(crawl?.signals, () => [
      crawl.signals.searchWithoutJs ? 2 : 0,
      crawl.signals.searchWithoutJs ? "server-rendered results" : "no results in HTML",
    ]),
  ],
  ["U5", "UX", 3, "Visual consistency, light + dark", manualItem("U5", 3, 1)],
  // AdSense readiness — 15
  [
    "A1",
    "AdSense",
    3,
    "Required pages live + in footer",
    needs(crawl?.signals, () => [
      crawl.signals.legalPagesOk ? 3 : 0,
      crawl.signals.legalPagesOk ? "all 5" : "missing",
    ]),
  ],
  ["A2", "AdSense", 4, "Legal pages match actual practice", manualItem("A2", 4, 2)],
  [
    "A3",
    "AdSense",
    2,
    "No empty ad boxes",
    needs(crawl?.signals, () => [
      crawl.signals.adPlaceholders ? 0 : 2,
      `${crawl.signals.adPlaceholders} found`,
    ]),
  ],
  [
    "A4",
    "AdSense",
    3,
    "Live posts passing the gate (volume)",
    needs(content, () => [
      steps(content.passingGate, [
        [20, 3],
        [15, 2],
        [10, 1],
      ]),
      `${content.passingGate}`,
    ]),
  ],
  [
    "A5",
    "AdSense",
    3,
    "Thin/filtered/retired pages handled",
    needs(crawl, () => {
      const bad = crawl.errors.filter((e) => /in sitemap but|noindex/.test(e)).length;
      return [bad ? 0 : 3, `${bad} sitemap/noindex conflicts`];
    }),
  ],
  // Performance — 10
  [
    "P1",
    "Performance",
    5,
    "Mobile performance median",
    needs(lh, () => {
      const m = lhMedian("mobile", "performance");
      return [
        steps(m, [
          [90, 5],
          [80, 3],
          [70, 1],
        ]),
        `median ${m}`,
      ];
    }),
  ],
  [
    "P2",
    "Performance",
    3,
    "Mobile LCP median + CLS",
    needs(lh, () => {
      const lcp = lhMedian("mobile", "lcpMs");
      const clsOk = lhAll("cls").every((c) => c <= 0.1);
      return [
        steps(-lcp, [
          [-2500, 2],
          [-4000, 1],
        ]) + (clsOk ? 1 : 0),
        `LCP ${lcp} ms, CLS ${clsOk ? "all ≤ 0.1" : "over 0.1"}`,
      ];
    }),
  ],
  [
    "P3",
    "Performance",
    2,
    "Desktop performance median",
    needs(lh, () => {
      const m = lhMedian("desktop", "performance");
      return [
        steps(m, [
          [95, 2],
          [85, 1],
        ]),
        `median ${m}`,
      ];
    }),
  ],
  // Trust — 10
  [
    "T1",
    "Trust",
    3,
    "Named author, no placeholder authors",
    needs(content, () => [
      content.placeholderAuthors ? 0 : 3,
      `${content.placeholderAuthors} posts by placeholder authors`,
    ]),
  ],
  [
    "T2",
    "Trust",
    2,
    "AI disclosed; product guides research-based",
    needs(crawl?.signals && content, () => {
      const guides = posts.filter(
        (p) => p.productGuide && p.problems.includes("product guide lacks a research-based note"),
      ).length;
      return [
        (crawl.signals.aiDisclosed ? 1 : 0) + (guides ? 0 : 1),
        `About ${crawl.signals.aiDisclosed ? "discloses AI" : "no AI note"}; ${guides} guides without note`,
      ];
    }),
  ],
  ["T3", "Trust", 2, "Contact form tested + email listed", manualItem("T3", 2, 1)],
  [
    "T4",
    "Trust",
    2,
    "Published/updated dates on articles",
    needs(crawl?.signals, () => {
      const s = crawl.signals;
      return [
        s.articles && s.articlesWithDates === s.articles ? 2 : 0,
        `${s.articlesWithDates}/${s.articles}`,
      ];
    }),
  ],
  [
    "T5",
    "Trust",
    1,
    "HTTPS + HSTS",
    needs(crawl?.signals, () => [
      crawl.signals.hsts && crawl.base.startsWith("https") ? 1 : 0,
      crawl.signals.hsts ? "HSTS header" : "no HSTS",
    ]),
  ],
  // Accessibility — 5
  [
    "X1",
    "Accessibility",
    3,
    "Lighthouse accessibility median",
    needs(lh, () => {
      const m = median(lhAll("accessibility"));
      return [
        steps(m, [
          [98, 3],
          [95, 2],
          [90, 1],
        ]),
        `median ${m}`,
      ];
    }),
  ],
  [
    "X2",
    "Accessibility",
    2,
    "Alt text, lang, labelled inputs",
    needs(crawl && lh, () => {
      const altOrLang = crawl.errors.filter((e) => /without alt|lang/.test(e)).length;
      const labels = Object.values(lh).filter((r) => r.failedAudits.includes("label")).length;
      return [
        altOrLang || labels ? 0 : 2,
        `${altOrLang} alt/lang errors, ${labels} pages with unlabelled inputs`,
      ];
    }),
  ],
];

const byCategory = new Map();
const rows = [];
const unverified = [];
for (const [id, cat, max, label, fn] of CRITERIA) {
  const r = fn();
  const pts = r ? Math.min(max, round1(r[0])) : 0;
  if (!r) unverified.push(`${id} ${label}`);
  rows.push(`| ${id} | ${label} | ${pts} / ${max} | ${r ? r[1] : "**UNVERIFIED** (0)"} |`);
  const c = byCategory.get(cat) ?? { pts: 0, max: 0 };
  byCategory.set(cat, { pts: round1(c.pts + pts), max: c.max + max });
}
const total = round1([...byCategory.values()].reduce((a, c) => a + c.pts, 0));

console.log(`## Quality score${arg("label") ? `: ${arg("label")}` : ""}\n`);
console.log(
  `**${total} / 100 (${round1(total / 10)} / 10)**. Not a prediction of Google's AdSense decision.\n`,
);
console.log("| Category | Score |\n|---|---|");
for (const [cat, c] of byCategory) console.log(`| ${cat} | ${c.pts} / ${c.max} |`);
console.log("\n| ID | Criterion | Points | Evidence |\n|---|---|---|---|");
console.log(rows.join("\n"));
if (unverified.length) console.log(`\nUnverified (scored 0): ${unverified.join("; ")}`);
console.log(
  `\nInputs: crawl ${crawl?.date ?? "none"} (${crawl?.base ?? "-"}), lighthouse ${lh ? Object.keys(lh).length + " runs" : "none"}, content ${content?.date ?? "none"}`,
);
console.log(
  `SUMMARY ${JSON.stringify({ total, categories: Object.fromEntries([...byCategory].map(([k, v]) => [k, v.pts])) })}`,
);
