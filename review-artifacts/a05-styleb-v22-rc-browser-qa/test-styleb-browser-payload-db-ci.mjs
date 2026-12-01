// Submit only browser-generated synthetic fixtures to the disposable CI database.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import pg from 'pg';
import {validateD270Fixture,d270Accept,d270Delete,D270_MARKER,D270_QUESTIONNAIRE,D270_CONSENT} from './a05-d270-classifier-db.mjs';
const input=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(input.synthetic,true);assert.equal(input.records.length,12);
const pool=new pg.Pool({max:2});
try{
 for(const r of input.records){
  const f={sandboxOnly:D270_MARKER,questionnaireVersion:D270_QUESTIONNAIRE,manifestIndex:r.manifestIndex,submissionId:randomUUID(),idempotencyKey:randomUUID(),consent:{consented:true,policyVersion:D270_CONSENT,consentAt:new Date(Date.now()-1000).toISOString()},exposures:r.exposures};
  validateD270Fixture(f);
  const result=await d270Accept(pool,f);assert.equal(result.status,201);
  const rows=(await pool.query("SELECT question_id,phase,response_code,scale_value FROM a05_analytics.question_exposures WHERE submission_id=$1 ORDER BY CASE WHEN phase='CORE' THEN 0 ELSE 1 END,ordinal",[f.submissionId])).rows;
  assert.deepEqual(rows,f.exposures.map(x=>({question_id:x.questionId,phase:x.phase,response_code:x.responseCode,scale_value:x.scaleValue??null})));
  const card=(await pool.query("SELECT state FROM a05_analytics.styleb_snapshots WHERE submission_id=$1",[f.submissionId])).rows[0];assert.equal(card.state,r.state);
  assert.equal(await d270Delete(pool,f.submissionId,result.body.deletionToken),true);
 }
 assert.equal((await pool.query('SELECT count(*)::int AS n FROM a05_analytics.assessment_submissions')).rows[0].n,0);
 console.log('PASS 12 actual browser-driven synthetic payloads stored, matched, deleted; no residual submissions');
}finally{await pool.end()}
