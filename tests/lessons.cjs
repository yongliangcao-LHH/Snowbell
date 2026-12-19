'use strict';
// Finish all 24 story stages in order using the on-screen Together hints.
// Shorten waits for celebration and speech, with all original progression checks.
const assert=require('node:assert/strict'),run=require('./browser.cjs');
run(async({call,open,evaluate:E,delay})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:
   'const timer=window.setTimeout.bind(window); window.setTimeout=(f,n,...a)=>timer(f,Math.max(1,n/35),...a);'});
 await open();
 await E("data.mute=true;data.reduced=true;preferences();keyEl('new-game').click();keyEl('f-pick-lan').click();keyEl('f-play').click()");
 for(let n=0;n<3;n++){
   await E('SnowJourney.act("j-zone'+n+'")');
   for(let j=0;j<8;j++){
     const i=n*8+j;
     const key=n?'j-stage'+(i-8):'lv'+(j+1);
     await E('keyEl("'+key+'").click()');
     let card=false;
     for(let step=0;step<110;step++){
       const result=await E('('+function(){
         if(Discovery.isOpen())return 'bonus';
         if(busy)return;
         const prefix=screen==='level'?'':'q-';
         for(let h=0;h<3;h++)keyEl(prefix+'help')?.click();
         keyEl(prefix+'together')?.click();
       }+')()');
       if(result==='bonus'){card=true;break}
       await delay(22);
     }
     if(!card)console.log(i,await E('[screen,busy,game.innerText,puzzle?.target]'));
     assert.ok(card,'bonus '+i);
     const correct=await E('LearnDeck.make('+i+',JSON.parse(localStorage.getItem("snowbell/discovery/1")).pending['+i+']).correct');
     await E('keyEl("ex-hide")?.click();keyEl("ex-pick'+correct+'").click();keyEl("ex-next").click()');
     assert.equal(await E('screen'),n?'cleared':'win');
     assert.equal(await E('SnowJourney.unlocked()'),i===23);
     await E('keyEl("map").click()');
   }
   console.log('World',n+1,'8 lessons with bonuses completed');
 }
 assert.deepEqual(await E('[data.won,...JSON.parse(localStorage.getItem("snowbell/worlds/2")).wins]'),[8,8,8,0]);
 console.log('Story gates and both battle unlocks OK');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
