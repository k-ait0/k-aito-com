#!/usr/bin/env python3
"""Actual Chromium file:// MVP UI acceptance; synthetic assumptions only."""
import json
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
        def ready():
            assert page.locator("body").get_attribute("data-preview-status")=="READY",page.locator("#error-msg").inner_text()
        def stale():
            assert page.locator("body").get_attribute("data-preview-status")=="STALE"
            assert page.locator("#fixed-final").inner_text()=="—"
            assert page.locator("#holdings").inner_text()=="未計算"
            assert page.locator("#balance-chart polyline").count()==0
        def run():
            page.locator("#run-button").click()
        ready()
        assert page.locator(".asset-row").count()==3
        assert page.locator(".holding-row").count()==3
        assert page.locator("#assets_weight_sum").get_attribute("data-balanced")=="true"
        assert page.evaluate("window.KAitoAnalyticsMvpBridge.calculateMvpScenario().cpi_cross_engine_concordance")=="PASS"
        # Keep positive final balances so a changed portfolio is observably different.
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
        page.locator(".remove-asset").last.click()
        stale()
        page.locator("#asset_0_target_weight").fill("60")
        page.locator("#rebalance_mode").select_option("NONE")
        assert not page.locator("#rebalance-threshold-wrap").is_visible()
        run();ready()
        assert page.locator(".holding-row").count()==3
        assert page.locator("#balance-chart polyline").count()==2
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"),width
        if width in (375,1280):page.screenshot(path=str(OUT/f"mvp-{width}.png"),full_page=True)
        assert not errors,errors
        assert not requests,requests
        checks.append({"width":width,"status":"PASS","network_requests":len(requests),"page_errors":len(errors),"asset_add_remove":True,"weight_validation_focus":True,"rebalance":True,"stale_clears":True})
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
    for _ in range(11):page.locator(".remove-asset").last.click()
    assert page.locator(".asset-row").count()==1
    assert page.locator(".remove-asset").is_disabled()
    checks.append({"status":"PASS","asset_limits":"1..12","duplicate_id_focus":True})
    ctx.close();browser.close()
(OUT/"browser-results.json").write_text(json.dumps(checks,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps(checks,ensure_ascii=False))
