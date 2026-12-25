'use strict';
const assert=require('node:assert/strict');
global.window=global;global.sfx=global.say=()=>{};
for(const file of ['skill-config','battle-skills','isle-powers','dragon-fight','balance'])require('../'+file+'.js');
const S=BattleSkills,P=IslePowers;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
const enemy=(x,kind='spark')=>({x,y:400,r:10,kind,hp:5000,max:5000,frozen:0});
for(const [lv,xp] of [[1,5],[2,6],[8,54],[15,201],[35,1161],[99,9609],[999,996009]])assert.equal(S.xpCost(lv),xp);
for(const id of Object.keys(S.names)){
 for(let a=1;a<=7;a++)assert.ok(S.power(id,a,1+a)>S.power(id,a-1,a));
 for(let lv=2;lv<=999;lv++){
   const a=Math.min(7,lv-2);
   assert.ok(S.power(id,a,lv)>S.power(id,a,lv-1));
   assert.ok(S.ultimate(S.base[id],lv)>S.ultimate(S.base[id],lv-1));
 }
 assert.equal(S.count(id,7),S.count(id,999));
 assert.equal(P.secondary(id,7),P.secondary(id,999));
}
for(let lv=16;lv<=999;lv++){
 for(const fn of [P.scale,S.mastery,S.poisonRate])assert.ok(fn(lv)>fn(lv-1));
 assert.equal(S.rageTime(lv),8);
}
// Capacity depends on skill rank alone. Only the last hit emits a wave.
{
 const p={magic:[]},o={x:15,y:20};
 const hit=()=>S.block(p,p,o);
 p.ward=S.ward(2);
 assert.ok(hit());assert.equal(S.wardLeft(p.ward),2);
 p.ward=S.restoreWard(7,p.ward);
 assert.equal(S.wardLeft(p.ward),9);
 p.ward=S.addLayers(p.ward,2);
 assert.equal(S.wardLeft(p.ward),11);
 for(let n=10;n>=1;n--){assert.ok(hit());assert.equal(S.wardLeft(p.ward),n);assert.equal(p.magic.length,0)}
 assert.ok(hit());assert.equal(p.ward,null);assert.equal(p.magic.length,1);near(p.magic[0].damage,240);
 assert.ok(!hit());
 SkillBook.apply({'saber.wardLayers':[3,4,5,6,7,8,9,12],'saber.breakDamage':37.5});
 p.ward=S.addLayers(null,2);hit();p.ward=S.ward(0,p.ward);
 assert.equal(S.wardLeft(p.ward),4);
 while(p.ward)hit();
 near(p.magic[1].damage,187.5);
 SkillBook.apply({});
}
for(const rate of [0,50]){
 SkillBook.apply(rate?{'asuka.rate':rate}:{});
 for(const hz of [15,60,141])for(const lv of [1,2,8,14,15,30]){
   const duration=S.rageTime(lv),dt=1/hz;
   near(duration,5+3*Math.min(14,lv-1)/14);
   let attackTime=0;
   for(let i=0;i<11*hz;i++)attackTime+=S.rageRate(duration-i*dt,dt);
   near(attackTime,11+rate/100*duration);
 }
}
SkillBook.apply({});
assert.equal(SkillBook.values.asuka.radiation,0);
SkillBook.apply({'asuka.radiation':1});
for(const rage of [false,true])for(let a=0;a<=7;a++){
 const p={magic:[],shots:[]},radius=174+4*a;
 const group=[enemy(400),enemy(400+radius+10),enemy(400+radius+10.01)];
 const hit=(m,n,kind,b)=>{assert.equal(!!b.rage,rage);m.hp-=n};
 S.cast(p,'asuka',a,group[0],group,100,hit,rage);
 assert.equal(p.shots[0].size,56);
 p.shots.length=1;S.advance(p,.2,group,hit);
 const n=rage?180:100;
 near(group[0].hp,5000-n);near(group[1].hp,5000-.65*n);near(group[2].hp,5000);
 assert.equal(S.fallout(p).length,Number(rage));
 if(!rage)continue;
 const q=p.magic.find(S.zone);assert.equal(q.reach,radius);q.t=2;
 S.residue(p,group[0],radius);
 const copy={magic:[]};S.restoreFallout(copy,JSON.parse(JSON.stringify(S.fallout(p))));
 assert.equal(copy.magic.length,1);assert.equal(copy.magic[0].kind,'residue');near(copy.magic[0].t,0);
 S.detonate(copy,group[0],380);
 S.irradiate(copy,1,group,(m,d)=>m.hp-=d);
 near(group[0].hp,5000-n-1000);
}
for(const rage of [false,true]){
 const z={wave:0,waves:[0,1],hero:'asuka',spent:{}},c={index:3,max:200};
 near(SnowBalance.first(z,c,200,z.spent,rage),rage?27:15);
 assert.equal(SnowBalance.first(z,c,200,z.spent,rage),0);
}
// Changing the toggle in flight only affects the next salvo. Cover the tower
// damage limit, serialization, and the independent Unit-02 ground effect.
for(const td of [false,true])for(const enabled of [0,1]){
 const config={'asuka.area':50,'asuka.enlarge':50,'asuka.power':25,'asuka.radiation':enabled};
 SkillBook.apply(config);
 const p={shots:[],magic:[],hero:'asuka',wave:0,waves:[0,1],spent:{}};
 const group=[enemy(400),enemy(710),enemy(714)];
 group.forEach((m,i)=>m.index=i);
 const damage=(m,n)=>{m.hp-=n};
 const hit=td?(m,n,kind,b)=>damage(m,SnowBalance.first(p,m,n,p.spent,b.rage)):damage;
 S.cast(p,'asuka',7,group[0],group,td?15:100,hit,true);
 assert.ok(p.shots.every(b=>b.reach===303&&b.size===84&&b.radiation===enabled));
 p.shots.length=1;
 if(td){
   const saved=JSON.stringify({...p.shots[0],to:0});
   p.shots[0]={...JSON.parse(saved),to:group[0]};
 }
 SkillBook.apply({...config,'asuka.radiation':1-enabled});
 S.advance(p,.2,group,hit);
 const n=td?18.75:125;
 near(group[0].hp,5000-n);near(group[1].hp,5000-.65*n);near(group[2].hp,5000);
 assert.ok(p.magic.some(e=>e.kind==='burst'&&e.rage&&e.reach===303));
 assert.equal(S.fallout(p).length,enabled);
 const copy={magic:[]};
 S.restoreFallout(copy,JSON.parse(JSON.stringify(S.fallout(p))));
 S.irradiate(copy,1,group,damage);
 near(group[0].hp,5000-n-enabled*1000);
 const unit=enemy(1200);
 S.detonate(p,unit,380);
 S.irradiate(p,1,[unit],damage);near(unit.hp,4000);
 assert.equal(S.fallout(p).filter(q=>!q.minor).length,1);
}
{
 // Legacy tower saves have no per-missile toggle.
 SkillBook.apply({'asuka.radiation':0});
 const p={magic:[],shots:[]},m=enemy(400),hit=(m,n)=>{m.hp-=n};
 S.cast(p,'asuka',7,m,[m],10,hit,true);
 p.shots.length=1;delete p.shots[0].radiation;
 S.advance(p,.2,[m],hit);
 assert.equal(S.fallout(p).length,1);
 p.magic[0].t=2;
 S.cast(p,'asuka',7,m,[m],10,hit,true);
 S.advance(p,.2,[m],hit);
 assert.equal(S.fallout(p)[0].t,2); // Disabled salvos must not renew old pools.
}
SkillBook.apply({});
// Use actual phase transitions. Both kinds of arrow hit must leave existing controls intact.
{
 const dragon=enemy(400,'dragon'),nearby=enemy(420),p={boss:dragon,shots:[],magic:[]};
 const r={party:['elsa']};SkyDragon.start(r);
 const hit=(m,n)=>m===dragon?SkyDragon.strike(p,r,n):m.hp-=n;
 for(let phase=1;phase<=3;phase++){
   assert.equal(r.bar,phase);Object.assign(dragon,{x:400,y:400});
   for(const frozen of [0,.23,2.4]){
     const previous=r.life;dragon.frozen=frozen;nearby.frozen=0;
     for(const target of [dragon,nearby]){
       S.cast(p,'elsa',7,target,[target],20,hit);p.shots.length=1;p.shots[0].to=target;
       S.advance(p,.03,[dragon,nearby],hit);near(dragon.frozen,frozen);
     }
     near(previous-r.life,30);near(nearby.frozen,2);
   }
   dragon.frozen=0;
   S.frostContact(S.blizzard(p,dragon,7,15),dragon,.1,()=>{});
   near(dragon.frozen,2.4);
   if(phase<3){SkyDragon.strike(p,r,1e6);SkyDragon.transition(p,r,3)}
 }
}
console.log('Levels 1-999, XP, active ward, rage timing, rocket damage, radiation switch, independent self-destruct and all three dragon phases passed');
