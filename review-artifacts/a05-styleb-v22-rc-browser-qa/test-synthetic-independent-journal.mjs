import assert from 'node:assert/strict';
import {randomBytes,createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import pg from 'pg';
import {drawResearchHoldFilteredManifest} from './a05-d224-hold-filtered-sampler.mjs';
import {d270Delete,replaySyntheticJournalRows,D270_MARKER,D270_QUESTIONNAIRE,D270_CONSENT} from './a05-d270-classifier-db.mjs';
import {createSyntheticIntentIntake} from './synthetic-intent-intake.mjs';
import {replicateSyntheticJournal,loadSyntheticJournal,confirmSyntheticDeletion,eraseSyntheticJournalDue} from './synthetic-independent-journal.mjs';
import {createSyntheticDeletionCompletion} from './synthetic-deletion-completion.mjs';
import {runSyntheticMaintenance,syntheticMaintenanceAllows,MAX_VERIFICATION_AGE_MS} from './synthetic-maintenance.mjs';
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
const made=[];let restoredEnded=false;
const create=name=>{docker(['createdb','-U','ci',name]);made.push(name)};
try{
 create('a05_styleb_journal_ci');
 await sink.query('CREATE SCHEMA ci_journal; CREATE TABLE ci_journal.deletions(submission_id uuid PRIMARY KEY,idempotency_key uuid NOT NULL UNIQUE,deleted_at timestamptz NOT NULL); CREATE TABLE ci_journal.checkpoint(singleton boolean PRIMARY KEY CHECK(singleton),row_count integer NOT NULL CHECK(row_count>=0),sha256 text NOT NULL CHECK(length(sha256)=64),erasure_pending boolean NOT NULL DEFAULT false)');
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
 // A committed deletion is not reported as replicated when the independent
 // checkpoint transaction fails. Its inserted journal row must also roll back.
 const completion=createSyntheticDeletionCompletion({source,sink,intake:api});
 const waiting=issue();assert.equal((await api.accept(waiting)).status,201);
 await sink.query("CREATE FUNCTION ci_journal.fail_checkpoint() RETURNS trigger LANGUAGE plpgsql AS $ci_fault$ BEGIN RAISE EXCEPTION 'CI checkpoint failure'; END $ci_fault$");
 await sink.query("CREATE TRIGGER fail_checkpoint BEFORE INSERT OR UPDATE ON ci_journal.checkpoint FOR EACH ROW EXECUTE FUNCTION ci_journal.fail_checkpoint()");
 try{
  assert.deepEqual(await completion.remove(waiting.payload.submissionId,secret),{state:'PENDING_REPLICATION'});
  const deleted=await source.query("SELECT state FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1",[waiting.payload.submissionId]);assert.equal(deleted.rows[0].state,'DELETED');
  assert.deepEqual(await loadSyntheticJournal(sink,checkpoint),rows);
  assert.deepEqual(await confirmSyntheticDeletion(source,sink,waiting.payload.submissionId),{state:'PENDING_REPLICATION'});
 }finally{
  await sink.query('DROP TRIGGER fail_checkpoint ON ci_journal.checkpoint');
  await sink.query('DROP FUNCTION ci_journal.fail_checkpoint()');
 }
 const ack=await confirmSyntheticDeletion(source,sink,waiting.payload.submissionId);assert.equal(ack.state,'REPLICATED');assert.equal(ack.checkpoint.count,checkpoint.count+1);
 // Missing checkpoint must fail closed even when the journal rows are intact.
 await sink.query('DELETE FROM ci_journal.checkpoint');
 await assert.rejects(loadSyntheticJournal(sink,ack.checkpoint),/checkpoint mismatch/);
 assert.deepEqual(await replicateSyntheticJournal(source,sink),ack.checkpoint);
 const pending=issue();
 assert.deepEqual(await completion.withdraw({token:pending.token,deletionSecret:'0'.repeat(64)}),{state:'NOT_CONFIRMED'});
 assert.deepEqual(await confirmSyntheticDeletion(source,sink,pending.payload.submissionId),{state:'NOT_CONFIRMED'});
 const canceled=await completion.withdraw({token:pending.token,deletionSecret:secret});assert.equal(canceled.state,'REPLICATED');assert.equal(canceled.checkpoint.count,ack.checkpoint.count+1);
 assert.equal((await api.accept(pending)).status,409);
 assert.deepEqual(await completion.withdraw({token:pending.token,deletionSecret:secret}),canceled);
 console.log('PASS checkpoint commit before deletion acknowledgement, checkpoint failure rolls back sink, source deletion pending, internal reconciliation, missing checkpoint rejection, authenticated cancellation acknowledgement');
 // Offline maintenance rehearsal. Evidence below is synthetic, not a real
 // assertion about provider copies. Drop the isolated restore candidate.
 await restored.end();restoredEnded=true;
 docker(['dropdb','-U','ci','a05_styleb_journal_restore_ci']);
 made.splice(made.indexOf('a05_styleb_journal_restore_ci'),1);
 const evidence={offlineMaintenance:true,backupsDestroyed:true,restoreCandidatesDestroyedOrReconciled:true,oldIntentsExpired:true,journalReplicasAccountedFor:true,completeInventory:true};
 const beforeErase=canceled.checkpoint;
 assert.deepEqual(await eraseSyntheticJournalDue(source,sink,new Date(),{...evidence,backupsDestroyed:false}),{state:'STOP_INTAKE_AND_REMEDIATE'});
 const t=new Date(),day=86400000;
 assert.equal((await eraseSyntheticJournalDue(source,sink,t,evidence)).state,'NO_DUE_RECORDS');
 assert.deepEqual(await replicateSyntheticJournal(source,sink),beforeErase);
 const future=new Date(t.getTime()+14*day+1000);
 const erased=await eraseSyntheticJournalDue(source,sink,future,evidence);
 assert.equal(erased.state,'ERASED');assert.equal(erased.erased,beforeErase.count);assert.equal(erased.checkpoint.count,0);
 assert.deepEqual(await loadSyntheticJournal(sink,erased.checkpoint),[]);
 assert.equal((await source.query("SELECT count(*)::int AS n FROM a05_analytics.d267_synthetic_receipts WHERE state='DELETED'")).rows[0].n,0);
 assert.equal((await source.query('SELECT count(*)::int AS n FROM a05_analytics.ci_deletion_outbox')).rows[0].n,0);
 await assert.rejects(loadSyntheticJournal(sink,beforeErase),/checkpoint mismatch/);
 const expiredApi=createSyntheticIntentIntake({pool:source,key,clock:()=>future});
 for(const r of [active,early,pending])assert.equal((await expiredApi.accept(r)).status,403);
 assert.equal((await eraseSyntheticJournalDue(source,sink,future,evidence)).state,'NO_DUE_RECORDS');
 // Maintenance candidate uses the same lock-time gate as signed acceptance.
 let gateNow=new Date(now), gated=createSyntheticIntentIntake({pool:source,key,clock:()=>gateNow,maintenanceGuard:syntheticMaintenanceAllows});
 const newRequest=()=>{const x={...body,consent:{...body.consent,consentAt:new Date(gateNow.getTime()-1000).toISOString()}};const i=gated.issue(x);return {token:i.token,payload:{...x,submissionId:i.submissionId,idempotencyKey:i.idempotencyKey}}};
 const r0=newRequest();assert.equal((await gated.accept(r0)).status,403);
 const ready=await runSyntheticMaintenance({source,sink,clock:()=>gateNow,evidence});assert.equal(ready.state,'READY');
 const r1=newRequest();assert.equal((await gated.accept(r1)).status,201);
 // Failed evidence keeps gate closed; withdrawals are never blocked by this gate.
 assert.equal((await runSyntheticMaintenance({source,sink,clock:()=>gateNow,evidence:{...evidence,completeInventory:false}})).state,'STOPPED');
 const r2=newRequest();assert.equal((await gated.accept(r2)).status,403);
 assert.equal(await gated.withdraw({token:r1.token,deletionSecret:secret}),true);
 assert.equal((await runSyntheticMaintenance({source,sink,clock:()=>gateNow,evidence})).state,'READY');
 // Keep the acceptance and PostgreSQL clocks consistent. Simulate a stale
 // verification by aging the synthetic heartbeat, not the consent timestamp.
 await source.query('UPDATE a05_analytics.ci_maintenance_state SET verified_at=$1 WHERE singleton=true',[new Date(gateNow.getTime()-MAX_VERIFICATION_AGE_MS)]);
 const r3=newRequest();assert.equal((await gated.accept(r3)).status,403);
 assert.equal((await source.query('SELECT count(*)::int AS n FROM a05_analytics.assessment_submissions WHERE submission_id=$1',[r3.payload.submissionId])).rows[0].n,0);
 const hold=await source.connect();
 try{
  await hold.query('SELECT pg_advisory_lock(267,2)');
  assert.deepEqual(await runSyntheticMaintenance({source,sink,clock:()=>gateNow,evidence}),{state:'BUSY'});
 }finally{await hold.query('SELECT pg_advisory_unlock(267,2)');hold.release()}
 assert.equal((await runSyntheticMaintenance({source,sink,clock:()=>gateNow,evidence})).state,'READY');
 const r4=newRequest();assert.equal((await gated.accept(r4)).status,201);
 assert.equal(await gated.withdraw({token:r4.token,deletionSecret:secret}),true);
 // Clear the maintenance fixtures before the existing split-erasure fault test.
 assert.equal((await runSyntheticMaintenance({source,sink,clock:()=>new Date(future.getTime()+3*day),evidence})).state,'READY');
 console.log('PASS maintenance default closed, successful job enables signed intake, missing evidence stops intake, withdrawal remains available, stale verification rejected, concurrent job excluded');
 // Inject failure after source erasure, before sink commit. Marker must survive.
 const failed=issue();
 assert.equal((await completion.withdraw({token:failed.token,deletionSecret:secret})).state,'REPLICATED');
 const failureCheckpoint=await replicateSyntheticJournal(source,sink);
 await sink.query("CREATE FUNCTION ci_journal.fail_erasure() RETURNS trigger LANGUAGE plpgsql AS $ci_erase$ BEGIN RAISE EXCEPTION 'CI erasure failure'; END $ci_erase$");
 await sink.query('CREATE TRIGGER fail_erasure BEFORE DELETE ON ci_journal.deletions FOR EACH ROW EXECUTE FUNCTION ci_journal.fail_erasure()');
 assert.deepEqual(await eraseSyntheticJournalDue(source,sink,future,evidence),{state:'ERASURE_PENDING_STOP'});
 assert.equal((await source.query('SELECT count(*)::int AS n FROM a05_analytics.ci_deletion_outbox')).rows[0].n,0);
 assert.equal((await sink.query('SELECT erasure_pending FROM ci_journal.checkpoint')).rows[0].erasure_pending,true);
 await assert.rejects(replicateSyntheticJournal(source,sink),/Erasure maintenance pending/);
 await assert.rejects(loadSyntheticJournal(sink,failureCheckpoint),/Erasure maintenance pending/);
 console.log('PASS synthetic 14-day erasure, missing evidence no write, young rows retained, expired intent rejection after erasure, partial erasure blocks replication and restoration');


}finally{
 if(!restoredEnded)await restored.end();await sink.end();await source.end();
 for(const name of made.reverse())docker(['dropdb','-U','ci',name]);
}
