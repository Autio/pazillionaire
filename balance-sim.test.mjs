import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';

test('balance report preserves the original player and completes both freight sizes',()=>{
 const report=JSON.parse(execFileSync(process.execPath,['balance-sim.mjs'],{cwd:new URL('.',import.meta.url)}));
 assert.deepEqual(report.autopilotAtSeconds,{
  luna:21,mars:120,ceres:420,psyche:780,titan:1020,firstPrestige:1352
 });
 assert.deepEqual(report.snapshots,[
  {minutes:1,earned:1476,income:13,fleet:[22,1,0,0,0]},
  {minutes:5,earned:20175,income:114,fleet:[29,5,2,0,0]},
  {minutes:15,earned:1633020,income:12324,fleet:[39,15,11,4,1]}
 ]);
 const {freight}=report;
 assert.equal(freight.shortOrders,10);
 assert.equal(freight.bulkOrders,8);
 assert.equal(freight.bonusCredits,6985144);
 assert.ok(freight.snapshots[0].earned>report.snapshots[0].earned);
 for(const key of Object.keys(report.autopilotAtSeconds)){
  assert.ok(freight.autopilotAtSeconds[key]>0,`missing freight milestone ${key}`);
 }
});
