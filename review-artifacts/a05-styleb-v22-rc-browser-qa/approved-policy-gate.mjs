// A05-R preparation-only boundary. No database, network client or listener.
// This build cannot receive actual responses even if configuration is altered.
const ids=['D-P01','D-P02','D-P03','D-P04'];
const gates=Array.from({length:13},(_,i)=>'G'+String(i+1).padStart(2,'0'));
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const keys=(x,k)=>plain(x)&&Object.keys(x).sort().join('|')===k.slice().sort().join('|');
const list=(x,y)=>Array.isArray(x)&&x.length===y.length&&x.every((v,i)=>v===y[i]);
const hours=x=>x===null||(Number.isSafeInteger(x)&&x>0);
const filled=x=>typeof x==='string'&&x.trim().length>0;
export function validatePreparationPolicy(p){
 const errors=[],blockers=[];
 const require=(ok,code)=>{if(!ok)errors.push(code)};
 if(!keys(p,['schemaVersion','scope','approval','commonPrivacy','consent','retention','deletion','production']))return {valid:false,errors:['SCHEMA'],blockers:[],collectionEnabled:false};
 const {approval:a,commonPrivacy:c,consent:s,retention:r,deletion:d,production:q}=p;
 require(p.schemaVersion===1&&p.scope==='A05-R production candidate planning; not deployable','VERSION_SCOPE');
 if(!keys(a,['dateJst','policyIds','paidInfrastructure','realResponseCollection'])||!keys(c,['shared','operator','contact','policyVersion'])||!keys(s,['minAgeYears','ageVerification','defaultOptIn','explicitSubmit','resultIndependent','storeBirthDate','storeActualAge'])||!keys(r,['individualMaximumHours','removeAggregateContribution','independentAggregateRetention','receiptRetentionHours','backupMaximumAgeHours','submissionIntentMaximumAgeMinutes','accessLogRetentionHours'])||!keys(d,['credentialBytes','clientGenerated','postCommitment','retainClearedReceipt','restoreReapplyDeletion','durableJournalVerified'])||!keys(q,['collectionEnabled','hostingApproval','realIdentityProviderVerified','acceptanceGatesPassed','requiredGates']))return {valid:false,errors:[...errors,'NESTED_SCHEMA'],blockers:[],collectionEnabled:false};
 require(a.dateJst==='2026-12-04'&&list(a.policyIds,ids),'APPROVAL_BASELINE');
 require(a.paidInfrastructure===false&&a.realResponseCollection===false,'UNAPPROVED_ACTION');
 require(c.shared===true,'COMMON_PRIVACY');
 for(const field of ['operator','contact','policyVersion']){
  require(c[field]===null||filled(c[field]),'PRIVACY_'+field.toUpperCase());
  if(!filled(c[field]))blockers.push('MISSING_'+field.toUpperCase());
 }
 require(s.minAgeYears===18&&s.ageVerification==='self-attestation-proposed'&&s.defaultOptIn===false&&s.explicitSubmit===true&&s.resultIndependent===true&&s.storeBirthDate===false&&s.storeActualAge===false,'CONSENT_POLICY');
 require(Number.isSafeInteger(r.individualMaximumHours)&&r.individualMaximumHours>0&&r.individualMaximumHours<=2160&&r.removeAggregateContribution===true&&r.independentAggregateRetention===false,'RETENTION_POLICY');
 for(const field of ['receiptRetentionHours','backupMaximumAgeHours','submissionIntentMaximumAgeMinutes','accessLogRetentionHours']){
  require(hours(r[field]),'INVALID_'+field.toUpperCase());
  if(r[field]===null)blockers.push('UNDECIDED_'+field.toUpperCase());
 }
 // A numeric setting alone is not proof of an approved duration.
 blockers.push('RETENTION_DURATIONS_REQUIRE_SEPARATE_APPROVAL');
 if(r.receiptRetentionHours!==null&&r.backupMaximumAgeHours!==null&&r.submissionIntentMaximumAgeMinutes!==null&&hours(r.receiptRetentionHours)&&hours(r.backupMaximumAgeHours)&&hours(r.submissionIntentMaximumAgeMinutes)){
  require(r.receiptRetentionHours>=Math.max(r.backupMaximumAgeHours,Math.ceil(r.submissionIntentMaximumAgeMinutes/60)),'RECEIPT_HORIZON_TOO_SHORT');
 }
 require(d.credentialBytes===32&&d.clientGenerated===true&&d.postCommitment==='SHA-256'&&d.retainClearedReceipt===true&&d.restoreReapplyDeletion===true,'DELETION_POLICY');
 require(d.durableJournalVerified===false,'UNVERIFIED_JOURNAL');
 require(q.collectionEnabled===false&&q.hostingApproval===false&&q.realIdentityProviderVerified===false&&list(q.acceptanceGatesPassed,[])&&list(q.requiredGates,gates),'PRODUCTION_LOCK');
 blockers.push('DURABLE_JOURNAL_NOT_VERIFIED','D-P05_NOT_APPROVED','REAL_IDP_NOT_VERIFIED','G01_G13_NOT_ACCEPTED','D-P06_NOT_APPROVED','PREPARATION_BUILD_NO_INTAKE');
 return {valid:errors.length===0,errors,blockers,collectionEnabled:false};
}
// Deliberately ignores every input, including request body and forged flags.
// It does not authenticate, parse, log, persist, or classify a response.
export function closedIntake(){
 return Object.freeze({status:503,headers:Object.freeze({'cache-control':'no-store','content-type':'application/json; charset=utf-8'}),body:Object.freeze({error:'RESEARCH_COLLECTION_DISABLED'})});
}
