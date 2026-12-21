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
     for(const w of p.warnings)seen.add(w.kind);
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
 dragon.strike(p,r,1e6);assert.equal(r.life,0);assert.equal(r.shift,0);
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
     next(2,base*3);
     const arts=run(22,MythFight).moves;
     for(const k of ['dash','fire','clone','eyes'])assert.ok(arts.includes(k));
     next(3,base*4);
     const {forms,moves:attacks,named}=run(62,MythFight);
     assert.deepEqual(named,Object.values(MythFight.echoes).flat());
     assert.deepEqual(forms.slice(0,5),Object.keys(MythFight.echoes));
     assert.equal(forms.length,13);
     for(const k of ['frost','spike','chill','burst','rocket','bite','detonate','heal','wind','sword','moon','guard','pull'])assert.ok(attacks.includes(k));
   }
   dragon.strike(p,r,1e6);assert.equal(r.shift,0);assert.equal(r.life,0);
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
 advance(38);assert.equal(p.control.type,'Frozen');assert.equal(MythFight.movement(p),0);
 const remaining=p.control.left;MythFight.afflict(p,r,'Frozen');assert.equal(p.control.left,remaining);
 p.x=116;p.y=249;advance(22);assert.equal(MythFight.movement(p),1);
 for(const [index,kind] of [[3,'Chilled'],[5,'Rooted'],[10,'Rooted'],[17,'Pulled']]){
   Object.assign(p,{x:435,y:496,control:null,controlGrace:0,pattern:index,warnings:[],fire:0});
   for(let n=0;n<50&&!p.control;n++)advance(1);
   assert.equal(p.control?.type,kind);assert.ok(MythFight.movement(p)<1);
 }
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
