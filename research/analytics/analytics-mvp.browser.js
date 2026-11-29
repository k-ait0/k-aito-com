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
  let lastTimeline=null,serial=0;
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
  function config(){
    const assets=snapshotAssets().map((a,i)=>({id:a.id,label:a.label,initial_yen:value('asset_'+i+'_initial_yen'),target_weight:value('asset_'+i+'_target_weight')/100,annual_return_pct:value('asset_'+i+'_annual_return_pct'),shock_annual_return_pct:value('asset_'+i+'_shock_annual_return_pct')}));
    const mode=$('rebalance_mode').value,rebalance={mode};
    if(mode==='PERIODIC')rebalance.interval_months=value('rebalance_interval_months');
    if(mode==='THRESHOLD')rebalance.threshold=value('rebalance_threshold')/100;
    return {portfolio:{assets,rebalance},cashflow_plan:{monthly_contribution_yen:value('monthly_contribution_yen'),monthly_living_yen:value('monthly_living_yen'),pensions:[],one_time_events:[]},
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
    d.appendChild(detail('固定・最初の残高ゼロ月',result.fixed.first_zero_balance_month||'なし'));
    d.appendChild(detail('CPI連動・最初の残高ゼロ月',result.cpi_linked.first_zero_balance_month||'なし'));
    const holdings=$('holdings');holdings.replaceChildren();
    for(const a of result.config.portfolio.assets){
      const row=node('article','holding-row');row.appendChild(node('h4',null,a.label+' / '+a.id));
      row.append(detail('固定生活費',money(result.fixed.ending_holdings_yen[a.id])),detail('CPI連動',money(result.cpi_linked.ending_holdings_yen[a.id])));
      holdings.appendChild(row);
    }
    lastTimeline=result.timeline;
    graph(result.timeline);
    document.body.setAttribute('data-preview-status','READY');
  }
  function markDirty(){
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
    $('error-msg').textContent='';
    for(const el of document.querySelectorAll('[aria-invalid="true"]'))el.setAttribute('aria-invalid','false');
    try{const result=core.calculateMvpScenario(config());render(result);}
    catch(e){
      document.body.setAttribute('data-preview-status','ERROR');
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
      $('error-msg').textContent=message.replace(/^([a-z_]+)(?= は)/,id=>labels[id]||id);
    }
  }
  $('scenario-form').addEventListener('submit',e=>{e.preventDefault();execute();});
  $('scenario-form').addEventListener('input',markDirty);
  $('scenario-form').addEventListener('change',markDirty);
  $('add-asset').addEventListener('click',()=>{const rows=snapshotAssets();if(rows.length>=12)return;rows.push(newAsset());renderAssets(rows);markDirty();$('asset_'+(rows.length-1)+'_label').focus();});
  renderAssets(core.DEFAULT_CONFIG.portfolio.assets.map(a=>({...a,target_weight:a.target_weight*100})));
  updateRebalance();
  if(typeof window.addEventListener==='function'){
    window.addEventListener('resize',()=>{if(lastTimeline)graph(lastTimeline);});
  }
  execute();
})();
