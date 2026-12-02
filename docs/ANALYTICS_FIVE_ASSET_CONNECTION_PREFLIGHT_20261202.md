# Five asset connection preflight — 2026-12-02 JST

Scope: JP_EQUITY, JP_BONDS, REIT, US_EQUITY, US_BONDS. Original source contracts and all private/public admission flags unchanged. This is a connection **preflight**, not an observed execution adapter.

## Implementation

- lib/analytics/private-five-asset-connection-preflight.cjs — Git blob 0c6f78a53eada8962cb1227c1d2eaf0a4b3111c0
- scripts/test-analytics-private-five-asset-connection-preflight.cjs — Git blob 4c90d818600dca75fe294b2b43bd346247a6c830
- Reuses the pinned intake byte gate, existing domestic and USD normalization functions, CPI validator, UI draft validator and coverage preflight. Requires exact draft asset/expense-mode match with the manifest; uses one shared FX input, never a detached per-asset FX input.
- Input is {intake, draft}. For this proposed connection format only, each CANONICAL-role artifact is a UTF-8 JSON object with exact keys {schema:"KAITO_PRIVATE_NORMALIZED_INPUT_V1",series_id,input}. This is a proposed normalized input representation, not a replacement for legacy canonical CSV files or approval to rename candidate reference files. The input object must satisfy the existing domestic/USD/CPI/FX validator contract; USD input excludes the fx field, which is loaded from the manifest-bound FX artifact.
- Incomplete inventories or unsupported assets remain HOLD. Even a complete byte inventory only permits candidate calendar calculation, returning counts and flags, not market/CPI values or executable inputs. Substantive original authentication, independent source-to-canonical parity and use-right reviews remain unverified. A self-declared manifest pin does not establish trust. No new approval authority is created.

## QA

Pinned revision 5c8f2f99b8294718f6692a8d3dce7581da3b6821, 14 actual loaded modules, 24/24 assertions passed in a JS isolate, using a minimal UTF-8/Buffer and SHA-256 compatibility layer (empty/abc SHA-256 known vectors passed). This is not native Node.js crypto or file-system acceptance. The first draft's gap fixture incorrectly expected one 12-month window after dropping the center index level. Corrected test expectation: December 2020 and January 2021 returns are both unavailable, leaving two 11-month blocks, 22 return months and zero 12-month windows. No interpolation or gap bridging was introduced.

The fixture constructs five synthetic assets with 24 months, yields 13 twelve-month candidate windows and reconciles 13 independently ledger-audited Core windows for fixed and CPI-linked expenses in each of two cashflow timings. All Core evaluations use locally constructed synthetic inputs, never arbitrary supplied manifest contents. This covers the shape and calendar path, not observed-source execution. Tests reject tampering, detached FX, asset/expense mismatch, approval injection and invalid horizon. Missing original yields HOLD; CPI previous-month gap removes one start-timing window but not end-timing window.

## Remaining gate

Native Node.js current-branch regression, actual private original recovery and independently approved evidence manifest, substantive source/rights review, approved source-to-normalized parity, then a separate trusted observed-execution adapter and independent actual calculation QA. No real-data connection, observed simulation, main, production, source-lock or workflow changes.
