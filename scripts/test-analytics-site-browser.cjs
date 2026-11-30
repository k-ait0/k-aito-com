'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);}catch{res.writeHead(400);return res.end();}
 let file=path.resolve(root,'.'+pathname);
 if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);return res.end();}
 if(pathname.endsWith('/'))file=path.join(file,'index.html');
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);return res.end();}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});fs.createReadStream(file).pipe(res);
});
(async()=>{
 const external=process.env.KAITO_BASE_URL?.replace(/\/$/,'');
 if(external&&external!=='https://k-aito.com')throw Error('Unexpected production origin');
 if(!external)await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin=external||'http://127.0.0.1:'+server.address().port;
 console.log('Analytics browser QA target:',origin);
 const browser=await chromium.launch({headless:true});const checks=[];
 try{
  for(const width of [320,375,390,1280]){
   const context=await browser.newContext({viewport:{width,height:900}});const page=await context.newPage();const requests=[],errors=[];
   let inApp=false;
   page.on('pageerror',e=>{if(inApp)errors.push(e.message)});
   page.on('request',r=>{if(inApp&&!r.isNavigationRequest())requests.push(r.url())});
   await context.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort());
   await page.goto(origin+'/money/');const link=page.locator('a[href="/lab/analytics/app/"]');assert.equal(await link.count(),1);
   inApp=true;await link.click();await page.waitForURL(origin+'/lab/analytics/app/');await page.waitForFunction(()=>document.body.dataset.previewStatus==='READY');
   assert.equal(await page.locator('#tab-settings').getAttribute('aria-selected'),'true');
   await page.locator('#monthly_living_yen').fill('20000');await page.locator('#run-button').click();
   assert.ok(await page.locator('#panel-results').isVisible());assert.ok(await page.locator('#annual-table tbody tr').count()>1);
   await page.locator('#rolling_window_count').fill('6');await page.locator('#run-rolling').click();
   assert.match(await page.locator('#rolling-state').innerText(),/合成 6件/);
   await page.locator('#tab-compare').click();await page.locator('#save-scenario').click();
   await page.locator('#tab-settings').click();await page.locator('#monthly_contribution_yen').fill('10000');
   await page.locator('#tab-compare').click();await page.locator('#save-scenario').click();await page.locator('#run-compare').click();
   assert.equal(await page.locator('#compare-chart polyline').count(),2);
   for(const t of ['settings','results','compare']){
    await page.locator('#tab-'+t).click();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true,width+' '+t);
    if(width===375||width===1280){fs.mkdirSync(path.join(root,'analytics-site-qa'),{recursive:true});await page.screenshot({path:path.join(root,'analytics-site-qa',width+'-'+t+'.png'),fullPage:true});}
   }
   assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
   inApp=false;await page.locator('nav[aria-label="K. Aito サイト内移動"] a[href="/money/"]').click();await page.waitForURL(origin+'/money/');
   checks.push({width,status:'PASS',money_to_app:true,app_to_money:true,subresource_requests:requests.length,page_errors:errors.length});
   await context.close();
  }
  fs.mkdirSync(path.join(root,'analytics-site-qa'),{recursive:true});fs.writeFileSync(path.join(root,'analytics-site-qa','results.json'),JSON.stringify(checks,null,2)+'\n');console.log(JSON.stringify(checks));
 }finally{await browser.close();if(!external)server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1});
