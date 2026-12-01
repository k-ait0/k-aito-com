'use strict';
// Synthetic display QA only, never an observed-data admission path.
function summarizeFixture(result){
 const int=(x,min,max,label)=>{if(!Number.isSafeInteger(x)||x<min||x>max)throw Error("Invalid "+label);return x;};
 const serial=m=>{if(typeof m!=="string"||!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(m))throw Error("Invalid month");return Number(m.slice(0,4))*12+Number(m.slice(5))-1;};
 if(!result||result.market_mode!=="SYNTHETIC_DEMO"||result.market_path_provenance!=="SYNTHETIC"||result.publication_approved!==false||result.source_rights_approved!==false||result.future_probability_claim!==false||result.historical_funded_fraction!==null)throw Error("Synthetic display QA only");
 const h=int(result.horizon_months,1,360,"horizon");
 if(!["MONTH_START","MONTH_END"].includes(result.cashflow_timing))throw Error("Invalid cashflow timing");
 if(!Array.isArray(result.windows)||result.windows.length>1200||result.complete_windows!==result.windows.length||result.input_concordance_audited_windows!==result.windows.length)throw Error("Window count or audit mismatch");
 let prev=-1,funded=0;const rows=result.windows.map(w=>{
   const at=serial(w.market_start_month);
   if(at<=prev||serial(w.market_end_month)-at!==h-1)throw Error("Invalid window boundary");prev=at;
   const end=int(w.ending_assets_yen,0,1e12,"ending assets");
   const unfunded=int(w.total_unfunded_yen,0,1e12,"unfunded");
   const short=int(w.shortfall_months,0,h,"shortfall months");
   if(w.status!==(short?"SHORTFALL":"FUNDED")||(unfunded>0)!==(short>0))throw Error("Shortfall contradiction");
   if(short){int(w.first_shortfall_offset_months,0,h-short,"first shortfall");}else{if(w.first_shortfall_offset_months!==null)throw Error("Unexpected shortfall");funded++;}
   return {start:w.market_start_month,end:w.market_end_month,ending_yen:end,unfunded_yen:unfunded,shortfall_months:short,first_shortfall_month:short?w.first_shortfall_offset_months+1:null,status:w.status};
 });
 const n=rows.length;
 if(result.funded_windows!==funded||result.shortfall_windows!==n-funded||result.demo_funded_fraction!==(n?funded/n:null)|| (n?result.status!=="EVALUATED":!["INSUFFICIENT_CONTIGUOUS_HISTORY","INSUFFICIENT_CONTIGUOUS_MARKET_AND_CPI"].includes(result.status)))throw Error("Aggregate mismatch");
 const values=rows.map(x=>x.ending_yen).sort((a,b)=>a-b),q=p=>n?values[Math.ceil(p*n)-1]:null;
 const median=n?(values[Math.floor((n-1)/2)]+values[Math.floor(n/2)])/2:null;
 const bins=[];
 if(n){const min=values[0],max=values[n-1],k=min===max?1:Math.min(10,n,max-min+1);for(let i=0;i<k;i++){const lower=min+Math.floor((max-min+1)*i/k),upper=min+Math.floor((max-min+1)*(i+1)/k)-1;bins.push({lower_yen:lower,upper_yen:upper,count:values.filter(v=>v>=lower&&v<=upper).length});}}
 return {schema:"KAITO_ROLLING_DISPLAY_FIXTURE_V1",status:"SYNTHETIC_DISPLAY_QA_ONLY",market_mode:"SYNTHETIC_DEMO",publication_approved:false,real_data_connected:false,future_probability_claim:false,horizon_months:h,cashflow_timing:result.cashflow_timing,complete_windows:n,funded_windows:funded,shortfall_windows:n-funded,min_yen:n?values[0]:null,p10_yen:q(.1),median_yen:median,max_yen:n?values[n-1]:null,percentile_method:"P10_NEAREST_RANK_MEDIAN_MIDPOINT",bins,rows};
}
function renderFixture(view){
 if(view.schema!=="KAITO_ROLLING_DISPLAY_FIXTURE_V1"||view.status!=="SYNTHETIC_DISPLAY_QA_ONLY"||view.market_mode!=="SYNTHETIC_DEMO"||view.publication_approved!==false||view.real_data_connected!==false||view.future_probability_claim!==false)throw Error("Synthetic fixture only");
 const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
 const yen=n=>n===null?"—":new Intl.NumberFormat("ja-JP",{maximumFractionDigits:1}).format(n)+" 円";
 const metrics=[["窓数",view.complete_windows+"件"],["最終残高・中央値",yen(view.median_yen)],["P10",yen(view.p10_yen)],["資金不足なし",view.funded_windows+"件"],["資金不足あり",view.shortfall_windows+"件"],["最低 / 最高",yen(view.min_yen)+" / "+yen(view.max_yen)]].map(([label,v])=>`<div class="metric"><span>${esc(label)}</span><strong>${esc(v)}</strong></div>`).join("");
 const maxCount=Math.max(1,...view.bins.map(x=>x.count));const chart=view.bins.map(b=>`<div class="barrow"><span>${esc(yen(b.lower_yen))} ～ ${esc(yen(b.upper_yen))}</span><meter min="0" max="${maxCount}" value="${b.count}">${b.count}</meter><b>${b.count}件</b></div>`).join("");
 const rows=view.rows.map(r=>`<tr><th scope="row">${esc(r.start)}</th><td>${esc(r.end)}</td><td>${esc(yen(r.ending_yen))}</td><td>${r.status==="FUNDED"?"なし":"あり"}</td><td>${r.first_shortfall_month===null?"—":r.first_shortfall_month+"か月目"}</td><td>${esc(yen(r.unfunded_yen))}</td></tr>`).join("");
 return `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'none'; style-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'"><title>K. Aito Analytics｜合成データ表示検査</title><style>*{box-sizing:border-box}body{margin:0;background:#f4f6f8;color:#172636;font:15px/1.6 system-ui,sans-serif}header,main,footer{max-width:1000px;margin:auto;padding:20px}h1{font-size:clamp(24px,4vw,34px);margin:8px 0}h2{font-size:20px}.panel{background:white;border:1px solid #d6dfe5;border-radius:12px;padding:18px;margin-bottom:16px}.notice{border-left:4px solid #637a8a;padding:10px;background:#e7edf1;font-weight:700}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,170px),1fr));gap:10px}.metric{background:#f5f8fa;padding:12px;min-width:0}.metric strong{display:block;font-size:18px;overflow-wrap:anywhere}.barrow{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) auto;gap:10px;align-items:center;margin:8px 0;font-size:12px}.barrow meter{width:100%;height:18px}.scroll{overflow:auto}table{width:100%;min-width:650px;border-collapse:collapse;font-size:13px}th,td{padding:9px;border-bottom:1px solid #dce4e9;text-align:left}thead th{background:#edf2f5}.muted{font-size:13px;color:#526574}a{color:#265a7b}@media(max-width:480px){header,main,footer{padding:12px}.panel{padding:12px}}</style></head><body><header><p class="muted">K. AITO ANALYTICS / RESEARCH QA</p><h1>ローリング分析・表示検査</h1><p class="notice">合成データによる表示検査専用。実市場データ・実際の運用成績ではありません。</p><p><a href="./analytics-observed-draft.html">実データ版の条件設計へ戻る</a></p></header><main><section class="panel"><h2>結果概要</h2><p>${view.horizon_months}か月・${view.cashflow_timing==="MONTH_START"?"月初":"月末"}決済。税・手数料未反映。</p><div class="grid">${metrics}</div><p class="muted">P10はnearest rank、中央値は中央2値の平均。資金不足窓数は将来の確率ではありません。</p></section><section class="panel"><h2>最終残高の分布</h2>${chart||"<p>対象窓なし</p>"}<p class="muted">区間は両端を含む整数円の範囲です。</p></section><section class="panel"><h2>開始月別の詳細</h2><div class="scroll" tabindex="0" role="region" aria-label="開始月別結果"><table><thead><tr><th scope="col">開始</th><th scope="col">終了</th><th scope="col">最終残高</th><th scope="col">不足</th><th scope="col">初回不足</th><th scope="col">未充足額</th></tr></thead><tbody>${rows}</tbody></table></div>${rows?"":"<p>対象窓なし</p>"}</section></main><footer class="muted">開発用の固定合成フィクスチャ。実データの取込・計算実行・外部送信はありません。</footer></body></html>\n`;
}
module.exports={summarizeFixture,renderFixture};
