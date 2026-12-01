const {chromium}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs');
(async()=>{const browser=await chromium.launch();try{
 for(const [file,expected,shown] of [[process.argv[2],65,64],[process.argv[3],64,63]]){
  const page=await browser.newPage({viewport:{width:390,height:844}});
  const req=[],errors=[];page.on('request',r=>req.push(r.url()));page.on('pageerror',e=>errors.push(e.message));
  await page.setContent(fs.readFileSync(file,'utf8'));
  assert.equal(await page.locator('#kpis article').first().locator('strong').innerText(),String(expected));
  assert.match(await page.locator('#cardSummary').innerText(),new RegExp('判定処理済み '+expected+'件.*表示 '+shown+'件.*保留 1件.*分母 '+expected+'件'));
  const rows=await page.locator('#cardRows tr').evaluateAll(rs=>rs.map(r=>({slot:r.dataset.slot,counts:[...r.children].slice(1,5).map(c=>Number(c.textContent)),n:Number(r.children[5].textContent)})));
  assert.equal(rows.length,16);assert.equal(rows.reduce((s,r)=>s+r.n,0),shown);
  for(const r of rows){assert.equal(r.counts.reduce((a,b)=>a+b,0),r.n);assert.ok(r.counts.every(n=>n===0||n===1))}
  const removed=rows.find(r=>r.slot==='SA-00');assert.equal(removed.counts[0],expected===65?1:0);
  await page.selectOption('#cardDenominator','shown');assert.match(await page.locator('#cardSummary').innerText(),new RegExp('分母 '+shown+'件'));
  await page.selectOption('#phase','FINAL_AFTER_YN');assert.equal(await page.locator('#kpis article').first().locator('strong').innerText(),String(expected));
  await page.locator('#questionRows button').first().click();assert.ok((await page.locator('#questionDetail').innerText()).includes('回答分布'));
  assert.deepEqual(req,[]);assert.deepEqual(errors,[]);
  console.log('PASS dashboard DB snapshot '+expected+' completed, '+shown+' shown, one withheld, zero external requests');
  await page.close();
 }
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
