'use strict';
// Candidate conversion only; frozen H10 contract; no authentication or admission.
function convertUsdReturnCandidate(input) {
  const contracts={
    US_EQUITY:["SPDJI","S&P 500 Total Return","INDEX_TOTAL_RETURN"],
    US_BONDS:["BLOOMBERG_INDEX","Bloomberg US Aggregate Bond Index","BOND_TOTAL_RETURN"],
    GLOBAL_EQUITY:["MSCI","MSCI ACWI Net Total Return","INDEX_TOTAL_RETURN"],
    EM_EQUITY:["MSCI","MSCI Emerging Markets Net Total Return","INDEX_TOTAL_RETURN"]
  };
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const exact=(o,keys,label)=>{if(!o||typeof o!=="object"||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o))||Object.keys(o).length!==keys.length||keys.some(k=>!own(o,k)))throw Error("Invalid "+label);};
  const serial=m=>{if(typeof m!=="string"||!/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(m))throw Error("Invalid month");return Number(m.slice(0,4))*12+Number(m.slice(5))-1;};
  const rows=(list,keys,label,validate)=>{if(!Array.isArray(list)||list.length<1||list.length>1200)throw Error("Expected 1..1200 "+label+" rows");const map=new Map();let previous=-1;for(const row of list){exact(row,keys,label+" row");const n=serial(row.month);if(n<=previous)throw Error("Unsorted or duplicate "+label+" month");previous=n;validate(row,n);map.set(n,row);}return map;};
  exact(input,["asset_id","provider_id","series_contract","series_kind","currency","return_unit","hedge","monthly_returns","fx"],"input");
  if(!own(contracts,input.asset_id))throw Error("Unsupported foreign contract");
  const c=contracts[input.asset_id];
  if(input.provider_id!==c[0]||input.series_contract!==c[1]||input.series_kind!==c[2]||input.currency!=="USD"||input.return_unit!=="DECIMAL_MONTHLY"||input.hedge!=="UNHEDGED")throw Error("Return contract, currency, unit or hedge mismatch");
  exact(input.fx,["source_id","source_channel","source_url","quote","aggregation","monthly_levels"],"FX");
  if(input.fx.source_id!=="FED_BOARD"||input.fx.source_channel!=="H10_ACTIVE_JAPAN_HISTORY"||input.fx.source_url!=="https://www.federalreserve.gov/releases/h10/hist/dat00_ja.htm"||input.fx.quote!=="JPY_PER_USD"||input.fx.aggregation!=="LAST_AVAILABLE_OBSERVED_IN_MONTH")throw Error("FX source or quotation mismatch");
  const range=(v,label)=>{if(typeof v!=="number"||!Number.isFinite(v)||v< -1||v>10)throw Error("Invalid "+label);};
  const market=rows(input.monthly_returns,["month","monthly_return","month_status"],"USD return",r=>{range(r.monthly_return,"USD monthly return");if(!["COMPLETE_REPORTED","PROVISIONAL"].includes(r.month_status))throw Error("Invalid market month status");});
  const fx=rows(input.fx.monthly_levels,["month","value","month_status"],"FX",(r,n)=>{
    if(typeof r.value!=="number"||!Number.isFinite(r.value)||r.value<=0)throw Error("Invalid positive FX value");
    if(r.month_status==="COMPLETE_OBSERVED"){if(n<serial("2000-01")||n>serial("2026-10"))throw Error("FX complete month outside frozen H10 coverage");}
    else if(r.month_status==="LATEST_MONTH_PROVISIONAL"){if(r.month!=="2026-11")throw Error("FX provisional month outside frozen H10 coverage");}
    else throw Error("Invalid FX month status");
  });
  const candidate_returns=[],excluded={market_provisional:0,missing_fx_boundary:0,provisional_fx_boundary:0};
  for(const [n,r] of market){
    if(r.month_status!=="COMPLETE_REPORTED"){excluded.market_provisional++;continue;}
    const before=fx.get(n-1),after=fx.get(n);
    if(!before||!after){excluded.missing_fx_boundary++;continue;}
    if(before.month_status!=="COMPLETE_OBSERVED"||after.month_status!=="COMPLETE_OBSERVED"){excluded.provisional_fx_boundary++;continue;}
    const converted=(1+r.monthly_return)*(after.value/before.value)-1;
    range(converted,"JPY monthly return");
    candidate_returns.push({month:r.month,monthly_return:converted});
  }
  return {schema:"KAITO_USD_RETURN_CANDIDATE_V1",status:"NORMALIZED_CANDIDATE_NOT_ADMITTED",asset_id:input.asset_id,provider_id:input.provider_id,series_contract:input.series_contract,currency:"JPY",return_unit:"DECIMAL_MONTHLY",hedge:"UNHEDGED",money_basis:"NOMINAL_JPY",method:"(1+USD_r)*(JPY_PER_USD_t/JPY_PER_USD_previous_month)-1",fx_scope:"FROZEN_H10_ACTIVE_2000_01_TO_2026_10",input_return_months:market.size,candidate_months:candidate_returns.length,excluded,cpi_applied:false,source_authenticated:false,fx_bytes_verified:false,raw_to_canonical_parity_verified:false,source_rights_approved:false,private_research_approved:false,publication_approved:false,real_data_connected:false,candidate_returns};
}
module.exports={convertUsdReturnCandidate};
