'use strict';
// Play two new runs through the map and guardian fights without injecting
// saves, killing enemies in the test, or spending any manual ultimates.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({open,evaluate:E,call})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
   const pending=new Map();let serial=0,clock=100,seed=18;
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   window.requestAnimationFrame=cb=>{pending.set(++serial,cb);return serial};
   window.cancelAnimationFrame=id=>pending.delete(id);
   window.step=()=>{clock+=70;for(const [id,cb] of [...pending])if(pending.delete(id))cb(clock)};
   window.readRun=()=>JSON.parse(localStorage.getItem("parent/snowbell/isle/1"));
   window.tap=k=>keyEl('d-'+k).click();
   window.playTo=(action,i)=>{
     let retries=0;
     for(let j=0;j<32;j++){
       if(keyEl('d-'+action))return {retries,time:Math.round(j*.07),save:readRun()};
       if(keyEl('d-retry')){
         tap('retry');retries++;
         if(!readRun().room)tap('guide'+i);
       }else if(keyEl('d-pick0'))tap('pick'+(readRun().level%2));
       step();
     }
     return {retries};
   };
 `});
 await open('?mode=parent');
 const seen=new Set();
 const until=async(action,i)=>{
   let retries=0;
   for(let n=0;n<64;n++){
     const result=await E(`playTo('${action}',${i})`);
     retries+=result.retries;
     if(result.save)return {...result,retries,time:Math.round(n*32*.07+result.time)};
   }
   throw Error('Failed to reach '+action+' '+await E('JSON.stringify(readRun()).slice(0,580)'));
 };
 for(const hero of ['elsa','asuka']){
   await E(`SnowJourney.worlds();Dragon.reset();data.hero='${hero}';data.buddies=Team.deal(data.hero);save();SnowJourney.act('j-zone4');tap('begin');step()`);
   assert.deepEqual(await E('readRun().party'),[hero]);
   for(const i of [0,2,3,1]){
     // A guardian's drops may open another hero's upgrade before the map
     // is interactive. Confirm it before choosing the next destination.
     await E(`if(keyEl('d-pick0'))tap('pick'+(readRun().level%2));tap('guide${i}')`);
     const start=await until('enter',i);
     const id=start.save.order[i+1],count=start.save.party.length;
     assert.equal(start.save.draft,id);
     await E('Dragon.act("d-join");tap("enter");step()');
     assert.ok(await E(`readRun().room==='${id}'&&readRun().party.length===${count}&&readRun().rooms.${id}.elites[0].type===WildHunt.guardFor.${id}&&!keyEl('d-join')`));
     assert.equal(await E(`readRun().rooms.${id}.elites[0].tier`),count);
     const end=await until('join',i);
     assert.ok(end.save.rescued.includes(id)&&!end.save.party.includes(id)&&end.save.room===null);
     if(!i){
       await E('tap("later");tap("guide0");step();step()');
       assert.ok(await E('!!keyEl("d-join")&&!keyEl("d-enter")'));
     }
     const before=await E('readRun()');
     await E('tap("join");tap("pick0")');
     const after=await E('readRun()');
     assert.deepEqual(after.turns,[id,...before.turns]);
     assert.deepEqual(after.stars,{...before.stars,[id]:0});
     assert.equal(after.level,before.level+1);
     await E('step()');
     const joined=await E('readRun().party');
     assert.ok(joined.length===count+1&&joined.includes(id));
     seen.add(id);
     console.log(hero,'rescued',id,'in',end.time,'seconds, retries',start.retries+end.retries);
   }
   assert.equal(await E('readRun().party.length'),5);
 }
 assert.equal(seen.size,5);
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
