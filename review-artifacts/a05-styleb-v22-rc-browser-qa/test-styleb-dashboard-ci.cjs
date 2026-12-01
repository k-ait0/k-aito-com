const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const html=fs.readFileSync(process.argv[2],'utf8');
(async()=>{let n=0;for(const [name,engine] of Object.entries({chromium,webkit})){const browser=await engine.launch();try{for(const viewport of [{width:390,height:844},{width:1280,height:800}]){
 const page=await browser.newPage({viewport});const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));await page.setContent(html);
 const versions=await page.locator('#version option').evaluateAll(x=>x.map(o=>o.value));
 for(const version of versions)for(const period of ['all','last7','last1']){
  await page.selectOption('#version',version);await page.selectOption('#period',period);await page.selectOption('#cardDenominator','all');
  const d=await page.evaluate(()=>{const data=JSON.parse(document.getElementById('data').textContent);const v=document.getElementById('version').value,p=document.getElementById('period').value;const ds=[...new Set(data.dailyTypeCounts.filter(r=>r.questionnaire_version===v).map(r=>r.day_jst))].sort();const last=ds.at(-1);const cut=new Date(last+'T00:00:00Z');cut.setUTCDate(cut.getUTCDate()-6);const chosen=p==='all'?ds:p==='last1'?[last]:ds.filter(day=>day>=cut.toISOString().slice(0,10));const rows=data.stylebDaily.filter(r=>r.questionnaire_version===v&&chosen.includes(r.day_jst));const all=rows.reduce((s,r)=>s+r.n,0),shown=rows.filter(r=>r.state==='RESEARCH_PREVIEW').reduce((s,r)=>s+r.n,0);return {all,shown}});
  assert.match(await page.locator('#cardSummary').innerText(),new RegExp('判定処理済み '+d.all+'件.*表示 '+d.shown+'件.*保留 '+(d.all-d.shown)+'件.*分母 '+d.all+'件'));
  assert.equal(await page.locator('#cardRows tr').count(),16);
  const count=await page.locator('#cardRows tr').evaluateAll(rows=>rows.reduce((s,r)=>s+Number(r.children[5].textContent),0));assert.equal(count,d.shown);
  const initial=await page.locator('#cardRows').innerText();await page.selectOption('#phase','FINAL_AFTER_YN');assert.equal(await page.locator('#cardRows').innerText(),initial);await page.selectOption('#phase','BASE_30');
  await page.selectOption('#cardDenominator','shown');assert.match(await page.locator('#cardSummary').innerText(),new RegExp('分母 '+d.shown+'件'));
  n++;
 }
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.close();console.log('PASS',name,viewport.width);
}}finally{await browser.close()}}console.log('PASS filter cases',n)})().catch(e=>{console.error(e);process.exitCode=1});
