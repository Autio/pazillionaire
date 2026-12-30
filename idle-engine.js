import {BUSINESSES} from './flavor.js';
// All economy mutations live here. The browser is only a view of this state.
export const SAVE_KEY = 'pazillionaire.idle.v1';
export const ROUTES = [
  { id:'luna', name:'Lunar couriers', place:'LUNA GATEWAY', cargo:'Water ice', glyph:'◈', color:'#c3f58a', base:12, income:.3, time:3, manager:120, unlock:0 },
  { id:'mars', name:'Martian chipworks', place:'MARS HABITATS', cargo:'Microprocessors', glyph:'▦', color:'#ffab89', base:180, income:2.7, time:6, manager:1400, unlock:600 },
  { id:'ceres', name:'Belt extractors', place:'CERES STATION', cargo:'Rare metals', glyph:'⬡', color:'#dcc0ff', base:2400, income:18.6, time:10, manager:18000, unlock:8000 },
  { id:'psyche', name:'Psyche foundries', place:'PSYCHE 16', cargo:'Compute cores', glyph:'❖', color:'#8edee7', base:35000, income:144, time:15, manager:210000, unlock:100000 },
  { id:'titan', name:'Titan refineries', place:'SATURN ORBIT', cargo:'Hydrocarbons', glyph:'◉', color:'#ffcf78', base:500000, income:1020, time:20, manager:2400000, unlock:1400000 },
].map(route=>({...route,...BUSINESSES[route.id]}));
export const MILESTONES = [10,25,50,100,200,400];
export const RESEARCH = [
 {id:'logistics',name:'Weaponized paperwork',description:'All fleet income ×2 per level.',base:600,growth:9,max:8,glyph:'↗'},
 {id:'dispatch',name:'Aggressive doorbells',description:'+25% manual dispatch income per level.',base:250,growth:7,max:8,glyph:'ϟ'},
 {id:'engines',name:'Questionable physics',description:'Delivery cycles 15% faster per level.',base:3000,growth:10,max:5,glyph:'»'},
];
export const LEGACY = [
 {id:'trade',name:'Offshore wormholes',description:'+25% fleet income per level.',base:1,max:20,glyph:'↗'},
 {id:'offline',name:'Union-approved naps',description:'+2 hours offline earnings per level.',base:1,max:8,glyph:'◷'},
 {id:'seed',name:'Suspicious inheritance',description:'Start each empire with 10× more credits per level.',base:2,max:5,glyph:'✧'},
];
export const CONTRACTS = [
 {name:'Cheese me, please',detail:'Make 5 manual dispatches.',type:'taps',target:5,reward:25},
 {name:'Ten ships. One parking space.',detail:'Own 10 Mooncheese Express ships.',type:'luna',target:10,reward:80},
 {name:'Management by blinking',detail:'Automate your first route.',type:'managers',target:1,reward:100},
 {name:'Toast of the red planet',detail:'Open Mars Needs Toasters.',type:'mars',target:1,reward:300},
 {name:'Your accountant made a noise',detail:'Earn 10,000 credits this empire.',type:'earned',target:10000,reward:1000},
 {name:'A perfectly legal snack ring',detail:'Open the Ceres Snack Cartel.',type:'ceres',target:1,reward:3000},
 {name:'Middle management multiplies',detail:'Automate 3 trade routes.',type:'managers',target:3,reward:10000},
 {name:'A very predictable purchase',detail:'Open Psychic & Sons.',type:'psyche',target:1,reward:30000},
 {name:'Six zeroes. No supervision.',detail:'Earn 1 million credits this empire.',type:'earned',target:1000000,reward:100000},
 {name:'Who bottled that?',detail:'Open Titan Gas & Giggles.',type:'titan',target:1,reward:250000},
 {name:'The staff runs the asylum',detail:'Automate every trade route.',type:'managers',target:5,reward:500000},
 {name:'Too big to explain',detail:'Earn 100 million credits this empire.',type:'earned',target:100000000,reward:2000000},
];
export const FACTIONS = [
 {id:'logistics',name:'BezosPrime',description:'Fleet purchases cost 10% less.',glyph:'▦'},
 {id:'speculator',name:'NeuralMusk',description:'Manual dispatches earn 50% more.',glyph:'ϟ'},
 {id:'banker',name:'ThielMind',description:'All fleet income is 20% higher.',glyph:'◈'},
 {id:'data',name:'ZuckBot',description:'Offline earnings last 2 hours longer.',glyph:'◎'},
];
const limit = 1e100;
const integer = (v,min,max) => Number.isInteger(v)&&v>=min&&v<=max;
export function fresh(now=Date.now(),previous=null){
 const legacy=previous?{...previous.legacy}:{trade:0,offline:0,seed:0};
 return {version:2,cash:30*10**legacy.seed,earned:0,lifetime:previous?.lifetime??0,taps:0,started:now,lastSeen:now,
 routes:ROUTES.map((_,i)=>({count:i===0?1:0,auto:false,progress:0,running:false})),research:{logistics:0,dispatch:0,engines:0},legacy,
 stars:previous?.stars??0,totalStars:previous?.totalStars??0,prestiges:previous?.prestiges??0,claimed:[],faction:previous?.faction??'logistics',
 boostUntil:0,boostReadyAt:0,onboarded:previous?.onboarded??false,settings:{haptics:true,reducedMotion:false,...previous?.settings}};
}
export function validateSave(s){
 if(!s||s.version!==2||!['cash','earned','lifetime','started','lastSeen','stars','totalStars','prestiges','taps','boostUntil','boostReadyAt'].every(k=>Number.isFinite(s[k])&&s[k]>=0&&s[k]<=limit))return false;
 if(s.job!=null && (!integer(s.job.route,0,4)||![3,12].includes(s.job.goal)||!integer(s.job.left,1,s.job.goal)||!Number.isFinite(s.job.reward)||s.job.reward<0||s.job.reward>limit))return false;
 if(!FACTIONS.some(f=>f.id===s.faction)||!Array.isArray(s.routes)||s.routes.length!==5||!s.routes.every(r=>integer(r.count,0,10000)&&typeof r.auto==='boolean'&&typeof r.running==='boolean'&&Number.isFinite(r.progress)&&r.progress>=0&&r.progress<1))return false;
 if(!RESEARCH.every(r=>integer(s.research?.[r.id],0,r.max))||!LEGACY.every(r=>integer(s.legacy?.[r.id],0,r.max)))return false;
 if(!Array.isArray(s.claimed)||s.claimed.some(n=>!integer(n,0,CONTRACTS.length-1))||new Set(s.claimed).size!==s.claimed.length)return false;
 return typeof s.onboarded==='boolean'&&typeof s.settings?.haptics==='boolean'&&typeof s.settings?.reducedMotion==='boolean'&&s.totalStars>=s.stars&&Number.isInteger(s.stars)&&Number.isInteger(s.totalStars);
}
export function milestone(count){return 2**MILESTONES.filter(n=>count>=n).length}
export function multiplier(s){return 2**s.research.logistics*(1+s.totalStars*.1)*(1+s.legacy.trade*.25)*(s.faction==='banker'?1.2:1)}
export function duration(s,i){return ROUTES[i].time*.85**s.research.engines}
export function payout(s,i){return ROUTES[i].income*s.routes[i].count*milestone(s.routes[i].count)*multiplier(s)*ROUTES[i].time}
export function rate(s){return s.routes.reduce((n,r,i)=>n+(r.auto?payout(s,i)/duration(s,i):0),0)}
export function dispatchValue(s){return Math.max(4,rate(s)*.2)*(1+s.research.dispatch*.25)*(s.faction==='speculator'?1.5:1)}
export function grant(s,amount){if(!Number.isFinite(amount)||amount<0)return;s.cash=Math.min(limit,s.cash+amount);s.earned=Math.min(limit,s.earned+amount);s.lifetime=Math.min(limit,s.lifetime+amount)}
export function dispatch(s){const value=dispatchValue(s);grant(s,value);s.taps++;return value}
export function unlocked(s,i){return s.earned>=ROUTES[i].unlock||s.routes[i].count>0}
export function buyCost(s,i,amount=1){if(!integer(amount,1,10000))return Infinity;const r=ROUTES[i],count=s.routes[i].count;// Orbital yards mass-produce hulls after the first hundred.
 const early=Math.min(amount,Math.max(0,100-count));
 const initial=early?1.115**count*(1.115**early-1)/.115:0;
 const late=amount-early;
 const yard=late?1.115**100*1.009**Math.max(0,count-100)*(1.009**late-1)/.009:0;
 return Math.ceil(r.base*(s.faction==='logistics'?.9:1)*(initial+yard));
}
export function affordable(s,i){let low=0,high=Math.min(1000,10000-s.routes[i].count);while(low<high){const mid=Math.ceil((low+high)/2);if(buyCost(s,i,mid)<=s.cash)low=mid;else high=mid-1}return low}
export function buy(s,i,amount=1){if(!integer(i,0,4)||!integer(amount,1,1000)||s.routes[i].count+amount>10000||!unlocked(s,i))return false;const cost=buyCost(s,i,amount);if(cost>s.cash)return false;s.cash-=cost;s.routes[i].count+=amount;return true}
export function automate(s,i){if(!integer(i,0,4)||!s.routes[i].count||s.routes[i].auto||s.cash<ROUTES[i].manager)return false;s.cash-=ROUTES[i].manager;s.routes[i].auto=true;s.routes[i].running=true;return true}
export function launch(s,i){if(!integer(i,0,4)||!s.routes[i].count||s.routes[i].auto||s.routes[i].running)return false;s.routes[i].running=true;return true}
export function researchCost(s,id){const r=RESEARCH.find(r=>r.id===id);return r?Math.ceil(r.base*r.growth**s.research[id]):Infinity}
export function research(s,id){const r=RESEARCH.find(r=>r.id===id);if(!r||s.research[id]>=r.max||s.cash<researchCost(s,id))return false;s.cash-=researchCost(s,id);s.research[id]++;return true}
export function offlineCap(s){return (4+s.legacy.offline*2+(s.faction==='data'?2:0))*3600}
export function advance(s,now=Date.now()){
 if(!Number.isFinite(now)||now<=s.lastSeen)return {seconds:0,earned:0,capped:false,deliveries:[]};
 const raw=(now-s.lastSeen)/1000,seconds=Math.min(raw,offlineCap(s)),end=s.lastSeen+seconds*1000;
 const boostSeconds=Math.max(0,(Math.min(end,s.boostUntil)-s.lastSeen)/1000);const effective=seconds+boostSeconds*2;
 const before=s.cash,deliveries=[];let freight=null;
 s.routes.forEach((r,i)=>{if(!r.count||!r.running)return;const progress=r.progress+effective/duration(s,i);const cycles=Math.floor(progress+1e-10);const settled=r.auto?cycles:Math.min(1,cycles);
 const waves=waveCount(r);
 let loads=0,arrivals=0;
 for(let k=0;k<waves;k++){
  const phase=k/waves;
  const trips=r.auto?Math.floor(progress+phase+1e-10)-Math.floor(r.progress+phase+1e-10):settled;
  loads+=trips*waveSize(r,k);
  arrivals+=trips;
 }
 if(loads){
  const prior=s.cash;
  grant(s,payout(s,i)*loads/r.count);
  deliveries.push({route:i,cycles:settled,arrivals,ships:loads,credits:s.cash-prior,at:now});
 if(s.job?.route===i && (s.job.left-=settled)<=0){
  const cash=s.cash;
  grant(s,s.job.reward);
  freight={route:i,credits:s.cash-cash,goal:s.job.goal};
  s.job=null;
 }
 }if(r.auto)r.progress=Math.max(0,progress-cycles);else if(cycles>0){r.progress=0;r.running=false}else r.progress=progress});
 s.lastSeen=now;return {seconds,earned:s.cash-before,capped:raw>seconds,deliveries,...(freight?{freight}:{})};
}
export function boost(s,now=Date.now()){if(now<s.boostReadyAt)return false;advance(s,now);s.boostUntil=now+30000;s.boostReadyAt=now+300000;return true}
export function contractProgress(s,c){if(c.type==='taps')return s.taps;if(c.type==='earned')return s.earned;if(c.type==='managers')return s.routes.filter(r=>r.auto).length;return s.routes[ROUTES.findIndex(r=>r.id===c.type)].count}
export function claim(s,index){if(!integer(index,0,CONTRACTS.length-1)||s.claimed.includes(index)||contractProgress(s,CONTRACTS[index])<CONTRACTS[index].target)return false;s.claimed.push(index);grant(s,CONTRACTS[index].reward);return true}
export function prestigeGain(s){return Math.floor(Math.sqrt(s.earned/1000000))}
export function canPrestige(s){return s.earned>=100000000}
export function prestige(s,now=Date.now()){
 if(!canPrestige(s))return null;
 const gain=prestigeGain(s);
 // A clock rollback must not let the next empire earn time already settled.
 return fresh(Math.max(now,s.lastSeen),{...s,stars:s.stars+gain,totalStars:s.totalStars+gain,prestiges:s.prestiges+1});
}
export function legacyCost(s,id){const r=LEGACY.find(r=>r.id===id);return r?r.base*(s.legacy[id]+1):Infinity}
export function buyLegacy(s,id){const r=LEGACY.find(r=>r.id===id);if(!r||s.legacy[id]>=r.max||s.stars<legacyCost(s,id))return false;s.stars-=legacyCost(s,id);s.legacy[id]++;return true}


export function quote(s,i,goal){
 const base=Math.max(4,payout(s,i));
 return Math.min(limit,Math.ceil(base*(goal===3?1.5:8)));
}
export function book(s,i,goal){
 if(s.job||![3,12].includes(goal)||!integer(i,0,4)||!s.routes[i].count)return false;
 s.job={route:i,goal,left:goal,reward:quote(s,i,goal)};
 launch(s,i);
 return true;
}
export function dispatchFleet(s){
 s.routes.forEach((_,i)=>launch(s,i));
 return dispatch(s);
}

// One route cycle is one freight trip. Its waves settle independently.
export function waveCount(r){
 return !r.auto||r.count<10?1:r.count<25?2:r.count<50?4:r.count<100?8:12;
}
export function waveSize(r,k){
 const n=waveCount(r);
 return Math.floor(r.count/n)+Number(k<r.count%n);
}
export function nextWave(r){
 const n=waveCount(r);
 return (n-1-Math.floor(r.progress*n+1e-9)+n)%n;
}
