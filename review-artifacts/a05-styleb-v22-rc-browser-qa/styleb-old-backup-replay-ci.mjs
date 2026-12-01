// Appended to a disposable CI copy. The journal is an external synthetic fixture,
// not a production deletion log. The restoration database must never be served.
export async function replayStylebSyntheticDeletions(pool,entries){
 ciOnly();
 if(!Array.isArray(entries)||entries.length>100||entries.some(e=>!uuid.test(e.id)||!['WITHDRAWAL','EXPIRY'].includes(e.kind)||!Number.isFinite(Date.parse(e.at)))||new Set(entries.map(e=>e.id)).size!==entries.length)throw Error('Invalid replay entries');
 return transaction(pool,async db=>{
  if((await db.query('SELECT current_database() AS name')).rows[0].name!=='a05_styleb_replay_ci')throw Error('Replay requires separate disposable restore database');
  let affected=0;
  for(const entry of entries){
   const found=await db.query('SELECT questionnaire_version FROM a05_analytics.assessment_submissions WHERE submission_id=$1 FOR UPDATE',[entry.id]);
   if(found.rowCount&&found.rows[0].questionnaire_version!==D270_QUESTIONNAIRE)throw Error('Replay version mismatch');
   if(!found.rowCount)continue;
   const removed=await db.query('DELETE FROM a05_analytics.assessment_submissions WHERE submission_id=$1 AND questionnaire_version=$2',[entry.id,D270_QUESTIONNAIRE]);
   affected+=removed.rowCount;
   if(entry.kind==='WITHDRAWAL'){
    await db.query("UPDATE a05_analytics.d267_synthetic_receipts SET state='DELETED',deleted_at=$2,payload_sha256=NULL,deletion_token_sha256=NULL WHERE submission_id=$1",[entry.id,entry.at]);
   }else{
    await db.query('DELETE FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=$1',[entry.id]);
   }
  }
  await rebuild(db);
  return {synthetic:true,affected};
 });
}
