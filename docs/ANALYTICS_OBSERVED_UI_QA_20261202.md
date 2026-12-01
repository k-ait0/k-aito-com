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
