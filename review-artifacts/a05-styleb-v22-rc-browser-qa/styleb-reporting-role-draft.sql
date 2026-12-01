-- Disposable CI only. NOLOGIN roles, not production identity provisioning.
BEGIN;
CREATE ROLE a05_ci_metrics_reviewer NOLOGIN NOINHERIT;
CREATE ROLE a05_ci_security_auditor NOLOGIN NOINHERIT;
CREATE ROLE a05_ci_untrusted NOLOGIN NOINHERIT;
CREATE SCHEMA a05_ci_reporting;
REVOKE ALL ON SCHEMA a05_ci_reporting FROM PUBLIC;
CREATE VIEW a05_ci_reporting.question_daily AS
SELECT day_jst,questionnaire_version,question_id,question_revision,phase,shown_count,c1,c2,c3,c4,c5,c6,c7,
 skip_unknown,skip_not_applicable,yn_yes,yn_no,yn_unsure,not_answered
FROM a05_analytics.daily_question_counts
WHERE questionnaire_version='D270_SYNTHETIC_REAL_A05_CI';
CREATE VIEW a05_ci_reporting.type_daily AS
SELECT day_jst,questionnaire_version,phase,classification_version,type_bucket,source_bucket,n
FROM a05_analytics.daily_type_counts
WHERE questionnaire_version='D270_SYNTHETIC_REAL_A05_CI';
CREATE VIEW a05_ci_reporting.styleb_daily AS
SELECT (s.received_at AT TIME ZONE 'Asia/Tokyo')::date AS day_jst,
 s.questionnaire_version,p.policy_version,p.state,p.motif_slot,p.color_code,count(*) AS n
FROM a05_analytics.styleb_snapshots p
JOIN a05_analytics.assessment_submissions s USING(submission_id)
WHERE s.questionnaire_version='D270_SYNTHETIC_REAL_A05_CI' AND p.policy_version='STYLEB_V22_RC_1'
GROUP BY 1,2,3,4,5,6;
CREATE VIEW a05_ci_reporting.audit_counts AS
SELECT actor_role,action,outcome,count(*) AS n
FROM a05_analytics.d267_synthetic_audit GROUP BY 1,2,3;
REVOKE ALL ON ALL TABLES IN SCHEMA a05_ci_reporting FROM PUBLIC;
GRANT USAGE ON SCHEMA a05_ci_reporting TO a05_ci_metrics_reviewer,a05_ci_security_auditor;
GRANT SELECT ON a05_ci_reporting.question_daily,a05_ci_reporting.type_daily,a05_ci_reporting.styleb_daily TO a05_ci_metrics_reviewer;
GRANT SELECT ON a05_ci_reporting.audit_counts TO a05_ci_security_auditor;
COMMIT;
