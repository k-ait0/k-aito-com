// Appended to isolated D270 CI copy; uses existing transaction and rebuild.
// Never schedule or use against a persistent/production database.
export async function expireStylebSynthetic(pool,now){
 ciOnly();
 if(!(now instanceof Date)||!Number.isFinite(now.getTime()))throw Error("Invalid CI retention clock");
 const cutoff=new Date(now.getTime()-90*24*60*60*1000);
 return transaction(pool,async db=>{
  const {rows}=await db.query("SELECT submission_id FROM a05_analytics.assessment_submissions WHERE questionnaire_version=$1 AND received_at<=$2 ORDER BY submission_id FOR UPDATE",[D270_QUESTIONNAIRE,cutoff]);
  const ids=rows.map(r=>r.submission_id);
  if(ids.length){
   await db.query("DELETE FROM a05_analytics.assessment_submissions WHERE questionnaire_version=$1 AND submission_id=ANY($2::uuid[])",[D270_QUESTIONNAIRE,ids]);
   await db.query("DELETE FROM a05_analytics.d267_synthetic_receipts WHERE submission_id=ANY($1::uuid[])",[ids]);
   await rebuild(db);
   await audit(db,"aggregator","DELETE_COMPLETED","OK",ids.length);
  }
  return {synthetic:true,expired:ids.length,cutoff:cutoff.toISOString()};
 });
}
