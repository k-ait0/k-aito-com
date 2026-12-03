const {chromium,webkit}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const html=fs.readFileSync(process.argv[2],'utf8'),url='https://a05-preview.invalid/';
(async()=>{let n=0;for(const [name,engine] of Object.entries({chromium,webkit})){
 const browser=await engine.launch();try{for(const width of [320,390,1280]){
 const page=await browser.newPage({viewport:{width,height:844}}),unexpected=[],errors=[];
 await page.route('**/*',r=>{if(r.request().url()===url&&r.request().isNavigationRequest())return r.fulfill({contentType:'text/html',body:html});unexpected.push(r.request().url());return r.abort()});
 page.on('pageerror',e=>errors.push(e.message));await page.goto(url);
 const q=id=>page.locator('#'+id);
 assert.equal(await q('adult').isChecked(),false);assert.equal(await q('agree').isChecked(),false);
 assert.equal(await q('prepare').isDisabled(),true);await q('agree').check();assert.equal(await q('prepare').isDisabled(),true);
 await q('adult').check();await q('prepare').click();await q('credential').waitFor({state:'visible'});
 const key=await q('secret').innerText();assert.match(key,/[a-f0-9]{64}$/);
 assert.equal(await q('submit').isDisabled(),true);await q('saved').check();assert.equal(await q('submit').isEnabled(),true);
 await q('adult').uncheck();assert.equal(await q('credential').isVisible(),false);assert.equal(await q('prepare').isDisabled(),true);
 await q('adult').check();await q('prepare').click();await q('credential').waitFor({state:'visible'});
 const second=await q('secret').innerText();assert.notEqual(second,key);await q('saved').check();
 await q('fail').click();assert.equal(await q('secret').innerText(),second);assert.equal(await q('remove').isVisible(),true);assert.equal(await q('submit').isDisabled(),true);
 await q('remove').click();assert.equal(await q('credential').isVisible(),false);assert.equal(await q('secret').innerText(),'');assert.equal(await q('result-title').isVisible(),true);
 await q('restart').click();assert.equal(await q('adult').isChecked(),false);assert.equal(await q('agree').isChecked(),false);
 await q('adult').check();await q('agree').check();await q('prepare').click();await q('credential').waitFor({state:'visible'});await q('saved').check();await q('submit').click();assert.equal(await q('remove').isVisible(),true);await q('remove').click();
 assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
 assert.deepEqual(unexpected,[]);assert.deepEqual(errors,[]);await page.close();n++;console.log('PASS',name,width,'age, consent, pre-held credential, uncertain receipt, withdrawal, no external requests');
 }}finally{await browser.close()}}assert.equal(n,6)})().catch(e=>{console.error(e);process.exitCode=1});
