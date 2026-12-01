# US aggregate bond candidate conflict review — 2026-12-02 JST

Acquisition branch inspected at 363a0da04692131db79ad2cf0dc5efccff97881a, still delta40. No delta61/63 authoritative receipt found on that branch. Exact Library CSV bytes recovered locally. No numeric market observations copied to repository. This review supplements, and qualifies, the prior delta61-only review.

| File | Rows | SHA-256 |
|---|---:|---|
| US_AGG_delta40_198_monthly_returns.csv | 198 | 2af5b7e0ce43bf2e8b7385d591369c6613ed720fc5e0bf3c33aa30b4da140710 |
| US_AGG_delta61_SEC_339_research_20261202.csv | 339 | 5c50aa37e3b091bb843bde5fc9aeff52ea4a985f626350689b5b5f56ff9a96c8 |
| US_AGG_delta63_65_derived_research_20261202.csv | 65 | 9a14b216a48ae06522549c56d80203aa49f2ba61d1d477c20c7399a3a6a3636c |
| US_AGG_delta63_overlap_audit_20261202.csv | 55 | 335c9a43aebfc29c04c082dbd2cf79a859886d6993fc03f8d7ec8f000bf11f5c |
| US_AGG_combined_610_reference_20261201.csv | 610 | f215cb08ef6ea90c5cb5db3ac2c05f31cef9a5db242344df9ba9d2a833cfb047 |

Only delta40 has a receipt pin in the checked acquisition branch. Other hashes are computed from retrieved bytes, not official source pins.

## Independently recomputed checks

Python csv and Decimal: all four return files have finite values, unique and contiguous month keys within their own spans. Delta63 65 rows (1991-05..1996-09) independently reproduce monthly return from consecutive published growth-of-investment levels within 0.000000005 percentage points; 64/64 internal previous-level links match. The separate 55-row overlap audit spans 1996-10..2001-04; all 55 delta61 quoted returns and all 55 signed difference calculations agree. 54/55 are within 0.011 percentage points; 1996-10 differs by about 1.336 pp, requiring correction. The 65-row extension and 55-row audit do not overlap in dates.

| Comparison | Common months | Exact | Within 0.011 pp |
|---|---:|---:|---:|
| delta61 / delta40 | 198 | 198 | 198 |
| combined610 / delta40 | 198 | 198 | 198 |
| combined610 / delta61 | 339 | 338 | 338 |
| combined610 / delta63 extension | 65 | 0 | 65 |
| delta63 overlap audit / delta61 | 55 | 0 | 54 |

The 610-row combined reference already marks 1996-10 as corrected from a secondary derived series. Its value is within 0.000211 pp of the derived audit and 0.003798 pp of the separately cited corroborating figure. Do not silently amend delta61 or claim independent publisher verification: the source documents underlying the overlap audit were not retrieved/re-parsed here. The prior annual audit pass cannot resolve this discrepancy. Source classes in combined610: 250 redistributed secondary index-derived months (1976-01..1996-10), 360 secondary benchmark-reported months (1996-11..2026-10). Neither is an authenticated original provider feed; mixed-source joins not approved.

## Conditional calendar only

| Scope | Months | Native 10/20/30y windows |
|---|---:|---|
| delta61 alone | 339 | 220/100/0 |
| combined610 alone | 610 | 491/371/251 |
| combined610 constrained by pinned H10 metadata, both FX endpoints | 321 | 202/82/0 |
| same, pinned CPI month end | 320 | 201/81/0 |

H10 reported first level 2000-01, last 2026-10; first return with both FX endpoints 2000-02. CPI pinned through 2026-09; month-start count unchanged, month-end loses one window. No actual FX/CPI files recovered here. All window counts are calendar-only, not eligible windows. No candidate series was merged or promoted. Continue holding existing receipt-matched delta40 and the other variants separately; official correction and source/license review require a separately controlled acquisition receipt and independent source validation.

No source-lock, engine, UI, workflow, production or raw-data publication changes.
