'use strict';
// Exercise the production physics, damage, shots, cooldowns and boss patterns.
// Replace only rendering, player input and storage in this in-memory copy.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8');
const empty=()=>'',names=['elsa','asuka','ana','saber','lan'];
const context={window:null,parentMode:false,SnowJourney:{unlocked:()=>true},saveKey:x=>x,svg:empty,star:'',g:empty,path:empty,circ:empty,rect:empty,repeat:empty,
 SnowSummon:{play:()=>true},Team:{color:empty,actor:empty,greet:empty},data:{reduced:true},document:{addEventListener:empty},addEventListener:empty,
 $:()=>({children:names.map(()=>({style:{}}))}),say:empty,fly:empty,sfx:empty,sparkle:empty,
 cancelAnimationFrame:empty,requestAnimationFrame:empty};
context.window=context;
vm.createContext(context);
for(const f of ['island','wild','isle-powers','dragon-fight'])vm.runInContext(read(f),context);
let source=read('dragon')
 .replace('IslePowers.init(scene,run);','IslePowers.init(scene,run);squad();return;')
 .replace('function victory(){','function victory(){return;')
 .replace('function render(){','function render(){return;')
 .replace('function hud(){','function hud(){return;')
 .replace('function save(){','function save(){return;')
 .replace('return {start,stop,reset,act,hasSave};',`return {wild(order,size,seed){
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   run=fresh(order);run.party=order.slice(0,size);
   setup();
   const p=scene,dt=1/60;
   // Count new arrivals away from edges before kills or the population cap.
   let arrivals=0,fights=0;const wardens=[];
   for(let f=0;f<7200;f++){
     p.hit=1;p.foes=[];p.bad=[];
     enemyStep(dt);
     const elite=p.foes.find(c=>c.elite);
     if(elite){wardens.push([elite.kind,Math.round(f/60)]);damage(elite,elite.hp)}
     const n=p.foes.filter(m=>!m.elite).length;
     if(n){if(n<2||n>4)throw Error('spawns '+n);arrivals+=n;fights++}
     collect(dt);
     if(f===1498&&run.charge>=25)throw Error('too early');
     if(f===1499&&run.charge!==25)throw Error('not charged');
   }
   p.foes=[];for(let f=0;f<90;f++)spawn();
   return {wardens,arrivals,fights,cap:p.foes.length};
 },play(order,size,seed,rank){
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   run=fresh(order);run.party=order.slice(0,size);
   for(const id of run.party)run.ranks[id]=[rank,rank];
   run.level=levelOf(run);run.life=run.maxLife=SkyDragon.health[size-1];
   run.battle=true;setup();
   let p=scene;const dt=1/45;let elapsed=0,retries=0,casts=0;
   while(elapsed<600&&run.life>0){
     if(run.hp<=0){
       run.arena={x:p.x,y:p.y,t:p.t,flight:p.flight,fire:p.fire,pattern:p.pattern};
       run.hp=MAX;run.shield=1;run.help=Math.min(2,run.help+1);retries++;setup();p=scene;
     }
     elapsed+=dt;
     if(run.shift>0){run.shift=Math.max(0,run.shift-dt);if(!run.shift)p.hit=1.4;continue}
     p.t+=dt;p.hit-=dt;p.flash-=dt;p.sound-=dt;p.cue-=dt;
     approach(p,point(312+179*Math.cos(p.t*1.37),500+248*Math.sin(p.t*1.37)),391*dt);
     formation(dt);enemyStep(dt);attack(dt);collect(dt);
     if(run.charge===25&&run.life>0&&!run.shift){
       act('d-ult-'+order[0]);p.mode='active';casts++;
     }
   }
   return {t:Math.round(elapsed),retries,casts,hp:run.hp,life:Math.ceil(run.life),fury:run.fury,reborn:run.reborn};
 }};`);
vm.runInContext(source,context);
for(const n of [1,2,3,4,5]){
 const trials=Array.from({length:12},(_,i)=>context.Dragon.wild(names,n,i+1));
 for(const trial of trials){
   assert.equal(trial.cap,57);
   assert.deepEqual(JSON.parse(JSON.stringify(trial.wardens)),[['guard',22],['mage',62],['guard',102]]);
 }
 const mean=trials.reduce((v,t)=>v+t.arrivals,0)/trials.length;
 const old=120*(1+(n-1)*.21)/(1.25*.99)*(n>1?1.35:1);
 console.log(n+' heroes: total in 120s',mean.toFixed(1),'ratio',(mean/old).toFixed(2));
 assert.ok(mean/old>2.75&&mean/old<3.25);
}
for(const rank of [0,2]){
 for(const id of names){
   const trials=Array.from({length:3},(_,i)=>context.Dragon.play([id,...names.filter(n=>n!==id)],1,i+1,rank));
   console.log(id,rank,'time, retries, casts',trials.map(v=>[v.t,v.retries,v.casts].join('/')).join(' '));
   for(const v of trials){
     assert.ok(!v.life&&v.fury&&v.reborn&&v.casts>0,id+' needs review');
     assert.ok(v.casts*25<=v.t+1);
   }
 }
}
