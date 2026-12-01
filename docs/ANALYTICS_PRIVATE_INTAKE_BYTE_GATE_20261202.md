# Private intake byte inventory gate — 2026-12-02

## Scope and results

`lib/analytics/private-intake-byte-gate.cjs` checks local evidence packages before independent source admission. Its registry contract is frozen to registry blob `4868c921233540396d3e21fd77fa1edd70a10926` and intake snapshot blob `8e624bc89c0d30f8153994272ae7bc38d7f94276`. No actual provider evidence or approved manifest was supplied for this implementation.

- Exact module blob `0189387a5391162bca78991f4487e9e0fec485b9`, test blob `e992c189d2269aa10a7e7a0d44e1df6e85fe4a7a`: checked out locally via byte-preserving reconstruction, Git blob SHA verified against repository, Node 22.16.0 ran **18/18 synthetic assertions**.
- Separately, 45 existing test entrypoints from the archived 2026-11-30 GG review source bundle were run locally in Node 22.16.0. Initial 5 failures were missing fixture files in the review ZIP; restored exact current-branch fixture bytes (Git blobs `97036045aad8243382228cec1be7771b1605c2cc` and `089c808ecd5fa4e5b4b83b6dcbedff47d5ec018a`). Re-run **920 tests, 917 pass, 0 fail, 3 skipped**. This is an archive-baseline regression, not the complete current branch Node run. The seven added test files' earlier 180 isolate assertions remain a separate result.
- No GitHub Actions, public site, actual source admission or data redistribution change.

## Handoff contract

The function accepts selected asset IDs, expense mode (FIXED/CPI), original UTF-8 manifest Buffer, expected manifest SHA-256 from a separately controlled review record, and Map of artifact ID to local Buffer. Manifest schema KAITO_PRIVATE_INTAKE_MANIFEST_V1 with registry_blob, snapshot_blob and series array. Each series has series_id/provider_id/series_contract/series_kind/artifacts. Each artifact has artifact_id/role/sha256/bytes. Required roles: ORIGINAL (one or more), CANONICAL, INDEPENDENT_QA, PRIVATE_RIGHTS_REVIEW. A manifest must not contain market values or approval flags. Add FX for the four supported USD return assets; add CPI_JP for CPI-linked expenses. The remaining five asset types lack normalization/admission contracts; they remain unsupported even if bytes are supplied.

The independent QA record must substantiate publisher identity, exact official URLs, acquisition timestamps, original byte fingerprints, return methodology and source-to-canonical numerical parity (including FX/CPI mapping and missing months). Private rights review must identify the actual applicable license/permission, reviewer and scope. Public redistribution authorization is a separate decision. This module validates artifact bytes and inventory ONLY; it neither reads the substantive content of review documents nor authenticates the operator's pin. Store the pin outside the candidate package. Matching bytes cannot enable the engine; all authority/execution flags stay false. Do not relabel the byte inventory as source authentication. An independently approved local admission process still needs to be implemented after trusted evidence is available.

## Next gate

Retrieve actual original/canonical/review artifacts through the separate data acquisition track, not public GitHub. First check their immutable manifest and missing roles; then independently recompute values and inspect rights. Only after that, design the narrowly scoped private adapter connection; no public data distribution or fallback without explicit review. Full latest-branch Node and ordinary URL/CSP browser acceptance remain outstanding.
