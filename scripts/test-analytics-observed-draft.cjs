'use strict';
const model=require('../research/analytics/analytics-observed-draft.js');
function tests(model){
 let n=0;const ok=(v,l)=>{if(!v)throw Error(l);n++;};const reject=(f,l)=>{let r=false;try{f()}catch{r=true}ok(r,l);};
 const base={assets:[{asset_id:"JP_EQUITY",initial_yen:6000000,weight_bps:6000},{asset_id:"JP_BONDS",initial_yen:4000000,weight_bps:4000}],horizon_years:10,cashflow_timing:"MONTH_START",expense_mode:"CPI",monthly_contribution_yen:0,monthly_living_yen:100000,rebalance:{mode:"PERIODIC",interval_months:12}};
 ok(model.validate(base).assets.length===2,"valid");
 reject(()=>model.validate({...base,horizon_years:31}),"horizon");
 reject(()=>model.validate({...base,assets:[base.assets[0]]}),"weights");
 reject(()=>model.validate({...base,assets:[base.assets[0],{...base.assets[1],asset_id:"JP_EQUITY"}]}),"duplicate");
 reject(()=>model.validate({...base,assets:[base.assets[0],{...base.assets[1],asset_id:"UNKNOWN"}]}),"unknown");
 reject(()=>model.validate({...base,monthly_living_yen:-1}),"negative");
 reject(()=>model.validate({...base,rebalance:{mode:"NONE",interval_months:12}}),"irrelevant");
 reject(()=>model.validate({...base,rebalance:{mode:"THRESHOLD",threshold_bps:0}}),"threshold");
 reject(()=>model.validate({...base,publication_approved:true}),"approval");
 reject(()=>model.validate({...base,annual_return_pct:5}),"no assumed returns");
 const s=model.makeStore(),a=s.save("A",base),b=s.save("B",{...base,monthly_living_yen:150000,cashflow_timing:"MONTH_END"});
 const compare=s.check([a,b]);ok(compare.conditions===2&&!compare.eligible_for_execution&&!compare.simulation_performed,"comparison always held");
 const copy=s.list();copy[0].draft.assets[0].initial_yen=0;ok(s.list()[0].draft.assets[0].initial_yen===6000000,"deep copy");
 const c=s.save("C",{...base,horizon_years:20});reject(()=>s.check([a,c]),"horizon match");
 const d=s.save("D",{...base,expense_mode:"FIXED"});reject(()=>s.check([a,d]),"CPI match");
 const e=s.save("E",{...base,assets:[{asset_id:"US_EQUITY",initial_yen:10000000,weight_bps:10000}]});reject(()=>s.check([a,e]),"asset match");
 reject(()=>s.check([a,a]),"duplicate compare");
 reject(()=>s.save("",base),"label");s.remove(a);reject(()=>s.check([a,b]),"removed");
 for(let i=0;i<4;i++)s.save("N"+i,base);reject(()=>s.save("overflow",base),"limit");
 return n;
}
console.log('PASS observed draft assertions:',tests(model));
