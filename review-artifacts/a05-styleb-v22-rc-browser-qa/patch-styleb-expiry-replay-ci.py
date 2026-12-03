#!/usr/bin/env python3
"""Temporary CI-only expiry replay variant, not an approved retention policy."""
from pathlib import Path
import hashlib,json,sys
root=Path(sys.argv[1])
db=root/"scripts/a05-d270-classifier-db.mjs"
test=root/"scripts/test-styleb-staging-rehearsal.mjs"
retention=(Path(__file__).resolve().parent/"styleb-retention-ci.mjs").read_text()
a='await db.query("DELETE FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=ANY($1::uuid[])",[ids]);'
assert retention.count(a)==1
retention=retention.replace(a,'''await db.query("UPDATE a05_analytics.d267_synthetic_receipts SET state='DELETED',deleted_at=$2,payload_sha256=NULL,deletion_token_sha256=NULL WHERE submission_id=ANY($1::uuid[]) AND state='ACTIVE'",[ids,now]);''')
db.write_text(db.read_text()+"\n"+retention)
s=test.read_text()
a="import {seedD270Bank,D270_QUESTIONNAIRE,D270_CONSENT,D270_MARKER}"
assert s.count(a)==1
s=s.replace(a,"import {expireStylebSynthetic,seedD270Bank,D270_QUESTIONNAIRE,D270_CONSENT,D270_MARKER}")
a=" console.log('PASS end-to-end synthetic HTTP:"
assert s.count(a)==1
s=s.replace(a,''' // Additional fixture uses new random IDs; no actual respondent data.
 const expired={...fixture,submissionId:randomUUID(),idempotencyKey:randomUUID(),consent:{...fixture.consent,consentAt:new Date(Date.now()-1000).toISOString()}};
 assert.equal((await post(expired)).status,201);
 const expiryClock=new Date(),old=new Date(expiryClock.getTime()-90*86400000-1000);
 await pool.query("UPDATE a05_analytics.assessment_submissions SET received_at=$2,consent_at=$2 WHERE submission_id=$1",[expired.submissionId,old]);
 assert.equal((await expireStylebSynthetic(pool,expiryClock)).expired,1);
 assert.equal((await expireStylebSynthetic(pool,expiryClock)).expired,0);
 const tomb=await pool.query("SELECT state,payload_sha256,deletion_token_sha256,deleted_at FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1",[expired.submissionId]);
 assert.equal(tomb.rowCount,1);assert.equal(tomb.rows[0].state,"DELETED");
 assert.equal(tomb.rows[0].payload_sha256,null);assert.equal(tomb.rows[0].deletion_token_sha256,null);
 assert.ok(tomb.rows[0].deleted_at);
 for(const table of ["assessment_submissions","question_exposures","classification_snapshots","axis_snapshots","styleb_snapshots"]){
  const r=await pool.query("SELECT count(*)::int AS n FROM a05_analytics."+table+" WHERE submission_id=$1",[expired.submissionId]);
  assert.equal(r.rows[0].n,0,table);
 }
 const refreshed={...expired,consent:{...expired.consent,consentAt:new Date(Date.now()-500).toISOString()}};
 assert.equal((await post(expired)).status,409);
 assert.equal((await post(refreshed)).status,409);
 assert.equal((await post({...refreshed,idempotencyKey:randomUUID()})).status,409);
 assert.equal((await post({...refreshed,submissionId:randomUUID()})).status,409);
 assert.equal((await request(path+"/"+expired.submissionId,{method:"DELETE",deletionToken})).status,404);
 const empty=await request(metrics,{bearer:signed});
 assert.equal(empty.status,200);assert.deepEqual(empty.data.cards,[]);assert.deepEqual(empty.data.questions,[]);assert.deepEqual(empty.data.types,[]);
 console.log("PASS expiry removes raw data and aggregate contribution, keeps cleared receipt, blocks four replay variants");
 console.log('PASS end-to-end synthetic HTTP:''')
test.write_text(s)
m=json.loads((root/"manifest.json").read_text())
for p in [db,test]:
 m["files"][str(p.relative_to(root))]=hashlib.sha256(p.read_bytes()).hexdigest()
(root/"manifest.json").write_text(json.dumps(m,indent=2)+"\n")
print("PASS isolated expiry replay contract assembled")
