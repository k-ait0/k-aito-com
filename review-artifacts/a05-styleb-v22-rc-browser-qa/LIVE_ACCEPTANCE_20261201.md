# A05 Style B v2.2 RC — live preview acceptance (2026-12-01 JST)

Preview: https://k-ait0.github.io/k-aito-com/preview/a05-styleb-v22-rc/
Approved independent preview deployed at ad04d795128bfd23c52fc9337397b103a04b6638. Observed gh-pages head: ad04d795128bfd23c52fc9337397b103a04b6638.
Original SHA-256: 28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3.

## Verified evidence
- Pages deployment: https://github.com/k-ait0/k-aito-com/actions/runs/46474342256 — success.
- HTTPS original bytes, HTTP 200, text/html, noindex/nofollow and CSP connect-src none; existing D265, D276, Y/N v2.2 a11y previews byte-identical: https://github.com/k-ait0/k-aito-com/actions/runs/46474465065 — success.
- Live E2E: https://github.com/k-ait0/k-aito-com/actions/runs/46474958216 — both job logs confirmed Chromium 78/78, WebKit 78/78, 156/156.
- Per engine: all 16 motifs x 4 P1 colors, 8 viewport/font-size cases, midpoint and provisional Y/N withholding, skip reasons, keyboard/previous/tabs, real browser pointer 30-answer flow and restart, all-midpoint Y/N unsure path capped at 8, no unexpected requests/page errors. The 64 motif/color cases use DOM click dispatch; the 30-answer pointer flow uses Playwright locator clicks.
- Exact deployed response hash verified in browser. No HTML changes in this QA step.

## Human acceptance — remaining
1. On actual smartphone, normal portrait: start, answer, go back and confirm answer retained; complete all 30; inspect artwork and result tabs.
2. Repeat with middle/skip answers; verify optional Y/N and that withheld card is not forced.
3. Check Japanese text, legibility and tap targets; larger text/landscape should allow accessible scrolling, not clipping.
4. Actual iOS Safari/VoiceOver if available. If unavailable, record untested rather than PASS.
5. Final release decision is separate from independent preview approval. No new public navigation, real-answer collection, DB activation or claims of psychometric validity authorized here.

Technical live-preview QA: PASS. Physical-device acceptance: pending. Production release: pending. No actual human answers collected by QA.
