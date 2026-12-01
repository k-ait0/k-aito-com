// Only instrument the exact RC in memory inside an automated browser.
// No network, persistence, real consent, production HTML change or runtime uploader.
const {chromium,webkit}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto');
let html=fs.readFileSync(process.argv[2],'utf8');
assert.equal(crypto.createHash('sha256').update(html).digest('hex'),'28d6ef7c201c0544d9debb521545f0453160fdd322832b5d1f7c715921ac44e3');
function replace(old,next){assert.equal(html.split(old).length,2,old);html=html.replace(old,()=>next)}
replace('let ynState={responses:{},reasons:{}},ynOffer=null,ynPosition=0;',`let ynState={responses:{},reasons:{}},ynOffer=null,ynPosition=0;
 const ciShown=new Set();
 globalThis.__A05_CI_CAPTURE=()=>{
  if(document.body.dataset.screen!=='result'||!manifest||manifest.ids.length!==30||!manifest.ids.every(answered))throw Error('CI: finalized result required');
  const manifestIndex=data.manifests.findIndex(m=>m.seed===manifest.seed);
  const exposures=manifest.ids.map(id=>({questionId:id,revision:1,phase:'CORE',...(answers[id]===null?{responseCode:skipReasons[id]==='UNKNOWN'?'SKIP_UNKNOWN':'SKIP_NOT_APPLICABLE'}:{responseCode:'SCALE_7',scaleValue:answers[id]})}));
  for(const id of ciShown){const answer=ynState.responses[id];exposures.push({questionId:id,revision:1,phase:'YN',responseCode:answer===undefined?'NOT_ANSWERED':{YES:'YN_YES',NO:'YN_NO',UNSURE:'YN_UNSURE'}[answer]})}
  return {manifestIndex,exposures,state:document.getElementById('a05-styleb-v15').dataset.state};
 };`);
replace('ynState={responses:{},reasons:{}};ynOffer=null;ynPosition=0;','ynState={responses:{},reasons:{}};ynOffer=null;ynPosition=0;ciShown.clear();');
replace('const q=ynOffer.questions[ynPosition];','const q=ynOffer.questions[ynPosition];ciShown.add(q.id);');
(async()=>{const records=[];
 for(const [engine,driver] of Object.entries({chromium,webkit})){
 const browser=await driver.launch();try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>requests.push(r.url()));
 await page.setContent(html,{waitUntil:'load'});
 await page.locator('#start').click();
 assert.equal(await page.evaluate(()=>{try{__A05_CI_CAPTURE();return false}catch{return true}}),true);
 async function core(mode='mid'){
  for(let i=0;i<30;i++){
   if(mode==='mixed'&&i===0){await page.locator('#skipUnknown').click();continue}
   if(mode==='mixed'&&i===1){await page.locator('#skipNA').click();continue}
   await page.locator('#scale button').nth(mode==='strong'?6:3).click();await page.locator('#next').click();
  }
 }
 const capture=async(name,expected)=>{
  const x=await page.evaluate(()=>__A05_CI_CAPTURE());
  assert.equal(x.exposures.length,30+expected.length);assert.deepEqual(x.exposures.slice(30).map(e=>e.responseCode),expected);
  assert.equal(new Set(x.exposures.map(e=>e.questionId)).size,x.exposures.length);
  records.push({engine,name,...x});console.log('PASS',engine,name);
 };
 await core('mixed');await capture('no YN exposed',[]);
 assert.deepEqual(records.at(-1).exposures.slice(0,2).map(e=>e.responseCode),['SKIP_UNKNOWN','SKIP_NOT_APPLICABLE']);
 await page.locator('#ynButton').click();await page.locator('#ynStop').click();await capture('stop before answer',['NOT_ANSWERED']);
 await page.locator('#ynButton').click();await page.locator('#ynChoices button').first().click();await page.locator('#ynStop').click();await capture('resume then stop after first answer',['YN_YES']);
 await page.locator('#ynButton').click();await page.locator('#ynStop').click();await capture('second displayed unanswered',['YN_YES','NOT_ANSWERED']);
 await page.locator('#restart').click();await core();await page.locator('#ynButton').click();await page.locator('#ynChoices button').first().click();await page.locator('#ynNext').click();await page.locator('#ynPrev').click();await page.locator('#ynChoices button').last().click();await page.locator('#ynNext').click();await page.locator('#ynChoices button').nth(1).click();await page.locator('#ynStop').click();await capture('back edit without duplicate',['YN_UNSURE','YN_NO']);
 await page.locator('#restart').click();await core('strong');await capture('restart clears prior exposures',[]);assert.equal(records.at(-1).state,'RESEARCH_PREVIEW');
 assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);await page.close();
 }finally{await browser.close()}}
 fs.writeFileSync(process.argv[3],JSON.stringify({synthetic:true,records}));assert.equal(records.length,12);
 console.log('PASS 12 browser-driven payloads, no external requests or runtime errors');
})().catch(e=>{console.error(e);process.exitCode=1});
