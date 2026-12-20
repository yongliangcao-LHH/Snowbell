'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),run=require('./browser.cjs');
run(async({call,open,evaluate:E,delay,shot})=>{
 const preview=process.env.SNOWBELL_PREVIEW;
 const pic=async name=>{if(preview){await delay(990);await shot(path.join(preview,name+'.jpg'))}};
 const hit=key=>E('keyEl('+JSON.stringify(key)+').click()');
 const press=async key=>{
    const [x,y]=await E(`(()=>{const r=keyEl('${key}').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()`);
    for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
 };
 const change=(what,val)=>E(`(()=>{const s=document.querySelector('#display-${what}');
    s.value='${val}';if(!s.value)throw Error('Missing '+s.id+' '+ '${val}');s.dispatchEvent(new Event('change',{bubbles:true}))})()`);
 const check=async exp=>assert.ok(await E('Boolean('+exp+')'),exp);
 const dimensions=async(width,height,factor=1)=>{
   await call('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:factor,mobile:false});
   await delay(100);
   const info=await E(`(()=>{
     const a=world.getBoundingClientRect();
     const [x,y]=coords({clientX:a.x+a.width*.7,clientY:a.y+a.height*.2});
     const missed=[...modal.querySelectorAll('button,input,select')].filter(b=>{
       const r=b.getBoundingClientRect();
       return !b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
     });
     return {missed:missed.map(e=>e.id||e.dataset.k),left:a.left,top:a.top,right:a.right,bottom:a.bottom,
          aspect:a.width/a.height,x,y};
   })()`);
   assert.deepEqual(info.missed,[]);
   assert.ok(info.left>-.1&&info.top>-.1&&info.right<=width+.1&&info.bottom<=height+.1,JSON.stringify(info));
   assert.ok(Math.abs(info.aspect-1.6)<.0001&&Math.abs(info.x-1120)<.01&&Math.abs(info.y-200)<.01);
 };
 await open();await hit('settings');await pic('settings');
 const presets=await E('Array.from(document.querySelector("#display-resolution").options,o=>o.value).slice(1)');
 assert.ok(presets.length>=36);
 for(const item of presets){
   await change('aspect','auto');await change('resolution',item);
   const [w,h]=item.split('x').map(Number),s=Math.min(w/1600,h/1000);
   assert.deepEqual(await E('[$("#snow").width,$("#snow").height]'),[Math.round(1600*s),Math.round(1000*s)]);
 }
 await change('aspect','auto');
 for(const [w,h,d] of [[1024,768,1],[1366,768,1],[1280,800,2],[1280,1024,1],[1920,1080,1],[1440,960,1],[2400,1080,1],[2560,1080,1],[5120,1440,1],[412,915,1]]){
    await dimensions(w,h,d);
 }
 await dimensions(1280,800);
 await change('aspect','16:9');await change('resolution','1920x1080');
 await call('Page.bringToFront',{});
 await call('Emulation.setFocusEmulationEnabled',{enabled:true});
 await press('display-fullscreen');await delay(600);
 await check('document.fullscreenElement&&keyEl("display-fullscreen").ariaPressed==="true"');
 await press('display-windowed');await delay(600);
 await check('!document.fullscreenElement&&keyEl("display-windowed").ariaPressed==="true"');
 await open();await hit('settings');
 await check('$("#display-resolution").value==="1920x1080"');
 await open('?mode=parent');await hit('d-begin');await hit('settings');
 await check('$("#display-resolution").value==="auto"');
 await change('aspect','16:10');await change('resolution','2560x1600');
 await pic('parent-display');
 await check('$("#di-stage").width===2560&&$("#di-stage").height===1600');
 await change('aspect','21:9');await change('resolution','3440x1440');
 await check('$("#di-stage").width===2304&&$("#di-stage").height===1440');
 await dimensions(1600,900);
 await hit('resume');await hit('d-pause');await hit('d-resume');
 await dimensions(1280,800);
 await open('?mode=parent');await hit('settings');await check('$("#display-resolution").value==="3440x1440"');
 await open();await hit('settings');await check('$("#display-resolution").value==="1920x1080"');
 console.log(presets.length,'resolution presets, 10 viewports, pointer coordinates, full/windowed, live battle resize and separate profiles passed');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
