// Disposable integration test. D270 original is not edited in Git.
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {drawResearchHoldFilteredManifest} from './a05-d224-hold-filtered-sampler.mjs';
import {seedD270Bank,d270Accept,d270Delete,validateD270Fixture,D270_QUESTIONNAIRE,D270_CONSENT,D270_MARKER} from './a05-d270-styleb-ci-copy.mjs';
import {computeStyleBProjection} from './a05-styleb-projection-ci.mjs';
const {Pool}=createRequire(import.meta.url)('pg');
const pool=new Pool({max:4});
const db=async(s,p=[]) => (await pool.query(s,p)).rows;
const report=s=>console.log('PASS '+s);
function fixture(slot,color,mid=false){
 const index=0,form=drawResearchHoldFilteredManifest('D219-simple-000'),counts={A:0,B:0,C:0,D:0,E:0};
 const sign={A:slot[0]==='S'?-1:1,B:slot[1]==='A'?-1:1,C:['R','B'].includes(color)?-1:1,D:['R','Y'].includes(color)?-1:1,E:1};
 const exposures=form.questions.map(q=>{
  const a=q.axis,n=++counts[a],weak=(a==='A'&&slot[3]==='0')||(a==='B'&&slot[4]==='0');
  const v=mid?4:weak?(n<=4?(sign[a]<0?2:6):4):(sign[a]<0?1:7);
  return {questionId:q.id,revision:1,phase:'CORE',responseCode:'SCALE_7',scaleValue:v};
 });
 return {sandboxOnly:D270_MARKER,questionnaireVersion:D270_QUESTIONNAIRE,manifestIndex:index,submissionId:randomUUID(),idempotencyKey:randomUUID(),consent:{consented:true,policyVersion:D270_CONSENT,consentAt:new Date(Date.now()-1000).toISOString()},exposures};
}
const n=async(table)=>Number((await db('SELECT count(*) AS n FROM a05_analytics.'+table))[0].n);
try{
 await seedD270Bank(pool);
 const saved=[];
 for(const group of ['SA','SC','CA','CC'])for(const a of [0,1])for(const b of [0,1])for(const color of ['R','B','Y','G']){
  const slot=group+'-'+a+b,f=fixture(slot,color);
  assert.deepEqual(computeStyleBProjection(validateD270Fixture(f)),{state:'RESEARCH_PREVIEW',slot,color});
  const r=await d270Accept(pool,f);assert.equal(r.status,201);
  const rows=await db('SELECT state,motif_slot,color_code FROM a05_analytics.styleb_snapshots WHERE submission_id=$1',[f.submissionId]);
  assert.deepEqual(rows,[{state:'RESEARCH_PREVIEW',motif_slot:slot,color_code:color}]);
  saved.push({f,token:r.body.deletionToken});
 }
 const mid=fixture('SA-11','R',true);
 assert.deepEqual(computeStyleBProjection(validateD270Fixture(mid)),{state:'WITHHELD',slot:null,color:null});
 const m=await d270Accept(pool,mid);assert.equal(m.status,201);
 assert.equal(await n('styleb_snapshots'),65);assert.equal(await n('assessment_submissions'),65);assert.equal(await n('classification_snapshots'),130);
 const metrics=await db('SELECT * FROM a05_analytics.styleb_distribution_metrics WHERE questionnaire_version=$1',[D270_QUESTIONNAIRE]);
 assert.equal(metrics.length,65);assert.ok(metrics.every(r=>Number(r.all_projected_n)===65&&Number(r.shown_n)===64));
 report('64 exact bridge combinations + withheld persisted atomically with 130 legacy classifications');
 const first=saved[0];const retry=await Promise.all([d270Accept(pool,first.f),d270Accept(pool,first.f)]);
 assert.deepEqual(retry.map(r=>r.status),[200,200]);assert.equal(await n('styleb_snapshots'),65);
 const conflict=structuredClone(first.f);conflict.exposures[0].scaleValue=4;assert.equal((await d270Accept(pool,conflict)).status,409);
 report('concurrent replay does not duplicate projection; conflicting replay rejected');
 const bad=fixture('CC-11','G');
 await pool.query("CREATE FUNCTION a05_analytics.ci_fail_projection() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'CI projection failure'; END $$");
 await pool.query("CREATE TRIGGER ci_fail_projection BEFORE INSERT ON a05_analytics.styleb_snapshots FOR EACH ROW EXECUTE FUNCTION a05_analytics.ci_fail_projection()");
 await assert.rejects(d270Accept(pool,bad),/CI projection failure/);
 await pool.query('DROP TRIGGER ci_fail_projection ON a05_analytics.styleb_snapshots');
 await pool.query('DROP FUNCTION a05_analytics.ci_fail_projection()');
 for(const table of ['assessment_submissions','question_exposures','classification_snapshots','axis_snapshots','styleb_snapshots','d267_synthetic_receipts']){
  assert.equal((await db('SELECT count(*)::int AS n FROM a05_analytics.'+table+' WHERE submission_id=$1',[bad.submissionId]))[0].n,0,table);
 }
 assert.equal(await n('assessment_submissions'),65);
 report('forced projection failure rolls back all submission/receipt/answer/axis/classification writes');
 assert.equal(await d270Delete(pool,first.f.submissionId,first.token),true);
 assert.equal(await n('styleb_snapshots'),64);
 assert.equal(await n('classification_snapshots'),128);
 assert.ok((await db('SELECT * FROM a05_analytics.styleb_distribution_metrics')).every(r=>Number(r.all_projected_n)===64&&Number(r.shown_n)===63));
 report('deletion cascades through both classifications and projection; aggregate recomputed');
 const rejected=fixture('SA-11','R');rejected.sandboxOnly='REAL_HUMAN_INPUT';
 await assert.rejects(d270Accept(pool,rejected),/non-synthetic/);
 report('real/non-synthetic input rejected');
}finally{await pool.end()}
