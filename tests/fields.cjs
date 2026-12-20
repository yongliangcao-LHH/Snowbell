'use strict';
// Boundary checks for the combat clock, hero growth and area damage.
const assert=require('node:assert/strict');
global.window=global;
global.sfx=global.say=()=>{};
global.Team={color:()=>''};global.data={reduced:false};
for(const name of ['island','skill-config','battle-skills','isle-powers','wild','dragon-fight'])require('../'+name+'.js');
const s=BattleSkills,powers=IslePowers;
const close=(a,b,eps=.000001)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const monster=(x,y=450,extra={})=>({x,y,hp:10000,max:10000,r:10,...extra});
assert.deepEqual(Array.from({length:11},(_,i)=>s.xpCost(i+1)),[5,6,9,14,21,30,41,54,69,86,105]);
assert.equal(s.xpCost(99),9609);
for(let a=0;a<=7;a++){
 for(const id of Object.keys(s.names)){
   assert.ok(s.count(id,a)<=s.count(id,a+1));
   assert.ok(s.power(id,7,16)>s.power(id,7,15));
 }
 if(a){
   assert.ok(s.orbitRadius(a)>s.orbitRadius(a-1)&&s.spin(a)>s.spin(a-1));
   assert.ok(s.frostTime(a)>s.frostTime(a-1)&&s.frostReach(a)>s.frostReach(a-1));
   assert.ok(s.moonTime(a)>s.moonTime(a-1));
 }
 assert.equal(powers.secondary('saber',a),18);
 for(const unit of [s.ISLE_HIT,s.TOWER_HIT]){
   const p={magic:[]},owner={ward:s.ward(a,unit)},center={x:400,y:450};
   for(let j=0;j<=a;j++){
     assert.equal(s.absorb(p,owner,center,unit),true);
     if(j<a){
       assert.equal(p.magic.length,0);assert.equal(owner.ward.absorbed,(j+1)*unit);
       owner.ward=s.ward(a,unit,owner.ward.absorbed);
     }
   }
   assert.equal(owner.ward,null);assert.equal(p.magic.length,1);
   const e=p.magic[0],near=monster(403),mid=monster(708),far=monster(1600,1000),miss=monster(1680);
   assert.equal(e.damage,(a+1)*unit/5);assert.ok(!s.absorb(p,owner,center,unit));
   for(let j=0;j<28;j++){
     const prev=e.t;e.t+=.06;
     s.ripple(e,prev,[near,mid,far,miss],(m,n)=>m.hp-=n);
     if(j===0){assert.equal(mid.hp,10000);assert.equal(near.hp,10000-e.damage)}
   }
   assert.deepEqual([near,mid,far,miss].map(m=>10000-m.hp),[e.damage,e.damage,e.damage,0]);
 }
}
assert.equal(s.orbitRadius(8),s.orbitRadius(7));
{
 const p={cam:{x:3000,y:2100},magic:[]};
 const far=monster(4599,3099),outside=monster(4830,2430);
 s.shockwave(p,{x:3020,y:2140},80);
 p.cam.x+=480;
 const e=p.magic[0];
 for(let i=0;i<40;i++){
   const before=e.t;e.t+=.05;s.ripple(e,before,[far,outside],(m,n)=>m.hp-=n);
 }
 assert.equal(far.hp,9920);assert.equal(outside.hp,10000);
}
assert.equal(powers.danceTime(1),4);assert.equal(powers.danceTime(8),7);assert.equal(powers.danceTime(15),10);assert.equal(powers.danceTime(99),10);
for(const fps of [15,60,120]){
 const mob=monster(400),boss=monster(420,450,{elite:true,resist:.4}),dragon=monster(430,450,{kind:'dragon'});
 const elsa={x:400,y:450},p={spirits:{elsa},foes:[mob,boss],boss:dragon,iceTrail:[]};
 const r={maxLife:10000,ranks:{elsa:[7,7]}};
 const tick=()=>powers.iceField(p,r,1/fps,(m,n)=>m.hp-=n);
 for(let i=0;i<fps;i++){elsa.x=i%2?400:500;tick()}
 assert.deepEqual([mob,boss,dragon].map(m=>Math.round(10000-m.hp)),[300,100,10]);
 close(mob.iceSlow,.6);close(boss.iceSlow,.36);close(dragon.iceSlow,.18);
 assert.equal(p.iceTrail[0].radius,s.frostReach(7)/2);
 elsa.x=1350;
 for(let j=0;j<5*fps-1;j++)tick();
 close(mob.iceSlow,.6);
 tick();tick();assert.equal(mob.iceSlow,0);
 const hp=mob.hp;
 for(let j=0;j<fps;j++)tick();
 close(mob.hp,hp);assert.equal(p.iceTrail.length,1);
}
{
 // Screen corners are farther than the old radial area. Keep off-screen objects intact.
 const inside=monster(1700,1080),outside=monster(1900,500);
 const p={x:600,y:500,cam:{x:110,y:100},foes:[inside,outside],bad:[{x:1550,y:1040,r:7},{x:1800,y:450,r:7}],
    spirits:{elsa:{x:550,y:440}}};
 const r={party:['elsa'],ranks:{elsa:[0,0]},clocks:{elsa:0}};
 powers.init(p,r);
 for(let j=0;j<25;j++)powers.step(p,r,.02,(m,n)=>m.hp-=n);
 assert.ok(inside.frozen>0);assert.equal(inside.hp,9950);assert.equal(outside.hp,10000);
 assert.equal(p.bad.length,1);assert.equal(p.bad[0].x,1800);
}
{
 // Pan in both directions during wind-up. The hero moves into a new
 // viewport, but the ground, targets and fireballs use the original one.
 const west=monster(125,145),east=monster(1890,1205);
 const p={x:760,y:540,cam:{x:100,y:100},foes:[west,east],spirits:{elsa:{x:760,y:540}},
   bad:[{x:125,y:145,r:6},{x:1890,y:1205,r:6}]};
 const r={party:['elsa'],ranks:{elsa:[0,0]},clocks:{elsa:0}};
 powers.init(p,r);
 const tick=()=>powers.step(p,r,.02,(m,n)=>m.hp-=n);
 tick();
 const cast=p.magic.find(e=>e.kind==='spikes'),roots=()=>cast.spikes.map(q=>[cast.x+q.x,cast.y+q.y]);
 const before=roots();
 for(let j=0;j<30;j++){
   p.cam.x+=13;p.cam.y+=6;p.spirits.elsa.x+=8;tick();
 }
 assert.deepEqual(roots().slice(0,before.length),before);
 assert.deepEqual(roots().at(-1),[125,145]);
 assert.equal(west.hp,9950);assert.equal(east.hp,10000);
 assert.deepEqual(p.bad,[{x:1890,y:1205,r:6}]);
 const hitRoots=roots();
 west.x+=250;
 for(let j=0;j<27;j++){p.cam.x-=9;p.cam.y-=5;tick()}
 assert.deepEqual(roots(),hitRoots);
}
{
 const p={x:260,y:490,cam:{x:70,y:50},foes:[monster(480)],bad:[],
   spirits:{ana:{x:260,y:490},lan:{x:265,y:492},saber:{x:260,y:495}}};
 const r={party:['ana','lan','saber'],ranks:{ana:[0,0],lan:[0,0],saber:[0,0]},
   clocks:{ana:0,lan:0,saber:0},second:{lan:0}};
 powers.init(p,r);
 const tick=()=>powers.step(p,r,.02,()=>{});
 tick();
 const find=kind=>p.magic.find(e=>e.kind===kind),wind=find('roseWind'),scar=find('slash');
 const origin=()=>['moon','sword','slash'].map(k=>[find(k).x,find(k).y]);
 const start=origin(),from={...scar.from},to={...scar.to},x=wind.x,y=wind.y;
 p.cam.x+=700;p.cam.y+=400;
 tick();
 assert.deepEqual(origin(),start);assert.deepEqual(scar.from,from);assert.deepEqual(scar.to,to);
 assert.deepEqual(p.dancer.sky,{x:70,y:50});
 close(Math.hypot(wind.x-x,wind.y-y),390*.02);
 assert.deepEqual(wind.bounds,{x:70,y:50});
}
console.log('Cast-space spikes, fireballs, moon, sword beam, slash and tornado across camera pans passed');
for(const fps of [15,60,120]){
 const pool={x:730,y:450},mob=monster(420),boss=monster(490,450,{elite:true}),dragon=monster(655);
 const p={magic:[],boss:dragon};
 s.detonate(p,pool,313);s.detonate(p,pool,313);
 const tick=hero=>{
   const dose=s.irradiate(p,1/fps,[mob,boss,dragon],(m,n)=>m.hp-=n,hero,10000);
   for(const e of p.magic)e.t+=1/fps;
   return dose;
 };
 let taken=0;
 for(let n=0;n<fps;n++)taken+=tick(pool);
 close(taken,.01);
 for(const [m,hp] of [[mob,8000],[boss,9500],[dragon,9900]])close(m.hp,hp);
 const old=s.fallout(p);p.magic=[];s.restoreFallout(p,old);
 assert.deepEqual(s.fallout(p),old);
 assert.equal(s.irradiate(p,1/fps,[],()=>{},pool,10000,true),0);
 mob.x=1100;
 for(let n=0;n<10*fps;n++)assert.equal(tick(mob),0);
 close(mob.hp,8000);close(boss.hp,7500);close(dragon.hp,9500);
}
console.log('Radiation on four kinds of target, overlapping, leaving, saving, invulnerability and expiry passed');
for(let tier=0;tier<=4;tier++){
 const p={x:740,y:400,foes:[],room:tier?'saber':null};
 const r={elapsed:0,level:1,party:['elsa'],rescued:['ana','lan','asuka'].slice(0,Math.max(0,tier-1)),help:0};
 const m=WildHunt.spawn(p,r,null,'guard');m.x=p.x;m.y=p.y;
 const frames=[],api={hurt(){},turn:()=>0,approach(){},fireball(){},ring(){}};
 for(let f=0;f<3600;f++){
   api.ring=()=>frames.push(f);
   WildHunt.step(m,p,1/120,api,r);
 }
 const mean=(frames.at(-1)-frames[0])/120/(frames.length-1);
 close((1.2+2.8/(1+.08*Math.max(0,tier-1)))/mean,[2.6,2.6,3.2,3.75,4.8][tier],.04);
}
for(const [phase,freq] of [2.5,3.6,4.8].entries()){
 const r={party:Array(5),fury:phase>0,reborn:phase===2};
 const p={x:740,y:460,boss:{x:1300,y:510,flash:0},flight:0,fire:0,warnings:[],pattern:0};
 const intervals=[],api={spawn(){},hurt(){},fireball(){},ring(){}};
 let old=-1;
 for(let f=0;f<1200;f++){
   const pattern=p.pattern;
   SkyDragon.tick(p,r,1/120,api);
   if(p.pattern!==pattern){
     if(old>=0)intervals.push((f-old)/120);
     old=f;
   }
 }
 close(intervals[0],[2.75,2.2,2.81][phase]/freq,.012);
 assert.ok(intervals.length>=6);
}
console.log('XP, 8 ranks, exact shield return, ice percentages at 3 frame rates, screen edges and measured boss cadences passed');
