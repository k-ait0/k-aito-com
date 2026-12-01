# A05 release checkpoint — 2026-12-02 JST

## Scope and actual release state
- main = 220c11ff218892bd0bc2de822bd961b95808e21f; gh-pages = ad04d795128bfd23c52fc9337397b103a04b6638. Both unchanged since limited distribution. RC SHA-256 28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3.
- Live limited URL https://k-aito.com/projects/kidp/life-design-lab/a05-styleb-v22/ . noindex/nofollow/noarchive, no collection, no external connections.
- T01–08 resolved under prior approval. T09 candidate 2dd1fb8af6c106b6d31870dcac9307659bba7ee7 is one commit ahead, zero behind main; only docs + one added navigation line. No merge/deploy approval yet. T10/T11 pending. T09 QA 46702187894 (8/8); custom origin 46721278080 (156/156).
## Evidence
All below are completed successful workflows observed via GitHub Actions, not assertions of real operational or psychometric validity.
| Area | Run | Evidence |
|---|---|---|
| Exact RC / server | 46703679570 | 1024 core, 2402 Y/N batches |
| DB projection | 46711008983 | 64 card/color combinations |
| Transactions | 46711425241 | atomic save, rollback, retry, deletion |
| Dashboard | 46712000750 | 24 filter cases |
| DB dashboard | 46712749261 | 65 to 64, aggregate only |
| Consent UX | 46713569102 | 6 browsers/widths, no network |
| DB roles | 46714263435 | restricted views, no raw read/write |
| Retention | 46715430581 | 90-day draft, 64 to 62 |
| Backup after deletion | 46716891536 | 13 tables, permissions |
| Admin token gate | 46717050331 | 14 invalid claims, synthetic identity |
| Admin HTTP | 46717638455 | 8 denied, 8 concurrent |
| Source package | 46718374070 | 24 files, artifact 15525126862 (historical, expires) |
| Docker | 46721278075 | isolated one-shot test |
| Partial Y/N | 46721812506 | 1024 cases |
| Browser to DB | 46722171530 | 12 actual scripted browser fixtures |
| Old backup replay | 46722728544 | 25-file assembly, 3 to 1, signed synthetic replay |
Run URLs: https://github.com/k-ait0/k-aito-com/actions/runs/<run>.
## Remaining work / decisions
A. Site release independent of collection: T09 navigation link merge; T10 maintain noindex and omit sitemap; T11 general research-preview browsing, still no collection. Proposed bundle requires approval, no SEO indexing. Existing beta stays unchanged.
B. Nonpublic hosted staging: existing Railway preview is separate old research service, sleeping, no DB or volume. New separate service/environment, budget cap and data location must be approved. No cloud create/deploy or charges in this checkpoint. CI package is not a hosting server.
C. Before real collection: production ingestion and actual IdP/MFA, least-privilege service credentials, rate limits and ingress/TLS/CSRF, consent version and operator/contact, retention (90 days draft; 24 months aggregate draft not implemented), receipt tombstone expiry/replay, small cells, durable deletion journal, backup encryption/restore and operational controls. Confirm privacy/legal requirements and actual running costs. No real respondents.
D. R07 collection only after separate explicit approval. R08/R09 require adequate real data. R10 tentative criteria no automatic revision. No claim of psychological validity.
## Next executable gate
Recommend A first, separate from paid infrastructure; merge only the one-line navigation candidate and verify live pages and noindex. B requires independent budget/hosting approval. No further speculative CI feature proliferation unless tied to a specified gate. 
