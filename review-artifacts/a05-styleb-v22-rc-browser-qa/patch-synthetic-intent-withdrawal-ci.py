#!/usr/bin/env python3
"""Append synthetic-only pre-acceptance withdrawal using the same transaction lock."""
from pathlib import Path
import sys
p=Path(sys.argv[1])/"scripts/a05-d270-classifier-db.mjs"
s=p.read_text()
assert s.count("export async function d270Accept(pool,payload,now,verifyIntentUnderLock=null)")==1
assert "export async function revokeSyntheticIntent(" not in s
p.write_text(s+'''
// Only called by the verified synthetic intent adapter; the guard is rechecked under lock.
export async function revokeSyntheticIntent(pool,ids,commitment,verifyUnderLock){
 ciOnly();
 if(!uuid.test(ids.submissionId)||!uuid.test(ids.idempotencyKey)||!(/^[a-f0-9]{64}$/).test(commitment)||typeof verifyUnderLock!=="function")return false;
 return transaction(pool,async db=>{
  if(verifyUnderLock()!==true)return false;
  const r=await db.query("SELECT r.submission_id,r.idempotency_key,r.state,r.deletion_token_sha256,s.questionnaire_version FROM a05_analytics.d267_synthetic_receipts r LEFT JOIN a05_analytics.assessment_submissions s USING(submission_id) WHERE r.submission_id=$1 OR r.idempotency_key=$2 FOR UPDATE OF r",[ids.submissionId,ids.idempotencyKey]);
  if(r.rowCount===0){
   await db.query("INSERT INTO a05_analytics.d267_synthetic_receipts (submission_id,idempotency_key,state,deleted_at) VALUES($1,$2,'DELETED',now())",[ids.submissionId,ids.idempotencyKey]);
   await audit(db,"anonymous","DELETE_COMPLETED","OK",0);
   return true;
  }
  const row=r.rows[0];
  if(r.rowCount!==1||row.submission_id!==ids.submissionId||row.idempotency_key!==ids.idempotencyKey)return false;
  if(row.state==="DELETED")return row.questionnaire_version===null;
  if(row.questionnaire_version!==D270_QUESTIONNAIRE||!same(row.deletion_token_sha256,commitment))return false;
  await db.query("DELETE FROM a05_analytics.assessment_submissions WHERE submission_id=$1",[ids.submissionId]);
  await db.query("UPDATE a05_analytics.d267_synthetic_receipts SET state='DELETED',deleted_at=now(),payload_sha256=NULL,deletion_token_sha256=NULL WHERE submission_id=$1",[ids.submissionId]);
  await rebuild(db);
  await audit(db,"anonymous","DELETE_COMPLETED","OK",1);
  return true;
 });
}
''')
print("PASS synthetic pre-acceptance withdrawal transaction assembled")
