'use strict';
// Play every stage from a fresh parent profile through real buttons. Progress,
// unlocks, towers, shield breaking and the end-of-wave loop use the game code.
const assert=require('node:assert/strict'),run=require('./browser.cjs');
run(async({open,evaluate:E,call,delay})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:[
   'const queue=new Map();let serial=0,clock=100;',
   'window.requestAnimationFrame=cb=>{queue.set(++serial,cb);return serial};',
   'window.cancelAnimationFrame=id=>queue.delete(id);',
   'window.step=()=>{clock+=89;for(const [id,cb] of [...queue])if(queue.delete(id))cb(clock)};',
   'window.worldsSave=()=>JSON.parse(localStorage.getItem("parent/snowbell/worlds/2"));'
 ].join('\n')});
 const pace=process.env.SNOWBELL_FAST==='1'?2:1;
 await open('?mode=parent');
 await E("data.mute=true;data.reduced=true;preferences();keyEl('map').click();keyEl('j-zone3').click()");
 for(let n=0;n<8;n++){
   await E('keyEl("j-stage'+(n+16)+'").click()');
   if(n===0&&pace===2)await E('keyEl("td-pace").click()');
   assert.equal(await E('keyEl("td-pace").textContent'),pace+'×');
   assert.equal(await E('!!keyEl("td-go")'),n<3);
   const results=await E('('+function play(){
     const waves=new Set();let seal=0,go=0,f=0;
     const press=k=>keyEl(k)?.click();
     const build=()=>{
       for(let j=0;j<20;j++){
         const pad=document.querySelector('.td-pad.empty.funded')||document.querySelector('.td-pad.funded');
         if(!pad)break;
         pad.click();
       }
     };
     build();
     if(keyEl('td-go')){press('td-go');go++}
     for(;f<5000;f++){
       step();
       if(screen!=='guard')break;
       const label=document.querySelector('.td-wave')?.textContent;
       if(label)waves.add(label);
       if(f%6===0){
         build();
         while(document.querySelector('.td-charm')&&seal<4){document.querySelector('.td-charm').click();seal++}
         const front=document.querySelector('.td-foe');
         if(front)front.click();
       }
       if(f%36===0&&document.querySelector('.td-foe')){
         press('td-spell0');press('td-spell1');
       }
       if(!keyEl('td-go')&&!document.querySelector('#td-ready')&&!document.querySelector('.td-foe')&&
          document.querySelector('.td-wave')?.textContent.includes('Final')&&
          (document.querySelector('#td-count')?.textContent==='Boss'||document.querySelector('#td-fill')?.style.transform==='scaleX(1)')){
           step();if(!document.querySelector('.td-foe'))break;
       }
     }
     return {waves:waves.size,go,seal,f};
   }.toString()+')()');
   console.log('Stage',n+1,results);
   assert.equal(results.waves,[4,4,5,5,6,6,7,8][n]);
   assert.equal(results.go,n<3?1:0);
   if(n===7)assert.equal(results.seal,3);
   // The victory sparkle and save run on real timers even with our fixed frame clock.
   let won;
   for(let i=0;i<60;i++){
     await delay(80);
     won=await E('worldsSave().wins[2]');
     if(won===n+1&&await E('screen==="cleared"&&!!keyEl("map")'))break;
   }
   if(won!==n+1)console.log(await E('[screen,document.getElementById("game").innerText,worldsSave().wins]'));
   assert.equal(won,n+1);
   await E('keyEl("map").click()');
 }
 assert.equal(await E('worldsSave().taught'),7);
 await E("keyEl('j-stage16').click();for(let i=0;i<"+410/pace+";i++)step()");
 const retry=await E('worldsSave().slots[16]');
 assert.ok(retry.retries>0);
 assert.equal(await E('!!keyEl("td-go")'),false);
 await E('for(let i=0;i<'+122/pace+';i++)step()');
 assert.equal(await E('!!document.querySelector(".td-foe")'),true);
 console.log('All 45 waves, boss, no-tower loss and automatic retry OK at '+pace+'x');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
