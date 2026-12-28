import {HUBS,MARKET,routePoint} from './traffic.js';
import {ROUTES} from './idle-engine.js';

const levels=[1,10,25,50,100,250,1000];
const names=['Unbuilt','Couriers','Squadron','Escort fleet','Trade lane','Orbital yard','Foundry','Ringworld'];
const tier=n=>levels.filter(x=>n>=x).length;
export const stage=n=>names[tier(n)];
const loading=p=>p>=.43&&p<=.53;
export function dockState(f){
 let load=0,unload=0;
 for(const m of f.markers){
  if(loading(m.phase))load+=m.ships;
  if(m.phase>=.93)unload+=m.ships;
 }
 return [load&&load+' loading',unload&&unload+' unloading'].filter(Boolean).join(' · ')||'In transit';
}
export function position(i,p,zoom){
 const t=Math.max(0,Math.min(1,p<.53?p/.43:(.93-p)/.4));
 const sign=p<.53?1:-1;
 const q=zoom?{x:105+690*t,y:165,dx:690,dy:0}:routePoint(i,t);
 const angle=Math.atan2(q.dy,q.dx),gap=Math.sin(t*Math.PI)*(zoom?72:10)*sign;
 return {x:q.x-Math.sin(angle)*gap,y:q.y+Math.cos(angle)*gap,angle:angle+(sign<0?Math.PI:0)};
}
export function paintSystem(canvas,flights,selected,zoom,pulses){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,2);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 }
 const c=canvas.getContext('2d'),sx=w/900,sy=h/330;
 c.setTransform(d,0,0,d,0,0);
 c.clearRect(0,0,w,h);
 function disc(x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
 }
 function orbit(x,y,r,color,ratio=1){
  c.beginPath();c.ellipse(x,y,r,r*ratio,0,0,Math.PI*2);c.strokeStyle=color;c.stroke();
 }
 function label(x,y,str,color){
  c.font='bold '+(w<500?10:12)+'px monospace';c.textAlign='center';
  c.lineWidth=3;c.strokeStyle='#07111c';c.strokeText(str,x,y);c.lineWidth=1;c.fillStyle=color;c.fillText(str,x,y);
 }
 function planet(x,y,r,color,n){
  const level=tier(n);
  const g=c.createRadialGradient(x-r*.4,y-r*.5,0,x,y,r);
  g.addColorStop(0,'#fffada');g.addColorStop(.4,color);g.addColorStop(1,'#101427');
  disc(x,y,r,g);
  if(level>=2)orbit(x,y,r+3,color+'80');
  if(level>=3){
   c.save();c.translate(x,y);c.rotate(-.43);
   orbit(0,0,r+6,color,.45);
   if(level>=5)orbit(0,0,r+10,color,.57);
   const blocks=level>=7?32:level>=6?16:level>=5?8:level;
   for(let j=0;j<blocks;j++){
    const a=2*Math.PI*j/blocks,bx=(r+6)*Math.cos(a),by=(r+6)*.45*Math.sin(a);
    c.fillStyle=j%3?'#71869b':color;c.fillRect(bx-2,by-2,4,4);
    if(level>=6&&j%3===0){c.fillRect(bx-1,by-9,2,9);disc(bx,by-9,1,'#ffd680')}
   }
   if(level>=7){
    c.lineWidth=3;orbit(0,0,r+13,color,.74);
    const ports=Math.floor(n/500);
    for(let k=0;k<ports;k++){
     const a=2*Math.PI*k/ports;
     disc((r+17)*Math.cos(a),(r+17)*.8*Math.sin(a),2,'#ffecab');
    }
   }
   c.restore();
  }
 }
 if(!zoom){
  for(const hub of HUBS)orbit(86*sx,190*sy,Math.hypot((hub.x-86)*sx,(hub.y-190)*sy*2),'#213241',.5);
  c.shadowBlur=18;c.shadowColor='#ff882a';disc(86*sx,190*sy,Math.min(w*.034,19),'#ffbc51');c.shadowBlur=0;
 }
 const earth=zoom?{x:105,y:165}:MARKET;
 const visible=flights.filter(f=>!zoom||f.route===selected);
 for(const f of visible){
  const i=f.route,color=ROUTES[i].color;
  c.globalAlpha=f.active?(i===selected?.65:.35):.13;
  c.strokeStyle=color;c.setLineDash(f.count<50?[3,4]:[]);
  for(const leg of [0,1]){
   c.beginPath();
   for(let j=0;j<=40;j++){
    const q=position(i,leg?.53+.4*j/40:.43*j/40,zoom);
    c.lineTo(q.x*sx,q.y*sy);
   }
   c.stroke();
  }
  c.setLineDash([]);c.globalAlpha=1;
 }
 planet(earth.x*sx,earth.y*sy,zoom?17:8,'#62b9ff',0);
 label(earth.x*sx,earth.y*sy+(zoom?36:24),'EARTH','#a9ceec');
 for(const f of visible){
  const i=f.route,color=ROUTES[i].color,level=tier(f.count);
  const hub=zoom?{x:795,y:165}:HUBS[i],x=hub.x*sx,y=hub.y*sy;
  const radius=(zoom?13:4)+level*(zoom?2:1.15);
  planet(x,y,radius,color,f.count);
  if(pulses&&pulses[i]){
   const age=(performance.now()-pulses[i])/440;
   if(age<1){c.globalAlpha=1-age;orbit(earth.x*sx,earth.y*sy,10+age*21,color);c.globalAlpha=1}
  }
  for(const m of f.markers){
   const q=position(i,m.phase,zoom),lead=!m.index,capital=lead&&level>=5;
   const scale=(zoom?1.6:w<500?.62:.95)*(capital?1.55:lead&&level>=3?1.25:.85);
   c.save();c.translate(q.x*sx,q.y*sy);c.rotate(Math.atan2(Math.sin(q.angle)*sy,Math.cos(q.angle)*sx));
   c.translate(-Math.floor(m.index/4)*(zoom?12:5),((m.index%4)-(Math.min(4,m.slots)-1)/2)*(zoom?9:4));
   c.scale(scale,scale);
   const docked=loading(m.phase)||m.phase>=.93;
   if(!docked){c.fillStyle=color+'88';c.fillRect(-10,-.8,7,1.6)}
   c.fillStyle=color;
   if(lead&&level>=3){
    c.fillRect(-5,-2,10,4);c.fillRect(4,-1,3,2);
    if(capital){c.fillRect(-4,-4,6,8);c.fillStyle='#19273b';c.fillRect(-3,-3,4,6)}
   }else{
    c.beginPath();c.moveTo(5,0);c.lineTo(-4,-2.6);c.lineTo(-2,0);c.lineTo(-4,2.6);c.fill();
   }
   if(m.phase>=.48&&m.phase<.97||docked){
    c.fillStyle='#ffe38a';
    const offset=loading(m.phase)?(.53-m.phase)*95:m.phase>=.93?(m.phase-.93)*140:0;
    c.fillRect(-1,-1.5-offset,3,3);
   }
   c.restore();
  }
  const ty=y+(hub.y>210?-radius-11:radius+18);
  label(Math.min(w-32,x),ty,HUBS[i].name,color);
  if(zoom){
   label(w/2,24,ROUTES[i].cargo.toUpperCase(),color);
   label(w/2,h-12,'← LOADED     EMPTY →','#bdced9');
  }
 }
}
