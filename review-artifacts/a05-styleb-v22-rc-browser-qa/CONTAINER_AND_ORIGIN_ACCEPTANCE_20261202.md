# A05 container rehearsal and custom-origin acceptance (2026-12-02)
- Reproducible source package: run 46718374070 success, 24 source files, artifact 15525126862. No cloud deployment.
- Container rehearsal packages exact RC and D270 into a one-shot image. Dependencies installed at image build, runtime joins a PostgreSQL container with network=none and no published port; synthetic guards remain enabled. The source package manifest validates files. This is not a long-running Railway server, no credentials, production data, volume or domain provisioning.
- Public-origin browser acceptance uses already approved limited distribution URL, unchanged HTML and strict HTTP headers; reuses the previous 156-case two-engine test and captures CSP violations. No route or source changes on main.
- Both CI runs pending. Next production gate: explicit hosting/budget, IdP/administrator, data policy decisions; real staging build/deploy not implied by this rehearsal.
