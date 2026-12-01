import assert from 'node:assert/strict';
import {randomUUID,randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import pg from 'pg';
import {drawResearchHoldFilteredManifest} from './a05-d224-hold-filtered-sampler.mjs';
import {d270Accept,d270Delete,expireStylebSynthetic,replayStylebSyntheticDeletions,D270_MARKER,D270_QUESTIONNAIRE,D270_CONSENT} from './a05-d270-classifier-db.mjs';
const pool=new pg.Pool({max:2});
const restored=new pg.Pool({database:'a05_styleb_replay_ci',max:2});
assert.equal(process.env.PGHOST,'127.0.0.1');
assert.equal(process.env.PGDATABASE,'a05_d270_ci');
assert.equal(process.env.A05_D270_SANDBOX_MODE,'synthetic-ephemeral-ci');
assert.ok(process.env.PG_CONTAINER);
const docker=(args,input)=>{
 const r=spawnSync('docker',['exec',...(input?['-i']:[]),process.env.PG_CONTAINER,...args],{input,maxBuffer:32*1024*1024});
 assert.equal(r.status,0,'Disposable PostgreSQL command failed');return r.stdout;
};
const form=drawResearchHoldFilteredManifest('D219-simple-000');
const fixture=()=>({sandboxOnly:D270_MARKER,questionnaireVersion:D270_QUESTIONNAIRE,manifestIndex:0,submissionId:randomUUID(),idempotencyKey:randomUUID(),consent:{consented:true,policyVersion:D270_CONSENT,consentAt:new Date(Date.now()-1000).toISOString()},exposures:form.questions.map(q=>({questionId:q.id,revision:1,phase:'CORE',responseCode:'SCALE_7',scaleValue:7}))});
const ids=[];
const count=async(p,table)=>Number((await p.query('SELECT count(*) AS n FROM a05_analytics.'+table)).rows[0].n);
const hash=x=>createHash('sha256').update(x).digest('hex');
const key=randomBytes(32);
const sign=x=>createHmac('sha256',key).update(x).digest();
let backup,created=false;
function verify(journal,sig){
 if(typeof journal!=='string'||!Buffer.isBuffer(sig)||sig.length!==32||!timingSafeEqual(sign(journal),sig))throw Error('Journal authentication failed');
 const j=JSON.parse(journal);
 if(j.scope!=='SYNTHETIC_REPLAY_ONLY'||j.backupSha256!==hash(backup)||j.complete!==true||j.entries.length!==2)throw Error('Journal scope or completeness failure');
 return j.entries;
}
try{
 const records=[];
 for(let i=0;i<3;i++){const f=fixture();const r=await d270Accept(pool,f);assert.equal(r.status,201);records.push({f,token:r.body.deletionToken});ids.push(f.submissionId)}
 const now=new Date(),old=new Date(now.getTime()-91*86400000);
 await pool.query('UPDATE a05_analytics.assessment_submissions SET received_at=$1,consent_at=$1 WHERE submission_id=$2',[old,ids[1]]);
 backup=docker(['pg_dump','-U','ci','-d','a05_d270_ci','-Fc']);
 assert.ok(backup.length>0);
 assert.equal(await d270Delete(pool,ids[0],records[0].token),true);
 assert.equal((await expireStylebSynthetic(pool,now)).expired,1);
 assert.equal(await count(pool,'assessment_submissions'),1);
 const deleted=(await pool.query('SELECT deleted_at FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1',[ids[0]])).rows[0].deleted_at.toISOString();
 const entries=[{id:ids[0],kind:'WITHDRAWAL',at:deleted},{id:ids[1],kind:'EXPIRY',at:now.toISOString()}];
 const journal=JSON.stringify({scope:'SYNTHETIC_REPLAY_ONLY',backupSha256:hash(backup),complete:true,entries}),signature=sign(journal);
 docker(['createdb','-U','ci','a05_styleb_replay_ci']);created=true;
 docker(['pg_restore','-U','ci','-d','a05_styleb_replay_ci','--exit-on-error'],backup);
 assert.equal(await count(restored,'assessment_submissions'),3);
 assert.throws(()=>verify(journal,null),/authentication/);
 assert.throws(()=>verify(journal.replace('WITHDRAWAL','EXPIRY'),signature),/authentication/);
 const incomplete=JSON.stringify({...JSON.parse(journal),complete:false});
 assert.throws(()=>verify(incomplete,sign(incomplete)),/completeness/);
 await assert.rejects(replayStylebSyntheticDeletions(pool,entries),/separate disposable/);
 assert.equal(await count(restored,'assessment_submissions'),3);
 console.log('PASS old backup contains deleted records; missing/tampered/incomplete journal blocks replay and original DB protected');
 const verified=verify(journal,signature);
 assert.equal((await replayStylebSyntheticDeletions(restored,verified)).affected,2);
 assert.equal((await replayStylebSyntheticDeletions(restored,verified)).affected,0);
 for(const table of ['assessment_submissions','question_exposures','classification_snapshots','axis_snapshots','styleb_snapshots','daily_question_counts','daily_type_counts']){
  const sql='SELECT row_to_json(t)::text AS row FROM a05_analytics.'+table+' t ORDER BY 1';
  const a=(await pool.query(sql)).rows,b=(await restored.query(sql)).rows;
  assert.deepEqual(b,a,table);
 }
 assert.equal(await count(restored,'assessment_submissions'),1);
 assert.equal(await count(restored,'styleb_snapshots'),1);
 assert.equal(await count(restored,'classification_snapshots'),2);
 assert.equal((await restored.query("SELECT sum(shown_count)::int AS n FROM a05_analytics.daily_question_counts WHERE phase='CORE'")).rows[0].n,30);
 assert.equal((await restored.query("SELECT state FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1",[ids[0]])).rows[0].state,'DELETED');
 assert.equal((await restored.query("SELECT count(*)::int AS n FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1",[ids[1]])).rows[0].n,0);
 assert.equal((await restored.query("SELECT count(*)::int AS n FROM a05_analytics.assessment_submissions WHERE submission_id=$1",[ids[2]])).rows[0].n,1);
 console.log('PASS signed synthetic deletion replay: 3 -> 1 submissions, 2 classifications, 30 core exposures, exact current rollups, repeat no-op');
}finally{
 await restored.end();await pool.end();
 if(created)docker(['dropdb','-U','ci','a05_styleb_replay_ci']);
}
