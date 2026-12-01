'use strict';
// Candidate preflight only: never tag candidate returns as observed or hand them to a simulator.
const {normalizeDomesticIndexCandidate}=require('./domestic-index-candidate.cjs');
const {convertUsdReturnCandidate}=require('./usd-return-candidate.cjs');
const {prepareJpCpiCandidate}=require('./jp-cpi-candidate.cjs');
const {inspectObservedCoverage}=require('./observed-coverage-preflight.cjs');
function inspectCandidateCpiIntegration(input){
 const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
 const exact=(o,keys,label)=>{if(!o||typeof o!=='object'||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o))||Object.keys(o).length!==keys.length||keys.some(k=>!own(o,k)))throw Error('Invalid '+label);};
 exact(input,['assets','cpi','horizons_months'],'integration input');
 if(!Array.isArray(input.assets)||input.assets.length<1||input.assets.length>12)throw Error('Expected 1..12 candidate assets');
 if(!Array.isArray(input.horizons_months))throw Error('Explicit horizon list required');
 const cpi=prepareJpCpiCandidate(input.cpi);
 const normalized=input.assets.map(a=>{
  exact(a,['kind','input'],'asset candidate');
  if(a.kind==='DOMESTIC_INDEX')return normalizeDomesticIndexCandidate(a.input);
  if(a.kind==='USD_RETURN')return convertUsdReturnCandidate(a.input);
  throw Error('Unsupported candidate kind');
 });
 const coverage=inspectObservedCoverage({series:normalized.map(a=>({asset_id:a.asset_id,months:a.candidate_returns.map(r=>r.month)})),cpi_months:cpi.candidate_levels.map(r=>r.month),horizons_months:input.horizons_months});
 return {schema:'KAITO_CANDIDATE_CPI_INTEGRATION_V1',status:'COVERAGE_ONLY_NOT_ADMITTED',source_authenticated:false,source_rights_approved:false,private_research_approved:false,publication_approved:false,real_data_connected:false,simulation_performed:false,returns_basis:'NOMINAL_JPY_NO_CPI_DEFLATION',expense_policy:'CPI_LINK_LIVING_ONLY_AFTER_ADMISSION',cpi_vintage_policy:cpi.vintage_policy,cpi_reference_policy:'CASHFLOW_BOUNDARY',cpi_months:cpi.candidate_months,cpi_excluded_provisional_months:cpi.excluded_provisional_months,asset_candidate_months:normalized.map(a=>({asset_id:a.asset_id,months:a.candidate_months})),coverage,notice:'Only normalized candidate calendar coverage. No market or CPI values returned. No actual source authentication; no historical probability or investment result.'};
}
module.exports={inspectCandidateCpiIntegration};
