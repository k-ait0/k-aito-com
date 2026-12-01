'use strict';
const {inspectObservedCoverage}=require('../lib/analytics/observed-coverage-preflight.cjs');
function runTests(inspect) {
  let passed=0;
  const assert=(x,label)=>{if(!x)throw Error(label);passed++;};
  const rejects=(x,label)=>{let failed=false;try{inspect(x);}catch(e){failed=true;}assert(failed,label);};
  const make=(year,n)=>Array.from({length:n},(_,i)=>`${year+Math.floor(i/12)}-${String(i%12+1).padStart(2,'0')}`);
  const a=make(2000,24), b=make(2000,12), cpi=['1999-12',...a];
  const one=(m,c=cpi,h=[12])=>({series:[{asset_id:'A',months:m}],cpi_months:c,horizons_months:h});
  let x=inspect(one(a));assert(x.windows[0].complete_market_windows===13,'24 months 13 windows');assert(x.windows[0].month_start.complete_windows===13&&x.windows[0].month_end.complete_windows===13,'both timing boundaries');
  x=inspect(one(a,a));assert(x.windows[0].month_start.complete_windows===12&&x.windows[0].month_end.complete_windows===13,'missing prior CPI month');
  x=inspect(one(a,cpi.filter(m=>m!=='2000-06')));assert(x.windows[0].month_end.complete_windows===7&&x.windows[0].month_start.complete_windows===6,'interior CPI gap');
  x=inspect(one(a.filter(m=>m!=='2000-12')));assert(x.windows[0].complete_market_windows===1&&x.windows[0].excluded_market_gap_windows===12,'market gap');
  x=inspect({series:[{asset_id:'A',months:a},{asset_id:'B',months:b}],cpi_months:cpi,horizons_months:[12,24]});assert(x.common_return_months===12&&x.windows[0].complete_market_windows===1&&x.windows[1].complete_market_windows===0,'intersection');
  x=inspect({series:[{asset_id:'A',months:b},{asset_id:'B',months:make(2003,12)}],cpi_months:cpi});assert(x.common_return_months===0&&x.windows.every(w=>w.complete_market_windows===0),'no overlap');
  x=inspect(one([],[]));assert(x.first_common_month===null&&x.windows[0].complete_market_windows===0,'empty');
  x=inspect(one(make(2000,322),['1999-12',...make(2000,322)],[120,240,360]));assert(x.windows.map(w=>w.complete_market_windows).join(',')==='203,83,0','322 month theoretical sample');
  assert(x.publication_approved===false&&x.data_qa_passed===false&&x.source_authenticated===false&&x.real_data_connected===false,'fail closed flags');
  rejects(one(['2000-01','2000-01']),'duplicate month');rejects(one(['2000-02','2000-01']),'unsorted month');rejects(one(['2000-13']),'bad month');rejects({...one(a),horizons_months:[12,12]},'duplicate horizon');rejects({...one(a),raw_values:[1]},'raw values rejected');rejects({series:[{asset_id:'A',months:a,returns:[.1]}],cpi_months:cpi},'return values rejected');rejects({series:[{asset_id:'A',months:a},{asset_id:'A',months:b}],cpi_months:cpi},'duplicate asset');rejects(one(a,['2000-02','2000-01']),'unsorted CPI');rejects({...one(a),horizons_months:[0]},'bad horizon');
  return passed;
}
console.log('PASS coverage inventory assertions:',runTests(inspectObservedCoverage));
