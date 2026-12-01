-- Draft only: additive Style B presentation snapshot, NOT a production migration.
-- Apply to disposable D261/D264 schema; legacy type_id remains T01..T16.
BEGIN;
CREATE TABLE a05_analytics.styleb_policy_versions (
  policy_version text PRIMARY KEY,
  rc_sha256 char(64) NOT NULL CHECK (rc_sha256 ~ '^[a-f0-9]{64}$'),
  strength_threshold numeric NOT NULL CHECK (strength_threshold > 0 AND strength_threshold <= 1),
  color_policy text NOT NULL CHECK (color_policy='P1'),
  e_role text NOT NULL CHECK (e_role='NONSCORING')
);
INSERT INTO a05_analytics.styleb_policy_versions VALUES
 ('STYLEB_V22_RC_1','28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3',0.4,'P1','NONSCORING');
CREATE TABLE a05_analytics.styleb_snapshots (
  submission_id uuid NOT NULL REFERENCES a05_analytics.assessment_submissions(submission_id) ON DELETE CASCADE,
  policy_version text NOT NULL REFERENCES a05_analytics.styleb_policy_versions(policy_version),
  state text NOT NULL CHECK (state IN ('RESEARCH_PREVIEW','WITHHELD')),
  motif_slot text,
  color_code text,
  PRIMARY KEY (submission_id,policy_version),
  CONSTRAINT styleb_shape CHECK (
    (state='RESEARCH_PREVIEW' AND motif_slot IS NOT NULL AND motif_slot ~ '^(SA|SC|CA|CC)-[01][01]$' AND color_code IS NOT NULL AND color_code IN ('R','B','Y','G'))
    OR (state='WITHHELD' AND motif_slot IS NULL AND color_code IS NULL)
  )
);
-- A projection is an independent server-computed result, not a replacement for
-- legacy BASE_30 / FINAL_AFTER_YN snapshots. No human response ingestion.
-- Read-only aggregate view recomputes on deletion; do not publish this view.
CREATE VIEW a05_analytics.styleb_distribution_metrics AS
WITH counts AS (
 SELECT s.questionnaire_version,p.policy_version,p.state,p.motif_slot,p.color_code,count(*) AS n
 FROM a05_analytics.styleb_snapshots p
 JOIN a05_analytics.assessment_submissions s USING(submission_id)
 GROUP BY 1,2,3,4,5
), totals AS (
 SELECT questionnaire_version,policy_version,sum(n) AS all_projected_n,
 coalesce(sum(n) FILTER (WHERE state='RESEARCH_PREVIEW'),0) AS shown_n
 FROM counts GROUP BY 1,2
)
SELECT c.*,t.all_projected_n,t.shown_n,
 c.n::numeric / NULLIF(t.all_projected_n,0) AS share_of_projected,
 CASE WHEN c.state='RESEARCH_PREVIEW' THEN c.n::numeric / NULLIF(t.shown_n,0) ELSE NULL END AS share_among_shown
FROM counts c JOIN totals t USING(questionnaire_version,policy_version);
REVOKE ALL ON a05_analytics.styleb_policy_versions,a05_analytics.styleb_snapshots,a05_analytics.styleb_distribution_metrics FROM PUBLIC;
COMMIT;
