import {eraOf,eras,paintSystem,stage,dockState,chartPoint} from './solar.js';
import * as E from './idle-engine.js';
import {BULLETINS,receipt} from './flavor.js';
import {HUBS,traffic,marginalRate,settlementEta} from './traffic.js';

const $=q=>document.querySelector(q);
const $$=q=>[...document.querySelectorAll(q)];
const SHORT=['LUN','MAR','CER','PSY','TIT'];
// Wait for ownership before reading either slot. The outgoing tab can still
// save on pagehide while the lock request is in flight.
let readOnly=false;
if('locks' in navigator){
 await new Promise(proceed=>{
  navigator.locks.request(E.SAVE_KEY,{ifAvailable:true},async lock=>{
   readOnly=!lock;
   proceed();
   if(lock)await new Promise(()=>{}); // Hold until the tab closes.
  }).catch(()=>proceed());
 });
}
let s,notice='';
// Check both slots before the initial save can overwrite a recoverable backup.
for(const key of [E.SAVE_KEY,E.SAVE_KEY+'.backup']){
 try{
  const raw=localStorage.getItem(key);
  if(raw===null)continue;
  const candidate=JSON.parse(raw);
  if(E.validateSave(candidate)){
   s=candidate;
   notice=key===E.SAVE_KEY?'':'Backup recovered.';
   break;
  }
 }catch{/* Storage may be unavailable or the saved JSON may be incomplete. */}
 notice='Save unavailable. Import a backup from SETUP.';
}
s??=E.fresh();
let selected=0,view='ops',batch='1',mapVisible=true,bulletin=0,ready=false,modal=null,pendingImport=null,dirty=false,saveOK=true,installPrompt=null;
bulletin=Math.floor(Math.max(0,s.lastSeen-s.started)/300000)%BULLETINS.length;
let lastTap=0,lastSave=0,lastFlash=0,lastFrame=0,ledgerDirty=true,rendering=false;
let ledger=[],settled=0,delivered=0,sessionRevenue=0;
const routePulse=Array(5).fill(0),flashTimes=new Map();
try{const p=JSON.parse(localStorage.getItem('pazillionaire.console')||'{}');selected=Number.isInteger(p.selected)&&p.selected>=0&&p.selected<5?p.selected:0;batch=['1','10','100','next','max'].includes(p.batch)?p.batch:'1';mapVisible=p.map!==false}catch{}

function num(n){if(!Number.isFinite(n))return '∞';const a=Math.abs(n);if(a<1000)return n.toLocaleString('en-US',{maximumFractionDigits:a<10?2:0});const units=['K','M','B','T','Qa','Qi','Sx','Sp','Oc','No'];const i=Math.floor(Math.log10(a)/3);return i>units.length?n.toExponential(2):(n/1000**i).toFixed(2).replace(/\.00$/,'')+units[i-1]}
const money=n=>'₡'+num(n);
function clock(seconds){if(!Number.isFinite(seconds))return '—';seconds=Math.max(0,seconds);if(seconds>0&&seconds<.05)return '<0.1s';if(seconds<60)return seconds.toFixed(seconds<10?1:0)+'s';if(seconds<3600)return Math.floor(seconds/60)+'m '+Math.floor(seconds%60)+'s';return (seconds/3600).toFixed(1)+'h'}
const boostOn=()=>Date.now()<s.boostUntil;
const boostFactor=()=>boostOn()?3:1;
const reduce=()=>s.settings.reducedMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
function quantity(i=selected){if(batch==='max')return Math.max(1,E.affordable(s,i));if(batch==='next')return Math.max(1,(E.MILESTONES.find(n=>n>s.routes[i].count)??(s.routes[i].count+1))-s.routes[i].count);return Number(batch)}
const potential=i=>E.payout(s,i)/E.duration(s,i);
const nextMilestone=i=>E.MILESTONES.find(n=>n>s.routes[i].count);
function preferences(){try{localStorage.setItem('pazillionaire.console',JSON.stringify({selected,batch,map:mapVisible}))}catch{}}
function save(force=false){
 // After a failed write, retry both slots even if nothing else changed.
 const fullSave=force||!saveOK;
 if(!ready||readOnly||(!dirty&&!fullSave))return;
 try{
  const raw=JSON.stringify(s);
  localStorage.setItem(E.SAVE_KEY,raw);
  if(fullSave||Date.now()-lastSave>60000){
   localStorage.setItem(E.SAVE_KEY+'.backup',raw);
   lastSave=Date.now();
  }
  dirty=false;
  saveOK=true;
 }catch{saveOK=false}
 setText('save-state',saveOK?'SAVE OK':'SAVE FAILED · EXPORT BACKUP');
}
function setText(id,text){const el=document.getElementById(id);if(el&&el.textContent!==String(text))el.textContent=text}
function addLog(kind,text,value=0,route=-1){ledger.unshift({kind,text,value,route,time:Date.now()});ledger.length=Math.min(80,ledger.length);ledgerDirty=true}
function flash(key,el,kind='credit'){const now=performance.now();if(!el||reduce()||s.settings.flashes===false||now-(flashTimes.get(key)??-1000)<500)return;flashTimes.set(key,now);el.classList.remove('flash-credit','flash-buy');void el.offsetWidth;el.classList.add('flash-'+kind);setTimeout(()=>el.classList.remove('flash-'+kind),480)}
function feedback(text){setText('feedback',text);$('#feedback')?.classList.add('visible');setTimeout(()=>$('#feedback')?.classList.remove('visible'),3500)}
function tick(now=Date.now()){if(readOnly||!ready)return {seconds:0,earned:0,deliveries:[]};const result=E.advance(s,now);
if(result.freight){
 const {route,credits,goal}=result.freight;
 addLog('FREIGHT',SHORT[route]+' / '+goal+' trips',credits,route);
 feedback('Freight paid +'+money(credits));
 flash('job',$('#freight'));
}
for(const d of result.deliveries){settled+=d.arrivals;delivered+=d.ships;sessionRevenue+=d.credits;routePulse[d.route]=performance.now();addLog(result.seconds>60?'OFFLINE':'SETTLE',`${SHORT[d.route]} · ${num(d.arrivals)} wave${d.arrivals===1?'':'s'} / ${num(d.ships)} loads`,d.credits,d.route);flash('route-'+d.route,$(`[data-row="${d.route}"]`));flash('cash',$('#cash'))}if(result.seconds)dirty=true;return result}

function stat(label,id,value){return `<div class="stat"><span>${label}</span><strong id="${id}">${value}</strong></div>`}
function tabs(){return `<nav class="tabs" aria-label="Console views">${[['ops','OPERATIONS'],['research','RESEARCH'],['contracts','CONTRACTS'],['empire','EMPIRE'],['ledger','LEDGER']].map(([id,name])=>`<button data-view="${id}" ${view===id?'aria-current="page"':''}>${name}${id==='contracts'?'<b id="contract-count">0</b>':''}</button>`).join('')}</nav>`}
let closeUp=false,wideTable=false;
const ships=n=>n.toLocaleString('en-US');
const fleetTotal=()=>s.routes.reduce((sum,r)=>sum+r.count,0);
function mapPanel(){
 const total=fleetTotal(),era=eraOf(total),next=eras[era+1];
 return `<section class="panel chart-panel" data-era="${era}"><div class="panel-head"><button class="era-button" data-action="eras" aria-label="Fleet milestones · ${eras[era][1]}">${closeUp?HUBS[selected].name:eras[era][1]} ›</button><span id="map-activity"></span><button data-action="zoom">${closeUp?'All routes':'Zoom +'}</button></div>
 <div class="era-line" style="--built:${next?100*(total-eras[era][0])/(next[0]-eras[era][0]):100}%"></div>
 <div class="chart-body ${closeUp?'zoomed':''}">
 <canvas id="system-map" aria-label="Fleet movements. Select a destination to inspect its fleet."></canvas>
 <div class="route-strip">${HUBS.map((h,i)=>`<button data-select="${i}" aria-pressed="${selected===i}" aria-label="Select ${h.name} route, ${ships(s.routes[i].count)} ships" class="${selected===i?'selected':''}" style="--route:${E.ROUTES[i].color}">${h.name} <b>${ships(s.routes[i].count)}</b></button>`).join('')}</div>
 </div><div class="map-foot" style="--route:${E.ROUTES[selected].color}"><strong id="yard"></strong><span id="dock"></span></div></section>`
}
function fleetTable(){return `<section class="panel accounts ${wideTable?'expanded':''}"><div class="panel-head"><h2>Fleet accounts</h2><button class="columns" data-action="columns" aria-pressed="${wideTable}">${wideTable?'Compact':'All columns'}</button><div class="buy-mode" role="group" aria-label="Purchase quantity">${['1','10','100','next','max'].map(q=>`<button data-batch="${q}" class="${batch===q?'selected':''}" aria-pressed="${batch===q}">${q==='next'?'NEXT ×2':q==='max'?'MAX':'×'+q}</button>`).join('')}</div></div><div class="table-scroll"><table class="fleet-table"><thead><tr><th><span class="business">Business / </span>Hub</th><th>SHIPS</th><th>NET / SEC</th><th>CYCLE PAY</th><th>TRANSIT</th><th>NEXT ×2</th><th title="Purchase price divided by incremental production per second, assuming continuous operation. Excludes temporary boosts.">PAYBACK*</th><th>EXPAND</th><th>Auto<span class="business">pilot</span></th></tr></thead><tbody>${E.ROUTES.map((r,i)=>{const owned=s.routes[i],q=quantity(i),cost=E.buyCost(s,i,q),open=E.unlocked(s,i);return `<tr data-row="${i}" class="${selected===i?'selected ':''}${open?'':'locked'}" style="--route:${r.color}"><th><button data-select="${i}" class="row-name"><b>${HUBS[i].name}</b><span>${r.name}<small>${r.cargo}</small></span></button></th><td class="numeric">${ships(owned.count)}<small>×${E.milestone(owned.count)}</small></td><td class="numeric" data-rate="${i}">${owned.auto?money(potential(i)):'—'}</td><td class="numeric">${money(E.payout(s,i))}<small>${clock(E.duration(s,i))} base</small></td><td><button class="cycle-button" data-action="launch" data-i="${i}" ${!owned.count||owned.running||readOnly?'disabled':''}><i data-progress="${i}"></i><span data-cycle="${i}">${owned.running?'TRANSIT':'LAUNCH'}</span></button></td><td class="numeric">${nextMilestone(i)??'MAX'}<small>${nextMilestone(i)?nextMilestone(i)-owned.count+' to go':'×64'}</small></td><td class="numeric" data-roi="${i}">${clock(cost/marginalRate(s,i,q))}</td><td><button class="buy-cell" data-action="buy" data-i="${i}" ${!open||s.cash<cost||readOnly?'disabled':''}><b data-buy-qty="${i}">+${q}</b><span data-buy-cost="${i}">${money(cost)}</span></button></td><td>${owned.auto?`<span class="auto-tag" data-auto="${i}">AUTO<small>${r.managerName}</small></span>`:`<button class="hire-cell" data-action="automate" data-i="${i}" ${!owned.count||s.cash<r.manager||readOnly?'disabled':''}>HIRE<small>${money(r.manager)}</small></button>`}</td></tr>`}).join('')}</tbody></table></div><div class="table-note">*Payback assumes continuous deliveries. Manual routes earn only when launched. Locked hubs unlock from total empire earnings. <span class="mobile-hint">Swipe table for all columns.</span></div></section>`}
function inspector(){const r=E.ROUTES[selected],owned=s.routes[selected],open=E.unlocked(s,selected),q=quantity(),cost=E.buyCost(s,selected,q);return `<section class="panel inspector" style="--route:${r.color}"><div class="panel-head"><h2>${r.place}</h2><span>${open?'ROUTE '+SHORT[selected]:'LOCKED'}</span></div><div class="inspector-name"><b>${r.name}</b><small>${r.quip}</small></div><dl class="route-facts"><div><dt>Cargo</dt><dd>${r.cargo}</dd></div><div><dt>Flight state</dt><dd id="selected-state">DOCKED</dd></div><div><dt>Next settlement</dt><dd id="selected-eta">—</dd></div><div><dt>Fleet / multiplier</dt><dd>${ships(owned.count)} / ×${E.milestone(owned.count)}</dd></div><div><dt>Production potential</dt><dd>${money(potential(selected))}/s</dd></div><div><dt>This purchase adds</dt><dd id="selected-delta">+${money(marginalRate(s,selected,q))}/s</dd></div><div><dt>Payback, base speed</dt><dd id="selected-roi">${clock(cost/marginalRate(s,selected,q))}</dd></div></dl>${!open?`<div class="unlock-line">Unlock at ${money(r.unlock)} earned <b id="unlock-progress">${num(s.earned/r.unlock*100)}%</b></div>`:''}<div class="inspector-actions"><button class="primary" data-action="buy" data-i="${selected}" id="selected-buy" ${!open||s.cash<cost||readOnly?'disabled':''}>BUY ${q} · ${money(cost)}</button><button data-action="launch" data-i="${selected}" id="selected-launch" ${!owned.count||owned.running||readOnly?'disabled':''}>LAUNCH</button></div><div class="afford-line" id="selected-afford"></div>${owned.auto?`<div class="manager-line"><b>AUTO</b> ${r.managerName} is running this route.</div>`:`<button class="hire-wide" data-action="automate" data-i="${selected}" id="selected-hire" ${!owned.count||s.cash<r.manager||readOnly?'disabled':''}>HIRE ${r.managerName} · ${money(r.manager)}</button>`}</section>`}
function researchPanel(){return `<section class="panel"><div class="panel-head"><h2>RESEARCH</h2><span>RESETS ON PRESTIGE</span></div><table class="compact-table"><tbody>${E.RESEARCH.map(r=>`<tr><th>${r.name}<small>${r.description}</small></th><td>${s.research[r.id]}/${r.max}</td><td><button data-action="research" data-id="${r.id}" ${s.research[r.id]>=r.max||s.cash<E.researchCost(s,r.id)||readOnly?'disabled':''}>${s.research[r.id]>=r.max?'MAX':money(E.researchCost(s,r.id))}</button></td></tr>`).join('')}</tbody></table></section>`}
function contractsPanel(all=false){const contracts=E.CONTRACTS.map((c,i)=>({...c,index:i})).filter(c=>all||!s.claimed.includes(c.index)).slice(0,all?99:3);return `<section class="panel"><div class="panel-head"><h2>CONTRACT BOARD</h2><button data-view="contracts">${s.claimed.length}/${E.CONTRACTS.length}</button></div>${contracts.length?`<table class="compact-table contracts"><tbody>${contracts.map(c=>`<tr data-contract="${c.index}"><th>${c.name}<small>${c.detail}</small><div class="thin-progress"><i data-contract-bar="${c.index}"></i></div></th><td class="contract-progress" data-contract-text="${c.index}"></td><td><button data-action="claim" data-i="${c.index}" ${s.claimed.includes(c.index)||E.contractProgress(s,c)<c.target||readOnly?'disabled':''}>${s.claimed.includes(c.index)?'PAID':'+'+money(c.reward)}</button></td></tr>`).join('')}</tbody></table>`:'<p class="compact-note">All contracts paid. Merv is filing the receipts alphabetically by smell.</p>'}</section>`}
function ledgerPanel(full=false){return `<section class="panel ledger-panel"><div class="panel-head"><h2>TRANSACTION TAPE</h2><span><span id="session-waves"></span></span></div><div class="ledger-scroll ${full?'full':''}"><table class="tape"><thead><tr><th>TIME</th><th>TYPE</th><th>DETAIL</th><th>CREDITS</th></tr></thead><tbody id="ledger-body"></tbody></table></div></section>`}
function empirePanel(){return `<section class="panel empire-panel"><div class="panel-head"><h2>REINCORPORATION / PERMANENT CAPITAL</h2><span>EMPIRE ${s.prestiges+1}</span></div><div class="empire-grid">${stat('LIFETIME EARNINGS','lifetime',money(s.lifetime))}${stat('SPENDABLE CORES','spend-cores',s.stars+' ✧')}${stat('CORE INCOME BONUS','permanent','+'+s.totalStars*10+'%')}${stat('NEXT PRESTIGE','prestige-gain','+'+E.prestigeGain(s)+' ✧')}</div><p class="compact-note">Reincorporate at ₡100M earned. Credits, ships, research and contracts reset. Cores and legacy upgrades stay. Every core ever earned adds +10% fleet income, even after spending it.</p><div class="prestige-action"><span id="prestige-progress">${money(s.earned)} / ₡100M</span><button class="primary" data-action="prestige-preview" id="prestige-button" ${E.canPrestige(s)&&!readOnly?'':'disabled'}>REINCORPORATE</button></div><table class="compact-table"><tbody>${E.LEGACY.map(r=>`<tr><th>${r.name}<small>${r.description}</small></th><td>${s.legacy[r.id]}/${r.max}</td><td><button data-action="legacy" data-id="${r.id}" ${s.legacy[r.id]>=r.max||s.stars<E.legacyCost(s,r.id)||readOnly?'disabled':''}>${s.legacy[r.id]>=r.max?'MAX':E.legacyCost(s,r.id)+' ✧'}</button></td></tr>`).join('')}</tbody></table></section>`}
function render(){if(rendering)return;rendering=true;const focus=document.activeElement?.dataset?{...document.activeElement.dataset}:null;const tableLeft=$('.table-scroll')?.scrollLeft||0;document.documentElement.dataset.motion=reduce()?'reduced':'normal';document.documentElement.dataset.flashes=s.settings.flashes===false?'off':'on';$('#app').innerHTML=`<div class="console ${eraOf(fleetTotal())>=5?'capital':''}"><header class="masthead"><b>Pazillionaire</b><span class="edition">INTERPLANETARY FREIGHT &amp; QUESTIONABLE GOODS</span><button data-action="settings">SETUP ⚙</button></header>${readOnly?'<div class="notice">READ ONLY · Another tab owns this save. Close it and reload to trade here.</div>':''}<section class="statusbar">${stat('CREDITS','cash',money(s.cash))}${stat('AUTO / SEC','income',money(E.rate(s)))}${stat('EARNED','earned',money(s.earned))}${stat('FLEET','fleet-count','0')}${stat('WAVES / SESSION','settled','0')}${stat('STAR CORES','star-count',s.stars+' ✧')}</section><div class="commandbar"><button class="primary" data-action="dispatch" id="dispatch-button">Dispatch <b id="dispatch-value">+${money(E.dispatchValue(s))}</b> <kbd>SPACE</kbd></button><button data-action="launch-all" id="launch-all">Launch idle</button><button data-action="boost" id="boost-button"><b id="boost-label">BUYING FRENZY</b><span id="boost-time">3× / 30s</span></button><button data-action="map-toggle" id="map-toggle">Map ${mapVisible?'ON':'OFF'}</button><span class="command-hint">B buy · L launch · A hire · 1–5 select</span></div>${tabs()}<main>${view==='ops'?`<div id="freight"></div><div class="operations"><div class="main-stack">${mapVisible?mapPanel():''}${fleetTable()}${ledgerPanel()}</div><aside class="side-stack">${inspector()}${researchPanel()}${contractsPanel()}</aside></div>`:view==='research'?`<div class="single-view">${researchPanel()}${fleetTable()}</div>`:view==='contracts'?`<div class="single-view">${contractsPanel(true)}</div>`:view==='empire'?`<div class="single-view">${empirePanel()}</div>`:ledgerPanel(true)}</main><footer class="ticker"><img src="assets/merv-portrait.png" width="26" height="26" alt="Merv"><b>MERV:</b><span id="gossip">${BULLETINS[bulletin].title} ${BULLETINS[bulletin].text}</span><button data-action="gossip" aria-label="Next SpaceWire bulletin">↻</button><span id="save-state">${saveOK?'SAVE OK':'SAVE FAILED'}</span></footer><div id="feedback" role="status" aria-live="polite"></div><dialog id="dialog" aria-labelledby="dialog-title"></dialog><input type="file" id="import-file" accept="application/json,.json" hidden></div>`;rendering=false;ledgerDirty=true;update();if($('.table-scroll'))$('.table-scroll').scrollLeft=tableLeft;if(focus&&Object.keys(focus).length)$$('button').find(b=>Object.entries(focus).every(([k,v])=>b.dataset[k]===v))?.focus({preventScroll:true});drawMap(Date.now())}

function updateFreight(){
 const box=$('#freight');
 if(!box)return;
 const j=s.job,i=j?.route??selected,r=s.routes[i];
 const html=j?`<button data-select="${i}">${SHORT[i]} ↗</button><strong>${j.goal===3?'Courier':'Bulk'} · ${j.goal-j.left}/${j.goal} trips</strong><progress max="${j.goal}" value="${j.goal-j.left}"></progress><b>+${money(j.reward)}</b>${r.running?'':'<button data-action="launch" data-i="'+i+'">Launch</button>'}`:
 r.count?`<strong>${SHORT[i]} freight</strong>${[3,12].map(n=>`<button data-action="${n===3?'short':'long'}" ${readOnly?'disabled':''}>${n} trips <b>+${money(E.quote(s,i,n))}</b></button>`).join('')}<small>One order at a time · bonus paid on return</small>`:
 '<strong>'+SHORT[i]+' freight</strong> Select an owned fleet to book a bonus.';
 if(box.dataset.last!==html){box.innerHTML=html;box.dataset.last=html}
}
function update(){updateFreight();if(!$('#cash'))return;const now=Date.now(),factor=boostFactor(),flow=E.rate(s)*factor;setText('cash',money(s.cash));setText('income',money(flow));setText('earned',money(s.earned));setText('star-count',s.stars+' ✧');const flying=s.routes.reduce((n,r)=>n+(r.running?r.count:0),0);setText('fleet-count',ships(s.routes.reduce((n,r)=>n+r.count,0)));setText('settled',num(settled));setText('session-waves',ships(settled)+' waves this session');setText('map-activity',ships(closeUp?(s.routes[selected].running?s.routes[selected].count:0):flying)+' flying');setText('dispatch-value','+'+money(E.dispatchValue(s)));$('#dispatch-button').disabled=readOnly;$('#launch-all').disabled=readOnly||!s.routes.some(r=>r.count&&!r.running&&!r.auto);const readyBoost=now>=s.boostReadyAt;$('#boost-button').disabled=readOnly||!readyBoost;$('#boost-button').classList.toggle('boosting',boostOn());setText('boost-label',boostOn()?'3× ACTIVE':readyBoost?'FRENZY':'RECHARGE');setText('boost-time',boostOn()?'3× / '+clock((s.boostUntil-now)/1000):readyBoost?'3× / 30s':clock((s.boostReadyAt-now)/1000));setText('contract-count',E.CONTRACTS.filter((c,i)=>!s.claimed.includes(i)&&E.contractProgress(s,c)>=c.target).length||'');
 E.ROUTES.forEach((r,i)=>{const owned=s.routes[i],q=quantity(i),cost=E.buyCost(s,i,q),open=E.unlocked(s,i);const row=$(`[data-row="${i}"]`);row?.classList.toggle('locked',!open);const rate=$(`[data-rate="${i}"]`);if(rate){
  const perSecond=owned.auto?potential(i)*factor:0;
  rate.textContent=owned.auto?money(perSecond):'—';
  rate.style.setProperty('--share', (flow?perSecond/flow*100:0)+'%');
 }const tag=$(`[data-auto="${i}"]`);
 if(tag)tag.style.setProperty('--progress',owned.progress*100+'%');
 const bar=$(`[data-progress="${i}"]`);if(bar)bar.style.width=owned.progress*100+'%';const cycle=$(`[data-cycle="${i}"]`);if(cycle)cycle.textContent=owned.running?(owned.auto?'AUTO ':'')+clock((1-owned.progress)*E.duration(s,i)/factor):owned.count?'LAUNCH':'—';$$(`[data-action="launch"][data-i="${i}"]`).forEach(b=>b.disabled=readOnly||!owned.count||owned.running);$$(`[data-action="buy"][data-i="${i}"]`).forEach(b=>b.disabled=readOnly||!open||s.cash<cost);$$(`[data-action="automate"][data-i="${i}"]`).forEach(b=>b.disabled=readOnly||!owned.count||owned.auto||s.cash<r.manager);const qty=$(`[data-buy-qty="${i}"]`),price=$(`[data-buy-cost="${i}"]`),roi=$(`[data-roi="${i}"]`);if(qty)qty.textContent='+'+q;if(price)price.textContent=money(cost);if(roi)roi.textContent=clock(cost/marginalRate(s,i,q));const status=$(`[data-hub-status="${i}"]`);if(status)status.textContent=owned.running?num(owned.count)+' IN FLIGHT':owned.count?'DOCKED':open?'AVAILABLE':'LOCKED'});
 if($('#selected-state')){const r=s.routes[selected],q=quantity(),cost=E.buyCost(s,selected,q);setText('selected-state',r.running&&E.waveCount(r)>1?E.waveCount(r)+' WAVES':r.running?(r.progress<.43?'OUTBOUND':r.progress<.53?'LOADING':r.progress<.93?'RETURNING':'UNLOADING'):r.count?'DOCKED':'NO FLEET');setText('selected-eta',r.running?clock(settlementEta(s,selected,now))+' · '+money(E.payout(s,selected)*E.waveSize(r,E.nextWave(r))/r.count):'—');setText('selected-delta','+'+money(marginalRate(s,selected,q))+'/s');setText('selected-roi',clock(cost/marginalRate(s,selected,q)));setText('selected-buy','BUY '+q+' · '+money(cost));setText('unlock-progress',Math.min(100,s.earned/E.ROUTES[selected].unlock*100).toFixed(1)+'%');setText('selected-afford',!E.unlocked(s,selected)?'Locked until '+money(E.ROUTES[selected].unlock)+' earned':s.cash>=cost?'FUNDED · '+money(s.cash-cost)+' left after purchase':flow>0?'FUNDED IN '+clock((cost-s.cash)/flow):Math.ceil((cost-s.cash)/E.dispatchValue(s))+' manual dispatches to fund')}
 $$('[data-action="research"]').forEach(b=>{const r=E.RESEARCH.find(r=>r.id===b.dataset.id);b.disabled=readOnly||s.research[r.id]>=r.max||s.cash<E.researchCost(s,r.id)});
 $$('[data-contract]').forEach(row=>{const i=Number(row.dataset.contract),c=E.CONTRACTS[i],p=Math.min(c.target,E.contractProgress(s,c));row.querySelector('[data-contract-bar]').style.width=p/c.target*100+'%';row.querySelector('[data-contract-text]').textContent=num(p)+'/'+num(c.target);row.querySelector('button').disabled=readOnly||s.claimed.includes(i)||p<c.target});
 if($('#prestige-button')){$('#prestige-button').disabled=readOnly||!E.canPrestige(s);setText('prestige-progress',money(s.earned)+' / ₡100M');setText('prestige-gain','+'+E.prestigeGain(s)+' ✧');setText('lifetime',money(s.lifetime))}
 if(ledgerDirty&&$('#ledger-body')){$('#ledger-body').innerHTML=ledger.length?ledger.slice(0,view==='ledger'?80:15).map(l=>`<tr class="log-${l.kind.toLowerCase()}"><td>${new Date(l.time).toLocaleTimeString('en-GB',{hour12:false})}</td><td>${l.kind}</td><td>${l.text}</td><td class="${l.value>0?'positive':l.value<0?'negative':''}">${l.value>0?'+':''}${l.value?money(l.value):'—'}</td></tr>`).join(''):'<tr><td colspan="4" class="empty-tape">No settlements yet. Launch a route or dispatch cargo to begin.</td></tr>';ledgerDirty=false}
}

function drawMap(now){
 const canvas=$('#system-map');
 if(!canvas||document.hidden)return;
 const flights=traffic(s,now),f=flights[selected],r=s.routes[selected];
 paintSystem(canvas,flights,selected,closeUp,reduce()||s.settings.flashes===false?null:routePulse);
 setText('yard',HUBS[selected].name+' · '+stage(r.count));
 setText('dock',!f.active?(r.count?'Docked':'No ships'):f.waves+' wave'+(f.waves===1?'':'s')+' · '+dockState(f));
}
// The labeled destinations and their planets both select the same route.
document.addEventListener('click',event=>{
 if(closeUp||event.target.id!=='system-map')return;
 const rect=event.target.getBoundingClientRect();
 const i=HUBS.findIndex((_,index)=>{
  const [x,y]=chartPoint(index,false);
  return Math.hypot(event.clientX-rect.left-x*rect.width,event.clientY-rect.top-y*rect.height)<=26;
 });
 if(i>=0){selected=i;preferences();render()}
});
function animationFrame(ts){if(ts-lastFrame>(reduce()?500:32)){drawMap(Date.now());lastFrame=ts}requestAnimationFrame(animationFrame)}

function closeDialog(){if($('#dialog')?.open)$('#dialog').close();modal=null}
function showDialog(type,data=null){modal=type;const d=$('#dialog');if(type==='eras'){
 const total=fleetTotal(),current=eraOf(total);
 d.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">SOL · ${ships(total)} SHIPS</h2><button data-action="close">Close ×</button></div>
 <p>Ships across all five routes build these landmarks. Reincorporating starts a new system.</p>
 ${eras.map(([threshold,name,description],i)=>`<div class="landmark ${i<=current?'built':''}"><b>${name}</b><strong>${i<=current?'✓':ships(threshold)+' ships'}</strong><small>${description}</small></div>`).join('')}`;
 }else if(type==='settings'){d.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">OPERATOR SETUP</h2><button data-action="close">CLOSE ×</button></div><label class="setting"><span>Transaction flashes</span><input id="flashes" type="checkbox" ${s.settings.flashes!==false?'checked':''}></label><label class="setting"><span>Reduce motion & flashes</span><input id="motion" type="checkbox" ${s.settings.reducedMotion?'checked':''}></label><label class="setting"><span>Tap vibration</span><input id="haptics" type="checkbox" ${s.settings.haptics?'checked':''}></label><div class="settings-block"><b>${E.FACTIONS.find(f=>f.id===s.faction).name}</b><p>${E.FACTIONS.find(f=>f.id===s.faction).description}</p>${s.earned===0?`<label>Operating system<select id="faction">${E.FACTIONS.map(f=>`<option value="${f.id}" ${f.id===s.faction?'selected':''}>${f.name} — ${f.description}</option>`).join('')}</select></label>`:'<small>Change operating system before earning credits in a new empire.</small>'}</div><div class="settings-block"><b>SAVE MANAGEMENT</b><p>Device-local save. Export/import to move browsers or devices. Offline limit: ${E.offlineCap(s)/3600} hours.</p><button data-action="export">EXPORT SAVE</button><button data-action="import" ${readOnly?'disabled':''}>IMPORT SAVE</button></div><div class="settings-block"><b>SHORTCUTS / DISPLAY</b><p>Space: dispatch · 1–5: select route · B: buy · L: launch · A: hire · F: frenzy.</p><p>Tap a destination, then Zoom to watch loading and unloading. Automated fleets split at 10 ships. Each wave pays on return. A full cycle counts as one freight trip. Orbital yards lower price growth at 100 ships. Fleets depart Earth, collect cargo at their hub, and settle on return. Above 24 ships, markers represent groups. Distances are compressed.</p></div><div class="settings-block"><b>INSTALL</b><p>iPhone: Share → Add to Home Screen. Android: browser menu → Install app. Visit online once for offline play.</p>${installPrompt?'<button data-action="install">INSTALL</button>':''}</div><a href="classic/">Original turn-based prototype ↗</a>`}else if(type==='offline'){d.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">OFFLINE CLEARING REPORT</h2><button data-action="close">CLOSE ×</button></div><p>${clock(data.seconds)} of production processed${data.capped?' · offline cap reached':''}.</p><strong class="offline-total">+${money(data.earned)}</strong><p>Already settled into your balance. ${num(data.deliveries.reduce((n,d)=>n+d.ships,0))} cargo loads cleared. Merv says the paperwork ate itself.</p><button class="primary" data-action="close">RESUME OPERATIONS</button>`}else if(type==='prestige'){d.innerHTML=`<h2 id="dialog-title">REINCORPORATE EMPIRE?</h2><p>Gain <b>${E.prestigeGain(s)} cores</b>. Reset credits, ships, research, and contracts. Keep all cores and legacy upgrades.</p><p>New permanent core bonus: +${(s.totalStars+E.prestigeGain(s))*10}%.</p><button class="primary" data-action="prestige">CONFIRM REINCORPORATION</button><button data-action="close">CANCEL</button>`}else{d.innerHTML=`<h2 id="dialog-title">RESTORE BACKUP?</h2><p>This replaces your current incremental save on this device. Export your current save first if you want to keep it.</p><button class="primary" data-action="confirm-import">RESTORE SAVE</button><button data-action="close">CANCEL</button>`}d.showModal()}

function operate(action,i=selected,id=null){if(!ready||readOnly)return;tick();const previousEra=eraOf(fleetTotal());let success=false,value=0,detail='';if(action==='dispatch'){if(performance.now()-lastTap<70)return;lastTap=performance.now();value=E.dispatchFleet(s);s.onboarded=true;success=true;addLog('SPOT','Manual cargo dispatch',value);flash('cash',$('#cash'));setText('feedback','SPOT +'+money(value));$('#feedback')?.classList.add('visible');setTimeout(()=>$('#feedback')?.classList.remove('visible'),650);dirty=true;update();return}
 if(action==='short'||action==='long'){
 success=E.book(s,i,action==='short'?3:12);
 detail=SHORT[i]+' / '+s.job?.goal+' trips booked';
 }
 if(action==='buy'){const q=quantity(i),cost=E.buyCost(s,i,q),previous=E.milestone(s.routes[i].count);success=E.buy(s,i,q);if(success){value=-cost;detail=SHORT[i]+' +'+q+' ships';if(E.milestone(s.routes[i].count)>previous)detail+=' / MILESTONE ×'+E.milestone(s.routes[i].count)}}
 if(action==='launch'){success=E.launch(s,i);detail=SHORT[i]+' / '+num(s.routes[i].count)+' ships dispatched'}
 if(action==='launch-all'){let count=0;s.routes.forEach((_,j)=>{if(E.launch(s,j))count++});success=count>0;detail=count+' idle routes launched'}
 if(action==='automate'){success=E.automate(s,i);value=-E.ROUTES[i].manager;detail=SHORT[i]+' / '+E.ROUTES[i].managerName+' hired'}
 if(action==='research'){const cost=E.researchCost(s,id);success=E.research(s,id);value=-cost;detail=E.RESEARCH.find(r=>r.id===id)?.name+' LV '+s.research[id]}
 if(action==='legacy'){success=E.buyLegacy(s,id);detail=E.LEGACY.find(r=>r.id===id)?.name+' LV '+s.legacy[id]}
 if(action==='claim'){success=E.claim(s,i);value=E.CONTRACTS[i]?.reward;detail=E.CONTRACTS[i]?.name}
 if(action==='boost'){success=E.boost(s);detail='Buying frenzy / 3× speed / 30s'}
 if(action==='prestige'){const next=E.prestige(s);if(next){s=next;success=true;closeDialog();view='ops';ledger=[];settled=0;delivered=0;sessionRevenue=0;routePulse.fill(0);detail='Empire '+(s.prestiges+1)+' incorporated'}}
 if(!success){feedback('Order unavailable. Check credits, unlock threshold, or route state.');update();return}dirty=true;addLog(action==='claim'?'CONTRACT':action==='buy'?'BUY':action==='automate'?'HIRE':action.toUpperCase(),detail,value);if(s.settings.haptics)navigator.vibrate?.(8);save(true);render();flash('order-'+i,$(`[data-row="${i}"]`),value<0?'buy':'credit');const newEra=eraOf(fleetTotal());
 if(action==='buy'&&newEra>previousEra){
  const [,title,description]=eras[newEra];
  addLog('BUILT',title);
  feedback(title+' · '+description);
  document.querySelector('.chart-panel')?.classList.add('inauguration');
 }else feedback(detail+(value?' / '+(value>0?'+':'')+money(value):''))
}

document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.select!==undefined){selected=Number(b.dataset.select);preferences();render();return}if(b.dataset.view){view=b.dataset.view;render();return}if(b.dataset.batch){batch=b.dataset.batch;preferences();render();return}const a=b.dataset.action;if(!a)return;if(a==='settings'||a==='eras'){showDialog(a);return}if(a==='close'){closeDialog();return}if(a==='columns'){wideTable=!wideTable;render();return}if(a==='zoom'){closeUp=!closeUp;render();return}if(a==='map-toggle'){mapVisible=!mapVisible;preferences();render();return}if(a==='gossip'){bulletin=(bulletin+1)%BULLETINS.length;setText('gossip',BULLETINS[bulletin].title+' '+BULLETINS[bulletin].text);return}if(a==='export'){tick();save(true);const url=URL.createObjectURL(new Blob([JSON.stringify(s,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='pazillionaire-empire-'+(s.prestiges+1)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),10000);return}if(a==='import'){$('#import-file').click();return}if(a==='install'){installPrompt?.prompt();return}if(a==='prestige-preview'){if(E.canPrestige(s)&&!readOnly)showDialog('prestige');return}if(a==='confirm-import'){if(pendingImport&&!readOnly){s=pendingImport;pendingImport=null;closeDialog();ledger=[];settled=0;delivered=0;sessionRevenue=0;tick();dirty=true;save(true);render();feedback('Backup restored.')}return}operate(a,b.dataset.i!==undefined?Number(b.dataset.i):selected,b.dataset.id)});
document.addEventListener('change',async e=>{const id=e.target.id;if(id==='import-file'){const file=e.target.files[0];if(!file)return;try{if(file.size>100000)throw Error();const data=JSON.parse(await file.text());if(!E.validateSave(data))throw Error();pendingImport=data;closeDialog();showDialog('import')}catch{feedback('Invalid Pazillionaire save. Current progress was not changed.')}return}if(readOnly)return;if(id==='flashes')s.settings.flashes=e.target.checked;if(id==='motion')s.settings.reducedMotion=e.target.checked;if(id==='haptics')s.settings.haptics=e.target.checked;if(id==='faction'&&s.earned===0){s.faction=e.target.value;closeDialog();render();showDialog('settings')}document.documentElement.dataset.motion=reduce()?'reduced':'normal';document.documentElement.dataset.flashes=s.settings.flashes===false?'off':'on';dirty=true;save(true)});
document.addEventListener('keydown',e=>{if(modal||e.ctrlKey||e.metaKey||e.altKey||e.target.closest('input,select,textarea,button,a'))return;if(/^[1-5]$/.test(e.key)){selected=Number(e.key)-1;preferences();render();e.preventDefault();return}const action={' ':'dispatch',b:'buy',l:'launch',a:'automate',f:'boost'}[e.key.toLowerCase()];if(action){e.preventDefault();operate(action)}});
document.addEventListener('cancel',()=>{modal=null},true);
document.addEventListener('visibilitychange',()=>{if(!ready||readOnly)return;const report=tick();save(true);if(!document.hidden){update();if(report.seconds>=60&&report.earned>0&&!modal)showDialog('offline',report)}});
window.addEventListener('pagehide',()=>{tick();save(true)});
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e});
function start(){
 ready=true;
 const report=tick();
 render();
 save(true);
 if(report.seconds>=60&&report.earned>0)showDialog('offline',report);
 if(notice)feedback(notice);
 setInterval(()=>{if(document.hidden||readOnly)return;tick();update()},200);
 setInterval(()=>save(),4000);
 requestAnimationFrame(animationFrame);
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
}
start();
