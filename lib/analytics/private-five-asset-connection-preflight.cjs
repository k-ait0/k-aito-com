'use strict';
// Byte-bound candidate coverage only. Never constructs observed engine inputs.
const {inspectPrivateIntakeBundle}=require('./private-intake-byte-gate.cjs');
const {normalizeDomesticIndexCandidate}=require('./domestic-index-candidate.cjs');
const {convertUsdReturnCandidate}=require('./usd-return-candidate.cjs');
const {prepareJpCpiCandidate}=require('./jp-cpi-candidate.cjs');
const {inspectObservedCoverage}=require('./observed-coverage-preflight.cjs');
const draftModel=require('../../research/analytics/analytics-observed-draft.js');
const domestic=new Set(['JP_EQUITY','JP_BONDS','REIT']);
const usd=new Set(['US_EQUITY','US_BONDS']);
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
function exact(x,keys){if(!x||typeof x!=='object'||Array.isArray(x)||![Object.prototype,null].includes(Object.getPrototypeOf(x))||Object.keys(x).length!==keys.length||keys.some(k=>!own(x,k)))throw Error('Unexpected connection input');}
function readJson(bytes,max=2*1024*1024){if(!Buffer.isBuffer(bytes)||bytes.length<1||bytes.length>max)throw Error('Invalid normalized input bytes');return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}
function inspectFiveAssetConnection(input){
 exact(input,['intake','draft']);
 const {intake,draft}=input;
 const gate=inspectPrivateIntakeBundle(intake);
 const plan=draftModel.toCoreDraft(draft);
 const {horizon_months,cashflow_timing,expense_mode}=plan;
 const selected=Object.keys(plan.portfolio.initial_holdings_yen);
 if(selected.length!==intake.asset_ids.length||selected.some(id=>!intake.asset_ids.includes(id))||expense_mode!==intake.expense_mode)throw Error('Draft and evidence selection mismatch');
 const unsupported=selected.filter(id=>!domestic.has(id)&&!usd.has(id));
 const base={schema:'KAITO_FIVE_ASSET_CONNECTION_PREFLIGHT_V1',asset_ids:selected,horizon_months,cashflow_timing,expense_mode,byte_inventory_complete:gate.byte_inventory_complete,required_series:gate.required_series,unsupported_asset_ids:unsupported,source_authenticated:false,independent_qa_verified_here:false,private_research_authorized:false,publication_approved:false,real_data_connected:false,eligible_for_execution:false,simulation_performed:false,actual_eligible_windows:null};
 if(unsupported.length)return {...base,status:'HOLD_UNSUPPORTED_ASSET',candidate_windows:null,coverage:null};
 if(!gate.byte_inventory_complete)return {...base,status:'HOLD_INCOMPLETE_BYTE_INVENTORY',candidate_windows:null,coverage:null};
 const manifest=readJson(intake.manifest_bytes,1024*1024);
 const payloads=new Map();
 for(const s of manifest.series){
   const a=s.artifacts.find(x=>x.role==='CANONICAL');
   const payload=readJson(intake.files.get(a.artifact_id));
   exact(payload,['schema','series_id','input']);
   if(payload.schema!=='KAITO_PRIVATE_NORMALIZED_INPUT_V1'||payload.series_id!==s.series_id)throw Error('Normalized input identity mismatch');
   payloads.set(s.series_id,payload.input);
 }
 const fx=payloads.get('FX');
 const series=selected.map(id=>{
   const p=payloads.get(id);
   if(!p||p.asset_id!==id)throw Error('Asset payload identity mismatch');
   if(usd.has(id)&&own(p,'fx'))throw Error('Detached FX prohibited');
   const out=domestic.has(id)?normalizeDomesticIndexCandidate(p):convertUsdReturnCandidate({...p,fx});
   return {asset_id:id,months:out.candidate_returns.map(x=>x.month)};
 });
 const cpi=expense_mode==='CPI'?prepareJpCpiCandidate(payloads.get('CPI_JP')):null;
 const report=inspectObservedCoverage({series,cpi_months:cpi?cpi.candidate_levels.map(r=>r.month):[],horizons_months:[horizon_months]});
 const w=report.windows[0];
 const count=cpi?w[cashflow_timing==='MONTH_START'?'month_start':'month_end'].complete_windows:w.complete_market_windows;
 return {...base,status:'HOLD_INDEPENDENT_ADMISSION_REQUIRED',candidate_windows:count,coverage:{common_return_months:report.common_return_months,first_common_month:report.first_common_month,last_common_month:report.last_common_month,complete_market_windows:w.complete_market_windows,excluded_market_gap_windows:w.excluded_market_gap_windows,cpi_boundary:cpi?cashflow_timing==='MONTH_START'?'PREVIOUS_CALENDAR_MONTH':'CURRENT_CALENDAR_MONTH':null,excluded_cpi_gap_windows:cpi?w.complete_market_windows-count:null},notice:'Verified artifact bytes and candidate shape only. No source or rights approval. Do not construct OBSERVED engine input from this report.'};
}
module.exports={inspectFiveAssetConnection};
