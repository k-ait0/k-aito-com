// Isolated synthetic lifecycle decisions, not a storage adapter or scheduler.
const DAY=86400000;
export const LIMITS=Object.freeze({answer:82*DAY,backup:7*DAY,receipt:14*DAY,journal:14*DAY,accessLog:7*DAY,answerAllCopies:90*DAY,recovery:DAY,intent:900000});
const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER-90*DAY;
function age(now,then){if(!time(now)||!time(then)||then>now)throw Error('Invalid trusted timestamps');return now-then}
export function lifecycleDeadlines(receivedAt){
 if(!time(receivedAt))throw Error('Invalid receive timestamp');
 return {activeDeleteBy:receivedAt+LIMITS.answer,allCopiesDeleteBy:receivedAt+LIMITS.answerAllCopies};
}
export function restoreEligibility(now,backupCreatedAt,restoreStartedAt){
 try{
  if(age(now,backupCreatedAt)>=LIMITS.backup)return 'REJECT_EXPIRED_BACKUP';
  if(age(now,restoreStartedAt)>=LIMITS.recovery)return 'REJECT_EXPIRED_RESTORE';
  if(restoreStartedAt<backupCreatedAt)return 'REJECT_INVALID_CLOCK';
  return 'AGE_ELIGIBLE_ONLY';
 }catch{return 'REJECT_INVALID_CLOCK'}
}
// Evidence values represent test fixtures, not proof that a storage provider deleted data.
// Do not use this function alone to delete records or enable a production service.
export function tombstoneDecision(now,deletedAt,evidence){
 try{
  const elapsed=age(now,deletedAt);
  if(elapsed<LIMITS.receipt)return 'RETAIN_UNTIL_DEADLINE';
  if(!evidence||evidence.backupsDestroyed!==true||evidence.restoreCandidatesDestroyedOrReconciled!==true||evidence.oldIntentsExpired!==true||evidence.journalReplicasAccountedFor!==true||evidence.completeInventory!==true)return 'STOP_INTAKE_AND_REMEDIATE';
  return 'ELIGIBLE_FOR_ERASURE_ONLY';
 }catch{return 'STOP_INTAKE_AND_REMEDIATE'}
}
