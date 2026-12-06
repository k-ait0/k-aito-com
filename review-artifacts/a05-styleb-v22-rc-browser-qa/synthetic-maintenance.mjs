// Disposable synthetic orchestration. No cron or production service.
import {expireStylebSynthetic} from './a05-d270-classifier-db.mjs';
import {replicateSyntheticJournal,loadSyntheticJournal,eraseSyntheticJournalDue} from './synthetic-independent-journal.mjs';
const HOUR=3600000;
export const MAINTENANCE_INTERVAL_MS=HOUR,MAX_VERIFICATION_AGE_MS=2*HOUR;
function guard(){
 if(process.env.A05_D270_SANDBOX_MODE!=='synthetic-ephemeral-ci'||process.env.PGHOST!=='127.0.0.1'||process.env.PGDATABASE!=='a05_d270_ci')throw Error('Disposable loopback CI only');
}
async function stateTx(source,fn){
 const db=await source.connect();
 try{
  await db.query('BEGIN');
  if((await db.query('SELECT current_database() AS name')).rows[0].name!=='a05_d270_ci')throw Error('Unexpected database');
  await db.query('SELECT pg_advisory_xact_lock(267,1)');
  const r=await fn(db);await db.query('COMMIT');return r;
 }catch(e){await db.query('ROLLBACK');throw e}finally{db.release()}
}
async function mark(source,ready,at=null){
 return stateTx(source,async db=>{
  const r=await db.query('UPDATE a05_analytics.ci_maintenance_state SET ready=$1,verified_at=$2 WHERE singleton=true',[ready,at]);
  if(r.rowCount!==1)throw Error('Missing maintenance state');
 });
}
// Called inside the same transaction lock as acceptance, after signature validation.
export async function syntheticMaintenanceAllows(db,now){
 try{
  guard();
  if(!(now instanceof Date)||!Number.isFinite(now.getTime()))return false;
  if((await db.query('SELECT current_database() AS name')).rows[0].name!=='a05_d270_ci')return false;
  const r=(await db.query('SELECT ready,verified_at FROM a05_analytics.ci_maintenance_state WHERE singleton=true')).rows[0];
  if(!r?.ready||!(r.verified_at instanceof Date))return false;
  const age=now.getTime()-r.verified_at.getTime();
  return age>=0&&age<MAX_VERIFICATION_AGE_MS;
 }catch{return false}
}
export async function runSyntheticMaintenance({source,sink,clock=()=>new Date(),evidence}){
 guard();
 if(!source||!sink||source===sink)throw Error('Separate pools required');
 const lease=await source.connect();
 let locked=false;
 try{
  if((await lease.query('SELECT current_database() AS name')).rows[0].name!=='a05_d270_ci')throw Error('Unexpected database');
  locked=(await lease.query('SELECT pg_try_advisory_lock(267,2) AS acquired')).rows[0].acquired;
  if(!locked)return {state:'BUSY'};
  await mark(source,false);
  const started=clock();
  if(!(started instanceof Date)||!Number.isFinite(started.getTime()))throw Error('Invalid maintenance clock');
  const expired=await expireStylebSynthetic(source,started);
  const cp=await replicateSyntheticJournal(source,sink);
  await loadSyntheticJournal(sink,cp);
  const erasure=await eraseSyntheticJournalDue(source,sink,started,evidence);
  if(!['ERASED','NO_DUE_RECORDS'].includes(erasure.state))return {state:'STOPPED'};
  const checkpoint=await replicateSyntheticJournal(source,sink);
  await loadSyntheticJournal(sink,checkpoint);
  const completed=clock();
  if(!(completed instanceof Date)||!Number.isFinite(completed.getTime())||completed<started||completed-started>=MAX_VERIFICATION_AGE_MS)return {state:'STOPPED'};
  await mark(source,true,completed);
  return {state:'READY',expired:expired.expired,erased:erasure.erased};
 }catch{return {state:'STOPPED'}}
 finally{
  let destroy=false;
  if(locked)try{await lease.query('SELECT pg_advisory_unlock(267,2)')}catch{destroy=true}
  lease.release(destroy);
 }
}
