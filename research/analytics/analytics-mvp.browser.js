'use strict';
(function(){
  const core=window.KAitoAnalyticsMvpBridge;
  const $=id=>document.getElementById(id);
  const money=x=>Number(x).toLocaleString('ja-JP')+' 円';
  const yen=x=>Math.abs(x)>=100000000?((x/100000000).toLocaleString('ja-JP',{maximumFractionDigits:2})+' 億円'):money(x);
  const labels=Object.freeze({
    monthly_contribution_yen:'毎月の積立',monthly_living_yen:'毎月の生活費',horizon_years:'試算期間',
    annual_cpi_pct:'仮定する年率CPI変動',cashflow_timing:'収支の決済時点',stress_profile:'市場シナリオ',
    rebalance_mode:'リバランス方式',rebalance_interval_months:'実施間隔',rebalance_threshold:'配分の乖離'
  });
  const fieldIds=Object.keys(labels);
  let lastTimeline=null,serial=0,lifeSerial=0;
  const assetFields=[
    ['id','資産ID','text',null,null,null],['label','資産名','text',null,null,null],
    ['initial_yen','初期保有額（円）','number',0,100000000000,1],
    ['target_weight','目標配分（%）','number',0,100,0.01],
    ['annual_return_pct','年率リターン（%）','number',-95,100,0.1],
    ['shock_annual_return_pct','ショック年率（%）','number',-95,100,0.1]
  ];
  const value=id=>{
    const el=$(id),text=el.value;
    if(String(text).trim()===''||!Number.isFinite(Number(text))){
      const error=Error((labels[id]||el.dataset.label||id)+'に有効な数値を入力してください');
      error.fieldId=id;throw error;
    }return Number(text);
  };
  function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
  function snapshotAssets(){
    return [...$('assets').querySelectorAll('.asset-row')].map(row=>Object.fromEntries(assetFields.map(([k])=>[k,row.querySelector('[data-key="'+k+'"]').value])));
  }
  function newAsset(){
    let id;const ids=new Set(snapshotAssets().map(a=>a.id));do{id='ASSET_'+(++serial);}while(ids.has(id));
    return {id,label:'追加資産 '+serial,initial_yen:'0',target_weight:'0',annual_return_pct:'0',shock_annual_return_pct:'-30'};
  }
  function renderAssets(assets){
    const container=$('assets');container.replaceChildren();
    assets.forEach((a,i)=>{
      const row=node('fieldset','asset-row');row.appendChild(node('legend',null,'資産 '+(i+1)));
      for(let j=0;j<assetFields.length;j+=2){
        const pair=node('div','field two');
        for(const [k,label,type,min,max,step] of assetFields.slice(j,j+2)){
          const wrap=node('div');const input=node('input');input.id='asset_'+i+'_'+k;input.type=type;input.value=a[k]??'';input.dataset.key=k;input.dataset.label=label;input.required=true;
          if(type==='number'){input.min=min;input.max=max;input.step=step;input.inputMode='decimal';}
          if(k==='id')input.maxLength=32;if(k==='label')input.maxLength=40;
          const l=node('label',null,label);l.htmlFor=input.id;wrap.append(l,input);pair.appendChild(wrap);
        }row.appendChild(pair);
      }
      const remove=node('button','remove-asset','削除');remove.type='button';remove.disabled=assets.length===1;remove.setAttribute('aria-label','資産 '+(i+1)+' を削除');
      remove.addEventListener('click',()=>{const rows=snapshotAssets();rows.splice(i,1);renderAssets(rows);markDirty();$('add-asset').focus();});
      row.appendChild(remove);container.appendChild(row);
    });
    $('add-asset').disabled=assets.length>=12;
    updateTotals();
  }
  function updateTotals(){
    const rows=snapshotAssets();
    const weights=rows.map(a=>a.target_weight.trim()===''?NaN:Number(a.target_weight));
    const total=weights.reduce((s,n)=>s+n,0);
    const valid=weights.every(n=>Number.isFinite(n)&&n>=0&&n<=100)&&Math.abs(total-100)<=1e-8;
    $('assets_weight_sum').textContent='目標配分合計：'+(Number.isFinite(total)?total.toLocaleString('ja-JP',{maximumFractionDigits:8})+'%':'—')+(valid?'（OK）':'（100%に調整）');
    $('assets_weight_sum').dataset.balanced=String(valid);
    const amounts=rows.map(a=>a.initial_yen.trim()===''?NaN:Number(a.initial_yen));
    const initial=amounts.reduce((s,n)=>s+n,0);
    $('initial-total').textContent='初期資産合計：'+(amounts.every(n=>Number.isSafeInteger(n)&&n>=0)&&Number.isSafeInteger(initial)?money(initial):'—');
  }
  function updateRebalance(){
    $('rebalance-interval-wrap').hidden=$('rebalance_mode').value!=='PERIODIC';
    $('rebalance-threshold-wrap').hidden=$('rebalance_mode').value!=='THRESHOLD';
  }
  const lifeFields={
    pension:[['label','受取名称','text'],['start','開始月（何か月目）','number'],['end','終了月（含む）','number'],['monthly_yen','月額（円）','money']],
    event:[['label','収支名称','text'],['offset','発生月（何か月目）','number'],['kind','収支区分','select'],['amount_yen','金額（円）','money']]
  };
  const lifeContainer=type=>type==='pension'?'pensions':'one_time_events';
  const lifeButton=type=>type==='pension'?'add-pension':'add-event';
  const lifeLimit=type=>type==='pension'?20:500;
  function lifeSnapshot(type){
    return [...$(lifeContainer(type)).querySelectorAll('.life-row')].map(row=>({id:row.dataset.itemId,...Object.fromEntries(lifeFields[type].map(([k])=>[k,row.querySelector('[data-key="'+k+'"]').value]))}));
  }
  function renderLife(type,items){
    const container=$(lifeContainer(type));container.replaceChildren();
    if(!items.length)container.appendChild(node('p','hint','登録なし'));
    items.forEach((item,i)=>{
      const row=node('fieldset','asset-row life-row');row.dataset.itemId=item.id;
      row.appendChild(node('legend',null,(type==='pension'?'定期受取 ':'臨時収支 ')+(i+1)));
      for(let j=0;j<lifeFields[type].length;j+=2){
        const pair=node('div','field two');
        for(const [key,label,kind] of lifeFields[type].slice(j,j+2)){
          const wrap=node('div'),el=node(kind==='select'?'select':'input');
          el.id=type+'_'+i+'_'+key;el.dataset.key=key;el.dataset.label=label;el.required=true;
          if(kind==='select'){for(const [val,txt] of [['EXPENSE','支出'],['INCOME','収入']]){const option=node('option',null,txt);option.value=val;el.appendChild(option);}}
          else if(kind==='text'){el.type='text';el.maxLength=40;}
          else {el.type='number';el.step=1;el.min=kind==='money'?0:1;el.max=kind==='money'?100000000000:360;el.inputMode='numeric';}
          el.value=item[key]??'';
          const l=node('label',null,label);l.htmlFor=el.id;wrap.append(l,el);pair.appendChild(wrap);
        }row.appendChild(pair);
      }
      const remove=node('button','remove-asset remove-life','削除');remove.type='button';remove.setAttribute('aria-label',(type==='pension'?'定期受取 ':'臨時収支 ')+(i+1)+' を削除');
      remove.addEventListener('click',()=>{const rows=lifeSnapshot(type);rows.splice(i,1);renderLife(type,rows);markDirty();$(lifeButton(type)).focus();});
      row.appendChild(remove);container.appendChild(row);
    });
    $(lifeButton(type)).disabled=items.length>=lifeLimit(type);
  }
  function addLife(type){
    const items=lifeSnapshot(type);if(items.length>=lifeLimit(type))return;
    const n=++lifeSerial,years=Number($('horizon_years').value),end=Number.isInteger(years)&&years>=1&&years<=30?years*12:12;
    items.push(type==='pension'?{id:'P'+n,label:'年金 '+n,start:Math.min(121,end),end,monthly_yen:150000}:{id:'E'+n,label:'臨時収支 '+n,offset:1,kind:'EXPENSE',amount_yen:0});
    renderLife(type,items);markDirty();$(type+'_'+(items.length-1)+'_label').focus();
  }
  function lifeConfig(){
    const pensions=lifeSnapshot('pension').map((p,i)=>({id:p.id,label:p.label,start_offset_months:value('pension_'+i+'_start')-1,end_offset_exclusive:value('pension_'+i+'_end'),monthly_yen:value('pension_'+i+'_monthly_yen')}));
    const one_time_events=lifeSnapshot('event').map((e,i)=>({id:e.id,label:e.label,offset_months:value('event_'+i+'_offset')-1,kind:e.kind,amount_yen:value('event_'+i+'_amount_yen')}));
    return {pensions,one_time_events};
  }
  function config(){
    const assets=snapshotAssets().map((a,i)=>({id:a.id,label:a.label,initial_yen:value('asset_'+i+'_initial_yen'),target_weight:value('asset_'+i+'_target_weight')/100,annual_return_pct:value('asset_'+i+'_annual_return_pct'),shock_annual_return_pct:value('asset_'+i+'_shock_annual_return_pct')}));
    const mode=$('rebalance_mode').value,rebalance={mode};
    if(mode==='PERIODIC')rebalance.interval_months=value('rebalance_interval_months');
    if(mode==='THRESHOLD')rebalance.threshold=value('rebalance_threshold')/100;
    return {portfolio:{assets,rebalance},cashflow_plan:{monthly_contribution_yen:value('monthly_contribution_yen'),monthly_living_yen:value('monthly_living_yen'),...lifeConfig()},
      horizon_years:value('horizon_years'),annual_cpi_pct:value('annual_cpi_pct'),cashflow_timing:$('cashflow_timing').value,stress_profile:$('stress_profile').value};
  }
  const NS='http://www.w3.org/2000/svg';
  function svg(type,attrs,content){const e=document.createElementNS(NS,type);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(content!==undefined)e.textContent=content;return e;}
  function wipe(){
    const d=$('details');while(d.firstChild)d.removeChild(d.firstChild);
    const chart=$('balance-chart');while(chart.firstChild)chart.removeChild(chart.firstChild);
    chart.setAttribute('aria-label','条件が変更されたため、グラフは未計算です');
    $('fixed-final').textContent='—';
    $('cpi-final').textContent='—';
    $('holdings').textContent='未計算';
    $('life-summary').textContent='未計算';
    $('annual-table').replaceChildren();$('annual-details').hidden=true;
    lastTimeline=null;
  }
  function graph(points){
    const root=$('balance-chart');while(root.firstChild)root.removeChild(root.firstChild);
    const mobile=typeof window.innerWidth==='number'&&window.innerWidth<=500;
    const left=mobile?72:68,right=mobile?14:16,top=18,bottom=mobile?38:33,width=mobile?340:800,height=mobile?252:280;
    const font=mobile?14:12;
    root.setAttribute('viewBox','0 0 '+width+' '+height);
    const vals=points.flatMap(p=>[p.fixed_yen,p.cpi_yen]);
    const max=Math.max(1,...vals)*1.05;
    const x=i=>left+i/(points.length-1)*(width-left-right),y=v=>height-bottom-v/max*(height-top-bottom);
    for(let q=0;q<=4;q++){
      const v=max*q/4,yy=y(v);
      root.appendChild(svg('line',{x1:left,y1:yy,x2:width-right,y2:yy,stroke:'#e5edf5','stroke-width':1}));
      const caption=v>=100000000?(v/100000000).toFixed(1)+'億':Math.round(v/10000)+'万';
      root.appendChild(svg('text',{x:mobile?1:2,y:yy+4,fill:'#52657a','font-size':font},caption));
    }
    for(const [field,color] of [['fixed_yen','#345b91'],['cpi_yen','#0f8b8d']]){
      const values=points.map((p,i)=>x(i).toFixed(1)+','+y(p[field]).toFixed(1)).join(' ');
      root.appendChild(svg('polyline',{points:values,stroke:color,'stroke-width':mobile?2.5:3,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'}));
    }
    const positions=[...new Set([0,Math.floor((points.length-1)/2),points.length-1])];
    for(let j=0;j<positions.length;j++){
      const i=positions[j],anchor=mobile&&j===positions.length-1?'end':'middle';
      root.appendChild(svg('text',{x:x(i),y:height-10,fill:'#52657a','font-size':font,'text-anchor':anchor},String(points[i].offset_year)+'年'));
    }
    root.setAttribute('aria-label','合成データの年次資産残高。固定生活費の最終残高 '+money(points.at(-1).fixed_yen)+'、CPI連動生活費の最終残高 '+money(points.at(-1).cpi_yen));
  }
  function detail(label,value){const outer=document.createElement('div');outer.className='detail';
    outer.appendChild(document.createTextNode(label));const strong=document.createElement('strong');strong.textContent=value;outer.appendChild(strong);return outer;}
  function render(result){
    $('fixed-final').textContent=yen(result.fixed.ending_assets_yen);
    $('cpi-final').textContent=yen(result.cpi_linked.ending_assets_yen);
    $('result-state').textContent='合成データ専用｜'+result.config.horizon_years+'年・'+(result.phase==='MONTH_START'?'月初':'月末')+'決済｜実市場データは不使用';
    const d=$('details');while(d.firstChild)d.removeChild(d.firstChild);
    d.appendChild(detail('固定生活費・資金不足月数',result.fixed.shortfall_months+'か月'));
    d.appendChild(detail('CPI連動・資金不足月数',result.cpi_linked.shortfall_months+'か月'));
    d.appendChild(detail('CPI連動・初月の生活費',money(result.cpi_linked.first_living_yen)));
    d.appendChild(detail('CPI連動・最終月の生活費',money(result.cpi_linked.final_living_yen)));
    d.appendChild(detail('固定生活費・未払総額',money(result.fixed.total_unfunded_yen)));
    d.appendChild(detail('CPI連動・未払総額',money(result.cpi_linked.total_unfunded_yen)));
    $('audit-state').textContent='Core間一致：'+result.cpi_cross_engine_concordance+'｜入力・台帳監査 '+result.independent_input_audits+'/2 PASS｜実測データ認証：未実施';
    d.appendChild(detail('固定・リバランス実施回数',result.fixed.rebalance_count+'回'));
    d.appendChild(detail('CPI連動・リバランス実施回数',result.cpi_linked.rebalance_count+'回'));
    d.appendChild(detail('固定・累積買付側リバランス額',money(result.fixed.total_turnover_yen)));
    d.appendChild(detail('CPI連動・累積買付側リバランス額',money(result.cpi_linked.total_turnover_yen)));
    d.appendChild(detail('固定・最初の資金不足月',result.fixed.first_shortfall_month||'なし'));
    d.appendChild(detail('CPI連動・最初の資金不足月',result.cpi_linked.first_shortfall_month||'なし'));
    d.appendChild(detail('固定・最初の残高ゼロ月',result.fixed.first_zero_balance_month||'なし'));
    d.appendChild(detail('CPI連動・最初の残高ゼロ月',result.cpi_linked.first_zero_balance_month||'なし'));
    const life=$('life-summary');life.replaceChildren();
    const plan=result.config.cashflow_plan;
    if(!plan.pensions.length&&!plan.one_time_events.length)life.appendChild(node('p','hint','年金・臨時収支の登録なし'));
    for(const p of plan.pensions){
      const row=node('article','holding-row');row.appendChild(node('h4',null,p.label));
      row.append(detail('受給期間',(p.start_offset_months+1)+'〜'+p.end_offset_exclusive+'か月目'),detail('毎月の受取（名目）',money(p.monthly_yen)));life.appendChild(row);
    }
    for(const e of plan.one_time_events){
      const row=node('article','holding-row');row.appendChild(node('h4',null,e.label));
      row.append(detail('発生月',(e.offset_months+1)+'か月目'),detail(e.kind==='INCOME'?'臨時収入（名目）':'臨時支出（名目）',money(e.amount_yen)));life.appendChild(row);
    }
    const holdings=$('holdings');holdings.replaceChildren();
    for(const a of result.config.portfolio.assets){
      const row=node('article','holding-row');row.appendChild(node('h4',null,a.label+' / '+a.id));
      row.append(detail('固定生活費',money(result.fixed.ending_holdings_yen[a.id])),detail('CPI連動',money(result.cpi_linked.ending_holdings_yen[a.id])));
      holdings.appendChild(row);
    }
    lastTimeline=result.timeline;
    annualTable(result.timeline);
    graph(result.timeline);
    appStatus('計算済み・結果を確認できます');
    document.body.setAttribute('data-preview-status','READY');
  }
  let rollingResult=null,compareResult=null,saved=[],scenarioSerial=0;
  const colors=['#345b91','#0f8b8d','#a65828','#7854a6','#ba476d','#586f27','#6d6456','#187dba'];
  function clearRolling(message='未計算'){
    rollingResult=null;$('rolling-state').textContent=message;$('rolling-summary').replaceChildren();$('rolling-chart').replaceChildren();
    $('rolling-chart').setAttribute('aria-label','開始月別最終残高（未計算）');$('rolling-window-details').hidden=true;$('rolling-windows').replaceChildren();$('rolling-error').textContent='';
    $('rolling_window_count').setAttribute('aria-invalid','false');
  }
  function clearCompare(message='保存条件を比較してください'){
    compareResult=null;$('compare-state').textContent=message;$('compare-summary').replaceChildren();$('compare-chart').replaceChildren();$('compare-legend').replaceChildren();$('compare-error').textContent='';
    $('compare-chart').setAttribute('aria-label','シナリオ別資産推移（未計算）');
  }
  function chartLines(root,series,xlabels,description){
    root.replaceChildren();const mobile=window.innerWidth<=500,w=mobile?340:800,h=mobile?230:290,l=mobile?72:85,r=16,t=18,b=35;
    root.setAttribute('viewBox','0 0 '+w+' '+h);
    const max=Math.max(1,...series.flatMap(s=>s.values))*1.05,n=xlabels.length;
    const x=i=>l+i/Math.max(1,n-1)*(w-l-r),y=v=>h-b-v/max*(h-t-b);
    for(let i=0;i<=4;i++){
      const val=max*i/4,yy=y(val);
      root.append(svg('line',{x1:l,y1:yy,x2:w-r,y2:yy,stroke:'#e5edf5'}),svg('text',{x:2,y:yy+4,fill:'#52657a','font-size':mobile?12:13},val>=1e8?(val/1e8).toFixed(1)+'億':Math.round(val/1e4)+'万'));
    }
    for(const s of series)root.appendChild(svg('polyline',{points:s.values.map((v,i)=>x(i).toFixed(2)+','+y(v).toFixed(2)).join(' '),stroke:s.color,'stroke-width':mobile?2.3:2.8,fill:'none','stroke-linejoin':'round'}));
    for(const i of new Set([0,Math.floor((n-1)/2),n-1]))root.appendChild(svg('text',{x:x(i),y:h-10,'text-anchor':i===n-1?'end':i===0?'start':'middle',fill:'#52657a','font-size':mobile?12:13},xlabels[i]));
    root.setAttribute('aria-label',description);
  }
  function drawRolling(){
    if(!rollingResult)return;const q=rollingResult;
    chartLines($('rolling-chart'),[{values:q.windows.map(w=>w.ending_assets_yen),color:colors[0]}],q.windows.map((_,i)=>String(i+1)+'件目'),'合成ローリングの開始月別最終残高。最悪 '+money(q.ending_assets_stats_yen.worst)+'、最良 '+money(q.ending_assets_stats_yen.best));
  }
  function runRolling(){
    clearRolling();
    try{
      const c=config(),n=value('rolling_window_count');
      const q=core.runMvpSyntheticRolling(c,{window_count:n,use_cpi:$('rolling_expense_mode').value==='CPI'});
      rollingResult=q;
      $('rolling-state').textContent='合成 '+q.complete_windows+'件｜'+(q.expense_mode==='FIXED_NOMINAL'?'固定名目生活費':'合成CPI連動')+'｜将来確率ではありません';
      const s=q.ending_assets_stats_yen,box=$('rolling-summary');
      box.append(detail('資金不足なしの件数',q.funded_windows+' / '+q.complete_windows),detail('資金不足なしの割合',(q.demo_funded_fraction*100).toFixed(1)+'%'),detail('最終残高・中央値',money(s.median)),detail('最終残高・下位10%点',money(s.p10)),detail('最悪ケース',money(s.worst)),detail('最良ケース',money(s.best)));
      const table=node('table','data-table'),thead=node('thead'),hr=node('tr');
      for(const x of ['開始順','最終残高','不足月数','未払総額'])hr.appendChild(node('th',null,x));thead.appendChild(hr);table.appendChild(thead);
      const body=node('tbody');q.windows.forEach((w,i)=>{const tr=node('tr');for(const x of [String(i+1),money(w.ending_assets_yen),String(w.shortfall_months),money(w.total_unfunded_yen)])tr.appendChild(node('td',null,x));body.appendChild(tr);});table.appendChild(body);$('rolling-windows').appendChild(table);$('rolling-window-details').hidden=false;
      drawRolling();
    }catch(e){clearRolling('入力または計算エラー');$('rolling-error').textContent=String(e.message||e);const el=$(e.fieldId);if(el){if($('panel-settings').contains(el))$('error-msg').textContent=String(e.message||e);focusError(e);}}
  }
  function renderSaved(){
    const prev=$('baseline-id').value,box=$('saved-scenarios');box.replaceChildren();$('baseline-id').replaceChildren();
    if(!saved.length)box.appendChild(node('p','hint','保存条件なし'));
    saved.forEach(s=>{
      const row=node('article','saved-row');const text=node('div');text.append(node('strong',null,s.label),node('p','hint',s.config.horizon_years+'年・'+s.config.portfolio.assets.length+'資産・生活費 '+money(s.config.cashflow_plan.monthly_living_yen)));
      const remove=node('button','remove-asset','削除');remove.type='button';remove.setAttribute('aria-label',s.label+' を削除');remove.addEventListener('click',()=>{saved=saved.filter(x=>x.id!==s.id);renderSaved();clearCompare();$('save-scenario').focus();});
      row.append(text,remove);box.appendChild(row);const opt=node('option',null,s.label);opt.value=s.id;$('baseline-id').appendChild(opt);
    });
    if(saved.some(s=>s.id===prev))$('baseline-id').value=prev;
    $('run-compare').disabled=saved.length<2;$('save-scenario').disabled=saved.length>=8;
  }
  function saveScenario(){
    $('compare-error').textContent='';
    try{
      if(saved.length>=8)throw Error('比較条件は最大8件です');
      const raw=config();core.validateMvpConfig(raw);
      const label=$('scenario-label').value.trim();if(!label||label.length>80)throw Object.assign(Error('条件名を1〜80文字で入力してください'),{fieldId:'scenario-label'});
      saved.push({id:'S'+(++scenarioSerial),label,config:JSON.parse(JSON.stringify(raw))});
      renderSaved();clearCompare(saved.length<2?'さらに条件を保存してください':'保存条件を比較してください');$('scenario-label').value='条件'+(scenarioSerial+1);
    }catch(e){$('compare-error').textContent=String(e.message||e);const el=$(e.fieldId);if(el){el.setAttribute('aria-invalid','true');el.focus();}}
  }
  function drawCompare(){
    if(!compareResult)return;const q=compareResult,k=$('compare-expense-mode').value==='CPI'?'cpi_yen':'fixed_yen';
    chartLines($('compare-chart'),q.summaries.map((s,i)=>({values:q.timeline.map(p=>p.scenarios[s.id][k]),color:colors[i]})),q.timeline.map(p=>p.offset_year+'年'),'保存した'+q.scenario_count+'条件の年次資産残高比較');
    const legend=$('compare-legend');legend.replaceChildren();q.summaries.forEach((s,i)=>{const span=node('span',null,(i+1)+'. '+s.label);span.className='legend-'+i;legend.appendChild(span);});
  }
  function runCompare(){
    clearCompare();
    try{
      const q=core.compareMvpScenarios({scenarios:saved,baseline_id:$('baseline-id').value});compareResult=q;
      $('compare-state').textContent=q.scenario_count+'条件｜同一合成市場・期間｜基準：'+q.summaries.find(s=>s.id===q.baseline_id).label;
      for(const s of q.summaries){
        const row=node('article','holding-row');row.appendChild(node('h4',null,s.label+(s.id===q.baseline_id?'（基準）':'')));
        for(const [k,txt] of [['fixed','固定'],['cpi_linked','CPI連動']]){
          const v=s[k];row.append(detail(txt+'・最終残高',money(v.ending_assets_yen)),detail(txt+'・基準との差',money(v.delta_ending_assets_yen)),detail(txt+'・不足月数',v.shortfall_months+'か月'),detail(txt+'・未払総額',money(v.total_unfunded_yen)));
        }$('compare-summary').appendChild(row);
      }drawCompare();
    }catch(e){clearCompare('比較条件エラー');$('compare-error').textContent=String(e.message||e);}
  }
  const tabs=['settings','results','compare'];
  function openTab(name,focus=false){
    if(!tabs.includes(name))return;
    for(const t of tabs){const active=t===name,button=$('tab-'+t);button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;$('panel-'+t).hidden=!active;}
    if(focus)$('tab-'+name).focus();
    if(name==='results'&&lastTimeline){graph(lastTimeline);drawRolling();}
    if(name==='compare')drawCompare();
  }
  function focusError(e,fallback){
    const target=$(e.fieldId)||$(fallback);
    if(!target)return;
    const settings=$('panel-settings');
    if(settings.contains(target))openTab('settings');
    else if($('panel-results').contains(target))openTab('results');
    else if($('panel-compare').contains(target))openTab('compare');
    target.setAttribute('aria-invalid','true');target.focus();
  }
  function appStatus(message){$('app-status').textContent='合成データ専用｜'+message;}
  function annualTable(points){
    const table=node('table','data-table'),head=node('thead'),row=node('tr');
    for(const name of ['経過年','固定生活費','CPI連動生活費']){const th=node('th',null,name);th.scope='col';row.appendChild(th);}
    head.appendChild(row);table.appendChild(head);
    const body=node('tbody');for(const p of points){const tr=node('tr');for(const value of [p.offset_year+'年',money(p.fixed_yen),money(p.cpi_yen)])tr.appendChild(node('td',null,value));body.appendChild(tr);}table.appendChild(body);
    $('annual-table').replaceChildren(table);$('annual-details').hidden=false;
  }
  function markDirty(){
    clearRolling('条件変更後の再計算待ち');
    appStatus('条件変更済み・再計算が必要です');
    updateTotals();updateRebalance();
    for(const el of document.querySelectorAll('[aria-invalid="true"]'))el.setAttribute('aria-invalid','false');
    if(document.body.getAttribute('data-preview-status')==='STALE')return;
    wipe();
    document.body.setAttribute('data-preview-status','STALE');
    $('result-state').textContent='条件が変更されました。「計算実行」を押してください';
    $('audit-state').textContent='監査：未実施（条件変更後の再計算待ち）';
    $('error-msg').textContent='';
  }
  function execute(){
    clearRolling();
    $('error-msg').textContent='';
    for(const el of document.querySelectorAll('[aria-invalid="true"]'))el.setAttribute('aria-invalid','false');
    try{const result=core.calculateMvpScenario(config());render(result);return true;}
    catch(e){
      document.body.setAttribute('data-preview-status','ERROR');
      appStatus('入力または計算エラー');
      wipe();
      $('result-state').textContent='入力エラー：前回の計算結果は表示していません';
      $('balance-chart').setAttribute('aria-label','入力エラーのためグラフは非表示');
      $('audit-state').textContent='監査：未実施（入力エラー）';
      const message=String(e.message||e);
      const invalid=e.fieldId||fieldIds.find(id=>message.includes(id));
      if(invalid&&$(invalid)){
        $(invalid).setAttribute('aria-invalid','true');
        if(typeof $(invalid).focus==='function')$(invalid).focus();
      }
      $('error-msg').textContent=message.replace(/^([a-z_]+)(?= は)/,id=>labels[id]||id);return false;
    }
  }
  $('scenario-form').addEventListener('submit',e=>{e.preventDefault();if(execute())openTab('results',true);});
  $('scenario-form').addEventListener('input',markDirty);
  $('scenario-form').addEventListener('change',markDirty);
  $('add-asset').addEventListener('click',()=>{const rows=snapshotAssets();if(rows.length>=12)return;rows.push(newAsset());renderAssets(rows);markDirty();$('asset_'+(rows.length-1)+'_label').focus();});
  $('add-pension').addEventListener('click',()=>addLife('pension'));
  $('add-event').addEventListener('click',()=>addLife('event'));
  renderLife('pension',[]);renderLife('event',[]);
  renderAssets(core.DEFAULT_CONFIG.portfolio.assets.map(a=>({...a,target_weight:a.target_weight*100})));
  updateRebalance();
  $('run-rolling').addEventListener('click',runRolling);
  for(const id of ['rolling_window_count','rolling_expense_mode'])$(id).addEventListener('input',()=>clearRolling('ローリング条件変更後の再計算待ち'));
  $('save-scenario').addEventListener('click',saveScenario);
  $('run-compare').addEventListener('click',runCompare);
  $('baseline-id').addEventListener('change',()=>clearCompare('基準変更後の再計算待ち'));
  $('compare-expense-mode').addEventListener('change',drawCompare);
  renderSaved();
  for(const name of tabs){
    const tab=$('tab-'+name);tab.addEventListener('click',()=>openTab(name));
    tab.addEventListener('keydown',e=>{
      const i=tabs.indexOf(name),n=e.key==='ArrowRight'?(i+1)%tabs.length:e.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:e.key==='Home'?0:e.key==='End'?tabs.length-1:null;
      if(n!==null){e.preventDefault();openTab(tabs[n],true);}
    });
  }
  $('edit-settings').addEventListener('click',()=>openTab('settings',true));
  $('compare-edit').addEventListener('click',()=>openTab('settings',true));
  $('go-compare').addEventListener('click',()=>openTab('compare',true));
  if(typeof window.addEventListener==='function'){
    window.addEventListener('resize',()=>{if(lastTimeline)graph(lastTimeline);drawRolling();drawCompare();});
  }
  execute();
})();
