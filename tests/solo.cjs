'use strict';
// Exercise the production physics, damage, shots, cooldowns and boss patterns.
// Replace only rendering, player input and storage in this in-memory copy.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8');
const empty=()=>'',names=['elsa','asuka','ana','saber','lan'];
const context={window:null,parentMode:false,SnowJourney:{unlocked:()=>true},saveKey:x=>x,svg:empty,star:'',g:empty,path:empty,circ:empty,rect:empty,repeat:empty,
 Team:{color:empty,actor:empty,greet:empty},data:{reduced:true},document:{addEventListener:empty},addEventListener:empty,
 $:()=>({children:names.map(()=>({style:{}}))}),say:empty,fly:empty,sfx:empty,sparkle:empty,
 cancelAnimationFrame:empty,requestAnimationFrame:empty};
context.window=context;
vm.createContext(context);
for(const f of ['island','isle-powers','dragon-fight'])vm.runInContext(read(f),context);
let source=read('dragon')
 .replace('IslePowers.init(scene,run);','IslePowers.init(scene,run);squad();return;')
 .replace('function victory(){','function victory(){return;')
 .replace('function hud(){','function hud(){return;')
 .replace('function save(){','function save(){return;')
 .replace('return {start,stop,reset,act,hasSave};',`return {play(order,size,seed,rank){
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   run=fresh(order);run.party=order.slice(0,size);
   for(const id of run.party)run.ranks[id]=[rank,rank];
   run.level=levelOf(run);run.life=run.maxLife=SkyDragon.health[size-1];
   run.battle=true;setup();
   const p=scene,dt=1/45;let elapsed=0;
   while(elapsed<180&&run.life>0&&run.hp>0){
     elapsed+=dt;
     if(run.shift>0){run.shift=Math.max(0,run.shift-dt);if(!run.shift)p.hit=1.4;continue}
     p.t+=dt;p.hit-=dt;p.flash-=dt;p.sound-=dt;p.burst-=dt;p.cue-=dt;
     approach(p,point(312+179*Math.cos(p.t*1.37),500+248*Math.sin(p.t*1.37)),391*dt);
     formation(dt);enemyStep(dt);attack(dt);collect(dt);
     if(run.charge>=100&&run.life>0&&!run.shift)act('d-burst');
   }
   return {t:Math.round(elapsed),hp:run.hp,life:Math.ceil(run.life),fury:run.fury};
 }};`);
vm.runInContext(source,context);
for(const rank of [0,2]){
 for(const id of names){
   const trials=Array.from({length:10},(_,i)=>context.Dragon.play([id,...names.filter(n=>n!==id)],1,i+1,rank));
   const wins=trials.filter(v=>v.life===0&&v.fury);
   const seconds=wins.length?Math.round(wins.reduce((s,v)=>s+v.t,0)/wins.length):'-';
   if(!wins.length)console.log(trials.slice(0,3));
   console.log(id,'rank',rank,wins.length+'/10',seconds+'s','hearts',wins.map(r=>r.hp).join(','));
   assert.ok(wins.length>=(rank===2?9:5),id+' needs review');
 }
}
