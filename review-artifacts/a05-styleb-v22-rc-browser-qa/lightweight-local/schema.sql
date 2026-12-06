-- Synthetic SQLite/D1-compatible candidate. No real research data.
CREATE TABLE control (
 singleton INTEGER PRIMARY KEY CHECK(singleton=1),
 generation TEXT NOT NULL, ready INTEGER NOT NULL CHECK(ready IN (0,1)),
 verified_ms INTEGER
);
CREATE TABLE receipts (
 submission_id TEXT PRIMARY KEY,
 idem TEXT NOT NULL UNIQUE,
 state TEXT NOT NULL CHECK(state IN ('ACTIVE','DELETED')),
 received_ms INTEGER,
 deleted_ms INTEGER,
 commitment TEXT,
 digest TEXT,
 answers TEXT,
 CHECK((state='ACTIVE' AND received_ms IS NOT NULL AND deleted_ms IS NULL AND commitment IS NOT NULL AND digest IS NOT NULL AND answers IS NOT NULL)
 OR (state='DELETED' AND deleted_ms IS NOT NULL AND received_ms IS NULL AND commitment IS NULL AND digest IS NULL AND answers IS NULL))
);
CREATE INDEX active_expiry ON receipts(state,received_ms);
CREATE INDEX deleted_expiry ON receipts(state,deleted_ms);
CREATE TABLE daily_counts(day INTEGER PRIMARY KEY,n INTEGER NOT NULL CHECK(n BETWEEN 0 AND 100));
CREATE TRIGGER accepted_count AFTER INSERT ON receipts WHEN NEW.state='ACTIVE'
BEGIN
 INSERT INTO daily_counts(day,n) VALUES(CAST(NEW.received_ms/86400000 AS INTEGER),1)
 ON CONFLICT(day) DO UPDATE SET n=n+1;
END;
