import {HUBS} from './traffic.js';
import {ROUTES} from './idle-engine.js';

export const eras=[
 [0,'Sol departures','Launch your first courier from Earth.'],
 [500,'Orbital docks','Earth adds an orbital freight terminal.'],
 [2000,'Sky City','A city of trade towers rises around Earth.'],
 [2500,'Star lanes','Powered lanes trace both directions of every active route.'],
 [3000,'Solar forge','Collector arrays surround the sun. The corona lights the dust belt.'],
 [3500,'Stellar capital','Earth becomes a golden citadel. The Earth exchange gains twin space elevators.'],
 [5000,'Dyson swarm','A second shell of collectors captures sunlight beyond the forge.'],
 [8000,'Stellar crown','A crown of luminous satellites encircles the capital.']
];
export function eraOf(total){return eras.findLastIndex(([threshold])=>total>=threshold)}
const tau=Math.PI*2;
function halo(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
}
function ring(c,r,stroke,width,start=0,end=tau){
 c.beginPath();c.arc(0,0,r,start,end);c.lineWidth=width;c.strokeStyle=stroke;c.stroke();
}

// The nebula and architecture are generated only on changes to the chart.
function forge(c,w,h,era,rand){
 c.save();
 c.globalCompositeOperation='lighter';
 for(let j=0;j<320;j++){
  const t=rand(),x=w*t,y=h*(.12+.78*t+.18*Math.sin(t*7)+(rand()-.5)*.54);
  halo(c,x,y,8+rand()*h*.22,j%3?'#6526a40e':'#dc348111');
 }
 for(let j=0;j<580;j++){
  const t=rand(),x=w*t,y=h*(.12+.78*t+.18*Math.sin(t*7)+(rand()-.5)*.56);
  c.fillStyle=j%3?'#efaeff80':'#868bff8a';
  c.fillRect(x,y,rand()*1.5,rand()*1.5);
 }
 c.restore();
 c.save();c.translate(-7,h/2);
 const size=Math.min(w/375,h/250);
 c.scale(size,size);
 halo(c,0,0,108,'#ff4400ec');
 for(let i=0;i<140;i++){
  const a=rand()*Math.PI-Math.PI/2;
  c.rotate(a);
  c.fillStyle=i%4?'#ff8b2759':'#fff69655';
  c.fillRect(30,-.5,7+rand()**3*29,.8+rand());
  c.rotate(-a);
 }
 const sun=c.createRadialGradient(0,0,3,0,0,37);
 sun.addColorStop(0,'#ff9625');sun.addColorStop(.8,'#ffcf40');sun.addColorStop(1,'#fffcad');
 c.fillStyle=sun;c.beginPath();c.arc(0,0,37,0,tau);c.fill();
 for(let i=0;i<350;i++){
  const x=rand()*36,y=rand()*72-36;
  if(x*x+y*y<1250){c.fillStyle=i%4?'#ff54063a':'#ffffa85e';c.fillRect(x,y,2,1.5)}
 }
 for(const r of era>=6?[48,60]:[48]){
  ring(c,r,'#ffd353',1);
  for(let i=-5;i<=5;i++){
   c.save();c.rotate(i*.26+(r===60?.13:0));
   c.fillStyle='#192137';c.fillRect(r-3,-5,7,10);
   c.fillStyle='#ffae3d';c.fillRect(r-3,-5,1.3,10);
   c.fillStyle='#9b91e8';c.fillRect(r,-4,2,3);c.fillRect(r,.5,2,3);
   c.restore();
  }
 }
 c.restore();
}
function capital(c,x,y,era,scale){
 if(!era)return;
 c.save();c.translate(x,y);c.scale(scale,scale);
 if(era===1){
  c.rotate(-.43);c.scale(1,.56);ring(c,18,'#8de6ff',1.8);
  c.setLineDash([6,7]);ring(c,18,'#efffff',4);c.restore();return;
 }
 const gold=era>=5,r=gold?23:18;
 halo(c,0,0,gold?67:44,gold?'#ffb024bd':'#46c9ff94');
 // Opposed space elevators leave the diagonal approaches to the docks open.
 for(const dir of [1,-1]){
  c.save();c.scale(1,dir);
  for(let k=-4;k<=4;k++){
   const height=[gold?77:49,39,47,28,21][Math.abs(k)]*(dir===1?.73:1);
   c.fillStyle='#061521';c.fillRect(k*5-3,0,6,height);
   c.fillStyle=gold?'#b76826':'#38778d';c.fillRect(k*5-2,0,4,height);
   c.fillStyle=gold?'#ffeaa1':'#9aefff';c.fillRect(k*5-2,0,1.4,height);
   for(let j=18;j<height;j+=4)c.fillRect(k*5,j,2,1.8);
   c.fillRect(k*5-.5,height,1,6);
   c.fillStyle='#fcffcf';c.fillRect(k*5-1,height+5,2,2);
  }
  if(gold){
   c.fillStyle='#ffbd48';c.fillRect(-14,dir===1?26:35,28,3);c.fillRect(-8,dir===1?38:51,16,2);
   halo(c,0,dir===1?61:83,12,'#fff78bce');
  }
  c.restore();
 }
 ring(c,r,'#0c1826',8);
 ring(c,r+3,gold?'#ffda7c':'#70ddff',1.4);
 ring(c,r-4,gold?'#fff5b4':'#abfcff',1.5);
 c.setLineDash([3,1.6]);ring(c,r,gold?'#ffac34':'#56aace',4);
 c.setLineDash([]);
 for(let k=0;k<8;k++){
  c.rotate(tau/8);c.fillStyle='#fffcc3';c.fillRect(r-3,-1.5,7,3);
 }
 if(era>=7){c.setLineDash([2,4]);ring(c,33,'#fff8c2',2)}
 c.restore();
}

function skyline(c,x,y,r,color,i,count,zoom){
 if(count<500)return;
 c.save();c.translate(x,y);
 const scale=zoom?1.32:1;
 c.scale(scale,scale);
 const R=r/scale;
 {
  // Build outwards, away from Earth and the moving convoys.
  c.rotate([Math.PI+.34,Math.PI-.34,-.38,.38,0][i]);
  for(let j=-4;j<=4;j++){
   const len=R+8+((j+5)*7+i*3)%10+(count>=1200?5:0);
   c.fillStyle='#0c1123';c.fillRect(R-3,j*4-2,len-R+4,4);
   c.fillStyle=color;c.fillRect(R-1,j*4-1,len-R+1,1);
   c.fillStyle='#a9c5eb';
   for(let p=R+2;p<len-1;p+=3)c.fillRect(p,j*4+.4,1.2,1.2);
   c.fillStyle='#ffda72';c.fillRect(len,j*4-1,2,2);
  }
 }
 c.restore();
}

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

// Project the routes as a fan. Leave the outside rail free for stationary
// labels and terminate ships at the edge of each port, clear of the planet.
const hubs=[[.131,.265],[.131,.735],[.62,.265],[.62,.735],[.88,.5]];
const earth=[.362,.5];
export function chartPoint(i,zoom=false){
 if(zoom)return i<0?[.15,.5]:[.85,.5];
 return i<0?earth:hubs[i];
}

function lane(w,h,i,zoom,radius,port){
 const [x,y]=chartPoint(-1,zoom),[u,v]=chartPoint(i,zoom);
 const dx=(u-x)*w,dy=(v-y)*h,length=Math.hypot(dx,dy);
 const a=Math.atan2(dy,dx),cs=Math.cos(a),sn=Math.sin(a);
 const start=port,end=radius+5;
 const span=length-start-end;
 const gap=zoom?h*.236:Math.min(14,span*.115);
 return (t,sign)=>{
  const along=start+span*t,across=sign*gap*Math.sin(Math.PI*t);
  return {x:x*w+cs*along-sn*across,y:y*h+sn*along+cs*across,
   angle:a+Math.atan2(sign*gap*Math.PI*Math.cos(t*Math.PI),span)+(sign<0?Math.PI:0)};
 };
}

function disc(c,x,y,r,color){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
}
function ellipse(c,x,y,r,color,ratio=1){
 c.beginPath();c.ellipse(x,y,r,r*ratio,0,0,Math.PI*2);c.strokeStyle=color;c.stroke();
}
function sky(c,w,h,zoom,era){
 const g=c.createRadialGradient(w*.35,h*.45,0,w*.35,h*.45,w*.72);
 g.addColorStop(0,'#112944');g.addColorStop(.58,'#09162b');g.addColorStop(1,'#040914');
 c.fillStyle=g;c.fillRect(0,0,w,h);
 // Stable chart stars. Repainting never changes their location.
 let seed=105;
 const rand=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let k=0;k<w*h/530;k++){
  const x=rand()*w,y=rand()*h;
  c.fillStyle=k%3?'#b9dfff66':'#e2cbff9c';
  c.fillRect(x,y,1,1);
  if(k%19===0){c.fillRect(x-1,y,3,.8);c.fillRect(x,y-1,.8,3)}
 }
 if(zoom)return;
 const x=-9,y=h*.5;
 for(const f of [.18,.36,.53,.74,.92])ellipse(c,x,y,f*w,'#6da4cc33',.78);
 for(let i=0;i<165;i++){
  const a=rand()*1.7-.85,r=(.76+rand()*.035)*w;
  disc(c,x+Math.cos(a)*r,y+Math.sin(a)*r*.78,rand()*1.25,'#868eb05c');
 }
 if(era>=4){forge(c,w,h,era,rand);return}
 const sun=c.createRadialGradient(x,y,1,x,y,66);
 sun.addColorStop(0,'#fffada');sun.addColorStop(.32,'#ffb03d');sun.addColorStop(.35,'#eb6629aa');sun.addColorStop(1,'#ca491300');
 disc(c,x,y,66,sun);
}
function planet(c,x,y,r,color,i,level,count,close){
 c.save();c.translate(x,y);
 const scale=close?1.5:1;
 if(level>=2)ellipse(c,0,0,r+3,color+'65');
 const g=c.createRadialGradient(-r*.45,-r*.55,0,0,0,r*1.1);
 g.addColorStop(0,'#fffcdd');g.addColorStop(.34,color);g.addColorStop(.76,color+'ab');g.addColorStop(1,'#040e22');
 disc(c,0,0,r,g);
 c.save();c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.clip();c.rotate(-.27);
 if(i===-1){
  for(const [a,b,size] of [[-.55,-.4,.4],[-.26,-.04,.28],[.52,-.6,.33],[.35,.02,.22],[.2,.36,.28]])
   disc(c,r*a,r*b,size*r,'#81e1b5b3');
 }else if(i===4||i===1){
  for(const j of [-.65,-.4,.15,.4]){
   c.fillStyle=j>0?'#47224466':'#fff4c658';
   c.fillRect(-r,r*j,r*2,r*.16);
  }
 }else{
  for(const [a,b,size] of [[-.4,-.33,.24],[.24,.23,.33],[.52,-.45,.12],[-.4,.58,.11]])
   disc(c,r*a,r*b,size*r,'#10203852');
 }
 c.restore();
 if(level>=3||i===4){
  c.rotate(-.38);
  const reach=r+4*scale;
  c.lineWidth=1.5;ellipse(c,0,0,reach,color,.48);
  if(level>=5)ellipse(c,0,0,reach+3*scale,color+'9b',.72);
  for(let j=0;j<(level>=6?12:level);j++){
   const a=2*Math.PI*j/(level>=6?12:level),bx=reach*Math.cos(a),by=reach*.48*Math.sin(a);
   c.fillStyle='#061325';c.fillRect(bx-2.5,by-2,5,4);
   c.fillStyle=j%2?color:'#d2e7fa';c.fillRect(bx-1.6,by-1.2,3.2,2.4);
   if(level>=6&&j%3===0){
    c.fillStyle=color;c.fillRect(bx-1,by-7*scale,2,7*scale);
    disc(c,bx,by-7*scale,1.3,'#ffcf64');
   }
  }
  if(level===6){
   // Paired industrial solar wings form a different silhouette from the yard rings.
   for(const side of [-1,1]){
    c.save();c.scale(side*scale,scale);
    const start=r/scale+1;
    c.fillStyle='#afc4ce';c.fillRect(start,0,10,1);
    c.fillStyle='#11233b';c.fillRect(start+4,-6,9,13);
    for(let row=0;row<3;row++){
     for(let col=0;col<2;col++){
      c.fillStyle=row===0?color:'#7589ac';
      c.fillRect(start+4.5+col*4,-5.5+row*4,3.4,3.2);
     }
    }
    c.restore();
   }
  }
  if(level>=7){
   c.lineWidth=2.2*scale;ellipse(c,0,0,reach+6*scale,color,.78);
   const ports=Math.floor(count/200);
   for(let j=0;j<ports;j++){
    const a=2*Math.PI*j/ports;
    disc(c,(reach+9*scale)*Math.cos(a),(reach+9*scale)*.78*Math.sin(a),1.6,'#ffe58f');
   }
  }
 }
 c.restore();
}

// One silhouette per wave on small screens. In close-up, the smaller
// escorts represent the remaining groups in that wave.
function vessel(c,q,m,level,color,zoom,small){
 const lead=m.index===0,freighter=lead&&level>=3;
 const size=(zoom?1.32:small?.69:.96)*(lead?1:.64);
 c.save();c.translate(q.x,q.y);c.rotate(q.angle);
 if(!lead){
  const rank=Math.ceil(m.index/2);
  c.translate(-rank*(zoom?6:3),(m.index%2?1:-1)*rank*(zoom?7:4));
 }
 c.scale(size,size);
 c.fillStyle=color+'80';c.fillRect(-10,-.75,6,1.5);
 c.fillStyle=color;
 c.beginPath();c.moveTo(6,0);c.lineTo(1,-2.5);c.lineTo(-5,-3);c.lineTo(-3,0);c.lineTo(-5,3);c.lineTo(1,2.5);c.closePath();c.fill();
 if(freighter){
  c.fillRect(-4,-2.5,7,5);
  if(level>=5){
   c.fillRect(-5,-4,4,8);
   c.fillStyle='#08182a';c.fillRect(-4,-3,2,6);
  }
 }
 c.fillStyle='#f6ffff';c.fillRect(1,-.8,2,1.6);
 if(m.phase>=.48&&m.phase<.97){
  c.fillStyle='#ffcb48';c.fillRect(-3,-1.5,3,3);
 }
 c.restore();
}

let backdrop;
export function paintSystem(canvas,flights,selected,zoom,pulses){
 const w=canvas.clientWidth,h=canvas.clientHeight;
 if(!w||!h)return;
 const d=Math.min(devicePixelRatio||1,2);
 if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
  canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
 }
 const c=canvas.getContext('2d');
 c.setTransform(d,0,0,d,0,0);
 const visible=flights.filter(f=>!zoom||f.route===selected);
 const era=eraOf(flights.reduce((sum,f)=>sum+f.count,0));
 const scale=Math.min(1.35,w/360,h/245);
 const port=zoom?23:era>=5?30*scale:era>=2?25*scale:era?20:15;
 const key=[w,h,d,era,zoom,selected,...visible.map(f=>f.active?f.count:-f.count)].join('/');
 const [ex,ey]=chartPoint(-1,zoom).map((a,j)=>a*(j?h:w));
 if(backdrop?.key!==key){
  const bg=document.createElement('canvas');
  bg.width=canvas.width;bg.height=canvas.height;
  const b=bg.getContext('2d');
  b.setTransform(d,0,0,d,0,0);
  sky(b,w,h,zoom,era);
  if(!zoom)capital(b,ex,ey,era,scale);
  const paths=[];
  for(const f of visible){
   const i=f.route,color=ROUTES[i].color,level=tier(f.count);
   const [x,y]=chartPoint(i,zoom).map((a,j)=>a*(j?h:w));
   const r=(zoom?12:5)+level*(zoom?1.6:1);
   const radius=r+(level>=7?11:level===6?12:level===5?7:4)*(zoom?1.5:1);
   const path=lane(w,h,i,zoom,radius,port);
   paths[i]=path;
   b.globalAlpha=f.active?(i===selected?.82:.52):.23;
   b.strokeStyle=color;b.setLineDash(f.count<50?[3,4]:[]);
   for(const sign of [-1,1]){
    b.beginPath();
    for(let j=0;j<=40;j++){
     const q=path(j/40,sign);b.lineTo(q.x,q.y);
    }
    if(era>=3&&f.active){
     b.save();
     b.globalAlpha=.6;b.strokeStyle='#071027';b.lineWidth=8;b.stroke();
     b.strokeStyle=color;b.globalAlpha=.18;b.lineWidth=6;b.stroke();
     b.globalAlpha=.34;b.lineWidth=3;b.stroke();
     b.globalAlpha=.86;b.lineWidth=1;b.stroke();
     b.restore();
    }else b.stroke();
   }
   b.setLineDash([]);b.globalAlpha=1;
   if(i===selected&&!zoom){
    b.setLineDash([6,6]);ellipse(b,x,y,radius+4,color+'a0');b.setLineDash([]);
   }
   if(level>=6)halo(b,x,y,r*3.2,color+'77');
   skyline(b,x,y,r,color,i,f.count,zoom);
   planet(b,x,y,r,color,i,level,f.count,zoom);
  }
  planet(b,ex,ey,zoom?18:era>=5?17*scale:era>=2?13*scale:11,'#5bbfff',-1,0,0,zoom);
  function label(x,y,str,color){
   b.font='bold '+(w<500?11:13)+'px monospace';b.textAlign='center';
   b.lineJoin='round';b.lineWidth=3;b.strokeStyle='#07111c';b.strokeText(str,x,y);b.lineWidth=1;b.fillStyle=color;b.fillText(str,x,y);
  }
  label(ex,ey+(zoom?37:era>=2?0:30),'EARTH',era>=5?'#fff5b4':'#b6ddff');
  if(zoom){
   label(w/2,19,ROUTES[selected].cargo.toUpperCase(),ROUTES[selected].color);
   label(w*.85,h*.5+58,HUBS[selected].name,ROUTES[selected].color);
   label(w/2,h-12,'← LOADED     EMPTY →','#ffdd8e');
  }
  backdrop={key,bg,paths};
 }
 c.drawImage(backdrop.bg,0,0,w,h);
 for(const f of visible){
  if(!f.active)continue;
  const i=f.route,color=ROUTES[i].color,level=tier(f.count),path=backdrop.paths[i];
  const short=!zoom&&w<540;
  if(!zoom&&era>=5){
   // Directional beacons on the powered lanes, driven by route phase.
   for(const sign of [-1,1]){
    const q=path(sign===1?f.progress:1-f.progress,sign);
    disc(c,q.x,q.y,2.6,color+'70');disc(c,q.x,q.y,1.3,'#ffffff');
   }
  }
  if(pulses&&pulses[i]){
   const age=(performance.now()-pulses[i])/440;
   if(age<1){
    const q=path(0,-1);
    c.globalAlpha=(1-age)*.7;ellipse(c,q.x,q.y,2+age*7,color);c.globalAlpha=1;
   }
  }
  for(const m of f.markers){
   if(m.index>=(zoom?5:short&&f.waves>=4?1:3))continue;
   const p=m.phase;
   if(loading(p)||p>=.93){
    if(m.index)continue;
    const atHub=loading(p),q=path(atHub?1:0,atHub?1:-1);
    const shift=atHub?(.53-p)/.1:(p-.93)/.07;
    c.fillStyle='#ffcc5d';
    c.fillRect(q.x-2,q.y-2,4,4);
    c.fillRect(q.x-1.5,q.y-2-shift*9,3,3);
    continue;
   }
   const q=p<.43?path(p/.43,1):path((.93-p)/.4,-1);
   vessel(c,q,m,level,color,zoom,short);
  }
 }
}
