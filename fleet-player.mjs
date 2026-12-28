// Repeatable active opening followed by regular visits. Keep building after
// prestige becomes available so the same empire can reach late-game tiers.
import * as E from './idle-engine.js';

export function* play(visit=10){
 const s=E.fresh(0);
 let orders=0,loads=0,prestige=0;
 for(let sec=1;sec<=7200;sec++){
  const now=sec*1000,report=E.advance(s,now);
  for(const d of report.deliveries)loads+=d.ships;
  if(report.freight)orders++;
  if(sec<=90){E.dispatchFleet(s);E.dispatchFleet(s)}
  if(sec<=90||sec%visit===0){
   E.CONTRACTS.forEach((_,i)=>E.claim(s,i));
   s.routes.forEach((r,i)=>E.automate(s,i));
   for(let i=1;i<5;i++)if(!s.routes[i].count&&E.unlocked(s,i))E.buy(s,i);
   for(const r of E.RESEARCH)if(r.id!=='dispatch'&&E.researchCost(s,r.id)<s.cash*.3)E.research(s,r.id);
   for(let i=4;i>=0;i--)if(E.unlocked(s,i)&&s.routes[i].count&&E.buyCost(s,i)<s.cash*.3)E.buy(s,i);
   s.routes.forEach((_,i)=>E.launch(s,i));
   if(!s.job)E.book(s,Math.max(0,s.routes.findLastIndex(r=>r.auto)),sec<=90?3:12);
   if(s.routes[0].auto&&now>=s.boostReadyAt)E.boost(s,now);
  }
  const first=!prestige&&E.canPrestige(s);
  if(first)prestige=sec;
  if(sec>prestige&&prestige&&sec%visit===0){
   const budget=s.cash*.15;
   let qty=E.affordable(s,0);
   while(qty&&E.buyCost(s,0,qty)>budget)qty--;
   if(qty)E.buy(s,0,qty);
  }
  yield {s,sec,now,orders,loads,prestige,first};
 }
}
