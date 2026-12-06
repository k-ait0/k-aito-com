// Disposable CI only. Separate database, not a separate physical failure domain.
import {createHash} from 'node:crypto';
const SOURCE='a05_d270_ci',SINK='a05_styleb_journal_ci';
const columns="submission_id,idempotency_key,to_char(deleted_at AT TIME ZONE 'UTC','YYYY-MM-DD HH24:MI:SS.US') AS deleted_at";
const digest=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
function guard(){
 if(process.env.A05_D270_SANDBOX_MODE!=='synthetic-ephemeral-ci'||process.env.PGHOST!=='127.0.0.1'||process.env.PGDATABASE!==SOURCE)throw Error('Disposable loopback CI only');
}
async function tx(pool,name,fn){
 guard();const db=await pool.connect();
 try{
  await db.query('BEGIN');
  if((await db.query('SELECT current_database() AS name')).rows[0].name!==name)throw Error('Unexpected journal database');
  await db.query('SELECT pg_advisory_xact_lock(267,1)');
  const result=await fn(db);await db.query('COMMIT');return result;
 }catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
}
const sourceRows=async db=>(await db.query('SELECT '+columns+' FROM a05_analytics.ci_deletion_outbox ORDER BY submission_id')).rows;
const sinkRows=async db=>(await db.query('SELECT '+columns+' FROM ci_journal.deletions ORDER BY submission_id')).rows;
export async function replicateSyntheticJournal(source,sink){
 if(source===sink)throw Error('Separate journal pool required');
 return tx(source,SOURCE,async db=>{
  const rows=await sourceRows(db);
  const checkpoint={count:rows.length,sha256:digest(rows)};
  return tx(sink,SINK,async target=>{
   await assertNoErasure(target);
   for(const r of rows)await target.query('INSERT INTO ci_journal.deletions(submission_id,idempotency_key,deleted_at) VALUES($1,$2,$3::timestamp AT TIME ZONE \'UTC\') ON CONFLICT(submission_id) DO NOTHING',[r.submission_id,r.idempotency_key,r.deleted_at]);
   const actual=await sinkRows(target);
   if(actual.length!==checkpoint.count||digest(actual)!==checkpoint.sha256)throw Error('Journal copy mismatch');
   await target.query("INSERT INTO ci_journal.checkpoint(singleton,row_count,sha256) VALUES(true,$1,$2) ON CONFLICT(singleton) DO UPDATE SET row_count=EXCLUDED.row_count,sha256=EXCLUDED.sha256",[checkpoint.count,checkpoint.sha256]);
   return checkpoint;
  });
 });
}
// Caller must hold an independently trusted checkpoint. A self-consistent sink
// alone cannot prove that the latest source transaction was replicated.
export async function loadSyntheticJournal(sink,checkpoint){
 return tx(sink,SINK,async db=>{
  await assertNoErasure(db);
  const rows=await sinkRows(db);
  const saved=(await db.query('SELECT row_count,sha256 FROM ci_journal.checkpoint WHERE singleton=true')).rows[0];
  if(!checkpoint||!saved||saved.row_count!==checkpoint.count||saved.sha256!==checkpoint.sha256||checkpoint.count!==rows.length||checkpoint.sha256!==digest(rows))throw Error('Journal checkpoint mismatch');
  return rows;
 });
}

// Internal reconciliation only. Do not expose IDs as deletion authentication.
// No success is returned unless the source contains the deletion AND the sink
// has committed and verified the complete checkpoint. Source loss is not proof.
export async function confirmSyntheticDeletion(source,sink,submissionId){
 try{
  const checkpoint=await replicateSyntheticJournal(source,sink);
  const rows=await loadSyntheticJournal(sink,checkpoint);
  if(!rows.some(r=>r.submission_id===submissionId))return {state:'NOT_CONFIRMED'};
  return {state:'REPLICATED',checkpoint};
 }catch{return {state:'PENDING_REPLICATION'}}
}

// A global, non-identifying maintenance marker persists across failures.
// These are offline synthetic operations, not production retention automation.
async function assertNoErasure(db){
 const r=await db.query('SELECT erasure_pending FROM ci_journal.checkpoint WHERE singleton=true');
 if(r.rows[0]?.erasure_pending===true)throw Error('Erasure maintenance pending');
}
const cp=rows=>({count:rows.length,sha256:digest(rows)});
const sameRows=(a,b)=>a.length===b.length&&digest(a)===digest(b);
const requiredEvidence=['backupsDestroyed','restoreCandidatesDestroyedOrReconciled','oldIntentsExpired','journalReplicasAccountedFor','completeInventory'];
export async function eraseSyntheticJournalDue(source,sink,now,evidence){
 guard();
 if(source===sink||!(now instanceof Date)||!Number.isFinite(now.getTime()))throw Error('Invalid synthetic erasure request');
 // This evidence is supplied by the CI fixture, never inferred from age alone.
 if(evidence?.offlineMaintenance!==true||!requiredEvidence.every(k=>evidence[k]===true))return {state:'STOP_INTAKE_AND_REMEDIATE'};
 const cutoff=new Date(now.getTime()-14*86400000);
 const stage=await tx(source,SOURCE,async db=>{
  const rows=await sourceRows(db);
  const due=(await db.query('SELECT submission_id FROM a05_analytics.ci_deletion_outbox WHERE deleted_at<=$1 ORDER BY submission_id',[cutoff])).rows.map(r=>r.submission_id);
  const tombs=(await db.query("SELECT "+columns+" FROM a05_analytics.d267_synthetic_receipts WHERE state='DELETED' ORDER BY submission_id")).rows;
  if(!sameRows(rows,tombs))throw Error('Source tombstone mismatch');
  const dueSet=new Set(due),remaining=rows.filter(r=>!dueSet.has(r.submission_id));
  // Before altering the source, commit a stop marker in the independent DB.
  await tx(sink,SINK,async target=>{
   await assertNoErasure(target);
   const actual=await sinkRows(target),saved=(await target.query('SELECT row_count,sha256 FROM ci_journal.checkpoint WHERE singleton=true')).rows[0],expected=cp(rows);
   if(!saved||saved.row_count!==expected.count||saved.sha256!==expected.sha256||!sameRows(rows,actual))throw Error('Erasure checkpoint mismatch');
   if(due.length)await target.query('UPDATE ci_journal.checkpoint SET erasure_pending=true WHERE singleton=true');
  });
  if(!due.length)return {due,remaining,original:rows};
  const deleted=await db.query("DELETE FROM a05_analytics.d267_synthetic_receipts WHERE state='DELETED' AND submission_id=ANY($1::uuid[])",[due]);
  const out=await db.query('DELETE FROM a05_analytics.ci_deletion_outbox WHERE submission_id=ANY($1::uuid[])',[due]);
  if(deleted.rowCount!==due.length||out.rowCount!==due.length||!sameRows(await sourceRows(db),remaining))throw Error('Source erasure mismatch');
  return {due,remaining,original:rows};
 });
 if(!stage.due.length)return {state:'NO_DUE_RECORDS',erased:0,checkpoint:cp(stage.remaining)};
 // Source commits first. If any step below fails, the durable sink marker
 // remains set; ordinary replication and restore reads must refuse service.
 try{
  return await tx(source,SOURCE,async db=>{
   if(!sameRows(await sourceRows(db),stage.remaining))throw Error('Source changed during offline erasure');
   return tx(sink,SINK,async target=>{
    const pending=(await target.query('SELECT erasure_pending FROM ci_journal.checkpoint WHERE singleton=true')).rows[0];
    if(pending?.erasure_pending!==true||!sameRows(await sinkRows(target),stage.original))throw Error('Erasure stage mismatch');
    const deleted=await target.query('DELETE FROM ci_journal.deletions WHERE submission_id=ANY($1::uuid[])',[stage.due]);
    if(deleted.rowCount!==stage.due.length||!sameRows(await sinkRows(target),stage.remaining))throw Error('Sink erasure mismatch');
    const checkpoint=cp(stage.remaining);
    await target.query('UPDATE ci_journal.checkpoint SET row_count=$1,sha256=$2,erasure_pending=false WHERE singleton=true',[checkpoint.count,checkpoint.sha256]);
    return {state:'ERASED',erased:stage.due.length,checkpoint};
   });
  });
 }catch{return {state:'ERASURE_PENDING_STOP'}}
}
