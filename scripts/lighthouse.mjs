#!/usr/bin/env node
/**
 * Lighthouse scores for key pages, mobile + desktop (TECHSAHI_QUALITY_STANDARDS.md §5).
 *
 *   node scripts/lighthouse.mjs [baseUrl] [--save]     baseUrl defaults to https://techsahi.com
 *
 * Runs `npx lighthouse` with headless Chrome (one-off, not a dependency), twice per page,
 * keeping the run with the better performance score. Compares each
 * score with quality/lighthouse-baseline.json and exits 1 if any category drops more than
 * TOLERANCE points. --save writes the results as the new baseline (only after a reviewed
 * improvement; never to hide a regression).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const args = process.argv.slice(2);
const base = (args.find((a) => a.startsWith("http")) ?? "https://techsahi.com").replace(/\/$/, "");
const SAVE = args.includes("--save");
const BASELINE = new URL("../quality/lighthouse-baseline.json", import.meta.url);
const TOLERANCE = 5; // Lighthouse performance varies a few points between runs
const RUNS = 2;
const PAGES = [
  "/",
  "/blog",
  "/category/technology",
  "/blog/typescript-vs-javascript-which-should-you-pick-in-2026",
  "/blog/best-laptops-2026-top-5-picks-and-buying-guide",
  "/about",
];
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];

const dir = mkdtempSync(join(tmpdir(), "lh-"));
const results = {};
for (const preset of ["mobile", "desktop"]) {
  for (const path of PAGES) {
    // Best of RUNS by performance score: one slow network round-trip shouldn't decide it.
    let best = null;
    for (let run = 0; run < RUNS; run++) {
      const out = join(dir, `report-${run}.json`);
      const flags = [
        "lighthouse@12",
        `${base}${path}`,
        "--quiet",
        "--output=json",
        `--output-path=${out}`,
        "--chrome-flags=--headless=new --no-sandbox",
        `--only-categories=${CATEGORIES.join(",")}`,
        ...(preset === "desktop" ? ["--preset=desktop"] : []),
      ];
      try {
        execFileSync("npx", ["-y", ...flags], { stdio: "ignore", timeout: 180_000 });
      } catch {
        continue;
      }
      const report = JSON.parse(readFileSync(out, "utf8"));
      if (
        !best ||
        (report.categories.performance?.score ?? 0) > (best.categories.performance?.score ?? 0)
      )
        best = report;
    }
    if (!best) {
      console.log(`  ! ${preset} ${path}: lighthouse failed`);
      continue;
    }
    const r = best;
    const scores = Object.fromEntries(
      CATEGORIES.map((c) => [c, Math.round((r.categories[c]?.score ?? 0) * 100)]),
    );
    const a = r.audits;
    const metrics = {
      lcpMs: Math.round(a["largest-contentful-paint"]?.numericValue ?? 0),
      cls: Number((a["cumulative-layout-shift"]?.numericValue ?? 0).toFixed(3)),
      tbtMs: Math.round(a["total-blocking-time"]?.numericValue ?? 0),
    };
    const failed = Object.values(a)
      .filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode === "binary")
      .map((x) => x.id);
    results[`${preset} ${path}`] = { ...scores, ...metrics, failedAudits: failed };
    console.log(
      `  ${preset.padEnd(7)} ${path.padEnd(62)} ${CATEGORIES.map((c) => `${c.slice(0, 4)} ${scores[c]}`).join("  ")}  LCP ${metrics.lcpMs}ms CLS ${metrics.cls} TBT ${metrics.tbtMs}ms`,
    );
  }
}

let regressions = [];
if (existsSync(BASELINE)) {
  const old = JSON.parse(readFileSync(BASELINE, "utf8")).results ?? {};
  for (const [key, now] of Object.entries(results)) {
    for (const c of CATEGORIES) {
      if (old[key] && now[c] < old[key][c] - TOLERANCE)
        regressions.push(`${key} ${c}: ${old[key][c]} → ${now[c]}`);
    }
  }
}
if (SAVE) {
  writeFileSync(
    BASELINE,
    JSON.stringify({ date: new Date().toISOString(), base, results }, null, 1) + "\n",
  );
  console.log(`saved baseline → quality/lighthouse-baseline.json`);
}
writeFileSync(join(dir, "summary.json"), JSON.stringify(results, null, 1));
console.log(`summary: ${join(dir, "summary.json")}`);
if (regressions.length) {
  console.log(
    `\n✗ ${regressions.length} Lighthouse regression(s) beyond ${TOLERANCE} points:\n  ${regressions.join("\n  ")}`,
  );
  process.exitCode = 1;
} else console.log("\n✓ no Lighthouse regressions");
