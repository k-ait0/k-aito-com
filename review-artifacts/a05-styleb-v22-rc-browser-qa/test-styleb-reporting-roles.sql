-- This suite runs after the 65 -> 64 synthetic transaction test.
BEGIN;
-- Create one unrelated version fixture, ensure it is not visible to reviewer.
INSERT INTO a05_analytics.daily_type_counts
(day_jst,questionnaire_version,phase,classification_version,type_bucket,source_bucket,n)
VALUES (current_date,'D267_SYNTHETIC_CI','BASE_30','CI_OTHER','T01','BASE_30',999);
SET LOCAL ROLE a05_ci_metrics_reviewer;
DO $$
BEGIN
 IF (SELECT sum(n) FROM a05_ci_reporting.styleb_daily) IS DISTINCT FROM 64::numeric THEN RAISE EXCEPTION 'styleb totals incorrect'; END IF;
 IF (SELECT sum(n) FROM a05_ci_reporting.type_daily WHERE phase='BASE_30') IS DISTINCT FROM 64::numeric THEN RAISE EXCEPTION 'type leakage'; END IF;
 IF (SELECT sum(shown_count) FROM a05_ci_reporting.question_daily WHERE phase='CORE') IS DISTINCT FROM 1920::numeric THEN RAISE EXCEPTION 'question totals incorrect'; END IF;
 BEGIN PERFORM count(*) FROM a05_analytics.question_exposures; RAISE EXCEPTION 'raw responses visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM count(*) FROM a05_analytics.assessment_submissions; RAISE EXCEPTION 'submissions visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM count(*) FROM a05_analytics.d267_synthetic_receipts; RAISE EXCEPTION 'receipts visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM count(*) FROM a05_analytics.axis_snapshots; RAISE EXCEPTION 'individual scores visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM count(*) FROM a05_analytics.styleb_snapshots; RAISE EXCEPTION 'individual card results visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM count(*) FROM a05_ci_reporting.audit_counts; RAISE EXCEPTION 'audit visible to reviewer'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN DELETE FROM a05_analytics.assessment_submissions; RAISE EXCEPTION 'raw deletion possible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN UPDATE a05_ci_reporting.question_daily SET shown_count=0; RAISE EXCEPTION 'aggregate write possible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 RAISE NOTICE 'PASS reviewer aggregates only, cross-version isolation, raw and receipt denial, read-only';
END $$;
RESET ROLE;
SET LOCAL ROLE a05_ci_security_auditor;
DO $$
BEGIN
 IF (SELECT count(*) FROM a05_ci_reporting.audit_counts)=0 THEN RAISE EXCEPTION 'audit empty'; END IF;
 BEGIN PERFORM count(*) FROM a05_ci_reporting.styleb_daily; RAISE EXCEPTION 'metrics visible to auditor'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM count(*) FROM a05_analytics.d267_synthetic_audit; RAISE EXCEPTION 'raw audit visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 RAISE NOTICE 'PASS auditor aggregate-only and separated from reviewer';
END $$;
RESET ROLE;
SET LOCAL ROLE a05_ci_untrusted;
DO $$
BEGIN
 BEGIN PERFORM count(*) FROM a05_ci_reporting.styleb_daily; RAISE EXCEPTION 'anonymous view visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN PERFORM count(*) FROM a05_analytics.assessment_submissions; RAISE EXCEPTION 'anonymous raw visible'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 RAISE NOTICE 'PASS untrusted role denied';
END $$;
RESET ROLE;
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname IN ('a05_ci_metrics_reviewer','a05_ci_security_auditor','a05_ci_untrusted') AND (rolcanlogin OR rolsuper OR rolcreaterole OR rolcreatedb OR rolbypassrls)) THEN RAISE EXCEPTION 'unsafe test roles'; END IF;
 IF (SELECT count(*) FROM a05_analytics.assessment_submissions)<>64 THEN RAISE EXCEPTION 'underlying rows changed'; END IF;
 RAISE NOTICE 'PASS no-login roles, no privilege escalation, underlying submissions intact';
END $$;
ROLLBACK;
