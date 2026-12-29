import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from './idle-engine.js';
test('manual courier pays once, only on the third return',()=>{
 const s=E.fresh(0);
 assert.ok(E.book(s,0,3));
 assert.equal(E.book(s,0,12),false);
 for(let n=1;n<=3;n++){
  E.dispatchFleet(s);
  const a=E.advance(s,n*6000);
  assert.equal(a.freight?.credits,n===3?6:undefined);
 }
 assert.equal(E.advance(s,90000).earned,0);
});
test('offline bulk order survives save and reconciles bonus separately',()=>{
 const s=E.fresh(0);s.cash=500;E.automate(s,0);E.book(s,0,12);
 E.advance(s,15000);
 const copy=JSON.parse(JSON.stringify(s));
 assert.ok(E.validateSave(copy));
 const a=E.advance(copy,90000);
 assert.equal(a.earned,a.deliveries[0].credits+a.freight.credits);
 assert.equal(E.advance(copy,180000).freight,undefined);
 s.job.left=-1;assert.equal(E.validateSave(s),false);
});

test('reloading before and after capped offline settlement pays only the booked bonus',()=>{
 const reload=state=>{
  const copy=JSON.parse(JSON.stringify(state));
  assert.ok(E.validateSave(copy));
  return copy;
 };
 for(const goal of [3,12]){
  const s=E.fresh(0);
  s.cash=10000;
  assert.ok(E.buy(s,0,10));
  assert.ok(E.automate(s,0));
  assert.ok(E.book(s,0,goal));
  const {reward}=s.job;
  E.advance(s,4500); // One full cycle plus the first wave of the next cycle.
  assert.equal(s.job.left,goal-1);
  assert.ok(E.research(s,'logistics')); // Payout changes after booking.
  const loaded=reload(s),control=reload(s);
  delete control.job;
  const now=s.lastSeen+24*3600*1000;
  const paid=E.advance(loaded,now),ordinary=E.advance(control,now);
  assert.equal(paid.seconds,4*3600);
  assert.equal(paid.capped,true);
  assert.equal(paid.freight.credits,reward);
  assert.equal(paid.earned,ordinary.earned+reward);
  assert.equal(loaded.job,null);

  const resumed=reload(loaded);
  assert.equal(E.advance(resumed,now).earned,0);
  assert.deepEqual(E.advance(resumed,now+60000),E.advance(control,now+60000));
  for(const key of ['cash','earned','lifetime']){
   assert.equal(resumed[key],control[key]+reward);
  }
 }
});
