#!/usr/bin/env python3
"""Actual Chromium file:// MVP UI acceptance; synthetic assumptions only."""
import json
from time import perf_counter
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
HTML=ROOT/"research/analytics/K_Aito_Analytics_App.html"
OUT=ROOT/"mvp-qa"
OUT.mkdir(exist_ok=True)
checks=[]
with sync_playwright() as p:
    browser=p.chromium.launch(headless=True)
    for width in (320,375,390,1280):
        context=browser.new_context(viewport={"width":width,"height":900},offline=True)
        page=context.new_page()
        errors=[]; requests=[]
        page.on("pageerror",lambda e:errors.append(str(e)))
        page.on("request",lambda r:requests.append(r.url) if r.url.startswith(("http:","https:")) else None)
        page.goto(HTML.as_uri())
        def go(name):
            page.locator('#tab-'+name).click()
            assert page.locator('#panel-'+name).is_visible()
            assert page.locator('#tab-'+name).get_attribute('aria-selected')=='true'
        def ready():
            assert page.locator("body").get_attribute("data-preview-status")=="READY",page.locator("#error-msg").inner_text()
        def stale():
            assert page.locator("body").get_attribute("data-preview-status")=="STALE"
            assert page.locator("#fixed-final").inner_text()=="—"
            assert page.locator("#holdings").inner_text()=="未計算"
            assert page.locator("#life-summary").inner_text()=="未計算"
            assert page.locator("#balance-chart polyline").count()==0
            assert page.locator("#annual-table tbody tr").count()==0
        def run():
            go("settings")
            page.locator("#run-button").click()
            if page.locator("body").get_attribute("data-preview-status")=="READY":
                assert page.locator("#panel-results").is_visible()
                assert page.locator("#annual-table tbody tr").count()==int(page.locator("#horizon_years").input_value())+1
                go("settings")
        ready()
        page.locator("#tab-settings").focus()
        page.keyboard.press("ArrowRight")
        assert page.locator("#panel-results").is_visible()
        assert page.evaluate("document.activeElement.id")=="tab-results"
        page.keyboard.press("End")
        assert page.locator("#panel-compare").is_visible()
        page.keyboard.press("Home")
        assert page.locator("#panel-settings").is_visible()
        assert page.locator(".asset-row").count()==3
        assert page.locator(".holding-row").count()==3
        assert page.locator("#assets_weight_sum").get_attribute("data-balanced")=="true"
        assert page.evaluate("window.KAitoAnalyticsMvpBridge.calculateMvpScenario().cpi_cross_engine_concordance")=="PASS"
        # Keep positive final balances so a changed portfolio is observably different.
        go("settings")
        page.locator("#monthly_living_yen").fill("20000")
        stale();run();ready()
        initial=page.locator("#fixed-final").inner_text()
        page.locator("#asset_0_target_weight").fill("59")
        stale();run()
        assert page.locator("body").get_attribute("data-preview-status")=="ERROR"
        assert page.locator("#assets_weight_sum").get_attribute("aria-invalid")=="true"
        assert page.evaluate("document.activeElement.id")=="assets_weight_sum"
        page.locator("#asset_0_target_weight").fill("60")
        run();ready()
        assert page.locator("#fixed-final").inner_text()==initial
        page.locator("#add-asset").click()
        stale()
        assert page.locator(".asset-row").count()==4
        page.locator("#asset_0_target_weight").fill("50")
        page.locator("#asset_3_target_weight").fill("10")
        page.locator("#asset_3_annual_return_pct").fill("8")
        page.locator("#asset_3_initial_yen").fill("1000000")
        page.locator("#rebalance_mode").select_option("THRESHOLD")
        assert page.locator("#rebalance-threshold-wrap").is_visible()
        assert not page.locator("#rebalance-interval-wrap").is_visible()
        page.locator("#rebalance_threshold").fill("3")
        run();ready()
        assert page.locator(".holding-row").count()==4
        assert page.locator("#fixed-final").inner_text()!=initial
        page.locator("#assets .remove-asset").last.click()
        stale()
        page.locator("#asset_0_target_weight").fill("60")
        page.locator("#rebalance_mode").select_option("NONE")
        assert not page.locator("#rebalance-threshold-wrap").is_visible()
        run();ready()
        assert page.locator(".holding-row").count()==3
        assert page.locator("#balance-chart polyline").count()==2
        # Exact life-plan fixture: 24 months, 0% return/CPI, total 1M,
        # 500k one-time income, 200k expense, 12*100k pension, 24*100k living.
        page.locator("#horizon_years").fill("2")
        for i,amount in enumerate(("600000","300000","100000")):
            page.locator(f"#asset_{i}_initial_yen").fill(amount)
            page.locator(f"#asset_{i}_annual_return_pct").fill("0")
        page.locator("#annual_cpi_pct").fill("0")
        page.locator("#monthly_living_yen").fill("100000")
        page.locator("#add-pension").click()
        page.locator("#pension_0_start").fill("13")
        page.locator("#pension_0_end").fill("24")
        page.locator("#pension_0_monthly_yen").fill("100000")
        page.locator("#add-event").click()
        page.locator("#event_0_label").fill("臨時収入")
        page.locator("#event_0_kind").select_option("INCOME")
        page.locator("#event_0_offset").fill("1")
        page.locator("#event_0_amount_yen").fill("500000")
        page.locator("#add-event").click()
        page.locator("#event_1_label").fill("修繕費")
        page.locator("#event_1_offset").fill("7")
        page.locator("#event_1_amount_yen").fill("200000")
        stale()
        for timing in ("MONTH_START","MONTH_END"):
            page.locator("#cashflow_timing").select_option(timing)
            run();ready()
            assert page.locator("#fixed-final").inner_text()=="100,000 円"
            assert page.locator("#cpi-final").inner_text()=="100,000 円"
            assert page.locator("#life-summary .holding-row").count()==3
            assert "13〜24か月目" in page.locator("#life-summary").inner_text()
        # End month is inclusive in UI; 25 exceeds the 24-month horizon.
        page.locator("#pension_0_end").fill("25")
        run()
        assert page.locator("body").get_attribute("data-preview-status")=="ERROR"
        assert page.evaluate("document.activeElement.id")=="pension_0_end"
        assert page.locator("#life-summary").inner_text()=="未計算"
        page.locator("#pension_0_end").fill("24")
        page.locator("#event_1_offset").fill("25")
        run()
        assert page.locator("body").get_attribute("data-preview-status")=="ERROR"
        assert page.evaluate("document.activeElement.id")=="event_1_offset"
        page.locator("#event_1_offset").fill("7")
        page.locator("#one_time_events .remove-life").last.click()
        stale();run();ready()
        assert page.locator("#fixed-final").inner_text()=="300,000 円"
        page.locator("#add-pension").click()
        assert page.locator("#pensions .life-row").count()==2
        assert page.locator("#pension_0_start").input_value()=="13"
        page.locator("#pensions .remove-life").last.click()
        assert page.locator("#pensions .life-row").count()==1
        run();ready()
        assert page.locator("#fixed-final").inner_text()=="300,000 円"
        page.locator("#pensions .remove-life").click()
        stale();run();ready()
        assert page.locator("#fixed-final").inner_text()=="0 円"
        # Rolling and comparison: use funded paths with different cashflows.
        page.locator("#monthly_living_yen").fill("10000")
        page.locator("#stress_profile").select_option("YEAR1_SHOCK")
        run();ready()
        go("results")
        page.locator("#rolling_window_count").fill("6")
        page.locator("#run-rolling").click()
        assert "合成 6件" in page.locator("#rolling-state").inner_text()
        assert page.locator("#rolling-summary .detail").count()==6
        assert page.locator("#rolling-windows tbody tr").count()==6
        assert page.locator("#rolling-chart polyline").count()==1
        page.locator("#rolling-window-details summary").click()
        assert page.locator("#rolling-windows").is_visible()
        page.locator("#rolling_window_count").fill("1")
        page.locator("#run-rolling").click()
        assert page.locator("#rolling-error").inner_text()
        assert page.evaluate("document.activeElement.id")=="rolling_window_count"
        assert page.locator("#rolling-chart polyline").count()==0
        page.locator("#rolling_window_count").fill("6")
        page.locator("#rolling_expense_mode").select_option("FIXED")
        page.locator("#run-rolling").click()
        assert "固定名目生活費" in page.locator("#rolling-state").inner_text()
        go("compare")
        page.locator("#scenario-label").fill("節約案")
        page.locator("#save-scenario").click()
        assert page.locator("#saved-scenarios .saved-row").count()==1
        assert page.locator("#run-compare").is_disabled()
        go("settings")
        page.locator("#monthly_living_yen").fill("20000")
        stale()
        assert page.locator("#rolling-summary .detail").count()==0
        assert page.locator("#rolling-chart polyline").count()==0
        go("compare")
        page.locator("#scenario-label").fill("通常案")
        page.locator("#save-scenario").click()
        assert page.locator("#saved-scenarios .saved-row").count()==2
        page.locator("#baseline-id").select_option("S2")
        page.locator("#run-compare").click()
        assert "基準：通常案" in page.locator("#compare-state").inner_text(),page.locator("#compare-error").inner_text()
        assert page.locator("#compare-summary .holding-row").count()==2
        assert page.locator("#compare-chart polyline").count()==2
        assert "0 円" in page.locator("#compare-summary .holding-row").last.inner_text()
        page.locator("#compare-expense-mode").select_option("FIXED")
        assert page.locator("#compare-chart polyline").count()==2
        go("settings")
        page.locator("#annual_cpi_pct").fill("1")
        go("compare")
        page.locator("#save-scenario").click()
        page.locator("#run-compare").click()
        assert "一致" in page.locator("#compare-error").inner_text()
        assert page.locator("#compare-chart polyline").count()==0
        page.locator("#saved-scenarios .remove-asset").last.click()
        page.locator("#run-compare").click()
        assert page.locator("#compare-chart polyline").count()==2
        go("settings")
        page.locator("#annual_cpi_pct").fill("0")
        run();ready()
        go("results")
        page.locator("#run-rolling").click()
        assert page.locator("#rolling-chart polyline").count()==1
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
        for tab in ("results","compare","settings"):
            go(tab)
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),(width,tab)
            if width in (375,1280):
                page.screenshot(path=str(OUT/f"mvp-{width}-{tab}.png"),full_page=True)
        assert not errors,errors
        assert not requests,requests
        checks.append({"width":width,"status":"PASS","network_requests":len(requests),"page_errors":len(errors),"asset_add_remove":True,"weight_validation_focus":True,"rebalance":True,"stale_clears":True,"life_plan_exact_yen_both_timings":True,"life_plan_invalid_focus":True,"life_plan_add_remove":True,"rolling_ui":True,"scenario_compare_ui":True,"market_mismatch_rejected":True,"accessible_tabs":True,"annual_table":True})
        context.close()
    # Full boundary: all 12 rows, add disabled, 1 row minimum, duplicate ID failure.
    ctx=browser.new_context(viewport={"width":1280,"height":900},offline=True)
    page=ctx.new_page();page.goto(HTML.as_uri())
    for _ in range(9):page.locator("#add-asset").click()
    assert page.locator(".asset-row").count()==12
    assert page.locator("#add-asset").is_disabled()
    page.locator("#asset_11_id").fill("STOCK")
    page.locator("#run-button").click()
    assert page.locator("body").get_attribute("data-preview-status")=="ERROR"
    assert page.evaluate("document.activeElement.id")=="asset_11_id"
    page.locator("#asset_11_id").fill("EXTRA")
    page.locator("#run-button").click()
    assert page.locator("body").get_attribute("data-preview-status")=="READY"
    assert page.locator(".holding-row").count()==12
    page.locator("#tab-settings").click()
    for _ in range(11):page.locator("#assets .remove-asset").last.click()
    assert page.locator(".asset-row").count()==1
    assert page.locator("#assets .remove-asset").is_disabled()
    checks.append({"status":"PASS","asset_limits":"1..12","duplicate_id_focus":True})
    ctx.close()
    # Worst supported market dimension and comparison count, measured in real Chromium.
    ctx=browser.new_context(viewport={"width":1280,"height":900},offline=True)
    page=ctx.new_page();errors=[];requests=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda r:requests.append(r.url) if r.url.startswith(("http:","https:")) else None)
    page.goto(HTML.as_uri())
    for _ in range(9):page.locator("#add-asset").click()
    # Integer percentages sum exactly 100; all twelve assets have nonzero exposure.
    for i in range(12):
        page.locator(f"#asset_{i}_target_weight").fill("12" if i==0 else "8")
        page.locator(f"#asset_{i}_initial_yen").fill("800000")
        page.locator(f"#asset_{i}_annual_return_pct").fill("2")
        page.locator(f"#asset_{i}_shock_annual_return_pct").fill("-10")
    page.locator("#horizon_years").fill("30")
    page.locator("#monthly_living_yen").fill("10000")
    page.locator("#stress_profile").select_option("YEAR1_SHOCK")
    page.locator("#add-pension").click()
    page.locator("#pension_0_start").fill("121")
    page.locator("#pension_0_end").fill("360")
    page.locator("#pension_0_monthly_yen").fill("20000")
    page.locator("#add-event").click()
    page.locator("#event_0_offset").fill("60")
    page.locator("#event_0_amount_yen").fill("100000")
    start=perf_counter();page.locator("#run-button").click()
    assert page.locator("#panel-results").is_visible(),page.locator("#error-msg").inner_text()
    single_ms=round((perf_counter()-start)*1000)
    assert page.locator("#annual-table tbody tr").count()==31
    page.locator("#rolling_window_count").fill("120")
    start=perf_counter();page.locator("#run-rolling").click()
    assert "合成 120件" in page.locator("#rolling-state").inner_text(),page.locator("#rolling-error").inner_text()
    rolling_ms=round((perf_counter()-start)*1000)
    assert page.locator("#rolling-windows tbody tr").count()==120
    for i in range(8):
        page.locator("#tab-settings").click()
        page.locator("#monthly_contribution_yen").fill(str(i*1000))
        page.locator("#tab-compare").click()
        page.locator("#save-scenario").click()
    assert page.locator("#saved-scenarios .saved-row").count()==8
    assert page.locator("#save-scenario").is_disabled()
    page.locator("#baseline-id").select_option("S8")
    start=perf_counter();page.locator("#run-compare").click()
    assert page.locator("#compare-chart polyline").count()==8,page.locator("#compare-error").inner_text()
    compare_ms=round((perf_counter()-start)*1000)
    assert page.locator("#compare-summary .holding-row").count()==8
    # Switching graph mode does not recompute or erase the saved scenarios.
    page.locator("#compare-expense-mode").select_option("FIXED")
    assert page.locator("#compare-chart polyline").count()==8
    assert not errors,errors
    assert not requests,requests
    checks.append({"status":"PASS","browser_max_dimension":{"assets":12,"years":30,"rolling_windows":120,"scenarios":8,"pensions":1,"events":1},"wall_ms":{"single_ui":single_ms,"rolling_ui":rolling_ms,"compare_ui":compare_ms},"network_requests":len(requests),"page_errors":len(errors),"measurement":"Chromium headless CI, Playwright click + rendered DOM, not owner device"})
    page.screenshot(path=str(OUT/"mvp-1280-max-compare.png"),full_page=True)
    ctx.close();browser.close()
(OUT/"browser-results.json").write_text(json.dumps(checks,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps(checks,ensure_ascii=False))
