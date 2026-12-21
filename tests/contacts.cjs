'use strict';
const assert=require('node:assert/strict');
global.window=global;global.Team={color:()=>''};global.data={reduced:false};global.sfx=global.say=()=>{};
for(const file of ['skill-config','battle-skills','island','isle-powers','wild','dragon-fight'])require('../'+file+'.js');
const S=BattleSkills,P=IslePowers;
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' vs '+y);
const target=(x=600,more={})=>({x,y:470,hp:10000,max:10000,kind:'spark',r:10,...more});
const hit=(m,n)=>m.hp-=n;
for(const f of [S.frostSlow,S.poisonRate,P.spikeFreeze,P.windCount,P.windPush,P.windRoot,P.beamWidth,P.danceTime,P.blastRange]){
 for(let lv=2;lv<=15;lv++)assert.ok(f(lv)>=f(lv-1));
 assert.ok(f(15)>f(14));
 if(f!==S.poisonRate){assert.equal(f(15),f(16));assert.equal(f(15),f(90))}
}
assert.equal(P.windCount(15),8);assert.equal(P.biteRadius,350);
assert.equal(S.orbitRadius(0),151);assert.equal(S.orbitRadius(7),220);
assert.ok(P.scale(16)>P.scale(15));
for(const [lv,slow,venom] of [[1,.2,.10],[8,.4,.15],[15,.6,.20],[45,.6,.20*S.mastery(45)]]){
 close(S.frostSlow(lv),slow);close(S.poisonRate(lv),venom);
}
for(let a=0;a<=7;a++){
 const p={magic:[],shots:[]},m=target(),small=target(670),big=target(560,{elite:true,resist:.5}),dragon=target(575,{kind:'dragon'}),away=target(800);
 const group=[m,small,big,dragon,away];
 S.cast(p,'elsa',a,m,group,40,hit);p.shots.length=1;
 S.advance(p,.02,group,hit);
 const seconds=1+a/7;
 close(m.frozen,seconds);close(small.frozen,seconds);close(big.frozen,seconds/2);assert.equal(dragon.frozen,undefined);
 S.cast(p,'elsa',a,dragon,[dragon],30,hit);p.shots.length=1;
 S.advance(p,.02,[dragon],hit);assert.equal(dragon.frozen,undefined);
 assert.equal(away.frozen,undefined);assert.deepEqual(group.map(m=>m.hp),[9960,9980,9980,9950,10000]);
}
console.log('All arrow ranks, direct and splash, boss resistance, 15-level talent limits OK');
for(const fps of [15,60,141]){
 const tick=1/fps;
 const hero={x:230,y:470},first=target(698),far=target(1500);
 const p={...hero,cam:{x:0,y:0},spirits:{elsa:hero},foes:[first,far],bad:[]};
 const r={party:['elsa'],ranks:{elsa:[7,7]},second:{elsa:0}};
 P.init(p,r);
 const step=(dt=tick)=>P.step(p,r,dt,hit);
 for(let i=0;i<fps;i++)step();
 const storm=p.magic.find(e=>e.kind==='snow');
 const dps=5*P.scale(15);close(first.hp,10000-dps);close(first.frozen,8);close(far.hp,10000);
 const late=target(1540),boss=target(1425,{elite:true,resist:.6});
 hero.x=940;first.x=1850;p.foes.push(late,boss);
 for(let i=0;i<fps;i++){hero.x+=.1;step();close(storm.x,hero.x);close(storm.y,hero.y)}
 close(first.hp,10000-dps);close(far.hp,10000-dps);close(late.hp,10000-dps);close(late.frozen,7);
 close(boss.frozen,7*.4);
 hero.x=240;far.frozen=0;step(.33);
 close(far.hp,10000-dps);hero.x=935;step(.31);close(far.frozen,5.67);
 for(let i=0;i<fps*6;i++)step();
 close(far.hp,10000-6.67*dps);assert.ok(!p.magic.some(e=>e.kind==='snow'));
 // A contact on the final partial frame must count once.
 const e=S.blizzard({magic:[]},hero,0,1,.013),edge=target(hero.x+600);
 S.frostContact(e,edge,.08,hit);close(edge.hp,9999.987);close(edge.frozen,.013);
 for(const lv of [1,8,15,45]){
   for(const [extra,ratio] of [[{},1],[{elite:true},1/3],[{kind:'dragon'},1/30]]){
     const m=target(500,extra),dt=1/fps;
     for(let i=0;i<24;i++)S.poison(m,lv);
     const rate=10000*S.poisonRate(lv)*ratio;
     // Keep the target alive to measure the entire refreshed duration. At Lv. 15
     // poison alone now deals 100% of an ordinary target's HP in five seconds.
     let damage=0;
     const advance=dt=>S.tickPoison(m,dt,(_,n)=>{damage+=n},m.kind==='dragon'?10000:undefined);
     for(let i=0;i<2*fps;i++)advance(dt);
     close(damage,2*rate);close(m.poison,3);
     S.poison(m,lv);close(m.poison,5);
     const snapshot=JSON.parse(JSON.stringify(S.ailments(m)));
     m.poison=0;S.restoreAilments(m,snapshot);
     for(let i=0;i<5*fps-1;i++)advance(dt);
     advance(.11);advance(.3);close(damage,7*rate);assert.equal(m.poison,0);
   }
 }
}
console.log('Moving snow, late entry, exit, re-entry, last partial tick and 3 target types at 15/60/141 Hz OK');
{
 const p={shots:[],magic:[]},origin={x:300,y:470},m=target(1000),passing=target(358),next=target(568),miss=target(394,{y:590});
 const group=[m,passing,next,miss];
 S.cast(p,'ana',0,origin,group,10,hit);p.shots.length=1;p.shots[0].angle=0;
 S.advance(p,.32,group,hit,15);close(passing.poison,5);close(passing.hp,10000);assert.equal(m.poison,undefined);
 assert.equal(p.shots.length,3);
 p.shots=[p.shots[0]];p.shots[0].side=0;
 S.advance(p,.4,group,hit,15);close(next.poison,5);assert.equal(m.poison,undefined);assert.equal(miss.poison,undefined);
 S.advance(p,1,group,hit,15);close(m.poison,5);close(m.hp,9991);
 const closeBy=target(507),away=target(607);
 S.heartSong(p,origin,[closeBy,away],15,7);close(closeBy.poison,5);assert.equal(away.poison,undefined);
 const hero={x:400,y:470},enemy=target(540);
 const room={...hero,cam:{x:0,y:0},spirits:{ana:hero},foes:[enemy],bad:[]};
 const r={party:['ana'],ranks:{ana:[7,7]},clocks:{ana:0},hp:6};
 P.init(room,r);
 for(let i=0;i<12;i++)P.step(room,r,.02,hit);
 assert.ok(enemy.poison>4.7);close(enemy.venom,.2);close(enemy.root,2.35);close(enemy.x,686);
 const dragon=target(630,{kind:'dragon',poison:4,venom:.2,frozen:1});
 const pFight={boss:dragon},run={life:501,maxLife:1000,bar:1,baseLife:1000};
 SkyDragon.strike(pFight,run,2);
 assert.equal(run.life,499);assert.equal(dragon.poison,4);assert.equal(dragon.frozen,1);
 SkyDragon.strike(pFight,run,499);
 assert.equal(run.life,0);assert.equal(run.shift,3);
 SkyDragon.transition(pFight,run,1.5);
 assert.equal(run.bar,2);assert.equal(run.life,2000);
 assert.equal(dragon.poison,0);assert.equal(dragon.frozen,0);
}
for(const b of [6,7]){
 const origin=target(),front=target(675),edge=target(250),outside=target(950.1),boss=target(711,{elite:true});
 const group=[front,edge,outside,boss];
 const p={x:600,y:470,cam:{x:0,y:0},foes:group,machine:{...origin,trail:[],delay:0,t:1,side:1}};
 P.pursue(p,b,24,15,.02,hit);
 close(front.hp,0);close(edge.hp,b===7?0:10000);close(outside.hp,10000);close(boss.hp,10000);
 if(b===7)assert.equal(p.machine.grab.others.length,1);
 p.foes=[boss];p.machine.delay=0;p.machine.grab=null;
 P.pursue(p,b,22,15,.05,hit);close(boss.hp,10000-P.blast(15)/4);
}
console.log('Petal paths, wind, healing, dragon shift, 350-unit group bite and isolated boss quarter bite OK');
