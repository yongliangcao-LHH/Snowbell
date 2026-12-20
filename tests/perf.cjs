'use strict';
// Time 180 real animation callbacks with identical 1/60 s simulation steps.
// Only this browser profile gets synthetic targets and protected HP.
const run=require('./browser.cjs'),assert=require('node:assert/strict');
run(async({open,evaluate:E,call,delay})=>{
 const dpr=Number(process.env.SNOWBELL_DPR||1);
 await call('Emulation.setDeviceMetricsOverride',{width:1280,height:800,deviceScaleFactor:dpr,mobile:false});
 await open('?mode=parent');
 await E(`
   data.hero='elsa';data.buddies=['asuka','ana','saber','lan'];save();
   const order=['elsa',...data.buddies];
   const ranks=Object.fromEntries(order.map(id=>[id,[7,7]]));
   const demo={v:7,order,party:order,hp:6,shield:0,help:0,charge:0,stars:0,total:0,crowns:0,
     x:3456,y:2685,phase:'play',battle:false,life:0,maxLife:0,gems:[],ranks,
     clocks:Object.fromEntries(order.map(id=>[id,.58])),second:{elsa:.35,lan:.4}};
   localStorage.setItem('parent/snowbell/isle/1',JSON.stringify(demo));
 `);
 await open('?mode=parent');
 await delay(350);
 const result=await E(`(async()=>{
   let seed=729;
   Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
   const times=[],intervals=[],raf=requestAnimationFrame.bind(window),paint=IsleArt.terrain;
   let world,clock=0,previous,frames=0,done,active=false,peakZones=0;
   const finish=new Promise(resolve=>done=resolve);
   IsleArt.terrain=p=>{
     world=p;active=true;
     if(!p.stress){
       p.stress=true;p.spawn=50;p.wardenIn=50;p.hit=50;p.tx=p.x+1320;p.ty=p.y-90;
       p.foes=Array.from({length:57},(_,i)=>({
         x:p.x-290+(i%10)*106,y:p.y-303+Math.floor(i/10)*100,kind:['spark','wing','guard'][i%3],
         hp:100000,max:100000,r:30,w:80,speed:70,flash:0,fire:1,phase:i,root:0,frozen:0,slow:0
       }));
     }
     // Keep the crowd dense when max-HP poison and radiation overlap.
     // Damage still executes each step. Refill only these synthetic targets.
     for(const m of p.foes)m.hp=m.max;
     peakZones=Math.max(peakZones,p.magic.filter(e=>e.kind==='residue').length);
     paint(p);
   };
   window.requestAnimationFrame=cb=>raf(stamp=>{
     active=false;
     const begin=performance.now();
     cb(cb.name==='tick'?1000+(++clock)*1000/60:stamp);
     if(!active)return;
     if(++frames>24){
       times.push(performance.now()-begin);
       intervals.push(begin-previous);
     }
     previous=begin;
     if(frames===204)done();
   });
   keyEl('d-begin').click();
   await Promise.race([finish,new Promise((_,fail)=>setTimeout(()=>fail(Error('Stalled at '+frames)),35000))]);
   const summarize=a=>{
     const sorted=a.slice().sort((a,b)=>a-b),at=f=>+sorted[Math.floor(a.length*f)].toFixed(2);
     return {median:at(.5),p95:at(.95),mean:+(a.reduce((s,n)=>s+n,0)/a.length).toFixed(2)};
   };
   return {canvas:document.querySelector('#di-stage').width,frames:times.length,heroes:world.teamNodes.length,
     enemies:world.foes.length,time:world.t,trail:world.iceTrail.length,peakZones,fx:world.magic.length,
     callbacksMs:summarize(times),intervalsMs:summarize(intervals)};
 })()`);
 console.log('Dense battle '+dpr+'x '+JSON.stringify(result));
 assert.equal(result.frames,180);assert.equal(result.heroes,5);
 assert.ok(result.enemies>=55&&result.time>3.3&&result.time<3.5&&result.trail>15&&result.fx>=8);
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
