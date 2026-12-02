# Japanese CPI standalone parity — 2026-12-02 JST

## Purpose

Separate CPI source QA from the legacy six-file Shiller/Fed/CPI handoff. Shiller and FX bytes are no longer prerequisites to check the three frozen CPI files. This is a read-only candidate inspection, not admission.

Source registry blob 4868c921233540396d3e21fd77fa1edd70a10926. The three SHA-256 pins are taken from that registry:
- National headline source, 1970-01..2026-09 (681 values): 29b63b7aa5cba598b6ab9d7fff839094a5068004bcd571afd20344e14e847c41
- Ex-imputed-rent source, 1946-08..2026-09 (962 values): 42b396d0e71fa2105de064de167bd09f3a878bda542648cca816f03402a1e57f
- Combined canonical CSV (1643 rows): 18da76e236057e1f59b2e7b224bfb7b0f2186d5586139d14b26c701ba74c36cc

Reuses existing independent CP932 e-Stat source parser and canonical parser; verifies source label/code (0001 / 0163), cross-check label, whole calendar, exact decimal values (not floating-point tolerance), canonical metadata and both raw source hashes, and 681 overlapping ex-rent observations. The strict coverage/overlap assumptions must be confirmed on actual pinned originals; fail closed on schema drift rather than alter pins.

## October candidate

Source: 2026-11-20_jp_cpi_october_published_receipt.json, blob f482e1d741910eb321a2fcbad04fa3e3d3c6cdb1. The published display excerpt is not the actual original CSV. The October candidate requires separately captured and pinned full headline/ex-rent CSVs of the same recognized format, through 2026-10 (682/963 observations). It compares every prior value, checks September/October one-decimal display anchors and cross-checks ex-rent originals. Historical changes trigger HOLD_REVISION_OR_DISPLAY_MISMATCH; the code does not append any values. A legitimate revision requires a separately reviewed vintage, not silent replacement.

The 3-decimal reference snapshot (SHA c5893ac45a0f124277d92c2ec286451be15ce0b7d5bbc84152e4f4226cedbce2, 167310 bytes) is a separate data product; actual column mapping remains unverified. Do not use it to assert historical publication-time availability or override the one-decimal linked series.

## Implementation and local QA

- lib/analytics/private-jp-cpi-parity.cjs blob 3c726dd9a3e6a29361be7eab916f03e140b72b04
- scripts/test-analytics-private-jp-cpi-parity.cjs blob 39036c5f12f865aa6bd2b32f0f322ad5c8bfe08a
- Both exact tested local blobs match GitHub readback. Node 22.16.0, archived GG review source dependencies. Reused parser blobs independently checked equal to current branch: ed4b54db9e63b44b1b73bb2b259f74d333b1f4e8 and 32a01d7f479f473ee6015d0a3a0d3f58f50c4cb9.
- Actual Node test command: node --test scripts/test-analytics-private-jp-cpi-parity.cjs scripts/test-analytics-private-normalization.cjs
- 26 tests, 26 pass, 0 fail, 0 skip (10 new + 16 existing). All market values in tests are synthetic except published display anchors used as test constants. No actual CPI originals were processed here.

## Owner-local invocation (no need to decrypt the same files again)

From the research checkout, with already restored files kept outside the repository, use Node with the three absolute input paths as arguments; replace HEADLINE_PATH, EX_RENT_PATH, CANONICAL_PATH with the existing owner-local files:

```powershell
node -e "const fs=require('node:fs'); const {inspectPinnedCpi}=require('./lib/analytics/private-jp-cpi-parity.cjs'); const [h,e,c]=process.argv.slice(1); console.log(JSON.stringify(inspectPinnedCpi({headline:fs.readFileSync(h),ex_rent:fs.readFileSync(e),canonical:fs.readFileSync(c)}),null,2))" "HEADLINE_PATH" "EX_RENT_PATH" "CANONICAL_PATH"
```

This emits aggregate counts and hold flags only. Existing owner-reported restoration is recorded in ANALYTICS_V035_GATES.json; plaintext is not present in the current environment. No private key requested, transmitted or used. No authorization inferred. Actual frozen CPI parity and October capture/verification pending; historical publication vintages, independent source identity, private rights and public rights remain separate. No source-lock, engine, UI, workflow or main/production change.
