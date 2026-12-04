// Synthetic contract only: no HTTP, real intake, persistent keys or respondent data.
import {createHmac,randomUUID,timingSafeEqual} from 'node:crypto';
const DOMAIN='a05-synthetic-intent-v1.';
const TTL=900000;
const hex=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(x);
const clock=x=>Number.isSafeInteger(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER-TTL;
const version=x=>typeof x==='string'&&/^FIXTURE_[A-Z0-9_]{1,64}$/.test(x);
const exact=(x,fields)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===fields.slice().sort().join('|');
const claims=['purpose','submissionId','idempotencyKey','commitment','payloadDigest','questionnaireVersion','consentVersion','issuedAt','expiresAt'];
function keyCheck(key){if(!Buffer.isBuffer(key)||key.length!==32)throw Error('Require 32-byte synthetic key')}
function sign(key,body){return createHmac('sha256',key).update(DOMAIN+body).digest()}
function validBinding(b){return exact(b,['commitment','payloadDigest','questionnaireVersion','consentVersion'])&&hex(b.commitment)&&hex(b.payloadDigest)&&version(b.questionnaireVersion)&&version(b.consentVersion)}
export function issueSyntheticIntent(key,binding,now){
 keyCheck(key);
 if(!validBinding(binding)||!clock(now))throw Error('Invalid fixture binding or clock');
 const c={purpose:'SYNTHETIC_ONLY',submissionId:randomUUID(),idempotencyKey:randomUUID(),...binding,issuedAt:now,expiresAt:now+TTL};
 const body=Buffer.from(JSON.stringify(c)).toString('base64url');
 return {token:body+'.'+sign(key,body).toString('base64url'),submissionId:c.submissionId,idempotencyKey:c.idempotencyKey,expiresAt:c.expiresAt};
}
export function verifySyntheticIntent(key,token,expected,now){
 try{
  keyCheck(key);
  if(!clock(now)||typeof token!=='string'||token.length>2048||!exact(expected,['submissionId','idempotencyKey','commitment','payloadDigest','questionnaireVersion','consentVersion']))return false;
  const parts=token.split('.');
  if(parts.length!==2||!parts.every(x=>/^[A-Za-z0-9_-]+$/.test(x)))return false;
  const [body,mac]=parts,provided=Buffer.from(mac,'base64url');
  if(provided.length!==32||provided.toString('base64url')!==mac||!timingSafeEqual(sign(key,body),provided))return false;
  const raw=Buffer.from(body,'base64url');
  if(raw.toString('base64url')!==body)return false;
  const c=JSON.parse(raw.toString('utf8'));
  if(!exact(c,claims)||c.purpose!=='SYNTHETIC_ONLY'||!uuid(c.submissionId)||!uuid(c.idempotencyKey)||!clock(c.issuedAt)||c.expiresAt!==c.issuedAt+TTL||now<c.issuedAt||now>=c.expiresAt)return false;
  if(!validBinding({commitment:c.commitment,payloadDigest:c.payloadDigest,questionnaireVersion:c.questionnaireVersion,consentVersion:c.consentVersion}))return false;
  return Object.keys(expected).every(k=>expected[k]===c[k]);
 }catch{return false}
}
