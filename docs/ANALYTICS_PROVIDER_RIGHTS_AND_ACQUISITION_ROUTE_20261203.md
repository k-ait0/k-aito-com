# Provider rights and direct acquisition review — 2026-12-03 JST

Scope: five selected asset contracts plus FX and CPI. Reopened the five acquisition receipts at commit 363a0da04692131db79ad2cf0dc5efccff97881a. Current research branch previously 3f81d19ba45069c9466a176bddfa72bf44f91aa1. Official provider pages and the JPX price/specification/terms PDF pages were checked on 2026-12-03 (text and page images). This is a preliminary rights review, not a license grant, legal opinion, source change approval or permission to execute or publish. Keep private analysis, commercial development, interactive output, raw redistribution and index licensing separate.

| Series | Source identity / currently held evidence | Official terms reviewed | Disposition |
|---|---|---|---|
| FX | FRB H.10 active and draft DDP | https://www.federalreserve.gov/disclaimer.htm : Board materials generally public domain unless indicated, attribute Board, exceptions for non-Board material | Reuse conditionally feasible, check specific source notices and acquire verified original. Long channel ADR and prior hash discrepancy remain HOLD. |
| CPI_JP | e-Stat national headline and ex-rent, Statistics Bureau | https://www.e-stat.go.jp/terms-of-use ; https://www.stat.go.jp/info/riyou.html ; https://www.stat.go.jp/data/cpi/index.htm : general public reuse rules, attribution and indication of modifications, third-party exceptions | Confirm exact dataset notices, record source/processing attribution, independently run existing parity. Original and Oct vintage gate remains HOLD. |
| JP_EQUITY | TOPIX TR, reference CSV from JPX publications | https://www.jpx.co.jp/markets/indices/licence/index.html ; DataCube terms below | JPX distinguishes self use from commercial and external use. Direct index file acquisition plus appropriate use category. Do not infer product-development or public interactive use from self-use exception. |
| REIT | TSE REIT TR, partly fund reports | Same JPX terms; third-party reports do not confer underlying index rights | Same direct route; verify exact gross TR series. |
| JP_BONDS | NOMURA-BPI aggregate, third-party monthly pension/fund reports | https://www.nfrc.co.jp/SMI/jp/bpi/index_contacts.html ; https://www.nfrc.co.jp/SMI/jp/disclaimer.html | Commercial and third-party provision require license; written permission for reuse of materials as applicable. Obtain quote for official monthly history and project scope. |
| US_EQUITY | SPDJI S&P 500 TR, multisource reference | https://www.spglobal.com/en/terms-of-use ; https://www.spglobal.com/spdji/en/disclaimers/ ; https://www.spglobal.com/spdji/en/about-us/data-index-licensing/ | General terms restrict historical databases/derived data and sharing; controlling product terms and source-specific agreement must be checked. Third-party close tables do not cure rights. |
| US_BONDS | Bloomberg US Aggregate, SEC benchmark tables / factsheet | https://professional.bloomberg.com/products/indices/index-data-licensing/ (search result identifies index licensing; full page retrieval failed) | Request official history and written scope. SEC filing does not establish rights to commercial historical database; 1996-10 and 2015 issues remain. |

## Direct JPX acquisition route and cost scenario

Official source: https://www.jpx.co.jp/markets/other-data-services/j-quants-datacube/index.html .
Specification appendix 2, printed pp39-40: https://db-ec.jpx.co.jp/client_info/JPX_DLSITE/html/data_detail.pdf .
Price list effective November 2025, p1: https://db-ec.jpx.co.jp/client_info/JPX_DLSITE/html/datacube_price.pdf .
DataCloud terms, pp3-4: https://db-ec.jpx.co.jp/client_info/JPX_DLSITE/html/kiyaku.pdf .
PDF table/terms visually checked. The specification lists code 6000, gross dividend-inclusive TOPIX (1989-01-04 onward), and code 6075, dividend-inclusive REIT (2003-04-01 onward). Price list states 110 yen personal/academic, 1,100 yen self use, 3,300 yen external distribution per index-month including tax. The cheaper personal category is strictly private, not business; academic category requires qualifying nonprofit affiliation and noncommercial research. **Do not use personal pricing for development of a public service.** Terms distinguish external distribution and generally require separate index license; public display limits and download restrictions may apply. Product terms/availability and derived-result scope must be reconfirmed before ordering. No order placed.

| Asset | Code | Conditional period through 2026-10 | Months to purchase | Personal/academic (illustrative only) | Self use | External distribution data fee alone | 10/20/30y calendar windows |
|---|---|---|---:|---:|---:|---:|---|
| JP_EQUITY | 6000 | 1989-01..2026-10 | 454 | JPY 49940 | JPY 499400 | JPY 1498200 | 334/214/94 |
| REIT | 6075 | 2003-04..2026-10 | 283 | JPY 31130 | JPY 311300 | JPY 933900 | 163/43/0 |
| Total | | | 737 | JPY 81070 | JPY 810700 | JPY 2432100 | Not additive |

All costs are arithmetic scenarios at listed monthly units, not quotes or confirmed stock availability. Window counts assume every listed month-end present; no actual eligible count. A limited sample of 3 months for each index (six index-months) costs JPY 6,600 at self-use rate or JPY 19,800 at external-distribution data rate, subject to applicable terms and separate license. Select old boundary and modern overlap months only after confirmation. Avoid full purchase before sample parity and permitted scope are established. No source registry change.

## Decision sequence (proposal)

1. FX and CPI: public-data rights review can be completed separately after confirming exact source notices/attribution; owner-local existing restored originals should be validated first. No key transfer, no re-decryption demand.
2. JPX: ask index-license@jpx.co.jp for exact product-use classification: private offline development of a public educational simulator, server-side calculations, client-delivered values, chart and per-window balances, user-selectable windows, result downloads and derived outputs; check 6000/6075 historical data delivery, pricing and separate license.
3. NFRC, S&P DJI, Bloomberg: request monthly TR history, start/end, exact series IDs and currency, permitted analysis and derived interactive outputs, public display/export constraints and one-time/recurring fees. Do not send requests or purchase without owner approval.
4. Keep reference datasets quarantined. Prioritize a domestic fixed-expense private acceptance pilot only when source rights and independent original parity are actually complete. No new adapter or workflow necessary to resolve these gates.

## Current regression blocker

The prior GG review ZIP is available locally (181 files under source/). Direct GitHub access still fails DNS; the current 247-file pinned manifest package has not been reconstructed in this turn and latest native regression was not run. No new pass count. Existing regression and Chromium records retain their original scopes. No real data, approval, publication, source-lock, production or workflow changes.
