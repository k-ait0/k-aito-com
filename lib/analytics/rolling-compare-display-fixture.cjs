'use strict';
// Synthetic QA only. One shared constructed market path, never accepts market data or data approvals.
const draft=require('../../research/analytics/analytics-observed-draft.js');
const {runRollingPortfolioLifecycle}=require('./rolling-portfolio-lifecycle.cjs');
const {runRollingPortfolioCpiLinked}=require('./rolling-portfolio-cpi.cjs');
const {summarizeFixture}=require('./rolling-display-fixture.cjs');
const exact=(o,keys)=>{if(!o||typeof o!=='object'||Array.isArray(o)||Object.keys(o).length!==keys.length||keys.some(k=>!Object.prototype.hasOwnProperty.call(o,k)))throw Error('Invalid comparison input');};
const median=xs=>{const v=[...xs].sort((a,b)=>a-b);return v.length?(v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2:null;};
const p10=xs=>xs.length?[...xs].sort((a,b)=>a-b)[Math.ceil(xs.length*.1)-1]:null;
function compareSyntheticDisplay({plans,baseline_id,fixture_case}={}){
 if(arguments.length!==1)throw Error('Explicit comparison input required');
 exact(arguments[0],['plans','baseline_id','fixture_case']);
 if(!Array.isArray(plans)||plans.length<2||plans.length>8)throw Error('Expected 2..8 plans');
 if(!['NORMAL','CPI_GAP','SHORT_HISTORY'].includes(fixture_case))throw Error('Unknown synthetic fixture case');
 const store=draft.makeStore(),ids=new Set();
 const prepared=plans.map(p=>{
  exact(p,['id','label','draft']);
  if(typeof p.id!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(p.id)||['constructor','prototype','__proto__'].includes(p.id)||ids.has(p.id))throw Error('Invalid or duplicate plan ID');
  ids.add(p.id);const stored=store.save(p.label,p.draft);
  return {id:p.id,label:p.label.trim(),stored,core:draft.toCoreDraft(p.draft)};
 });
 if(!ids.has(baseline_id))throw Error('Unknown baseline');
 store.check(prepared.map(p=>p.stored));
 const h=prepared[0].core.horizon_months,mode=prepared[0].core.expense_mode,assetIds=Object.keys(prepared[0].core.portfolio.initial_holdings_yen).sort();
 const len=fixture_case==='SHORT_HISTORY'?Math.max(1,h-1):h+12;
 const format=(n)=>String(2000+Math.floor(n/12))+'-'+String((n%12+12)%12+1).padStart(2,'0');
 const market=Array.from({length:len},(_,i)=>({month:format(i),origin:'SYNTHETIC',asset_returns:Object.fromEntries(assetIds.map((id,j)=>[id,i%19<8?-.025/(j+1):.035/(j+1)]))}));
 const cpi=Array.from({length:len+1},(_,i)=>({month:format(i-1),value:100+i*.25,origin:'SYNTHETIC',series_id:'JP_CPI_HEADLINE_2025_LINKED',source_id:'SYNTHETIC_FIXTURE',series_kind:'CPI_LEVEL',unit:'INDEX_2025_100',seasonal_adjustment:'NSA'})).filter((_,i)=>fixture_case!=='CPI_GAP'||i!==0);
 const runs=prepared.map(p=>{
  const d=p.core;
  const opts={monthly_market_returns:market,horizon_months:h,portfolio:d.portfolio,cashflow_plan:d.cashflow_plan,market_mode:'SYNTHETIC_DEMO',cashflow_timing:d.cashflow_timing};
  const raw=mode==='CPI'?runRollingPortfolioCpiLinked({...opts,jp_cpi_monthly_levels:cpi,cpi_reference_policy:'CASHFLOW_BOUNDARY'}):runRollingPortfolioLifecycle(opts);
  const view=summarizeFixture(raw);
  return {id:p.id,label:p.label,timing:d.cashflow_timing,rows:view.rows,byStart:new Map(view.rows.map(w=>[w.start,w]))};
 });
 const base=runs.find(x=>x.id===baseline_id),paired=base.rows.filter(w=>runs.every(x=>x.byStart.get(w.start)?.end===w.end));
 const windows=paired.map(w=>({start:w.start,end:w.end,scenarios:runs.map(x=>{const row=x.byStart.get(w.start);return {id:x.id,ending_yen:row.ending_yen,status:row.status,unfunded_yen:row.unfunded_yen,delta_yen:row.ending_yen-w.ending_yen};})}));
 const summaries=runs.map((x,i)=>{
  const rows=windows.map(w=>w.scenarios[i]),vals=rows.map(w=>w.ending_yen),funded=rows.filter(w=>w.status==='FUNDED').length;
  return {id:x.id,label:x.label,timing:x.timing,original_windows:x.rows.length,excluded_unpaired_windows:x.rows.length-windows.length,funded_windows:funded,shortfall_windows:rows.length-funded,median_yen:median(vals),p10_yen:p10(vals),median_paired_delta_yen:median(rows.map(w=>w.delta_yen)),better_windows:rows.filter(w=>w.delta_yen>0).length,worse_windows:rows.filter(w=>w.delta_yen<0).length,tied_windows:rows.filter(w=>w.delta_yen===0).length};
 });
 return {schema:'KAITO_SYNTHETIC_PAIRED_COMPARISON_DISPLAY_V1',status:'SYNTHETIC_DISPLAY_QA_ONLY',market_mode:'SYNTHETIC_DEMO',publication_approved:false,real_data_connected:false,future_probability_claim:false,baseline_id,horizon_months:h,expense_mode:mode,paired_windows:windows.length,comparison_basis:'INTERSECTION_OF_IDENTICAL_START_AND_END_MONTHS',summaries,windows};
}
function renderComparisonFixture(v){
 if(!v||v.schema!=='KAITO_SYNTHETIC_PAIRED_COMPARISON_DISPLAY_V1'||v.status!=='SYNTHETIC_DISPLAY_QA_ONLY'||v.market_mode!=='SYNTHETIC_DEMO'||v.publication_approved!==false||v.real_data_connected!==false||v.future_probability_claim!==false)throw Error('Synthetic fixture only');
 const esc=x=>String(x).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 const yen=n=>n===null?'—':new Intl.NumberFormat('ja-JP',{maximumFractionDigits:1}).format(n)+' 円';
 const delta=n=>n===null?'—':(n>0?'+':'')+yen(n);
 const max=Math.max(1,...v.summaries.map(s=>Math.abs(s.median_paired_delta_yen??0)));
 const rows=v.summaries.map(s=>'<tr><th scope="row">'+esc(s.label)+(s.id===v.baseline_id?'（基準）':'')+'</th><td>'+(s.timing==='MONTH_START'?'月初':'月末')+'</td><td>'+s.original_windows+'</td><td>'+s.excluded_unpaired_windows+'</td><td>'+esc(yen(s.median_yen))+'</td><td>'+esc(yen(s.p10_yen))+'</td><td>'+s.funded_windows+' / '+s.shortfall_windows+'</td><td>'+esc(delta(s.median_paired_delta_yen))+'</td></tr>').join('');
 const bars=v.summaries.map(s=>'<div class="bar"><span>'+esc(s.label)+'</span><div class="track">'+(s.median_paired_delta_yen===null?'':('<span class="fill '+(s.median_paired_delta_yen<0?'neg':'pos')+'" style="width:'+Math.abs(s.median_paired_delta_yen)/max*50+'%"></span>'))+'</div><strong>'+esc(delta(s.median_paired_delta_yen))+'</strong></div>').join('');
 const details=v.windows.flatMap(w=>w.scenarios.map((s,i)=>'<tr><th scope="row">'+esc(w.start)+'</th><td>'+esc(w.end)+'</td><td>'+esc(v.summaries[i].label)+'</td><td>'+esc(yen(s.ending_yen))+'</td><td>'+esc(delta(s.delta_yen))+'</td><td>'+(s.status==='FUNDED'?'なし':'あり')+'</td><td>'+esc(yen(s.unfunded_yen))+'</td></tr>')).join('');
 return '<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'none\'; style-src \'unsafe-inline\'; connect-src \'none\'; form-action \'none\'; base-uri \'none\'"><title>K. Aito Analytics｜合成比較表示検査</title><style>*{box-sizing:border-box}body{margin:0;background:#f4f6f8;color:#172636;font:15px/1.6 system-ui,sans-serif}header,main,footer{max-width:1100px;margin:auto;padding:20px}h1{font-size:clamp(24px,4vw,34px)}h2{font-size:20px}.panel{background:#fff;border:1px solid #d6dfe5;border-radius:12px;padding:18px;margin-bottom:16px}.notice{border-left:4px solid #637a8a;background:#e7edf1;padding:12px;font-weight:700}.muted{font-size:13px;color:#526574}.scroll{overflow-x:auto}table{width:100%;min-width:700px;border-collapse:collapse;font-size:13px}th,td{padding:9px;text-align:left;border-bottom:1px solid #dce4e9}thead th{background:#edf2f5}.bar{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr) minmax(0,1fr);align-items:center;gap:10px;margin:10px 0;font-size:13px}.bar strong{overflow-wrap:anywhere}.track{height:18px;background:#eef2f4;position:relative}.track:after{content:"";position:absolute;left:50%;height:100%;border-left:1px solid #778994}.fill{height:100%;position:absolute}.pos{left:50%;background:#416c8d}.neg{right:50%;background:#a47761}a{color:#265a7b}@media(max-width:480px){header,main,footer{padding:12px}.panel{padding:12px}}</style></head><body><header><p class="muted">K. AITO ANALYTICS / RESEARCH QA</p><h1>シナリオ比較・表示検査</h1><p class="notice">合成データ専用の表示検査。実市場の運用成績ではありません。</p><a href="./analytics-observed-draft.html">条件設計へ戻る</a></header><main><section class="panel"><h2>比較概要</h2><p>共通窓 '+v.paired_windows+' 件／'+v.horizon_months+'か月／'+(v.expense_mode==='CPI'?'合成CPI連動':'名目固定')+'。税・手数料未反映。</p><p class="muted">開始月・終了月が全条件で一致する窓だけ比較し、除外件数を明示します。P10はnearest rank、中央値は中央2値の平均。</p><div class="scroll" tabindex="0" role="region" aria-label="比較概要"><table><thead><tr><th scope="col">条件</th><th scope="col">決済</th><th scope="col">元窓数</th><th scope="col">除外</th><th scope="col">中央値</th><th scope="col">P10</th><th scope="col">不足なし / あり</th><th scope="col">基準との差・中央値</th></tr></thead><tbody>'+rows+'</tbody></table></div></section><section class="panel"><h2>基準シナリオとの差</h2>'+bars+'<p class="muted">各共通窓の最終残高差の中央値（各条件の中央値同士の差ではありません）。過去窓・合成窓の比率は将来確率ではありません。</p></section><section class="panel"><h2>開始月別比較</h2><div class="scroll" tabindex="0" role="region" aria-label="開始月別比較"><table><thead><tr><th scope="col">開始</th><th scope="col">終了</th><th scope="col">条件</th><th scope="col">最終残高</th><th scope="col">基準差</th><th scope="col">不足</th><th scope="col">未充足額</th></tr></thead><tbody>'+details+'</tbody></table></div>'+(details?'':'<p>共通窓なし</p>')+'</section></main><footer class="muted">固定合成フィクスチャ・実データ未接続・非公開研究用。</footer></body></html>\n';
}
module.exports={compareSyntheticDisplay,renderComparisonFixture};
