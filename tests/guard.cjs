'use strict';
// Run the production wave configuration and HP calculation without rendering.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=file=>fs.readFileSync(require('node:path').join(__dirname,'..',file),'utf8');
const ctx=vm.createContext({saveKey:x=>x,window:{},star:'',svg:()=>'',circ:()=>'',path:()=>'',gl:()=>'',g:()=>'',icon:()=>'',img:()=>'',repeat:()=>'',FrostArt:{foe:()=>''}});
vm.runInContext(src('skill-config.js'),ctx);vm.runInContext(src('battle-skills.js'),ctx);ctx.BattleSkills=ctx.window.BattleSkills;
vm.runInContext(src('balance.js'),ctx);
const defense=src('defense.js').replace('return {names,start,act,stop,retune};',
 'return {courses,life(level,wave,index){z={level,wave,waves:courses[level][3],paths:[{}],serial:0};return addCloud(index)}};')
 .replace('const pic=witch?', 'return life;const pic=witch?');
vm.runInContext(defense,ctx);
const {courses,life}=ctx.window.Guard,balance=ctx.window.SnowBalance;
let waves=0,total=0,late=0,checks=0;
const caps={elsa:[60,35],asuka:[55,70],saber:[65,65],ana:[35,0],lan:[55,35]};
for(const [level,course] of courses.entries()){
 const seqs=course[3];
 for(const [wave,seq] of seqs.entries()){
   waves++;
   for(let j=0;j<seq.length;j++){
     total++;
     const max=life(level,wave,j);
     const c={hp:max,max,x:400,y:560,travel:300,lane:{length:500},king:seq[j]==='b'};
     if(wave+1<=seqs.length/2)continue;
     late++;
     for(const [hero,pair] of Object.entries(caps))for(const [i,pct] of pair.entries()){
       c.index=j;
       const z={hero,wave,waves:seqs,spent:{}};
       let amount=0;
       if(!i){
         for(const n of [.5,.25,1,2,1,2,3])amount+=balance.first(z,c,n*balance.strength(hero,10));
         assert.equal(balance.first(z,c,99),0);
       }else if(hero==='asuka'){
         if(!c.king&&level===7)assert.equal(balance.unitDamage(c,wave,seqs.length,{},false,level),max);
         for(let q=0;q<3;q++)amount+=balance.unitDamage(c,wave,seqs.length,z.spent,q===2);
         assert.equal(balance.unitDamage(c,wave,seqs.length,{...z.spent},true),0);
       }else if(hero==='saber'){
         const s=ctx.BattleSkills,owner={ward:s.ward(level,s.TOWER_HIT,0,1+level*2)},p={magic:[]};
         const hits=Math.ceil(owner.ward.limit/s.TOWER_HIT);
         for(let k=0;k<hits;k++)assert.ok(s.absorb(p,owner,c,s.TOWER_HIT));
         amount=p.magic[0].damage;
         assert.equal(amount,(5+7*level)/5);
         checks++;continue;
       }else amount=balance.budget(hero,i,c,wave,seqs.length);
       assert.ok(amount>=0&&amount<max&&amount*100<=max*pct,hero+' '+i+' '+max);
       if(pct>=35)assert.ok(amount>0);
       checks++;
     }
   }
 }
}
// A recast cannot let an old sword spend its allowance twice.
const witch={index:-1,witch:true,hp:760,max:760};
const z={wave:7,waves:Array(8),hero:'saber',spent:{}};
assert.equal(balance.first(z,witch,22),44);
const old=z.spent;z.spent={};
assert.equal(balance.first(z,witch,22,old),0);
assert.equal(balance.first(z,witch,22),44);
const bites={};
for(let i=0;i<4;i++)assert.equal(balance.unitDamage(witch,7,8,bites,false),11.5);
assert.equal(balance.unitDamage(witch,7,8,bites,true),0);
assert.equal(balance.unitDamage(witch,7,8,{},true),46);
assert.deepEqual([waves,total,late],[45,557,370]);
console.log({waves,total,late,checks});
