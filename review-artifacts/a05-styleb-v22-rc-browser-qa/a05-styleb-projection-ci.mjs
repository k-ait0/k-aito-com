// CI-only, exact released bridge. No listener and no human data.
import fs from 'node:fs';
import vm from 'node:vm';
import {createHash} from 'node:crypto';
const POLICY='STYLEB_V22_RC_1';
const SHA='28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3';
function guard(){
 if(process.env.A05_D270_SANDBOX_MODE!=='synthetic-ephemeral-ci'||process.env.PGDATABASE!=='a05_d270_ci'||process.env.PGHOST!=='127.0.0.1')throw Error('Style B synthetic CI only');
}
let bridge,axes;
function load(){
 guard();
 if(bridge)return;
 const html=fs.readFileSync(process.env.A05_STYLEB_EXACT_HTML,'utf8');
 if(createHash('sha256').update(html).digest('hex')!==SHA)throw Error('Exact RC hash mismatch');
 function block(id){const m=html.match(new RegExp('<script id="'+id+'"[^>]*>([\\s\\S]*?)</script>'));if(!m)throw Error('Missing '+id);return m[1]}
 axes=JSON.parse(block('data')).axes;
 const bundle=block('a05b-v15-bundle'),cut=bundle.indexOf(',assets={');
 if(cut<=0)throw Error('Unknown bridge format');
 const ctx=vm.createContext({});
 vm.runInContext(bundle.slice(0,cut)+';globalThis.bridge=api.bridge;})();',ctx,{timeout:1000});
 bridge=ctx.bridge;
}
export function computeStyleBProjection(v){
 load();
 const result=bridge(v.initial.stats,v.latest.yn,axes);
 if(result.status==='WITHHELD'&&!result.display)return {state:'WITHHELD',slot:null,color:null};
 if(result.status!=='RESEARCH_PREVIEW'||!result.display||! /^(SA|SC|CA|CC)-[01][01]$/.test(result.display.slot)||!['R','B','Y','G'].includes(result.display.accent))throw Error('Unexpected projection');
 return {state:result.status,slot:result.display.slot,color:result.display.accent};
}
export async function insertStyleBProjection(db,submissionId,v){
 guard();
 const p=computeStyleBProjection(v);
 await db.query('INSERT INTO a05_analytics.styleb_snapshots (submission_id,policy_version,state,motif_slot,color_code) VALUES ($1,$2,$3,$4,$5)',[submissionId,POLICY,p.state,p.slot,p.color]);
 return p;
}
