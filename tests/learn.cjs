'use strict';
const assert=require('node:assert/strict'),run=require('./browser.cjs'),fs=require('node:fs'),path=require('node:path');
run(async({open,evaluate:E,call,delay,shot})=>{
 const pic=async name=>{
   const dest=process.env.SNOWBELL_PREVIEW;
   if(dest){fs.mkdirSync(dest,{recursive:true});await shot(path.join(dest,name+'.jpg'))}
 };
 const click=k=>E('keyEl('+JSON.stringify(k)+').click()');
 const check=async expr=>assert.ok(await E('Boolean('+expr+')'),expr);
 const until=async expr=>{
   for(let i=0;i<60;i++){if(await E('Boolean('+expr+')'))return;await delay(80)}
   await check(expr);
 };
 const state='JSON.parse(localStorage.getItem("snowbell/discovery/1"))';
 await open();await E('data.mute=true;data.reduced=true;preferences()');
 await click('new-game');await click('f-pick-elsa');await click('f-play');await click('begin');
 await click('palm');await click('wipe');await until('!busy&&keyEl("lamp1")');await click('lamp1');
 await until('Discovery.isOpen()');
 const before=await E(state+'.pending[0]');
 await check('screen==="level"&&data.won===0');await pic('count');
 await click('j-zone0');await pic('practice-menu');await click('lv1');
 assert.equal(await E(state+'.pending[0]'),before);
 await open();await click('play');await check('Discovery.isOpen()');
 assert.equal(await E(state+'.pending[0]'),before);
 await E("for(const b of [...document.querySelectorAll('.ex-counter')])keyEl(b.dataset.k).click()");
 await check("document.querySelectorAll('.ex-counter:disabled').length>=2");
 const answer=await E('LearnDeck.make(0,'+before+').correct');
 await click('ex-pick'+(answer+1)%3);await click('ex-pick'+(answer+2)%3);
 await check('document.querySelector(".ex-right")');await pic('count-hint');
 await click('ex-pick'+answer);await click('ex-next');await check('data.won===1&&screen==="win"');
 await click('map');await click('ex-start0');await check(state+'.round[0].list.includes(0)');
 const seed=await E(state+'.round[0].seed');
 await click('j-zone0');await click('ex-start0');assert.equal(await E(state+'.round[0].seed'),seed);
 for(let i=0;i<5;i++){
   await E('keyEl("ex-hide")?.click()');
   if(i===0)await click('ex-skip');
   else {
     const n=await E('(()=>{const r='+state+'.round[0];return LearnDeck.make(r.list[r.at],r.seed).correct})()');
     await click('ex-pick'+n);await click('ex-next');
   }
 }
 await check('keyEl("ex-start0")&&game.innerText.includes("4 / 5")&&data.won===1&&!SnowJourney.unlocked()');
 await click('j-zone0');
 for(const n of [1,2]){
   await E('SnowJourney.act("j-zone'+n+'")');await pic('map-'+n);
   await click('ex-start'+n);await click('j-zone'+n);await click('j-stage'+(n===1?0:8));
   for(let j=0;j<60&&!await E('Discovery.isOpen()');j++){
     await E('if(!Discovery.isOpen()){for(let t=0;t<3;t++)keyEl("q-help")?.click();keyEl("q-together")?.click()}');
     await delay(135);
   }
   await check('Discovery.isOpen()');await click('j-zone'+n);await click('j-stage'+(n===1?0:8));
   await check('Discovery.isOpen()');await click('ex-skip');
   await check('screen==="cleared"&&!SnowJourney.unlocked()');
 }
 console.log('Learning: three story integrations, resume, mistakes, hints, skip, practice and unlock gates OK');
 const samples=await E('('+function(){
   const issues=[];
   function bounds(t,state){
     for(const el of document.querySelectorAll('.ex-board,.ex-choice,.ex-title,button.cta')){
       if(el.scrollHeight>el.clientHeight+6||el.scrollWidth>el.clientWidth+6)issues.push([t,state,el.className,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight]);
     }
   }
   nav('practice');
   for(let i=0;i<24;i++){
     Discovery.ask(i,()=>{});
     if(i===12)keyEl('ex-hide').click();
     bounds(i,'ask');
     const s=JSON.parse(localStorage.getItem('snowbell/discovery/1')).pending[i];
     const q=LearnDeck.make(i,s);
     if(q.tune)keyEl('ex-play').click();
     keyEl('ex-help').click();bounds(i,'hint');
     keyEl('ex-pick'+q.correct).click();
     if(!keyEl('ex-next'))throw Error('Bad answer '+i);
     keyEl('ex-next').click();
   }
   return issues;
 }+')()');
 for(const i of [7,10,13,16,17,18,19,22]){
   await E('Discovery.ask('+i+',()=>{})');await pic('learn-'+i);
   if(i===19){await E(`for(const b of [...document.querySelectorAll('.ex-counter')])keyEl(b.dataset.k).click()`);await check(`Array.from(document.querySelectorAll('.ex-bowl')).every(b=>b.children.length>=2)`);await click('ex-help');await pic('sharing')}
   await click('ex-skip');
 }
 assert.deepEqual(samples,[]);
 console.log('24 illustrated learning cards, correct answers, worked examples and layout OK');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
