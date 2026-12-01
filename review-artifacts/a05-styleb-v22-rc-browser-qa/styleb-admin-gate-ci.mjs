// CI-only identity-provider boundary. No real identity, listener or credentials.
import {jwtVerify} from 'jose';
export const FIXTURE_ISSUER='https://a05-ci.invalid';
export const FIXTURE_AUDIENCE='a05-ci-admin-api';
const MFA_ACR='urn:a05:ci:mfa';
const denied=status=>Object.assign(new Error(status===403?'Forbidden':'Unauthorized'),{status});
const allowed={
 'metrics-reviewer':new Set(['metrics:read']),
 'security-auditor':new Set(['audit:read'])
};
export function createSyntheticAdminGate({verificationKey,rolesBySubject,clock=()=>new Date()}){
 if(process.env.A05_AUTH_MODE!=='synthetic-ci-only')throw Error('Synthetic admin gate cannot run in production');
 if(!verificationKey||!(rolesBySubject instanceof Map))throw Error('Missing test trust configuration');
 const roles=new Map(rolesBySubject);
 return async function authorize(authorization,permission){
  if(process.env.A05_AUTH_MODE!=='synthetic-ci-only')throw denied(401);
  const match=typeof authorization==='string'&&authorization.length<=8192&&authorization.match(/^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/);
  if(!match)throw denied(401);
  const now=clock();
  let verified;
  try{
   verified=await jwtVerify(match[1],verificationKey,{
    issuer:FIXTURE_ISSUER,audience:FIXTURE_AUDIENCE,algorithms:['RS256'],
    typ:'at+jwt',requiredClaims:['sub','iat','exp','auth_time','acr','amr'],
    maxTokenAge:'5 minutes',clockTolerance:0,currentDate:now
   });
  }catch{throw denied(401)}
  const p=verified.payload,seconds=Math.floor(now.getTime()/1000);
  if(typeof p.sub!=='string'||!Number.isInteger(p.auth_time)||p.auth_time>seconds||seconds-p.auth_time>900||
    p.acr!==MFA_ACR||!Array.isArray(p.amr)||!p.amr.includes('mfa'))throw denied(401);
  const role=roles.get(p.sub);
  if(!Object.hasOwn(allowed,role)||!allowed[role].has(permission))throw denied(403);
  return Object.freeze({role,permission});
 };
}
