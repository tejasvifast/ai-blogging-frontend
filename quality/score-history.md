# Quality score history

The method is in `TECHSAHI_QUALITY_STANDARDS.md` §4. This file is append-only: never edit past rows.
A lower score is recorded as it is, with its cause and fix.

| Date | Commit (frontend / backend) | Content /25 | SEO /20 | UX /15 | AdSense /15 | Perf /10 | Trust /10 | A11y /5 | Total /100 | Change | Notes |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 2026-12-16 | 61a5a61 / a7410cb | 22.2 | 11 | 2 | 15 | 9 | 5 | 5 | **69.2** | baseline | Production before the quality system. T3 (contact test) unverified. Details: `audits/2026-12-16-baseline.md` |
| 2026-12-16 | 3ed8572 / 3f1ed21 | 22.7 | 20 | 15 | 15 | 7 | 8 | 5 | **92.7** | +23.5 | **Regression: Performance 9 → 7** (mobile median 92 → 87.5; A/B shows no code-caused drop on articles; homepage simulated FCP +0.6 s under investigation). T3 unverified. Details: `audits/2026-12-16-after-quality-system.md` |
