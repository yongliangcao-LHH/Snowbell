'use strict';
// Run the production wave configuration and HP calculation without rendering.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=file=>fs.readFileSync(require('node:path').join(__dirname,'..',file),'utf8');
const ctx=vm.createContext({saveKey:x=>x,window:{},star:'',svg:()=>'',circ:()=>'',path:()=>'',gl:()=>'',g:()=>'',icon:()=>'',img:()=>'',repeat:()=>'',FrostArt:{foe:()=>''}});
vm.runInContext(src('balance.js'),ctx);
const defense=src('defense.js').replace('return {names,start,act,stop};',
 'return {courses,life(level,wave,index){z={level,wave,waves:courses[level][3],paths:[{}],serial:0};return addCloud(index)}};')
 .replace('const pic=witch?', 'return life;const pic=witch?');
vm.runInContext(defense,ctx);
const {courses,life}=ctx.window.Guard,{volley}=ctx.window.SnowBalance;
let waves=0,total=0,late=0,checks=0;
const caps={elsa:[60,0],asuka:[55,70],saber:[65,0],ana:[35,0],lan:[55,15]};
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
       const {hits}=volley(hero,i,[c,{...c},{...c},{...c}],wave,seqs.length);
       let amount=hits.get(c)||0;
       if(hero==='asuka'&&i===1){
         const ledger={};c.index=j;
         for(let q=0;q<3;q++)amount+=ctx.window.SnowBalance.unitDamage(c,wave,seqs.length,ledger,q===2);
         assert.equal(ctx.window.SnowBalance.unitDamage(c,wave,seqs.length,{...ledger},true),0);
       }
       assert.ok(amount>=0&&amount<max&&amount*100<=max*pct,hero+' '+i+' '+max);
       if(pct>=35)assert.ok(amount>0);
       checks++;
     }
   }
 }
}
assert.deepEqual([waves,total,late],[45,557,370]);
console.log({waves,total,late,checks});
