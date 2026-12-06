// Local-only fixture candidate. No Wrangler deployment configuration.
const DAY=86400000,TTL=900000,HOUR=3600000;
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
const hex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(s);
const exact=(x,keys)=>x!==null&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).sort().join('|')===keys.slice().sort().join('|');
const b64=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
const un64=s=>{if(!/^[A-Za-z0-9_-]+$/.test(s))throw Error('invalid');const a=Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0));if(b64(a)!==s)throw Error('invalid');return a};
const sha=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s))),x=>x.toString(16).padStart(2,'0')).join('');
const clock=n=>Number.isSafeInteger(n)&&n>=0&&n<Number.MAX_SAFE_INTEGER-90*DAY;
const generation=s=>typeof s==='string'&&/^FIXTURE_[A-Za-z0-9_-]{1,48}$/.test(s);
const fields=['fixture','version','ageConfirmed','consented','answers','commitment'];
function validate(b){
 if(!exact(b,fields)||b.fixture!=='SYNTHETIC_ONLY'||b.version!=='FIXTURE_30_V1'||b.ageConfirmed!==true||b.consented!==true||!hex(b.commitment)||!Array.isArray(b.answers)||b.answers.length!==30||!b.answers.every(n=>Number.isInteger(n)&&n>=1&&n<=7))throw Error('invalid fixture');
 return JSON.stringify(fields.map(k=>b[k]));
}
const result=(status,body={})=>({status,body});
export async function createLocalCandidate({db,key,generationId,now=()=>Date.now(),mode}){
 if(mode!=='LOCAL_SYNTHETIC_ONLY'||!generation(generationId)||!(key instanceof Uint8Array)||key.byteLength!==32)throw Error('Local fixture only');
 const hmac=await crypto.subtle.importKey('raw',key,{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
 const sign=async c=>{const s=b64(enc.encode(JSON.stringify(c)));return s+'.'+b64(await crypto.subtle.sign('HMAC',hmac,enc.encode('a05-local-v1.'+s)))};
 const verify=async token=>{
  try{
   if(typeof token!=='string'||token.length>2048)return null;
   const [s,m,...extra]=token.split('.');if(extra.length||!s||!m)return null;
   if(!await crypto.subtle.verify('HMAC',hmac,un64(m),enc.encode('a05-local-v1.'+s)))return null;
   const c=JSON.parse(dec.decode(un64(s))),t=now();
   if(!clock(t)||!exact(c,['purpose','generation','id','idem','commitment','digest','issued','expires'])||c.purpose!=='SYNTHETIC_ONLY'||c.generation!==generationId||!uuid(c.id)||!uuid(c.idem)||c.id===c.idem||!hex(c.commitment)||!hex(c.digest)||!clock(c.issued)||c.expires!==c.issued+TTL||t<c.issued||t>=c.expires)return null;
   return c;
  }catch{return null}
 };
 const prep=(s,...args)=>db.prepare(s).bind(...args);
 const isReady="EXISTS(SELECT 1 FROM control WHERE singleton=1 AND generation=? AND ready=1 AND verified_ms<=? AND verified_ms>?)";
 const sameGeneration="EXISTS(SELECT 1 FROM control WHERE singleton=1 AND generation=?)";
 const readyArgs=t=>[generationId,t,t-2*HOUR];
 const lookup=c=>prep('SELECT state,idem,digest FROM receipts WHERE submission_id=?',c.id);
 return Object.freeze({
  async issue(body){
   const digest=await sha(validate(body)),t=now();if(!clock(t))throw Error('invalid clock');
   const r=await prep('SELECT 1 AS ok WHERE '+isReady,...readyArgs(t)).first();if(!r)return result(503);
   const c={purpose:'SYNTHETIC_ONLY',generation:generationId,id:crypto.randomUUID(),idem:crypto.randomUUID(),commitment:body.commitment,digest,issued:t,expires:t+TTL};
   return result(200,{token:await sign(c),id:c.id,expires:c.expires});
  },
  async accept(body,token){
   let d;try{d=await sha(validate(body))}catch{return result(400)}
   const c=await verify(token);if(!c||c.digest!==d||c.commitment!==body.commitment)return result(403);
   const t=now();if(!clock(t)||t<c.issued||t>=c.expires)return result(403);
   const r=await db.batch([
    prep("INSERT INTO receipts(submission_id,idem,state,received_ms,commitment,digest,answers) SELECT ?,?,'ACTIVE',?,?,?,? WHERE "+isReady+" AND NOT EXISTS(SELECT 1 FROM receipts WHERE submission_id=? OR idem=?) AND COALESCE((SELECT n FROM daily_counts WHERE day=?),0)<100",c.id,c.idem,t,c.commitment,c.digest,JSON.stringify(body.answers),...readyArgs(t),c.id,c.idem,Math.floor(t/DAY)),
    lookup(c)]);
   const row=r[1].results[0];
   if(r[0].meta.changes===1)return result(201,{id:c.id});
   if(row?.state==='ACTIVE'&&row.idem===c.idem&&row.digest===c.digest)return result(200,{id:c.id});
   return result(row?409:503);
  },
  async cancel(token,secret){
   const c=await verify(token);if(!c||!hex(secret)||await sha(secret)!==c.commitment)return result(403);
   const t=now();if(!clock(t)||t<c.issued||t>=c.expires)return result(403);
   const r=await db.batch([
    prep("INSERT INTO receipts(submission_id,idem,state,deleted_ms) SELECT ?,?,'DELETED',? WHERE "+sameGeneration+" AND NOT EXISTS(SELECT 1 FROM receipts WHERE submission_id=? OR idem=?)",c.id,c.idem,t,generationId,c.id,c.idem),
    prep("UPDATE receipts SET state='DELETED',deleted_ms=?,received_ms=NULL,commitment=NULL,digest=NULL,answers=NULL WHERE submission_id=? AND idem=? AND state='ACTIVE' AND commitment=? AND "+sameGeneration,t,c.id,c.idem,c.commitment,generationId),
    lookup(c)]);
   return result(r[2].results[0]?.state==='DELETED'&&r[2].results[0].idem===c.idem?200:403);
  },
  async remove(id,secret){
   if(!uuid(id)||!hex(secret))return result(403);
   const h=await sha(secret),t=now();if(!clock(t))return result(403);
   const r=await prep("UPDATE receipts SET state='DELETED',deleted_ms=?,received_ms=NULL,commitment=NULL,digest=NULL,answers=NULL WHERE submission_id=? AND state='ACTIVE' AND commitment=? AND "+sameGeneration,t,id,h,generationId).run();
   return result(r.meta.changes===1?200:403);
  },
  // Offline test-only maintenance. Evidence of provider retention NOT implied.
  async maintain(){
   const t=now();if(!clock(t))throw Error('invalid clock');
   const r=await db.batch([
    prep("UPDATE control SET ready=0 WHERE singleton=1 AND generation=?",generationId),
    prep("UPDATE receipts SET state='DELETED',deleted_ms=?,received_ms=NULL,commitment=NULL,digest=NULL,answers=NULL WHERE state='ACTIVE' AND received_ms<=? AND "+sameGeneration,t,t-81*DAY,generationId),
    prep("DELETE FROM receipts WHERE state='DELETED' AND deleted_ms<=? AND "+sameGeneration,t-6*DAY,generationId),
    prep("DELETE FROM daily_counts WHERE day<? AND "+sameGeneration,Math.floor(t/DAY)-1,generationId),
    prep("UPDATE control SET ready=1,verified_ms=? WHERE singleton=1 AND generation=?",t,generationId)]);
   return {ready:r[4].meta.changes===1,expired:r[1].meta.changes,erased:r[2].meta.changes};
  },
  // Internal fixture-only aggregate. No public route, no classification claim.
  async count(){const r=await prep("SELECT count(*) AS n FROM receipts WHERE state='ACTIVE' AND received_ms>? AND "+sameGeneration,now()-81*DAY,generationId).first();return r.n}
 });
}
