# Remaining seven assets — admission requirements (2026-12-02 JST)

Basis: acquisition commit 363a0da04692131db79ad2cf0dc5efccff97881a; source registry blob 4868c921233540396d3e21fd77fa1edd70a10926; inventory blob 13a4a872aa854a23809a69de164b2aeda5cbac28. These are proposed acceptance requirements, NOT new source locks or authorization. All seven remain HOLD.

| Asset | Locked contract | Existing evidence and restriction | Required next evidence/decision |
|---|---|---|---|
| GLOBAL_EQUITY | MSCI ACWI Net Total Return | ACWI-labelled 425 levels (currency/return convention unresolved); annual EUR net discrepancies; World, Kokusai, ACWI ex USA are distinct | Provider original monthly USD net TR, exact index ID and month-end methodology, independently reconcile annual compounds, rights; no World substitution |
| EM_EQUITY | MSCI Emerging Markets Net Total Return | 425 standard EM mirror levels; 0/11 EUR net annual matches within 0.01 pp; IMI is a different universe | Provider USD net TR monthly data; distinguish prelaunch backtest from observed history; independently reconcile annual and monthly values, rights |
| DEV_EXUS_BONDS | FTSE WGBI (currency universe still unspecified) | 11 annual ex-US USD unhedged reference returns, not confirmed developed-only; 8 ex-US country academic modeled series 5791 observations, not an aggregate; WGBI Developed includes US | Specify exclusions (US, treatment of Japan and non-developed markets), exact index ID, weights, currency/hedge, provider monthly TR and rights; no equal-weight country aggregation by default |
| CASH_SHORT | BOJ JPY short-rate cash assumption, RATE_MODEL_NOT_TR | 7 monthly annualized collateralized overnight rate averages, 36 fund NAV/NAV changes, GPIF portfolio references; distinct instruments | Choose BOJ actual rate series and day-count/compounding/holiday policy; classify modeled nominal JPY returns separately from realized TR; prefer actual compounded yen cash benchmark only via explicit source change |
| GOLD | World Bank Pink Sheet USD spot | 802 levels per prior QA; forecast marker unclassified at cell level; methodology break June 2025; third-party rights | Verify original workbook hash, historical observed vs forecast flags, exact price definition, FX dates; explicit spot-price-only return model, no storage fees or futures roll assumption, separately authorize rights |
| EXGOLD_COMMODITY | World Bank Pink Sheet commodity spot inputs | 71 price/index columns including gold, 50514 positive observations per prior record; mixed definitions, forecast markers, futures references | Specify investable exposure or price-only model, eligible components, base weights/rebalance, observation classifications and rights by column; cannot infer generic commodity futures TR |
| INFLATION_LINKED | US Treasury TIPS real-yield model input | TIP ETF 271 adjusted price levels per receipt; VIPSX 43 levels with anomaly and separate 70 rounded returns; yield not realized TR | Choose observed total-return benchmark (separate source change) or explicit modeled bond duration/coupon/indexation/rebalancing/FX; distinguish US inflation indexation and Japanese living-expense CPI; no yield-as-return or ETF splice |

For all seven: pin publisher/original acquisition, canonical transformation and independent numerical QA, provenance/vintage, private rights review, publication separately. No source fallback is implicit. Data acquisition and integration remain separate.

## Local recovery

Recovered two exact Library CSVs; independently checked byte sizes/SHA-256, finite values, unique series/frequency/measure/period keys. Metadata only, no values copied to repository.

| File | Rows | Bytes | SHA256 | Classification |
|---|---:|---:|---|---|
| Foreign_Bond_delta39_59_reference.csv | 59 | 13440 | e88879196d4dddb09fb4f141d46808a682f2bd8f590d937cb079b00d233796d9 | 11 ex-US annual, 20 US Agg sparse levels, 14 annual US Agg, 14 annual short government/credit |
| JPY_short_assets_delta22_112_reference.csv | 112 | 22180 | 8b53bb0f82e6ab42e77e6bbe40eb947f297f778927309ddd63de814202d8ae55 | 72 NAV measure rows across 36 months, 35 PFA rows across 7 months/five series, 5 GPIF quarter/year rows |

Receipt blobs 6a585096bf4a8820b2cac94f980d6ca6ae2f1748, 876ec1963f6f61944da4cf751a6336c6603d3547. Three named candidate files (Curvo 1345 rows, Swinkels 6703 rows, TIP/VNQ 533 levels) were not recovered in this search; their receipt counts are not local-file verification. Eleven receipt-matched private CSV files cumulatively, 4844 rows, NOT distinct target observations.

## Separate newer US bond candidate (unmatched acquisition receipt)

Recovered from Library: US_AGG_delta61_SEC_339_research_20261202.csv, 24079 bytes, SHA256 computed 5c50aa37e3b091bb843bde5fc9aeff52ea4a985f626350689b5b5f56ff9a96c8; audit US_AGG_delta61_annual_audit_20261202.csv, 1192 bytes, SHA256 d7066275765c8f605e79deb0157b03fd1640e0c31f816ff4324fd9dc69caa38b. This is a newer Library candidate, not pinned in inspected delta40 acquisition branch. Local CSV check: 339 unique contiguous months 1996-10..2024-12, finite numeric returns; all 198 overlapping months identical to earlier receipt-matched file; 141 additional month keys. Independently compounded each of the 29 annual/partial-period audit rows and checked rounding interval overlap using ±0.005 percentage point on reported monthly and period return; 29/29 overlap and compound agreement within 0.000001 pp. This does not certify issuer original or resolve historical 2015 factsheet conflict by itself.

Conditional date-only count: 339 USD return months -> 220/100/0 ten/twenty/thirty-year windows. With reported locked H10 FX dates (both current and prior month) 2000-02..2024-12 -> 299 months, 180/60/0 windows. With the prior four other asset calendars, all-five common 2010-01..2024-12 -> 180 months, 61 ten-year windows; reported CPI through 2026-09 imposes no further restriction. These figures are exploratory and not replacements for the existing pinned 43-window result. No official receipt hash, actual FX/CPI values, source rights or admission. Keep both versions separate.

## Priority

1. Obtain independently pinned delta61 receipt/source records and validate the new US bond series; reconcile with data team's updated inventory without changing the source lock.
2. Resolve FX/CPI private original/canonical artifact availability; use existing owner-restored evidence only through authorized local process.
3. Seek exact MSCI ACWI/EM source series, not substitute mirrors; complete the model/universe decisions for remaining five assets before writing adapters.
4. Keep all execution/publication flags false. No real-data simulation, raw values uploaded, production change, workflow or source-lock change.
