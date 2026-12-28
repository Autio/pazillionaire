import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from './idle-engine.js';
import {traffic,routePoint,HUBS,MARKET,marginalRate} from './traffic.js';

test('settlement records reconcile with credited income and completed cargo loads',()=>{const s=E.fresh(0);s.routes[0]={count:10,auto:true,running:true,progress:0};s.routes[1]={count:4,auto:true,running:true,progress:0};const r=E.advance(s,12000);assert.equal(r.deliveries.length,2);assert.equal(r.deliveries[0].cycles,4);assert.equal(r.deliveries[0].ships,40);assert.equal(r.deliveries[1].cycles,2);assert.equal(r.deliveries[1].ships,8);assert.ok(Math.abs(r.deliveries.reduce((n,d)=>n+d.credits,0)-r.earned)<1e-8);assert.deepEqual(E.advance(s,12000).deliveries,[])});
test('docked and unowned routes never produce phantom ships',()=>{const s=E.fresh(0);assert.ok(traffic(s,0).every(f=>!f.active&&f.markers.length===0));E.launch(s,0);assert.equal(traffic(s,0)[0].markers.length,1);assert.ok(traffic(s,0).slice(1).every(f=>f.markers.length===0))});
test('large fleets use bounded markers that account for every owned ship',()=>{const s=E.fresh(0);s.routes[2]={count:1000,auto:true,running:true,progress:.65};const f=traffic(s,0)[2];assert.equal(f.markers.length,24);assert.equal(f.markers.reduce((n,m)=>n+m.ships,0),1000);assert.equal(f.leg,'RETURNING');assert.equal(f.progress,.65)});
test('map progress and engine settlement agree across a frenzy boundary',()=>{const s=E.fresh(0);s.routes[0].auto=s.routes[0].running=true;E.boost(s,0);E.advance(s,1000);assert.equal(s.earned,.8999999999999999);assert.equal(traffic(s,1000)[0].progress,0);E.advance(s,1500);assert.equal(traffic(s,1500)[0].leg,'RETURNING');const end=E.advance(s,31000);assert.equal(end.deliveries[0].cycles,29);assert.equal(traffic(s,31000)[0].progress,s.routes[0].progress)});
test('route endpoints and payback forecasts leave game state untouched',()=>{const s=E.fresh(0),before=structuredClone(s);for(let i=0;i<5;i++){const a=routePoint(i,0),b=routePoint(i,1);assert.equal(a.x,MARKET.x);assert.equal(a.y,MARKET.y);assert.equal(b.x,HUBS[i].x);assert.equal(b.y,HUBS[i].y)}const delta=marginalRate(s,0,9);assert.equal(delta,5.7);assert.deepEqual(s,before)});
test('unequal waves settle actual loads and preserve full-cycle income and freight',()=>{
 const s=E.fresh(0);
 s.routes[0]={count:51,auto:true,running:true,progress:0};
 E.book(s,0,3);
 const copy=structuredClone(s);
 let loads=0,arrivals=0;
 for(let t=125;t<=9000;t+=125){
  const result=E.advance(s,t);
  for(const d of result.deliveries){loads+=d.ships;arrivals+=d.arrivals}
  if(t<9000)assert.ok(s.job);
 }
 assert.equal(loads,153);
 assert.equal(arrivals,24);
 assert.equal(s.job,null);
 E.advance(copy,9000);
 assert.ok(Math.abs(s.cash-copy.cash)<1e-6);
});
test('yard pricing respects bulk purchase across the transition',()=>{
 const s=E.fresh(0);
 s.routes[0].count=99;
 const bulk=E.buyCost(s,0,901),first=E.buyCost(s,0,1);
 s.routes[0].count=100;
 assert.ok(Math.abs(bulk-first-E.buyCost(s,0,900))<=1);
});
