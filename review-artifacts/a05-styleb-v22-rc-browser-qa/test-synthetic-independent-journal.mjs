import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import pg from 'pg';
import {drawResearchHoldFilteredManifest} from './a05-d224-hold-filtered-sampler.mjs';
import {d270Delete,replaySyntheticJournalRows,D270_MARKER,D270_QUESTIONNAIRE,D270_CONSENT} from './a05-d270-classifier-db.mjs';
import {createSyntheticIntentIntake} from './synthetic-intent-intake.mjs';
import {replicateSyntheticJournal,loadSyntheticJournal} from './synthetic-independent-journal.mjs';
assert.equal(process.env.PGHOST,'127.0.0.1');assert.equal(process.env.PGDATABASE,'a05_d270_ci');assert.equal(process.env.A05_D270_SANDBOX_MODE,'synthetic-ephemeral-ci');assert.ok(process.env.PG_CONTAINER);
const source=new pg.Pool({max:3}),sink=new pg.Pool({database:'a05_styleb_journal_ci',max:2}),restored=new pg.Pool({database:'a05_styleb_journal_restore_ci',max:2});
const key=randomBytes(32),secret=randomBytes(32).toString('hex'),now=new Date();
const api=createSyntheticIntentIntake({pool:source,key,clock:()=>now});
const body={sandboxOnly:D270_MARKER,questionnaireVersion:D270_QUESTIONNAIRE,manifestIndex:0,consent:{consented:true,policyVersion:D270_CONSENT,consentAt:new Date(now.getTime()-1000).toISOString()},exposures:drawResearchHoldFilteredManifest('D219-simple-000').questions.map(q=>({questionId:q.id,revision:1,phase:'CORE',responseCode:'SCALE_7',scaleValue:7})),deletionCommitment:createHash('sha256').update(secret).digest('hex')};
const issue=()=>{const i=api.issue(body);return {token:i.token,payload:{...body,submissionId:i.submissionId,idempotencyKey:i.idempotencyKey}}};
const docker=(args,input)=>{
 const r=spawnSync('docker',['exec',...(input?['-i']:[]),process.env.PG_CONTAINER,...args],{input,maxBuffer:32*1024*1024});
 assert.equal(r.status,0,'Disposable DB command failed');return r.stdout;
};
const made=[];
const create=name=>{docker(['createdb','-U','ci',name]);made.push(name)};
try{
 create('a05_styleb_journal_ci');
 await sink.query('CREATE SCHEMA ci_journal; CREATE TABLE ci_journal.deletions(submission_id uuid PRIMARY KEY,idempotency_key uuid NOT NULL UNIQUE,deleted_at timestamptz NOT NULL)');
 const initial=await replicateSyntheticJournal(source,sink);
 assert.deepEqual(await replicateSyntheticJournal(source,sink),initial);
 const active=issue(),early=issue();
 assert.equal((await api.accept(active)).status,201);
 const backup=docker(['pg_dump','-U','ci','-d','a05_d270_ci','-Fc']);
 assert.equal(await d270Delete(source,active.payload.submissionId,secret),true);
 assert.equal(await api.withdraw({token:early.token,deletionSecret:secret}),true);
 const checkpoint=await replicateSyntheticJournal(source,sink);
 assert.equal(checkpoint.count,initial.count+2);
 assert.deepEqual(await replicateSyntheticJournal(source,sink),checkpoint);
 await assert.rejects(loadSyntheticJournal(sink,initial),/checkpoint mismatch/);
 const rows=await loadSyntheticJournal(sink,checkpoint);
 assert.equal(rows.length,checkpoint.count);
 // Reject a divergent independent copy, and verify failure doesn't alter it.
 const victim=early.payload.submissionId;
 await sink.query("UPDATE ci_journal.deletions SET deleted_at=deleted_at+interval '1 second' WHERE submission_id=$1",[victim]);
 await assert.rejects(replicateSyntheticJournal(source,sink),/copy mismatch/);
 await assert.rejects(loadSyntheticJournal(sink,checkpoint),/checkpoint mismatch/);
 await sink.query("UPDATE ci_journal.deletions SET deleted_at=deleted_at-interval '1 second' WHERE submission_id=$1",[victim]);
 assert.deepEqual(await loadSyntheticJournal(sink,checkpoint),rows);
 create('a05_styleb_journal_restore_ci');
 docker(['pg_restore','-U','ci','-d','a05_styleb_journal_restore_ci','--exit-on-error'],backup);
 const present=await restored.query('SELECT submission_id FROM a05_analytics.assessment_submissions WHERE submission_id=$1',[active.payload.submissionId]);assert.equal(present.rowCount,1);
 const absent=await restored.query('SELECT submission_id FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1',[victim]);assert.equal(absent.rowCount,0);
 // Valid PostgreSQL UTC microsecond strings must reach the database guard.
 assert.ok(rows.length>0);
 for(const row of rows)assert.match(row.deleted_at,/^[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}:[0-9]{2}[.][0-9]{6}$/);
 for(const bad of ['invalid','2026-12-06 00:00:00.123','2026-12-06T00:00:00.123456Z']){
  const malformed=rows.map((r,i)=>i===0?{...r,deleted_at:bad}:r);
  await assert.rejects(replaySyntheticJournalRows(restored,malformed),/Invalid journal rows/);
 }
 await assert.rejects(replaySyntheticJournalRows(source,rows),/Separate journal restore database/);
 assert.equal((await replaySyntheticJournalRows(restored,rows)).affected,2);
 assert.equal((await replaySyntheticJournalRows(restored,rows)).affected,0);
 for(const table of ['assessment_submissions','question_exposures','classification_snapshots','axis_snapshots','styleb_snapshots','daily_question_counts','daily_type_counts','d267_synthetic_receipts','ci_deletion_outbox']){
  const sql='SELECT row_to_json(t)::text AS row FROM a05_analytics.'+table+' t ORDER BY 1';
  assert.deepEqual((await restored.query(sql)).rows,(await source.query(sql)).rows,table);
 }
 const restoredApi=createSyntheticIntentIntake({pool:restored,key,clock:()=>now});
 for(const r of [active,early])assert.equal((await restoredApi.accept(r)).status,409);
 console.log('PASS separate journal replication, idempotent sync, stale/tampered checkpoint rejection, restore active and missing receipts, nine tables exact, two delayed submissions rejected');
}finally{
 await restored.end();await sink.end();await source.end();
 for(const name of made.reverse())docker(['dropdb','-U','ci',name]);
}
