#!/usr/bin/env python3
"""Compose the already tested client credential and expiry-receipt contracts with restore replay."""
from pathlib import Path
import sys
own=Path(__file__).resolve().parent
root=Path(sys.argv[1])
def replace(s,a,b):
    assert s.count(a)==1,repr(a)
    return s.replace(a,b,1)
replay=(own/"styleb-old-backup-replay-ci.mjs").read_text()
start=replay.index("   if(entry.kind==='WITHDRAWAL'){")
end=replay.index("\n  }\n  await rebuild",start)
replay=replay[:start]+'''   // Both deletion kinds preserve the cleared receipt under the new contract.
   const cleared=await db.query("UPDATE a05_analytics.d267_synthetic_receipts SET state='DELETED',deleted_at=$2,payload_sha256=NULL,deletion_token_sha256=NULL WHERE submission_id=$1 AND state='ACTIVE'",[entry.id,entry.at]);
   if(cleared.rowCount!==1)throw Error('Restore receipt mismatch; abort replay');'''+replay[end:]
db=root/"scripts/a05-d270-classifier-db.mjs"
assert db.read_text().count("export async function expireStylebSynthetic(")==1
with db.open("a") as f:f.write("\n"+replay)
s=(own/"test-styleb-old-backup-replay-ci.mjs").read_text()
s=replace(s,"const f=fixture();const r=await d270Accept(pool,f);assert.equal(r.status,201);records.push({f,token:r.body.deletionToken});","const token=randomBytes(32).toString('hex');const f={...fixture(),deletionCommitment:hash(token)};const r=await d270Accept(pool,f);assert.equal(r.status,201);assert.equal(Object.hasOwn(r.body,'deletionToken'),false);records.push({f,token});")
# Preserve PostgreSQL's full microsecond precision in signed journal entries.
# Do not convert timestamptz through JavaScript Date.
s=replace(s,''' const deleted=(await pool.query('SELECT deleted_at FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1',[ids[0]])).rows[0].deleted_at.toISOString();
 const entries=[{id:ids[0],kind:'WITHDRAWAL',at:deleted},{id:ids[1],kind:'EXPIRY',at:now.toISOString()}];''',r''' const stamps=await pool.query("SELECT submission_id,to_char(deleted_at AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS.US') AS utc_stamp FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=ANY($1::uuid[])",[ids.slice(0,2)]);
 const deletedAt=new Map(stamps.rows.map(r=>[r.submission_id,r.utc_stamp.replace(' ','T')+'Z']));
 assert.equal(deletedAt.size,2);
 for(const at of deletedAt.values())assert.match(at,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/);
 const entries=[{id:ids[0],kind:'WITHDRAWAL',at:deletedAt.get(ids[0])},{id:ids[1],kind:'EXPIRY',at:deletedAt.get(ids[1])}];''')
s=replace(s,"'styleb_snapshots','daily_question_counts','daily_type_counts'","'styleb_snapshots','daily_question_counts','daily_type_counts','d267_synthetic_receipts'")
s=replace(s,''' assert.equal((await restored.query("SELECT count(*)::int AS n FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1",[ids[1]])).rows[0].n,0);''',''' const tombs=await restored.query("SELECT state,payload_sha256,deletion_token_sha256,deleted_at FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=ANY($1::uuid[])",[ids.slice(0,2)]);
 assert.equal(tombs.rowCount,2);
 for(const t of tombs.rows){assert.equal(t.state,'DELETED');assert.equal(t.payload_sha256,null);assert.equal(t.deletion_token_sha256,null);assert.ok(t.deleted_at)}
 for(const {f,token} of records.slice(0,2)){
   const renewed={...f,consent:{...f.consent,consentAt:new Date(Date.now()-500).toISOString()}};
   for(const retry of [renewed,{...renewed,submissionId:randomUUID()},{...renewed,idempotencyKey:randomUUID()}]){
     assert.equal((await d270Accept(restored,retry)).status,409);
   }
   assert.equal(await d270Delete(restored,f.submissionId,token),false);
 }
 assert.equal(await count(restored,'assessment_submissions'),1);
 assert.equal(await count(restored,'styleb_snapshots'),1);
 console.log('PASS recovered withdrawal and expiry receipts both cleared; six replays refused after restore');''')
s=s.replace("exact current rollups, repeat no-op","exact current rollups and receipt rows, repeat no-op")
(root/"scripts/test-styleb-old-backup-replay-ci.mjs").write_text(s)
print("PASS composed restore contract")
