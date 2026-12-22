'use strict';
// A complete lab run. Use only the visible game controls, without altering
// HP, cooldowns, enemy logic or save files. Accelerate only the frame clock.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({open,call,evaluate:E})=>{
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
   let serial=0,now=0,seed=824;
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   const queue=new Map();
   window.requestAnimationFrame=f=>{queue.set(++serial,f);return serial};
   window.cancelAnimationFrame=k=>queue.delete(k);
   window.playSession=()=>{
     for(let j=0;j<60;j++){
       const tap=k=>keyEl('d-'+k)?.click();
       const skip=document.querySelector('.su-skip');
       if(keyEl('d-replay'))return 'won';
       if(skip)skip.click();
       else if(keyEl('d-next'))tap('next');
       else if(keyEl('d-skip'))tap('skip');
       else if(keyEl('d-accept'))tap('accept');
       else if(keyEl('d-pick0'))tap('pick0');
       else if(keyEl('d-retry')){tap('retry');retries++}
       else if(document.querySelector('.bm-mini')){
         const button=document.querySelector('.bm-mini .active');
         if(button&&!button.classList.contains('di-follow'))button.click();
       }else if(keyEl('d-ult-asuka')&&!keyEl('d-ult-asuka').disabled)tap('ult-asuka');
       now+=72;
       for(const [k,f] of [...queue])if(queue.delete(k))f(now);
     }
     return null;
   };
 `});
 await open('?mode=lab');
 await E(`
   window.seen=new Set();window.changes=new Set();window.retries=0;
   for(const engine of [SkyDragon,MythFight]){
     const tick=engine.tick;
     engine.tick=(p,r,dt,api)=>{
       seen.add((r.myth?r.seals===4?'W':'B'+r.seals:'D')+r.bar);
       tick(p,r,dt,api);
       if(p.boss.form)changes.add(p.boss.form);
     }
   }
   for(const k of ['all','preset-15','dragon'])keyEl('d-lab-'+k).click();
 `);
 let result;
 for(let i=1;i<=340&&!result;i++){
   result=await E('playSession()');
   if(i%50===0)console.log('Progress at',i*60,'frames',await E('[...seen]'));
 }
 const summary=await E('({phases:[...seen],forms:[...changes],retries})');
 console.log(summary);
 assert.equal(result,'won');
 assert.deepEqual(summary.phases,['D1','D2','D3','B01','B11','B21','B31','W1','W2','W3']);
 assert.deepEqual(summary.forms.slice(0,5),['elsa','asuka','ana','saber','lan']);
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
