'use strict';
const run=require('./browser.cjs'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const screenshots=process.env.SNOWBELL_PREVIEW;
run(async({open,evaluate:E,call,delay,shot})=>{
 const pic=async name=>{
   if(!screenshots)return;
   fs.mkdirSync(screenshots,{recursive:true});
   await delay(380);await shot(path.join(screenshots,name+'.jpg'));
 };
 const script=source=>call('Page.addScriptToEvaluateOnNewDocument',{source});
 await script("window.sounds=[];const RawAudio=window.Audio;window.Audio=class extends RawAudio{constructor(...a){super(...a);sounds.push(this)}};");
 const tap=async k=>E('keyEl('+JSON.stringify(k)+').click()');
 const has=k=>E('!!keyEl('+JSON.stringify(k)+')');
 const check=async expr=>assert.ok(await E('Boolean('+expr+')'),expr);
 const playing=id=>check('sounds.some(a=>a.src.endsWith("/'+id+'.mp3")&&!a.paused&&a.volume>0&&a.duration>100)');
 await open();await check('document.title.includes("v1.15.0")&&screen==="home"');
 await pic('home');await tap('settings');await check('modal.innerText.includes("v1.15.0")');await tap('resume');
 await tap('friends');
 for(const id of ['elsa','ana','saber','lan','asuka']){
   await tap('f-'+id);await tap('f-voice');await delay(240);
   const clip=(id==='elsa'?'princess':id+'-common')+'-01.wav';
   await check('sounds.some(a=>a.src.endsWith("/'+clip+'")&&!a.paused&&a.duration>0)&&Team.leader()==="elsa"');
 }
 await pic('voices');await tap('home');await tap('new-game');
 for(const id of ['elsa','ana','saber','lan','asuka']){
   await tap('f-pick-'+id);await delay(1300);await playing(id);
   const prefix={elsa:'princess',ana:'ana',saber:'saber',lan:'lan',asuka:'nova'}[id];
   await check('sounds.some(a=>a.src.includes("/voice/'+prefix+'-")&&a.duration>0)');
   const before=await E('sounds.find(a=>a.src.endsWith("/'+id+'.mp3")).currentTime');
   await tap('f-pick-'+id);await delay(150);
   await check('sounds.find(a=>a.src.endsWith("/'+id+'.mp3")).currentTime>='+before);
 }
 await tap('settings');await tap('mute');
 await check('sounds.filter(a=>a.src.endsWith(".mp3")).every(a=>a.paused)');
 await tap('mute');await tap('resume');await delay(420);await playing('asuka');
 await tap('f-play');await playing('asuka');await tap('begin');await delay(1450);
 await check('screen==="level"&&sounds.filter(a=>a.src.endsWith(".mp3")).every(a=>a.paused)');
 await E('SnowJourney.act("j-zone3")');await check('screen==="worlds"&&!SnowJourney.unlocked()');
 console.log('Child: home, settings, 5 previews, repeat selection, lesson and locked battles OK');
 // Drive the actual frame handlers deterministically, without waiting for 45 waves.
 await script([
 'const queue=new Map();let serial=0,clock=100;',
 'window.requestAnimationFrame=cb=>{queue.set(++serial,cb);return serial};',
 'window.cancelAnimationFrame=id=>queue.delete(id);',
 'window.step=(frames=1,ms=70)=>{for(let i=0;i<frames;i++){const a=[...queue];clock+=ms;for(const [id,cb] of a)if(queue.delete(id))cb(clock)}};',
 'window.readWorld=()=>JSON.parse(localStorage.getItem("parent/snowbell/worlds/2"));',
 'window.readRun=()=>JSON.parse(localStorage.getItem("parent/snowbell/isle/1"));'
 ].join('\n'));
 const advance=(n,dt=70)=>E('step('+n+','+dt+')');
 const parent=()=>open('?mode=parent');
 await parent();await check('parentMode&&screen==="dragon"&&Team.leader()==="elsa"');
 await tap('map');await tap('j-zone3');await tap('j-stage16');await advance(120);
 await check('!!keyEl("td-go")&&!document.querySelector(".td-foe")');
 await pic('tower-lesson');await tap('td-site1');await tap('td-go');await advance(6);
 await check('!!document.querySelector(".td-foe")&&readWorld().taught===1');
 await E('for(let j=0;j<215&&!document.querySelector("#td-ready");j++){step();for(const el of document.querySelectorAll(".td-foe"))if(el.isConnected)el.click()}');
 await check('readWorld().slots[16].wave===1&&!!document.querySelector("#td-ready")');
 await advance(12);await tap('td-pause');await advance(100);
 await check('!!keyEl("td-resume")&&!!document.querySelector("#td-ready")');
 await tap('td-resume');await pic('countdown');await advance(86);
 await check('!!document.querySelector(".td-foe")&&!keyEl("td-go")');
 await tap('td-spell1');await check('!!document.querySelector(".td-frozen")&&readWorld().slots[16].ice>0');
 await tap('map');await tap('j-stage16');await check('!!keyEl("td-resume")');
 await tap('td-resume');await tap('map');
 await E('SnowJourney.load(16,true);step(2)');
 await check('!keyEl("td-go")&&document.querySelector("#td-ready").textContent==="8"');
 await tap('settings');await advance(135);await tap('resume');await check('!!document.querySelector("#td-ready")');
 await tap('td-pace');await advance(33);
 await check('keyEl("td-pace").textContent==="2×"&&document.querySelector("#td-ready").textContent==="4"');
 await advance(31);await check('!!document.querySelector(".td-foe")');
 await tap('td-spell1');await advance(10);
 await check('readWorld().slots[16].ice===0&&!document.querySelector(".td-frozen")');
 await tap('map');await tap('j-stage16');await tap('td-resume');
 await check('keyEl("td-pace").textContent==="2×"');await tap('td-pace');
 console.log('Sky Guard: one-time lesson, 5s/8s starts, pause, settings, freeze and wave save OK');
 // Resume an old 1.2.0 free-roam save on top of an encounter, then test a five-person party.
 const setSave=async(o={})=>{
   const order=['elsa','asuka','ana','saber','lan'];
   const save={v:2,order,party:order,hp:6,shield:0,help:0,charge:100,stars:0,total:90,crowns:0,
     x:2304,y:637,phase:'gate',battle:false,life:0,maxLife:0,gems:[],ranks:Object.fromEntries(order.map(id=>[id,[1,1]])),...o};
   await E('SnowJourney.worlds();localStorage.setItem("parent/snowbell/isle/1",'+JSON.stringify(JSON.stringify(save))+')');
   await parent();await tap('d-begin');
 };
 await setSave({x:2304,y:1790,phase:'play',gems:[{x:1940,y:1325,t:0}]});
 await check('readRun().v===10&&readRun().x===3456&&readRun().gems[0].x>1940');
 await advance(40);await pic('team');
 await tap('d-pause');const time=await E('readRun().explored');await advance(80);
 await check('document.querySelectorAll(".di-line").length===6&&document.querySelector(".di-list").innerText.includes("Self-Destruct")');
 await pic('skills');
 assert.equal(time,await E('readRun().explored'));
 await tap('d-resume');await advance(35);await pic('field-unit');
 await advance(59);await pic('wild-hunt');
 await check('readRun().explored>0');
 const skip=()=>E('document.querySelector(".su-skip").click()');
 await setSave({v:3,x:2822,y:2192,phase:'play',charge:0,party:['elsa'],wardenIn:.5});
 await advance(24);await pic('warden');await tap('d-pause');
 await check('readRun().elites[0].type==="guard"&&readRun().x===3456&&readRun().charge<2');
 await tap('d-resume');await advance(10);
 await check('keyEl("d-ult-elsa").disabled&&!keyEl("d-ult-asuka")&&!keyEl("d-burst")');
 await setSave({phase:'play',party:['elsa'],x:2304,y:1790,charge:99.8,wardenIn:.12});
 await advance(7);await check('!keyEl("d-ult-elsa").disabled');
 await tap('d-ult-elsa');await skip();
 await check('readRun().charge===0&&readRun().wardens===1&&readRun().gems.length>=9&&readRun().gems.some(g=>g.potion)');
 await setSave({v:4,x:3456,y:2685,phase:'play',charge:12.5,party:['elsa','lan'],
   warden:{x:3900,y:2685,hp:43,max:150,kind:'mage'}});
 await check('readRun().charge===60&&readRun().party.join()==="elsa,lan"&&readRun().elites[0].hp===86');
 const home={v:4,rooms:{asuka:{elites:[{x:1185,y:495,hp:28,max:145,type:'nova'}]}},x:1002,y:835.5,phase:'meet',draft:'asuka',party:['elsa'],charge:25};
 await setSave(home);await check('!!keyEl("d-enter")&&!keyEl("d-join")&&readRun().phase==="palace"');
 await pic('palace-entry');await tap('d-enter');await advance(44);
 await check('readRun().room==="asuka"&&!keyEl("d-join")&&!document.querySelector("#di-mini")');
 await pic('palace-hall');await tap('d-pause');await tap('d-explore');await tap('d-pause');
 const guardian=await E('readRun().rooms.asuka.elites[0]');
 await tap('map');await parent();await tap('d-begin');
 await E('step();Dragon.act("d-guide0");step(2)');await tap('d-enter');
 assert.equal(await E('readRun().rooms.asuka.elites[0].hp'),guardian.hp);
 await tap('d-ult-elsa');await skip();
 await check('!!keyEl("d-join")&&readRun().rescued.includes("asuka")&&readRun().party.length===1');
 await pic('rescued');await tap('d-join');await pic('upgrade');await tap('d-pick1');await advance(14);
 await check('readRun().party.includes("asuka")&&readRun().room===null');
 const battle={v:5,x:3456,y:955.5,phase:'play',battle:true,life:13125,maxLife:13125,charge:0};
 for(const [id,label,frames] of [['elsa','spires',14],['asuka','bomb',18],['ana','vortex',21],['lan','sword-dance',16],['saber','saber',21]]){
    const ranks=Object.fromEntries(['elsa','asuka','ana','saber','lan'].map(k=>[k,[3,4]]));
    await setSave({...battle,clocks:{[id]:.45},ranks});
    await advance(frames);await pic(label);await tap('d-pause');
    await check('readRun().clocks.'+id+'>28');
    if(id==='asuka'){
      const delay=await E('readRun().second.asuka');
      assert.ok(delay>13&&delay<15);
      await advance(30);await tap('map');await parent();await tap('d-begin');
      assert.equal(await E('readRun().second.asuka'),delay);
      await check('!!keyEl("d-ult-asuka").querySelector(".rebuilding")');
    }
 }
 await setSave({...battle,clocks:{elsa:1.5,ana:1.5,asuka:1.5,lan:1.5,saber:1.5}});
 await advance(24);await check('document.querySelectorAll(".di-casts .di-call").length===5');
 await check('document.querySelector(".di-casts").scrollWidth<=1472');
 await setSave({...battle,second:{lan:.1}});await advance(18);await pic('full-moon');
 await setSave({...battle,arena:{gems:[{x:395,y:505,t:.5,potion:true}],wardenIn:.3}});
 await advance(19);await tap('d-pause');await check('readRun().charge>6&&readRun().charge<7&&readRun().arena.elites.length===1');
 await tap('d-resume');await advance(8);await pic('dragon-guard');
 console.log('Palace gate, retreat, recovery, guardian reward, recruitment, new talents and potion OK');
 await setSave();await check('!!keyEl("d-fight")');await tap('d-fight');
 await check('readRun().maxLife===26250&&readRun().battle');
 await delay(450);await advance(21);await playing('dragon');await pic('sky-dragon');
 for(const [id,pct] of Object.entries({ana:5,elsa:10,lan:12,saber:15,asuka:20})){
   await setSave({phase:'play',battle:true,life:2625,maxLife:2625,hp:3,v:3,x:2822,y:780});
   await tap('d-ult-'+id);
   await check('game.inert&&readRun().charge===0&&readRun().life==='+(26250-Math.floor(26250*(pct*1.03)/100)));
   if(id==='ana')await check('readRun().hp===6');
   if(id==='saber')await check('readRun().ward.bonus===2&&BattleSkills.wardLeft(readRun().ward)>=2');
   await E("Dragon.act('d-ult-asuka')");
   if(id==='lan'){await advance(1);await advance(9,840)}else await skip();
   await check('!game.inert&&keyEl("d-ult-'+id+'").disabled&&readRun().charge===0');
 }
 await setSave({phase:'play',battle:true,life:1060,maxLife:2100});
 await tap('d-ult-elsa');await skip();await advance(7);
 await check('readRun().bar===1&&!readRun().shift&&readRun().life<13125');
 const first={v:8,bar:1,baseLife:26250,myth:false,seals:0,cleared:false,phase:'play',battle:true,life:1,maxLife:26250,x:3456,y:955.5,charge:120};
 await setSave(first);await tap('d-ult-elsa');await skip();await advance(7);
 await check('readRun().bar===1&&readRun().shift>1.5&&!readRun().life&&!readRun().crowns');
 await advance(18);await pic('phase-2');
 await check('readRun().bar===2&&readRun().life===52500');
 await advance(55);await check('!document.querySelector(".di-phase")');
 await pic('ice-dragon');
 await setSave({phase:'play',party:['elsa'],battle:true,life:1,maxLife:580});
 await tap('d-ult-elsa');await skip();
 await check('readRun().bar===2&&!readRun().life&&readRun().shift===3&&readRun().crowns===0');
 await advance(20);await pic('phase-3');await tap('d-pause');
 const shift=await E('readRun().shift');
 await tap('map');await parent();await tap('d-begin');
 await check('readRun().bar===2&&!readRun().life&&readRun().shift==='+shift);
 await advance(58);await pic('fury');
 await check('readRun().bar===3&&readRun().maxLife===29000&&readRun().life>0');
 console.log('Dragon Isle: v2/v3 saves, wardens, team cooldown, 5 ultimates, three phases OK');
 const last={v:4,x:3456,y:955.5,phase:'play',battle:true,life:1,maxLife:3625,reborn:true,charge:25};
 await setSave({...last,party:['elsa']});
 await tap('d-ult-elsa');await skip();
 await check('!readRun().crowns&&readRun().battle&&!readRun().life&&!readWorld().crown');
 await advance(1,1);await advance(29,100);await check('!document.querySelector(".snow-summon")&&!!document.querySelector(".bm-dragon")');
 await advance(1,100);
 await check('readRun().cleared&&!readRun().battle&&!readWorld().crown');
 const ids=[];
 for(let j=0;j<5;j++){
    await advance(1,5);
    const id=await E('document.querySelector(".snow-summon").className.split("su-").pop()');
    ids.push(id);
    await advance(4,850);
    if(j===4)await pic('final-cast');
    await advance(4,850);
 }
 assert.deepEqual(ids,['asuka','ana','saber','lan','elsa']);
 await delay(1770);assert.ok(await has('d-next'));assert.ok(!await has('d-replay'));
 await pic('portals');await tap('d-exit');await advance(4);await check('!!document.querySelector("#di-mini")');
 for(const hero of ['asuka','saber','lan','ana']){
   await E('SnowJourney.worlds();data.hero='+JSON.stringify(hero)+';data.buddies=Team.deal(data.hero);save()');
   const order=[hero,...['elsa','asuka','saber','lan','ana'].filter(id=>id!==hero)];
   await setSave({...last,order,party:[hero]});
   await tap('d-ult-'+hero);await skip();await advance(44);
   const seen=[];
   for(let i=0;i<5;i++){
     await advance(1,3);
     seen.push(await E('document.querySelector(".snow-summon").className.split("su-").pop()'));
     if(i!==4)await advance(8,840);
   }
   assert.equal(new Set(seen).size,5);assert.equal(seen[4],hero);
   await E('document.querySelector(".su-skip").click()');
   await check('!readRun().crowns&&!!keyEl("d-next")');
 }
 await E("SnowJourney.worlds();data.hero='asuka';data.buddies=Team.deal('asuka');save();SnowJourney.load(16,true);step(116)");
 await advance(13);await tap('td-spell1');await advance(13);
 const machine='readWorld().slots[16].powers.unit';
 await check('!!document.querySelector("#td-magic")&&'+machine+'.t>0');
 await pic('td-unit');await tap('td-pause');await tap('map');await tap('j-stage16');
 await check('!!'+machine+'&&!!keyEl("td-resume")');
 const savedTime=await E(machine+'.t');await advance(30);
 assert.equal(savedTime,await E(machine+'.t'));
 await tap('td-resume');
 await E('for(let i=0;i<630&&!readWorld().slots[16].powers.unit?.alert;i++)step()');
 await check(machine+'.alert');
 await pic('td-self-destruct');await advance(22);
 await check('!'+machine+'&&readWorld().slots[16].cool[1]>0');
 console.log('Unit-02: pursuit, meals, saved position, pause, warning and explosion OK');
 await open();await check('!parentMode&&Team.leader()==="asuka"&&!SnowJourney.unlocked()');
 console.log('Dragon finale, three-second transition, all 5 scenes, hero last, gates, skip, explore and separate saves OK');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
