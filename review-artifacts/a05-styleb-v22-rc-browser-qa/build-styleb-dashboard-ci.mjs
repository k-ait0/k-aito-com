// Synthetic-only D265 dashboard extension. No network or production data.
import fs from 'node:fs';
import assert from 'node:assert/strict';
const [source,destination]=process.argv.slice(2);
const html=fs.readFileSync(source,'utf8');
const marker=html.match(/<script id="data" type="application\/json">([\s\S]*?)<\/script>/);
assert.ok(marker);
const data=JSON.parse(marker[1]);
assert.equal(data.synthetic,true);assert.equal(data.noActualResponses,true);
assert.equal(data.flags.dbConnected,false);assert.equal(data.flags.networkEnabled,false);
const slots=['SA','SC','CA','CC'].flatMap(g=>['11','10','01','00'].map(s=>g+'-'+s));
const labels=['北極星','霊峰','港','月','世界樹','大海','虹','星座','ペガサス','フェニックス','九尾狐','ケット・シー','双龍','鴉天狗','鯨の群れ','カーバンクル'];
const colors=['R','B','Y','G'];
// Fixed synthetic fixtures, explicitly not measured population distributions.
const versions=[...new Set(data.dailyTypeCounts.map(r=>r.questionnaire_version))];
const dates=[...new Set(data.dailyTypeCounts.map(r=>r.day_jst))].sort();
const daily=[];
for(const v of versions)for(const day of dates){
 const all=data.dailyTypeCounts.filter(r=>r.questionnaire_version===v&&r.day_jst===day&&r.phase==='BASE_30').reduce((n,r)=>n+r.n,0);
 if(!all)continue;
 const withheld=Math.floor(all/4);
 daily.push({questionnaire_version:v,day_jst:day,policy_version:'STYLEB_V22_RC_1',state:'WITHHELD',motif_slot:null,color_code:null,n:withheld});
 for(let i=0;i<all-withheld;i++){const slot=slots[(i+dates.indexOf(day))%16],color=colors[(i+Math.floor(i/16)+dates.indexOf(day))%4];daily.push({questionnaire_version:v,day_jst:day,policy_version:'STYLEB_V22_RC_1',state:'RESEARCH_PREVIEW',motif_slot:slot,color_code:color,n:1})}
}
data.stylebDaily=daily;
let out=html.replace(marker[0],()=>'<script id="data" type="application/json">'+JSON.stringify(data).replace(/</g,'\\u003c')+'</script>');
const section='<section class="card" aria-label="Style B カード分布"><h2>Style B 寓意カード・配色分布</h2><p class="muted">従来の16タイプとは別の合成例。30問の根拠のみでカードを選択し、Y/N補完後もカード判定は変化しません。未確定は按分しません。実回答の分布ではありません。</p><div class="filter"><label for="cardDenominator">カード分布の分母</label><select id="cardDenominator"><option value="all">全カード判定処理済み</option><option value="shown">カード表示者のみ</option></select></div><p id="cardSummary" aria-live="polite"></p><div class="table-scroll"><table class="datatable"><thead><tr><th>寓意カード</th><th>R</th><th>B</th><th>Y</th><th>G</th><th>合計</th><th>割合</th></tr></thead><tbody id="cardRows"></tbody></table></div></section>';
const anchor='<section class="card" aria-label="設問別の回答分布">';
assert.equal(out.split(anchor).length,2);out=out.replace(anchor,section+anchor);
const js=`
 function paintCards(version,days){
  const rows=data.stylebDaily.filter(r=>r.questionnaire_version===version&&days.has(r.day_jst));
  const slots=${JSON.stringify(slots)},labels=${JSON.stringify(labels)},colors=${JSON.stringify(colors)};
  const all=rows.reduce((s,r)=>s+r.n,0),shown=rows.filter(r=>r.state==='RESEARCH_PREVIEW').reduce((s,r)=>s+r.n,0);
  const den=$('cardDenominator').value==='shown'?shown:all;
  $('cardSummary').textContent='判定処理済み '+all+'件 ／ 表示 '+shown+'件 ／ 保留 '+(all-shown)+'件 ／ 分母 '+den+'件';
  $('cardRows').replaceChildren(...slots.map((slot,i)=>{
   const tr=make('tr');tr.dataset.slot=slot;
   const nums=colors.map(c=>rows.filter(r=>r.motif_slot===slot&&r.color_code===c&&r.state==='RESEARCH_PREVIEW').reduce((s,r)=>s+r.n,0));
   const n=nums.reduce((a,b)=>a+b,0);
   for(const value of [labels[i],...nums,n,den?toPercent(n/den):'—'])tr.append(make('td','',value));
   return tr;
  }));
 }
`;
assert.equal(out.split(' function paint(){').length,2);
out=out.replace(' function paint(){',js+' function paint(){').replace('paintKpis(type,flagged);paintTypes(type);paintQueue(flagged);','paintKpis(type,flagged);paintTypes(type);paintQueue(flagged);paintCards(version,days);').replace('["version","period","phase","denominator","format"]','["version","period","phase","denominator","format","cardDenominator"]');
fs.writeFileSync(destination,out);
assert.equal(daily.reduce((n,r)=>n+r.n,0),data.dailyTypeCounts.filter(r=>r.phase==='BASE_30').reduce((n,r)=>n+r.n,0));
console.log('PASS synthetic dashboard fixture reconciles with all BASE_30 sessions; '+daily.length+' aggregate rows');
