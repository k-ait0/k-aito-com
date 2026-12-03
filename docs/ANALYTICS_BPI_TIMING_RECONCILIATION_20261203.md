# NOMURA-BPI timing reconciliation — 2026-12-03 JST

Data QA only. No new source lock, engine or production change.

## Actual local CSV comparison
Retrieved exact Library CSVs: delta34_38 (231 levels, SHA256 e3a4a1d9ea34601465936c11951c39780bd5baf603989ee5c6620ac8213c9c4d) and delta57 (310 levels, SHA256 13b0e1fb383ce52d4fae19085635091b527cfb31f90ec824f202eabcbaa8f3bc). Python csv/Decimal check: 231/231 overlapping complete rows identical, including 26/26 timing-caveat rows. The later file is not a resolution of the caveat. No new receipt pin inferred for delta57.

## Source-by-source inspection
All nine stored source URLs were opened; target page 17 (zero-based 16) screenshot attempted for the four PDFs with accessible parsed content. All four image requests failed. The remaining five URLs could not be opened. This is a current access limitation, not proof of deletion.

| Months | SMTB report filename | Parsed-content result | Month-end resolved |
|---|---|---|---|
| 2012-01..03 | report_1204.pdf | unavailable | 0 |
| 2012-04..06 | report_1207.pdf | unavailable | 0 |
| 2012-07..09 | report_1210.pdf | 3/3 exact displayed values | 0 |
| 2012-10..12 | report_1301.pdf | unavailable | 0 |
| 2013-01..03 | report_1304.pdf | 3/3 exact displayed values | 0 |
| 2013-04..06 | report_1307.pdf | unavailable | 0 |
| 2013-07..09 | report_1310.pdf | unavailable | 0 |
| 2013-10..12 | report_1401.pdf | table values not extracted; timing note visible | 0 |
| 2014-01..02 | report_1403.pdf | 2/2 exact displayed values | 0 |

Source URL prefix https://www.smtb.jp/-/media/tb/business/pension/news/monthly/pdf/ . The March 2014 and January 2014 report notes explicitly warn that valuation dates may differ from month-end due to data-provider update timing. Eight of 26 values were rechecked from the same source's text, not independent publisher evidence. No new month-end status assigned.

Alternative route: Nomura Asset Management's 2015 report https://www.nomura-am.co.jp/fund/annualreport/400039/R2400039_20150331.pdf#page=12 contains benchmark levels explicitly labeled month end for the period April 2014–March 2015, outside the 26 target months. The 2012/2013/2014 year-end-report URL candidates failed to open; later reports show fiscal closing dates April 2 2012 and April 1 2013, which are not March month-end. No substitution. No target-month independent verification established.

## Calendar sensitivity recalculated on local files
Adjacency only; missing levels remove both associated return boundaries. Exclude November 2026 from updated file because monthly report pending. Strict reference scenario also excludes timing caveat, fiscal-end-only rows and text-only/image-not-verified rows. This is a metadata filter, not source approval or guaranteed usable lower bound.

| Version/scenario | Levels | Adjacent returns | 10/20/30y windows |
|---|---:|---:|---|
| 231 inclusive | 231 | 221 | 102/0/0 |
| 231 caveat excluded | 205 | 194 | 32/0/0 |
| 310 inclusive, through November | 310 | 304 | 161/41/0 |
| 310 through October | 309 | 303 | 160/40/0 |
| 310 through October, caveat excluded | 283 | 276 | 32/0/0 |
| 310 strict reference | 205 | 194 | 32/0/0 |

Updated file's timing-excluded return blocks: 2001-06..2003-05 (24), 2003-08..2011-12 (101), 2014-04..2026-10 (151). Thus the expanded file does not restore a 20-year contiguous window if the timing issue remains. For the strict-reference scenario the older text-only/fiscal additions do not contribute extra retained levels.

Next actionable evidence request: 26 month-end dated NOMURA-BPI General TR levels 2012-01..2014-02 with source precision and adjacent anchors 2011-12 and 2014-03, actual last business day, plus source rights. Keep separate from earlier 52 missing-level backfill request; the present 26 are populated but timing-unconfirmed. No purchase or external inquiry sent. No values copied into GitHub, no candidate promoted, actual eligible windows null.
