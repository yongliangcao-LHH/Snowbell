'use strict';
// Use real buttons with the same late-wave snapshot for every hero.
const run=require('./browser.cjs'),assert=require('node:assert/strict'),path=require('node:path');
run(async({open,evaluate:E,call,delay,shot})=>{
 const snapshots=process.env.SNOWBELL_PREVIEW;
 const pic=async title=>{if(snapshots){await delay(245);await shot(path.join(snapshots,title+'.jpg'))}};
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
   const queue=new Map();let serial=0,now=100;
   window.requestAnimationFrame=cb=>{queue.set(++serial,cb);return serial};
   window.cancelAnimationFrame=k=>queue.delete(k);
   window.step=(n=1)=>{for(let i=0;i<n;i++){now+=50;for(const [k,f] of [...queue])if(queue.delete(k))f(now)}};
   window.tap=name=>keyEl('td-'+name).click();
   window.slot=()=>JSON.parse(localStorage.getItem('parent/snowbell/worlds/2')).slots[23];
   window.select=(hero,witch=false)=>{
     SnowJourney.worlds();data.hero=hero;data.buddies=Team.deal(hero);save();SnowJourney.load(23,true);
     Guard.stop();
     const clouds=witch?[{index:-1,hp:760,travel:0}]:Array.from({length:7},(_,index)=>({index,hp:100,travel:200+index*104}));
     Guard.start(7,{level:7,v:6,wave:7,hearts:2,coins:20,towers:Array(6).fill(null),live:{
       spawn:witch?39:7,timer:1.35,clouds,strike:3}});
     tap('resume');step();return slot().live.clouds;
   };
   window.resumeSave=()=>{tap('pause');const state=slot();keyEl('map').click();SnowJourney.load(23);step(25);
     if(JSON.stringify(slot().powers)!==JSON.stringify(state.powers))throw Error('restore drift '+JSON.stringify(slot().powers)+' vs '+JSON.stringify(state.powers));
     tap('resume');step()};
 `});
 await open('?mode=parent');
 await E("localStorage.setItem('parent/snowbell/worlds/2',JSON.stringify({wins:[8,8,8],taught:7}))");
 await open('?mode=parent');
 const expected={lan:['Moonlight','Full Moon'],asuka:['Rocket Rain','Unit-02'],ana:['Rose Ring','Heart Song'],
   saber:['Blade Dance','Sun Shield'],elsa:['Ice Volley','Deep Frost']};
 const check=async expr=>assert.ok(await E('Boolean('+expr+')'),expr);
 for(const [id,labels] of Object.entries(expected)){
   const group=await E('select("'+id+'")');
   assert.equal(group.length,7);
   assert.deepEqual(await E('[0,1].map(i=>keyEl("td-spell"+i).getAttribute("aria-label"))'),labels);
   await check('[0,1].every(i=>keyEl("td-spell"+i).querySelector(".td-face").innerHTML.includes("<"))');
   await E('Math.random=()=>.99;tap("spell0")');
   const first=await E('slot()');
   assert.ok(first.cool[0]>0&&!first.cool[1]);
   if(id==='lan'){
     assert.ok(first.live.clouds.every((c,i)=>c.hp<group[i].hp&&c.hp>0));
     await E('step(6)');await pic('td-moonlight');
   }else if(id==='saber'){
     assert.equal(first.powers.orbit.left,15);assert.equal(first.cool[0],18);
     await pic('td-blades');
   }else{
     const [n,kind]={asuka:[10,'rocket'],ana:[8,'bud'],elsa:[10,'lance']}[id];
     assert.equal(first.powers.shots.length,n);
     assert.ok(first.powers.shots.every(b=>b.kind===kind));
     await E('step(9);tap("pause")');
     const shots=await E('slot().powers.shots');
     if(id==='ana')assert.ok(shots.length===24&&shots.every(b=>b.kind==='rose'));
     await E('tap("resume");step()');await pic('td-'+id);
   }
   await E('tap("spell1");step(4)');
   if(id==='elsa')await check('document.querySelectorAll(".td-frozen").length===7');
   if(id==='ana')await check('slot().hearts===3');
   if(id==='saber')await check('slot().shield');
   if(id==='asuka')await check('slot().powers.unit&&slot().cool[1]===40');
   await E('resumeSave();step(15)');
   if(id==='lan'){
     await pic('td-full-moon');
     await E('step(29);tap("pause")');
     await check('slot().live.clouds.length>7&&slot().powers.moon.targets.length===7&&slot().live.clouds[7].hp>0');
     await E('tap("resume");step(66);tap("pause")');
     await check('!slot().powers.moon');
     const end=await E('slot().live.clouds');
     for(const c of first.live.clouds){
       const m=end.find(x=>x.index===c.index);
       assert.ok(m);
       const expected=c.index===2?9.2:Math.min(11.5,Math.floor(group[c.index].hp*.35));
       assert.ok(Math.abs(c.hp-m.hp-expected)<1e-5,'Full Moon '+c.index+' '+(c.hp-m.hp));
     }
   }else{
     if(id==='asuka')await pic('td-grab');
     await E('step(43);tap("pause")');
     const damaged=await E('slot().powers.spent');
     assert.ok(Object.values(damaged).some(n=>n>0),id);
   }
   console.log(id,labels.join(' + '),'cast, impact and resume OK');
 }
 await E('select("saber",true);tap("spell0");tap("pace");step(152);tap("pause")');
 await check('slot().powers.orbit.left<0&&slot().powers.shots.some(s=>s.kind==="pierce")');
 await E('tap("resume");step(32);tap("pause")');
 await check('!slot().powers.orbit&&!slot().cool[0]');
 await E('tap("resume");tap("spell0")');await check('slot().powers.orbit.left===15');
 console.log('Saber at 2x: release, recharge and reactivation OK');
 // Cast without rockets so the lift and bite on an ordinary enemy are visible.
 await E(`tap("pace");select("asuka");Guard.stop();
   Guard.start(7,{level:7,v:6,wave:0,hearts:3,coins:20,towers:Array(6).fill(null),
     live:{spawn:1,timer:3,clouds:[{index:0,hp:11,travel:535}]}});
   tap("resume");step();tap("spell1");step(15);tap("pause")`);
 await check('slot().powers.unit.grab?.foe==="puff"&&slot().live.clouds.length===0');
 await E('tap("resume");step(3)');await pic('td-lift');
 await E('select("asuka",true);tap("spell1");step(24);tap("pause")');
 await check('slot().live.clouds[0].hp===748.5&&slot().powers.unit.spent[-1]===11.5');
 console.log('Unit-02: grab normal cloud, bite witch for a quarter of the explosion OK');
 // An enemy that did not exist yet when Deep Frost was cast.
 await E('select("elsa");tap("spell1");step(34);tap("pause")');
 const spawn=await E('slot().live.clouds.find(c=>c.index===7)');
 assert.ok(spawn&&spawn.frozen>3&&spawn.travel===0);
 await E('tap("resume");step();step(7)');await pic('td-storm');
 await E('tap("pause")');
 const next=await E('slot().live.clouds.find(c=>c.index===7)');
 assert.ok(next.hp<spawn.hp&&next.frozen<spawn.frozen&&next.travel===0);
 await E('tap("resume");resumeSave();step(40);tap("pause")');
 await check('slot().live.clouds.find(c=>c.index===7).travel===0&&slot().ice>0');
 await E('select("ana");tap("spell0");step(33)');
 await check('document.querySelectorAll(".td-poison").length>0');
 await pic('td-poison');await E('resumeSave();step(9);tap("pause")');
 await check('slot().live.clouds.some(c=>c.poison>0&&c.venom===.1)');
 await E(`select('asuka');Guard.stop();
   Guard.start(7,{level:7,v:6,wave:7,hearts:3,coins:20,towers:Array(6).fill(null),
     powers:{hero:'asuka',unit:{t:2,x:955,y:403,reach:409,delay:0}},
     live:{spawn:6,timer:3,clouds:[650,665,691,798,798,130].map((travel,index)=>({index,travel,hp:200}))}});
   tap('resume');step();step(4);tap('pause')`);
 const gather=await E('slot()');
 assert.equal(gather.coins,26);
 assert.equal(gather.powers.unit.grab.radius,302);
 assert.equal(gather.powers.unit.grab.others.length,3);
 assert.deepEqual(gather.live.clouds.map(m=>m.index),[2,5]);
 await E('tap("resume");step()');await pic('td-feast');await E('resumeSave();step(7);tap("pause")');
 assert.deepEqual(await E('slot().live.clouds.map(m=>m.index)'),[2,5]);
 assert.equal(await E('slot().coins'),26);
 console.log('Tower storm, frozen arrivals, poisoned flowers, simultaneous bites and reloads OK');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
