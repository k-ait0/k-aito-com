#!/usr/bin/env python3
"""Non-published staging: serve the actual site checkout on loopback only."""
import hashlib
import json
import shutil
import tempfile
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/"research/analytics/K_Aito_Analytics_App.html"
OUT=ROOT/"mvp-qa"
OUT.mkdir(exist_ok=True)
ROUTE="/lab/analytics/app/"
class LocalHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("X-Robots-Tag","noindex, nofollow")
        self.send_header("Cache-Control","no-store")
        super().end_headers()

with tempfile.TemporaryDirectory(prefix="analytics-local-site-") as temp:
    stage=Path(temp)
    # Actual website snapshot, not a deployment, and no .git or private data.
    for rel in ("index.html","money/index.html","lab/analytics/research-preview.html"):
        dest=stage/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/rel,dest)
    dest=stage/"lab/analytics/app/index.html"
    dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(SOURCE,dest)
    assert SOURCE.read_bytes()==dest.read_bytes()
    with ThreadingHTTPServer(("127.0.0.1",0),partial(LocalHandler,directory=str(stage))) as server:
        worker=threading.Thread(target=server.serve_forever,daemon=True);worker.start()
        origin=f"http://127.0.0.1:{server.server_port}"
        records=[]
        try:
            with sync_playwright() as p:
                browser=p.chromium.launch(headless=True)
                for width in (375,1280):
                    ctx=browser.new_context(viewport={"width":width,"height":900})
                    page=ctx.new_page();errors=[];external=[];subresources=[]
                    page.on("pageerror",lambda e:errors.append(str(e)))
                    def route(r):
                        if not r.request.url.startswith(origin+"/"):
                            external.append(r.request.url);r.abort()
                        else:r.continue_()
                    ctx.route("**/*",route)
                    page.on("request",lambda r:subresources.append(r.url) if not r.is_navigation_request() else None)
                    response=page.goto(origin+ROUTE)
                    assert response.status==200
                    assert response.headers.get("x-robots-tag")=="noindex, nofollow"
                    assert response.body()==SOURCE.read_bytes()
                    assert page.locator("body").get_attribute("data-preview-status")=="READY"
                    page.locator("#monthly_living_yen").fill("20000")
                    page.locator("#run-button").click()
                    assert page.locator("#panel-results").is_visible()
                    page.locator("#rolling_window_count").fill("6")
                    page.locator("#run-rolling").click()
                    assert "合成 6件" in page.locator("#rolling-state").inner_text()
                    page.locator("#tab-compare").click()
                    page.locator("#save-scenario").click()
                    page.locator("#tab-settings").click()
                    page.locator("#monthly_contribution_yen").fill("10000")
                    page.locator("#tab-compare").click()
                    page.locator("#save-scenario").click()
                    page.locator("#run-compare").click()
                    assert page.locator("#compare-chart polyline").count()==2
                    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
                    assert not errors,errors
                    assert not external,external
                    assert not subresources,subresources
                    records.append({"width":width,"status":"PASS","route":ROUTE,"http_status":response.status,"external_requests":len(external),"subresource_requests":len(subresources),"page_errors":len(errors)})
                    ctx.close()
                browser.close()
        finally:
            server.shutdown();worker.join()
result={"mode":"LOOPBACK_ONLY_STAGING_NOT_DEPLOYED","bind":"127.0.0.1","route":ROUTE,"sha256":hashlib.sha256(SOURCE.read_bytes()).hexdigest(),"site_snapshot":"Selected existing entry pages plus unchanged standalone app; not full-site visual QA","published":False,"owner_acceptance":False,"checks":records}
(OUT/"local-web-results.json").write_text(json.dumps(result,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps(result,ensure_ascii=False))
