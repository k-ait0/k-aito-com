# Pinned regression package handoff — 2026-12-02 JST

## Source snapshot and execution

- Source commit: `1a6545948d567ca700c77d289f8d4080db72b130`.
- Manifest: `docs/ANALYTICS_REGRESSION_MANIFEST_20261202.json`, blob `389a5879c9042a6be06f4892adfa462883c584ae`, 247 files / 1,699,055 bytes. Each regular tracked file's path, Git blob SHA-1 and exact size are pinned. Includes 56 Node test entrypoints (45 legacy + 11 added), 3 standalone Python tests, 8 optional browser tests, readiness deterministic-build check, and prerequisite MVP build for browser tests. The two staging entry HTML pages were added to the initial 245-file selection.
- Runner: `scripts/run-analytics-pinned-regression.py`, blob `b8c3a7cc610300fbae2a9c2ca6f8b404d006ac8e`. Uses only already-local Git objects; never fetches, switches, pushes or dispatches workflows. Creates a verified source ZIP, an extracted source tree, per-stage logs and result.json in a **new directory outside the repository**. Old workflow definitions are copied as inert fixture bytes for legacy tests; do not push or merge this snapshot as a deployment.
- Scope is the listed research subset, not full repository or production acceptance. Browser stage exit 0 is not sufficient for acceptance; inspect individual logs and screenshots. Current branch's native all-tests execution remains PENDING because the full pinned Git objects are not available in the current runtime. The source ZIP for the actual 247-file manifest has NOT been produced here.
- Compare legacy source commit d7953f880ce163fc0ea1ad021b362bd3198ce609 with pinned source: 41 new files and no modifications/deletions in checked analytics lib/research/scripts/examples scope. Existing archive regression (917 pass, 3 skip), isolated new assertions, and actual Chromium in-memory checks remain separate historical results, not a latest-branch full pass.

## Actual runner test

Python 3.13.5, Node 22.16.0, Git 2.47.3. The reconstructed runner's exact Git blob matched the committed blob above; py_compile passed. Local synthetic four-file Git fixture: 8 positive assertions and 9 negative assertions passed. Verified source-only packaging, SHA/size, preserved pinned commit despite a dirty working tree, real Node test runner/Python/build stage invocation and logs, refusal of wrong blob, wrong size, unsafe path, duplicate entry, undeclared test, altered build command, wrong archive inventory, existing output folder and in-repo output folder. Initial 10-second outer command timed out during package verification; rerun with sufficient outer timeout succeeded. These 17 assertions are runner QA only, not 247-file acceptance. Synthetic fixture has no real market data.

## Local command (research checkout only)

With the pinned commit available in local Git and the manifest/runner from this handoff branch, use a fresh outside-repo output directory. PowerShell example:
```powershell
python scripts/run-analytics-pinned-regression.py --out-dir C:\AnalyticsPrivate\Regression_20261202
```
For package verification without executing tests, add `--verify-only`. For additional browser tests, use `--browser` with an independently prepared Playwright/Chromium environment. Linux/WSL is recommended for POSIX permissions and symlink tests; do not suppress failures or skipped tests to obtain a green result. Each mode requires a new output directory. Do not copy any owner originals, keys, encrypted bundles or source credentials into this test package. Runner does not install dependencies or modify browser policies.

## Remaining actual data gate (separate from regression)

| Series | Existing evidence | Missing before observed execution |
|---|---|---|
| JP_EQUITY | 238-level reference CSV, receipt match | Provider raw original(s), independently reconciled canonical input, source/rights decision |
| JP_BONDS | 231-level reference receipt match; 310-level later candidate | Authoritative latest receipt; provider missing-month backfill, independent original parity, rights |
| REIT | 211-level reference receipt match | Provider originals, date/series reconciliation, rights |
| US_EQUITY | 466-level multisource reference receipt match | Provider month-end TR original, exact provenance and rights, independent USD return parity |
| US_BONDS | 198-return receipt match; 339/610 later candidates | Authoritative receipts, resolve 1996-10 and annual 2015 discrepancy, original parity, rights |
| FX | Owner-reported restored active evidence, long channel prior QA, encrypted archive check | Actual owner-local exact active/long bytes and independent overlap, resolve prior HTML SHA discrepancy, long channel decision |
| CPI_JP | Owner-reported restored 3 frozen CPI inputs, encrypted archive check, standalone parity module | Actual frozen original-to-canonical execution, 2026-10 official updated originals and revision review, rights |

An independently controlled manifest must identify the original(s), canonical bytes, independent QA and private-rights-review artifact per selected series; manifest pin must come from separate trusted review. Existing byte/preflight gates always HOLD; actual eligible windows remain null. No observed execution adapter is authorized. Source locks unchanged, no publication or production change. Remaining seven assets require their own source/model decisions. No additional request for the owner private key.
