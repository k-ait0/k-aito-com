# Style B v2.2 RC — technical acceptance record (2026-12-01 JST)

## Exact candidate
- Deployment candidate branch: review/a05-styleb-v22-rc-deploy-candidate
- Commit: ad04d795128bfd23c52fc9337397b103a04b6638
- HTML: preview/a05-styleb-v22-rc/index.html
- Size: 6,980,380 bytes
- SHA-256: 28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3
- Git blob: 4f80c0737b36f7cb257965af02d7024cfceb7d89

## Browser acceptance
Final CI: https://github.com/k-ait0/k-aito-com/actions/runs/46473043016
Workflow commit ff76cb9a28290234ca345ade41efe6de239f3632. Both job logs confirmed 28/28, total 56/56. Ubuntu 24.04, Node 22, Playwright 1.57.0.
- 16 motif cases per engine, each with image decode and one assigned P1 color (not all 64 motif/color pairs).
- Midpoint and provisional Y/N card withheld; two skip reasons; keyboard focus and tabs; 4 viewport sizes × 2 root font sizes; unexpected network/page errors.
- Prior runs: 46470580413 unsupported Ubuntu 26.04; 46471718281 54/56; 46472307269 55/56. Test synchronization was corrected; candidate HTML unchanged. Rapid-input race outside tested sequence is not excluded.

## Deployment boundary
Compared gh-pages 170f373a9d9f4ca4bd0b0b14d6bf63555074a3dc with candidate: one added HTML, no other changes, 1 ahead / 0 behind. QA workflow and transport parts are not in the candidate diff.
Technical gate for isolated preview preparation: PASS.
Preview deployment remains subject to explicit user approval. Recheck base head and diff before deployment. Verify HTTPS 200, content type, exact SHA-256, existing preview preservation and actual smartphone operation. No production launch, data collection or psychometric validity claim. WebKit emulation is not actual iOS Safari/VoiceOver. No publication performed.
