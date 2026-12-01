'use strict';
const {summarizeFixture,renderFixture}=require('../lib/analytics/rolling-display-fixture.cjs');
const {runRollingPortfolioLifecycle}=require('../lib/analytics/rolling-portfolio-lifecycle.cjs');
const {runRollingPortfolioCpiLinked}=require('../lib/analytics/rolling-portfolio-cpi.cjs');
function fixture(){
 const months=Array.from({length:24},(_,i)=>String(2000+Math.floor(i/12))+'-'+String(i%12+1).padStart(2,'0'));
 const monthly_market_returns=months.map((month,i)=>({month,origin:'SYNTHETIC',asset_returns:{A:i<12?-.08:.04}}));
 const base={monthly_market_returns,horizon_months:12,portfolio:{initial_holdings_yen:{A:1000000},target_weights:{A:1},rebalance:{mode:'NONE'}},cashflow_plan:{monthly_contribution_yen:0,monthly_withdrawal_yen:60000},market_mode:'SYNTHETIC_DEMO',cashflow_timing:'MONTH_START'};
 return base;
}
function run(){
 let n=0;const ok=(v,l)=>{if(!v)throw Error(l);n++;};const reject=(f,l)=>{let bad=false;try{f()}catch{bad=true}ok(bad,l);};
 const base=fixture(),raw=runRollingPortfolioLifecycle(base),view=summarizeFixture(raw),html=renderFixture(view);
 ok(view.complete_windows===13,'13 windows');ok(view.shortfall_windows>0&&view.funded_windows>0,'both statuses');ok(view.bins.reduce((s,b)=>s+b.count,0)===13,'bins account all');ok(view.bins.every((b,i)=>i===0||b.lower_yen===view.bins[i-1].upper_yen+1),'bins adjacent');
 const sorted=raw.windows.map(w=>w.ending_assets_yen).sort((a,b)=>a-b);
 ok(view.p10_yen===sorted[1]&&view.median_yen===sorted[6]&&view.max_yen===sorted[12],'quantiles');
 ok(view.rows.every((w,i)=>w.ending_yen===raw.windows[i].ending_assets_yen),'row parity');
 ok(html.includes('合成データによる表示検査専用')&&html.includes("script-src 'none'")&&!/<script\b|<form\b/i.test(html),'static labeled preview');
 const empty=summarizeFixture(runRollingPortfolioLifecycle({...base,horizon_months:36}));
 ok(empty.complete_windows===0&&empty.p10_yen===null&&empty.median_yen===null&&empty.bins.length===0,'empty');
 ok(renderFixture(empty).includes('対象窓なし'),'empty view');
 const even=summarizeFixture(runRollingPortfolioLifecycle({...base,monthly_market_returns:base.monthly_market_returns.slice(0,23)}));
 const v=even.rows.map(r=>r.ending_yen).sort((a,b)=>a-b);ok(even.median_yen===(v[5]+v[6])/2,'even median');
 const flat=summarizeFixture(runRollingPortfolioLifecycle({...base,monthly_market_returns:base.monthly_market_returns.map(r=>({...r,asset_returns:{A:0}}))}));
 ok(flat.bins.length===1&&flat.bins[0].count===13,'constant range');
 const cpi=['1999-12',...base.monthly_market_returns.map(r=>r.month)].map((month,i)=>({month,value:100+i,origin:'SYNTHETIC',series_id:'JP_CPI_HEADLINE_2025_LINKED',source_id:'SYNTHETIC_FIXTURE',series_kind:'CPI_LEVEL',unit:'INDEX_2025_100',seasonal_adjustment:'NSA'}));
 const cv=summarizeFixture(runRollingPortfolioCpiLinked({...base,jp_cpi_monthly_levels:cpi,cpi_reference_policy:'CASHFLOW_BOUNDARY'}));ok(cv.complete_windows===13&&cv.rows.length===13,'CPI Core output');
 reject(()=>summarizeFixture({...raw,market_mode:'OBSERVED_RESEARCH'}),'reject observed');reject(()=>summarizeFixture({...raw,publication_approved:true}),'reject approval');reject(()=>summarizeFixture({...raw,complete_windows:99}),'count mismatch');reject(()=>summarizeFixture({...raw,input_concordance_audited_windows:0}),'audit mismatch');reject(()=>summarizeFixture({...raw,funded_windows:99}),'funded mismatch');reject(()=>summarizeFixture({...raw,windows:[...raw.windows].reverse()}),'unsorted');reject(()=>renderFixture({...view,real_data_connected:true}),'render gate');
 console.log('PASS rolling display assertions:',n);return html;
}
module.exports={run};if(require.main===module)run();
