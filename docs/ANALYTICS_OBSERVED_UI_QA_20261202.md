# Observed research UI verification — 2026-12-02

Baseline source tested: `6673362e3329478ca21af606c67ec9555a09864a`. All seven added test entrypoints were loaded directly from that Git commit and run in a JavaScript isolate with their actual CommonJS dependencies. This is not Node.js or real browser acceptance. 180 assertions passed (19 + 28 + 31 + 32 + 37 + 19 + 24). Result and comparison fixture HTML regenerated exactly equal to repository bytes.

## Local QA commands

From this research branch, with Node 22 and Python 3.11+ / Playwright Chromium installed:

```bash
node --test scripts/test-analytics-observed-coverage-preflight.cjs scripts/test-analytics-domestic-index-candidate.cjs scripts/test-analytics-usd-return-candidate.cjs scripts/test-analytics-candidate-cpi-integration.cjs scripts/test-analytics-observed-draft.cjs scripts/test-analytics-rolling-display-fixture.cjs scripts/test-analytics-rolling-compare-display-fixture.cjs
node scripts/build-analytics-observed-readiness.cjs --check
python scripts/test-analytics-observed-ui-browser.py
```

The browser test serves exactly five named UI files on loopback, blocks all other requests, uses four viewport widths (320/375/390/1280), and records assertion counts, screenshots and page errors. It checks drafts, pension/event bounds, saving/removal, incompatible comparison plans, disabled analysis, reload clearing, candidate labels, fixture rendering and page overflow. Optional environment variable KAITO_CHROMIUM_EXECUTABLE can point to installed Chromium.

Node/file-level and actual Chromium run are **PENDING**. The current execution environment has Node 22.16.0 and Chromium but cannot resolve github.com; the connector can read text but not mount the exact current checkout. The pre-existing GitHub workflow policy remains unchanged; no automatic trigger or new workflow is added. Do not interpret this record as acceptance or authorize real market values. Existing production synthetic app remains unchanged.

After browser QA: fix only confirmed defects; separately require source admission and independent real-data calculations before enabling research UI, then explicit permission for public release. The synthetic fixture screens are not an integrated observed-data calculation path.

## Follow-up: actual Chromium in-memory draft interaction QA

Source revision: `65fe505dc23bd84d56eaa5a6294018646de8b22a`.

The two exact UTF-8 repository files were reconstructed in the local execution environment from connector-returned bytes and independently checked using Git blob SHA-1:

| Path | Bytes | Git blob SHA |
|---|---:|---|
| research/analytics/analytics-observed-draft.html | 12862 | 9ffeee12fbfe18f1177cb1269c338dd724d864c8 |
| research/analytics/analytics-observed-draft.js | 12434 | f28a57d59e744fb5420f90605c613536dfb62d4c |

Node 22.16.0 `node --check` on the exact draft JS passed.

Chromium 144.0.7559.96 actual loopback navigation was attempted for all four widths and blocked by administrator policy (ERR_BLOCKED_BY_ADMINISTRATOR); local file URL navigation was also blocked. No policy settings were modified. An independent, network-free in-memory DOM interaction harness used the exact HTML via set_content and evaluated the exact JS directly. This is a partial browser regression, not navigation/CSP/reload/storage acceptance.

| Viewport | Assertions | Page errors | External requests |
|---:|---:|---:|---:|
| 320 | 24/24 | 0 | 0 |
| 375 | 24/24 | 0 | 0 |
| 390 | 24/24 | 0 | 0 |
| 1280 | 24/24 | 0 | 0 |
| Total | 96/96 | 0 | 0 |

Covered: default draft, 12 asset rows, invalid weights and sub-basis-point input, pension/event add/remove and horizon limits, scenario persistence in memory and mismatch rejection, immutable saved drafts, page-level horizontal overflow before/after life rows, disabled analysis/comparison and no result on forced button enable. Screenshots were generated locally. No confirmed defects in this scope. Real HTTP/file navigation and CSP enforcement, browser reload/storage checks, readiness/result/comparison fixture navigation and full Node regression remain pending. No production or workflow changes; real data stays disconnected.

## Follow-up: three static research pages, exact-byte Chromium display QA

Source revision: `f8d26c9cd522ea65b2c9307c03f5b9f8233e7311`. Exact UTF-8 bytes reconstructed from connector text, verified before browser execution:

| HTML file (research/analytics/) | Bytes | Git blob SHA |
|---|---:|---|
| analytics-observed-readiness.html | 15496 | 8c3d01178b18e19c619ac7b093aaff029d1313a4 |
| analytics-observed-result-fixture.html | 6033 | eeb5c66d8646333179707c4f542f0be8d7422494 |
| analytics-observed-compare-fixture.html | 9905 | 9872d1d73831524b48922e57f10fbe64074be08e |

Actual Chromium 144.0.7559.96, Playwright set_content, requests blocked and logged, no HTTP/file navigation. Browser assertions:

| Page | 320px | 375px | 390px | 1280px | Total |
|---|---:|---:|---:|---:|---:|
| Readiness | 19/19 | 19/19 | 19/19 | 19/19 | 76/76 |
| Result fixture | 15/15 | 15/15 | 15/15 | 15/15 | 60/60 |
| Comparison fixture | 15/15 | 15/15 | 15/15 | 15/15 | 60/60 |
| Total | 49/49 | 49/49 | 49/49 | 49/49 | 196/196 |

All 12 page/viewport combinations: zero page errors, zero requests, no page-level horizontal overflow. Tables intentionally scroll within their regions. Readiness: 12 held assets, 4 single-series, 11 combinations and 8 auxiliary rows, expanded details, blocked analysis. Result: 6 metrics, 13 windows, 10 histogram bins accounting for all 13. Comparison: 3 summaries, 39 paired detail rows, 3 bars, synthetic labels. Screenshots taken for all 12; first-viewport contact sheet visually inspected at 375 and 1280 widths. No confirmed defect in tested scope.

The earlier 96 draft interaction checks plus these 196 display checks total 292/292 in-memory Chromium assertions across four screens. The 180 JS isolate regressions remain separate. Full local Node test execution and ordinary URL navigation (including relative script delivery, CSP, reload/storage and actual links) remain PENDING. No observed-source admission, public release, production change or workflow modification.
