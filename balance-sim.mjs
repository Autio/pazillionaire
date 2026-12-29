import * as E from './idle-engine.js';

function reinvest(s){
 E.CONTRACTS.forEach((_,i)=>E.claim(s,i));
 s.routes.forEach((r,i)=>{if(r.count)E.automate(s,i)});
 for(let i=1;i<5;i++)if(!s.routes[i].count&&E.unlocked(s,i))E.buy(s,i);
 for(const r of E.RESEARCH)if(r.id!=='dispatch'&&E.researchCost(s,r.id)<s.cash*.3)E.research(s,r.id);
 for(let i=4;i>=0;i--)if(E.unlocked(s,i)&&s.routes[i].count&&E.buyCost(s,i)<s.cash*.3)E.buy(s,i);
 s.routes.forEach((_,i)=>E.launch(s,i));
}

// Deterministic player model: active for the first ninety seconds, then a brief visit each minute.
function simulate(withFreight){
 const s=E.fresh(0),milestones={},records=[];
 const dispatch=withFreight?E.dispatchFleet:E.dispatch;
 let shortOrders=0,bulkOrders=0,bonusCredits=0;
 for(let sec=1;sec<=8*3600;sec++){
  const {freight}=E.advance(s,sec*1000);
  if(freight){
   if(freight.goal===3)shortOrders++;
   else bulkOrders++;
   bonusCredits+=freight.credits;
  }
  const active=sec<=90;
  if(active){dispatch(s);dispatch(s)}
  if(active||sec%60===0){
   reinvest(s);
   if(withFreight&&!s.job){
    const route=Math.max(0,s.routes.findLastIndex(r=>r.auto));
    E.book(s,route,active?3:12);
   }
  }
  s.routes.forEach((r,i)=>{if(r.auto&&milestones[E.ROUTES[i].id]===undefined)milestones[E.ROUTES[i].id]=sec});
  if([60,300,900,1800,3600].includes(sec))records.push({minutes:sec/60,earned:Math.round(s.earned),income:Math.round(E.rate(s)),fleet:s.routes.map(r=>r.count)});
  if(E.canPrestige(s)){milestones.firstPrestige=sec;break}
 }
 if(!milestones.luna||milestones.luna>120||!milestones.firstPrestige||milestones.firstPrestige>8*3600)process.exitCode=1;
 const result={autopilotAtSeconds:milestones,snapshots:records};
 if(withFreight)Object.assign(result,{shortOrders,bulkOrders,bonusCredits:Math.round(bonusCredits)});
 return result;
}

const baseline=simulate(false),freight=simulate(true);
console.log(JSON.stringify({...baseline,freight},null,2));

