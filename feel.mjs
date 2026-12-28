import * as E from './idle-engine.js';
// Same spending policy and inputs across runs. Rewards are proxies for feedback, not enjoyment.
export function play(mode,interval=2){
 const s=E.fresh(0),events=[0],orders=[];
 let firstTrip,hire,taps=0;
 for(let sec=1;sec<=180;sec++){
  const result=E.advance(s,sec*1000);
  if(result.deliveries.length)firstTrip??=sec;
  if(result.freight){orders.push(sec);events.push(sec)}
  if((sec-1)%interval)continue;
  if(!s.routes[0].auto){(mode?E.dispatchFleet:E.dispatch)(s);taps++}
  E.CONTRACTS.forEach((_,i)=>{if(E.claim(s,i))events.push(sec)});
  if(E.automate(s,0)){hire=sec;events.push(sec)}
  if(s.routes[0].auto&&E.buy(s,0))events.push(sec);
  if(mode)E.book(s,0,mode);
 }
 events.push(180);
 return {interval,mode:mode||'original',firstTrip,hire,taps,orders:orders.length,longestGap:Math.max(...events.slice(1).map((v,i)=>v-events[i])),ships:s.routes[0].count};
}
console.table([2,5].flatMap(interval=>[0,3,12].map(mode=>play(mode,interval))));
