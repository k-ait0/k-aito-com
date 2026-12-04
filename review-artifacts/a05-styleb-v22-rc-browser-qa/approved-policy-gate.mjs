// A05-R preparation-only boundary. No database, network client or listener.
// This build cannot receive actual responses even if configuration is altered.
const ids=['D-P01','D-P02','D-P03','D-P04','D-P04-R'];
const gates=Array.from({length:13},(_,i)=>'G'+String(i+1).padStart(2,'0'));
const plain=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
const keys=(x,k)=>plain(x)&&Object.keys(x).sort().join('|')===k.slice().sort().join('|');
const list=(x,y)=>Array.isArray(x)&&x.length===y.length&&x.every((v,i)=>v===y[i]);
const filled=x=>typeof x==='string'&&x.trim().length>0;
export function validatePreparationPolicy(p){
 const errors=[],blockers=[];
 const require=(ok,code)=>{if(!ok)errors.push(code)};
 if(!keys(p,['schemaVersion','scope','approval','commonPrivacy','consent','retention','deletion','production']))return {valid:false,errors:['SCHEMA'],blockers:[],collectionEnabled:false};
 const {approval:a,commonPrivacy:c,consent:s,retention:r,deletion:d,production:q}=p;
 require(p.schemaVersion===1&&p.scope==='A05-R production candidate planning; not deployable','VERSION_SCOPE');
 if(!keys(a,['dateJst','policyIds','paidInfrastructure','realResponseCollection'])||!keys(c,['shared','operator','contact','policyVersion'])||!keys(s,['minAgeYears','ageVerification','defaultOptIn','explicitSubmit','resultIndependent','storeBirthDate','storeActualAge'])||!keys(r,['individualMaximumHours','individualTargetHours','removeAggregateContribution','independentAggregateRetention','receiptRetentionHours','journalRetentionHours','backupMaximumAgeHours','submissionIntentMaximumAgeMinutes','accessLogRetentionHours','recoveryMarginHours'])||!keys(d,['credentialBytes','clientGenerated','postCommitment','retainClearedReceipt','restoreReapplyDeletion','durableJournalVerified'])||!keys(q,['collectionEnabled','hostingApproval','realIdentityProviderVerified','acceptanceGatesPassed','requiredGates']))return {valid:false,errors:[...errors,'NESTED_SCHEMA'],blockers:[],collectionEnabled:false};
 require(a.dateJst==='2026-12-04'&&list(a.policyIds,ids),'APPROVAL_BASELINE');
 require(a.paidInfrastructure===false&&a.realResponseCollection===false,'UNAPPROVED_ACTION');
 require(c.shared===true,'COMMON_PRIVACY');
 for(const field of ['operator','contact','policyVersion']){
  require(c[field]===null||filled(c[field]),'PRIVACY_'+field.toUpperCase());
  if(!filled(c[field]))blockers.push('MISSING_'+field.toUpperCase());
 }
 require(s.minAgeYears===18&&s.ageVerification==='self-attestation-proposed'&&s.defaultOptIn===false&&s.explicitSubmit===true&&s.resultIndependent===true&&s.storeBirthDate===false&&s.storeActualAge===false,'CONSENT_POLICY');
 require(r.removeAggregateContribution===true&&r.independentAggregateRetention===false,'RETENTION_POLICY');
 const approved={individualMaximumHours:2160,individualTargetHours:1968,receiptRetentionHours:336,journalRetentionHours:336,backupMaximumAgeHours:168,submissionIntentMaximumAgeMinutes:15,accessLogRetentionHours:168,recoveryMarginHours:24};
 for(const [field,value] of Object.entries(approved))require(r[field]===value,'APPROVED_'+field.toUpperCase());
 require(r.individualTargetHours+r.backupMaximumAgeHours+r.recoveryMarginHours<=r.individualMaximumHours,'RAW_HORIZON');
 require(r.receiptRetentionHours>=r.backupMaximumAgeHours+r.recoveryMarginHours&&r.journalRetentionHours>=r.backupMaximumAgeHours+r.recoveryMarginHours,'RESTORE_HORIZON');
 blockers.push('RETENTION_PROVIDER_ENFORCEMENT_NOT_VERIFIED');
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
