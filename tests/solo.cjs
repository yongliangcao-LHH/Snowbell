'use strict';
// Exercise the production physics, damage, shots, cooldowns and boss patterns.
// Replace only rendering, player input and storage in this in-memory copy.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f+'.js'),'utf8');
const empty=()=>'',names=['elsa','asuka','ana','saber','lan'];
const context={window:null,parentMode:false,SnowJourney:{unlocked:()=>true},saveKey:x=>x,svg:empty,star:'',g:empty,path:empty,circ:empty,rect:empty,repeat:empty,
 SnowSummon:{play:()=>true},Team:{name:empty,color:empty,actor:empty,greet:empty},data:{reduced:true},document:{addEventListener:empty},addEventListener:empty,
 $:()=>({children:names.map(()=>({style:{}}))}),say:empty,fly:empty,sfx:empty,sparkle:empty,
 cancelAnimationFrame:empty,requestAnimationFrame:empty};
context.window=context;context.IsleArt={};
vm.createContext(context);
for(const f of ['skill-config','battle-skills','island','wild','isle-powers','dragon-fight'])vm.runInContext(read(f),context);
let source=read('dragon')
 .replace('paint((room?Palace.hall(room)', 'squad();return;paint((room?Palace.hall(room)')
 .replace('function victory(){','function victory(){return;')
 .replace('function render(){','function render(){return;')
 .replace('function hud(){','function hud(){return;')
 .replace('function save(){','function save(){return;')
 .replace('return {start,stop,reset,act,hasSave,retune};',`return {drops(order,zone,elite){
   run=fresh(order);run.battle=zone==='dragon';run.room=zone==='palace'?'lan':null;
   setup();const p=scene;
   // All percentile boundaries, including exactly .05 and .20.
   for(let i=0;i<100;i++){
     Math.random=()=>i/100;
     const m={x:p.x,y:p.y,hp:1,elite};
     damage(m,1);damage(m,1);
   }
   const count=p.gems.filter(g=>g.potion).length;
   const healing=p.gems.filter(g=>g.heal).length;
   const red=t=>({x:p.x,y:p.y,t,heal:true});
   p.gems=[red(1),red(1),red(59.99)];
   collect(.05);
   if(run.hp!==MAX||p.gems.length!==2)throw Error('Red potion consumed early or failed to expire');
   run.hp=MAX-1;collect(.05);
   if(run.hp!==MAX||p.gems.length!==1||run.stars!==0)throw Error('Red potion overflow');
   run.hp=MAX-2;collect(.05);
   if(run.hp!==MAX-1||p.gems.length)throw Error('Red potion repeated');
   p.gems=[{x:p.x,y:p.y,t:.3,potion:true}];run.charge=41;
   collect(.05);const after=run.charge;
   p.gems=[{x:p.x,y:p.y,t:.3,potion:true}];run.charge=120;
   collect(.05);const held=p.gems.length;
   run.charge=119;collect(.05);
   const capped=[run.charge,p.gems.length];
   const flask=t=>({x:p.x,y:p.y,t,potion:true});
   run.charge=120-.05-1e-12;p.gems=[flask(1)];collect(.05);
   const rounded=[run.charge,p.gems.length];
   run.charge=25;p.gems=[flask(59.98),flask(1),flask(1)];collect(.05);
   const batch=[p.potionGain,p.gems.length,Math.round(run.charge*100)];
   if(zone!=='field'){
     p.gems=[flask(37)];returnDrops();
     if(run.gems.length!==1||run.gems[0].t!==37||!run.gems[0].potion)throw Error('Reward lost at exit');
   }
   return [healing,count,Math.round(after*100),held,...capped,...rounded,...batch];
 },wild(order,size,seed){
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   run=fresh(order);run.party=order.slice(0,size);
   setup();
   const p=scene,dt=1/60;
   // Count new arrivals away from edges before kills or the population cap.
   let arrivals=0,fights=0;const wardens=[];
   for(let f=0;f<7200;f++){
     p.hit=1;p.foes=[];p.bad=[];p.gems=[];
     enemyStep(dt);
     const elite=p.foes.find(c=>c.elite);
     if(elite){wardens.push([elite.type,Math.round(f/60)]);damage(elite,elite.hp)}
     const n=p.foes.filter(m=>!m.elite).length;
     if(n){if(n<2||n>4)throw Error('spawns '+n);arrivals+=n;fights++}
     p.gems=[];collect(dt);
     if(f===7198&&run.charge>=120)throw Error('too early');
     if(f===7199&&run.charge!==120)throw Error('not charged');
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
   while(elapsed<1300&&run.life>0){
     if(run.hp<=0){
       run.arena={fallout:BattleSkills.fallout(p),x:p.x,y:p.y,t:p.t,flight:p.flight,fire:p.fire,pattern:p.pattern,
        elites:p.foes.filter(m=>m.elite).map(WildHunt.record),gems:p.gems,wardenIn:p.wardenIn};
       run.hp=MAX;run.shield=1;run.help=Math.min(2,run.help+1);retries++;setup();p=scene;
     }
     elapsed+=dt;
     if(run.shift>0){run.shift=Math.max(0,run.shift-dt);if(!run.shift)p.hit=1.4;continue}
     run.elapsed+=dt;p.t+=dt;p.hit-=dt;p.flash-=dt;p.sound-=dt;p.cue-=dt;
     approach(p,point(312+179*Math.cos(p.t*1.37),500+248*Math.sin(p.t*1.37)),391*dt);
     formation(dt);enemyStep(dt);attack(dt);collect(dt);
     if(run.charge===120&&run.life>0&&!run.shift){
       act('d-ult-'+order[0]);p.mode='active';casts++;
     }
   }
   return {t:Math.round(elapsed),retries,casts,hp:run.hp,life:Math.ceil(run.life),fury:run.fury,reborn:run.reborn};
 }};`);
vm.runInContext(source,context);
for(const zone of ['field','palace','dragon']){
 for(const elite of [false,true]){
   const results=Array.from(context.Dragon.drops(names,zone,elite));
   assert.deepEqual(results,[!elite&&zone==='field'?3:0,elite?100:zone==='dragon'?20:5,4605,1,120,0,120,1,10,0,3505]);
 }
}
console.log('3% healing drops, +1 heart, expiry, energy thresholds and full charge passed');
for(const n of [1,2,3,4,5]){
 const trials=Array.from({length:12},(_,i)=>context.Dragon.wild(names,n,i+1));
 for(const trial of trials){
   assert.equal(trial.cap,57);
   assert.deepEqual(JSON.parse(JSON.stringify(trial.wardens)),[['guard',16],['mage',42],['hawk',68],['nova',94]]);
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
   for(const v of trials)assert.ok(!v.life&&v.fury&&v.reborn&&v.casts>0,id+' needs review');
 }
}
for(const size of [2,3,5]){
 for(const rank of [1,4]){
   const trials=['elsa','asuka','ana'].map(id=>context.Dragon.play([id,...names.filter(k=>k!==id)],size,2,rank));
   for(const v of trials)assert.ok(!v.life&&v.fury&&v.reborn&&v.casts>0);
   console.log(size+' heroes, rank '+rank,trials.map(v=>[v.t,v.retries,v.casts].join('/')).join(' '));
 }
}
