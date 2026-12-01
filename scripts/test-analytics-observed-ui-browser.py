#!/usr/bin/env python3
"""Loopback-only Chromium regression for observed research UI. No external data."""
import json
import os
from pathlib import Path
from threading import Thread
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
PAGES = ROOT / "research" / "analytics"
NAMES = {
    "analytics-observed-draft.html",
    "analytics-observed-draft.js",
    "analytics-observed-readiness.html",
    "analytics-observed-result-fixture.html",
    "analytics-observed-compare-fixture.html",
}
# Only the five enumerated research UI files may be served, not the repository tree.
payloads = {"/" + n: (PAGES / n).read_bytes() for n in NAMES}

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        data = payloads.get(self.path)
        if data is None:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header("Content-Type", "application/javascript; charset=utf-8" if self.path.endswith(".js") else "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
thread = Thread(target=server.serve_forever, daemon=True)
thread.start()
origin = f"http://127.0.0.1:{server.server_port}"
out = ROOT / "observed-ui-qa"
out.mkdir(exist_ok=True)
checks = []

def run_width(browser, width):
    ctx = browser.new_context(viewport={"width": width, "height": 900})
    page = ctx.new_page()
    errors, external, requests = [], [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: requests.append(r.url))
    def filter_request(route):
        if not route.request.url.startswith(origin + "/") or route.request.url[len(origin):] not in payloads:
            external.append(route.request.url)
            route.abort()
        else:
            route.continue_()
    ctx.route("**/*", filter_request)
    assertions = 0
    def check(value, label):
        nonlocal assertions
        assert value, f"{width}: {label}"
        assertions += 1
    def visible_width():
        return page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
    def open_page(name):
        response = page.goto(origin + "/" + name, wait_until="load")
        check(response is not None and response.status == 200, name + " HTTP 200")
        check(visible_width(), name + " no page overflow")
    try:
        open_page("analytics-observed-draft.html")
        expect(page.locator("#draft-status")).to_contain_text("条件形式：有効")
        check(page.locator("[data-asset]").count() == 12, "12 asset rows")
        check(page.locator("#save").is_enabled(), "valid default draft")
        check(page.locator("button", has_text="実データ分析を実行").is_disabled(), "analysis stays disabled")
        check(page.locator("button", has_text="実データで比較").is_disabled(), "comparison stays disabled")
        # Invalid weights, then repair; sub-basis-point entries must not be rounded silently.
        w = page.locator('[data-asset="JP_EQUITY"] .weight')
        w.fill("59")
        expect(page.locator("#draft-status")).to_contain_text("100%")
        check(page.locator("#save").is_disabled(), "invalid weight")
        w.fill("60.001")
        check(page.locator("#save").is_disabled(), "fractional basis point rejected")
        w.fill("60")
        expect(page.locator("#save")).to_be_enabled()
        # Pension and event rows; changing the horizon must not truncate either silently.
        page.locator("#add-pension").click()
        pension = page.locator("#pensions fieldset").first
        pension.locator(".start").fill("13")
        pension.locator(".end").fill("120")
        pension.locator(".amount").fill("50000")
        page.locator("#add-event").click()
        event = page.locator("#events fieldset").first
        event.locator(".offset").fill("120")
        event.locator(".event-kind").select_option("EXPENSE")
        event.locator(".amount").fill("300000")
        check(page.locator("#pensions fieldset").count() == 1 and page.locator("#events fieldset").count() == 1, "life rows added")
        check(page.locator("#save").is_enabled(), "valid life events")
        page.locator("#years").fill("9")
        check(page.locator("#save").is_disabled(), "shortened horizon rejected")
        page.locator("#years").fill("10")
        expect(page.locator("#save")).to_be_enabled()
        page.locator("#scenario-name").fill("基準")
        page.locator("#save").click()
        expect(page.locator("#count")).to_have_text("1 / 8")
        check("1件 / 1件" in page.locator("#saved").inner_text(), "saved life rows")
        page.locator("#living").fill("80000")
        page.locator("#scenario-name").fill("比較")
        page.locator("#save").click()
        expect(page.locator("#compare-status")).to_contain_text("比較形式は一致")
        check(page.locator("#saved tr").count() == 2, "two scenarios")
        page.locator("#expense").select_option("FIXED")
        page.locator("#scenario-name").fill("方式不一致")
        page.locator("#save").click()
        expect(page.locator("#compare-status")).to_contain_text("一致させて")
        check(page.locator("#saved tr").count() == 3, "mismatched scenario flagged")
        page.locator("#saved tr").last.get_by_role("button", name="削除").click()
        expect(page.locator("#compare-status")).to_contain_text("比較形式は一致")
        event.get_by_role("button", name="削除").click()
        pension.get_by_role("button", name="削除").click()
        check(page.locator("#events fieldset").count() == 0 and page.locator("#pensions fieldset").count() == 0, "life rows removed")
        check("1件 / 1件" in page.locator("#saved").inner_text(), "saved draft remains independent")
        # Neither disabled button has an execution listener even after DOM enablement.
        page.locator("button", has_text="実データ分析を実行").evaluate("(el) => {el.disabled=false;el.click();}")
        check("未計算" in page.locator("#results").inner_text(), "no result on forced button enable")
        page.reload(wait_until="load")
        expect(page.locator("#count")).to_have_text("0 / 8")
        check(page.locator("#saved tr").count() == 0, "reload clears memory")
        check(page.locator("button", has_text="実データ分析を実行").is_disabled(), "reload restores stop")
        check(page.evaluate("localStorage.length === 0 && sessionStorage.length === 0"), "no storage")
        if width in (375, 1280):
            page.screenshot(path=str(out / f"draft-{width}.png"), full_page=True)
        open_page("analytics-observed-readiness.html")
        check(page.locator(".asset").count() == 12, "12 readiness cards")
        check(page.locator(".asset .tag").all_text_contents() == ["保留"] * 12, "all held")
        check(page.locator("button", has_text="実データ分析を実行").is_disabled(), "readiness stop")
        page.locator("details summary", has_text="複数資産の共通期間").click()
        check(visible_width(), "readiness expanded no overflow")
        if width in (375, 1280):
            page.screenshot(path=str(out / f"readiness-{width}.png"), full_page=True)
        open_page("analytics-observed-result-fixture.html")
        check("合成データによる表示検査専用" in page.locator("body").inner_text(), "result marked synthetic")
        check(page.locator("tbody tr").count() == 13, "13 synthetic result rows")
        check(page.locator("meter").count() > 0, "distribution meters")
        if width in (375, 1280):
            page.screenshot(path=str(out / f"result-{width}.png"), full_page=True)
        open_page("analytics-observed-compare-fixture.html")
        check("合成データ専用の表示検査" in page.locator("body").inner_text(), "comparison marked synthetic")
        check(page.locator("tbody").nth(0).locator("tr").count() == 3, "3 comparison cases")
        check(page.locator("tbody").nth(1).locator("tr").count() == 39, "13 x 3 comparison details")
        if width in (375, 1280):
            page.screenshot(path=str(out / f"compare-{width}.png"), full_page=True)
        check(not errors, "no page errors: " + repr(errors))
        check(not external, "no external requests: " + repr(external))
        return {"width": width, "status": "PASS", "assertions": assertions, "external_requests": len(external), "page_errors": len(errors), "local_requests": len(requests)}
    finally:
        ctx.close()

try:
    with sync_playwright() as p:
        exe = os.environ.get("KAITO_CHROMIUM_EXECUTABLE")
        browser = p.chromium.launch(headless=True, **({"executable_path": exe} if exe else {}))
        try:
            for width in (320, 375, 390, 1280):
                checks.append(run_width(browser, width))
        finally:
            browser.close()
    result = {"status": "PASS", "checks": checks, "total_assertions": sum(x["assertions"] for x in checks), "real_data_connected": False, "publication_approved": False}
    (out / "result.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False))
finally:
    server.shutdown()
    server.server_close()
