'use strict';
// Product MVP bridge: deterministic synthetic-only, existing engines unchanged.
const {monthSerial,formatMonth}=require('./cashflow-core.cjs');
const {simulatePortfolio}=require('./portfolio-core.cjs');
const {auditPortfolioAgainstInputs}=require('./portfolio-input-audit.cjs');
const {buildRelativeMonthlyCashflows,runRollingPortfolioLifecycle}=require('./rolling-portfolio-lifecycle.cjs');
const {runRollingPortfolioCpiLinked}=require('./rolling-portfolio-cpi.cjs');
const MAX_INPUT=100_000_000_000,MAX_CORE=1_000_000_000_000;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const clone=o=>JSON.parse(JSON.stringify(o));
function freeze(o){if(o&&typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;}
const DEFAULT_CONFIG=freeze({
 horizon_years:20,cashflow_timing:'MONTH_START',annual_cpi_pct:2,stress_profile:'FLAT_RATE',
 portfolio:{assets:[
  {id:'STOCK',label:'株式（仮定）',initial_yen:6_000_000,target_weight:0.6,annual_return_pct:5,shock_annual_return_pct:-30},
  {id:'BOND',label:'債券（仮定）',initial_yen:3_000_000,target_weight:0.3,annual_return_pct:1.5,shock_annual_return_pct:-5},
  {id:'CASH',label:'現金（仮定）',initial_yen:1_000_000,target_weight:0.1,annual_return_pct:0,shock_annual_return_pct:0}
 ],rebalance:{mode:'PERIODIC',interval_months:12}},
 cashflow_plan:{monthly_contribution_yen:0,monthly_living_yen:100_000,pensions:[],one_time_events:[]}
});
function fail(message,fieldId){const e=new Error(message);e.fieldId=fieldId;throw e;}
function shape(o,keys,field){if(!o||typeof o!=='object'||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o)))fail('オブジェクトを指定してください',field);for(const k of Object.keys(o))if(!keys.includes(k))fail('未対応の項目: '+k,field);return o;}
function range(x,min,max,field,integer=false){if(typeof x!=='number'||!Number.isFinite(x)||x<min||x>max||(integer&&!Number.isSafeInteger(x)))fail('範囲外または不正な数値: '+min+'〜'+max,field);return x;}
function money(x,field){return range(x,0,MAX_INPUT,field,true);}
function list(x,min,max,field){if(!Array.isArray(x)||x.length<min||x.length>max||Array.from({length:x.length},(_,i)=>i).some(i=>!own(x,i)))fail(min+'〜'+max+'件で指定してください',field);return x;}
function choice(x,values,field){if(!values.includes(x))fail('未対応の選択肢',field);return x;}
function id(x,re,seen,field){if(typeof x!=='string'||!re.test(x)||['constructor','prototype','__proto__'].includes(x))fail('ID形式が不正です',field);if(seen.has(x))fail('IDが重複しています',field);seen.add(x);return x;}
function label(x,fallback,field,max=40){if(x===undefined)return fallback;if(typeof x!=='string'||!x.trim()||x.length>max)fail('名称を1〜'+max+'文字で指定してください',field);return x.trim();}
const ITEM=/^[A-Za-z][A-Za-z0-9_-]{0,39}$/;
const ASSET=/^[A-Z][A-Z0-9_]{0,31}$/;
const optional=(o,k,d)=>own(o,k)?o[k]:d;
function validateMvpConfig(raw=DEFAULT_CONFIG){
 const c=shape(raw,['horizon_years','cashflow_timing','annual_cpi_pct','stress_profile','portfolio','cashflow_plan'],'config');
 const horizon_years=range(optional(c,'horizon_years',20),1,30,'horizon_years',true),horizon_months=horizon_years*12;
 const cashflow_timing=choice(optional(c,'cashflow_timing','MONTH_START'),['MONTH_START','MONTH_END'],'cashflow_timing');
 const annual_cpi_pct=range(optional(c,'annual_cpi_pct',2),-20,50,'annual_cpi_pct');
 const stress_profile=choice(optional(c,'stress_profile','FLAT_RATE'),['FLAT_RATE','YEAR1_SHOCK'],'stress_profile');
 const p=shape(optional(c,'portfolio',DEFAULT_CONFIG.portfolio),['assets','rebalance'],'portfolio');
 const seen=new Set();
 const assets=list(p.assets,1,12,'assets').map((a,i)=>{
  const f='asset_'+i+'_';shape(a,['id','label','initial_yen','target_weight','annual_return_pct','shock_annual_return_pct'],f+'id');
  const aid=id(a.id,ASSET,seen,f+'id');
  return {id:aid,label:label(a.label,aid,f+'label'),initial_yen:money(a.initial_yen,f+'initial_yen'),target_weight:range(a.target_weight,0,1,f+'target_weight'),annual_return_pct:range(a.annual_return_pct,-95,100,f+'annual_return_pct'),shock_annual_return_pct:range(optional(a,'shock_annual_return_pct',-30),-95,100,f+'shock_annual_return_pct')};
 });
 const total_initial_yen=assets.reduce((s,a)=>s+a.initial_yen,0);
 if(total_initial_yen>MAX_CORE)fail('初期資産合計が計算上限を超えました','assets');
 if(Math.abs(assets.reduce((s,a)=>s+a.target_weight,0)-1)>1e-10)fail('目標配分の合計は100%にしてください','assets_weight_sum');
 const rb=shape(optional(p,'rebalance',{mode:'NONE'}),['mode','interval_months','threshold'],'rebalance_mode');
 const mode=choice(rb.mode,['NONE','PERIODIC','THRESHOLD'],'rebalance_mode');
 if((mode!=='PERIODIC'&&own(rb,'interval_months'))||(mode!=='THRESHOLD'&&own(rb,'threshold')))fail('選択した方式に不要なリバランス項目','rebalance_mode');
 const rebalance=mode==='PERIODIC'?{mode,interval_months:range(rb.interval_months,1,1200,'rebalance_interval_months',true)}:mode==='THRESHOLD'?{mode,threshold:range(rb.threshold,Number.MIN_VALUE,1-Number.EPSILON,'rebalance_threshold')}:{mode};
 const cf=shape(optional(c,'cashflow_plan',DEFAULT_CONFIG.cashflow_plan),['monthly_contribution_yen','monthly_living_yen','pensions','one_time_events'],'cashflow_plan');
 const monthly_contribution_yen=money(optional(cf,'monthly_contribution_yen',0),'monthly_contribution_yen');
 const monthly_living_yen=money(optional(cf,'monthly_living_yen',100000),'monthly_living_yen');
 const ps=new Set(),es=new Set();
 const pensions=list(optional(cf,'pensions',[]),0,20,'pensions').map((x,i)=>{
  const f='pension_'+i+'_';shape(x,['id','label','start_offset_months','end_offset_exclusive','monthly_yen'],f+'id');
  const pid=id(x.id,ITEM,ps,f+'id'),start=range(x.start_offset_months,0,horizon_months-1,f+'start',true);
  return {id:pid,label:label(x.label,pid,f+'label'),start_offset_months:start,end_offset_exclusive:range(optional(x,'end_offset_exclusive',horizon_months),start+1,horizon_months,f+'end',true),monthly_yen:money(x.monthly_yen,f+'monthly_yen')};
 });
 const one_time_events=list(optional(cf,'one_time_events',[]),0,500,'one_time_events').map((x,i)=>{
  const f='event_'+i+'_';shape(x,['id','label','offset_months','kind','amount_yen'],f+'id');
  const eid=id(x.id,ITEM,es,f+'id');
  return {id:eid,label:label(x.label,eid,f+'label'),offset_months:range(x.offset_months,0,horizon_months-1,f+'offset',true),kind:choice(x.kind,['INCOME','EXPENSE'],f+'kind'),amount_yen:money(x.amount_yen,f+'amount_yen')};
 });
 if(!total_initial_yen&&!monthly_contribution_yen&&!pensions.some(x=>x.monthly_yen>0)&&!one_time_events.some(x=>x.kind==='INCOME'&&x.amount_yen>0))fail('初期資産・積立・年金・臨時収入のいずれかが必要です','monthly_contribution_yen');
 return {horizon_years,horizon_months,cashflow_timing,annual_cpi_pct,stress_profile,total_initial_yen,portfolio:{assets,rebalance},cashflow_plan:{monthly_contribution_yen,monthly_living_yen,pensions,one_time_events}};
}
function coreInputs(v){
 const assets=v.portfolio.assets,cf=v.cashflow_plan;
 return {portfolio:{initial_holdings_yen:Object.fromEntries(assets.map(a=>[a.id,a.initial_yen])),target_weights:Object.fromEntries(assets.map(a=>[a.id,a.target_weight])),rebalance:v.portfolio.rebalance},
 cashflow_plan:{monthly_contribution_yen:cf.monthly_contribution_yen,monthly_withdrawal_yen:cf.monthly_living_yen,relative_pension_schedule:cf.pensions.map(({label,...p})=>p),relative_one_time_events:cf.one_time_events.map(({label,...e})=>e)}};
}
const rate=p=>Math.pow(1+p/100,1/12)-1;
function market(v,n,shockStart=0){
 const first=monthSerial('2026-01'),growth=rate(v.annual_cpi_pct);
 const rates=v.portfolio.assets.map(a=>({id:a.id,normal:rate(a.annual_return_pct),shock:rate(a.shock_annual_return_pct)}));
 const monthly_market_returns=Array.from({length:n},(_,i)=>({month:formatMonth(first+i),origin:'SYNTHETIC',proxy:false,estimated:false,asset_returns:Object.fromEntries(rates.map(a=>[a.id,v.stress_profile==='YEAR1_SHOCK'&&i>=shockStart&&i<shockStart+12?a.shock:a.normal]))}));
 const jp_cpi_monthly_levels=Array.from({length:n+1},(_,i)=>({month:formatMonth(first-1+i),value:100*Math.pow(1+growth,i),origin:'SYNTHETIC',series_id:'JP_CPI_HEADLINE_2025_LINKED',source_id:'SYNTHETIC_FIXTURE',series_kind:'CPI_LEVEL',unit:'INDEX_2025_100',seasonal_adjustment:'NSA'}));
 return {monthly_market_returns,jp_cpi_monthly_levels};
}
const flags=()=>({market_mode:'SYNTHETIC_DEMO',source_provenance:'SYNTHETIC_ASSUMPTIONS_ONLY',publication_approved:false,real_data_qa_completed:false,includes_taxes_fees:false,future_probability_claim:false,cashflow_assumption:'GROSS_CONTRIBUTION_THEN_PROPORTIONAL_WITHDRAWAL'});
function audit(input,sim){if(auditPortfolioAgainstInputs(input,sim).status!=='INPUT_CONCORDANCE_AND_INTERNAL_LEDGER_PASSED')fail('独立監査に失敗しました','calculation');}
function summarize(sim){const turnover=sim.rows.reduce((s,r)=>s+r.rebalance_turnover_yen,0);if(!Number.isSafeInteger(turnover))fail('累積売買額の計算上限','calculation');return {status:sim.status,ending_assets_yen:sim.ending_assets_yen,ending_holdings_yen:sim.ending_holdings_yen,first_shortfall_month:sim.first_shortfall_month,first_zero_balance_month:sim.rows.find(r=>r.closing_yen===0)?.month??null,shortfall_months:sim.shortfall_months,total_unfunded_yen:sim.total_unfunded_yen,rebalance_count:sim.rows.filter(r=>r.rebalance_executed).length,total_turnover_yen:turnover};}
function calculateMvpScenario(rawConfig){
 const v=validateMvpConfig(rawConfig),core=coreInputs(v),m=market(v,v.horizon_months);
 const flows=buildRelativeMonthlyCashflows(core.cashflow_plan,v.horizon_months);
 const start=v.cashflow_timing==='MONTH_START'?0:1;
 const base=m.jp_cpi_monthly_levels[start].value;
 const schedule=cpi=>flows.map((f,i)=>{
  const living=cpi?Math.round(f.breakdown.living_expense_yen*(m.jp_cpi_monthly_levels[i+start].value/base)):f.breakdown.living_expense_yen;
  const withdrawal_yen=living+f.breakdown.one_time_expense_yen;
  if(!Number.isSafeInteger(withdrawal_yen)||withdrawal_yen>MAX_CORE)fail('生活費の計算上限を超えました','annual_cpi_pct');
  return {month:m.monthly_market_returns[i].month,contribution_yen:f.contribution_yen,withdrawal_yen};
 });
 const input={...core.portfolio,monthly_returns:m.monthly_market_returns,market_mode:'SYNTHETIC_DEMO',cashflow_timing:v.cashflow_timing};
 const a={...input,monthly_cashflows:schedule(false)},b={...input,monthly_cashflows:schedule(true)};
 const fixed=simulatePortfolio(a),cpi=simulatePortfolio(b);
 audit(a,fixed);audit(b,cpi);
 const check=runRollingPortfolioCpiLinked({...m,...core,horizon_months:v.horizon_months,market_mode:'SYNTHETIC_DEMO',cashflow_timing:v.cashflow_timing,cpi_reference_policy:'CASHFLOW_BOUNDARY'});
 const w=check.windows[0];
 if(check.complete_windows!==1||w.ending_assets_yen!==cpi.ending_assets_yen||w.total_unfunded_yen!==cpi.total_unfunded_yen||w.status!==cpi.status||w.shortfall_months!==cpi.shortfall_months)fail('CPI計算の一致検証に失敗しました','calculation');
 const timeline=[{month:'2025-12',offset_year:0,fixed_yen:v.total_initial_yen,cpi_yen:v.total_initial_yen}];
 for(let i=11;i<fixed.rows.length;i+=12)timeline.push({month:fixed.rows[i].month,offset_year:(i+1)/12,fixed_yen:fixed.rows[i].closing_yen,cpi_yen:cpi.rows[i].closing_yen});
 return {schema:'KAITO_ANALYTICS_MVP_BRIDGE_V1',...flags(),config:v,months:v.horizon_months,phase:v.cashflow_timing,fixed:summarize(fixed),cpi_linked:{...summarize(cpi),first_living_yen:w.initial_living_expense_yen,final_living_yen:w.final_living_expense_yen},independent_input_audits:2,cpi_cross_engine_concordance:'PASS',timeline};
}
function runMvpSyntheticRolling(rawConfig,options={}){
 const v=validateMvpConfig(rawConfig);shape(options,['window_count','use_cpi'],'rolling_options');
 const n=range(optional(options,'window_count',24),2,120,'rolling_window_count',true),use=optional(options,'use_cpi',true);
 if(typeof use!=='boolean')fail('CPI利用条件が不正です','use_cpi');
 const m=market(v,v.horizon_months+n-1,n-1);
 const args={...coreInputs(v),monthly_market_returns:m.monthly_market_returns,horizon_months:v.horizon_months,market_mode:'SYNTHETIC_DEMO',cashflow_timing:v.cashflow_timing};
 const r=use?runRollingPortfolioCpiLinked({...args,jp_cpi_monthly_levels:m.jp_cpi_monthly_levels,cpi_reference_policy:'CASHFLOW_BOUNDARY'}):runRollingPortfolioLifecycle(args);
 if(r.complete_windows!==n)fail('合成ウィンドウ件数不一致','rolling_window_count');
 const x=r.windows.map(w=>w.ending_assets_yen).sort((a,b)=>a-b),k=x.length;
 const median=k%2?x[(k-1)/2]:(x[k/2-1]+x[k/2])/2;
 return {schema:'KAITO_ANALYTICS_MVP_ROLLING_V1',...flags(),expense_mode:use?'SYNTHETIC_CPI_LINKED':'FIXED_NOMINAL',horizon_months:v.horizon_months,complete_windows:r.complete_windows,funded_windows:r.funded_windows,shortfall_windows:r.shortfall_windows,demo_funded_fraction:r.demo_funded_fraction,percentile_method:'P10_NEAREST_RANK_MEDIAN_MIDPOINT',stress_profile:v.stress_profile,ending_assets_stats_yen:{worst:x[0],p10:x[Math.ceil(k*.1)-1],median,best:x.at(-1)},windows:r.windows};
}
function marketKey(v){return JSON.stringify([v.horizon_years,v.annual_cpi_pct,v.stress_profile,v.portfolio.assets.map(a=>[a.id,a.annual_return_pct,v.stress_profile==='YEAR1_SHOCK'?a.shock_annual_return_pct:null]).sort((a,b)=>a[0].localeCompare(b[0],'en'))]);}
function compareMvpScenarios(opts={}){
 shape(opts,['scenarios','baseline_id'],'compare_scenarios');
 const seen=new Set();
 const cases=list(opts.scenarios,2,8,'compare_scenarios').map(x=>{
  shape(x,['id','label','config'],'compare_scenarios');const sid=id(x.id,ITEM,seen,'compare_scenarios');
  if(!own(x,'config')||x.config===undefined)fail('比較条件を指定してください','compare_scenarios');
  return {id:sid,label:label(x.label,sid,'compare_scenarios',80),raw:x.config,v:validateMvpConfig(x.config)};
 });
 const base=optional(opts,'baseline_id',cases[0].id);
 if(!seen.has(base))fail('基準シナリオが見つかりません','baseline_id');
 const key=marketKey(cases[0].v);
 if(cases.some(x=>marketKey(x.v)!==key))fail('比較では資産ID・市場リターン・物価・期間・ショック条件を一致させてください','compare_scenarios');
 const runs=cases.map(x=>({...x,result:calculateMvpScenario(x.raw)})),b=runs.find(x=>x.id===base).result;
 const delta=(s,t)=>({...s,delta_ending_assets_yen:s.ending_assets_yen-t.ending_assets_yen,delta_shortfall_months:s.shortfall_months-t.shortfall_months,delta_total_unfunded_yen:s.total_unfunded_yen-t.total_unfunded_yen});
 return {schema:'KAITO_ANALYTICS_MVP_COMPARE_V1',...flags(),comparison_mode:'CONTROLLED_SHARED_SYNTHETIC_MARKET',baseline_id:base,scenario_count:runs.length,summaries:runs.map(x=>({id:x.id,label:x.label,horizon_years:x.v.horizon_years,phase:x.result.phase,fixed:delta(x.result.fixed,b.fixed),cpi_linked:delta(x.result.cpi_linked,b.cpi_linked)})),timeline:b.timeline.map((p,i)=>({offset_year:p.offset_year,scenarios:Object.fromEntries(runs.map(x=>[x.id,{fixed_yen:x.result.timeline[i].fixed_yen,cpi_yen:x.result.timeline[i].cpi_yen}]))}))};
}
module.exports={DEFAULT_CONFIG,validateMvpConfig,calculateMvpScenario,runMvpSyntheticRolling,compareMvpScenarios};
