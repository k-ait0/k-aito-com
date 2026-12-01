import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {createRequire} from 'node:module';
import {drawResearchHoldFilteredManifest} from './a05-d224-hold-filtered-sampler.mjs';
import {d269ServerClassify} from './a05-d269-server-reference.mjs';
import {validateD270Fixture,seedD270Bank,d270Accept,D270_MARKER,D270_QUESTIONNAIRE,D270_CONSENT} from './a05-d270-styleb-ci-copy.mjs';
const {Pool}=createRequire(import.meta.url)('pg');
const pool=new Pool({max:2});
function fixture(index){
 const form=drawResearchHoldFilteredManifest('D219-simple-'+String(index).padStart(3,'0'));
 return {sandboxOnly:D270_MARKER,questionnaireVersion:D270_QUESTIONNAIRE,manifestIndex:index,submissionId:randomUUID(),idempotencyKey:randomUUID(),consent:{consented:true,policyVersion:D270_CONSENT,consentAt:new Date(Date.now()-1000).toISOString()},exposures:form.questions.map(q=>({questionId:q.id,revision:1,phase:'CORE',responseCode:'SCALE_7',scaleValue:4}))};
}
const exposure=(q,code)=>({questionId:q.id,revision:1,phase:'YN',responseCode:code});
const classify=(f,responses={})=>d269ServerClassify({manifestIndex:f.manifestIndex,values:Array(30).fill(4),skipKinds:Array(30).fill(null),ynState:{responses,reasons:{}}});
let cases=0;
try{
 for(let i=0;i<128;i++){
  const f=fixture(i),base=classify(f),offer=base.next.questions;
  assert.equal(offer.length,2);
  for(const code of ['YN_YES','YN_NO','YN_UNSURE','NOT_ANSWERED']){
   const r={...f,exposures:[...f.exposures,exposure(offer[0],code)]};
   const expected=code==='NOT_ANSWERED'?{}:{[offer[0].id]:{YN_YES:'YES',YN_NO:'NO',YN_UNSURE:'UNSURE'}[code]};
   const v=validateD270Fixture(r);
   assert.deepEqual(v.latest, classify(f,expected));cases++;
  }
  const partial={...f,exposures:[...f.exposures,exposure(offer[0],'YN_YES'),exposure(offer[1],'NOT_ANSWERED')]};
  const v=validateD270Fixture(partial);assert.deepEqual(v.latest,classify(f,{[offer[0].id]:'YES'}));cases++;
  for(const tail of [[exposure(offer[1],'YN_YES')],[exposure(offer[0],'NOT_ANSWERED'),exposure(offer[1],'YN_YES')],[exposure(offer[0],'YN_YES'),exposure(offer[0],'YN_NO')]]){
   assert.throws(()=>validateD270Fixture({...f,exposures:[...f.exposures,...tail]}),e=>e.status===422);cases++;
  }
 }
 console.log('PASS '+cases+' partial/stop and invalid-order cases across 128 forms');
 await seedD270Bank(pool);
 const f=fixture(0),q=classify(f).next.questions;
 const a={...f,exposures:[...f.exposures,exposure(q[0],'YN_YES'),exposure(q[1],'NOT_ANSWERED')]};
 const r=await d270Accept(pool,a);assert.equal(r.status,201);
 const rows=(await pool.query("SELECT response_code,ordinal FROM a05_analytics.question_exposures WHERE submission_id=$1 AND phase='YN' ORDER BY ordinal",[a.submissionId])).rows;
 assert.deepEqual(rows.map(x=>x.response_code),['YN_YES','NOT_ANSWERED']);
 assert.equal((await pool.query("SELECT completion_status FROM a05_analytics.assessment_submissions WHERE submission_id=$1",[a.submissionId])).rows[0].completion_status,'YN_PARTIAL');
 assert.equal((await pool.query("SELECT state FROM a05_analytics.styleb_snapshots WHERE submission_id=$1",[a.submissionId])).rows[0].state,'WITHHELD');
 const totals=(await pool.query("SELECT sum(yn_yes)::int AS yes,sum(not_answered)::int AS unanswered,sum(shown_count)::int AS shown FROM a05_analytics.daily_question_counts WHERE phase='YN'")).rows[0];
 assert.deepEqual(totals,{yes:1,unanswered:1,shown:2});
 console.log('PASS partial displayed-but-unanswered probe persisted separately, no card inference, rollup 1 answered + 1 unanswered');
}finally{await pool.end()}
