'use strict';
// Independent CPI-only evidence QA. No execution or publication authorization.
const {createHash}=require('node:crypto');
const {parseEstatRaw,csvRecords}=require('./private-normalization-parity.cjs');
const {canonicalRows}=require('./private-canonical-csv.cjs');
const {monthSerial}=require('./cashflow-core.cjs');
const H='JP_CPI_HEADLINE_2025_LINKED', E='JP_CPI_EX_RENT_2025_LINKED';
const PINS=Object.freeze({headline:'29b63b7aa5cba598b6ab9d7fff839094a5068004bcd571afd20344e14e847c41',ex_rent:'42b396d0e71fa2105de064de167bd09f3a878bda542648cca816f03402a1e57f',canonical:'18da76e236057e1f59b2e7b224bfb7b0f2186d5586139d14b26c701ba74c36cc'});
const hash=b=>createHash('sha256').update(b).digest('hex');
const exact=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.prototype.hasOwnProperty.call(o,k)))throw Error('Invalid CPI evidence structure');};
const decimal=s=>String(s).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'');
function pin(b,p){if(!Buffer.isBuffer(b)||b.length<1||b.length>16*1024*1024||typeof p!=='string'||!/^[a-f0-9]{64}$/.test(p)||hash(b)!==p)throw Error('CPI byte pin mismatch');}
function coverage(map,first,last,n){const keys=[...map.keys()];if(keys.length!==n||keys[0]!==first||keys.at(-1)!==last||keys.some((m,i)=>i>0&&monthSerial(m)!==monthSerial(keys[i-1])+1))throw Error('CPI coverage mismatch');}
function readPair(files,pins,last){
 exact(files,['headline','ex_rent']);exact(pins,['headline','ex_rent']);
 for(const k of ['headline','ex_rent'])pin(files[k],pins[k]);
 const head=parseEstatRaw(files.headline,{category:'0001',label:'総合',seriesId:H});
 const ex=parseEstatRaw(files.ex_rent,{category:'0163',label:'持家の帰属家賃を除く総合',seriesId:E});
 // Validate the cross-check column label independently; code alone is insufficient.
 const r=csvRecords(new TextDecoder('shift_jis',{fatal:true}).decode(files.headline));
 if(r[0][r[2].indexOf('0163')]!=='持家の帰属家賃を除く総合')throw Error('CPI crosscheck label mismatch');
 const plus=last==='2026-10'?1:0;
 coverage(head.values,'1970-01',last,681+plus);coverage(ex.values,'1946-08',last,962+plus);
 let overlap=0;
 for(const [m,v] of head.exRentCrosscheck){if(!ex.values.has(m)||decimal(v)!==decimal(ex.values.get(m)))throw Error('Independent ex-rent value mismatch');if(head.values.has(m))overlap++;}
 if(overlap!==681+plus)throw Error('Incomplete independent ex-rent overlap');
 return {head:head.values,ex:ex.values,overlap};
}
function historical(files,pins){
 exact(files,['headline','ex_rent','canonical']);exact(pins,['headline','ex_rent','canonical']);pin(files.canonical,pins.canonical);
 const pair=readPair({headline:files.headline,ex_rent:files.ex_rent},{headline:pins.headline,ex_rent:pins.ex_rent},'2026-09');
 const rows=canonicalRows(files.canonical,{label:'CPI only',allowedSeries:new Set([H,E])});
 if(rows.length!==1643)throw Error('Canonical CPI count mismatch');
 for(const r of rows){const h=r.series_id===H, map=h?pair.head:pair.ex;
  const expected={unit:'INDEX_2025_100',currency:'NOT_APPLICABLE',series_kind:'CPI_LEVEL',origin:'OBSERVED',source_id:'ESTAT',seasonal_adjustment:'NSA',raw_response_sha256:h?pins.headline:pins.ex_rent};
  if(Object.entries(expected).some(([k,v])=>r[k]!==v))throw Error('Canonical CPI metadata mismatch');
  if(!map.has(r.month)||decimal(map.get(r.month))!==decimal(r.value))throw Error('Canonical CPI value mismatch');
 }
 return pair;
}
function flags(){return {source_authenticated_here:false,private_research_authorized:false,publication_approved:false,eligible_for_execution:false,real_data_connected:false,historical_asof_approved:false,vintage_policy:'RETROSPECTIVE_REVISED_NOT_ASOF'};}
function inspectCpiHistoricalCandidate(files,pins){const r=historical(files,pins);return {status:'CPI_BYTE_AND_NUMERIC_PARITY_ONLY',headline_months:r.head.size,ex_rent_months:r.ex.size,canonical_rows:1643,independent_ex_rent_overlap:r.overlap,...flags()};}
function inspectCpiOctoberCandidate(files,pins,updated,updatePins){
 const old=historical(files,pins),next=readPair(updated,updatePins,'2026-10');
 const revisions={headline:0,ex_rent:0};
 for(const [key,prop] of [['headline','head'],['ex_rent','ex']])for(const [m,v] of old[prop])if(decimal(v)!==decimal(next[prop].get(m)))revisions[key]++;
 // Published one-decimal reference checks, not inferred from the 3dp reference file.
 const display_match=decimal(old.head.get('2026-09'))==='102.2'&&decimal(old.ex.get('2026-09'))==='102.5'&&decimal(next.head.get('2026-10'))==='103.1'&&decimal(next.ex.get('2026-10'))==='103.5';
 return {status:revisions.headline||revisions.ex_rent||!display_match?'HOLD_REVISION_OR_DISPLAY_MISMATCH':'OCTOBER_CANDIDATE_PARITY_ONLY',prior_canonical_rows:1643,updated_headline_months:next.head.size,updated_ex_rent_months:next.ex.size,prior_revision_counts:revisions,display_reference_match:display_match,append_performed:false,...flags()};
}
function inspectPinnedCpi(files){return inspectCpiHistoricalCandidate(files,PINS);}
function inspectPinnedCpiOctober(files,updated,updatePins){return inspectCpiOctoberCandidate(files,PINS,updated,updatePins);}
module.exports={inspectPinnedCpi,inspectPinnedCpiOctober,inspectCpiHistoricalCandidate,inspectCpiOctoberCandidate};
