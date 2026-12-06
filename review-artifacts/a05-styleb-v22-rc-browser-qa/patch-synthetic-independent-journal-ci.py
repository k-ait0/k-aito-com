#!/usr/bin/env python3
"""Add synthetic replay of externally checkpointed deletion rows, including missing receipts."""
from pathlib import Path
import sys
p=Path(sys.argv[1])/"scripts/a05-d270-classifier-db.mjs"
s=p.read_text()
assert "export async function replaySyntheticJournalRows(" not in s
p.write_text(s+'''
export async function replaySyntheticJournalRows(pool,rows){
 ciOnly();
 if(!Array.isArray(rows)||rows.some(r=>!r||!uuid.test(r.submission_id)||!uuid.test(r.idempotency_key)||r.submission_id===r.idempotency_key||typeof r.deleted_at!=="string"||!/^\\\\d{4}-\\\\d{2}-\\\\d{2} \\\\d{2}:\\\\d{2}:\\\\d{2}\\\\.\\\\d{6}$/.test(r.deleted_at))||new Set(rows.map(r=>r.submission_id)).size!==rows.length||new Set(rows.map(r=>r.idempotency_key)).size!==rows.length)throw Error("Invalid journal rows");
 return transaction(pool,async db=>{
  if((await db.query("SELECT current_database() AS name")).rows[0].name!=="a05_styleb_journal_restore_ci")throw Error("Separate journal restore database required");
  let affected=0;
  for(const entry of rows){
   const args=[entry.submission_id,entry.idempotency_key,entry.deleted_at];
   const r=await db.query("SELECT r.submission_id,r.idempotency_key,r.state,to_char(r.deleted_at AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS.US') AS deleted_at,s.questionnaire_version FROM a05_analytics.d267_synthetic_receipts r LEFT JOIN a05_analytics.assessment_submissions s USING(submission_id) WHERE r.submission_id=$1 OR r.idempotency_key=$2 FOR UPDATE OF r",args.slice(0,2));
   if(r.rowCount===0){
    await db.query("INSERT INTO a05_analytics.d267_synthetic_receipts(submission_id,idempotency_key,state,created_at,deleted_at) VALUES($1,$2,'DELETED',$3::timestamp AT TIME ZONE 'UTC',$3::timestamp AT TIME ZONE 'UTC')",args);
    affected++;continue;
   }
   const old=r.rows[0];
   if(r.rowCount!==1||old.submission_id!==entry.submission_id||old.idempotency_key!==entry.idempotency_key)throw Error("Journal identity conflict");
   if(old.state==="DELETED"){
    if(old.deleted_at!==entry.deleted_at||old.questionnaire_version!==null)throw Error("Journal deletion conflict");
    continue;
   }
   if(old.questionnaire_version!==D270_QUESTIONNAIRE)throw Error("Journal version conflict");
   await db.query("DELETE FROM a05_analytics.assessment_submissions WHERE submission_id=$1",args.slice(0,1));
   await db.query("UPDATE a05_analytics.d267_synthetic_receipts SET state='DELETED',deleted_at=$3::timestamp AT TIME ZONE 'UTC',payload_sha256=NULL,deletion_token_sha256=NULL WHERE submission_id=$1 AND idempotency_key=$2",args);
   affected++;
  }
  await rebuild(db);
  const actual=(await db.query("SELECT submission_id,idempotency_key,to_char(deleted_at AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS.US') AS deleted_at FROM a05_analytics.ci_deletion_outbox ORDER BY submission_id")).rows;
  const expected=rows.slice().sort((a,b)=>a.submission_id<b.submission_id?-1:a.submission_id>b.submission_id?1:0);
  if(JSON.stringify(actual)!==JSON.stringify(expected))throw Error("Restored outbox mismatch");
  return {affected};
 });
}
''')
print("PASS separate journal replay assembled")
