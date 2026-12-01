import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {generateKeyPair,SignJWT} from 'jose';
import pg from 'pg';
import {createSyntheticAdminGate,FIXTURE_ISSUER,FIXTURE_AUDIENCE} from './styleb-admin-gate-ci.mjs';
import {createReportingHandler} from './styleb-reporting-http-ci.mjs';
const pool=new pg.Pool({max:2});
const {publicKey,privateKey}=await generateKeyPair('RS256');
const now=new Date(),sec=Math.floor(now.getTime()/1000);
const gate=createSyntheticAdminGate({verificationKey:publicKey,rolesBySubject:new Map([['reviewer','metrics-reviewer'],['auditor','security-auditor']]),clock:()=>now});
const token=(sub,claims={})=>new SignJWT({iss:FIXTURE_ISSUER,aud:FIXTURE_AUDIENCE,sub,iat:sec-5,exp:sec+60,auth_time:sec-10,acr:'urn:a05:ci:mfa',amr:['pwd','mfa'],...claims}).setProtectedHeader({alg:'RS256',typ:'at+jwt'}).sign(privateKey);
const reviewer=await token('reviewer'),auditor=await token('auditor'),noMfa=await token('reviewer',{amr:['pwd']});
const server=createServer(createReportingHandler({pool,authorize:gate}));
await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
const origin='http://127.0.0.1:'+server.address().port;
async function req(path,t,method='GET'){
 const response=await fetch(origin+path,{method,headers:t?{authorization:'Bearer '+t}:{}});
 assert.equal(response.headers.get('cache-control'),'no-store');assert.equal(response.headers.get('access-control-allow-origin'),null);
 return {status:response.status,data:await response.json()};
}
const m='/v1/ci/admin/metrics',a='/v1/ci/admin/audit';
try{
 for(const [path,t,status,method] of [[m,undefined,401],[m,'bad',401],[m,noMfa,401],[m,auditor,403],[a,reviewer,403],[m,reviewer,404,'POST'],[m+'?role=auditor',reviewer,404],['/v1/ci/admin/responses',reviewer,404]]){
  const r=await req(path,t,method);assert.equal(r.status,status);assert.deepEqual(Object.keys(r.data),['error']);
 }
 const r=await req(m,reviewer);assert.equal(r.status,200);assert.equal(r.data.synthetic,true);
 const d=r.data,sum=(rows,key)=>rows.reduce((n,x)=>n+Number(x[key]),0);
 assert.equal(sum(d.cards,'n'),64);assert.equal(sum(d.types.filter(x=>x.phase==='BASE_30'),'n'),64);
 assert.equal(sum(d.questions.filter(x=>x.phase==='CORE'),'shown_count'),1920);
 assert.ok(!/submission_id|idempotency_key|deletion_token|consent_at|received_at|payload_sha256/.test(JSON.stringify(d)));
 const audit=await req(a,auditor);assert.equal(audit.status,200);assert.ok(audit.data.audit.length>0);assert.equal(audit.data.cards,undefined);
 const many=await Promise.all(Array.from({length:8},(_,i)=>req(i%2?m:a,i%2?reviewer:auditor)));assert.ok(many.every((x,i)=>x.status===200&&(i%2?Array.isArray(x.data.cards)&&!x.data.audit:Array.isArray(x.data.audit)&&!x.data.cards)));
 console.log('PASS 8 denied HTTP requests, reviewer totals 64/1920, audit separation, 8 concurrent requests, no raw data');
 // Test environment guard cannot be disabled by an API client.
 process.env.A05_AUTH_MODE='disabled';assert.equal((await req(m,reviewer)).status,503);
 assert.throws(()=>createReportingHandler({pool,authorize:gate}),/CI only/);
 console.log('PASS disabled CI guard fails closed');
}finally{await new Promise(resolve=>server.close(resolve));await pool.end()}
