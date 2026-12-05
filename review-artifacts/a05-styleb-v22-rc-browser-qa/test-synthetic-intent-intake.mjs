import assert from 'node:assert/strict';
import {randomBytes,randomUUID,createHash} from 'node:crypto';
import pg from 'pg';
import {drawResearchHoldFilteredManifest} from './a05-d224-hold-filtered-sampler.mjs';
import {d270Delete,D270_MARKER,D270_QUESTIONNAIRE,D270_CONSENT} from './a05-d270-classifier-db.mjs';
import {createSyntheticIntentIntake} from './synthetic-intent-intake.mjs';
const pool=new pg.Pool({max:4});
let now=new Date();
const api=createSyntheticIntentIntake({pool,key:randomBytes(32),clock:()=>new Date(now)});
const secret=randomBytes(32).toString('hex');
const body={sandboxOnly:D270_MARKER,questionnaireVersion:D270_QUESTIONNAIRE,manifestIndex:0,consent:{consented:true,policyVersion:D270_CONSENT,consentAt:new Date(now.getTime()-1000).toISOString()},exposures:drawResearchHoldFilteredManifest('D219-simple-000').questions.map(q=>({questionId:q.id,revision:1,phase:'CORE',responseCode:'SCALE_7',scaleValue:7})),deletionCommitment:createHash('sha256').update(secret).digest('hex')};
const issue=()=>{const i=api.issue(body);return {token:i.token,payload:{...body,submissionId:i.submissionId,idempotencyKey:i.idempotencyKey},expiresAt:i.expiresAt}};
const count=async()=>Number((await pool.query('SELECT count(*) AS n FROM a05_analytics.assessment_submissions')).rows[0].n);
try{
 const before=await count(),r=issue();
 assert.throws(()=>api.issue({...body,submissionId:randomUUID()}));
 assert.equal((await api.accept({...r,token:''})).status,403);
 for(const change of [{submissionId:randomUUID()},{idempotencyKey:randomUUID()},{deletionCommitment:'a'.repeat(64)},{exposures:body.exposures.map((e,i)=>i===0?{...e,scaleValue:6}:e)},{consent:{...body.consent,consentAt:new Date(now.getTime()-500).toISOString()}}]){
  assert.equal((await api.accept({...r,payload:{...r.payload,...change}})).status,403);
 }
 assert.equal(await count(),before);
 assert.equal((await api.accept(r)).status,201);assert.equal((await api.accept(r)).status,200);assert.equal(await count(),before+1);
 assert.equal(await d270Delete(pool,r.payload.submissionId,secret),true);
 assert.equal((await api.accept(r)).status,409);assert.equal(await count(),before);
 const late=issue();
 now=new Date(late.expiresAt);
 assert.equal((await api.accept(late)).status,403);assert.equal(await count(),before);
 // Deterministic lock-boundary check: advance the trusted clock on third read,
 // after preflight validation and immediately when the DB transaction guard runs.
 now=new Date(late.expiresAt-1);
 let reads=0;const timedKey=randomBytes(32);
 const timed=createSyntheticIntentIntake({pool,key:timedKey,clock:()=>new Date(now.getTime()+(++reads>=4?900000:0))});
 const signed=timed.issue(body);
 const req={token:signed.token,payload:{...body,submissionId:signed.submissionId,idempotencyKey:signed.idempotencyKey}};
 assert.equal((await timed.accept(req)).status,403);assert.equal(reads,4);assert.equal(await count(),before);
 // Reset to a valid synthetic clock for cancellation fixtures.
 now=new Date();
 const cancel=issue();
 assert.equal(await api.withdraw({token:cancel.token,deletionSecret:'0'.repeat(64)}),false);
 assert.equal(await api.withdraw({token:cancel.token,deletionSecret:body.deletionCommitment}),false);
 assert.equal(await api.withdraw({token:cancel.token,deletionSecret:secret}),true);
 assert.equal(await api.withdraw({token:cancel.token,deletionSecret:secret}),true);
 assert.equal((await api.accept(cancel)).status,409);
 assert.equal(await count(),before);
 const first=issue();assert.equal((await api.accept(first)).status,201);
 assert.equal(await api.withdraw({token:first.token,deletionSecret:secret}),true);
 assert.equal((await api.accept(first)).status,409);
 const races=[];
 for(let i=0;i<8;i++){
  const r=issue();
  const accept=()=>api.accept(r),withdraw=()=>api.withdraw({token:r.token,deletionSecret:secret});
  const outcomes=i%2===0?await Promise.all([accept(),withdraw()]):await Promise.all([withdraw(),accept()]);
  const [accepted,withdrawn]=i%2===0?outcomes:outcomes.slice().reverse();
  assert.ok([201,409].includes(accepted.status));assert.equal(withdrawn,true);
  assert.equal((await api.accept(r)).status,409);races.push(r.payload.submissionId);
 }
 const checked=[cancel.payload.submissionId,first.payload.submissionId,...races];
 const tombs=await pool.query('SELECT state,payload_sha256,deletion_token_sha256,deleted_at FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=ANY($1::uuid[])',[checked]);
 assert.equal(tombs.rowCount,10);
 for(const row of tombs.rows){assert.equal(row.state,'DELETED');assert.equal(row.payload_sha256,null);assert.equal(row.deletion_token_sha256,null);assert.ok(row.deleted_at)}
 for(const table of ['assessment_submissions','question_exposures','classification_snapshots','axis_snapshots','styleb_snapshots']){
  const n=await pool.query('SELECT count(*)::int AS n FROM a05_analytics.'+table+' WHERE submission_id=ANY($1::uuid[])',[checked]);assert.equal(n.rows[0].n,0,table);
 }
 assert.equal(await count(),before);
 console.log('PASS pre-acceptance withdrawal, accepted withdrawal, 8 concurrent races, 10 cleared receipts, no raw or derived rows');
 console.log('PASS signed intake: missing/modified intent rejected, one write on retry, withdrawn replay denied, exact expiry and lock-time expiry no write');
}finally{await pool.end()}
