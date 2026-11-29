'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {DEFAULT_CONFIG,validateMvpConfig,calculateMvpScenario,runMvpSyntheticRolling,compareMvpScenarios}=require('../lib/analytics/analytics-mvp-bridge.cjs');
const copy=()=>JSON.parse(JSON.stringify(DEFAULT_CONFIG));
const cfg=(years=5)=>({...copy(),horizon_years:years});
const item=(i,c=cfg())=>({id:'S'+i,label:'案'+i,config:c});
const zeroAssets=()=>[{id:'A',initial_yen:600000,target_weight:.6,annual_return_pct:0},{id:'B',initial_yen:400000,target_weight:.4,annual_return_pct:0}];
test('default multi-asset and audited CPI bridge',()=>{
 const r=calculateMvpScenario();
 assert.equal(r.schema,'KAITO_ANALYTICS_MVP_BRIDGE_V1');assert.equal(r.market_mode,'SYNTHETIC_DEMO');
 for(const key of ['publication_approved','real_data_qa_completed','includes_taxes_fees','future_probability_claim'])assert.equal(r[key],false);
 assert.equal(r.independent_input_audits,2);assert.equal(r.cpi_cross_engine_concordance,'PASS');
 assert.equal(r.timeline.length,21);assert.equal(r.timeline[0].fixed_yen,10000000);
 assert.ok(r.fixed.rebalance_count>0);assert.ok(r.cpi_linked.final_living_yen>r.cpi_linked.first_living_yen);
});
test('hand calculated 24 months zero returns with pension and events both timings',()=>{
 const c={horizon_years:2,annual_cpi_pct:0,portfolio:{assets:zeroAssets(),rebalance:{mode:'NONE'}},cashflow_plan:{monthly_contribution_yen:0,monthly_living_yen:100000,pensions:[{id:'P1',start_offset_months:12,end_offset_exclusive:24,monthly_yen:100000}],one_time_events:[{id:'E_IN',offset_months:0,kind:'INCOME',amount_yen:500000},{id:'E_OUT',offset_months:6,kind:'EXPENSE',amount_yen:200000}]}};
 for(const cashflow_timing of ['MONTH_START','MONTH_END']){const r=calculateMvpScenario({...c,cashflow_timing});assert.equal(r.fixed.status,'FUNDED');assert.equal(r.fixed.shortfall_months,0);assert.equal(r.fixed.ending_assets_yen,100000);assert.equal(r.cpi_linked.ending_assets_yen,100000);}
});
test('timing distinct for positive return and funded living expenses',()=>{
 const c=cfg(10);c.cashflow_plan.monthly_living_yen=20000;
 const a=calculateMvpScenario({...c,cashflow_timing:'MONTH_START'}),b=calculateMvpScenario({...c,cashflow_timing:'MONTH_END'});
 assert.notEqual(a.fixed.ending_assets_yen,b.fixed.ending_assets_yen);assert.notEqual(a.cpi_linked.ending_assets_yen,b.cpi_linked.ending_assets_yen);
});
test('threshold rebalance produces turnover',()=>{
 const c=cfg();c.portfolio={assets:[{id:'HIGH',initial_yen:5000000,target_weight:.5,annual_return_pct:20},{id:'ZERO',initial_yen:5000000,target_weight:.5,annual_return_pct:0}],rebalance:{mode:'THRESHOLD',threshold:.05}};c.cashflow_plan.monthly_living_yen=0;
 const r=calculateMvpScenario(c);assert.ok(r.fixed.rebalance_count>=1);assert.ok(r.fixed.total_turnover_yen>0);
});
test('deterministic immutable input',()=>{const c=cfg(),s=JSON.stringify(c);assert.deepEqual(calculateMvpScenario(c),calculateMvpScenario(c));assert.equal(JSON.stringify(c),s);});
test('weight total and duplicate ids have exact field errors',()=>{const c=cfg();c.portfolio.assets[0].target_weight=.5;assert.throws(()=>validateMvpConfig(c),e=>e.fieldId==='assets_weight_sum'&&e.message.includes('100%'));const d=cfg();d.portfolio.assets[1].id=d.portfolio.assets[0].id;assert.throws(()=>validateMvpConfig(d),e=>e.fieldId==='asset_1_id');});
test('unsupported and null input fail closed',()=>{assert.throws(()=>validateMvpConfig({...cfg(),tax_rate:.2}),/未対応の項目/);assert.throws(()=>validateMvpConfig({...cfg(),annual_cpi_pct:null}),e=>e.fieldId==='annual_cpi_pct');assert.throws(()=>validateMvpConfig({...cfg(),market_mode:'OBSERVED_RESEARCH'}),/未対応/);});
test('pension, event bounds and zero funding',()=>{
 const c=cfg();c.cashflow_plan.pensions=[{id:'P1',start_offset_months:30,end_offset_exclusive:30,monthly_yen:50000}];assert.throws(()=>validateMvpConfig(c),e=>e.fieldId==='pension_0_end');
 const d=cfg();d.cashflow_plan.one_time_events=[{id:'E1',offset_months:60,kind:'EXPENSE',amount_yen:100000}];assert.throws(()=>validateMvpConfig(d),e=>e.fieldId==='event_0_offset');
 const z=cfg();z.portfolio.assets.forEach(a=>a.initial_yen=0);assert.throws(()=>validateMvpConfig(z),e=>e.fieldId==='monthly_contribution_yen');z.cashflow_plan.pensions=[{id:'P1',start_offset_months:0,monthly_yen:100000}];assert.doesNotThrow(()=>calculateMvpScenario(z));
});
test('24 shifted shock windows with ordered stats and no probability claim',()=>{
 const c={...cfg(10),stress_profile:'YEAR1_SHOCK'};const r=runMvpSyntheticRolling(c,{window_count:24,use_cpi:true});
 assert.equal(r.complete_windows,24);assert.equal(r.future_probability_claim,false);assert.equal(r.expense_mode,'SYNTHETIC_CPI_LINKED');
 const s=r.ending_assets_stats_yen;assert.ok(s.worst<=s.p10&&s.p10<=s.median&&s.median<=s.best);
});
test('rolling nominal versus CPI and strict options',()=>{
 const c=cfg(5);c.annual_cpi_pct=3;const a=runMvpSyntheticRolling(c,{window_count:6,use_cpi:false}),b=runMvpSyntheticRolling(c,{window_count:6,use_cpi:true});assert.equal(a.complete_windows,6);assert.equal(a.expense_mode,'FIXED_NOMINAL');assert.notEqual(a.ending_assets_stats_yen.median,b.ending_assets_stats_yen.median);assert.throws(()=>runMvpSyntheticRolling(c,{use_cpi:'false'}),e=>e.fieldId==='use_cpi');
});
test('non-first baseline exact deltas and common timeline',()=>{
 const a=cfg(10),b=cfg(10);a.cashflow_plan.monthly_living_yen=80000;b.cashflow_plan.monthly_living_yen=150000;b.cashflow_timing='MONTH_END';
 const r=compareMvpScenarios({baseline_id:'S2',scenarios:[item(1,a),item(2,b)]});assert.equal(r.baseline_id,'S2');assert.equal(r.timeline.length,11);
 for(const k of ['fixed','cpi_linked']){assert.equal(r.summaries[1][k].delta_ending_assets_yen,0);assert.equal(r.summaries[0][k].delta_ending_assets_yen,r.summaries[0][k].ending_assets_yen-r.summaries[1][k].ending_assets_yen);}
});
test('2 to 8 comparison cases; reject duplicates and unknown baseline',()=>{
 const eight=Array.from({length:8},(_,i)=>{const c=cfg();c.cashflow_plan.monthly_contribution_yen=i*10000;return item(i,c)});
 assert.equal(compareMvpScenarios({scenarios:eight}).scenario_count,8);for(const arr of [[item(1)],[...eight,item(9)]])assert.throws(()=>compareMvpScenarios({scenarios:arr}),/2〜8件/);
 assert.throws(()=>compareMvpScenarios({scenarios:[item(1),item(1)]}),/重複/);assert.throws(()=>compareMvpScenarios({scenarios:[item(1),item(2)],baseline_id:'X'}),/基準シナリオ/);
});
test('controlled comparison rejects different horizon and market assumptions',()=>{
 const a=cfg(),b=cfg(6);assert.throws(()=>compareMvpScenarios({scenarios:[item(1,a),item(2,b)]}),/一致/);
 const c=cfg();c.portfolio.assets[0].annual_return_pct=7;assert.throws(()=>compareMvpScenarios({scenarios:[item(1,a),item(2,c)]}),/一致/);
});
test('full withdrawal preserves ledger and zero can recover later',()=>{
 const c={horizon_years:1,annual_cpi_pct:0,portfolio:{assets:zeroAssets(),rebalance:{mode:'NONE'}},cashflow_plan:{monthly_living_yen:0,one_time_events:[{id:'OUT',offset_months:0,kind:'EXPENSE',amount_yen:1000000},{id:'IN',offset_months:1,kind:'INCOME',amount_yen:123}]}};
 for(const cashflow_timing of ['MONTH_START','MONTH_END']){const r=calculateMvpScenario({...c,cashflow_timing});assert.equal(r.fixed.first_zero_balance_month,'2026-01');assert.equal(r.fixed.ending_assets_yen,123);assert.equal(r.fixed.shortfall_months,0);}
});
test('12 assets, 30 years, 8 cases and 24 rolling windows performance smoke',t=>{
 const c=cfg(30);c.portfolio.assets=Array.from({length:12},(_,i)=>({id:'A'+i,initial_yen:800000,target_weight:1/12,annual_return_pct:2,shock_annual_return_pct:-10}));c.cashflow_plan.monthly_living_yen=10000;c.stress_profile='YEAR1_SHOCK';
 const start=Date.now();const r=runMvpSyntheticRolling(c,{window_count:24});assert.equal(r.complete_windows,24);const rolling_ms=Date.now()-start;
 const begin=Date.now();const comp=compareMvpScenarios({scenarios:Array.from({length:8},(_,i)=>item(i,c))});assert.equal(comp.scenario_count,8);t.diagnostic('Node smoke rolling_ms='+rolling_ms+' compare_ms='+(Date.now()-begin)+' (not browser benchmark)');
});
