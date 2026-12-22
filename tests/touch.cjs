'use strict';
// Hit-test the rendered buttons and send touch input through Chrome/Edge.
// Use a private browser profile, a fixed clock and two short save fixtures.
const assert=require('node:assert/strict'),run=require('./browser.cjs');
run(async({open,call,evaluate:E,delay})=>{
 const size=async factor=>call('Emulation.setDeviceMetricsOverride',{
   width:2560/factor,height:1600/factor,deviceScaleFactor:factor,mobile:false
 });
 await size(1);
 await call('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
   const frames=new Map();let serial=0,clock=100;
   window.requestAnimationFrame=cb=>{frames.set(++serial,cb);return serial};
   window.cancelAnimationFrame=id=>frames.delete(id);
   window.advance=n=>{while(n-->0){
     clock+=50;
     for(const [id,cb] of [...frames])if(frames.delete(id))cb(clock);
   }};
   window.readIsle=()=>JSON.parse(localStorage.getItem('parent/snowbell/isle/1'));
 `});
 const step=n=>E('advance('+n+')');
 const touch=(type,...touchPoints)=>call('Input.dispatchTouchEvent',{type,touchPoints});
 async function tap(key){
   const selector=key.startsWith('.')||key.startsWith('#')?key:'[data-k="'+key+'"]';
   const hit='('+function(selector){
     for(const el of document.querySelectorAll(selector)){
       const b=el.getBoundingClientRect(),x=b.left+b.width/2,y=b.top+b.height/2;
       if(!el.disabled&&b.width&&el.contains(document.elementFromPoint(x,y)))return {x,y};
     }
   }+')('+JSON.stringify(selector)+')';
   let pos;
   for(let i=0;i<20&&!pos;i++){
     pos=await E(hit);
     if(!pos)await delay(50);
   }
   assert.ok(pos,'Cannot tap '+selector+' on '+await E('screen+" "+game.innerText.slice(0,180)'));
   await touch('touchStart',pos);await touch('touchEnd');
 }
 const parent=()=>open('?mode=parent');
 await parent();await tap('d-begin');await step(2);
 const start=await E('readIsle()');
 await touch('touchStart',{x:1280,y:800});
 await touch('touchMove',{x:1792,y:800});
 await step(7);await touch('touchEnd');await tap('d-pause');
 assert.ok(await E('readIsle().x')>start.x+90);
 await tap('d-resume');await tap('#di-mini [data-k="d-guide0"]');await step(2);
 await tap('d-pause');assert.equal(await E('readIsle().nav'),0);
 await tap('map');await tap('j-zone3');await tap('j-stage16');
 await tap('td-pace');assert.equal(await E('keyEl("td-pace").textContent'),'2×');
 await tap('map');await parent();await tap('map');await tap('j-zone3');await tap('j-stage16');
 assert.equal(await E('keyEl("td-pace").textContent'),'2×');
 await tap('td-pace');await tap('map');
 console.log('Touch at 2560x1600: drag, mini-map, pause, map, 2x across reload and 1x OK');

 const order=['elsa','asuka','ana','saber','lan'];
 const load=async data=>{
   const save={...start,order,charge:25,v:4,stars:0,...data};
   await E('localStorage.setItem("parent/snowbell/isle/1",'+JSON.stringify(JSON.stringify(save))+')');
   await parent();await tap('d-begin');
 };
 const skip=async()=>{await step(5);await tap('.su-skip')};
 // The leader keeps one star. Four of eight drops finish her level.
 await load({stars:1,rooms:{asuka:{elites:[{x:1185,y:495,hp:10,max:145,type:'nova'}]}},phase:'meet',draft:'asuka',x:1002,y:835.5});
 assert.equal(await E('readIsle().charge'),120);
 await tap('d-enter');await tap('d-ult-elsa');await skip();
 const rescued=await E('readIsle()');
 assert.deepEqual(rescued.rescued,['asuka']);
 assert.equal(rescued.gems.filter(g=>g.potion).length,1);
 assert.equal(rescued.gems.filter(g=>!g.potion).length,8);
 await tap('d-join');await tap('d-pick1');await step(20);
 const progress=await E('readIsle()');
 assert.equal(progress.total,8);assert.equal(progress.gems.length,0);
 assert.ok(progress.charge>=5&&progress.charge<6);
 assert.deepEqual(progress.party,['elsa','asuka']);
 assert.deepEqual(progress.stars,{elsa:0,asuka:4});
 assert.deepEqual(progress.turns,['asuka','elsa']);assert.equal(progress.draft,'elsa');
 await tap('d-pick0');await tap('map');
 console.log('Touch: migrated palace, guardian, invite, two upgrades, 8 stars and one potion OK');

 // The final cast kills an elite and the dragon on the same frame. One older
 // potion is already on the ground. Neither skip nor reopening can double the loot.
 await size(2);
 await load({phase:'play',battle:true,reborn:true,life:1,maxLife:3625,x:3456,y:955.5,
   arena:{gems:[{x:391,y:505,t:37,potion:true}],
     elites:[{x:1100,y:480,type:'hawk',hp:55,max:70,fire:2}]}});
 await tap('d-ult-elsa');await skip();await step(61);await skip();
 const victory=await E('readIsle()');
 assert.equal(victory.crowns,0);assert.ok(victory.cleared);assert.equal(victory.wardens,1);
 assert.deepEqual(victory.gems.filter(g=>g.potion).map(g=>g.t).sort((a,b)=>a-b),[0,37]);
 await parent();await tap('d-begin');
 assert.deepEqual(await E('readIsle()'),victory);
 await tap('d-exit');await step(14);await tap('d-pause');
 const exit=await E('readIsle()');
 assert.equal(exit.gems.length,0);assert.ok(exit.charge>=10&&exit.charge<11);
 await tap('map');await parent();await tap('d-begin');await step(6);await tap('d-pause');
 const reload=await E('readIsle()');
 assert.equal(reload.crowns,0);assert.ok(reload.cleared);assert.equal(reload.gems.length,0);
 assert.ok(Math.abs(reload.charge-exit.charge-.25)<1e-6);
 console.log('Touch at 200%: two potions returned, reopening, pickup once, save and reload OK');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
