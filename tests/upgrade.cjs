'use strict';
// Browser checks for migration, max-level cards and the two kinds of pickup.
const run=require('./browser.cjs'),path=require('node:path'),assert=require('node:assert/strict');
run(async({open,call,evaluate:E,delay,shot})=>{
 const preview=process.env.SNOWBELL_PREVIEW;
 async function pic(name){if(preview){await delay(320);await shot(path.join(preview,name+'.jpg'))}}
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
   const queue=new Map();let serial=0,now=100,seed=32;
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   window.requestAnimationFrame=cb=>{queue.set(++serial,cb);return serial};
   window.cancelAnimationFrame=k=>queue.delete(k);
   window.frame=(n=1)=>{for(let i=0;i<n;i++){now+=50;for(const [k,f] of [...queue])if(queue.delete(k))f(now)}};
   window.press=k=>keyEl(k).click();
   window.state=()=>JSON.parse(localStorage.getItem('parent/snowbell/isle/1'));
   window.td=()=>JSON.parse(localStorage.getItem('parent/snowbell/worlds/2')).slots[23];
   window.seedSave=(hero,rank,extra)=>{
     SnowJourney.worlds();data.hero=hero;data.buddies=Team.deal(hero);save();
     const order=[hero,...data.buddies];
     const slot={v:7,order,party:[hero],hp:6,shield:0,help:0,charge:0,stars:0,total:0,crowns:0,
       x:3456,y:2685,phase:'play',battle:false,life:0,maxLife:0,gems:[],
       ranks:Object.fromEntries(order.map(id=>[id,id===hero?rank:[0,0]])),...extra};
     localStorage.setItem('parent/snowbell/isle/1',JSON.stringify(slot));
     localStorage.setItem('parent/snowbell/worlds/2',JSON.stringify({wins:[8,8,8],taught:7}));
   };
 `});
 const parent=()=>open('?mode=parent');
 await parent();
 const load=async(hero,ranks,extra)=>{
   await E('seedSave('+[hero,ranks,extra].map(x=>JSON.stringify(x)).join(',')+')');
   await parent();await E('press("d-begin")');
 };
 const check=async s=>assert.ok(await E('Boolean('+s+')'),s);
 await load('elsa',[2,2],{phase:'gate',x:3456,y:955.5,crowns:1});
 await check('state().cleared&&state().phase==="portals"&&keyEl("d-next")&&keyEl("d-exit")');
 // A shared balance split mid-round must resume with Ana. Picking up 25
 // more stars in one frame yields eleven per hero, including the leader.
 const party=['elsa','asuka','ana'];
 await load('elsa',[3,2],{v:9,party,stars:8,total:8,myth:false,bar:1,seals:0,
   gems:Array.from({length:25},()=>({x:3456,y:2685,t:.1}))});
 assert.deepEqual(await E('state().stars'),{elsa:3,asuka:3,ana:2});
 assert.deepEqual(await E('state().turns'),['ana','elsa','asuka']);
 await E('press("d-pause")');
 await check('$(".di-modal").textContent.includes("Next star → Ana")&&$(".di-xp").textContent==="3 / 30"');
 await pic('star-turns');
 await parent();await E('press("d-begin");frame(6)');
 await check('state().draft==="asuka"&&state().total===33&&state().phase==="choice"');
 assert.deepEqual(await E('state().stars'),{elsa:11,asuka:6,ana:11});
 await parent();await E('press("d-begin")');
 await check('state().draft==="asuka"&&state().stars.asuka===6');
 for(let i=0;i<4;i++)await E('press("d-pick0");frame(2)');
 const balanced=await E('state()');
 assert.deepEqual(balanced.stars,{elsa:11,asuka:0,ana:0});
 assert.deepEqual(balanced.turns,party);
 assert.deepEqual(party.map(id=>balanced.ranks[id]),[[3,2],[2,0],[2,0]]);
 assert.equal(balanced.level,10);
 console.log('Shared balance migration, mid-turn and mid-choice reload, batch pickup and catch-up passed');
 await load('saber',[10,6],{v:6,stars:296,phase:'choice',draft:'saber'});
 await check('state().v===10&&state().level===18&&state().bonus.saber===3&&!keyEl("d-pick0")&&!keyEl("d-pick1")');
 await check('document.querySelector(".di-promotion").textContent.includes("Sun Shield · Lv. 8 MAX")');
 await pic('cap');
 await E('frame(47)');
 await check('state().ranks.saber.join()==="7,7"&&state().level===19&&state().bonus.saber===4&&state().stars.saber===2&&!keyEl("d-pick1")');
 await pic('mastery');
 await E('press("d-pause");press("map")');await parent();await E('press("d-begin");frame(3)');
 await check('state().level===19&&state().bonus.saber===4&&state().stars.saber===2');
 await load('ana',[1,7],{phase:'choice',draft:'ana'});
 await check('!keyEl("d-pick1")&&!keyEl("d-pick0")&&state().ranks.ana.join()==="2,7"&&state().phase==="play"');
 await check('document.querySelector(".di-promotion").textContent.includes("Rose Ring")');
 await load('saber',[7,3],{ward:{absorbed:150},phase:'choice',draft:'saber'});
 await check('state().ward.spent===3&&state().ward.base===5&&state().ranks.saber.join()==="7,4"');
 await load('asuka',[7,0],{phase:'choice',draft:'asuka'});
 await check('state().ranks.asuka.join()==="7,1"&&document.querySelector(".di-promotion img").offsetWidth===58');
 await load('saber',[7,7],{phase:'choice',draft:'saber'});
 await check('!keyEl("d-pick0")&&state().level===16&&state().phase==="play"');
 console.log('Legacy overflow levels, both single-choice paths, passive upgrade and reload passed');
 await load('elsa',[1,7],{hp:5,gems:[{x:3456,y:2685,heal:true,t:.5},{x:3710,y:2675,heal:true,t:1}]});
 await E('frame(4);press("d-pause")');
 await check('state().hp===6&&state().gems.length===1&&state().gems[0].heal&&state().stars.elsa===0');
 await E('press("d-resume");frame(2)');await pic('red-potion');
 await E('press("d-guide0");frame(45)');await pic('ice-trail');
 await E('press("d-pause")');await check('state().gems.some(g=>g.heal)');
 console.log('One-heart collection, full-health hold and moving ice trail passed');
 // Sample the real canvas transform while a waypoint scrolls the map.
 await load('elsa',[1,7],{clocks:{elsa:0},elites:[{x:3900,y:2645,hp:2500,max:2500,fire:2,type:'eclipse',scale:1}]});
 await E(`
    const paintGround=IsleArt.terrain;
    window.shards=[];
    IsleArt.terrain=p=>{
       const cast=p.magic.find(e=>e.kind==='spikes');
       if(cast){
         const m=p.ctx.getTransform(),dx=-m.e/m.a,dy=-m.f/m.d;
         shards.push({dx,dy,roots:cast.spikes.map(s=>[cast.x+s.x,cast.y+s.y])});
       }
       paintGround(p);
    };
    frame(2);press("d-guide0");frame(9)
 `);
 await pic('spires-start');
 await E('frame(15)');await pic('spires-pan');
 const samples=await E('shards');
 assert.ok(samples.length>20);
 const first=samples[0],last=samples.at(-1);
 assert.ok(Math.hypot(last.dx-first.dx,last.dy-first.dy)>245);
 for(const s of samples)assert.deepEqual(s.roots.slice(0,first.roots.length),first.roots);
 assert.ok(last.roots.length>first.roots.length);
 assert.deepEqual(last.roots,samples.at(-8).roots);
 const surface=await E(`(()=>{
    const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1000;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    const hero={x:710,y:500},stamp={...hero,age:0,radius:379};
    const p={cam:{x:0,y:0},t:3,spirits:{elsa:hero},iceTrail:[stamp],magic:[],ctx,tools:IsleArt.tools(ctx)};
    const sample=(x=0,y=0)=>{
      p.cam={x,y};ctx.resetTransform();ctx.clearRect(0,0,1600,1000);ctx.translate(-x,-y);
      IsleArt.terrain(p);
      const row=ctx.getImageData(710-x,500-y,500,1).data;
      return Array.from({length:500},(_,i)=>row[i*4+3]);
    };
    const a=sample(),pan=sample(221,175);
    p.iceTrail.push({...stamp});const b=sample();
    hero.x+=800;p.iceTrail=[stamp,{...hero,age:0,radius:379}];
    stamp.age=3;const full=sample()[0];stamp.age=3.5;const half=sample()[0];
    stamp.age=3.99;const melted=sample()[0];
    return {a,pan,b,full,half,melted};
 })()`);
 assert.deepEqual(surface.a,surface.b);
 assert.ok(surface.a.every((n,i)=>Math.abs(n-surface.pan[i])<=2));
 assert.ok(surface.a[0]>125&&surface.a.at(-1)===0);
 assert.ok(surface.a.filter(n=>n>10&&n<140).length>55);
 assert.ok(surface.full>surface.half&&surface.half>20&&surface.melted<4);
 console.log('Map pan, stationary spire roots, feathered ice, overlap and gradual melt passed');
 await load('saber',[0,7],{ward:{absorbed:450},elites:[{x:3711,y:2675,hp:2500,max:2500,fire:1.4,type:'eclipse',scale:1}]});
 await E('frame(15)');await check('state().ward.spent===9&&document.querySelector(".di-ward b").textContent==="1"');
 await E('frame(44)');await pic('ripple');
 await E('frame(6)');await pic('ripple-edge');
 await E('press("d-pause")');
 await check('state().hp===6&&!state().ward&&state().second.saber>19&&state().second.saber<=20');
 console.log('Isle legacy ward conversion, break and recovery passed');
 await load('asuka',[0,7],{clocks:{asuka:.2},elites:[{x:3762,y:2795,hp:270,max:270,fire:5,type:'mage',scale:1}]});
 await E('frame(24)');await pic('plume');
 await check('!document.querySelector(".di-dose,.partial-heart")');
 await E('press("d-pause")');
 const pool=await E('state().fallout[0]'),hp=await E('state().hp');
 assert.ok(pool&&pool.t>0&&pool.t<1.1);
 await check('Math.hypot(state().x-state().fallout[0].x,state().y-state().fallout[0].y)<=state().fallout[0].reach');
 assert.equal(hp,6);
 await E('frame(30);press("map")');await parent();await E('press("d-begin")');
 assert.deepEqual(await E('state().fallout[0]'),pool);
 assert.equal(await E('state().hp'),hp);
 await E('frame(53)');await pic('fallout');
 await E('press("d-pause")');
 const after=await E('state()');
 assert.equal(after.fallout[0].x,pool.x);assert.equal(after.fallout[0].y,pool.y);
 assert.ok(after.fallout[0].t>pool.t);
 assert.equal(after.hp,6);
 // The default rage salvos leave only Unit-02's original fallout.
 assert.ok(after.rage>0&&after.fallout.every(q=>!q.minor));
 await load('asuka',[0,7],{...after,rage:0,elites:[],fallout:[after.fallout[0]]});
 await E('press("d-guide0");frame(28);press("d-pause")');
 await check('state().fallout.every(q=>Math.hypot(q.x-state().x,q.y-state().y)>q.reach)');
 const away=await E('state().hp');await E('press("d-resume");frame(12);press("d-pause")');
 assert.equal(await E('state().hp'),away);
 console.log('Isle detonation, player safety inside fallout across reload, moving out of the area passed');
 await load('elsa',[0,0],{v:6,battle:true,maxLife:5438,life:2719,reborn:true,x:3456,y:955.5});
 await check('state().maxLife===29000&&state().life===14502&&state().bar===3');
 await E('press("d-pause");press("map")');await parent();await E('press("d-begin")');
 await check('state().maxLife===29000&&state().life===14502');
 await E(`SnowJourney.worlds();data.hero='saber';data.buddies=Team.deal(data.hero);save();SnowJourney.load(23,true);
   Guard.stop();Guard.start(7,{level:7,v:6,wave:7,hearts:3,coins:20,shield:true,powers:{hero:'saber',ward:{absorbed:50}},
     towers:Array(6).fill(null),live:{spawn:39,timer:2,clouds:[{index:-1,hp:310,travel:1800}],strike:.4,broken:true}});
   press('td-resume');frame(13);press('td-pause')`);
 await check('!td().shield&&td().hearts===3&&td().powers.wave.damage===200&&td().live.clouds[0].hp===110');
 await E('press("map");SnowJourney.load(23);press("td-resume");frame(4)');
 await pic('td-ripple');
 await E('frame(26);press("td-pause")');
 await check('td().live.clouds[0].hp===110&&!td().powers.wave&&td().cool[1]>18');
 console.log('Reborn save migration and tower ripple across reload passed');
 await E(`Guard.stop();data.hero='asuka';data.buddies=Team.deal('asuka');save();
   Guard.start(7,{level:7,v:6,wave:7,hearts:3,coins:20,
    powers:{hero:'asuka',unit:{t:29.87,x:380,y:439,reach:409,delay:1}},
    towers:Array(6).fill(null),live:{spawn:39,timer:2,clouds:[{index:-1,hp:380,travel:1800}],strike:1.6,broken:true}});
    press('td-resume');frame(22)`);
 await pic('td-plume');
 await check('document.querySelector(".person-asuka.berserk")&&document.querySelector("#td-rage").textContent.includes("RAGE")');
 await E('press("td-pause")');
 const td1=await E('td()');
 const t=td1.powers.fallout[0].t;
 assert.ok(t>0&&t<1.1);
 assert.equal(td1.hearts,3);
 await check('!document.querySelector("#td-health.irradiated,#td-health .partial-heart")');
 assert.ok(Math.abs(td1.live.clouds[0].hp-(380-46-760*.05*t))<1e-6);
 await E('press("map");SnowJourney.load(23);press("td-resume");frame(6);press("td-pause")');
 const td2=await E('td()');
 const delta=td2.powers.fallout[0].t-t;
 assert.ok(delta>.1);assert.equal(td2.hearts,3);
 assert.ok(Math.abs(td1.live.clouds[0].hp-td2.live.clouds[0].hp-760*.05*delta)<1e-6);
 await E('SkillBook.apply({"asuka.radiation":1});press("td-resume");press("td-spell0")');
 await check('td().powers.shots.length===10&&td().powers.shots.every(b=>b.rage&&b.size===56&&b.damage===27&&b.reach===202)');
 await E('frame(5)');await pic('td-rage');
 await E('frame(14);press("td-pause")');
 const td3=await E('td()');
 assert.ok(td3.powers.fallout.some(q=>q.minor&&q.reach===202)&&td3.cool[0]<15&&td3.powers.rage>0);
 assert.equal(td3.hearts,2,'Only the witch strike costs a heart');
 assert.ok(Math.abs(15-td3.cool[0]-(td2.powers.rage-td3.powers.rage))<1e-6);
 // Recast the same salvo without residue. Re-enable the setting after launch
 // and reload the in-flight missiles. Unit-02's original fallout stays active.
 await E(`Guard.stop();SkillBook.apply({'asuka.radiation':0});Guard.start(7,${JSON.stringify(td2)});
   press('td-resume');press('td-spell0');press('td-pause')`);
 await check('td().powers.shots.length===10&&td().powers.shots.every(b=>b.rage&&b.radiation===0)');
 await E('press("map");SkillBook.apply({"asuka.radiation":1});SnowJourney.load(23);press("td-resume");frame(19);press("td-pause")');
 const clean=await E('td()');
 assert.deepEqual(clean.powers.fallout,td3.powers.fallout.filter(q=>!q.minor));
 assert.equal(clean.powers.fallout.length,1);
 assert.equal(clean.powers.shots.length,0);
 assert.equal(clean.powers.spent[-1],54);
 assert.ok(Math.abs(clean.live.clouds[0].hp-td3.live.clouds[0].hp)<1e-6);
 assert.equal(clean.hearts,td3.hearts);
 // Keep only the missile pool over both the witch and crystal on reload.
 const missile=td3.powers.fallout.find(q=>q.minor);
 td3.powers.fallout=[{...missile,x:204,y:413}];td3.live.strike=1.6;
 await E(`Guard.stop();Guard.start(7,${JSON.stringify(td3)});press('td-resume');frame(7);press('td-pause')`);
 const missileOnly=await E('td()');
 assert.equal(missileOnly.hearts,td3.hearts);
 assert.ok(missileOnly.live.clouds[0].hp<td3.live.clouds[0].hp);
 console.log('Tower detonation, missile fallout, opt-out per salvo, enemy damage and crystal safety on reload passed');
 // Pin a moving storm to Elsa's actual formation position. Ice Spires were
 // checked above against the camera, so the two rules cannot be interchanged.
 await load('elsa',[7,7],{second:{elsa:0},elites:[{x:3840,y:2540,hp:4000,max:4000,type:'mage',fire:3,scale:1}]});
 await E(`
   const observe=IsleArt.terrain;
   window.stormPath=[];
   IsleArt.terrain=p=>{
     const e=p.magic.find(v=>v.kind==='snow');
     if(e)stormPath.push([e.x,e.y,p.spirits.elsa.x,p.spirits.elsa.y]);
     observe(p);
   };
   frame(3);press('d-guide0');frame(24);
 `);
 const pathLog=await E('stormPath');
 assert.ok(pathLog.length>20&&Math.abs(pathLog.at(-1)[0]-pathLog[0][0])>300);
 assert.ok(pathLog.every(([x,y,a,b])=>x===a&&y===b));
 await pic('blizzard');
 await E('press("d-pause")');
 const snow=await E('state().snow');
 assert.ok(snow.left>6&&snow.left<7);
 await E('press("map")');await parent();await E('press("d-begin")');
 assert.deepEqual(await E('state().snow'),snow);
 await E('frame(8);press("d-pause")');
 assert.ok(Math.abs(await E('state().snow.left')-snow.left+.35)<1e-6);
 await load('ana',[7,7],{clocks:{ana:1.6},elites:[
   {x:3940,y:2505,hp:5000,max:5000,type:'briar',fire:4,scale:1},
   {x:2940,y:2770,hp:5000,max:5000,type:'hawk',fire:4,scale:1}]});
 await E('frame(29)');await pic('petals');
 await E('frame(20)');await pic('poison');
 await E('press("d-pause")');
 const toxic=await E('state().elites');
 assert.ok(toxic.length===2&&toxic.every(m=>m.venom===.3&&m.poison>2&&m.hp<m.max));
 await E('press("map")');await parent();await E('press("d-begin")');
 assert.deepEqual(await E('state().elites.map(m=>m.poison)'),toxic.map(m=>m.poison));
 await load('ana',[7,7],{battle:true,x:3456,y:955.5,life:7250,maxLife:7250});
 await E('frame(44);press("d-pause")');
 const dragon=await E('state()');
 assert.ok(dragon.arena.ailments.poison>3&&dragon.arena.ailments.venom===.3);
 await E('press("map")');await parent();await E('press("d-begin")');
 assert.equal(await E('state().life'),dragon.life);
 assert.deepEqual(await E('state().arena.ailments'),dragon.arena.ailments);
 await load('ana',[7,7],{party:['ana','elsa','saber','lan','asuka'],
   ranks:Object.fromEntries(['ana','elsa','saber','lan','asuka'].map(id=>[id,[7,7]]))});
 await E('frame(6);press("d-pause")');
 await check('document.querySelector(".di-list").textContent.includes("Poison 30%")&&document.querySelector(".di-list").textContent.includes("Ice −60%")');
 await pic('talents');
 console.log('Moving storm, poison persistence on wardens and dragon, fractional HP and Lv. 15 stats passed');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
