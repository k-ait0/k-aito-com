# Domestic candidate numerical parity and timing-caveat sensitivity — 2026-12-03 JST

## Native tests actually executed

Node.js 22.16.0, reconstructed exact files from pinned research revision 1a6545948d567ca700c77d289f8d4080db72b130. Git blob SHA verified locally before running both native test entrypoints.

| File | Git blob SHA |
|---|---|
| lib/analytics/domestic-index-candidate.cjs | aedfa6897e797a763d478e1f623c81d28923e750 |
| scripts/test-analytics-domestic-index-candidate.cjs | 533417a40c2672348b1e970e5de7089f518dc8ae |
| lib/analytics/usd-return-candidate.cjs | 996c5c1c0aaeb96aece123ec14e311de1bb55266 |
| scripts/test-analytics-usd-return-candidate.cjs | 46a08aa50e94def949adc92019bc40be6da35047 |

Command: node --test scripts/test-analytics-domestic-index-candidate.cjs scripts/test-analytics-usd-return-candidate.cjs. 2/2 test files passed, 59/59 internal synthetic assertions (28 domestic + 31 USD), no failures/skips. This is a targeted native rerun, not an additional distinct set of 59 tests or the full 56-file current regression.

## Actual candidate CSV -> existing domestic normalizer -> independent Decimal parity

Read local private reference CSVs, verified receipt SHA-256 again, checked series/currency, positive levels and unique month keys. Ran the exact native domestic candidate module on calendar-level inputs and independently derived adjacent-month returns using Python Decimal. Every returned month and value agreed within absolute decimal-return tolerance 1e-12. No gap filling or simulation. For this sensitivity only, reported candidate calendar levels are passed using COMPLETE_REPORTED and the required candidate month-end convention; this is not authentication of trading dates or acceptance of the asserted observation convention. TOPIX/REIT reference CSVs do not contain explicit per-row trading-date evidence. BPI includes a specifically flagged timing caveat. No raw values or normalized output copied into GitHub.

| Asset / scenario | Input levels | Adjacent returns matched | Contiguous return block sizes | 10/20/30-year candidate windows |
|---|---:|---:|---|---|
| TOPIX, inclusive | 238 | 235 | 235 | 116/0/0 |
| BPI, inclusive | 231 | 221 | 221 | 102/0/0 |
| REIT, inclusive | 211 | 202 | 202 | 83/0/0 |
| BPI, timing caveat excluded | 205 | 194 | 43,151 | 32/0/0 |
| Three domestic, inclusive | — | 202 common | 202 | 83/0/0 |
| Three domestic, timing caveat excluded | — | 175 common | 24,151 | 32/0/0 |

Inclusive total 658/658 derived monthly values; strict BPI repeat 194/194 (overlapping observations, not an additive unique count). Reference file hashes unchanged: TOPIX bec1ac7bba37caf2a4d1070da07f3e83cd03451ad0ef5bcebc41eef460f11b14, BPI e3a4a1d9ea34601465936c11951c39780bd5baf603989ee5c6620ac8213c9c4d, REIT 955d63d815850c83710d2e1abc4f35145b1a7af71736be90a5a0f2d7a7f45621.

BPI observation_convention explicitly marks 26 consecutive months (2012-01..2014-02) REPORTED_MONTHLY_2DP_TIMING_CAVEAT. Dropping these levels removes 27 adjacent return months, splits the formerly contiguous 221-month block and removes 70 candidate 10-year starts. Keep both scenarios, do not silently relabel as confirmed month-end or replace the earlier inclusive sensitivity records. A date-specific primary-source reconciliation of these 26 levels is necessary.

## Five-asset impact (calendar sensitivity only)

Intersection computed independently from actual local candidate month keys, with current pinned FX reported date span 2000-02..2026-10 for returns and CPI reported through 2026-09. No actual FX or CPI values or USD conversion used here. US bond variants remain separate.

| US bond variant | BPI inclusive common months | BPI caveat excluded common months | 10y fixed/start inclusive | 10y fixed/start caveat excluded | 10y CPI end caveat excluded |
|---|---:|---:|---:|---:|---:|
| delta40 (receipt matched) | 162 | 135 | 43 | 0 | 0 |
| delta61 (receipt unpinned) | 180 | 153 | 61 | 10 | 10 |
| combined610 (mixed source, unapproved) | 202 | 175 | 83 | 32 | 31 |

The five-asset 10-year analysis using the existing pinned US bond candidate cannot form a contiguous window after excluding the BPI timing caveat. This is a material candidate-data issue, not an engine bug. Even the exclusion sensitivity is not an authenticated lower bound on usable windows; other source/date/rights checks may further reduce coverage.

## Remaining

FRB official H10 web snapshot returned an August 3, 2026 release; Statistics Bureau latest-page snapshot returned June 2026 observation (July 24 release), old 2020 base. e-Stat dated listing returned an access error. These cached responses cannot independently verify the November capture or October CPI update. No original bytes or official revised values obtained. Owner-held decrypted evidence, BPI timing verification, provider originals and rights decisions remain HOLD. No data acquisition branch, source locks, production, workflow, simulation, admission or publication changed. No full regression claimed. Prioritize resolution of the date convention with the acquisition track before further integration work.
