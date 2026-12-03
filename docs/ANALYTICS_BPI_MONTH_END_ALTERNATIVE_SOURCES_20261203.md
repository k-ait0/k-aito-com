# BPI alternative month-end source reconciliation — 2026-12-03 JST

Data QA follow-up to ANALYTICS_BPI_TIMING_RECONCILIATION_20261203.md. Existing 231-level and 310-level private reference files inspected locally; no source file overwritten. The 26 timing-caveat months (2012-01..2014-02) are all covered by alternative explicitly month-end-labelled fund report tables in parsed PDF text. Actual last-trading-day identifiers and original provider bytes remain unverified. All six selected PDF screenshot attempts failed with inaccessible-source errors; no image verification claimed. 

## Evidence routes
- A: https://www.rakuten-sec.co.jp/web/fund/bank_transfer/pdf/2006042801_R_201211.pdf#page=92 (Russell domestic bond benchmark, printed p90), 2012-01..10 plus 2011-12 anchor.
- B: https://www.myam.co.jp/fund/dc_shiawase/ds_allreport1311.pdf#page=2 (NOMURA-BPI General), 2012-11..2013-10. Lower 2dp display on six months versus existing candidate; exact rounding convention not independently established.
- C: https://www.am.mufg.jp/pdf/zenunyou/261009/261009_20150527.pdf#page=80 (printed p78, NOMURA-BPI General), 2013-05..2014-02 plus later anchors.
- D: https://www.sompo-am.co.jp/fund/0941/uhall20150424.pdf#page=31 (Sompo Japan domestic bond mother fund), 2013-07..2014-02 plus later anchors.
- E: https://www.am.mufg.jp/pdf/zenunyou/150358/150358_20150212.pdf#page=94 (printed p92, Russell domestic bond mother fund), 2013-11..2014-02 plus later anchors.
- F: https://www.rakuten-sec.co.jp/web/fund/bank_transfer/pdf/2001060102_R_201205.pdf#page=23 (printed p22), 2012-01..02 with 3dp precision; rounded half-up to 2dp for comparison only. Retain original precision in any future independent source package.
- A/B/C/D/E/F are separate documents, not necessarily independent index calculation feeds. No public reproduction of the 26 levels.

## Local Decimal comparison
Compared every selected text observation with the old candidate at 2dp, rounding only the F observations. 26/26 months have an explicitly month-end-labelled alternative source; 19/26 agree across all selected source observations after this precision comparison; 7/26 have at least one discrepancy, each 0.01 index point. Of these seven, four have no matching value among the selected six original-host reports, three have both agreeing and disagreeing sources. An additional 2012 eMAXIS report on a third-party mirror appears to support Nov/Dec existing values but was not counted as independent original-host evidence. Do not interpret display differences as confirmed errors or assume truncation without the relevant convention.

| Period | Evidence | Result |
|---|---|---|
| 2012-01..10 | A, F (Jan/Feb) | 10 agree |
| 2012-11..12, 2013-01 | B | 3 discrepancies, no matching selected original-host report |
| 2013-02..04 | B | 3 agree |
| 2013-05 | B/C | discrepancy, mixed |
| 2013-06..07 | B/C/D where available | 2 agree |
| 2013-08 | B/C/D | discrepancy, mixed |
| 2013-09 | B/C/D | agree |
| 2013-10 | B/C/D | discrepancy, mixed |
| 2013-11..2014-01 | C/D/E | 3 agree |
| 2014-02 | C/D/E | discrepancy, all three selected reports disagree with old candidate |

The seven flagged months are 2012-11, 2012-12, 2013-01, 2013-05, 2013-08, 2013-10, 2014-02. Require date-specific primary index levels or authenticated higher-precision reports and documented rounding convention; do not silently alter values or admit the 19 text-only matches.

## Conditional calendar recalculation
Actual local CSV month keys, no interpolation, adjacent return boundaries, November 2026 excluded from delta57. First Python attempt encountered UTF-8 BOM on delta57; reran with utf-8-sig and confirmed its 310 rows and original SHA256 13b0e1fb383ce52d4fae19085635091b527cfb31f90ec824f202eabcbaa8f3bc. 
| Version and hypothetical policy | levels | adjacent returns | 10/20/30-year windows |
|---|---:|---:|---|
| 231, exclude all 26 caveats |205|194|32/0/0|
| 231, retain 19 text matches only |224|209|32/0/0|
| 231, all 26 resolved (hypothetical) |231|221|102/0/0|
| delta57 through Oct, exclude all 26 |283|276|32/0/0|
| delta57 through Oct, retain 19 text matches only |302|291|32/0/0|
| delta57 through Oct, all 26 resolved (hypothetical) |309|303|160/40/0|

No actual eligible windows assigned. The 19 text matches are not image-confirmed or authenticated month-end values. Resolving the seven discrepant months and obtaining source evidence is higher priority than additional normalization code. The separate 52 missing-month request remains outstanding; delta57 is unpinned research. No changes to acquisition branch, registry, engine, UI, production, publication or rights. No inquiry or purchase made.
