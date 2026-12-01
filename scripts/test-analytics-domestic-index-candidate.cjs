'use strict';
const {normalizeDomesticIndexCandidate}=require('../lib/analytics/domestic-index-candidate.cjs');
function testDomestic(normalize) {
 let count=0;const ok=(v,label)=>{if(!v)throw Error(label);count++;};
 const row=(month,level,month_status="COMPLETE_REPORTED")=>({month,level,month_status});
 const base={asset_id:"JP_EQUITY",provider_id:"JPX",series_contract:"TOPIX（配当込み）",series_kind:"INDEX_TOTAL_RETURN",currency:"JPY",measure:"TOTAL_RETURN_INDEX_LEVEL",observation_convention:"MONTH_END_LAST_OBSERVED_TRADING_DAY",levels:[row("2020-01",100),row("2020-02",110),row("2020-03",99)]};
 const run=(changes={})=>normalize({...base,...changes});
 const reject=(changes,label)=>{let fail=false;try{run(changes);}catch(e){fail=true;}ok(fail,label);};
 let r=run();ok(r.candidate_months===2,"first level anchor");ok(Math.abs(r.candidate_returns[0].monthly_return-.1)<1e-12,"positive return");ok(Math.abs(r.candidate_returns[1].monthly_return+.1)<1e-12,"negative return");ok(r.candidate_returns[0].month==="2020-02","return month");ok(r.status==="NORMALIZED_CANDIDATE_NOT_ADMITTED"&&!r.publication_approved&&!r.private_research_approved&&!r.source_authenticated&&!r.real_data_connected,"no approval");
 r=run({levels:[row("2020-01",100),row("2020-03",110),row("2020-04",121)]});ok(r.gap_boundaries===1&&r.candidate_months===1&&r.candidate_returns[0].month==="2020-04","gap never bridged");
 r=run({levels:[row("2020-01",100),row("2020-02",110,"PROVISIONAL"),row("2020-03",121),row("2020-04",133.1)]});ok(r.excluded_adjacent_provisional_pairs===2&&r.candidate_months===1,"provisional both sides");
 r=run({levels:[row("2020-12",100),row("2021-01",100)]});ok(r.candidate_returns[0].monthly_return===0,"year boundary");
 ok(run({levels:[row("2020-01",100)]}).candidate_months===0,"single level");
 ok(run({asset_id:"JP_BONDS",provider_id:"NOMURA_BPI",series_contract:"NOMURA-BPI 総合（配当・利息込み指数）",series_kind:"BOND_TOTAL_RETURN"}).candidate_months===2,"BPI contract");
 ok(run({asset_id:"REIT",series_contract:"東証REIT指数（配当込み）、海外REITは別契約"}).candidate_months===2,"REIT contract");
 reject({asset_id:"US_BONDS"},"foreign rejected");reject({provider_id:"OTHER"},"provider rejected");reject({series_contract:"TOPIX price"},"price contract rejected");reject({series_kind:"COMMODITY_SPOT"},"spot rejected");reject({currency:"USD"},"foreign currency rejected");reject({measure:"PRICE_INDEX_LEVEL"},"price level rejected");reject({observation_convention:"PREVIOUS_BUSINESS_DAY"},"wrong convention");reject({levels:[row("2020-01",0)]},"zero level");reject({levels:[row("2020-01",NaN)]},"nonfinite level");reject({levels:[row("2020-01",100),row("2020-01",101)]},"duplicate");reject({levels:[row("2020-02",100),row("2020-01",101)]},"unsorted");reject({levels:[row("2020-13",100)]},"bad date");reject({levels:[row("2020-01",100,"ESTIMATED")]},"estimated");reject({levels:[{...row("2020-01",100),proxy:true}]},"extra proxy");reject({levels:[row("2020-01",1),row("2020-02",12)]},"extreme return");reject({levels:[]},"empty");reject({publication_approved:true},"self-declared approval");return count;
}
console.log('PASS domestic index candidate assertions:',testDomestic(normalizeDomesticIndexCandidate));
