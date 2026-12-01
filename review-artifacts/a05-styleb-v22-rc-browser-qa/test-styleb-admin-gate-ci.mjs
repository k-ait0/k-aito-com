import assert from 'node:assert/strict';
import {generateKeyPair,SignJWT} from 'jose';
import {createSyntheticAdminGate,FIXTURE_ISSUER,FIXTURE_AUDIENCE} from './styleb-admin-gate-ci.mjs';
const {publicKey,privateKey}=await generateKeyPair('RS256');
const other=await generateKeyPair('RS256');
const now=new Date('2026-12-02T00:00:00Z'),sec=Math.floor(now.getTime()/1000);
const roles=new Map([['fixture-reviewer','metrics-reviewer'],['fixture-auditor','security-auditor']]);
const gate=createSyntheticAdminGate({verificationKey:publicKey,rolesBySubject:roles,clock:()=>now});
const token=async(changes={},key=privateKey,header={alg:'RS256',typ:'at+jwt'})=>new SignJWT({
 iss:FIXTURE_ISSUER,aud:FIXTURE_AUDIENCE,sub:'fixture-reviewer',iat:sec-30,exp:sec+60,auth_time:sec-120,acr:'urn:a05:ci:mfa',amr:['pwd','mfa'],...changes
 }).setProtectedHeader(header).sign(key);
const bearer=t=>'Bearer '+t;
const reject=async(t,status,permission='metrics:read')=>assert.rejects(gate(t,permission),e=>e.status===status&&[401,403].includes(e.status)&&!e.message.includes('fixture'));
const good=bearer(await token());
assert.deepEqual(await gate(good,'metrics:read'),{role:'metrics-reviewer',permission:'metrics:read'});
await reject(good,403,'audit:read');await reject(good,403,'responses:read');await reject(good,403,'submissions:write');
const auditor=bearer(await token({sub:'fixture-auditor',role:'metrics-reviewer'}));
assert.deepEqual(await gate(auditor,'audit:read'),{role:'security-auditor',permission:'audit:read'});
await reject(auditor,403);
await reject(bearer(await token({sub:'unknown',role:'metrics-reviewer'})),403);
const badClaims=[
 {iss:'https://other.invalid'},{aud:'other'},{exp:sec-1},{nbf:sec+1},
 {iat:sec-301},{iat:sec+30},{auth_time:sec-901},{auth_time:sec+1},
 {amr:['pwd']},{acr:'none'},{amr:'mfa'},{sub:null},{exp:undefined},{auth_time:undefined}
];
for(const c of badClaims)await reject(bearer(await token(c)),401);
await reject(bearer(await token({},other.privateKey)),401);
await reject(bearer(await token({},privateKey,{alg:'RS256',typ:'JWT'})),401);
for(const v of [undefined,'','Bearer abc','Basic abc','Bearer '+ 'x'.repeat(8200)])await reject(v,401);
process.env.A05_AUTH_MODE='disabled';
await reject(good,401);
assert.throws(()=>createSyntheticAdminGate({verificationKey:publicKey,rolesBySubject:roles}),/cannot run/);
console.log('PASS signed tokens, issuer/audience/expiry/freshness/MFA claims, role mapping, denied raw/write access, synthetic-only guard; '+badClaims.length+' invalid-claim cases');
