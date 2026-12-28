'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const {Dive,CHARGE}=require('../03_reference/sim.js');
const {command}=require('../03_reference/pilot.js');
let count=0;
function test(name,fn){fn();count++;console.log('PASS',name);}
function world(){return new Dive(72531);}
function bullet(d,c,dy=0){d.shoot(d.ship.x+1,d.ship.y+dy,Math.PI,1,c);}
test('diagonal cap and bounds',()=>{
 const d=world(),x=d.ship.x,y=d.ship.y;d.step({x:1,y:1});assert(Math.abs(Math.hypot(d.ship.x-x,d.ship.y-y)-6.6)<.001);
 for(let i=0;i<100;i++)d.step({x:-1,y:-1});
 assert.equal(d.ship.x,32);assert.equal(d.ship.y,69);
});
test('focus and drag target',()=>{
 const d=world();d.step({x:1,slow:true});assert(Math.abs(d.ship.x-190.04)<.001);
 d.step({tx:192,ty:360});assert(Math.abs(d.ship.x-192)<.001);
});
test('matching shells charge shield without damage',()=>{
 const d=world();bullet(d,0);d.step();assert.equal(d.ship.charge,1);assert.equal(d.ship.health,5);
 assert.equal(d.bullets.length,0);assert.equal(d.stats.absorbed,1);
});
test('mismatched bullet hurts only core; cooldown prevents double hit',()=>{
 const d=world();for(let i=0;i<3;i++)bullet(d,1);d.step();assert.equal(d.ship.health,4);
 assert.equal(d.stats.hits,1);assert.equal(d.ship.guard,102);bullet(d,1);d.step();assert.equal(d.ship.health,4);
});
test('one graze per distinct projectile',()=>{
 const d=world();bullet(d,1,22);for(let i=0;i<15;i++)d.step();
 assert.equal(d.stats.grazed,1);assert.equal(d.ship.health,5);assert.equal(d.score,45);
});
test('flip before collision and debounce',()=>{
 const d=world();bullet(d,1);d.step({flip:true});assert.equal(d.ship.charge,1);d.step({flip:true});assert.equal(d.ship.c,1);
 for(let i=0;i<6;i++)d.step();d.step({flip:true});assert.equal(d.ship.c,0);
});
test('insufficient power does not consume charge',()=>{
 const d=world();bullet(d,0);d.step();d.step({burst:true});assert.equal(d.ship.charge,1);assert.equal(d.stats.pulses,0);
});
test('twelve absorbed, then clear and damage',()=>{
 const d=world();for(let i=0;i<CHARGE+5;i++)bullet(d,0);d.step();assert.equal(d.ship.charge,12);
 const foe=d.spawn('fan',600,333,1);bullet(d,1);d.step({burst:true});
 assert.equal(d.ship.charge,0);assert.equal(d.bullets.length,0);assert.equal(foe.hp,6);assert.equal(d.ship.health,5);assert.equal(d.stats.pulses,1);
});
test('neutral beam timing, both polarities vulnerable',()=>{
 for(const c of [0,1]){
  const d=world();d.beam(360,16,7,29);
  for(let i=0;i<15;i++)d.step({flip:c===1&&i===0});
  assert.equal(d.ship.health,5);d.step();assert.equal(d.ship.health,4);
  for(let i=0;i<10;i++)d.step();assert.equal(d.beams.length,0);
 }
});
test('exit beam by ordinary movement',()=>{
 const d=world();d.beam(360,30,19,35);for(let i=0;i<60;i++)d.step({y:i<15?-1:0});assert.equal(d.ship.health,5);
});
test('pause freezes all state even if input continues',()=>{
 const d=world();for(let i=0;i<369;i++)d.step();
 d.pause();const snap=JSON.stringify(d);for(let i=0;i<140;i++)d.step({x:1,flip:true,burst:true});
 assert.equal(JSON.stringify(d),snap); d.pause();d.step();assert.equal(d.tick,370);
});
test('stationary run loses; restart matches new game',()=>{
 const d=world();for(let n=0;n<10000&&d.mode==='play';n++)d.step();
 assert.equal(d.mode,'lost');assert.equal(d.ship.health,0);
 const dead=d.tick;d.step({flip:true,x:1});assert.equal(d.tick,dead);d.reset();assert.deepEqual(d,world());
});
test('full campaign input-only replay, phases, hitboxes and upper bound',()=>{
 const d=world(),echo=world(),phases=new Set(),moves=[];let maxN=0;
 for(let i=0;i<12000&&d.mode==='play';i++){
  const k=command(d);
  assert(Object.keys(k).every(a=>['x','y','flip','burst'].includes(a)));
  moves.push(k);d.step(k);
  phases.add(d.stats.bossPhase);maxN=Math.max(maxN,d.bullets.length);
  assert(d.ship.health>=0&&d.ship.health<=5&&d.ship.charge<=CHARGE);
  for(const b of d.bullets)assert(Number.isFinite(b.x+b.y));
 }
 for(const m of moves)echo.step(m);
 assert.equal(d.mode,'won');assert.deepEqual([...phases],[0,1,2,3]);assert.equal(d.boss,null);
 assert(maxN>60&&maxN<=420);assert(d.stats.swaps>0&&d.stats.pulses>0&&d.stats.kills>15);
 assert.deepEqual(d,echo);
 console.log('INPUT REPLAY',JSON.stringify({ticks:d.tick,score:d.score,stats:d.stats,maxN}));
});
test('independent fixed input file reaches exact campaign result',()=>{
 const fs=require('node:fs'),d=world();
 const rows=fs.readFileSync(path.join(__dirname,'route.csv'),'utf8').trim().split(/\r?\n/);
 assert.equal(rows.shift(),'first_tick,ticks,dx,dy,flip_on_first,pulse_on_first');
 const checkpoints=new Map([[1500,[2,0]],[2990,[3,0]],[3130,[3,1]],[3895,[3,2]],[4747,[3,3]],[5455,[3,0]]]);
 let peak=0;
 for(const line of rows){
  const fields=line.split(',').map(Number);
  assert.equal(fields.length,6);assert(fields.every(Number.isInteger));
  const [first,n,x,y,flip,burst]=fields;
  assert.equal(first,d.tick+1);assert(n>0&&n<6000);assert(Math.abs(x)<=1&&Math.abs(y)<=1);
  assert([0,1].includes(flip)&&[0,1].includes(burst));
  for(let j=0;j<n;j++){
   assert.equal(d.mode,'play');
   d.step({x,y,flip:j===0&&!!flip,burst:j===0&&!!burst});
   peak=Math.max(peak,d.bullets.length);
   if(checkpoints.has(d.tick))assert.deepEqual([d.stage,d.boss?.phase||0],checkpoints.get(d.tick));
  }
 }
 assert.equal(d.mode,'won');assert.equal(d.tick,5455);assert.equal(d.score,67283);assert.equal(peak,259);
 assert.deepEqual([d.stats.absorbed,d.stats.grazed,d.stats.kills,d.stats.swaps,d.stats.pulses,d.stats.hits],[71,23,60,34,4,0]);
 console.log('LOCKED ROUTE',rows.length,'segments,',d.tick,'ticks,',d.score,'points');
});
test('pulse shields the ship from an active beam; beams persist',()=>{
 const d=world();for(let i=0;i<CHARGE;i++)bullet(d,0);d.step();
 d.beam(360,2,22,30);d.step();d.step({burst:true});
 assert(d.beams.length===1&&d.ship.guard>0&&d.stats.pulses===1);
 for(let n=0;n<30;n++)d.step();
 assert.equal(d.ship.health,5);assert.equal(d.beams.length,0);
});
test('only one phase can break at a time, with no stale hazard',()=>{
 const d=world(),e=d.spawn('boss',1030,360,1);e.protected=0;
 d.beam(360);bullet(d,1);d.damage(e,190);
 assert.equal(e.phase,2);assert.equal(e.hp,356);assert.equal(d.bullets.length+d.beams.length,0);
 d.damage(e,300);assert.equal(e.hp,356);assert.equal(e.phase,2);assert(e.protected>0);
});
test('long diagonal move cannot leave the bottom-right safe area',()=>{
 const d=world();for(let j=0;j<268;j++)d.step({x:1,y:1});
 assert.deepEqual([d.ship.x,d.ship.y],[1245,670]);
});
console.log('All',count,'checks passed.');
