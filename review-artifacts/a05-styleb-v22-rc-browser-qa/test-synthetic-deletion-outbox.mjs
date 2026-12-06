import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import pg from 'pg';
import {drawResearchHoldFilteredManifest} from './a05-d224-hold-filtered-sampler.mjs';
import {d270Delete,expireStylebSynthetic,D270_MARKER,D270_QUESTIONNAIRE,D270_CONSENT} from './a05-d270-classifier-db.mjs';
import {createSyntheticIntentIntake} from './synthetic-intent-intake.mjs';
const pool=new pg.Pool({max:4});
const secret=randomBytes(32).toString('hex');
const now=new Date(),api=createSyntheticIntentIntake({pool,key:randomBytes(32),clock:()=>now});
const body={sandboxOnly:D270_MARKER,questionnaireVersion:D270_QUESTIONNAIRE,manifestIndex:0,consent:{consented:true,policyVersion:D270_CONSENT,consentAt:new Date(now.getTime()-1000).toISOString()},exposures:drawResearchHoldFilteredManifest('D219-simple-000').questions.map(q=>({questionId:q.id,revision:1,phase:'CORE',responseCode:'SCALE_7',scaleValue:7})),deletionCommitment:createHash('sha256').update(secret).digest('hex')};
const issue=()=>{const i=api.issue(body);return {token:i.token,payload:{...body,submissionId:i.submissionId,idempotencyKey:i.idempotencyKey}}};
const q=async(s,p=[]) => (await pool.query(s,p)).rows;
const tableRows=async table=>q('SELECT row_to_json(t)::text AS row FROM a05_analytics.'+table+' t ORDER BY 1');
const journal=()=>tableRows('ci_deletion_outbox');
const assertExact=async()=>{
 const deleted=await q("SELECT submission_id,idempotency_key,to_char(deleted_at AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS.US') AS deleted_at FROM a05_analytics.d267_synthetic_receipts WHERE state='DELETED' ORDER BY submission_id");
 const out=await q("SELECT submission_id,idempotency_key,to_char(deleted_at AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS.US') AS deleted_at FROM a05_analytics.ci_deletion_outbox ORDER BY submission_id");
 assert.deepEqual(out,deleted);
 return out.length;
};
try{
 const start=await assertExact();assert.ok(start>=12);
 const early=issue();
 assert.equal(await api.withdraw({token:early.token,deletionSecret:secret}),true);
 assert.equal(await api.withdraw({token:early.token,deletionSecret:secret}),true);
 assert.equal((await api.accept(early)).status,409);
 assert.equal(await assertExact(),start+1);
 const ordinary=issue();assert.equal((await api.accept(ordinary)).status,201);
 const before=await journal();
 const snapshot={};
 for(const table of ['assessment_submissions','question_exposures','classification_snapshots','axis_snapshots','styleb_snapshots','daily_question_counts','daily_type_counts','d267_synthetic_receipts'])snapshot[table]=await tableRows(table);
 // Simulate outbox write failure. The withdrawal transaction must roll back,
 // including raw and derived rows and cleared receipt.
 await pool.query("CREATE FUNCTION a05_analytics.ci_fail_outbox() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'CI outbox failure'; END $$");
 await pool.query("CREATE TRIGGER ci_fail_outbox BEFORE INSERT ON a05_analytics.ci_deletion_outbox FOR EACH ROW EXECUTE FUNCTION a05_analytics.ci_fail_outbox()");
 try{
  await assert.rejects(d270Delete(pool,ordinary.payload.submissionId,secret),/CI outbox failure/);
  const canceled=issue();
  await assert.rejects(api.withdraw({token:canceled.token,deletionSecret:secret}),/CI outbox failure/);
  assert.deepEqual(await journal(),before);
  for(const [table,rows] of Object.entries(snapshot))assert.deepEqual(await tableRows(table),rows,table);
 }finally{
  await pool.query("DROP TRIGGER ci_fail_outbox ON a05_analytics.ci_deletion_outbox");
  await pool.query("DROP FUNCTION a05_analytics.ci_fail_outbox()");
 }
 assert.equal(await d270Delete(pool,ordinary.payload.submissionId,secret),true);
 assert.equal(await assertExact(),start+2);
 const expired=issue();assert.equal((await api.accept(expired)).status,201);
 // Existing surviving fixture is near its cutoff; choose a clock equal to
 // its original rehearsal age rather than asserting an unrelated total.
 await pool.query("UPDATE a05_analytics.assessment_submissions SET received_at=$2,consent_at=$2 WHERE submission_id=$1",[expired.payload.submissionId,new Date(now.getTime()-82*86400000)]);
 assert.ok((await expireStylebSynthetic(pool,now)).expired>=1);
 const found=await q("SELECT submission_id FROM a05_analytics.ci_deletion_outbox WHERE submission_id=$1",[expired.payload.submissionId]);assert.equal(found.length,1);
 const total=await assertExact();assert.ok(total>=start+3);
 assert.deepEqual((await q("SELECT column_name FROM information_schema.columns WHERE table_schema='a05_analytics' AND table_name='ci_deletion_outbox' ORDER BY ordinal_position")).map(x=>x.column_name),['submission_id','idempotency_key','deleted_at']);
 console.log('PASS transactional outbox exact tombstone correspondence, minimal three columns, pre-acceptance/retry/expiry, forced outbox failure rolls back all eight tables');
}finally{await pool.end()}
