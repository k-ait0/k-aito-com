import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
import {expireStylebSynthetic,D270_QUESTIONNAIRE} from './a05-d270-styleb-ci-copy.mjs';
const {Pool}=createRequire(import.meta.url)('pg');
const pool=new Pool({max:4});
const query=async(s,p=[]) => (await pool.query(s,p)).rows;
const n=async(table)=>Number((await query('SELECT count(*) AS n FROM a05_analytics.'+table))[0].n);
try{
 const now=new Date(),cutoff=new Date(now.getTime()-90*86400000);
 const initial=await query("SELECT submission_id FROM a05_analytics.assessment_submissions WHERE questionnaire_version=$1 ORDER BY submission_id LIMIT 3",[D270_QUESTIONNAIRE]);
 assert.equal(initial.length,3);assert.equal(await n('assessment_submissions'),64);
 const ids=initial.map(r=>r.submission_id);
 const setAge=async(id,t)=>pool.query("UPDATE a05_analytics.assessment_submissions SET received_at=$1,consent_at=$1 WHERE submission_id=$2",[t,id]);
 await setAge(ids[0],new Date(cutoff.getTime()-1));
 await setAge(ids[1],cutoff);
 await setAge(ids[2],new Date(cutoff.getTime()+1));
 const foreign=randomUUID(),key=randomUUID();
 await pool.query("INSERT INTO a05_analytics.assessment_submissions(submission_id,idempotency_key,questionnaire_version,manifest_variant,received_at,consent_at,consent_policy_version,completion_status) VALUES($1,$2,'D267_SYNTHETIC_CI','SYNTHETIC',$3,$3,'FAKE','CORE_COMPLETE')",[foreign,key,new Date(cutoff.getTime()-1000)]);
 // Force failure after cascade and receipt deletion, before commit.
 await pool.query("CREATE FUNCTION a05_analytics.ci_fail_retention() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'CI retention aggregate failure'; END $$");
 await pool.query("CREATE TRIGGER ci_fail_retention BEFORE INSERT ON a05_analytics.daily_type_counts FOR EACH ROW EXECUTE FUNCTION a05_analytics.ci_fail_retention()");
 await assert.rejects(expireStylebSynthetic(pool,now),/CI retention aggregate failure/);
 assert.equal(await n('assessment_submissions'),65);
 assert.equal((await query("SELECT count(*)::int AS n FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=ANY($1::uuid[])",[ids]))[0].n,3);
 assert.equal(await n('styleb_snapshots'),64);
 await pool.query("DROP TRIGGER ci_fail_retention ON a05_analytics.daily_type_counts");
 await pool.query("DROP FUNCTION a05_analytics.ci_fail_retention()");
 console.log('PASS retention failure rolls back deletion and aggregate rebuild');
 const concurrent=await Promise.all([expireStylebSynthetic(pool,now),expireStylebSynthetic(pool,now)]);
 assert.deepEqual(concurrent.map(r=>r.expired).sort(),[0,2]);
 for(const table of ['assessment_submissions','question_exposures','classification_snapshots','axis_snapshots','styleb_snapshots','d267_synthetic_receipts']){
  assert.equal((await query('SELECT count(*)::int AS n FROM a05_analytics.'+table+' WHERE submission_id=ANY($1::uuid[])',[ids.slice(0,2)]))[0].n,0,table);
 }
 assert.equal((await query('SELECT count(*)::int AS n FROM a05_analytics.assessment_submissions WHERE submission_id=ANY($1::uuid[])',[[ids[2],foreign]]))[0].n,2);
 assert.equal(await n('styleb_snapshots'),62);
 assert.equal(await n('classification_snapshots'),124);
 assert.equal(Number((await query("SELECT sum(shown_count) AS n FROM a05_analytics.daily_question_counts WHERE questionnaire_version=$1 AND phase='CORE'",[D270_QUESTIONNAIRE]))[0].n),1860);
 assert.equal(Number((await query("SELECT sum(n) AS n FROM a05_analytics.daily_type_counts WHERE questionnaire_version=$1 AND phase='BASE_30'",[D270_QUESTIONNAIRE]))[0].n),62);
 assert.equal(Number((await query("SELECT sum(n) AS n FROM a05_analytics.styleb_distribution_metrics WHERE questionnaire_version=$1",[D270_QUESTIONNAIRE]))[0].n),62);
 assert.equal((await expireStylebSynthetic(pool,now)).expired,0);
 console.log('PASS exact 90-day boundary, concurrent expiry, repeat no-op, cross-version isolation, 64 -> 62 projections and 1920 -> 1860 core exposures');
}finally{await pool.end()}
