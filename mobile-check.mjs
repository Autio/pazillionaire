import {spawn} from 'node:child_process';
import {mkdir,mkdtemp,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createServer} from 'node:http';
import assert from 'node:assert/strict';
import * as E from './idle-engine.js';
const out='mobile-review/'+(process.argv[2]||'final');
await mkdir(out,{recursive:true});
const profile=await mkdtemp(join(tmpdir(),'pazi-mobile-'));
const server=createServer(async(req,res)=>{
 const path=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!/^(?:assets\/)?[a-z0-9.-]+$/.test(path)||path.startsWith('.'))return res.writeHead(404).end();
 try{
  const data=await readFile(path);
  const mime={css:'text/css',html:'text/html',js:'text/javascript',mjs:'text/javascript',png:'image/png',svg:'image/svg+xml',webmanifest:'application/manifest+json'};
  res.setHeader('content-type',mime[path.split('.').pop()]||'text/plain');
  res.end(data);
 }catch{res.writeHead(404).end()}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const root='http://127.0.0.1:'+server.address().port+'/';
const browser=process.env.PAZI_BROWSER||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const edge=spawn(browser,['--headless','--disable-gpu','--no-first-run','--disable-background-networking','--no-default-browser-check','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true});
let id=0,buf='',sessionId;
const pending=new Map(),errors=[];
edge.stdio[4].setEncoding('utf8');
edge.stdio[4].on('data',data=>{
 buf+=data;
 let pos;
 while((pos=buf.indexOf('\0'))>=0){
  const msg=JSON.parse(buf.slice(0,pos));buf=buf.slice(pos+1);
  if(msg.method==='Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description);
  if(pending.has(msg.id)){pending.get(msg.id)(msg);pending.delete(msg.id)}
 }
});
function send(method,params={},session=sessionId){
 return new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>reject(Error(method+' timeout')),8000);
  pending.set(++id,msg=>{clearTimeout(timer);msg.error?reject(Error(msg.error.message)):resolve(msg.result)});
  edge.stdio[3].write(JSON.stringify({method,params,sessionId:session,id})+'\0');
 });
}
async function run(expression){
 const reply=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
 if(reply.exceptionDetails)throw Error(reply.exceptionDetails.exception.description);
 return reply.result.value;
}
async function size(width,height,dpr=2){
 await send('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<761,deviceScaleFactor:dpr,screenWidth:width,screenHeight:height});
 await send('Emulation.setTouchEmulationEnabled',{enabled:width<761});
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
async function shoot(name){
 await wait(120);
 const data=await send('Page.captureScreenshot',{format:'png'});
 await writeFile(out+'/'+name+'.png',Buffer.from(data.data,'base64'));
}
try{
 const {targetId}=await send('Target.createTarget',{url:'about:blank'});
 sessionId=(await send('Target.attachToTarget',{targetId,flatten:true})).sessionId;
 await send('Runtime.enable');
 await send('Page.enable');
 await send('Network.enable');
 await send('Network.setBypassServiceWorker',{bypass:true});
 await size(390,844);
 // Generate checkpoints in mobile Chromium using the same engine as the production game.
 await send('Page.navigate',{url:root+'manifest.webmanifest'});
 await wait(300);
 const saves=await run(`(async()=>{
  const {play}=await import('${root}fleet-player.mjs');
  const E=await import('${root}idle-engine.js');
  const saves={0:E.fresh(0)};
  for(const {sec,s} of play(10))if([300,1800,7200].includes(sec)){
   if(!E.validateSave(s))throw Error('Bad checkpoint');
   saves[sec]=structuredClone(s);
  }
  return saves;
 })()`);
 // A missing or empty primary must not cause the first autosave to erase the backup.
 const backup=E.fresh(0);
 backup.cash=600;
 assert.ok(E.automate(backup,0));
 assert.ok(E.book(backup,0,3));
 E.advance(backup,6000);
 const recovered=structuredClone(backup);
 assert.equal(E.advance(recovered,9000).freight.credits,6);
 for(const primary of [null,'','{']){
  const seed=`
   const key='${E.SAVE_KEY}', primary=${JSON.stringify(primary)};
   localStorage.setItem(key+'.backup',${JSON.stringify(JSON.stringify(backup))});
   if(primary===null)localStorage.removeItem(key);
   else localStorage.setItem(key,primary);`;
  for(const first of [true,false]){
   const {identifier}=await send('Page.addScriptToEvaluateOnNewDocument',{source:'Date.now=()=>9000;'+(first?seed:'')});
   await send('Page.navigate',{url:root});
   await wait(320);
   await send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
   assert.equal(await run("document.querySelector('#feedback').textContent"),first?'Backup recovered.':'');
   assert.equal(await run("document.querySelectorAll('.log-freight').length"),first?1:0);
   for(const key of [E.SAVE_KEY,E.SAVE_KEY+'.backup']){
    assert.deepEqual(await run(`JSON.parse(localStorage.getItem('${key}'))`),recovered);
   }
  }
 }
 // The previous owner saves a final dispatch just before this tab gets the lock.
 const latest=structuredClone(recovered);
 E.dispatchFleet(latest);
 latest.onboarded=true;
 const {identifier:handoff}=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
  Date.now=()=>9000;
  localStorage.setItem('${E.SAVE_KEY}',${JSON.stringify(JSON.stringify(recovered))});
  const request=navigator.locks.request.bind(navigator.locks);
  navigator.locks.request=(name,options,callback)=>request(name,options,lock=>{
   if(lock && name==='${E.SAVE_KEY}'){
    const raw=${JSON.stringify(JSON.stringify(latest))};
    localStorage.setItem(name,raw);
    localStorage.setItem(name+'.backup',raw);
   }
   return callback(lock);
  });`});
 await send('Page.navigate',{url:root+'?handoff'});
 await wait(320);
 await send('Page.removeScriptToEvaluateOnNewDocument',{identifier:handoff});
 assert.equal(await run("document.querySelector('#dispatch-button').disabled"),false);
 for(const key of [E.SAVE_KEY,E.SAVE_KEY+'.backup']){
  assert.deepEqual(await run(`JSON.parse(localStorage.getItem('${key}'))`),latest);
 }
 // A purchase forces both writes. Drive the real autosave callback before
 // the next scheduled backup, first with storage still full and then freed.
 const purchased=structuredClone(recovered);
 assert.ok(E.buy(purchased,0));
 for(const blocked of [E.SAVE_KEY+'.backup',E.SAVE_KEY]){
  const {identifier}=await send('Page.addScriptToEvaluateOnNewDocument',{source:`
   Date.now=()=>6000;
   localStorage.setItem('${E.SAVE_KEY}',${JSON.stringify(JSON.stringify(backup))});
   const interval=window.setInterval;
   window.setInterval=(fn,ms)=>ms===4000?(window.autosave=fn):interval(fn,ms);
   const write=Storage.prototype.setItem;
   Storage.prototype.setItem=function(key,value){
    if(key===window.blocked)throw new DOMException('Full','QuotaExceededError');
    return write.call(this,key,value);
   };`});
  await send('Page.navigate',{url:root+'?retry='+blocked});
  await wait(320);
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  const status=()=>run("document.querySelector('#save-state').textContent");
  await run(`window.blocked='${blocked}';Date.now=()=>9000;
   document.querySelector('[data-row="0"] .buy-cell').click()`);
  assert.match(await status(),/SAVE FAILED/);
  await run('window.autosave()');
  assert.match(await status(),/SAVE FAILED/);
  assert.deepEqual(await run(`JSON.parse(localStorage.getItem('${blocked}'))`),backup);
  await run('window.blocked=null;window.autosave()');
  assert.equal(await status(),'SAVE OK');
  for(const key of [E.SAVE_KEY,E.SAVE_KEY+'.backup']){
   assert.deepEqual(await run(`JSON.parse(localStorage.getItem('${key}'))`),purchased);
  }
  assert.equal(await run("document.querySelectorAll('.log-freight').length"),1);
 }
 for(const [sec,state] of Object.entries(saves)){
  const {identifier}=await send('Page.addScriptToEvaluateOnNewDocument',{source:`Date.now=()=>${state.lastSeen}; localStorage.setItem('pazillionaire.idle.v1',${JSON.stringify(JSON.stringify(state))})`});
  await send('Page.navigate',{url:root+'?sec='+sec});
  await wait(320);
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
  const metrics=await run(`[innerWidth,document.documentElement.scrollWidth,document.querySelector('#fleet-count')?.innerText,document.querySelector('#yard')?.innerText,document.querySelector('.fleet-table')?.getBoundingClientRect().top]`);
  console.log(sec,metrics,state.routes.map(r=>r.count));
  assert.equal(metrics[0],390);assert.ok(metrics[3]);
  await shoot(({0:'start',300:'5-min',1800:'30-min',7200:'2-hours'})[sec]);
  const page=await run(`[document.querySelector('.fleet-table').getBoundingClientRect().bottom,document.querySelector('.table-scroll').scrollWidth,document.querySelector('.table-scroll').clientWidth,document.querySelector('#map-activity').textContent]`);
  console.log('table bottom, width, available, activity',page);
  assert.equal(page[1],page[2]);
  assert.ok(page[0]<=844);
  assert.equal(metrics[1],390);
  assert.equal(metrics[2],state.routes.reduce((a,r)=>a+r.count,0).toLocaleString('en-US'));
 }
 await run("document.querySelector('.era-button').click()");
 assert.match(await run("document.querySelector('dialog').innerText"),/Stellar capital/);
 await shoot('milestones');
 await run("document.querySelector('dialog button').click()");
 await run("document.querySelector('[data-action=zoom]').click()");
 await shoot('zoom');
 await run("document.querySelector('[data-action=zoom]').click();document.querySelector('.fleet-table').parentNode.parentNode.scrollIntoView()");
 await shoot('table');
 await run("document.querySelector('.columns').click()");
 assert.ok(await run("document.querySelector('.table-scroll').scrollWidth > 390"));
 await run("document.querySelector('.columns').click();scrollTo(0,0)");
 await wait(100);
 const {x,y,width,height}=await run("document.querySelector('#system-map').getBoundingClientRect().toJSON()");
 await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:x+width*.62,y:y+height*.265}]});
 await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await wait(220);
 assert.match(await run("document.querySelector('#yard').textContent"),/CERES/);
 await run("document.querySelector('[data-select=\"0\"][aria-pressed]').click()");

 for(const [w,h] of [[320,680],[360,780],[430,932],[1280,920]]){
  await size(w,h,1);
  await wait(120);
  console.log(w,await run(`[innerWidth,document.documentElement.scrollWidth,...Array.from(document.querySelectorAll('.stat strong,.tabs button,.commandbar button,.route-strip button,.buy-mode button,#yard,#dock')).filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.innerText)]`));
  if(w===320||w===1280)await shoot('width'+w);
  assert.equal(await run('document.documentElement.scrollWidth<=innerWidth'),true);
  if(w<761)assert.deepEqual(await run(`Array.from(document.querySelectorAll('.accounts td,.accounts button,.accounts th,.commandbar button,.stat strong,.tabs button')).filter(el=>el.scrollWidth>el.clientWidth+1).map(el=>el.innerText)`),[]);
 }
 await size(390,844);
 await run(`document.querySelector('[data-batch="10"]').click();
 document.querySelector('[data-row="1"] .buy-cell').click()`);
 assert.equal(await run(`document.querySelector('.route-strip button:nth-child(2) b').textContent`),(saves[7200].routes[1].count+10).toLocaleString('en-US'));
 await run(`document.querySelector('[data-batch="max"]').click();
 const start=performance.now();
 Date.now=()=>7200000+Math.floor(performance.now()-start)`);
 await wait(920);
 const live=await run(`[document.querySelector('#session-waves').innerText,document.querySelectorAll('.log-settle').length,document.querySelectorAll('.flash-credit').length]`);
 console.log('live',live);
 assert.ok(live[1]>0);
 await shoot('live');
 assert.deepEqual(errors,[]);
}finally{
 server.close();
 const exited=new Promise(resolve=>edge.once('exit',resolve));
 edge.stdio[3].write(JSON.stringify({id:++id,method:'Browser.close'})+'\0');
 await exited;
 await rm(profile,{recursive:true,force:true,maxRetries:3}).catch(e=>console.warn(e.code));
}
