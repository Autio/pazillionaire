import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,trade,market,travel,route,worth,check} from './engine.js';
test('buy and sell conserve net worth at fixed prices',()=>{const s=fresh(),before=worth(s);assert.ok(trade(s,0,10));assert.equal(s.cargo[0],10);assert.equal(worth(s),before);assert.ok(trade(s,0,-10));assert.equal(worth(s),before)});
test('invalid and unaffordable orders cannot change balance',()=>{const s=fresh(),before=structuredClone(s);assert.equal(trade(s,4,100),false);assert.equal(trade(s,0,-1),false);assert.equal(trade(s,0,151),false);assert.deepEqual(s,before)});
test('Titan transit accrues three cycles of debt and upkeep',()=>{const s=fresh(),fuel=route(s,4).fuel;assert.ok(travel(s,4,()=>.5));assert.equal(s.turn,4);assert.equal(s.cash,100000-fuel-1500);assert.equal(s.debt,Math.ceil(Math.ceil(Math.ceil(20000*1.035)*1.035)*1.035))});
test('compute cores replace cash upkeep',()=>{const s=fresh();s.cargo[3]=1;const cash=s.cash;travel(s,1,()=>.5);assert.equal(s.cargo[3],0);assert.equal(s.cash,cash-route(fresh(),1).fuel)});
test('turn limit and acquisition victory are enforced',()=>{const s=fresh();s.turn=99;travel(s,4,()=>.5);assert.equal(s.turn,100);assert.ok(s.over);const w=fresh();w.shares=[100,100,100];check(w);assert.match(w.over,/hegemony/)});
