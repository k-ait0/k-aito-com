# Analytics observed-data integration gate — 2026-12-01 JST

## Release baseline (separate from observed research)

Production synthetic RC1: main `249824565025f3d67e2b046d7e8905a3f10736d9`, PRs #79/#80/#81. Live run [46488061784](https://github.com/k-ait0/k-aito-com/actions/runs/46488061784): 86/86 file checks, 2,304 site browser assertions, Analytics 4/4 widths (320/375/390/1280), no failures. Public URL https://k-aito.com/lab/analytics/app/. No observed values included; real-device user acceptance is separate. Do not merge the historical development branch wholesale into main.

## Track separation

The data collection track supplies independently auditable source receipts, canonical returns and CPI. The integration track consumes them only after acceptance; no scraping, substitute series, or raw-file uploads in this branch. The legacy six-file Shiller handoff still lacks the pinned Shiller original, manifest and registry according to the v0.35 record. Do not change pins to make it pass. New series require their own explicit registry entry and independent review; the older one-asset v0.13 path is not a universal multi-asset intake.

Reported collection inventory (from parallel discussion, NOT independent source authentication): JP CPI headline 682 observations; ex-rent 963; Fed USDJPY 322 complete months; NOMURA-BPI 231; nine-country sovereign bond candidate 6,703 observations; US aggregate bond candidate 610 months, with earlier 198-month series also reported. Do not add alternative vintages, treat raw counts as common months, or infer source authorization. These figures are reconciliation targets only. No actual month list has been supplied to this branch.

## D01 — month inventory preflight

`lib/analytics/observed-coverage-preflight.cjs` accepts only the following shape; example dates are illustrative, not evidence:

```json
{
  "series": [
    {"asset_id":"US_EQUITY","months":["2000-01","2000-02"]},
    {"asset_id":"JP_BOND","months":["2000-01","2000-02"]}
  ],
  "cpi_months":["1999-12","2000-01","2000-02"],
  "horizons_months":[120,240,360]
}
```

Provide each selected asset's eligible, already normalized JPY monthly-return month list (not price observations or foreign-currency return rows) and headline CPI month list. No raw values or metadata assertions accepted. Dates must be unique and strictly increasing. The preflight calculates intersection, continuous rolling windows and CPI exclusions for both cashflow boundaries. MONTH_START uses previous observation month; MONTH_END uses same observation month. This is not a publication-vintage or as-of availability proof. Empty overlap or insufficient duration returns zero; missing months are never filled. Report contains no underlying market values and all approval flags remain false.

Run `node scripts/test-analytics-observed-coverage-preflight.cjs` locally. 19 assertions of the exact function and test body passed in a JavaScript execution environment at creation; Node file execution and CI not yet run. No automatic workflow was added.

## D02–D06 acceptance

| Gate | Required evidence | Status |
|---|---|---|
| D01 | Month-only coverage routine and fixtures; actual inventory separately | Code/fixture pass; actual inventory pending |
| D02 | Per-series source registry, publisher, original SHA, acquisition date, independent original-vs-canonical checks and rights for private research | Pending |
| D03 | Total-return semantics incl. dividends/coupons; explicit FX transformation and month-end policy; headline CPI mapping and vintage; missing/provisional exclusion | Pending |
| D04 | Run existing private adapter and historical rolling Core with locally retained accepted bytes; independent ledger reconciliation; report complete 10/20/30-year windows, timing and source labels | Blocked by D02/D03 |
| D05 | Separate research UI with observed vs synthetic labels, no implicit fallback, no future probability claim, no raw series distribution | Pending |
| D06 | Explicit permission for public display/redistribution (distinct from private research), separate minimal site PR and owner release approval | Not approved |

Keep raw data/keys outside repository and server; a GitHub development branch is not a private data vault. Preserve current synthetic public release. Public site and main remain unchanged by this branch.
