'use strict';
// Change one editable value at a time. Compare only the resulting combat state,
// never the schema, the draft, or the contents of the loaded configuration.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.argv[2]||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
global.window=global;const noop=()=>'';
for(const k of ['saveKey','addEventListener','sfx','sparkle','say','svg','g','icon','circ','gl','path','img','repeat','animate'])global[k]=noop;
Object.assign(global,{IsleArt:{},SnowSummon:{play:()=>true},FrostArt:{foe:noop},data:{reduced:true},star:'',
 document:{addEventListener:noop},$:()=>null,game:{querySelectorAll:()=>[]},Team:{color:noop,name:noop}});
for(const file of ['skill-config','battle-skills','balance','island','wild','dragon-fight','myth-fight'])vm.runInThisContext(read(file));
vm.runInThisContext(read('isle-powers').replace('return {init,join,step','return {advance,talent,castSecond,init,join,step'));
vm.runInThisContext(read('dragon').replace('return {start,stop,reset,act,hasSave,retune};',
  'return {use(p,r){scene=p;run=r},unleash,collect,attack,hurt};')
  .replace(/function (hud|save|render)\(\)\{/g,'function $1(){return;'));
vm.runInThisContext(read('defense').replace('return {names,start,act,stop,retune};',
  'return {use(p){z=p},cloudLife,duration,act,impact,startBlizzard,hitFirst,detonate};')
  .replace('function persist(){','function persist(){return;')
  .replace('function cleanse(c,num,fromFriend=false,quiet=false,meal=null){','function cleanse(c,num){c.hp-=num;return;'));
const S=BattleSkills,P=IslePowers,Book=SkillBook;
const mob=(x=434,y=460,type='spark')=>({x,y,r:8,hp:1e5,max:1e5,kind:type,frozen:0,root:0,iceSlow:0});
const add=(m,n)=>{m.hp-=n};
function world(id,rank,lv){
 const o={x:400,y:460},m=mob(),p={...o,cam:{x:0,y:0},spirits:{[id]:o},foes:[m],bad:[],shots:[],swords:[],parry:0,
   gems:[],fx:[],t:0,mode:'active',sound:1,attack:{[id]:0},hit:0,flight:0,fire:100,warnings:[]};
 const r={party:[id],order:[id],hp:1,shield:0,charge:120,ranks:{[id]:[rank,rank]},bonus:{[id]:lv-1-2*rank},
    second:{[id]:9},clocks:{[id]:9},life:1e5,maxLife:1e5,help:0};
 P.init(p,r);Dragon.use(p,r);
 return {m,p,r,o};
}
function enemyResult(f,index){
 const out=[],r={level:13,elapsed:600,explored:480,party:['elsa','ana'],myth:false};
 for(const myth of [false,true])for(const area of [false,true]){
   r.myth=myth;
   for(const kind of ['spark','mage','wing','guard'])out.push(S.mobLife(kind,r,area));
 }
 for(const tier of [0,1,2,3,4])out.push(WildHunt.health(r,tier,false));
 out.push(WildHunt.health(r,0,true));
 const battle={party:Array(f.key==='base'?index+1:3),myth:false};
 SkyDragon.start(battle);
 for(const bar of [1,2,3])out.push(SkyDragon.capacity(battle,bar));
 battle.myth=true;
 for(let seals=0;seals<4;seals++)out.push(SkyDragon.capacity({...battle,seals},1));
 for(const bar of [1,2,3]){
   const state={...battle,seals:4,bar,life:10};
   out.push(SkyDragon.capacity(state,bar));
   const p={x:240,y:500,flight:0,pattern:4,boss:{x:1100,y:450,r:80,flash:0},warnings:[]};
   MythFight.init(p,state);p.fire=1;
   const api={hurt:noop,fireball:noop,ring:noop};
   MythFight.tick(p,state,.05,api);
   out.push(p.fire,p.boss.x);
   if(bar===3){p.fire=0;MythFight.tick(p,state,.05,api);out.push(state.life)}
 }
 Guard.use({level:7,wave:7,waves:Array(8)});
 for(const type of ['p','d','s','b',undefined])out.push(Guard.cloudLife(type));
 return out;
}
function result(f,index){
 if(f.hero==='enemy')return enemyResult(f,index);
 const h=f.hero,id=h==='common'?'elsa':h,a=f.initial.length===8?index:f.id==='asuka.unlock'?6:7,lv=f.initial.length===15?index+1:25;
 const {m,p,r,o}=world(id,a,lv),out=[];
 const dragon=mob(400,460,'dragon'),elite={...mob(),elite:true};
 const enemies=[m,elite,dragon];
 if(f.section==='td'){
   const z={hero:id,a,b:a,mode:'wave',clouds:[],friend:'elsa',pending:true};
   Guard.use(z);
   if(id==='elsa'){z.magic=[];Guard.startBlizzard(8);out.push(z.storm.reach)}
   out.push(Guard.duration(0),SnowBalance.strength(id,0),SnowBalance.strength(id,7));
   for(const c of [{max:1e4},{max:1e4,witch:true},{max:1e4,king:true},{max:10}]){
     for(const i of [0,1])out.push(SnowBalance.budget(id,i,c,6,8));
   }
   z.hero='lan';z.magic=[];
   for(const witch of [false,true]){
     const c={el:{},hp:200,witch};z.clouds=[c];Guard.act('td-cloud0',c.el);out.push(c.hp);
   }
   z.clouds=[{witch:true,hp:50},{witch:true,hp:500}];Guard.impact();out.push(...z.clouds.map(c=>c.hp));
   return out;
 }
 if(f.section==='u'||h==='common'){
   p.boss=dragon;m.guardian=true;
   r.hp=0;if(f.key==='cap')r.ward=S.addLayers(null,3);
   Dragon.unleash(id);
   out.push(r.life,m.hp,r.hp,S.wardLeft(r.ward),p.protect,p.chill,p.spawn);
   SkyDragon.tick(p,r,.1,{hurt:noop});out.push(p.flight);
   p.gems=[{...o,potion:true,t:1}];r.charge=0;Dragon.collect(.1);out.push(r.charge);
   Dragon.collect(999);out.push(r.charge);
   if(h!=='common')return out;
 }
 if(h==='common'){
   const {p:arena,r:team}=world('elsa',7,25);
   arena.boss=mob(400,460,'dragon');
   team.party=Array(index+1).fill('elsa');team.second.elsa=0;
   P.step(arena,team,.01,add);out.push(arena.boss.hp,arena.boss.frozen);
 }
 if(f.section==='a'||h==='common'||f.section==='p'){
   const {p:z}=world(id,a,lv);
   Dragon.attack(.01);out.push(z.attack[id],z.shots[0]?.damage,z.shots[0]?.x,z.shots[0]?.size,z.foes[0].hp);
   out.push(S.power(id,a,lv),S.mastery(lv),S.rageRate(8,.2));
   if(id==='lan'){
     for(const random of [0,.9999]){
       const wave={magic:[]},group=Array.from({length:7},(_,j)=>mob(440+100*j));
       S.light(wave,group,a,30,add,()=>random);out.push(wave.magic.length,group.map(m=>m.hp));
     }
   }else{
     m.x=1100;
     S.cast(p,id,a,o,[m],100,add,id==='asuka');
     out.push(p.shots.length,p.shots[0].size,p.shots[0].damage);
     p.shots.length=1;S.advance(p,.05,[m],add,lv);
     out.push(p.shots[0]?.x);
     if(id==='ana'){
       S.advance(p,.31,[m],add,lv);out.push(p.shots.length,p.shots[0]?.size,p.shots[0]?.x,p.shots[0]?.damage);
       S.advance(p,.01,[m],add,lv);out.push(p.shots[0]?.x);
     }else{
       elite.x=dragon.x=1105;
       S.advance(p,2,enemies,add,lv);
       out.push(m.hp,elite.hp,m.frozen,dragon.frozen,p.magic.map(e=>[e.kind,e.reach,e.life]));
     }
   }
   if(id==='saber'){
     const ring={left:.05,angle:0},target=mob(400+S.orbitRadius(a)),q={magic:[],shots:[],t:0,parry:0,bad:[{...target,age:0}]};
     S.orbit(q,ring,.01,o,a,[target],100,add);
     out.push(q.swords.length,q.swords[0]?.x,q.swords[0]?.size,ring.angle,target.hp,target.cut,q.parry);
     // A grazing hit, a passing fireball, and an enemy just beside the released blade.
     const near=mob(400+S.orbitRadius(a)+55),probe={magic:[],shots:[],t:0,parry:0,bad:[{...near,age:0}]};
     S.orbit(probe,{left:1,angle:0},0,o,a,[near],100,add);
     out.push(near.hp,probe.parry);
     S.orbit(q,ring,.05,o,a,[target],100,add);out.push(q.shots[0]?.damage);
     const b=q.shots[0],edge=mob(b.x+80*Math.cos(b.angle)-43*Math.sin(b.angle),b.y+80*Math.sin(b.angle)+43*Math.cos(b.angle));
     S.advance(q,.2,[edge],add);out.push(q.shots[0]?.x,edge.hp);
     S.advance(q,1.37,[],add);out.push(q.shots.length);
     let frames=0;
     while(frames<300&&!S.orbit(q,ring,.05,o,a,[],100,add))frames++;
     out.push(frames,ring.left);
   }
 }
 if(f.section==='p'){
   m.x=415;elite.x=420;dragon.x=425;p.boss=dragon;p.foes=[m,elite];
   if(id==='elsa'){
     P.iceField(p,r,.2,add);out.push(m.iceSlow,m.hp,elite.hp,dragon.hp,p.iceTrail[0].radius);
     o.x=1499;P.iceField(p,r,3.5,add);out.push(m.hp);
   }
   if(id==='ana')for(const target of enemies){
     S.poison(target,lv);S.tickPoison(target,.1,add,target===dragon?r.maxLife:0);out.push(target.hp,target.poison);
   }
   if(id==='asuka'){
     p.machine={...o,reach:500};P.talent(id,p,r,add);out.push(r.rage);
     if(f.id==='asuka.exposure')p.magic.find(S.zone).t=5.5;
     S.irradiate(p,.1,enemies,add,r.maxLife);out.push(m.hp,elite.hp,dragon.hp);
   }
 }
 if(f.section==='b'||f.section==='t'){
   out.push(P.secondary(id,a));
   const r2={party:[id],ranks:r.ranks,second:{},clocks:{}};P.join(r2,id);out.push(r2.clocks[id]);
   if(id==='asuka'){
     for(const [dist,delay,boss] of [[30,0,false],[30,0,true],[144,0,true],[900,0,false],[900,.6,false],[900,1.3,false],[900,5,false]]){
       const target={...mob(400+dist),elite:boss};
       const q={...o,cam:p.cam,foes:[target],machine:{...o,t:0,trail:[],delay:0}};
       P.pursue(q,a,delay||20,lv,.05,add);
       out.push(q.machine.x,q.machine.delay,q.machine.grab?.radius,q.machine.reach,target.hp,q.machine.alert);
     }
     p.machine={...o,reach:500};P.talent(id,p,r,add);out.push(m.hp,r.second[id]);
   }else if(f.section==='b'){
     P.castSecond(id,p,r);
     const e=p.magic[0];out.push(r.hp,e?.life,e?.reach,S.wardLeft(r.ward));
     if(id==='saber'){
       while(r.ward)S.block(p,r,o);const wave=p.magic.at(-1);out.push(wave.damage,wave.life);
     }else{
       P.advance(p,e,.03,add);out.push(m.x,m.hp,m.frozen);
     }
   }else{
     p.bad=[mob()];p.foes.push(mob(415,501));
     P.talent(id,p,r,add);
     const group=p.magic.slice();out.push(group.length,group[0].life,P.invulnerable(p,r),group[0].width);
     if(id==='ana'){
       // Each wind crosses the same foe. A separate target only touches its edge.
       const edge=mob(400,558);p.room=true;p.foes=[m,edge];m.x=410;
       for(const e of group){m.x=410;P.advance(p,e,.02,add);out.push(e.x,m.x,m.hp,m.root,edge.hp,edge.root)}
     }else{
       for(const e of group)P.advance(p,e,1,add);
       out.push(m.hp,m.frozen,p.bad.length,group[0].next,p.foes[1].hp);
     }
   }
 }
 return out;
}
const savedRandom=Math.random;
const misses=[],totals={},trials=[];
for(const f of Book.fields){
 const n=Array.isArray(f.initial)?f.initial.length:1;
 for(let index=0;index<n;index++){
   const v=Book.clone(f.initial),old=n>1?v[index]:v;
   const change=old===f.max?Math.max(f.min,old-1):Math.min(f.max,old+Math.max(1,Math.round(old*.35)));
   const val=f.id==='asuka.unlock'?1:f.id==='ana.damage'?10:
     f.id==='saber.cap'?1:f.id==='ana.width'?200:f.id==='lan.width'?90:f.id==='asuka.warning'?2:change;
   if(n>1)v[index]=val;
   const probe=()=>{Math.random=()=>.28;return JSON.stringify(result(f,index))};
   Book.apply({});const before=probe();
   Book.apply({[f.id]:n>1?v:val});const after=probe();
   if(before===after)misses.push(f.id+(n>1?'@'+(index+1):''));
   totals[f.hero]=(totals[f.hero]||0)+1;
   trials.push({id:f.id,index,ok:before!==after});
 }
}
Math.random=savedRandom;Book.apply({});
console.log('Combat perturbations',Book.fields.length,'parameters',trials.length,'individual values',totals);
assert.deepEqual(misses,[]);

let edges=0;
function boundary(x,r){
 return [0,r+7.99,r+8.01].map((d,index)=>({...mob(x+d),index}));
}
function damage(group){
 const [center,inside,outside]=group;
 assert.ok(center.hp<center.max&&inside.hp<inside.max);
 assert.equal(outside.hp,outside.max);edges++;
}
function radiation(p,origin,r){
 const group=[mob(origin.x+r-.01),mob(origin.x+r+.01)];
 assert.equal(p.magic.find(S.zone).reach,r);
 S.irradiate(p,.25,group,add);
 assert.equal(group[0].hp,95000);assert.equal(group[1].hp,100000);edges++;
}
for(const td of [false,true]){
 for(const a of [0,3,7])for(const rage of [false,true])for(const area of [0,25,150]){
   const radius=80+20*a,reach=radius*(rage?1+area/100:1);
   const q=Book.fields.find(f=>f.id==='asuka.radius').initial.slice();q[a]=radius;
   Book.apply({'asuka.radius':q,'asuka.area':area,'asuka.extra':4,'asuka.radiation':1,'asuka.enlarge':0,'asuka.size':40});
   const {p,o}=world('asuka',a,15),clouds=boundary(450,reach);
   Object.assign(p,{hero:'asuka',wave:0,waves:[0,1],clouds,spent:{}});
   Guard.use(p);
   const hit=td?Guard.hitFirst:add;
   S.cast(p,'asuka',a,o,clouds,10,hit,rage);
   assert.equal(p.shots.length,S.count('asuka',a)+(rage?4:0));
   assert.ok(p.shots.every(b=>b.size===40&&b.reach===reach));
   // A slider change while the missile is in the air must not move its boundary.
   Book.apply({});p.shots.length=1;
   S.advance(p,.3,clouds,hit);
   damage(clouds);
   assert.equal(p.magic.find(e=>e.kind==='burst').reach,reach);
   if(rage)radiation(p,clouds[0],reach);
   else assert.equal(p.magic.filter(S.zone).length,0);
 }
 for(const lv of [1,7,15]){
   const a=(lv-1)/2,reach=60+10*lv;
   const q=Book.fields.find(f=>f.id==='asuka.reach').initial.slice();q[lv-1]=reach;
   Book.apply({'asuka.reach':q});
   const {p,r,o}=world('asuka',a,lv);
   p.machine={...o,t:0,delay:1,trail:[],spent:{}};p.foes=boundary(o.x,reach);
   P.pursue(p,a,.01,lv,0,add);
   if(td){
     Object.assign(p,{a,b:a,hero:'asuka',wave:0,waves:[0,1],clouds:p.foes,unit:p.machine});
     Guard.use(p);Guard.detonate();
   }else P.talent('asuka',p,r,add);
   damage(p.foes);radiation(p,o,reach);
 }
}
for(const changes of [{'asuka.radius':Array(8).fill(0)},{'asuka.exposure':0}]){
 Book.apply({'asuka.radiation':1,...changes});
 const {p,o,m}=world('asuka',7,15),near=mob(460);
 S.cast(p,'asuka',7,o,[m],20,add,true);
 p.shots.length=1;S.advance(p,.3,[m,near],add);
 assert.equal(m.hp,99964);
 assert.equal(near.hp<near.max,'asuka.exposure' in changes);
 assert.equal(p.magic.some(S.zone),false);
 S.irradiate(p,.5,[m,near],()=>assert.fail('Inactive radiation hit an enemy'));
}
Book.apply({});
console.log('Custom explosion and radiation boundaries passed',edges);
if(process.env.SNOWBELL_PREVIEW){
 const lines=['# 雪铃谷 v'+fs.readFileSync(path.join(root,'VERSION'),'utf8').trim()+' 技能参数检测','',
   '使用 tests/parameters.cjs 逐次从默认配置开始，只改一个值，再执行相同的战斗场景。按技能等级、人数、救援顺序或阶段填写的每一格单独验证。','',
   '共 '+Book.fields.length+' 项，'+trials.length+' 个可调值。全部在相应场景中改变了战斗结果或技能状态，包括生成数量、弹体尺寸、位置、判定范围、计时、伤害、控制、恢复、护盾层数、破盾伤害、怪物血量、悟空出招或塔防额度。','',
   '另在龙岛和塔防完成 '+edges+' 组自定义边界检查。爆炸以目标碰撞边缘判定，辐射按目标中心判定。狂暴导弹默认不留辐射。开启落点辐射后，和二号机自爆一样只影响敌人。','',
   '本表记录默认值和逐项检查结果。未穷举全部组合。塔防的单目标额度、目标抗性、当前技能等级和发射时机都会影响实战观感。'];
 for(const [key,name] of Object.entries(Book.names)){
   lines.push('','## '+name+' · '+totals[key]+' 个值','','| 分类 | 参数 | 搜索键 | 默认值 | 单位 | 通过 |','|---|---|---|---|---|---|');
   for(const f of Book.fields.filter(f=>f.hero===key)){
     const values=[f.initial].flat(),n=values.length;
     const defaultText=values.map(v=>+v.toFixed(3)).join(' / ');
     lines.push('| '+[Book.sections[f.section],f.label,f.id,defaultText,f.unit,n+'/'+n].join(' | ')+' |');
   }
 }
 fs.writeFileSync(path.join(process.env.SNOWBELL_PREVIEW,'参数检测报告.md'),lines.join('\n')+'\n');
}
