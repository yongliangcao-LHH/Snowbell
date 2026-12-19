'use strict';
const assert=require('node:assert/strict');
global.window={};global.sfx=global.say=()=>{};
require('../dragon-fight.js');
const dragon=window.SkyDragon;
for(const [i,maxLife] of dragon.health.entries()){
 const p={x:400,y:472,flight:0,boss:{x:1251,y:460,flash:0},fire:1,warnings:[],bad:[],pattern:0};
 const r={maxLife,life:maxLife,party:Array(i+1),shift:0};
 let count=0,reinforcements=0;
 const api={hurt(){},ring(){},fireball(){count++},spawn(){reinforcements++}};
 const run=n=>{const seen=new Set();for(let f=0;f<n*60;f++){
   dragon.tick(p,r,1/60,api);
   for(const w of p.warnings)seen.add(w.kind);
 }return [...seen]};
 assert.deepEqual(run(13),['fan','meteor','beam']);
 dragon.strike(p,r,1e6);
 assert.equal(r.life,Math.floor(maxLife/2));assert.ok(r.fury&&r.shift===3);
 dragon.strike(p,r,1e6);assert.ok(r.life>0);
 r.shift=0;
 assert.deepEqual(run(17),['fan','meteor','sweep','dive','summon']);
 assert.ok(count>=23&&reinforcements>=2);
 dragon.strike(p,r,1e6);assert.equal(r.life,0);
}
const saved={life:174,maxLife:580};
dragon.upgrade(saved);assert.equal(saved.maxLife,725);
assert.ok(saved.fury&&Math.abs(saved.life/725-.3)<.002);
console.log('Boss: 5 party sizes, phase gate, five patterns, old save passed');
