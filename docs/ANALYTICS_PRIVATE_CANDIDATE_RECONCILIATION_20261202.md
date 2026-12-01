# Private candidate reconciliation — 2026-12-02 JST

Acquisition branch head 363a0da04692131db79ad2cf0dc5efccff97881a; inventory blob 13a4a872aa854a23809a69de164b2aeda5cbac28 (delta40). Integration snapshot blob 8e624bc89c0d30f8153994272ae7bc38d7f94276 unchanged. Retrieved exact candidate CSVs from user's private Library, not GitHub; SHA256 and byte sizes match acquisition receipts. No underlying values are recorded here.

| Asset | File | bytes | SHA256 | rows | adjacent return months | 120/240/360 month windows |
|---|---|---:|---|---:|---:|---|
| JP_EQUITY | TOPIX_TR_JPX_20261128_combined_238.csv | 35458 | bec1ac7bba37caf2a4d1070da07f3e83cd03451ad0ef5bcebc41eef460f11b14 | 238 | 235 | 116/0/0 |
| JP_BONDS | NOMURA_BPI_delta34_38_combined_231.csv | 43488 | e3a4a1d9ea34601465936c11951c39780bd5baf603989ee5c6620ac8213c9c4d | 231 | 221 | 102/0/0 |
| REIT | TSE_REIT_TR_delta23_33_combined_211.csv | 33163 | 955d63d815850c83710d2e1abc4f35145b1a7af71736be90a5a0f2d7a7f45621 | 211 | 202 | 83/0/0 |
| US_BONDS | US_AGG_delta40_198_monthly_returns.csv | 35469 | 2af5b7e0ce43bf2e8b7385d591369c6613ed720fc5e0bf3c33aa30b4da140710 | 198 | 198 | 79/0/0 |

Receipt blobs respectively 3348dd9d82cddcd2ff54d54178041eaea407c037, f81a8446facc968fea022ed495836d2f83719e11, 48c2cd935ae2153167b45f304d18d46e64dde754, 5dd3e06f0dfada0f0e51fe7f790c835f80d6ec19.

Local independent Python CSV structural check: unique ordered months, exact series/currency fields, finite positive index levels, bounded adjacent monthly decimal returns and bounded USD percentage returns converted to decimals for validation. No gap filling; first level of each contiguous block is anchor. Domestic three-way common candidate calendar 2010-01..2026-10, 202 months, 83/0/0 windows. All four: 2010-01..2023-06, 162 months, 43/0/0 windows BEFORE FX/CPI. The latter is only an intersection of candidate calendars, not a mixed-currency simulation. Actual admission remains HOLD, no raw-provider bytes, no private/public rights approval, no independent original-to-canonical value parity. The US Agg 2015 annual conflict remains recorded. No real-data run.

## Separate newer Library BPI candidate (not pinned in delta40)

NOMURA_BPI_delta57_combined_310_research_20261202.csv, 62833 bytes, computed SHA256 13b0e1fb383ce52d4fae19085635091b527cfb31f90ec824f202eabcbaa8f3bc. Unique levels 310; all 231 earlier month keys retained and all 231 exact numeric matches, 79 extra keys. Adjacent month pairs 304; mathematical contiguous-window counts 161/41/0. This is an exploratory count ONLY, with additional text-only and unresolved monthly-report classifications, not validated coverage. No receipt pin found in checked acquisition branch; computed hash is not a receipt match. Do not update prior coverage snapshot, mix with image-verified reference counts or promote to canonical. Need latest delta57+ authoritative metadata and independent visual/original checks.

## Follow-up

Reconcile newer acquisition materials with an authoritative latest manifest; locate private FX and CPI original/canonical bytes without exposing keys. Apply the byte gate only to a separately pinned complete evidence manifest. Current recovery does not supply ORIGINAL, independently approved CANONICAL, INDEPENDENT_QA, PRIVATE_RIGHTS_REVIEW for the selected assets. No code, public release, workflow, or user Library modification in this step.
