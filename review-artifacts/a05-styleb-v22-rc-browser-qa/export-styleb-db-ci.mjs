// Synthetic disposable PostgreSQL only; read-only, allowlisted aggregates.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {Pool}=createRequire(import.meta.url)('pg');
assert.equal(process.env.A05_D270_SANDBOX_MODE,'synthetic-ephemeral-ci');
assert.equal(process.env.PGHOST,'127.0.0.1');
assert.equal(process.env.PGDATABASE,'a05_d270_ci');
const pool=new Pool({max:1}),db=await pool.connect();
const version='D270_SYNTHETIC_REAL_A05_CI',policy='STYLEB_V22_RC_1';
const counts=['shown_count','c1','c2','c3','c4','c5','c6','c7','skip_unknown','skip_not_applicable','yn_yes','yn_no','yn_unsure','not_answered'];
const num=v=>{const n=Number(v);assert.ok(Number.isSafeInteger(n)&&n>=0);return n};
const normalize=(rows,keys)=>rows.map(r=>({...r,...Object.fromEntries(keys.map(k=>[k,num(r[k])]))}));
try{
 await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
 const query=async(sql,params=[version])=>(await db.query(sql,params)).rows;
 const count=num((await query('SELECT count(*) AS n FROM a05_analytics.assessment_submissions WHERE questionnaire_version=$1'))[0].n);
 const question=normalize(await query('SELECT day_jst::text,questionnaire_version,question_id,question_revision,phase,'+counts.join(',')+' FROM a05_analytics.daily_question_counts WHERE questionnaire_version=$1 ORDER BY 1,3,4,5'),counts);
 const types=normalize(await query('SELECT day_jst::text,questionnaire_version,phase,classification_version,type_bucket,source_bucket,n FROM a05_analytics.daily_type_counts WHERE questionnaire_version=$1 ORDER BY 1,3,4,5,6'),['n']);
 const styleb=normalize(await query("SELECT (s.received_at AT TIME ZONE 'Asia/Tokyo')::date::text AS day_jst,s.questionnaire_version,p.policy_version,p.state,p.motif_slot,p.color_code,count(*) AS n FROM a05_analytics.styleb_snapshots p JOIN a05_analytics.assessment_submissions s USING(submission_id) WHERE s.questionnaire_version=$1 AND p.policy_version=$2 GROUP BY 1,2,3,4,5,6 ORDER BY 1,4,5,6",[version,policy]),['n']);
 const sum=rows=>rows.reduce((s,r)=>s+r.n,0);
 for(const phase of ['BASE_30','FINAL_AFTER_YN'])assert.equal(sum(types.filter(r=>r.phase===phase)),count);
 assert.equal(sum(styleb),count);
 assert.equal(question.filter(r=>r.phase==='CORE').reduce((s,r)=>s+r.shown_count,0),count*30);
 for(const r of question)assert.equal(r.shown_count,counts.slice(1).reduce((s,k)=>s+r[k],0));
 const shown=sum(styleb.filter(r=>r.state==='RESEARCH_PREVIEW'));
 const data={schema:'A05_STYLEB_DB_CI_AGGREGATES_1',synthetic:true,noActualResponses:true,source:'DISPOSABLE_POSTGRESQL_CI',completed:count,shown,withheld:count-shown,dailyQuestionCounts:question,dailyTypeCounts:types,stylebDaily:styleb};
 const serialized=JSON.stringify(data);
 assert.ok(!/submission_id|idempotency_key|deletion_token|consent_at|received_at|payload_sha256/.test(serialized));
 fs.writeFileSync(process.argv[2],serialized);
 console.log('PASS aggregate-only consistent read: '+JSON.stringify({completed:count,shown,withheld:count-shown,coreExposures:count*30}));
 await db.query('COMMIT');
}finally{db.release();await pool.end()}
