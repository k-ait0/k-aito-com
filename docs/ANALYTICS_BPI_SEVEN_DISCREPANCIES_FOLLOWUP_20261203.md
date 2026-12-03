# BPI seven-discrepancy follow-up — 2026-12-03 JST

Supplement to ANALYTICS_BPI_MONTH_END_ALTERNATIVE_SOURCES_20261203.md. Recovered delta57 private CSV again; actual byte SHA256 13b0e1fb383ce52d4fae19085635091b527cfb31f90ec824f202eabcbaa8f3bc, 310 rows, 309 levels through October 2026. No candidate values overwritten, no data file committed.

## New corroboration from parsed PDF text

- https://www.rakuten-sec.co.jp/web/fund/bank_transfer/pdf/1999121402_R_201303.pdf#page=2 — 2013-03-21 fund report, explicitly NOMURA-BPI General and month-end rows. All three targets 2012-11, 2012-12, 2013-01 agree with existing CSV at displayed two-decimal precision. Not a resolution of earlier differing report B.
- https://www.mhlw.go.jp/file/05-Shingikai-12602000-Seisakutoukatsukan-Sanjikanshitsu_Roudouseisakutantou/0000078055.pdf#page=19 — ministry pension-related reference table, explicitly NOMURA-BPI General column, supports existing 2013-05, 2013-08, 2013-10 and supports lower 2014-02 correction candidate. 
- https://www.mhlw.go.jp/file/05-Shingikai-12602000-Seisakutoukatsukan-Sanjikanshitsu_Roudouseisakutantou/0000067619.pdf#page=1 — another ministry table reproduces same values; do not count as independent underlying source.
- https://www.myam.co.jp/fund/dc_jbpassive/djp_allreport1410.pdf#page=8 — new fund report text explicitly month-end and NOMURA-BPI General, confirms correction candidate for 2014-02; two displayed tables within same document not two independent sources. Prior MUFG/SOMPO reports already supported same correction.

All seven flagged months now have additional corroboration for a preferred two-decimal reference candidate: retain six existing displayed values, propose one downward correction of 0.01 index point for 2014-02. Earlier conflicting source values remain in evidence; six discrepancies not formally resolved, no assumption about truncation/rounding or vintage. No verified 3dp provider data found. All four screenshot attempts unsuccessful (three inaccessible, one unsupported). Text-only secondary evidence, not original provider authentication. Public ministry publication does not itself clear underlying commercial index rights.

## Independent local numerical sensitivity

Python csv, Decimal; actual recovered file hash as above. Compare old 2014-02 level with the corroborated correction candidate while preserving Jan and Mar anchors. February return changes -0.0028346278133681 percentage points, March return changes +0.0028214246048682 percentage points. Jan-to-Mar compounded two-month return unchanged algebraically, because intermediate index cancels. This is not portfolio-simulation invariance with intervening cashflows/rebalance.

| Hypothetical calendar condition through 2026-10 | levels | adjacent returns | contiguous return blocks | 10/20/30-year windows |
|---|---:|---:|---|---|
| Previous strict caveat exclusion |283|276|24,101,151|32/0/0|
| Retain 25 months, exclude 2014-02 only |308|301|24,126,151|39/0/0|
| Retain all 26 with correction candidate |309|303|24,279|160/40/0|

The 25-month scenario also assumes acceptance of the six still-disputed values and 19 earlier text matches. These are calendar sensitivities, not actual eligible windows or approval. No numerical simulation. No source lock change.

## Disposition

Continue HOLD. For practical research propose a separately versioned two-decimal reference scenario only if owner approves its stated evidentiary limitations and applicable private rights; exact provider monthly history remains the preferred source. Avoid repeating identical web searches for 3dp values with no new leads. Existing provider inquiry requirements should include the 26 timing-caveat months (particularly seven conflicts), actual dates, precision and 52 missing levels. No inquiry sent or paid purchase made. No raw series copied to GitHub, no original acceptance, no engine/UI/workflow/main/production changes.
