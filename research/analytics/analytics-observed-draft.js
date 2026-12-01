'use strict';
const ASSET_IDS=["JP_EQUITY","US_EQUITY","GLOBAL_EQUITY","JP_BONDS","US_BONDS","CASH_SHORT","GOLD","REIT","EM_EQUITY","DEV_EXUS_BONDS","EXGOLD_COMMODITY","INFLATION_LINKED"];
const ASSET_NAMES={"JP_EQUITY":"日本株式","US_EQUITY":"米国株式","GLOBAL_EQUITY":"全世界株式","JP_BONDS":"日本債券","US_BONDS":"米国債券","CASH_SHORT":"現金・短期資産","GOLD":"金","REIT":"国内REIT","EM_EQUITY":"新興国株式","DEV_EXUS_BONDS":"米国以外の先進国債券","EXGOLD_COMMODITY":"金以外の商品","INFLATION_LINKED":"物価連動債"};
function draftModel(allowedIds){
 const allowed=new Set(allowedIds);
 const exact=(x,keys,l)=>{if(!x||typeof x!=="object"||Array.isArray(x)||Object.keys(x).length!==keys.length||keys.some(k=>!Object.prototype.hasOwnProperty.call(x,k)))throw Error(l+"の形式が不正です");};
 const int=(v,min,max,l)=>{if(!Number.isSafeInteger(v)||v<min||v>max)throw Error(l+"は"+min+"～"+max+"の整数");return v;};
 const pick=(v,values,l)=>{if(!values.includes(v))throw Error(l+"が不正です");return v;};
 function validate(d){
  exact(d,["assets","horizon_years","cashflow_timing","expense_mode","monthly_contribution_yen","monthly_living_yen","rebalance"],"条件");
  const years=int(d.horizon_years,1,30,"期間"),timing=pick(d.cashflow_timing,["MONTH_START","MONTH_END"],"決済時点"),expense=pick(d.expense_mode,["FIXED","CPI"],"生活費方式");
  if(!Array.isArray(d.assets)||d.assets.length<1||d.assets.length>12)throw Error("資産を1～12種類選択してください");
  const seen=new Set(),assets=d.assets.map(a=>{exact(a,["asset_id","initial_yen","weight_bps"],"資産");if(!allowed.has(a.asset_id)||seen.has(a.asset_id))throw Error("資産IDの不正または重複");seen.add(a.asset_id);return {asset_id:a.asset_id,initial_yen:int(a.initial_yen,0,100000000000,"初期保有額"),weight_bps:int(a.weight_bps,0,10000,"目標配分")};});
  if(assets.reduce((s,a)=>s+a.weight_bps,0)!==10000)throw Error("目標配分を100%にしてください");
  const total=assets.reduce((s,a)=>s+a.initial_yen,0);int(total,0,1000000000000,"初期資産合計");
  const r=d.rebalance; if(!r||typeof r!=="object")throw Error("リバランス方式が不正です");
  const mode=pick(r.mode,["NONE","PERIODIC","THRESHOLD"],"リバランス方式");
  let rebalance;
  if(mode==="NONE"){exact(r,["mode"],"リバランス");rebalance={mode};}
  else if(mode==="PERIODIC"){exact(r,["mode","interval_months"],"リバランス");rebalance={mode,interval_months:int(r.interval_months,1,1200,"間隔")};}
  else {exact(r,["mode","threshold_bps"],"リバランス");rebalance={mode,threshold_bps:int(r.threshold_bps,1,9999,"乖離幅")};}
  return {assets,horizon_years:years,cashflow_timing:timing,expense_mode:expense,monthly_contribution_yen:int(d.monthly_contribution_yen,0,100000000000,"毎月積立"),monthly_living_yen:int(d.monthly_living_yen,0,100000000000,"毎月生活費"),rebalance};
 }
 function key(d){return JSON.stringify([d.horizon_years,d.expense_mode,d.assets.map(a=>a.asset_id).sort()]);}
 function makeStore(){
   let next=1,items=[];
   return {save(label,raw){if(typeof label!=="string"||!label.trim()||label.trim().length>80)throw Error("条件名は1～80文字");if(items.length>=8)throw Error("保存は最大8件");const d=validate(raw);const id="S"+next++;items.push({id,label:label.trim(),draft:d});return id;},remove(id){items=items.filter(x=>x.id!==id);},list(){return JSON.parse(JSON.stringify(items));},check(ids){if(!Array.isArray(ids)||ids.length<2||ids.length>8||new Set(ids).size!==ids.length)throw Error("比較条件を2～8件選択");const rows=ids.map(id=>{const x=items.find(y=>y.id===id);if(!x)throw Error("未保存の条件");return x;});if(rows.some(x=>key(x.draft)!==key(rows[0].draft)))throw Error("資産種類・期間・生活費方式を一致させてください");return {status:"DRAFT_COMPARISON_ONLY",conditions:rows.length,simulation_performed:false,publication_approved:false,eligible_for_execution:false};}};
 }
 return {validate,makeStore};
}
const model=draftModel(ASSET_IDS);
if(typeof module!=='undefined'&&module.exports)module.exports=model;

if(typeof document!=='undefined'){
 const el=id=>document.getElementById(id),store=model.makeStore();
 const num=id=>{const v=el(id).value.trim();return v===""?NaN:Number(v);};
 const rows=[...document.querySelectorAll("[data-asset]")];
 function read(){
  const mode=el("rebalance").value;
  const rebalance=mode==="NONE"?{mode}:mode==="PERIODIC"?{mode,interval_months:num("interval")}:{mode,threshold_bps:Math.round(num("threshold")*100)};
  return {assets:rows.filter(r=>r.querySelector("input[type=checkbox]").checked).map(r=>({asset_id:r.dataset.asset,initial_yen:r.querySelector(".initial").value===""?NaN:Number(r.querySelector(".initial").value),weight_bps:r.querySelector(".weight").value===""?NaN:Math.round(Number(r.querySelector(".weight").value)*100)})),horizon_years:num("years"),cashflow_timing:el("timing").value,expense_mode:el("expense").value,monthly_contribution_yen:num("contribution"),monthly_living_yen:num("living"),rebalance};
 }
 const yen=n=>new Intl.NumberFormat("ja-JP").format(n)+"円";
 function sync(){
  for(const row of rows){const on=row.querySelector("input[type=checkbox]").checked;for(const x of row.querySelectorAll("input[type=number]"))x.disabled=!on;}
  el("interval-wrap").hidden=el("rebalance").value!=="PERIODIC";el("threshold-wrap").hidden=el("rebalance").value!=="THRESHOLD";
  try{const d=model.validate(read());el("draft-status").textContent="条件形式：有効（未承認・計算不可）／初期資産 "+yen(d.assets.reduce((s,a)=>s+a.initial_yen,0));el("save").disabled=false;}
  catch(e){el("draft-status").textContent=e.message;el("save").disabled=true;}
 }
 function render(){
   const body=el("saved");body.replaceChildren();
   for(const x of store.list()){
     const tr=document.createElement("tr");
     for(const value of [x.label,x.draft.assets.map(a=>ASSET_NAMES[a.asset_id]).join("、"),x.draft.horizon_years+"年",yen(x.draft.monthly_living_yen)]){
       const td=document.createElement("td");td.textContent=value;tr.append(td);
     }
     const td=document.createElement("td"),btn=document.createElement("button");btn.type="button";btn.textContent="削除";btn.addEventListener("click",()=>{store.remove(x.id);render();});td.append(btn);tr.append(td);body.append(tr);
   }
   const items=store.list();
   el("compare-status").textContent=items.length<2?"条件を2件以上保存してください。":(()=>{try{store.check(items.map(x=>x.id));return "保存条件の比較形式は一致しています。実データ分析は未承認です。";}catch(e){return e.message;}})();
   el("count").textContent=items.length+" / 8";
 }
 el("draft").addEventListener("input",sync);el("draft").addEventListener("change",sync);
 el("save").addEventListener("click",()=>{try{store.save(el("scenario-name").value,read());el("save-status").textContent="条件をメモリ内に保存しました。";render();}catch(e){el("save-status").textContent=e.message;}});
 sync();render();
}
