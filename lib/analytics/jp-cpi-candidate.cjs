'use strict';
// Candidate-only headline CPI validation. No publisher authentication or admission.
function prepareJpCpiCandidate(input){
 const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
 const exact=(x,keys,label)=>{if(!x||typeof x!=='object'||Array.isArray(x)||![Object.prototype,null].includes(Object.getPrototypeOf(x))||Object.keys(x).length!==keys.length||keys.some(k=>!own(x,k)))throw Error('Invalid '+label);};
 const serial=m=>{if(typeof m!=='string'||!(/^[1-9]\d{3}-(0[1-9]|1[0-2])$/).test(m))throw Error('Invalid CPI month');return Number(m.slice(0,4))*12+Number(m.slice(5))-1;};
 exact(input,['source_id','series_id','series_kind','unit','seasonal_adjustment','vintage_policy','levels'],'CPI candidate');
 if(input.source_id!=='ESTAT'||input.series_id!=='JP_CPI_HEADLINE_2025_LINKED'||input.series_kind!=='CPI_LEVEL'||input.unit!=='INDEX_2025_100'||input.seasonal_adjustment!=='NSA'||input.vintage_policy!=='RETROSPECTIVE_REVISED_NOT_ASOF')throw Error('Japanese headline 2025-base CPI contract mismatch');
 if(!Array.isArray(input.levels)||input.levels.length<1||input.levels.length>1200)throw Error('Expected 1..1200 CPI observations');
 let prev=-1,provisional=0;
 const candidate_levels=[];
 for(const row of input.levels){
  exact(row,['month','value','month_status'],'CPI row');
  const at=serial(row.month);if(at<=prev)throw Error('Unsorted or duplicate CPI month');prev=at;
  if(typeof row.value!=='number'||!Number.isFinite(row.value)||row.value<=0)throw Error('Invalid CPI index level');
  if(!['COMPLETE_REPORTED','PROVISIONAL'].includes(row.month_status))throw Error('Invalid CPI month status');
  if(row.month_status==='PROVISIONAL'){provisional++;continue;}
  candidate_levels.push({month:row.month,value:row.value});
 }
 return {schema:'KAITO_JP_CPI_CANDIDATE_V1',status:'NORMALIZED_CANDIDATE_NOT_ADMITTED',series_id:input.series_id,source_id:input.source_id,unit:input.unit,seasonal_adjustment:input.seasonal_adjustment,vintage_policy:input.vintage_policy,candidate_months:candidate_levels.length,excluded_provisional_months:provisional,source_authenticated:false,raw_to_canonical_parity_verified:false,source_rights_approved:false,private_research_approved:false,publication_approved:false,real_data_connected:false,candidate_levels};
}
module.exports={prepareJpCpiCandidate};
