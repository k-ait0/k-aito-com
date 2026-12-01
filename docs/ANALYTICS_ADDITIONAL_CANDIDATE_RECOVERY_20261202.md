# Additional private candidate recovery — 2026-12-02 JST

Pinned acquisition head: 363a0da04692131db79ad2cf0dc5efccff97881a. Five exact Library CSV files were recovered locally and independently SHA-256 checked against acquisition receipts, with no raw values copied into GitHub.

| File | Rows | Bytes | SHA256 |
|---|---:|---:|---|
| SP500_TR_20261128_466_multisource_candidate.csv | 466 | 51558 | 7ce3695848e229b99019ac1ffcb8cda723d699b85585f56e2f8dfac129a12af8 |
| Ibbotson_LargeCap_20261128_217_mirror_candidate.csv | 217 | 24977 | 5963d10c8192ec0b89909c9f3b940375a2b215fa2da9bc74f66a1cdd4bbe31df |
| Curvo_EM_IMI_World_883_quarantine.csv | 883 | 229855 | fee4b6e549c05d2a331c124cc06e3efa776ba0169c068d145b4f2a53f7bf4ae8 |
| MSCI_EM_425_quarantine.csv | 425 | 55941 | 18203c10d70ee51a98809958e0b2849cd7ac873ccc340052271491dc4af15556 |
| GEM_remaining_4_series_1804_quarantine.csv | 1804 | 324253 | 589659b22d1abaaaeef867581fdc6dc6d89bcdc8353550325284d7b5db7e991c |

Receipt blobs respectively 912b3a225061ad436be3b2f17fc3aa6b13794e40, c57669cac5343c07206bf35689edf7a68f6ef4ff, 9188d95336359fcd9944388ca03cb0524b39670c, 68ede3d1169f9ea72eeee9addee63b1284a41397, 9188d95336359fcd9944388ca03cb0524b39670c. All nine recovered files total 4673 reference rows; this is not a count of distinct target observations because series overlap and definitions differ.

Local Python CSV inspection independently verified strictly ascending unique month keys within each series, finite positive levels, and adjacent return count without gap bridging. The 465 derived SP500 percentage returns agree with level ratios within 5e-9 percentage points; all currency fields USD. No provider original authentication, independent original-to-canonical parity or usage permission inferred.

| Series | Levels | First..last | Adjacent returns | Native mathematical 10/20/30y window counts | Treatment |
|---|---:|---|---:|---|---|
| SP500 TR | 466 | 1988-01..2026-10 | 465 | 346/226/106 | Candidate only |
| Ibbotson large cap | 217 | 1969-12..1987-12 | 216 | 97/0/0 | Quarantine, no splice |
| MSCI EM IMI | 350 | 1994-05..2023-06 | 349 | 230/110/0 | Not standard EM |
| MSCI World | 533 | 1978-12..2023-04 | 532 | 413/293/173 | Not ACWI |
| MSCI Emerging Markets | 425 | 1987-12..2023-04 | 424 | 305/185/65 | Unresolved currency/gross/net; quarantine |
| MSCI USA | 565 | 1969-12..2016-12 | 564 | 445/325/205 | Not SP500 |
| Ibbotson intermediate Treasuries | 361 | 1969-12..1999-12 | 360 | 241/121/1 | Not target bond index |
| Ibbotson intermediate corporates | 361 | 1969-12..1999-12 | 360 | 241/121/1 | Not target bond index |
| Ibbotson 30-day T-bills | 517 | 1969-12..2012-12 | 516 | 397/277/157 | USD, six flagged adjacent anomalies, not JPY cash |

Native mathematical counts for quarantined series are structural facts only, NOT usable coverage. With pinned H10 reported 2000-01..2026-10, SP500 candidate dates with both FX endpoints span 2000-02..2026-10 (321 returns), limiting to 202/82/0 rolling windows; CPI month-end using pinned through 2026-09 yields 201/81/0, month-start 202/82/0. FX and CPI actual values not recovered or recomputed.

## Conditional calendar checks (31 subsets of five candidate assets)

Using existing month-only preflight (blob a13619ab724e5fd972e0f095e2dd709c904d17e3) in a JS isolate; earlier four verified reference calendars, SP500 actual contiguous file calendar constrained by reported FX date span, and reported CPI calendar. Fixed / CPI month start / CPI month end. All unapproved; no data values or simulated returns. Newer 310-level BPI remains separately quarantined.

| Selected assets | Common months | 10y fixed/start/end | 20y fixed/start/end | 30y fixed/start/end |
|---|---:|---:|---:|---:|
| JP_EQUITY | 235 | 116/116/115 | 0/0/0 | 0/0/0 |
| JP_BONDS | 221 | 102/102/101 | 0/0/0 | 0/0/0 |
| JP_EQUITY + JP_BONDS | 221 | 102/102/101 | 0/0/0 | 0/0/0 |
| REIT | 202 | 83/83/82 | 0/0/0 | 0/0/0 |
| JP_EQUITY + REIT | 202 | 83/83/82 | 0/0/0 | 0/0/0 |
| JP_BONDS + REIT | 202 | 83/83/82 | 0/0/0 | 0/0/0 |
| JP_EQUITY + JP_BONDS + REIT | 202 | 83/83/82 | 0/0/0 | 0/0/0 |
| US_BONDS | 198 | 79/79/79 | 0/0/0 | 0/0/0 |
| JP_EQUITY + US_BONDS | 195 | 76/76/76 | 0/0/0 | 0/0/0 |
| JP_BONDS + US_BONDS | 181 | 62/62/62 | 0/0/0 | 0/0/0 |
| JP_EQUITY + JP_BONDS + US_BONDS | 181 | 62/62/62 | 0/0/0 | 0/0/0 |
| REIT + US_BONDS | 162 | 43/43/43 | 0/0/0 | 0/0/0 |
| JP_EQUITY + REIT + US_BONDS | 162 | 43/43/43 | 0/0/0 | 0/0/0 |
| JP_BONDS + REIT + US_BONDS | 162 | 43/43/43 | 0/0/0 | 0/0/0 |
| JP_EQUITY + JP_BONDS + REIT + US_BONDS | 162 | 43/43/43 | 0/0/0 | 0/0/0 |
| US_EQUITY | 321 | 202/202/201 | 82/82/81 | 0/0/0 |
| JP_EQUITY + US_EQUITY | 235 | 116/116/115 | 0/0/0 | 0/0/0 |
| JP_BONDS + US_EQUITY | 221 | 102/102/101 | 0/0/0 | 0/0/0 |
| JP_EQUITY + JP_BONDS + US_EQUITY | 221 | 102/102/101 | 0/0/0 | 0/0/0 |
| REIT + US_EQUITY | 202 | 83/83/82 | 0/0/0 | 0/0/0 |
| JP_EQUITY + REIT + US_EQUITY | 202 | 83/83/82 | 0/0/0 | 0/0/0 |
| JP_BONDS + REIT + US_EQUITY | 202 | 83/83/82 | 0/0/0 | 0/0/0 |
| JP_EQUITY + JP_BONDS + REIT + US_EQUITY | 202 | 83/83/82 | 0/0/0 | 0/0/0 |
| US_BONDS + US_EQUITY | 198 | 79/79/79 | 0/0/0 | 0/0/0 |
| JP_EQUITY + US_BONDS + US_EQUITY | 195 | 76/76/76 | 0/0/0 | 0/0/0 |
| JP_BONDS + US_BONDS + US_EQUITY | 181 | 62/62/62 | 0/0/0 | 0/0/0 |
| JP_EQUITY + JP_BONDS + US_BONDS + US_EQUITY | 181 | 62/62/62 | 0/0/0 | 0/0/0 |
| REIT + US_BONDS + US_EQUITY | 162 | 43/43/43 | 0/0/0 | 0/0/0 |
| JP_EQUITY + REIT + US_BONDS + US_EQUITY | 162 | 43/43/43 | 0/0/0 | 0/0/0 |
| JP_BONDS + REIT + US_BONDS + US_EQUITY | 162 | 43/43/43 | 0/0/0 | 0/0/0 |
| JP_EQUITY + JP_BONDS + REIT + US_BONDS + US_EQUITY | 162 | 43/43/43 | 0/0/0 | 0/0/0 |

## Gates

All assets remain HOLD. Only the locked SP500 candidate adds a fifth target calendar; other eight series are quarantined references. Actual FX/CPI byte recovery is still blocked; no alternate series, no automatic admission or source substitution, no real-data run or production changes.
