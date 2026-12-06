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
