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
