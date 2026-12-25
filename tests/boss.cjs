'use strict';
const assert=require('node:assert/strict');
global.window=global;global.sfx=global.say=()=>{};
for(const file of ['skill-config','battle-skills','dragon-fight','myth-fight','island'])require('../'+file+'.js');
const dragon=SkyDragon;
for(const [i,base] of dragon.health.entries()){
 const p={x:400,y:472,flight:0,boss:{x:1251,y:460,r:97,flash:0},fire:1,warnings:[],bad:[],pattern:0};
 const r={party:Array(i+1),myth:false};
 let count=0,reinforcements=0,hits=0;
 const api={hurt(){hits++},ring(){},fireball(){count++},spawn(){reinforcements++}};
 const run=(n,engine=dragon)=>{
   const seen=new Set(),forms=new Set(),named=new Set();
   for(let f=0;f<n*60;f++){
     engine.tick(p,r,1/60,api);
     for(const w of p.warnings){
       seen.add(w.kind);
       if(r.myth&&r.seals<4)assert.equal(w.seal,r.seals);
     }
     if(p.boss.form)forms.add(p.boss.form);
     if(p.boss.channel)named.add(p.boss.channel.name);
     assert.ok(Number.isFinite(p.boss.x+p.boss.y));
   }
   return {moves:[...seen],forms:[...forms],named:[...named]};
 };
 function next(bar,hp){
   dragon.strike(p,r,1e6);
   assert.equal(r.bar,bar-1);assert.equal(r.life,0);assert.equal(r.shift,3);
   dragon.transition(p,r,.87);assert.ok(dragon.opacity(r)>0&&dragon.opacity(r)<1);
   dragon.strike(p,r,1e6);assert.equal(r.life,0);
   if(r.myth){
     assert.equal(dragon.transition(p,r,2.12),false);
     assert.equal(r.bar,bar-1);assert.equal(r.life,0);
     assert.equal(dragon.transition(p,r,.01),true);
     assert.equal(r.bar,bar);assert.equal(r.life,hp);assert.equal(r.maxLife,hp);
     assert.equal(r.shift,0);assert.equal(p.pattern,0);return;
   }
   dragon.transition(p,r,.63);assert.equal(dragon.opacity(r),0);assert.equal(r.bar,bar);
   assert.equal(r.maxLife,hp);assert.equal(r.life,hp);
   dragon.strike(p,r,1e6);assert.equal(r.life,hp);
   dragon.transition(p,r,1.5);assert.equal(r.shift,0);assert.equal(dragon.opacity(r),1);
 }
 assert.equal(base,[725,1175,1740,2190,2625][i]*10);
 dragon.start(r);dragon.strike(p,r,base/2);
 assert.equal(r.life,base/2);assert.equal(r.shift,0);assert.equal(r.bar,1);
 assert.deepEqual(run(18).moves,['fan','meteor','beam','lanes']);
 next(2,base*2);
 assert.deepEqual(run(27).moves,['nova','cross','dive','meteor','sweep','summon','fan','lanes']);
 next(3,base*4);
 assert.deepEqual(run(21).moves,['fan','meteor','sweep','dive','summon','cross']);
 assert.ok(count>=23&&reinforcements>=2);
 dragon.strike(p,r,1e6);assert.equal(r.life,0);assert.equal(r.shift,3);
 assert.equal(dragon.transition(p,r,2.99),false);assert.equal(r.life,0);
 assert.equal(dragon.transition(p,r,.01),true);assert.equal(r.bar,3);assert.equal(r.shift,0);
 r.myth=true;
 for(r.seals=0;r.seals<=4;r.seals++){
   dragon.start(r);
   assert.equal(r.maxLife,base*(r.seals===4?2:r.seals+1));
   p.warnings=[];p.pattern=0;MythFight.init(p,r);
   hits=0;
   const {moves}=run(17,MythFight);
   assert.ok(hits>0&&moves.length>=3);
   if(r.seals===4){
     assert.deepEqual(moves,['dash','staff','leap','swing','slam']);
     next(2,base*4.5);
     const arts=run(22,MythFight).moves;
     for(const k of ['dash','fire','clone','eyes'])assert.ok(arts.includes(k));
     next(3,base*6);
     const {forms,moves:attacks,named}=run(62,MythFight);
     assert.deepEqual(named,Object.values(MythFight.echoes).flat());
     assert.deepEqual(forms.slice(0,4),Object.keys(MythFight.echoes));
     assert.equal(forms.length,12);assert.ok(!forms.includes('asuka'));
     for(const k of ['frost','spike','chill','burst','wind','sword','moon','guard','pull'])assert.ok(attacks.includes(k));
   }
   const bar=r.bar;
   dragon.strike(p,r,1e6);assert.equal(r.shift,3);assert.equal(r.life,0);
   assert.equal(dragon.transition(p,r,2.99),false);
   assert.equal(dragon.transition(p,r,.01),true);
   assert.equal(r.bar,bar);assert.equal(r.life,0);
 }
}
for(const id of ['elsa','saber','lan'])assert.deepEqual(MythFight.echoes[id].slice(0,2),BattleSkills.names[id]);
assert.deepEqual(MythFight.echoes.ana,['Rose Ring','Rose Storm']);
assert.equal(MythFight.echoes.asuka,undefined);
assert.deepEqual(MythFight.echoes.lan,['Moonlight','Full Moon','Guard']);
assert.equal(Object.values(MythFight.echoes).flat().length,13);
{
 const p={boss:{x:1300,y:400,r:97,flash:0},x:480,y:405,shots:[],magic:[],bad:[],warnings:[],flight:0,pattern:1};
 const r={party:['elsa'],bar:3,seals:4,myth:true,life:20000,maxLife:29000};
 MythFight.init(p,r);
 const b=p.boss,S=BattleSkills,dragon={kind:'dragon'};
 assert.equal(S.resist(b),.9);assert.ok(S.resist(b)>S.resist(dragon));
 SkillBook.apply({'common.resist':96});
 assert.equal(S.resist(b),.98);assert.ok(S.resist(b)>S.resist(dragon));SkillBook.apply({});
 S.restoreAilments(b,{frozen:2.4,poison:5,venom:.2});
 assert.ok(Math.abs(b.frozen-.8)<1e-6&&Math.abs(b.poison-.5)<1e-6);b.frozen=b.poison=0;
 S.control(b,'frozen',8);assert.ok(Math.abs(b.frozen-.8)<1e-6);b.frozen=0;
 const mob={x:1290,y:411,r:17,hp:10000},damage=(m,n)=>{assert.notEqual(m,b);m.hp-=n};
 for(const immune of [0,1]){
   SkillBook.apply({'elsa.immune':immune});
   for(const direct of [b,mob]){
     S.cast(p,'elsa',7,direct,[direct],20,damage);p.shots.length=1;
     p.shots[0].to=direct;S.advance(p,.04,[b,mob],damage);
     assert.equal(b.frozen,0);
   }
 }
 assert.equal(mob.hp,9940);SkillBook.apply({});
 const api={hurt(){},fireball(){},ring(){}};
 const advance=frames=>{while(frames-->0)MythFight.tick(p,r,.05,api)};
 // A stationary group is frozen by Frost, then recovers automatically.
 for(let i=0;i<38&&!p.control;i++)advance(1);
 assert.equal(p.control.type,'Frozen');assert.equal(MythFight.movement(p),0);
 const remaining=p.control.left;MythFight.afflict(p,r,'Frozen');assert.equal(p.control.left,remaining);
 assert.equal(remaining,1.92);
 p.x=116;p.y=249;advance(39);assert.equal(MythFight.movement(p),1);
 for(const [index,kind,duration] of [[3,'Chilled',3.2],[5,'Rooted',2.24],[11,'Pulled',3.12]]){
   Object.assign(p,{x:435,y:496,control:null,controlGrace:0,pattern:index,warnings:[],fire:0});
   for(let n=0;n<50&&!p.control;n++)advance(1);
   assert.equal(p.control?.type,kind);assert.equal(p.control.left,duration);assert.ok(MythFight.movement(p)<1);
 }
}
// Isolate a single attack, including the transition to flying missiles.
function cast(bar,pattern,frames=25){
 const p={x:365,y:530,boss:{x:1240,y:410,r:97,flash:0},flight:0,warnings:[],pattern};
 const r={myth:true,seals:4,bar,party:['saber'],life:5000,maxLife:10000};
 MythFight.init(p,r);p.fire=0;
 const hits=[],shots=[];
 const api={ring(){},hurt(locked){hits.push(locked===true)},fireball(o,a,v,r,w){shots.push(w)}};
 for(let i=0;i<frames;i++){
   if(i===10&&bar===2){p.x=1450;p.y=780}
   MythFight.tick(p,r,.05,api);p.fire=60;
 }
 return {p,r,hits,shots};
}
// Use the real cast timer. Only lock-on scales with tempo. The release includes
// a final hit exactly at expiry, even when a frame straddles the two clocks.
assert.deepEqual(SkillBook.values.enemy.tempo,[100,180,200]);
for(const [bar,pattern,duration] of [[2,4,1],[3,14,1.5]]){
 for(const fps of [15,20,60,141])for(const speed of [50,bar===2?180:200,250]){
   SkillBook.apply({'enemy.tempo':[100,speed,speed]});
   const p={x:365,y:530,boss:{x:1240,y:410,r:97,flash:0},flight:0,warnings:[],pattern};
   const r={myth:true,seals:4,bar,party:['saber']};
   MythFight.init(p,r);p.fire=0;
   const hits=[],lock=1.62*100/speed,frame=t=>Math.ceil(t*fps-1e-8);
   const end=frame(lock+duration);
   for(let i=1;i<=end;i++){
     if(i===5){p.x=1450;p.y=780}
     if(i===frame(lock)+1){p.chill=2;p.boss.slow=2;p.boss.frozen=.25}
     MythFight.tick(p,r,1/fps,{ring(){},hurt(locked){assert.equal(locked,true);hits.push(i)}});
     assert.equal(p.pattern,pattern+1);
     if(i===end){assert.equal(p.warnings.length,0);break}
     const [w]=p.warnings;
     assert.equal(w.kind,'eyes');assert.equal(w.max,1.62);assert.equal(w.duration,duration);
     assert.equal(!!w.fired,i>=frame(lock));
   }
   assert.deepEqual(hits,Array.from({length:bar},(_,i)=>frame(lock+(i+1)*.5)));
   p.chill=p.boss.slow=0;
   for(let j=0;j<fps&&p.pattern===pattern+1;j++)MythFight.tick(p,r,1/fps,{ring(){},hurt(){}});
   assert.equal(p.pattern,pattern+2);
 }
}
SkillBook.apply({});
for(const [bar,pattern] of [[2,2],[2,7],[3,22]]){
 const clones=cast(bar,pattern,1).p.warnings.filter(w=>w.kind==='clone');
 assert.equal(clones.length,6);
 assert.equal(new Set(clones.map(w=>w.from.x+','+w.from.y)).size,6);
 assert.equal(new Set(clones.map(w=>w.max)).size,3);
 assert.ok(clones.every(w=>w.from.x>=136&&w.from.x<=1464&&w.from.y>=284&&w.from.y<=733));
}
for(const i of [0,4,6,25,27]){
 const {shots}=cast(3,i);
 assert.ok(shots.length>0&&shots.every(w=>!('power' in w)));
}
for(const i of [2,5,8,13,19,23]){
 const {hits}=cast(3,i,33);
 assert.ok(hits.length>0&&hits.every(locked=>!locked),'Change '+i);
}
for(const i of [7,9,12])assert.equal(cast(3,i,9).p.boss.guard,2.96);
{
 const {p,r}=cast(3,4,1);
 assert.equal(r.life,6000);
 // Reopen the same spell, play the other rose spell and then enter the next rotation.
 const castAgain=(i,life)=>{
   const arena={anaCycle:p.anaCycle};
   MythFight.init(p,r,arena);p.warnings=[];p.pattern=i;p.fire=0;
   MythFight.tick(p,r,.01,{ring(){},hurt(){},fireball(){}});
   assert.equal(r.life,life);
 };
 castAgain(4,6000);castAgain(5,6000);castAgain(33,7000);
 r.life=9900;castAgain(62,10000);
}
for(const [i,type,move] of [[1,'Frozen','staff'],[5,'Rooted','slam'],[11,'Pulled','slam']]){
 const {p}=cast(3,i,32);
 assert.equal(p.control?.type,type);
 assert.deepEqual(p.warnings.filter(w=>w.combo).map(w=>w.kind),[move]);
 assert.ok(cast(3,i,75).hits.length>=2);
}
{
 const r={party:['elsa','ana'],myth:false};
 dragon.start(r);r.life/=2;r.party.push('lan');
 SkillBook.apply({'enemy.base':[1000,2000,2000,4000,5000],'enemy.dragon':[3,4,5]});
 assert.ok(dragon.reconcile(r));assert.equal(r.bossParty,2);assert.equal(r.maxLife,6000);assert.equal(r.life,3000);
 SkillBook.apply({});assert.ok(dragon.reconcile(r));assert.equal(r.life,5875);
}
for(const [bar,old,next] of [[2,78750,118125],[3,105000,157500]]){
 const slot={v:8,myth:true,seals:4,bar,baseLife:26250,life:old*.4,maxLife:old};
 dragon.upgradeEight(slot);
 assert.equal(slot.life,next*.4);assert.equal(slot.maxLife,next);
 const reveal={...slot,v:8,life:old,maxLife:old,shift:1.2};
 dragon.upgradeEight(reveal);
 assert.equal(reveal.bar,bar-1);assert.equal(reveal.life,0);
 assert.equal(reveal.shift,1.2);assert.equal(reveal.maxLife,dragon.capacity(reveal,bar-1));
}
const saved={life:174,maxLife:580};
dragon.upgrade(saved);dragon.upgradeSix(saved);dragon.upgradeSeven(saved);
assert.equal(saved.maxLife,14500);assert.equal(saved.bar,2);assert.equal(saved.life,8704); // v5 rounded 1087.5 upward before doubling.
for(const [i,q] of SnowIsland.shrines.entries()){
 const p={...q,myth:true,seals:i};
 assert.equal(SnowIsland.near(p,i),true);
 for(let k=0;k<5;k++)assert.equal(SnowIsland.available(p,k),i===k);
}
console.log('Five party sizes, full dragon bars, fades, four single bars, Wukong, timed Golden Eyes at 4 frame rates, 12 forms, 13 abilities, combos, healing and legacy HP passed');
