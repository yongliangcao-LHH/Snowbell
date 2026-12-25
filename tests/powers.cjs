'use strict';
const assert=require('node:assert/strict');
global.window={};global.sfx=global.say=()=>{};global.data={};global.Team={color:()=>''};
require('../island.js');global.SnowIsland=window.SnowIsland;
require('../skill-config.js');require('../battle-skills.js');global.BattleSkills=window.BattleSkills;
require('../isle-powers.js');const powers=window.IslePowers;
require('../wild.js');const wild=window.WildHunt;
const eps=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' vs '+b);
const names=['elsa','asuka','ana','saber','lan'];
function unit(x=850,kind='guard'){
 return {x,y:465,hp:5000,max:5000,r:41,kind,slow:0,root:0,frozen:0};
}
function scenario(id,a=0,b=0,clock=25,other=10,foes=[unit()]){
 const r={hp:5,shield:0,party:[id],ranks:{[id]:[a,b]},clocks:{[id]:clock},second:{[id]:other}};
 const p={x:734,y:465,cam:{x:0,y:0},foes,bad:[],spirits:{[id]:{x:734,y:465}}};
 powers.init(p,r);
 const hit=(m,n,quiet)=>{m.hp=Math.max(0,m.hp-n);if(!quiet)m.direct=(m.direct||0)+n};
 const tick=(dt=1/60)=>powers.step(p,r,dt,hit);
 const sim=t=>{for(let j=0;j<Math.round(t*60);j++)tick()};
 return {p,r,tick,sim,foes};
}
for(const id of names){
 const {r,sim,tick}=scenario(id,0,0,30,id==='asuka'?0:10,[{...unit(),elite:true}]);
 sim(29);eps(r.clocks[id],1);sim(1);eps(r.clocks[id],30);
 tick();assert.ok(r.clocks[id]<30);
 for(let k=0;k<60;k++)assert.ok(powers.secondary(id,k)>=10);
 assert.equal(powers.count(id,100),{lan:10,asuka:10,saber:12,elsa:10,ana:8}[id]);
}
for(const b of [0,1,2,3,4,5,12]){
 const {tick,foes}=scenario('elsa',0,b,25,0);
 tick();assert.equal(foes[0].frozen,[1,2,3,4,5,6,7,8][Math.min(b,7)]);
 for(const fps of [15,60,141]){
   const {tick,foes,p}=scenario('lan',0,b,25,0,[unit(1000),unit(1920)]);
   tick(1/fps);const added=unit();p.foes.push(added);
   const t=powers.moonTime(b);eps(t,[3,3.25,3.5,3.75,4,4.25,4.5,5][Math.min(b,7)]);
   for(let j=1;j<t*fps+1;j++)tick(1/fps);
   eps(5000-foes[0].hp,34*powers.scale(b+1));
   eps(foes[1].hp,5000);eps(added.hp,5000);eps(foes[0].x,800);
 }
}
{
 const {p,r,sim,tick,foes}=scenario('asuka',0,1,25,0,[unit(810,'spark')]);
 sim(1);assert.equal(foes[0].hp,0);assert.ok(p.machine);
 sim(23);assert.ok(p.machine);const m=unit();p.foes.push(m);
 sim(1);assert.equal(p.machine,null);eps(r.second.asuka,15);eps(5000-m.hp,powers.blast(2)+5000*.20/60);
 sim(14);assert.equal(p.machine,null);sim(1);assert.ok(p.machine);eps(r.clocks.asuka,15);
 tick();
}
{
 const {foes,p,sim}=scenario('elsa',1,0,0);sim(.55);
 assert.ok(foes[0].frozen>0&&p.magic.some(e=>e.kind==='spikes'));eps(5000-foes[0].hp,30*powers.scale(2)+5000*.03*.55);
}
{
 const {r,sim}=scenario('saber',0,0,25,0);
 sim(24);assert.equal(r.ward.base,1);assert.equal(r.ward.spent,0);
}
{
 const {p,r,tick}=scenario('lan',1,0,0,15,[unit(1100),unit(800),unit(950)]);
 tick();assert.equal(p.dancer.last,p.foes[1]);
 const first=p.dancer.last;
 for(let j=0;j<13;j++)tick();assert.notEqual(p.dancer.last,first);
 assert.ok(powers.invulnerable(p,r));
}
for(const a of [0,2,7,15,42]){
 const {p,sim,foes}=scenario('ana',a,0,0);sim(.4);
 assert.equal(p.magic.filter(e=>e.kind==='roseWind').length,1+Math.floor(Math.min(a,14)/2));
 assert.ok(foes[0].root>0);
 for(const id of ['ana','saber','elsa','lan']){
   const {sim,foes}=scenario(id,a,0,0);
   sim(5);
   const total=foes[0].direct;
   const k=powers.scale(a+1);
   if(id==='ana')assert.ok(total>0&&total<=54*k+1e-6);
   else if(id==='lan'){
     const slashes=Math.ceil(Math.min(5,powers.danceTime(a+1))/.21);
     eps(total,slashes*(10+40*Math.min(a,14)/14)*k/powers.scale(1+Math.min(a,14)));
   }
   else eps(total,(id==='saber'?100:30)*k);
 }
}
{
 const {p,tick,r,sim}=scenario('asuka',0,0,0,0,[]);
 tick();assert.ok(p.machine);
 const far=unit(1530);p.foes.push(far);
 tick();assert.ok(p.machine);assert.equal(r.clocks.asuka,0);
 sim(.55);assert.equal(p.machine,null);eps(5000-far.hp,powers.blast(1));
 const pool=p.magic.find(e=>e.kind==='bomb');
 assert.ok(far.x-pool.x>pool.reach&&far.x-pool.x<pool.reach+far.r);
}
let lastStrike=0;
for(let a=0;a<75;a++){
 const {p,tick,foes}=scenario('lan',a,0,0,16);
 const strikes=[];
 for(let j=0;j<605;j++){
   const old=foes[0].hp;
   tick();
   if(old>foes[0].hp)strikes.push(old-foes[0].hp);
 }
 assert.equal(strikes.length,Math.ceil((3+3*Math.min(a,14)/14)/.21-1e-7));
 assert.ok(strikes[0]>lastStrike);lastStrike=strikes[0];
 const damage=(10+40*Math.min(a,14)/14)*powers.scale(a+1)/powers.scale(1+Math.min(a,14));
 eps(5000-foes[0].hp,strikes.length*damage);assert.equal(p.dancer,null);
}
for(const [id,t] of Object.entries(wild.types)){
 const p={x:800,y:500,foes:[],room:null},r={level:1,elapsed:0,party:['ana'],help:0};
 const m=wild.spawn(p,r,null,id),base=m.max;
 assert.ok(t[2]>=.2&&t[2]<=.6);
 for(const effect of ['root','slow','frozen']){
   powers.control(m,effect,5);eps(m[effect],5*(1-t[2]));
 }
 const api={hurt(){},ring(){},fireball(){},approach(){},turn(){return 1}};
 m.x=p.x+70;r.elapsed=1200;
 for(let f=0;f<240;f++)wild.step(m,p,1/60,api,r);
 assert.ok(m.max>base&&(m.fire>0||m.mark?.t>0));assert.ok(wild.valid(wild.record(m)));
}
// Direct hit, two reflections, three reflections, and an isolated target.
for(const [rank,jumps] of [[0,1],[4,2],[8,3]]){
 const group=Array.from({length:7},(_,i)=>unit(300+90*i));
 const hit=[],p={magic:[]};
 BattleSkills.light(p,group,rank,80,(m,n)=>hit.push([group.indexOf(m),n]),()=>0);
 assert.deepEqual(hit,Array.from({length:1+jumps},(_,i)=>[i,80/2**i]));
 assert.equal(p.magic.filter(e=>!!e.from).length,jumps);
}
{
 const p={magic:[]},m=unit(),values=[];
 BattleSkills.light(p,[m],10,9,(_,n)=>values.push(n),()=>.99999);
 assert.deepEqual(values,Array(10).fill(9));
}
// Compare steady single-target output, ignoring sword contact and the release bonus.
for(let a=0;a<=20;a++){
 const dps=id=>{
   const n=BattleSkills.count(id,a);
   const factor=id==='saber'?15/(15+n*.25):id==='ana'?n*2.7:id==='lan'?(n+1)/2:n;
   return BattleSkills.power(id,a)*factor/BattleSkills.interval[id];
 };
 for(const id of ['elsa','asuka','saber','lan'])assert.ok(dps('ana')>dps(id),'Ana vs '+id+' rank '+a);
}
{
 const p={magic:[],shots:[],bad:[],t:0},ring={angle:0,left:15},o={x:0,y:0};
 const tick=dt=>BattleSkills.orbit(p,ring,dt,o,10,[],10,()=>{});
 for(let i=0;i<899;i++)assert.ok(tick(1/60));
 assert.equal(p.swords.length,12);assert.equal(p.shots.length,0);
 assert.equal(tick(1/60),false);assert.equal(p.shots.length,12);assert.equal(p.swords.length,0);
 const a=p.shots[0].angle;
 const group=[300,550,810].map(r=>({...unit(),x:r*Math.cos(a),y:r*Math.sin(a),r:15}));
 for(let j=0;j<11;j++)BattleSkills.advance(p,.075,group,(m,n)=>m.hp-=n);
 group.forEach(m=>eps(m.hp,4982));
 for(let i=0;i<6;i++){
   assert.equal(tick(.49),false);assert.equal(p.swords.length,i*2);
   assert.equal(tick(.01),i===5);assert.equal(p.swords.length,(i+1)*2);
 }
 eps(ring.left,15);
}
{
 const p={magic:[],shots:[]},m=unit(900);
 BattleSkills.cast(p,'ana',10,{x:0,y:465},[m],10,()=>{});
 const move=dt=>BattleSkills.advance(p,dt,[m],(target,n)=>target.hp-=n);
 move(.27);assert.equal(p.shots.length,8);assert.ok(p.shots.every(b=>b.kind==='bud'));
 move(.02);assert.equal(p.shots.length,24);
 assert.ok(p.shots.every(b=>b.kind==='rose'&&b.damage===9));
 for(let j=0;j<140;j++)move(.02);
 assert.equal(p.shots.length,0);eps(m.hp,5000-24*9);
 assert.equal(p.magic.filter(e=>e.kind==='bloom').length,8);
}
{
 const group=[810,980,1100].map(x=>unit(x)),p={shots:[],magic:[]};
 BattleSkills.cast(p,'asuka',10,group[0],group,10,()=>{});
 assert.equal(p.shots.length,10);p.shots.length=1;
 BattleSkills.advance(p,.03,group,(m,n)=>m.hp-=n);
 assert.deepEqual(group.map(m=>5000-m.hp),[10,6.5,0]);
 BattleSkills.cast(p,'elsa',10,group[0],group,10,()=>{});
 assert.equal(p.shots.length,10);
}
{
 const {foes,p,sim}=scenario('asuka',2,3,25,0,[{...unit(810),elite:true}]);
 sim(.35);eps(5000-foes[0].hp,powers.blast(6)/4);
 assert.ok(p.machine.grab&&!p.machine.grab.foe);
 const mob=scenario('asuka',0,0,25,0,[unit(810,'guard')]);
 mob.sim(.35);assert.equal(mob.foes[0].hp,0);assert.equal(mob.p.machine.grab.foe,'guard');
}
{
 // The first target is closer. Its follow-through must also cut the next unit.
 const {foes,p,r,tick}=scenario('lan',0,0,0,15,[unit(860),unit(972),{...unit(915),y:630}]);
 tick();assert.ok(powers.invulnerable(p,r));assert.ok(foes[0].hp<5000&&foes[0].hp===foes[1].hp);
 eps(foes[2].hp,5000);
 const rose=scenario('ana',0,0,0,15,[unit(830)]);rose.sim(.3);
 assert.ok(rose.foes[0].x===936&&rose.foes[0].root>0);
}
{
 const p={x:800,y:500,foes:[],room:'ana'},r={party:['elsa'],rescued:[],level:1,elapsed:0};
 const m=wild.spawn(p,r,null,'briar');m.hp=m.max/2;
 const original=wild.record(m);
 window.SkillBook.apply({'enemy.palace':200,'enemy.rescue':[5,6,6,8]});
 const changed=wild.spawn(p,r,original);
 assert.equal(changed.max,245*5);assert.equal(changed.hp,changed.max/2);
 const tuned=wild.record(changed);
 window.SkillBook.apply({});
 assert.equal(wild.spawn(p,r,tuned).hp,original.hp);
}
for(const type of Object.values(wild.guardFor)){
 const r={party:['elsa'],rescued:[],level:1,elapsed:0,help:0};
 let earlier;
 for(let tier=1;tier<=4;tier++){
   const p={x:800,y:500,foes:[],room:'asuka'};
   const m=wild.spawn(p,r,earlier,type);
   assert.equal(m.tier,tier);assert.equal(m.max,290*[0,2,3,4,5][tier]);
   eps(m.hp/m.max,earlier?.hp? .5:1);
   assert.equal(m.resist,[0,.2,.35,.5,.6][tier]);
   m.hp=m.max/2;earlier=wild.record(m);
   let rays=0;m.mark={x:860,y:500,t:.01,zones:[]};
   wild.step(m,p,.04,{hurt(){},fireball(){rays++},ring(){},turn:()=>0},r);
   assert.equal(rays,(tier-1)*3+(type==='nova'?11:0));
   // 'Later' is still a rescue. Recruiting the same ally must not count twice.
   r.rescued.push(['ana','saber','lan','asuka'][tier-1]);
 }
 r.party.push('ana');assert.equal(wild.stage(r),4);
}
console.log('Shared shots, split, release, quarter bites, dash path, push and 20 guardian combinations passed');
const dragon=unit(1000,'dragon');powers.control(dragon,'frozen',5);eps(dragon.frozen,1.5);
console.log('All 5 talent cycles, skills, 15s rebuild, 3-5s moon, damage budgets and 6 elites passed');
