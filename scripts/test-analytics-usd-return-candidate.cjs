'use strict';
const {convertUsdReturnCandidate}=require('../lib/analytics/usd-return-candidate.cjs');
function testUsd(convert) {
 let n=0;const ok=(x,l)=>{if(!x)throw Error(l);n++;};
 const r=(month,monthly_return,month_status="COMPLETE_REPORTED")=>({month,monthly_return,month_status});
 const f=(month,value,month_status="COMPLETE_OBSERVED")=>({month,value,month_status});
 const fx={source_id:"FED_BOARD",source_channel:"H10_ACTIVE_JAPAN_HISTORY",source_url:"https://www.federalreserve.gov/releases/h10/hist/dat00_ja.htm",quote:"JPY_PER_USD",aggregation:"LAST_AVAILABLE_OBSERVED_IN_MONTH",monthly_levels:[f("2020-01",100),f("2020-02",110),f("2020-03",100)]};
 const base={asset_id:"US_BONDS",provider_id:"BLOOMBERG_INDEX",series_contract:"Bloomberg US Aggregate Bond Index",series_kind:"BOND_TOTAL_RETURN",currency:"USD",return_unit:"DECIMAL_MONTHLY",hedge:"UNHEDGED",monthly_returns:[r("2020-02",.1),r("2020-03",.1)],fx};
 const run=(changes={})=>convert({...base,...changes}),rej=(changes,l)=>{let fail=false;try{run(changes);}catch{fail=true;}ok(fail,l);},xf=(changes)=>({...fx,...changes});
 let x=run();ok(x.candidate_months===2,"two returns");ok(Math.abs(x.candidate_returns[0].monthly_return-.21)<1e-12,"USD gain and weak yen");ok(Math.abs(x.candidate_returns[1].monthly_return)<1e-12,"strong yen cancels gain");ok(!x.cpi_applied&&x.money_basis==="NOMINAL_JPY","no CPI double count");ok(!x.source_authenticated&&!x.fx_bytes_verified&&!x.private_research_approved&&!x.publication_approved&&!x.real_data_connected,"no approval");
 x=run({monthly_returns:[r("2020-01",.05),r("2020-03",.05)]});ok(x.candidate_months===1&&x.excluded.missing_fx_boundary===1,"prior FX missing");
 x=run({fx:xf({monthly_levels:[f("2020-01",100),f("2020-03",100)]})});ok(x.candidate_months===0&&x.excluded.missing_fx_boundary===2,"no forward fill");
 x=run({monthly_returns:[r("2020-02",.1,"PROVISIONAL"),r("2020-03",.1)]});ok(x.candidate_months===1&&x.excluded.market_provisional===1,"provisional return");
 x=run({monthly_returns:[r("2026-11",.02)],fx:xf({monthly_levels:[f("2026-10",100),f("2026-11",105,"LATEST_MONTH_PROVISIONAL")]})});ok(x.candidate_months===0&&x.excluded.provisional_fx_boundary===1,"provisional FX");
 x=run({monthly_returns:[r("2020-02",-1)]});ok(x.candidate_returns[0].monthly_return===-1,"total loss");
 ok(run({asset_id:"US_EQUITY",provider_id:"SPDJI",series_contract:"S&P 500 Total Return",series_kind:"INDEX_TOTAL_RETURN"}).candidate_months===2,"US equity");
 ok(run({asset_id:"GLOBAL_EQUITY",provider_id:"MSCI",series_contract:"MSCI ACWI Net Total Return",series_kind:"INDEX_TOTAL_RETURN"}).candidate_months===2,"ACWI");
 ok(run({asset_id:"EM_EQUITY",provider_id:"MSCI",series_contract:"MSCI Emerging Markets Net Total Return",series_kind:"INDEX_TOTAL_RETURN"}).candidate_months===2,"EM");
 rej({asset_id:"JP_BONDS"},"JPY contract not supported");rej({currency:"EUR"},"other currency");rej({return_unit:"PERCENT_MONTHLY"},"percent unit");rej({hedge:"HEDGED"},"hedge");rej({series_contract:"US Treasury yield"},"wrong series");rej({provider_id:"OTHER"},"provider");rej({fx:xf({quote:"USD_PER_JPY"})},"inverse quote");rej({fx:xf({source_channel:"DDP"})},"unapproved channel");rej({fx:xf({aggregation:"MONTH_AVERAGE"})},"wrong aggregation");rej({fx:xf({monthly_levels:[f("1999-12",100)]})},"pre-pin");rej({fx:xf({monthly_levels:[f("2026-11",100)]})},"post-pin");rej({fx:xf({monthly_levels:[f("2020-01",0)]})},"zero FX");rej({fx:xf({monthly_levels:[f("2020-01",100),f("2020-01",101)]})},"duplicate FX");rej({monthly_returns:[r("2020-03",.1),r("2020-02",.1)]},"unsorted market");rej({monthly_returns:[r("2020-02",NaN)]},"nonfinite return");rej({monthly_returns:[{...r("2020-02",.1),proxy:true}]},"proxy rejected");rej({publication_approved:true},"self approval rejected");rej({fx:xf({monthly_levels:[f("2020-02",100,"LATEST_MONTH_PROVISIONAL")]})},"wrong provisional month");return n;
}
console.log('PASS USD return candidate assertions:',testUsd(convertUsdReturnCandidate));
