import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from './idle-engine.js';
const automated=()=>{const s=E.fresh(0);s.cash=10000;E.automate(s,0);return s};
test('new empire has one courier, affordable growth, and no passive income until automated',()=>{const s=E.fresh(0);assert.equal(E.rate(s),0);assert.equal(E.buy(s,0),true);assert.equal(s.routes[0].count,2);assert.equal(E.buy(s,1),false);assert.equal(E.validateSave(s),true)});
test('bulk purchase uses geometric pricing without overdraft',()=>{const s=E.fresh(0);s.cash=10000;const n=E.affordable(s,0);assert.ok(E.buyCost(s,0,n)<=s.cash);assert.ok(E.buyCost(s,0,n+1)>s.cash);assert.ok(E.buy(s,0,n));assert.ok(s.cash>=0);assert.equal(E.buy(s,0,-1),false);assert.equal(E.buy(s,99,1),false)});
test('manual routes pay once while automated routes repeat',()=>{const manual=E.fresh(0);E.launch(manual,0);E.advance(manual,30000);assert.ok(Math.abs(manual.earned-.9)<1e-8);assert.equal(manual.routes[0].running,false);const auto=automated();E.advance(auto,30000);assert.ok(Math.abs(auto.earned-9)<1e-8)});
test('many small ticks and one offline tick give the same result including a boost boundary',()=>{const a=automated(),b=structuredClone(a);E.boost(a,0);E.boost(b,0);for(let t=200;t<=60000;t+=200)E.advance(a,t);E.advance(b,60000);assert.ok(Math.abs(a.earned-b.earned)<1e-6);assert.ok(Math.abs(a.routes[0].progress-b.routes[0].progress)<1e-6);assert.ok(Math.abs(b.earned-36)<1e-8)});
test('offline earnings cap once and cannot be collected twice',()=>{const s=automated();const result=E.advance(s,24*3600*1000);assert.equal(result.seconds,4*3600);assert.equal(result.capped,true);assert.ok(Math.abs(result.earned-4*3600*.3)<1e-8);assert.equal(E.advance(s,24*3600*1000).earned,0);assert.ok(Math.abs(E.advance(s,24*3600*1000+3000).earned-.9)<1e-8)});
test('clock rollback cannot mint credits or move the save timestamp backwards',()=>{const s=automated();E.advance(s,60000);const before=structuredClone(s);assert.equal(E.advance(s,1000).earned,0);assert.deepEqual(s,before)});
test('prestige during clock rollback cannot replay settled time for a new freight order',()=>{
 const s=E.fresh(0);
 E.grant(s,100000000);
 const second=E.prestige(s,1000);
 assert.equal(second.started,1000);
 assert.ok(E.buyLegacy(second,'seed')); // Enough starting cash to automate immediately next empire.
 E.grant(second,100000000);
 assert.ok(E.automate(second,0));
 E.advance(second,61000);
 assert.ok(E.book(second,0,12));

 E.advance(second,1000); // The clock moved back a minute before reincorporation.
 const third=E.prestige(second,1000);
 assert.ok(!third.job);
 assert.ok(E.automate(third,0));
 assert.ok(E.book(third,0,3));
 const loaded=JSON.parse(JSON.stringify(third));
 assert.ok(E.validateSave(loaded));
 assert.equal(E.advance(loaded,61000).earned,0);
 assert.deepEqual(loaded,third);
 assert.equal(loaded.started,61000);
 assert.equal(loaded.lastSeen,61000);
 assert.equal(E.advance(loaded,69999).freight,undefined);
 assert.equal(E.advance(loaded,70000).freight.credits,third.job.reward);
 assert.equal(E.advance(loaded,79000).freight,undefined);
});
test('boost cannot stack or be restarted before cooldown',()=>{const s=automated();assert.ok(E.boost(s,0));assert.equal(E.boost(s,1000),false);E.advance(s,30000);assert.ok(Math.abs(s.earned-27)<1e-8);E.advance(s,60000);assert.ok(Math.abs(s.earned-36)<1e-8);assert.ok(E.boost(s,300000))});
test('milestone and research bonuses multiply production',()=>{const s=automated();s.routes[0].count=10;assert.equal(E.rate(s),6);assert.ok(E.research(s,'logistics'));assert.equal(E.rate(s),12);assert.equal(E.milestone(25),4);assert.equal(E.milestone(50),8)});
test('speed research preserves per-delivery value and raises income rate',()=>{const s=automated(),before=E.payout(s,0);assert.ok(E.research(s,'engines'));assert.equal(E.payout(s,0),before);assert.ok(E.rate(s)>.3)});
test('contract reward requires its goal and can be claimed only once',()=>{const s=E.fresh(0);assert.equal(E.claim(s,0),false);for(let i=0;i<5;i++)E.dispatch(s);const before=s.cash;assert.ok(E.claim(s,0));assert.equal(s.cash,before+25);assert.equal(E.claim(s,0),false);assert.equal(E.claim(s,-1),false)});
test('prestige is locked early and retains only permanent progression',()=>{const s=E.fresh(0);assert.equal(E.prestige(s,10),null);s.earned=100000000;s.lifetime=200000000;s.research.logistics=3;s.routes[1].count=10;s.claimed=[0,1];s.legacy.seed=1;const n=E.prestige(s,100);assert.equal(n.stars,10);assert.equal(n.totalStars,10);assert.equal(n.prestiges,1);assert.equal(n.cash,300);assert.equal(n.earned,0);assert.equal(n.lifetime,200000000);assert.equal(n.routes[1].count,0);assert.equal(n.research.logistics,0);assert.deepEqual(n.claimed,[]);assert.ok(E.validateSave(n))});
test('spending cores never reduces the permanent earned-core multiplier',()=>{const s=E.fresh(0);s.stars=s.totalStars=3;const before=E.multiplier(s);assert.ok(E.buyLegacy(s,'offline'));assert.equal(s.stars,2);assert.equal(s.totalStars,3);assert.equal(E.multiplier(s),before);assert.equal(E.offlineCap(s),6*3600)});
test('faction advantages change the advertised economy values',()=>{const s=automated(),normal=E.rate(s);s.faction='banker';assert.ok(Math.abs(E.rate(s)-normal*1.2)<1e-8);s.faction='data';assert.equal(E.offlineCap(s),6*3600);s.faction='speculator';assert.equal(E.dispatchValue(s),6)});
test('corrupt and hostile save inputs are rejected',()=>{const good=E.fresh(0);for(const value of [null,{}, {...good,cash:-1},{...good,cash:Infinity},{...good,faction:'<script>'},{...good,routes:[]},{...good,claimed:[0,0]},{...good,research:{}},{...good,settings:null}])assert.equal(E.validateSave(value),false);assert.ok(E.validateSave(JSON.parse(JSON.stringify(good))))});
test('long-running accumulation remains serializable and finite',()=>{const s=automated();s.routes.forEach(r=>{r.count=400;r.auto=true;r.running=true});s.research={logistics:8,dispatch:8,engines:5};E.advance(s,1000*3600*24*365);assert.ok(Number.isFinite(s.cash));assert.ok(E.validateSave(JSON.parse(JSON.stringify(s))));assert.ok(E.dispatchValue(s)<E.rate(s))});


