// Dedicated synthetic-only candidate intake boundary. No listener or real consent.
import {createHash,timingSafeEqual} from 'node:crypto';
import {issueSyntheticIntent,verifySyntheticIntent} from './synthetic-submission-intent.mjs';
import {d270Accept,revokeSyntheticIntent,validateD270Fixture,D270_QUESTIONNAIRE,D270_CONSENT,D270_MARKER} from './a05-d270-classifier-db.mjs';
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|');
const fields=['sandboxOnly','questionnaireVersion','manifestIndex','consent','exposures','deletionCommitment'];
const canonical=x=>Array.isArray(x)?x.map(canonical):x!==null&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canonical(x[k])])):x;
function binding(payload){
 const {submissionId,idempotencyKey,...body}=payload;
 if(!exact(body,fields)||body.sandboxOnly!==D270_MARKER||body.questionnaireVersion!==D270_QUESTIONNAIRE||body.consent?.policyVersion!==D270_CONSENT)throw Error('Synthetic fixture required');
 return {commitment:body.deletionCommitment,payloadDigest:createHash('sha256').update(JSON.stringify(canonical(body))).digest('hex'),questionnaireVersion:'FIXTURE_D270_BANK',consentVersion:'FIXTURE_D270_CONSENT'};
}
const deny=()=>({status:403,body:{error:'Invalid or expired synthetic intent'}});
export function createSyntheticIntentIntake({pool,key,clock=()=>new Date(),maintenanceGuard=null}){
 if(process.env.A05_D270_SANDBOX_MODE!=='synthetic-ephemeral-ci'||process.env.PGHOST!=='127.0.0.1'||process.env.PGDATABASE!=='a05_d270_ci')throw Error('Disposable loopback CI only');
 if(!Buffer.isBuffer(key)||key.length!==32)throw Error('Ephemeral key required');
 const secret=Buffer.from(key);
 return Object.freeze({
  issue(body){
   if(!exact(body,fields))throw Error('No client-supplied IDs');
   const now=clock();
   const issued=issueSyntheticIntent(secret,binding(body),now.getTime());
   validateD270Fixture({...body,submissionId:issued.submissionId,idempotencyKey:issued.idempotencyKey},now);
   return issued;
  },
  // No response body is required for withdrawal. The signed claims are
  // untrusted until the entire token and its expiry have been verified.
  async withdraw({token,deletionSecret}={}){
   let expected;
   try{
    if(typeof token!=='string'||token.length>2048||typeof deletionSecret!=='string'||!/^[a-f0-9]{64}$/.test(deletionSecret))return false;
    const c=JSON.parse(Buffer.from(token.split('.')[0],'base64url').toString('utf8'));
    expected=Object.fromEntries(['submissionId','idempotencyKey','commitment','payloadDigest','questionnaireVersion','consentVersion'].map(k=>[k,c[k]]));
    if(!verifySyntheticIntent(secret,token,expected,clock().getTime()))return false;
    const hash=createHash('sha256').update(deletionSecret).digest();
    if(!timingSafeEqual(hash,Buffer.from(expected.commitment,'hex')))return false;
   }catch{return false}
   return revokeSyntheticIntent(pool,expected,expected.commitment,()=>verifySyntheticIntent(secret,token,expected,clock().getTime()));
  },
  async accept({payload,token}={}){
   let expected;
   try{
    if(!exact(payload,[...fields,'submissionId','idempotencyKey']))return deny();
    expected={...binding(payload),submissionId:payload.submissionId,idempotencyKey:payload.idempotencyKey};
    if(!verifySyntheticIntent(secret,token,expected,clock().getTime()))return deny();
   }catch{return deny()}
   // Bind a private copy to avoid mutation across asynchronous lock acquisition.
   const copy=structuredClone(payload);
   return d270Accept(pool,copy,clock(),async db=>{
    if(maintenanceGuard!==null&&await maintenanceGuard(db,clock())!==true)return false;
    return verifySyntheticIntent(secret,token,expected,clock().getTime());
   });
  }
 });
}
