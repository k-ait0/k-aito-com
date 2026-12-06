-- Synthetic maintenance gate; closed by default.
BEGIN;
CREATE TABLE a05_analytics.ci_maintenance_state (
 singleton boolean PRIMARY KEY CHECK(singleton),
 ready boolean NOT NULL DEFAULT false,
 verified_at timestamptz,
 CHECK (NOT ready OR verified_at IS NOT NULL)
);
INSERT INTO a05_analytics.ci_maintenance_state(singleton) VALUES(true);
REVOKE ALL ON a05_analytics.ci_maintenance_state FROM PUBLIC;
COMMIT;
