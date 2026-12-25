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
     const paint=IsleArt.terrain;
     window.draws=0;
     IsleArt.terrain=p=>{draws++;paint(p)};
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
 const music=async id=>{
   const playing='recordedAudio.some(a=>a.src.endsWith("/'+id+'.mp3")&&!a.paused&&a.volume>0)';
   for(let j=0;j<40&&!await E(playing);j++){await delay(75);await E('frame()')}
   await check(playing);
 };
 async function empty(name){
   await E('hitBoss();window.before=draws;frame(25)');
   await check('read().battle&&p.mode==="hold"&&r.shift>1.5&&!r.life&&$(".bm-countdown")&&!$(".snow-summon")');
   await pic(name);
   await E('frame(33)');
   await check('p.mode==="hold"&&r.shift>0&&r.shift<.06&&!r.life&&draws===before&&!keyEl("d-accept")');
   await E('frame()');
 }
 const farewell=async i=>{
   await check('read().phase==="farewell"&&read().battle&&read().seals==='+i+'&&!read().crowns&&!!keyEl("d-accept")&&!$(".snow-summon")');
   await E('frame(100,100);Dragon.act("d-explore")');
   await check('read().phase==="farewell"&&!SnowJourney.notes().every(Boolean)&&!$(".bm-gift")');
   await pic('farewell-'+i);
   if(i===1||i===4){
     await start();
     await check('read().phase==="farewell"&&!!keyEl("d-accept")&&!read().crowns&&!SnowJourney.notes().every(Boolean)');
   }
   await E('press("accept");Dragon.act("d-accept")');
 };
 await start();
 await E(`SnowJourney.worlds();Object.assign(r,SnowIsland.places[4],{v:9,stars:0,battle:true,party:r.order,cleared:false,bar:3,baseLife:26250,life:1,maxLife:105000});
    for(const id of r.party)r.ranks[id]=[4,4];
    localStorage.setItem('parent/snowbell/isle/1',JSON.stringify(r))`);
 await start();
 await E('frame(25)');await check('p.mode==="hold"&&read().life===0&&!read().crowns&&$(".bm-dragon")');
 await pic('hold');
 const remaining=await E('window.dispatchEvent(new Event("pagehide"));r.shift');
 const location=await E('[p.boss.x,p.boss.y]');
 await start();
 assert.deepEqual(await E('[p.boss.x,p.boss.y]'),location);
 await check('p.mode==="hold"&&Math.abs(r.shift-('+remaining+'-.05))<.001&&$(".bm-dragon")&&!$(".snow-summon")');
 await E('window.before=draws;for(let j=0;j<60&&r.shift>.051;j++)frame()');
 await check('p.mode==="hold"&&!$(".snow-summon")&&draws===before&&r.bar===3&&!r.life');
 await E('frame(2);document.querySelector(".su-skip").click()');
 await check('!!keyEl("d-exit")&&!!keyEl("d-next")&&!keyEl("d-replay")&&!read().crowns');
 await pic('doors');
 const team=await E('[read().party,read().ranks,read().bonus,read().level,read().stars,read().turns]');
 await E('press("exit");frame(2);press("guide4");frame(3)');
 await check('!!keyEl("d-next")');
 await E('press("next");frame(4)');
 assert.deepEqual(await E('[r.party,r.ranks,r.bonus,r.level,r.stars,r.turns]'),team);
 await check('r.myth&&r.seals===0&&$("#di-land").offsetWidth===6912&&$("#di-land").offsetHeight===4608');
 await check('document.querySelectorAll(".bm-mini .bm-icon").length===5&&$(".bm-altar")&&getComputedStyle($(".bm-paving")).backgroundImage.includes("stone.png")');
 await check('[...document.querySelectorAll(".bm-mini .bm-badge")].map((a,i)=>a.querySelector(".bm-emblem.bm-g"+i)&&a.textContent).join("")==="1234"&&$(".di-pin .bm-g0")');
 await music('mountain');
 await pic('mountain');
 await E('press("guide2");frame(2)');await check('p.nav===-1&&!r.battle');
 await E('Object.assign(p,SnowIsland.shrines[3]);p.tx=p.x;p.ty=p.y;frame(14)');
 await check('!r.battle&&!r.seals');await pic('locked');
 for(let i=0;i<4;i++){
   await E('walk('+i+');frame(27);for(let n=0;n<100&&!p.warnings.length;n++)frame()');
   await check('r.battle&&r.seals==='+i+'&&r.maxLife==='+26250*(1+i));
   await music(i===3?'lingji':'mountain');
   await check('p.warnings.length&&p.warnings.every(w=>w.seal==='+i+')');
   await pic('guardian-'+i);
   if(i===1){
     await E('press("pause");press("explore");frame(5)');
     await check('r.myth&&!r.battle&&r.seals===1');
     await E('walk(1);frame(1);press("pause")');
     const life=await E('read().life');await start();
     await check('r.myth&&r.battle&&r.seals===1&&r.life<='+life);
   }
   await empty('hold-'+i);
   await farewell(i);
   await check('r.myth&&!r.battle&&r.seals==='+(i+1)+'&&!r.shift&&!r.crowns');
   await music('mountain');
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
 await empty('sage-ii');await check('r.bar===2&&r.life===118125&&r.maxLife===118125&&p.mode==="active"');
 await E('frame(21)');await pic('sage-fire');
 await E('for(let j=0;j<140&&p.pattern<3;j++)frame();frame(6)');
 await check('p.warnings.filter(w=>w.kind==="clone"&&!w.fired).length===6');
 await pic('sage-clones');
 // Keep the real cast, health, ward and immunity handlers. Isolate the beams
 // from other attacks, passive healing, crowd control and shield renewal.
 await E(`window.startEyes=()=>{
   Object.assign(p.boss,{x:1100,y:380,frozen:0,root:0,slow:0,form:null,channel:null,action:null});
   Object.assign(p,{x:390,y:505,tx:1400,ty:730,warnings:[],pattern:r.bar===2?4:14,fire:0,
     hit:10,protect:0,dancer:null,chill:0,control:null,magic:[],shots:[],machine:null,
     spawn:30,wardenIn:30,foes:[],bad:[],gems:[]});
   for(const id of r.party)r.second[id]=r.clocks[id]=p.attack[id]=30;
   Object.assign(r,{rage:0,hp:6,ward:null,shield:0});
 };startEyes();frame(11)`);
 await pic('golden-eyes');
 await check('!$(".bm-locked").hidden&&$(".bm-locked strong").textContent==="Golden Eyes"');
 await E('frame(7)');await check('r.hp===6&&p.warnings[0].fired&&p.x>390');
 await pic('golden-eyes-fired');
 await E('frame(9)');await check('r.hp===6&&p.hit>0');
 await E('frame()');await check('r.hp===5&&p.warnings[0].fired');
 await E('press("pause");frame(40);press("resume");frame(9)');await check('r.hp===5&&p.warnings[0].fired');
 await E('frame()');await check('r.hp===4&&!p.warnings.length&&$(".bm-locked").hidden');
 await empty('sage-iii');await check('r.bar===3&&r.life===157500&&r.maxLife===157500');
 await check('p.boss.kind==="wukong"&&BattleSkills.resist(p.boss)===.9');
 for(let i=0;i<13;i++){
   await E('p.hit=9;for(let j=0;j<130&&p.pattern<'+(i+1)+';j++)frame();frame(10)');
   await check('$(".bm-skill strong").textContent===Object.values(MythFight.echoes).flat()['+i+']');
   const control={0:'Freeze',1:'Freeze',2:'Freeze',3:'Slow',5:'Root',11:'Pull'}[i]||'';
   assert.equal(await E('$(".bm-skill small").textContent'),control);
   if([0,1,2,4,5,8,10,11].includes(i))await pic('change-'+i);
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
 // Phase III has a .81s lock-on. The three hits fall on frames 27, 37 and 47.
 await E('startEyes();r.ward=BattleSkills.ward(0);frame(26)');
 await check('r.hp===6&&r.ward.spent===0&&p.warnings[0].fired');
 await E('frame()');await check('r.hp===6&&!r.ward&&p.magic.filter(e=>e.kind==="ripple").length===1');
 await E('frame(10)');await check('r.hp===5&&p.hit>0&&p.warnings[0].fired');
 await E('frame(10)');await check('r.hp===4&&!p.warnings.length');
 await E('startEyes();r.ward=BattleSkills.ward(1);p.protect=1.5;frame(27)');
 await check('r.hp===6&&r.ward.spent===0');
 await E('frame(10)');await check('r.hp===6&&r.ward.spent===1');
 await E('frame(10)');await check('r.hp===6&&!r.ward&&!p.warnings.length');
 console.log('Golden Eyes: lock-on, movement, pause, 2/3 timed hits, ward break, health and Guard passed');
 await empty('sage-final');
 await farewell(4);
 await check('read().phase==="won"&&read().crowns===1&&!!keyEl("d-replay")&&SnowJourney.notes().every(Boolean)&&!$(".snow-summon")');
 if(preview)await delay(2260);
 await pic('gift');
 await E('press("replay")');await check('!!keyEl("d-accept")&&!$(".snow-summon")');
 await E('press("accept")');
 await check('read().crowns===1&&!game.inert&&!!keyEl("d-replay")');
 await start();await check('read().phase==="won"&&SnowJourney.notes().every(Boolean)');
 await E('press("explore");frame(3)');await check('!r.myth&&!r.battle&&r.cleared&&r.party.length===5');
 // Return to an older, partly cleared second bar. Finish it with a manual
 // ultimate, close during the transition and resume only the time left.
 await E(`SnowJourney.worlds();Object.assign(r,SnowIsland.shrines[4],{
   v:8,stars:0,myth:true,seals:4,battle:true,bar:2,maxLife:78750,life:5250,charge:120,
   arena:{x:391,y:505,target:{x:1100,y:430},fire:1.9}
 });localStorage.setItem('parent/snowbell/isle/1',JSON.stringify(r))`);
 await open('?mode=parent');await E('watch();press("begin")');
 await check('r.v===10&&r.life===7875&&r.maxLife===118125');
 await E('frame(2);press("ult-asuka");$(".su-skip").click();frame(40)');
 await check('p.mode==="hold"&&r.bar===2&&r.shift>.99&&r.shift<1.01');
 await start();
 await check('p.mode==="hold"&&r.bar===2&&r.shift>.9&&r.shift<1&&!r.life');
 await E('frame(18,50)');await check('r.bar===2&&!r.life');
 await E('frame()');await check('r.bar===3&&r.life===157500&&p.mode==="active"');
 // A delayed Ice Volley still freezes but takes a single heart.
 await E(`r.second.saber=r.second.ana=9;r.ward=null;r.shield=0;r.hp=6;
     p.hit=0;p.fire=0;p.tx=p.x;p.ty=p.y;
     for(let j=0;j<65&&!p.bad.some(b=>b.style==='lance');j++)frame()`);
 await check('p.bad.some(b=>b.style==="lance")');
 await E(`const dart=p.bad.find(b=>b.style==='lance');p.bad=[dart];p.boss.form=null;
   Object.assign(dart,{x:p.x,y:p.y});frame()`);
 await check('r.hp===5&&p.control?.type==="Frozen"');
 // Remove the next attacks and player abilities to isolate the delayed staff strike.
 await check('p.warnings.some(w=>w.combo&&w.kind==="staff")');
 await E(`p.warnings=p.warnings.filter(w=>w.combo);p.fire=30;p.foes=[];p.bad=[];p.spawn=30;
   p.magic=[];p.shots=[];p.machine=null;r.rage=0;
   for(const id of r.party)r.second[id]=r.clocks[id]=p.attack[id]=20;
   p.boss.frozen=p.boss.root=0;p.tx=p.x;p.ty=p.y;frame(35)`);
 await check('r.hp===5&&p.hit>0&&p.warnings.some(w=>w.combo&&!w.fired)');
 await E('frame(8)');await check('r.hp===4&&p.warnings.some(w=>w.combo&&w.fired)');
 // Exercise natural video completion separately, using a seek instead of waiting four minutes.
 await open('?mode=lab');await E('watch();press("lab-sage")');
 for(let k=0;k<70&&!await E('document.querySelector("video")?.readyState>=2');k++)await delay(100);
 await E('$("video").currentTime=$("video").duration-.3');
 for(let k=0;k<70&&await E('!!document.querySelector("video")');k++)await delay(100);
 await check('!$("video")&&r.battle&&r.seals===4&&r.bar===1');
 console.log('Dragon hold, portals, retained party, ordered encounters, retreat, reload, cutscene skip/end, music, Wukong, gift and replay passed');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
