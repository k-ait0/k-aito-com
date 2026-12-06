-- Disposable synthetic rehearsal only. Transactional deletion outbox.
BEGIN;
DO $$ BEGIN
 IF current_database()<>'a05_d270_ci' THEN
  RAISE EXCEPTION 'Disposable CI database required';
 END IF;
END $$;
CREATE TABLE a05_analytics.ci_deletion_outbox (
 submission_id uuid PRIMARY KEY,
 idempotency_key uuid NOT NULL UNIQUE,
 deleted_at timestamptz NOT NULL,
 CHECK (submission_id<>idempotency_key)
);
REVOKE ALL ON a05_analytics.ci_deletion_outbox FROM PUBLIC;
CREATE FUNCTION a05_analytics.ci_record_deletion() RETURNS trigger
LANGUAGE plpgsql SET search_path=pg_catalog AS $$
BEGIN
 IF NEW.state<>'DELETED' THEN RETURN NEW; END IF;
 IF TG_OP='UPDATE' THEN
  IF OLD.state='DELETED' THEN
   IF NEW IS DISTINCT FROM OLD THEN RAISE EXCEPTION 'Cleared receipt is immutable'; END IF;
   RETURN NEW;
  END IF;
 END IF;
 -- No original answer, digest, deletion secret, IP, or other metadata.
 INSERT INTO a05_analytics.ci_deletion_outbox(submission_id,idempotency_key,deleted_at)
 VALUES(NEW.submission_id,NEW.idempotency_key,NEW.deleted_at);
 RETURN NEW;
END $$;
CREATE TRIGGER ci_record_deletion AFTER INSERT OR UPDATE
 ON a05_analytics.d267_synthetic_receipts
 FOR EACH ROW EXECUTE FUNCTION a05_analytics.ci_record_deletion();
COMMIT;
