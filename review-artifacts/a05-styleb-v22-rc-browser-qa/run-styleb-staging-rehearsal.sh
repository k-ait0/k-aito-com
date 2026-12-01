#!/usr/bin/env bash
# Requires an empty disposable PostgreSQL 16 on loopback. Never a persistent DB.
set -euo pipefail
cd "$(dirname "$0")"
test "${A05_D270_SANDBOX_MODE:-}" = synthetic-ephemeral-ci
test "${A05_AUTH_MODE:-}" = synthetic-ci-only
test "${PGHOST:-}" = 127.0.0.1
test "${PGDATABASE:-}" = a05_d270_ci
test "$(psql -X -At -v ON_ERROR_STOP=1 -c "SELECT count(*) FROM pg_namespace WHERE nspname IN ('a05_analytics','a05_ci_reporting')")" = 0
python3 - <<'PY'
import json,hashlib
from pathlib import Path
m=json.loads(Path("manifest.json").read_text())
assert m["scope"]=="SYNTHETIC_ONLY_NO_PRODUCTION"
for name,digest in m["files"].items():
    assert hashlib.sha256(Path(name).read_bytes()).hexdigest()==digest,name
PY
for f in schema_draft_v1.sql d264_integrity_patch_draft.sql d267_ephemeral_api_schema.sql styleb_projection_draft.sql styleb-reporting-role-draft.sql; do
  psql -X -v ON_ERROR_STOP=1 -f "sql/$f"
done
npm install --no-audit --no-fund --no-save --package-lock=false pg@8.16.3 jose@6.1.0
export A05_STYLEB_EXACT_HTML="$PWD/rc/index.html"
node scripts/test-styleb-staging-rehearsal.mjs
