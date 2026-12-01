'use strict';
// Local byte inventory only. No admission, no market rows, no authorization inference.
const {createHash}=require('node:crypto');
const CONTRACTS={"JP_EQUITY":["JPX","TOPIX（配当込み）","INDEX_TOTAL_RETURN"],"US_EQUITY":["SPDJI","S&P 500 Total Return","INDEX_TOTAL_RETURN"],"GLOBAL_EQUITY":["MSCI","MSCI ACWI Net Total Return","INDEX_TOTAL_RETURN"],"JP_BONDS":["NOMURA_BPI","NOMURA-BPI 総合（配当・利息込み指数）","BOND_TOTAL_RETURN"],"US_BONDS":["BLOOMBERG_INDEX","Bloomberg US Aggregate Bond Index","BOND_TOTAL_RETURN"],"CASH_SHORT":["BOJ","円短期金融市場金利を用いたキャッシュ仮定","RATE_MODEL_NOT_TR"],"GOLD":["WORLD_BANK_PINK","Gold (US dollars per troy ounce)","COMMODITY_SPOT"],"REIT":["JPX","東証REIT指数（配当込み）、海外REITは別契約","INDEX_TOTAL_RETURN"],"EM_EQUITY":["MSCI","MSCI Emerging Markets Net Total Return","INDEX_TOTAL_RETURN"],"DEV_EXUS_BONDS":["FTSE_RUSSELL","FTSE World Government Bond Index（対象通貨範囲は別途確定）","BOND_TOTAL_RETURN"],"EXGOLD_COMMODITY":["WORLD_BANK_PINK","Pink Sheet エネルギー/金属/農産物の月次現物価格","COMMODITY_SPOT"],"INFLATION_LINKED":["US_TREASURY","US Treasury TIPS実質イールドカーブによるモデル用入力","REAL_YIELD_MODEL_NOT_TR"],"FX":["FED_BOARD","H.10 USD/JPY（円/米ドル）","FX_RATE"],"CPI_JP":["ESTAT","日本CPI全国総合（月次、原系列）","CPI_LEVEL"]};
const FX_REQUIRED=new Set(['US_EQUITY','US_BONDS','GLOBAL_EQUITY','EM_EQUITY']);
const DOMESTIC=new Set(['JP_EQUITY','JP_BONDS','REIT']);
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const exact=(o,ks)=>{if(!o||typeof o!=='object'||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o))||Object.keys(o).length!==ks.length||ks.some(k=>!own(o,k)))throw Error('Invalid intake structure');};
const sha=s=>typeof s==='string'&&/^[a-f0-9]{64}$/.test(s);
const hash=b=>createHash('sha256').update(b).digest('hex');
const byte=(b,max)=>{if(!Buffer.isBuffer(b)||b.length<1||b.length>max)throw Error('Invalid private artifact bytes');return b;};
const ids=o=>Array.isArray(o)&&o.length>0&&o.length<=12&&Array.from(o).every(x=>typeof x==='string'&&own(CONTRACTS,x)&&!['FX','CPI_JP'].includes(x))&&new Set(o).size===o.length;
function inspectPrivateIntakeBundle(input){
 exact(input,['asset_ids','expense_mode','manifest_bytes','expected_manifest_sha256','files']);
 if(!ids(input.asset_ids)||!['FIXED','CPI'].includes(input.expense_mode))throw Error('Invalid selected assets or expense mode');
 const required=new Set(input.asset_ids);
 if(input.asset_ids.some(x=>FX_REQUIRED.has(x)))required.add('FX');
 if(input.expense_mode==='CPI')required.add('CPI_JP');
 const unsupported=input.asset_ids.filter(x=>!DOMESTIC.has(x)&&!FX_REQUIRED.has(x));
 const manifest=byte(input.manifest_bytes,1024*1024);
 if(!sha(input.expected_manifest_sha256)||hash(manifest)!==input.expected_manifest_sha256)throw Error('Manifest SHA256 mismatch');
 const m=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(manifest));
 exact(m,['schema','registry_blob','snapshot_blob','series']);
 if(m.schema!=='KAITO_PRIVATE_INTAKE_MANIFEST_V1'||m.registry_blob!=='4868c921233540396d3e21fd77fa1edd70a10926'||m.snapshot_blob!=='8e624bc89c0d30f8153994272ae7bc38d7f94276')throw Error('Source registry or snapshot pin mismatch');
 if(!Array.isArray(m.series)||m.series.length>14)throw Error('Invalid manifest series');
 if(!(input.files instanceof Map)||input.files.size>256)throw Error('Private artifact map required');
 const seen=new Set(),artifacts=new Set(),reports=new Map();
 let total=0;
 for(const s of m.series){
   exact(s,['series_id','provider_id','series_contract','series_kind','artifacts']);
   const id=s.series_id;
   if(!required.has(id)||seen.has(id))throw Error('Unexpected or duplicate series');
   seen.add(id);const c=CONTRACTS[id];
   if(s.provider_id!==c[0]||s.series_contract!==c[1]||s.series_kind!==c[2])throw Error('Locked contract mismatch');
   if(!Array.isArray(s.artifacts)||s.artifacts.length<1||s.artifacts.length>32)throw Error('Invalid artifact list');
   const counts={ORIGINAL:0,CANONICAL:0,INDEPENDENT_QA:0,PRIVATE_RIGHTS_REVIEW:0},missing=[];
   for(const a of s.artifacts){
     exact(a,['artifact_id','role','sha256','bytes']);
     if(typeof a.artifact_id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,79}$/.test(a.artifact_id)||artifacts.has(a.artifact_id)||!own(counts,a.role)||!sha(a.sha256)||!Number.isSafeInteger(a.bytes)||a.bytes<1||a.bytes>64*1024*1024)throw Error('Invalid artifact declaration');
     artifacts.add(a.artifact_id);counts[a.role]++;
     total+=a.bytes;if(total>256*1024*1024)throw Error('Bundle size limit');
     if(!input.files.has(a.artifact_id)){missing.push(a.role);continue;}
     const b=byte(input.files.get(a.artifact_id),64*1024*1024);
     if(b.length!==a.bytes||hash(b)!==a.sha256)throw Error('Artifact byte mismatch: '+id+' '+a.role);
   }
   for(const role of ['CANONICAL','INDEPENDENT_QA','PRIVATE_RIGHTS_REVIEW'])if(counts[role]>1)throw Error('Duplicate singleton role');
   const absent=Object.keys(counts).filter(k=>counts[k]===0);
   reports.set(id,{series_id:id,status:absent.length||missing.length?'INCOMPLETE':'BYTE_MATCH_REVIEW_REQUIRED',missing_roles:[...new Set([...absent,...missing])],declared_artifacts:s.artifacts.length,matched_artifacts:s.artifacts.length-missing.length});
 }
 for(const k of input.files.keys())if(!artifacts.has(k))throw Error('Undeclared private artifact');
 const series=[...required].map(id=>reports.get(id)||{series_id:id,status:'MISSING_MANIFEST_SERIES',missing_roles:['ORIGINAL','CANONICAL','INDEPENDENT_QA','PRIVATE_RIGHTS_REVIEW'],declared_artifacts:0,matched_artifacts:0});
 return {schema:'KAITO_PRIVATE_INTAKE_BYTE_GATE_V1',status:'HOLD_INDEPENDENT_REVIEW_REQUIRED',manifest_bytes_match_operator_pin:true,operator_pin_independently_authenticated_here:false,source_authenticated:false,independent_qa_verified_here:false,private_research_authorized:false,publication_approved:false,real_data_connected:false,eligible_for_execution:false,unsupported_asset_ids:unsupported,required_series:series,byte_inventory_complete:series.every(s=>s.status==='BYTE_MATCH_REVIEW_REQUIRED'),notice:'Hash agreement is not publisher authentication, independent QA or legal authorization. Never pass this result to the calculation engine.'};
}
module.exports={inspectPrivateIntakeBundle};
