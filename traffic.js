import {duration,payout,milestone,multiplier,ROUTES} from './idle-engine.js';

// A compressed solar-system logistics diagram, not an orbital physics simulation.
export const MARKET={x:235,y:192};
export const HUBS=[
 {x:286,y:100,name:'LUNA',subtitle:'Earth / Moon',radius:5},
 {x:405,y:263,name:'MARS',subtitle:'Inner system',radius:7},
 {x:548,y:74,name:'CERES',subtitle:'Main belt',radius:4},
 {x:687,y:233,name:'PSYCHE',subtitle:'Main belt',radius:5},
 {x:839,y:106,name:'TITAN',subtitle:'Saturn system',radius:7},
];
export function routePoint(i,t){const a=MARKET,b=HUBS[i],u=1-t,cx=(a.x+b.x)/2,cy=(a.y+b.y)/2+(i%2===0?-42:48);return {x:u*u*a.x+2*u*t*cx+t*t*b.x,y:u*u*a.y+2*u*t*cy+t*t*b.y,dx:2*u*(cx-a.x)+2*t*(b.x-cx),dy:2*u*(cy-a.y)+2*t*(b.y-cy)}}
export function predictedProgress(s,i,now){const r=s.routes[i];if(!r.running||!r.count)return r.progress;const elapsed=Math.max(0,Math.min(.3,(now-s.lastSeen)/1000)),extra=Math.max(0,Math.min(elapsed,(s.boostUntil-s.lastSeen)/1000))*2;const p=r.progress+(elapsed+extra)/duration(s,i);return r.auto?p%1:Math.min(.999999,p)}
export function traffic(s,now,maxMarkers=24){return s.routes.map((r,i)=>{const markers=r.running?Math.min(r.count,maxMarkers):0,p=predictedProgress(s,i,now);return {route:i,count:r.count,active:r.running&&r.count>0,progress:p,leg:p<.5?'OUTBOUND':'RETURNING',credits:payout(s,i),markers:Array.from({length:markers},(_,k)=>({ships:Math.floor(r.count/markers)+(k<r.count%markers?1:0),offset:k}))}})}
export function marginalRate(s,i,quantity){const r=s.routes[i],def=ROUTES[i],before=r.count*milestone(r.count),after=(r.count+quantity)*milestone(r.count+quantity);return (after-before)*def.income*def.time*multiplier(s)/duration(s,i)}

export function settlementEta(s,i,now){const work=(1-s.routes[i].progress)*duration(s,i),boost=Math.max(0,(s.boostUntil-now)/1000);return work<=boost*3?work/3:boost+work-boost*3}
