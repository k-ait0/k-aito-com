#!/usr/bin/env bash
# Disposable synthetic CI only, never upload the database dump.
set -euo pipefail
test "$A05_D270_SANDBOX_MODE" = synthetic-ephemeral-ci
test "$PGHOST" = 127.0.0.1
test "$PGDATABASE" = a05_d270_ci
test -n "$PG_CONTAINER"
work=$(mktemp -d)
chmod 700 "$work"
trap 'rm -rf "$work"; dropdb --if-exists a05_styleb_restore_ci >/dev/null 2>&1 || true' EXIT
psql -v ON_ERROR_STOP=1 -f "$1/styleb-reporting-role-draft.sql"
# Backup was taken AFTER the transaction and retention deletion tests.
docker exec "$PG_CONTAINER" pg_dump -U ci -d a05_d270_ci -Fc > "$work/synthetic.dump"
test -s "$work/synthetic.dump"
createdb a05_styleb_restore_ci
docker exec -i "$PG_CONTAINER" pg_restore -U ci -d a05_styleb_restore_ci --exit-on-error < "$work/synthetic.dump"
# Compare all actual rows without emitting identifiers or answer contents.
for table in question_versions questionnaire_versions assessment_submissions question_exposures classification_snapshots axis_snapshots daily_question_counts daily_type_counts question_review_queue d267_synthetic_receipts d267_synthetic_audit styleb_policy_versions styleb_snapshots; do
  sql="SELECT count(*),md5(coalesce(string_agg(row_to_json(t)::text,E'\\n' ORDER BY row_to_json(t)::text),'')) FROM a05_analytics.$table t"
  a=$(psql -X -At -v ON_ERROR_STOP=1 -d a05_d270_ci -c "$sql")
  b=$(psql -X -At -v ON_ERROR_STOP=1 -d a05_styleb_restore_ci -c "$sql")
  test "$a" = "$b"
  echo "PASS restored exact rows: $table"
done
psql -X -v ON_ERROR_STOP=1 -d a05_styleb_restore_ci <<'SQL'
DO $$
BEGIN
 IF (SELECT count(*) FROM a05_analytics.assessment_submissions WHERE questionnaire_version='D270_SYNTHETIC_REAL_A05_CI')<>62 THEN RAISE EXCEPTION 'restored submissions mismatch'; END IF;
 IF (SELECT count(*) FROM a05_analytics.styleb_snapshots)<>62 THEN RAISE EXCEPTION 'restored projection mismatch'; END IF;
 IF (SELECT count(*) FROM a05_analytics.classification_snapshots)<>124 THEN RAISE EXCEPTION 'restored classification mismatch'; END IF;
 IF (SELECT sum(shown_count) FROM a05_analytics.daily_question_counts WHERE questionnaire_version='D270_SYNTHETIC_REAL_A05_CI' AND phase='CORE')<>1860 THEN RAISE EXCEPTION 'restored exposure mismatch'; END IF;
 IF EXISTS(SELECT 1 FROM a05_analytics.d267_synthetic_receipts r JOIN a05_analytics.assessment_submissions s USING(submission_id) WHERE r.state='DELETED') THEN RAISE EXCEPTION 'deleted receipt resurrected'; END IF;
 RAISE NOTICE 'PASS post-deletion backup restores 62 submissions, 124 classifications, 1860 core exposures';
END $$;
SET ROLE a05_ci_metrics_reviewer;
DO $$
BEGIN
 IF (SELECT sum(n) FROM a05_ci_reporting.styleb_daily)<>62 THEN RAISE EXCEPTION 'reviewer totals incorrect'; END IF;
 BEGIN PERFORM count(*) FROM a05_analytics.question_exposures; RAISE EXCEPTION 'raw responses visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM count(*) FROM a05_analytics.d267_synthetic_receipts; RAISE EXCEPTION 'receipt visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 RAISE NOTICE 'PASS restored reviewer grants and raw-data denial';
END $$;
RESET ROLE;
SET ROLE a05_ci_untrusted;
DO $$
BEGIN
 BEGIN PERFORM count(*) FROM a05_ci_reporting.styleb_daily; RAISE EXCEPTION 'untrusted access'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 RAISE NOTICE 'PASS restored untrusted role denied';
END $$;
RESET ROLE;
SQL
echo 'PASS disposable backup/restore; no dump artifact retained'
