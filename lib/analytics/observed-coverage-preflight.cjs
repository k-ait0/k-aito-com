'use strict';
// Research-only inventory preflight; no raw values, data authentication or public approval.
function inspectObservedCoverage(input) {
  const exact = (v, keys, label) => {
    if (!v || typeof v !== 'object' || Array.isArray(v) || Object.keys(v).some(k => !keys.includes(k))) throw Error('Invalid '+label);
  };
  const serial = m => {
    if (typeof m !== 'string' || !/^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(m)) throw Error('Invalid month');
    return Number(m.slice(0,4))*12+Number(m.slice(5))-1;
  };
  const fmt = n => String(Math.floor(n/12)).padStart(4,'0')+'-'+String(n%12+1).padStart(2,'0');
  const months = (v,label) => {
    if (!Array.isArray(v)||v.length>1200) throw Error('Invalid '+label);
    const s = new Set(); let prev = -1;
    for (const m of v) { const n=serial(m); if(n<=prev) throw Error('Unsorted or duplicate '+label); s.add(n); prev=n; }
    return s;
  };
  exact(input,['series','cpi_months','horizons_months'],'input');
  const {series,cpi_months,horizons_months=[120,240,360]}=input;
  if(!Array.isArray(series)||!series.length||series.length>12) throw Error('Expected 1..12 series');
  if(!Array.isArray(horizons_months)||!horizons_months.length||horizons_months.length>30||new Set(horizons_months).size!==horizons_months.length||horizons_months.some(h=>!Number.isInteger(h)||h<12||h>360||h%12!==0)) throw Error('Invalid horizons');
  const cpi=months(cpi_months,'CPI months'), seen=new Set(), assets=[];
  let common=null;
  for (const row of series) {
    exact(row,['asset_id','months'],'series');
    if(typeof row.asset_id!=='string'||!/^[A-Z][A-Z0-9_]{0,31}$/.test(row.asset_id)||seen.has(row.asset_id))throw Error('Invalid or duplicate asset ID');
    seen.add(row.asset_id);
    const set=months(row.months,'asset months');
    assets.push({asset_id:row.asset_id,reported_months:set.size,first_month:set.size?fmt([...set][0]):null,last_month:set.size?fmt([...set].at(-1)):null});
    common=common===null?set:new Set([...common].filter(n=>set.has(n)));
  }
  const sorted=[...common].sort((a,b)=>a-b);
  const windows=horizons_months.map(h=>{
    const result={horizon_months:h,theoretical_windows_if_no_gaps:sorted.length?Math.max(0,sorted.at(-1)-sorted[0]+2-h):0,complete_market_windows:0,month_start:{complete_windows:0,first_start_month:null,last_start_month:null},month_end:{complete_windows:0,first_start_month:null,last_start_month:null}};
    for(let i=0;i+h<=sorted.length;i++){
      const start=sorted[i],end=sorted[i+h-1];
      if(end-start!==h-1)continue;
      result.complete_market_windows++;
      for(const [key,offset] of [['month_start',-1],['month_end',0]]){
        let ok=true;
        for(let j=0;j<h;j++)if(!cpi.has(start+j+offset)){ok=false;break;}
        if(ok){const x=result[key];x.complete_windows++;if(x.first_start_month===null)x.first_start_month=fmt(start);x.last_start_month=fmt(start);}
      }
    }
    result.excluded_market_gap_windows=result.theoretical_windows_if_no_gaps-result.complete_market_windows;
    for(const key of ['month_start','month_end'])result[key].excluded_cpi_gap_windows=result.complete_market_windows-result[key].complete_windows;
    return result;
  });
  return {schema:'KAITO_OBSERVED_COVERAGE_PREFLIGHT_V1',status:'MONTH_INVENTORY_ONLY_NOT_AUTHENTICATED',source_authenticated:false,data_qa_passed:false,source_rights_approved:false,publication_approved:false,real_data_connected:false,asset_coverage:assets,common_return_months:sorted.length,first_common_month:sorted.length?fmt(sorted[0]):null,last_common_month:sorted.length?fmt(sorted.at(-1)):null,reported_cpi_months:cpi.size,cpi_reference_policy:'CASHFLOW_BOUNDARY',windows,notice:'Reported months only; no values or independent provenance verification. CPI observation month is not publication vintage. Overlapping windows are not future probabilities.'};
}
module.exports={inspectObservedCoverage};
