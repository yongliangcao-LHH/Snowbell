'use strict';
const assert=require('node:assert/strict');
global.window={};global.sfx=()=>{};global.data={};global.Team={color:()=>''};
require('../island.js');global.SnowIsland=window.SnowIsland;
require('../isle-powers.js');const {step,init}=window.IslePowers;
const center={x:2000,y:1120};
function scenario(id,amount=1,hp=6){
 const foes=Array.from({length:amount},(_,i)=>({...center,x:2200+i*36,r:28,slow:0,hp:50}));
 const r={order:[id],hp,party:[id],ranks:{[id]:[0,0]},clocks:{[id]:0}};
 const p={...center,foes,bad:[],spirits:{[id]:center}};
 init(p,r);
 const sim=t=>{for(let f=0;f<t*60;f++)step(p,r,1/60,(m,n)=>m.hp=Math.max(0,m.hp-n))};
 return {p,r,foes,sim};
}
{
 const {p,r,foes,sim}=scenario('elsa');
 sim(.06);assert.equal(foes[0].frozen,2.5);assert.ok(r.clocks.elsa>11);
 assert.ok(foes[0].hp>45);
}
{
 const {p,foes,sim}=scenario('asuka',12);
 sim(4.98);assert.equal(p.machine.meal,6);assert.ok(p.machine.x>2200);
 sim(.3);assert.ok(p.machine.alert);sim(1);
 assert.equal(p.machine,null);assert.ok(p.magic.some(e=>e.kind==='blast'&&e.reach>=280));
}
{
 const {p,foes,sim}=scenario('asuka',2);
 p.cam={x:1200,y:620};
 // A monster below the action bar can't pull the entire animation offscreen.
 foes[0].y=1600;foes[1].x=2650;
 sim(5.5);
 assert.ok(p.machine.alert&&p.machine.y-p.cam.y<=803&&p.machine.y-p.cam.y>=263);
 assert.equal(foes[1].hp,0);assert.equal(foes[0].hp,50);
}
for(const initial of [5,6]){
 const {p,r,sim,foes}=scenario('ana',1,initial);
 sim(.1);assert.equal(r.hp,6);assert.ok(foes[0].root>0);assert.equal(p.protect>0,initial===6);
}
{
 const {sim,foes}=scenario('saber',4);
 sim(.5);assert.ok(foes.every(m=>m.hp===50));
 sim(.6);assert.ok(foes.every(m=>m.hp>0&&m.hp<20));
}
{
 const {p,sim,foes}=scenario('lan',3);p.bad.push({x:2260,y:1120,r:15});
 sim(2.1);assert.equal(p.bad.length,0);assert.ok(foes.every(m=>m.hp<35&&m.x>2350));
}
console.log('Dragon Isle: specials for all five heroes passed');
