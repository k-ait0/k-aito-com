#!/usr/bin/env python3
"""RC1 complete input-dimension test, in real Chromium (bridge API, not 520-row UI rendering)."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
HTML=ROOT/"research/analytics/K_Aito_Analytics_App.html"
OUT=ROOT/"mvp-qa"
OUT.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    page=browser.new_page(viewport={"width":1280,"height":900},offline=True)
    errors=[];requests=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:requests.append(r.url) if r.url.startswith(("http:","https:")) else None)
    page.goto(HTML.as_uri())
    assert page.locator("body").get_attribute("data-preview-status")=="READY"
    result=page.evaluate("""() => {
      const core=window.KAitoAnalyticsMvpBridge,c=JSON.parse(JSON.stringify(core.DEFAULT_CONFIG));
      c.horizon_years=30;c.stress_profile='YEAR1_SHOCK';
      c.portfolio.assets=Array.from({length:12},(_,i)=>({id:'A'+i,label:'asset '+i,initial_yen:800000,target_weight:i===0?.12:.08,annual_return_pct:2,shock_annual_return_pct:-10}));
      c.cashflow_plan={monthly_contribution_yen:10000,monthly_living_yen:50000,pensions:Array.from({length:20},(_,i)=>({id:'P'+i,start_offset_months:120+i,end_offset_exclusive:360,monthly_yen:1000})),one_time_events:Array.from({length:500},(_,i)=>({id:'E'+i,offset_months:i%360,kind:i%2?'EXPENSE':'INCOME',amount_yen:1000}))};
      const runs=[];
      for(const timing of ['MONTH_START','MONTH_END']){
        c.cashflow_timing=timing;let t=performance.now();
        const s=core.calculateMvpScenario(c),single_ms=performance.now()-t;t=performance.now();
        const r=core.runMvpSyntheticRolling(c,{window_count:120,use_cpi:true}),rolling_ms=performance.now()-t;t=performance.now();
        const cmp=core.compareMvpScenarios({scenarios:Array.from({length:8},(_,i)=>({id:'S'+i,label:'case '+i,config:{...c,cashflow_plan:{...c.cashflow_plan,monthly_contribution_yen:10000+i*1000}}}))}),compare_ms=performance.now()-t;
        if(s.independent_input_audits!==2||s.cpi_cross_engine_concordance!=='PASS'||r.complete_windows!==120||cmp.scenario_count!==8)throw Error('bad counts');
        runs.push({timing,single_ms,rolling_ms,compare_ms,ending_fixed_yen:s.fixed.ending_assets_yen,ending_cpi_yen:s.cpi_linked.ending_assets_yen,rolling_windows:r.complete_windows,comparison_count:cmp.scenario_count});
      }
      const rejected=[];for(const key of ['pensions','one_time_events']){const bad=JSON.parse(JSON.stringify(c));bad.cashflow_plan[key].push({...bad.cashflow_plan[key][0],id:'EXTRA'});try{core.validateMvpConfig(bad);throw Error('accepted excess');}catch(e){if(e.fieldId!==key)throw e;rejected.push(key);}}
      return {dimensions:{assets:12,years:30,pensions:20,events:500,rolling_windows:120,scenarios:8},runs,rejected,method:'Chromium bundled bridge API only; not UI rendering or owner device'};
    }""")
    assert not errors,errors
    assert not requests,requests
    result.update({"status":"PASS","page_errors":len(errors),"external_requests":len(requests),"browser":browser.version})
    browser.close()
(OUT/"rc1-full-load.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps(result,ensure_ascii=False))
