# A05 reporting role separation draft (2026-12-02)

Disposable PostgreSQL only. This is not real identity management, authentication, MFA or production authorization.
- Reviewer: three version-scoped aggregate views (question, legacy type, Style B card).
- Security auditor: aggregate audit events only; no metrics or raw audit events.
- Untrusted role: no analytics access. All three roles NOLOGIN, no elevated privileges.
- Synthetic fixtures only; access tests cover denied raw exposures, submissions, receipts, axis and card snapshots, cross-version leakage and denied writes.
- The production service must authenticate administrators, map verified roles server-side, use least-privilege database credentials, and prevent access to GitHub Pages or static publication of real stats. No real identities or credentials are created.
- Small-cell policy, retention terms, backup/restore and deletion workflows require independent design/approval. The views are internal synthetic artifacts, not safe public disclosure.
