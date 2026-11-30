# A05 Style B v2.2 RC — transport staging only

2026-11-30 JST. Review branch based on gh-pages 170f373a9d9f4ca4bd0b0b14d6bf63555074a3dc.
The approved HTML (6,980,380 bytes) could not be sent in one connector request. Its exact UTF-8 content is split into 18 parts; all remote blob SHAs match the local originals. Reconstruct with `python review-artifacts/a05-styleb-v22-rc/assemble.py /path/to/new-output.html` (existing output is refused). The script validates every part, the complete SHA-256 and Git blob SHA. Local reconstruction was tested successfully. No design or logic changes.

This is NOT a deployable Pages commit: it contains transport parts, not the final index.html. Do not merge these staging files into gh-pages. Create a separate deployment commit containing only the reconstructed HTML at preview/a05-styleb-v22-rc/index.html, after checking existing paths and deployment approval. No data collection, no main/gh-pages mutation, no workflows added. Safari/real-device and live HTTPS QA remain pending; research-only classification, not psychometrically validated.
