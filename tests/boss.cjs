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
       if(r.myth&&r.seals<4){assert.equal(w.seal,r.seals);assert.equal(w.power,1)}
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
     assert.deepEqual(forms.slice(0,5),Object.keys(MythFight.echoes));
     assert.equal(forms.length,13);
     for(const k of ['frost','spike','chill','burst','rocket','bite','detonate','heal','wind','sword','moon','guard','pull'])assert.ok(attacks.includes(k));
   }
   const bar=r.bar;
   dragon.strike(p,r,1e6);assert.equal(r.shift,3);assert.equal(r.life,0);
   assert.equal(dragon.transition(p,r,2.99),false);
   assert.equal(dragon.transition(p,r,.01),true);
   assert.equal(r.bar,bar);assert.equal(r.life,0);
 }
}
for(const [id,pair] of Object.entries(BattleSkills.names))assert.deepEqual(MythFight.echoes[id].slice(0,2),pair);
assert.deepEqual(MythFight.echoes.lan,['Moonlight','Full Moon','Guard']);
assert.equal(Object.values(MythFight.echoes).flat().length,19);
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
 for(const [index,kind,duration] of [[3,'Chilled',3.2],[5,'Rooted',2.24],[10,'Rooted',2.24],[17,'Pulled',3.12]]){
   Object.assign(p,{x:435,y:496,control:null,controlGrace:0,pattern:index,warnings:[],fire:0});
   for(let n=0;n<50&&!p.control;n++)advance(1);
   assert.equal(p.control?.type,kind);assert.equal(p.control.left,duration);assert.ok(MythFight.movement(p)<1);
 }
}
// Assert the multiplier at the point of impact, including the fireball
// handoff. A returning Wukong and ordinary guardians still deal one heart.
function cast(bar,pattern,frames=25){
 const p={x:365,y:530,boss:{x:1240,y:410,r:97,flash:0},flight:0,warnings:[],pattern};
 const r={myth:true,seals:4,bar,party:['saber'],life:5000,maxLife:10000};
 MythFight.init(p,r);p.fire=0;
 const hits=[],shots=[];
 const api={ring(){},hurt(power,locked){hits.push([power,locked])},fireball(o,a,v,r,w){shots.push(w)}};
 for(let i=0;i<frames;i++){
   if(i===10&&bar===2){p.x=1450;p.y=780}
   MythFight.tick(p,r,.05,api);
 }
 return {p,r,hits,shots};
}
for(const [bar,pattern] of [[2,4],[3,24]]){
 const before=cast(bar,pattern,32);
 assert.deepEqual(before.hits,[]);
 assert.equal(before.p.warnings[0].max,1.62);
 assert.equal(before.p.warnings[0].duration,.94);
 const after=cast(bar,pattern,51);
 assert.deepEqual(after.hits,[[1,true]]);
 assert.equal(after.p.warnings[0].kind,'eyes');
 assert.equal(after.p.boss.pose,4);
 assert.equal(cast(bar,pattern,52).p.warnings.length,0);
}
for(const [bar,pattern] of [[2,2],[2,7],[3,22]]){
 const {p}=cast(bar,pattern,1);
 const clones=p.warnings.filter(w=>w.kind==='clone');
 assert.equal(clones.length,6);
 assert.equal(new Set(clones.map(w=>JSON.stringify(w.from))).size,6);
 assert.equal(new Set(clones.map(w=>w.max)).size,3);
 assert.ok(clones.every(w=>w.from.x>=136&&w.from.x<=1464&&w.from.y>=284&&w.from.y<=733&&w.power===1));
}
for(const i of [0,7,8,12,31,33]){
 const {shots}=cast(3,i);
 assert.ok(shots.length>0&&shots.every(w=>w.power===2));
}
for(const i of [2,4,5,6,14,19,25,29]){
 const {hits}=cast(3,i);
 assert.ok(hits.length>0&&hits.every(([power])=>power===2),'Change '+i);
}
for(const i of [9,11])assert.equal(cast(3,i).r.life,5050);
for(const i of [13,15,18])assert.equal(cast(3,i,17).p.boss.guard,2.96);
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
console.log('Five party sizes, full dragon bars, fades, four single bars, Wukong, 13 forms, 19 abilities and legacy HP passed');
