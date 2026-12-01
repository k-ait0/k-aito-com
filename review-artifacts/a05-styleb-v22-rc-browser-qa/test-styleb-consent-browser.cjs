const {chromium,webkit}=require('playwright');const fs=require('node:fs');const assert=require('node:assert/strict');
(async()=>{for(const [name,engine] of Object.entries({chromium,webkit})){const browser=await engine.launch();try{for(const width of [320,390,1280]){
const page=await browser.newPage({viewport:{width,height:844}});const req=[],err=[];page.on('request',r=>req.push(r.url()));page.on('pageerror',e=>err.push(e.message));await page.setContent(fs.readFileSync(process.argv[2],'utf8'));
assert.equal(await page.locator('#agree').isChecked(),false);assert.equal(await page.locator('#submit').isDisabled(),true);assert.equal(await page.locator('#result-title').isVisible(),true);
await page.locator('#agree').check();assert.equal(await page.locator('#submit').isEnabled(),true);await page.locator('#decline').click();assert.equal(await page.locator('#submit').isDisabled(),true);
await page.locator('#agree').check();await page.locator('#submit').click();assert.equal(await page.locator('#receipt').isVisible(),true);assert.equal(await page.locator('#agree').isDisabled(),true);
await page.locator('#remove').click();assert.equal(await page.locator('#receipt').isVisible(),false);assert.match(await page.locator('#status').innerText(),/削除操作例が完了/);assert.equal(await page.locator('#result-title').isVisible(),true);
await page.locator('#restart').click();assert.equal(await page.locator('#agree').isChecked(),false);assert.equal(await page.locator('#submit').isDisabled(),true);
assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
assert.deepEqual(req,[]);assert.deepEqual(err,[]);await page.close();console.log('PASS',name,width,'no network, no real consent');
}}finally{await browser.close()}}})().catch(e=>{console.error(e);process.exitCode=1});
