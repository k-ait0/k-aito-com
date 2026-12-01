# FX channel review — 2026-12-02 JST

Status: HOLD, source change not approved, no actual FX or CPI values recovered here. Acquisition branch 363a0da04692131db79ad2cf0dc5efccff97881a; pinned registry 4868c921233540396d3e21fd77fa1edd70a10926; original ADR blob 6ea7e5568054e07d011f2d53522970250ed70b6c. Prior private DDP QA JSON located in Library (Kaito_Analytics_Fed_DDP_1971_Research_QA_PRIVATE.json). The exact long-series CSV and original ZIP were not found by filename search; historical Actions run artifact listings for 42952254081, 42954169753, 42954684913 returned empty arrays. This does not prove deletion from other storage. No private key requested or transmitted.

## Provenance discrepancy (new blocker)

- Both ADR and recovered QA record the DDP original ZIP SHA256 1f9fd18709b09d082b29d01621f52672426eca108a4f74224fa8f190a5f801b2, series H10/H10/RXI_N.B.JA, 14,570 daily records, 7,005 compared days / 0 mismatches, 670 complete monthly levels 1971-01..2026-10, candidate CSV SHA256 4aeae87dd69b33936b5afc17a02ed85eea579fefca278b10dae4544c4a8ae6cf.
- The recovered DDP QA's previous_pinned_raw_sha256 is 711f3fad62d324d2236a80821f512cf18f1b7b90efd2d170dae1a762ca3d334a, whereas the ADR, registry and prior pinned H10 QA specify a21e31f9d9c9e71f28a396a9a9d447b92347653e7e22446566ecaae05391f257.
- This is a provenance mismatch, not proof of different exchange rates. Distinct HTML snapshots may normalize to identical rows. Recover both bytes or explicitly explain their separate acquisition receipts; independently parse exact original pinned HTML and long DDP ZIP, compare the 7,005 calendar rows and ND statuses, reproduce candidate CSV SHA, record discrepancy resolution. Never replace a hash to force acceptance.

## Official continuity check

The Board's updated DDP notice says custom package creation was retired November 12, 2026; preformatted packages are planned to end March 31, 2027; DDP page retirement planned July 1, 2027. Board statistical release pages retain XML downloads. Official notice: https://www.federalreserve.gov/data/data-download-fred-information.htm ; H10 catalog https://www.federalreserve.gov/datadownload/Choose.aspx?rel=h10 ; H10 release https://www.federalreserve.gov/releases/h10/ . The release's XML link resolves to https://www.federalreserve.gov/releases/h10/data/FRB_h10_xml.zip (binary fetch not supported by the research browser; link verified, bytes not acquired or validated). Use this same-publisher route as a proposed operational successor only after separate snapshot retrieval and parity checks; no automatic FRED substitution. Review Board disclaimer https://www.federalreserve.gov/disclaimer.htm (general public domain unless otherwise specified; exceptions and project distribution gates still require review).

## Impact

See ANALYTICS_FX_CHANNEL_SENSITIVITY_20261202.json: 31 combinations x three distinct US bond variants, 93 cases, each compared for two FX calendars and 10/20/30-year fixed/CPI start/end. Actual eligible counts remain null. Long FX would restore SP500 346/226/106 and combined610 US Agg 491/371/251 calendar windows (fixed or CPI start); common five-asset candidate 83/0/0 even with long FX, limited by domestic calendar. Month-end CPI reduces October-ending windows by one. The long USD bond reference itself is unapproved and contains a previously identified source conflict, not an admitted benchmark.

## Acceptance sequence

1. Reuse owner-held original evidence/backups if available, with exact hashes, without moving keys or raw data to GitHub.
2. Retrieve same-publisher release XML snapshot as a separately pinned candidate, with exact date/series/metadata and source-to-canonical independent parity. Preserve old lock and variants.
3. Resolve prior HTML hash discrepancy; independently compare overlap and complete monthly levels; exclude provisional month by explicit as-of rule.
4. Document separate source-channel and private use rights decisions. Any approval must be explicit; no public redistribution approval inferred.
5. Only after original/QA/rights admission, consider extending the USD converter; current implementation intentionally restricts FX to the active H10 series. No engine/UI/production/workflow/source-lock change.
