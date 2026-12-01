'use strict';
// Candidate-only domestic total-return index conversion. No authentication or admission.
function normalizeDomesticIndexCandidate(input) {
  const contracts={JP_EQUITY:{provider:"JPX",series:"TOPIX（配当込み）",kind:"INDEX_TOTAL_RETURN"},JP_BONDS:{provider:"NOMURA_BPI",series:"NOMURA-BPI 総合（配当・利息込み指数）",kind:"BOND_TOTAL_RETURN"},REIT:{provider:"JPX",series:"東証REIT指数（配当込み）、海外REITは別契約",kind:"INDEX_TOTAL_RETURN"}};
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const exact=(o,keys,label)=>{if(!o||typeof o!=="object"||Array.isArray(o)||![Object.prototype,null].includes(Object.getPrototypeOf(o))||Object.keys(o).length!==keys.length||keys.some(k=>!own(o,k)))throw Error("Invalid "+label);};
  const serial=m=>{if(typeof m!=="string"||! /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(m))throw Error("Invalid month");return Number(m.slice(0,4))*12+Number(m.slice(5))-1;};
  exact(input,["asset_id","provider_id","series_contract","series_kind","currency","measure","observation_convention","levels"],"input");
  if(!own(contracts,input.asset_id))throw Error("Only three locked domestic index contracts supported");
  const c=contracts[input.asset_id];
  if(input.provider_id!==c.provider||input.series_contract!==c.series||input.series_kind!==c.kind||input.currency!=="JPY"||input.measure!=="TOTAL_RETURN_INDEX_LEVEL"||input.observation_convention!=="MONTH_END_LAST_OBSERVED_TRADING_DAY")throw Error("Index contract or month-end convention mismatch");
  if(!Array.isArray(input.levels)||input.levels.length<1||input.levels.length>1200)throw Error("Expected 1..1200 levels");
  let prev=null, gaps=0, incomplete=0;
  const candidate_returns=[];
  for(const row of input.levels){
    exact(row,["month","level","month_status"],"level row");
    const at=serial(row.month);
    if(typeof row.level!=="number"||!Number.isFinite(row.level)||row.level<=0)throw Error("Invalid positive index level");
    if(!["COMPLETE_REPORTED","PROVISIONAL"].includes(row.month_status))throw Error("Invalid month status");
    if(prev){
      if(at<=prev.at)throw Error("Unsorted or duplicate month");
      if(at!==prev.at+1)gaps++;
      else if(row.month_status!=="COMPLETE_REPORTED"||prev.status!=="COMPLETE_REPORTED")incomplete++;
      else{
        const r=row.level/prev.level-1;
        if(!Number.isFinite(r)||r<=-1||r>10)throw Error("Return outside supported range");
        candidate_returns.push({month:row.month,monthly_return:r});
      }
    }
    prev={at,level:row.level,status:row.month_status};
  }
  return {schema:"KAITO_DOMESTIC_INDEX_CANDIDATE_V1",status:"NORMALIZED_CANDIDATE_NOT_ADMITTED",asset_id:input.asset_id,provider_id:input.provider_id,series_contract:input.series_contract,currency:"JPY",return_unit:"DECIMAL_MONTHLY",method:"LEVEL_T_DIV_LEVEL_PREVIOUS_CALENDAR_MONTH_MINUS_ONE",input_levels:input.levels.length,candidate_months:candidate_returns.length,gap_boundaries:gaps,excluded_adjacent_provisional_pairs:incomplete,first_level_is_anchor:true,source_authenticated:false,raw_to_canonical_parity_verified:false,source_rights_approved:false,private_research_approved:false,publication_approved:false,real_data_connected:false,candidate_returns};
}
module.exports={normalizeDomesticIndexCandidate};
