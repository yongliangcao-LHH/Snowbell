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
 await load('saber',[10,6],{v:6,stars:75,phase:'choice',draft:'saber'});
 await check('state().v===7&&state().level===18&&state().bonus.saber===3&&!keyEl("d-pick0")&&!keyEl("d-pick1")');
 await check('document.querySelector(".di-promotion").textContent.includes("Sun Shield · Lv. 8 MAX")');
 await pic('cap');
 await E('frame(47)');
 await check('state().ranks.saber.join()==="7,7"&&state().level===19&&state().bonus.saber===4&&state().stars===2&&!keyEl("d-pick1")');
 await pic('mastery');
 await E('press("d-pause");press("map")');await parent();await E('press("d-begin");frame(3)');
 await check('state().level===19&&state().bonus.saber===4&&state().stars===2');
 await load('ana',[1,7],{phase:'choice',draft:'ana'});
 await check('!keyEl("d-pick1")&&!keyEl("d-pick0")&&state().ranks.ana.join()==="2,7"&&state().phase==="play"');
 await check('document.querySelector(".di-promotion").textContent.includes("Rose Ring")');
 await load('saber',[7,3],{ward:{absorbed:150},phase:'choice',draft:'saber'});
 await check('state().ward.absorbed===150&&state().ward.limit===250&&state().ranks.saber.join()==="7,4"');
 await load('asuka',[7,0],{phase:'choice',draft:'asuka'});
 await check('state().ranks.asuka.join()==="7,1"&&document.querySelector(".di-promotion img").offsetWidth===58');
 await load('saber',[7,7],{phase:'choice',draft:'saber'});
 await check('!keyEl("d-pick0")&&state().level===16&&state().phase==="play"');
 console.log('Legacy overflow levels, both single-choice paths, passive upgrade and reload passed');
 await load('elsa',[1,7],{hp:5,gems:[{x:3456,y:2685,heal:true,t:.5},{x:3710,y:2675,heal:true,t:1}]});
 await E('frame(4);press("d-pause")');
 await check('state().hp===6&&state().gems.length===1&&state().gems[0].heal&&state().stars===0');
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
    stamp.age=5;const full=sample()[0];stamp.age=5.5;const half=sample()[0];
    stamp.age=5.99;const melted=sample()[0];
    return {a,pan,b,full,half,melted};
 })()`);
 assert.deepEqual(surface.a,surface.b);
 assert.ok(surface.a.every((n,i)=>Math.abs(n-surface.pan[i])<=2));
 assert.ok(surface.a[0]>125&&surface.a.at(-1)===0);
 assert.ok(surface.a.filter(n=>n>10&&n<140).length>55);
 assert.ok(surface.full>surface.half&&surface.half>20&&surface.melted<4);
 console.log('Map pan, stationary spire roots, feathered ice, overlap and gradual melt passed');
 await load('saber',[0,7],{ward:{absorbed:350},elites:[{x:3711,y:2675,hp:2500,max:2500,fire:1.4,type:'eclipse',scale:1}]});
 await E('frame(15)');await check('state().ward.absorbed===350&&document.querySelector(".di-ward b").textContent==="1"');
 await E('frame(44)');await pic('ripple');
 await E('frame(6)');await pic('ripple-edge');
 await E('press("d-pause")');
 await check('state().hp===6&&!state().ward&&state().second.saber>17&&state().second.saber<=18');
 console.log('Isle shield absorption, break and recovery passed');
 await load('asuka',[0,7],{clocks:{asuka:.2},elites:[{x:3762,y:2795,hp:270,max:270,fire:5,type:'mage',scale:1}]});
 await E('frame(24)');await pic('plume');
 await check('!!document.querySelector(".di-dose")&&!!document.querySelector(".partial-heart")');
 await E('press("d-pause")');
 const pool=await E('state().fallout[0]'),hp=await E('state().hp');
 assert.ok(pool&&pool.t>0&&pool.t<1.1);
 assert.ok(Math.abs(hp-(6-pool.t*.06))<1e-5);
 await E('frame(30);press("map")');await parent();await E('press("d-begin")');
 assert.deepEqual(await E('state().fallout[0]'),pool);
 assert.equal(await E('state().hp'),hp);
 await E('frame(53)');await pic('fallout');
 await E('press("d-pause")');
 const after=await E('state()');
 assert.equal(after.fallout[0].x,pool.x);assert.equal(after.fallout[0].y,pool.y);
 assert.ok(Math.abs(after.hp-(6-after.fallout[0].t*.06))<1e-5);
 await E('press("d-resume");press("d-guide0");frame(28);press("d-pause")');
 const away=await E('state().hp');await E('press("d-resume");frame(12);press("d-pause")');
 assert.equal(await E('state().hp'),away);
 console.log('Isle detonation, fractional hearts, ground exposure after reload, moving out of the area passed');
 await load('elsa',[0,0],{v:6,battle:true,maxLife:5438,life:2719,reborn:true,x:3456,y:955.5});
 await check('state().maxLife===10875&&state().life===5438&&state().reborn');
 await E('press("d-pause");press("map")');await parent();await E('press("d-begin")');
 await check('state().maxLife===10875&&state().life===5438');
 await E(`SnowJourney.worlds();data.hero='saber';data.buddies=Team.deal(data.hero);save();SnowJourney.load(23,true);
   Guard.stop();Guard.start(7,{level:7,v:6,wave:7,hearts:3,coins:20,shield:true,powers:{hero:'saber',ward:{absorbed:35}},
     towers:Array(6).fill(null),live:{spawn:39,timer:2,clouds:[{index:-1,hp:310,travel:1800}],strike:.4,broken:true}});
   press('td-resume');frame(13);press('td-pause')`);
 await check('!td().shield&&td().hearts===3&&td().powers.wave.damage===8&&td().live.clouds[0].hp===302');
 await E('press("map");SnowJourney.load(23);press("td-resume");frame(4)');
 await pic('td-ripple');
 await E('frame(26);press("td-pause")');
 await check('td().live.clouds[0].hp===302&&!td().powers.wave&&td().cool[1]>16');
 console.log('Reborn save migration and tower ripple across reload passed');
 await E(`Guard.stop();data.hero='asuka';data.buddies=Team.deal('asuka');save();
   Guard.start(7,{level:7,v:6,wave:7,hearts:3,coins:20,
    powers:{hero:'asuka',unit:{t:24.87,x:380,y:439,reach:409,delay:1}},
    towers:Array(6).fill(null),live:{spawn:39,timer:2,clouds:[{index:-1,hp:380,travel:1800}],strike:1.6,broken:true}});
    press('td-resume');frame(22)`);
 await pic('td-plume');
 await E('press("td-pause")');
 const td1=await E('td()');
 const t=td1.powers.fallout[0].t;
 assert.ok(t>0&&t<1.1);
 assert.ok(Math.abs(td1.hearts-(3-.03*t))<1e-6);
 assert.ok(Math.abs(td1.live.clouds[0].hp-(380-46-760*.05*t))<1e-6);
 await E('press("map");SnowJourney.load(23);press("td-resume");frame(6);press("td-pause")');
 const td2=await E('td()');
 const delta=td2.powers.fallout[0].t-t;
 assert.ok(delta>.1&&Math.abs(td2.hearts-td1.hearts+.03*delta)<1e-6);
 assert.ok(Math.abs(td1.live.clouds[0].hp-td2.live.clouds[0].hp-760*.05*delta)<1e-6);
 console.log('Tower detonation, independent fallout on the witch and crystal, and partial hearts on reload passed');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
