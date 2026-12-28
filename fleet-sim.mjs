import {play} from './fleet-player.mjs';
import * as E from './idle-engine.js';
import {traffic} from './traffic.js';
import assert from 'node:assert/strict';

const sum=a=>a.reduce((x,y)=>x+y,0);
for(const visit of [10,60]){
 const rows=[];
 let firstGroup=0,peak=0,summary;
 for(const {s,sec,now,orders,loads,prestige,first} of play(visit)){
  summary={orders,loads,prestige};
  const flights=traffic(s,now).filter(f=>f.active);
  for(const f of flights)assert.equal(sum(f.markers.map(m=>m.ships)),f.count);
  const ships=sum(flights.map(f=>f.count)),icons=sum(flights.map(f=>f.markers.length));
  if(icons<ships&&!firstGroup)firstGroup=sec;
  peak=Math.max(peak,icons);
  if([300,1800,3600,7200].includes(sec)||first)rows.push({sec,fleet:flights.map(f=>f.count).join('/'),ships,icons});
 }
 console.log({visit,firstGroup,peak,...summary});
 console.table(rows);
 assert.ok(summary.prestige);
}
const stress=E.fresh(0);
stress.routes.forEach(r=>Object.assign(r,{count:10000,running:true,auto:true}));
const markers=traffic(stress,0).flatMap(f=>f.markers);
console.log({icons:markers.length,represented:sum(markers.map(m=>m.ships))});
