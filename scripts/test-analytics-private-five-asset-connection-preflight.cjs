'use strict';
// Synthetic fixture only, including every evidence-role placeholder.
const {createHash}=require('node:crypto');
const {inspectFiveAssetConnection}=require('../lib/analytics/private-five-asset-connection-preflight.cjs');
const {normalizeDomesticIndexCandidate}=require('../lib/analytics/domestic-index-candidate.cjs');
const {convertUsdReturnCandidate}=require('../lib/analytics/usd-return-candidate.cjs');
const {prepareJpCpiCandidate}=require('../lib/analytics/jp-cpi-candidate.cjs');
const {runRollingPortfolioLifecycle}=require('../lib/analytics/rolling-portfolio-lifecycle.cjs');
const {runRollingPortfolioCpiLinked}=require('../lib/analytics/rolling-portfolio-cpi.cjs');
const {toCoreDraft}=require('../research/analytics/analytics-observed-draft.js');
function run(){
 let n=0;const ok=(v,l)=>{if(!v)throw Error(l);n++;};const reject=(f,l)=>{let bad=false;try{f()}catch{bad=true}ok(bad,l);};
 const hash=b=>createHash('sha256').update(b).digest('hex');
 const days=Array.from({length:25},(_,i)=>{const k=2019*12+11+i;return String(Math.floor(k/12))+'-'+String(k%12+1).padStart(2,'0');});
 const months=days.slice(1);
 const contracts={JP_EQUITY:['JPX','TOPIX（配当込み）','INDEX_TOTAL_RETURN'],JP_BONDS:['NOMURA_BPI','NOMURA-BPI 総合（配当・利息込み指数）','BOND_TOTAL_RETURN'],REIT:['JPX','東証REIT指数（配当込み）、海外REITは別契約','INDEX_TOTAL_RETURN'],US_EQUITY:['SPDJI','S&P 500 Total Return','INDEX_TOTAL_RETURN'],US_BONDS:['BLOOMBERG_INDEX','Bloomberg US Aggregate Bond Index','BOND_TOTAL_RETURN'],FX:['FED_BOARD','H.10 USD/JPY（円/米ドル）','FX_RATE'],CPI_JP:['ESTAT','日本CPI全国総合（月次、原系列）','CPI_LEVEL']};
 const assets=['JP_EQUITY','JP_BONDS','REIT','US_EQUITY','US_BONDS'];
 const levels=days.map(month=>({month,level:100,month_status:'COMPLETE_REPORTED'}));
 const fx={source_id:'FED_BOARD',source_channel:'H10_ACTIVE_JAPAN_HISTORY',source_url:'https://www.federalreserve.gov/releases/h10/hist/dat00_ja.htm',quote:'JPY_PER_USD',aggregation:'LAST_AVAILABLE_OBSERVED_IN_MONTH',monthly_levels:days.map((month,i)=>({month,value:100+i,month_status:'COMPLETE_OBSERVED'}))};
 const cpi={source_id:'ESTAT',series_id:'JP_CPI_HEADLINE_2025_LINKED',series_kind:'CPI_LEVEL',unit:'INDEX_2025_100',seasonal_adjustment:'NSA',vintage_policy:'RETROSPECTIVE_REVISED_NOT_ASOF',levels:days.map((month,i)=>({month,value:100+i,month_status:'COMPLETE_REPORTED'}))};
 const p=Object.fromEntries(assets.map((asset_id,i)=>{
   const [provider_id,series_contract,series_kind]=contracts[asset_id];
   const common={asset_id,provider_id,series_contract,series_kind};
   return [asset_id,i<3?{...common,currency:'JPY',measure:'TOTAL_RETURN_INDEX_LEVEL',observation_convention:'MONTH_END_LAST_OBSERVED_TRADING_DAY',levels}:{...common,currency:'USD',return_unit:'DECIMAL_MONTHLY',hedge:'UNHEDGED',monthly_returns:months.map(month=>({month,monthly_return:0,month_status:'COMPLETE_REPORTED'}))}];
 }));
 const all={...p,FX:fx,CPI_JP:cpi};
 function fixture(mode='CPI',payload=all,selected=assets){
  const files=new Map(),ids=[...selected,...(selected.some(x=>x==='US_EQUITY'||x==='US_BONDS')?['FX']:[]),...(mode==='CPI'?['CPI_JP']:[])];
  const series=ids.map(id=>{const [provider_id,series_contract,series_kind]=contracts[id];return {series_id:id,provider_id,series_contract,series_kind,artifacts:['ORIGINAL','CANONICAL','INDEPENDENT_QA','PRIVATE_RIGHTS_REVIEW'].map(role=>{const artifact_id=id+'_'+role;const bytes=Buffer.from(role==='CANONICAL'?JSON.stringify({schema:'KAITO_PRIVATE_NORMALIZED_INPUT_V1',series_id:id,input:payload[id]}):'SYNTHETIC '+id+' '+role);files.set(artifact_id,bytes);return {artifact_id,role,sha256:hash(bytes),bytes:bytes.length};})};});
  const manifest_bytes=Buffer.from(JSON.stringify({schema:'KAITO_PRIVATE_INTAKE_MANIFEST_V1',registry_blob:'4868c921233540396d3e21fd77fa1edd70a10926',snapshot_blob:'8e624bc89c0d30f8153994272ae7bc38d7f94276',series}));
  const draft={assets:selected.map(asset_id=>({asset_id,initial_yen:200000,weight_bps:10000/selected.length})),horizon_years:1,cashflow_timing:'MONTH_START',expense_mode:mode,monthly_contribution_yen:0,monthly_living_yen:10000,rebalance:{mode:'PERIODIC',interval_months:12},pensions:[],one_time_events:[]};
  return {intake:{asset_ids:selected,expense_mode:mode,manifest_bytes,expected_manifest_sha256:hash(manifest_bytes),files},draft};
 }
 const fixed=inspectFiveAssetConnection(fixture('FIXED')),linked=inspectFiveAssetConnection(fixture());
 ok(fixed.candidate_windows===13&&linked.candidate_windows===13,'5 asset coverage');
 ok(linked.required_series.length===7&&fixed.required_series.length===6,'FX/CPI dependencies');
 ok(!linked.eligible_for_execution&&!linked.simulation_performed&&!linked.source_authenticated&&!linked.private_research_authorized&&!linked.publication_approved&&linked.actual_eligible_windows===null,'no admission');
 ok(!JSON.stringify(linked).includes('monthly_return')&&!JSON.stringify(linked).includes('candidate_levels'),'no market values');
 ok(fixed.coverage.excluded_cpi_gap_windows===null&&fixed.coverage.cpi_boundary===null,'fixed no CPI');
 const missing=fixture();missing.intake.files.delete('JP_EQUITY_ORIGINAL');
 ok(inspectFiveAssetConnection(missing).status==='HOLD_INCOMPLETE_BYTE_INVENTORY','missing original');
 const tamper=fixture();tamper.intake.files.set('JP_EQUITY_CANONICAL',Buffer.from('tampered'));reject(()=>inspectFiveAssetConnection(tamper),'tamper');
 const bad=fixture();bad.draft.horizon_years=31;reject(()=>inspectFiveAssetConnection(bad),'horizon');
 reject(()=>inspectFiveAssetConnection({...fixture(),publication_approved:true}),'approval field');
 const wrong=fixture();wrong.draft.expense_mode='FIXED';reject(()=>inspectFiveAssetConnection(wrong),'draft CPI mismatch');
 const selection=fixture();selection.draft.assets=[{asset_id:'JP_EQUITY',initial_yen:1000000,weight_bps:10000}];reject(()=>inspectFiveAssetConnection(selection),'draft asset mismatch');
 reject(()=>inspectFiveAssetConnection(fixture('CPI',{...all,JP_EQUITY:{...p.JP_EQUITY,asset_id:'JP_BONDS'}})),'identity');
 reject(()=>inspectFiveAssetConnection(fixture('CPI',{...all,US_EQUITY:{...p.US_EQUITY,fx}})),'detached FX');
 const gap={...all,CPI_JP:{...cpi,levels:cpi.levels.slice(1)}};
 ok(inspectFiveAssetConnection(fixture('CPI',gap)).candidate_windows===12,'CPI prior month gap');
 const end=fixture('CPI',gap);end.draft.cashflow_timing='MONTH_END';
 ok(inspectFiveAssetConnection(end).candidate_windows===13,'CPI end boundary');
 // Removing Dec 2020 removes returns for Dec 2020 and Jan 2021; two 11-month blocks remain.
 const marketGap={...all,JP_EQUITY:{...p.JP_EQUITY,levels:levels.filter((_,i)=>i!==12)}};
 const g=inspectFiveAssetConnection(fixture('FIXED',marketGap));
 ok(g.candidate_windows===0&&g.coverage.common_return_months===22,'no gap bridging');
 const short=fixture();short.draft.horizon_years=3;ok(inspectFiveAssetConnection(short).candidate_windows===0,'insufficient history');
 ok(inspectFiveAssetConnection(fixture('FIXED',all,['JP_EQUITY'])).required_series.length===1,'domestic no FX');
 // Only these locally constructed synthetic fixtures are evaluated in Core.
 const normalized=assets.map((id,i)=>i<3?normalizeDomesticIndexCandidate(p[id]):convertUsdReturnCandidate({...p[id],fx}));
 const market=months.map(month=>({month,origin:'SYNTHETIC',asset_returns:Object.fromEntries(normalized.map(s=>[s.asset_id,s.candidate_returns.find(r=>r.month===month).monthly_return]))}));
 const syntheticCpi=prepareJpCpiCandidate(cpi).candidate_levels.map(r=>({...r,origin:'SYNTHETIC',source_id:'SYNTHETIC_FIXTURE',series_id:'JP_CPI_HEADLINE_2025_LINKED',series_kind:'CPI_LEVEL',unit:'INDEX_2025_100',seasonal_adjustment:'NSA'}));
 for(const cashflow_timing of ['MONTH_START','MONTH_END']){
  const d=fixture().draft;d.cashflow_timing=cashflow_timing;
  const plan=toCoreDraft(d);
  const common={monthly_market_returns:market,horizon_months:plan.horizon_months,portfolio:plan.portfolio,cashflow_plan:plan.cashflow_plan,market_mode:'SYNTHETIC_DEMO',cashflow_timing};
  const r=runRollingPortfolioLifecycle(common);
  const c=runRollingPortfolioCpiLinked({...common,cpi_reference_policy:'CASHFLOW_BOUNDARY',jp_cpi_monthly_levels:syntheticCpi});
  ok(r.complete_windows===fixed.candidate_windows&&c.complete_windows===linked.candidate_windows,'Core window parity '+cashflow_timing);
  ok(r.input_concordance_audited_windows===13&&c.input_concordance_audited_windows===13,'Core audit '+cashflow_timing);
  ok(!c.future_probability_claim&&c.historical_funded_fraction===null&&c.market_mode==='SYNTHETIC_DEMO','synthetic provenance');
 }
 console.log('PASS five asset connection preflight assertions:',n);return n;
}
module.exports={run};if(require.main===module)run();
