import * as E from './idle-engine.js';
import {traffic} from './traffic.js';
import assert from 'node:assert/strict';

const sum=a=>a.reduce((x,y)=>x+y,0);
for(const visit of [10,60]){
 const s=E.fresh(0),rows=[];
 let orders=0,loads=0,prestige=0,firstGroup=0,peak=0;
 for(let sec=1;sec<=7200;sec++){
  const now=sec*1000,report=E.advance(s,now);
  loads+=sum(report.deliveries.map(d=>d.ships));
  if(report.freight)orders++;
  if(sec<=90){E.dispatchFleet(s);E.dispatchFleet(s)}
  if(sec<=90||sec%visit===0){
   E.CONTRACTS.forEach((_,i)=>E.claim(s,i));
   s.routes.forEach((r,i)=>E.automate(s,i));
   for(let i=1;i<5;i++)if(!s.routes[i].count&&E.unlocked(s,i))E.buy(s,i);
   for(const r of E.RESEARCH)if(r.id!=='dispatch'&&E.researchCost(s,r.id)<s.cash*.3)E.research(s,r.id);
   for(let i=4;i>=0;i--)if(E.unlocked(s,i)&&s.routes[i].count&&E.buyCost(s,i)<s.cash*.3)E.buy(s,i);
   s.routes.forEach((_,i)=>E.launch(s,i));
   if(!s.job)E.book(s,s.routes.findLastIndex(r=>r.auto)===-1?0:s.routes.findLastIndex(r=>r.auto),sec<=90?3:12);
   if(s.routes[0].auto&&now>=s.boostReadyAt)E.boost(s,now);
  }
  const flights=traffic(s,now).filter(f=>f.active);
  for(const f of flights)assert.equal(sum(f.markers.map(m=>m.ships)),f.count);
  const ships=sum(flights.map(f=>f.count)),icons=sum(flights.map(f=>f.markers.length));
  if(icons<ships&&!firstGroup)firstGroup=sec;
  peak=Math.max(peak,icons);
  const first=!prestige&&E.canPrestige(s);
  if(first)prestige=sec;
  if(sec>prestige&&prestige&&sec%visit===0){
   const budget=s.cash*.15;
   let qty=E.affordable(s,0);
   while(qty&&E.buyCost(s,0,qty)>budget)qty--;
   if(qty)E.buy(s,0,qty);
  }
  if([300,1800,3600,7200].includes(sec)||first)rows.push({sec,fleet:flights.map(f=>f.count).join('/'),ships,icons});
 }
 console.log({visit,firstGroup,peak,orders,loads,prestige});
 console.table(rows);
 assert.ok(E.canPrestige(s));
}
const stress=E.fresh(0);
stress.routes.forEach(r=>Object.assign(r,{count:10000,running:true,auto:true}));
const markers=traffic(stress,0).flatMap(f=>f.markers);
console.log({icons:markers.length,represented:sum(markers.map(m=>m.ships))});
