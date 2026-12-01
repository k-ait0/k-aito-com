-- Synthetic fixture only. Entire test rolled back.
BEGIN;
INSERT INTO a05_analytics.questionnaire_versions
(questionnaire_version,question_bank_version,scoring_version,classifier_version,ui_version,version_source_commit)
VALUES ('STYLEB_SQL_QA','FAKE','FAKE','FAKE','FAKE',repeat('a',40)),('LEGACY_SQL_QA','FAKE','FAKE','FAKE','FAKE',repeat('b',40));
INSERT INTO a05_analytics.assessment_submissions
(submission_id,idempotency_key,questionnaire_version,manifest_variant,consent_at,consent_policy_version,completion_status)
SELECT ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,
 ('10000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,
 CASE WHEN i<=65 THEN 'STYLEB_SQL_QA' ELSE 'LEGACY_SQL_QA' END,
 'SYNTHETIC',now(),'FAKE','CORE_COMPLETE' FROM generate_series(1,66) i;
INSERT INTO a05_analytics.classification_snapshots
(submission_id,phase,classification_version,outcome,type_id,candidate_count,yn_supplemented_axes)
SELECT submission_id,'BASE_30','FAKE','SINGLE_PROVISIONAL','T01',1,0
FROM a05_analytics.assessment_submissions WHERE questionnaire_version IN ('STYLEB_SQL_QA','LEGACY_SQL_QA');
WITH combos AS (
 SELECT row_number() OVER (ORDER BY m,a,b,c) AS i,m||'-'||a||b AS motif,c AS color
 FROM unnest(ARRAY['SA','SC','CA','CC']) m CROSS JOIN unnest(ARRAY['0','1']) a
 CROSS JOIN unnest(ARRAY['0','1']) b CROSS JOIN unnest(ARRAY['R','B','Y','G']) c
)
INSERT INTO a05_analytics.styleb_snapshots
SELECT ('00000000-0000-4000-8000-'||lpad(i::text,12,'0'))::uuid,'STYLEB_V22_RC_1','RESEARCH_PREVIEW',motif,color FROM combos;
INSERT INTO a05_analytics.styleb_snapshots VALUES
 ('00000000-0000-4000-8000-000000000065','STYLEB_V22_RC_1','WITHHELD',NULL,NULL);
DO $$
DECLARE v record;
BEGIN
 SELECT sum(n) AS n,max(all_projected_n) AS total,max(shown_n) AS shown,
 sum(share_of_projected) AS share,sum(share_among_shown) AS among INTO v
 FROM a05_analytics.styleb_distribution_metrics WHERE questionnaire_version='STYLEB_SQL_QA';
 IF v.n<>65 OR v.total<>65 OR v.shown<>64 OR abs(v.share-1)>1e-10 OR abs(v.among-1)>1e-10 THEN RAISE EXCEPTION 'denominator mismatch'; END IF;
 IF (SELECT count(*) FROM a05_analytics.styleb_distribution_metrics WHERE questionnaire_version='LEGACY_SQL_QA')<>0 THEN RAISE EXCEPTION 'legacy leakage'; END IF;
 IF (SELECT count(*) FROM a05_analytics.classification_snapshots WHERE classification_version='FAKE' AND type_id='T01')<>66 THEN RAISE EXCEPTION 'legacy snapshot modified'; END IF;
 BEGIN
 UPDATE a05_analytics.styleb_snapshots SET motif_slot=NULL WHERE state='RESEARCH_PREVIEW';
 RAISE EXCEPTION 'missing slot accepted'; EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
 UPDATE a05_analytics.styleb_snapshots SET color_code='R' WHERE state='WITHHELD';
 RAISE EXCEPTION 'withheld color accepted'; EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
 UPDATE a05_analytics.styleb_snapshots SET motif_slot='T01' WHERE state='RESEARCH_PREVIEW';
 RAISE EXCEPTION 'legacy type as motif accepted'; EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
 UPDATE a05_analytics.styleb_snapshots SET color_code='X' WHERE state='RESEARCH_PREVIEW';
 RAISE EXCEPTION 'bad color accepted'; EXCEPTION WHEN check_violation THEN NULL; END;
 DELETE FROM a05_analytics.assessment_submissions WHERE submission_id='00000000-0000-4000-8000-000000000001';
 IF (SELECT sum(n) FROM a05_analytics.styleb_distribution_metrics WHERE questionnaire_version='STYLEB_SQL_QA')<>64 THEN RAISE EXCEPTION 'deletion aggregate stale'; END IF;
 RAISE NOTICE 'PASS 64 motif/color combinations, withheld, both denominators, legacy separation, invalid shape rejection, cascade deletion';
END $$;
ROLLBACK;
