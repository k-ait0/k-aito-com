#!/usr/bin/env python3
"""Partial Chromium display QA without URL navigation; not CSP/HTTP acceptance."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import hashlib
import json
import os

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "research/analytics"
OUT = ROOT / "observed-ui-qa" / "inmemory-static"
OUT.mkdir(parents=True, exist_ok=True)
EXPECTED = {
    "readiness": "8c3d01178b18e19c619ac7b093aaff029d1313a4",
    "result-fixture": "eeb5c66d8646333179707c4f542f0be8d7422494",
    "compare-fixture": "9872d1d73831524b48922e57f10fbe64074be08e",
}
results = []
with sync_playwright() as p:
    executable = os.environ.get("KAITO_CHROMIUM_EXECUTABLE")
    browser = p.chromium.launch(headless=True, **({"executable_path": executable} if executable else {}))
    print("Chromium", browser.version)
    try:
        for name, sha in EXPECTED.items():
            raw = (BASE / f"analytics-observed-{name}.html").read_bytes()
            actual = hashlib.sha1(f"blob {len(raw)}\0".encode() + raw).hexdigest()
            assert actual == sha, (name, actual, sha)
            for width in (320, 375, 390, 1280):
                ctx = browser.new_context(viewport={"width": width, "height": 900})
                page = ctx.new_page()
                errors, requests, checks, fail = [], [], [], []
                page.on("pageerror", lambda e: errors.append(str(e)))
                def block(route):
                    requests.append(route.request.url)
                    route.abort()
                ctx.route("**/*", block)
                def ck(value, label):
                    checks.append(label)
                    if not value:
                        fail.append(label)
                def widthok():
                    return page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                def contained(sel):
                    return page.locator(sel).evaluate_all('(els)=>els.every(e=>e.scrollWidth <= e.clientWidth+1 || ["auto","scroll"].includes(getComputedStyle(e).overflowX))')
                try:
                    page.set_content(raw.decode(), wait_until="domcontentloaded")
                    ck(page.locator("h1").count() == 1, "one h1")
                    ck(page.locator("h1").is_visible(), "heading visible")
                    ck(widthok(), "page width")
                    ck(page.locator("meta[name=robots]").get_attribute("content") == "noindex,nofollow", "noindex")
                    ck(page.locator("script").count() == 0, "no JS")
                    ck(page.locator("form").count() == 0, "no form")
                    if name == "readiness":
                        ck(page.locator(".asset").count() == 12, "12 assets")
                        ck(page.locator(".asset .tag").all_text_contents() == ["保留"] * 12, "all held")
                        ck(page.get_by_role("button", name="実データ分析を実行").is_disabled(), "blocked")
                        ck(page.locator("tbody").nth(0).locator("tr").count() == 4, "4 single series")
                        ck(page.locator("tbody").nth(1).locator("tr").count() == 11, "11 combinations")
                        ck(page.locator("tbody").nth(2).locator("tr").count() == 8, "8 auxiliary")
                        page.locator("details summary", has_text="複数資産の共通期間").click()
                        ck(page.locator("tbody").nth(1).is_visible(), "expand combinations")
                        ck(widthok(), "expanded page width")
                        page.locator(".asset details summary").first.click()
                        ck(page.locator(".asset details").first.get_attribute("open") is not None, "asset details expanded")
                        ck(widthok(), "asset details width")
                        ck(contained(".tablewrap"), "scrollable tables")
                    elif name == "result-fixture":
                        ck("合成データによる表示検査専用" in page.locator("body").inner_text(), "synthetic label")
                        ck(page.locator(".metric").count() == 6, "6 metrics")
                        ck(page.locator("tbody tr").count() == 13, "13 rows")
                        ck(page.locator("meter").count() == 10, "10 bins")
                        ck(sum(map(int, page.locator("meter").evaluate_all("(els)=>els.map(x=>x.value)"))) == 13, "bins count")
                        ck(contained(".scroll"), "scrollable table")
                        ck(contained(".metric,.barrow"), "metrics and bins contained")
                    else:
                        ck("合成データ専用の表示検査" in page.locator("body").inner_text(), "synthetic label")
                        ck(page.locator("tbody").nth(0).locator("tr").count() == 3, "3 scenarios")
                        ck(page.locator("tbody").nth(1).locator("tr").count() == 39, "39 rows")
                        ck(page.locator(".bar").count() == 3, "3 bars")
                        ck(page.locator(".track .fill").count() == 3, "3 fills")
                        ck(contained(".scroll"), "scrollable tables")
                        ck(contained(".bar"), "bars contained")
                    ck(not errors, "no page errors")
                    ck(not requests, "no network requests")
                    page.screenshot(path=str(OUT / f"{name}-{width}.png"), full_page=True)
                except Exception as e:
                    fail.append(str(e))
                finally:
                    ctx.close()
                res = {"page": name, "width": width, "status": "FAIL" if fail else "PASS", "checks": len(checks), "failed": fail, "page_errors": len(errors), "requests": len(requests)}
                results.append(res)
                print(json.dumps(res, ensure_ascii=False))
    finally:
        browser.close()
(OUT / "result.json").write_text(json.dumps(results, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
assert len(results) == 12 and sum(x["checks"] for x in results) == 196 and all(x["status"] == "PASS" for x in results)
