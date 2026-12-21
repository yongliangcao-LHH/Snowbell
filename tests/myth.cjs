'use strict';
// Drive the normal game UI with a fixed frame clock. Speed up the HP grind
// using the production damage handler. Never force a transition or a victory.
const run=require('./browser.cjs'),path=require('node:path'),assert=require('node:assert/strict');
run(async({open,call,evaluate:E,delay,shot})=>{
 const preview=process.env.SNOWBELL_PREVIEW;
 const pic=async name=>{if(preview){await delay(285);await shot(path.join(preview,name+'.jpg'))}};
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
   const pending=new Map();let serial=0,now=1,seed=914;
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   window.requestAnimationFrame=f=>{pending.set(++serial,f);return serial};
   window.cancelAnimationFrame=id=>pending.delete(id);
   window.frame=(n=1,ms=50)=>{while(n-->0){
     now+=ms;for(const [id,f] of [...pending])if(pending.delete(id))f(now)
   }};
   window.recordedAudio=[];
   const sound=Audio;window.Audio=class extends sound{constructor(...args){super(...args);recordedAudio.push(this)}};
   window.press=k=>keyEl('d-'+k).click();
   window.read=()=>JSON.parse(localStorage.getItem('parent/snowbell/isle/1'));
   window.watch=()=>{
     const start=IslePowers.init;
     IslePowers.init=(scene,run)=>{window.p=scene;window.r=run;start(scene,run)};
   };
   window.hitBoss=()=>{SkyDragon.strike(p,r,1e8);frame(2)};
   window.walk=i=>{
     press('guide'+i);
     for(let k=0;k<360&&document.querySelector('#di-mini');k++){
       if(p.mode==='choice')press('pick0');
       if(p.mode==='retry')press('retry');
       frame();
     }
   };
 `});
 const check=async expr=>assert.ok(await E('!!('+expr+')'),expr+' on '+await E('game.innerText.slice(0,220)'));
 const start=async()=>{await open('?mode=parent');await E('watch();press("begin");frame(2)')};
 await start();
 await E(`SnowJourney.worlds();Object.assign(r,SnowIsland.places[4],{battle:true,party:r.order,cleared:false,bar:3,baseLife:26250,life:1,maxLife:105000});
    for(const id of r.party)r.ranks[id]=[4,4];
    localStorage.setItem('parent/snowbell/isle/1',JSON.stringify(r))`);
 await start();
 await E('frame(25)');await check('p.mode==="hold"&&read().life===0&&!read().crowns');
 await pic('hold');
 await E('frame(42);document.querySelector(".su-skip").click()');
 await check('!!keyEl("d-exit")&&!!keyEl("d-next")&&!keyEl("d-replay")&&!read().crowns');
 await pic('doors');
 const team=await E('[read().party,read().ranks,read().bonus,read().level]');
 await E('press("exit");frame(2);press("guide4");frame(3)');
 await check('!!keyEl("d-next")');
 await E('press("next");frame(4)');
 assert.deepEqual(await E('[r.party,r.ranks,r.bonus,r.level]'),team);
 await check('r.myth&&r.seals===0&&$("#di-land").offsetWidth===6912&&$("#di-land").offsetHeight===4608');
 await check('document.querySelectorAll(".bm-mini .bm-icon").length===5&&$(".bm-altar")&&getComputedStyle($(".bm-paving")).backgroundImage.includes("stone.png")');
 await pic('mountain');
 await E('press("guide2");frame(2)');await check('p.nav===-1&&!r.battle');
 await E('Object.assign(p,SnowIsland.shrines[3]);p.tx=p.x;p.ty=p.y;frame(14)');
 await check('!r.battle&&!r.seals');await pic('locked');
 for(let i=0;i<4;i++){
   await E('walk('+i+');frame(11)');
   await check('r.battle&&r.seals==='+i+'&&r.maxLife==='+26250*(1+i));
   await pic('guardian-'+i);
   if(i===1){
     await E('press("pause");press("explore");frame(5)');
     await check('r.myth&&!r.battle&&r.seals===1');
     await E('walk(1);frame(1);press("pause")');
     const life=await E('read().life');await start();
     await check('r.myth&&r.battle&&r.seals===1&&r.life<='+life);
   }
   await E('hitBoss()');await check('r.myth&&!r.battle&&r.seals==='+(i+1)+'&&!r.shift&&!r.crowns');
 }
 await pic('return-to-altar');
 const film=async()=>{
   for(let k=0;k<80&&!await E('document.querySelector("video")?.currentTime>0');k++)await delay(100);
   await check('read().phase==="ritual"&&$("video").duration>262&&!$("video").paused&&$("video").volume===data.vol.music');
   await check('recordedAudio.filter(a=>a.src.endsWith(".mp3")).every(a=>a.paused)');
 };
 await E('walk(4)');await film();await pic('ritual');
 await E('press("skip");frame(4)');await check('!$("video")&&r.bar===1&&r.maxLife===52500');
 await pic('sage-reveal');await E('frame(49)');await delay(500);await E('frame(10)');
 await pic('sage-staff');await E('frame(21)');
 await check('recordedAudio.some(a=>a.src.endsWith("wukong.mp3")&&a.volume>.75&&!a.paused)');
 await E('hitBoss();frame(61)');await check('r.bar===2&&r.maxLife===78750');
 await E('frame(21)');await pic('sage-fire');await E('frame(65)');await pic('sage-clones');
 await E('hitBoss();frame(63)');await check('r.bar===3&&r.maxLife===105000');
 await check('p.boss.kind==="wukong"&&BattleSkills.resist(p.boss)===.9');
 for(let i=0;i<19;i++){
   await E('p.hit=9;for(let j=0;j<130&&p.pattern<'+(i+1)+';j++)frame();frame(10)');
   await check('$(".bm-skill strong").textContent===Object.values(MythFight.echoes).flat()['+i+']');
   const control={0:'Freeze',1:'Freeze',2:'Freeze',3:'Slow',5:'Root',10:'Root',17:'Pull'}[i]||'';
   assert.equal(await E('$(".bm-skill small").textContent'),control);
   if([0,1,2,4,5,10,14,17].includes(i))await pic('change-'+i);
   if(i===1){
     // Wukong can be briefly interrupted while casting. Wait for the first
     // actual hit from the volley or the frost circle, not a fixed wall time.
     await E('for(let j=0;j<80&&p.pattern===2&&!(p.control?.left>.45);j++)frame()');
     await check('p.control?.type==="Frozen"&&!$(".bm-control").hidden&&$("#di-team").dataset.control==="Frozen"');
     await pic('frozen');
     const pos=await E('[p.x,p.y]');
     await E('p.tx=p.x+340;frame(6)');assert.deepEqual(await E('[p.x,p.y]'),pos);
     await E('p.tx=p.x');
   }
 }
 await E('hitBoss();document.querySelector(".su-skip").click()');
 await check('read().phase==="gift"&&read().crowns===1&&!!keyEl("d-gift")&&SnowJourney.notes().every(Boolean)');
 if(preview)await delay(2260);
 await pic('gift');
 await E('press("gift")');await check('!!keyEl("d-replay")&&read().crowns===1');
 await pic('myth-won');
 await E('press("replay");document.querySelector(".su-skip").click();press("gift")');
 await check('read().crowns===1&&!game.inert');
 await start();await check('read().phase==="won"&&SnowJourney.notes().every(Boolean)');
 await E('press("explore");frame(3)');await check('!r.myth&&!r.battle&&r.cleared&&r.party.length===5');
 // Exercise natural video completion separately, using a seek instead of waiting four minutes.
 await open('?mode=lab');await E('watch();press("lab-sage")');
 for(let k=0;k<70&&!await E('document.querySelector("video")?.readyState>=2');k++)await delay(100);
 await E('$("video").currentTime=$("video").duration-.3');
 for(let k=0;k<70&&await E('!!document.querySelector("video")');k++)await delay(100);
 await check('!$("video")&&r.battle&&r.seals===4&&r.bar===1');
 console.log('Dragon hold, portals, retained party, ordered encounters, retreat, reload, cutscene skip/end, music, Wukong, gift and replay passed');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
