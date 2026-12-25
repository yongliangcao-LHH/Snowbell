'use strict';
const run=require('./browser.cjs'),assert=require('node:assert/strict'),path=require('node:path'),os=require('node:os');
const fs=require('node:fs'),{spawn,execFileSync}=require('node:child_process');
const root=process.argv[2]||path.resolve(__dirname,'..'),dir=fs.mkdtempSync(path.join(os.tmpdir(),'skill-host-'));
const preview=process.env.SNOWBELL_PREVIEW,children=[],bin=path.join(dir,'host.exe');
const bridge=mode=>new Promise((resolve,reject)=>{
 const proc=spawn(bin,[dir,mode],{windowsHide:true,stdio:['ignore','pipe','inherit']});
 children.push(proc);proc.once('error',reject);
 proc.stdout.once('data',q=>resolve(q.toString().trim()));
});
const wait=async (f,max=70)=>{while(max-->0){if(await f())return;await new Promise(r=>setTimeout(r,125))}throw Error('waiting for skill sync')};
async function exercise(){
 execFileSync(path.join(process.env.WINDIR,'Microsoft.NET/Framework64/v4.0.30319/csc.exe'),
   ['/nologo','/r:System.Web.Extensions.dll','/out:'+bin,path.join(root,'tools/SkillBridge.cs'),path.join(__dirname,'SkillHost.cs')],{windowsHide:true});
 // A saved profile matching the release balance should show no overrides.
 const previous={'asuka.enlarge':0,'asuka.exposure':5,'asuka.rate':0,'asuka.area':0,'asuka.power':80,
   'asuka.diameter':900,'asuka.mob':20,'saber.radius':[151,158,165,172,179,186,193,220],
   'ana.venom':Array.from({length:15},(_,i)=>+(10+20*i/14).toFixed(10)),'ana.hearts':3};
 const legacy={...previous,'asuka.player':100};
 fs.writeFileSync(path.join(dir,'skill-settings-v1.json'),JSON.stringify({lab:legacy,parent:legacy}));
 const suffix=await Promise.all(['lab','parent','standard'].map(bridge));
 await run(async({open,evaluate:E,delay,shot,call})=>{
   await open('?mode=lab'+suffix[0]);
   const check=async s=>assert.ok(await E('Boolean('+s+')'),s);
   const pic=async n=>{if(preview){await delay(240);await shot(path.join(preview,n+'.jpg'))}};
   const click=async s=>E('document.querySelector('+JSON.stringify(s)+').click()');
   const act=key=>click('[data-edit="'+key+'"]');
   const launch=async()=>{
     const [x,y]=await E('(()=>{const r=keyEl("d-lab-settings").getBoundingClientRect();return [r.x+r.width*.5,r.y+r.height*.5]})()');
     for(const type of ['mousePressed','mouseReleased'])await call('Input.dispatchMouseEvent',{type,x,y,button:'left',clickCount:1});
   };
   await check('SkillSync.connected');
   await launch();await check('SkillEditor.isOpen()');
   await check('$("#skill-summary").textContent.startsWith("0 ")');
   const defaults=await E('Object.fromEntries(SkillBook.fields.map(f=>[f.id,f.initial]))');
   for(const [id,v] of Object.entries(previous))assert.deepEqual(defaults[id],v,id);
   assert.equal(defaults['asuka.radiation'],0);
   assert.ok(!Object.hasOwn(defaults,'asuka.player'));
   await check('!Object.hasOwn(SkillBook.values.asuka,"player")');
   await pic('editor');
   await E(`window.setNumber=(id,n,i=-1)=>{
     const el=document.querySelector('[data-id="'+id+'"] [data-slot="'+i+'"]');
     el.value=n;el.dispatchEvent(new Event("input",{bubbles:true}));
   };window.findField=text=>{
     const el=document.querySelector('#skill-search');el.value=text;el.dispatchEvent(new Event('input',{bubbles:true}));
   }`);
   const all=await E(`(()=>{
     const seen=new Set();
     for(const pick of document.querySelectorAll('[data-pick]')){
       pick.click();
       for(const key of Array.from(document.querySelectorAll('#skill-tabs button'),b=>b.dataset.edit)){
         document.querySelector('[data-edit="'+key+'"]').click();
         const box=document.querySelector('#skill-list');
         if(box.scrollWidth>box.clientWidth+1)throw Error('overflow '+key);
         for(const row of box.querySelectorAll('[data-id]')){
           const f=SkillBook.byKey.get(row.dataset.id);seen.add(f.id);
           const n=Array.isArray(f.initial)?f.initial.length:1;
           if(row.querySelectorAll('[data-slot],[data-switch]').length!==n)throw Error(f.id);
         }
       }
     }
     return [seen.size,SkillBook.fields.length];
   })()`);
   assert.deepEqual(all,[203,203]);
   await click('[data-pick=enemy]');await pic('editor-enemy');
   await check('$("#skill-hint").textContent.includes("首领战")');
   await E(`document.querySelector('[data-id="enemy.wing"] [data-slot]').focus();setNumber("enemy.wing",12)`);
   await check('$("#skill-hint").textContent.includes("飞翼怪")');
   await click('[data-id="enemy.wing"] [data-edit=reset]');
   await act('tab-sage');await pic('editor-wukong');
   await check('$("#skill-hint").textContent.includes("43500")');
   await click('[data-pick=saber]');await act('tab-b');await pic('editor-ward');
   await click('[data-pick=lan]');await act('tab-t');
   await check('$("#skill-hint").textContent.includes("蓝兔担任主角")');
   await E('$("#skill-list").scrollTop=$("#skill-list").scrollHeight');await pic('editor-dance');
   await click('[data-pick=asuka]');await act('tab-p');await pic('editor-rage');
   await check('$("#skill-hint").textContent.includes("狂暴落点辐射 关闭")');
   await click('[data-id="asuka.radiation"] [data-switch]');
   await check('$("#skill-hint").textContent.includes("狂暴落点辐射 5 秒")');
   await pic('editor-radiation');
   await E('setNumber("asuka.rage",4,0);setNumber("asuka.rage",18,14)');
   await click('[data-id="asuka.rage"] [data-edit=linear]');
   await check('document.querySelector(\'[data-id="asuka.rage"] [data-slot="7"]\').value==="11"');
   await E('setNumber("asuka.rate",75);findField("巨龙免疫")');
   await check('document.querySelectorAll(".sk-row").length===1');
   await pic('editor-search');
   await E('findField("elsa.duration");setNumber("elsa.duration",12,7)');
   await E('findField("saber.wardLayers");setNumber("saber.wardLayers",14,7)');
   await E('findField("lan.hops");setNumber("lan.hops",4,7)');
   await E('findField("ana.petals");setNumber("ana.petals",0)');await act('apply');
   await check('$("#skill-message").classList.contains("error")&&SkillBook.values.ana.petals===3');
   await E('setNumber("ana.petals",4)');await act('reset-all');await act('undo');
   await E('findField("asuka.base");setNumber("asuka.base",9.25)');
   await E('findField("asuka.tdBase");setNumber("asuka.tdBase",22)');
   await act('clear');await click('[data-pick=asuka]');await act('tab-a');
   const apply=async()=>{
     await act('apply');
     await wait(()=>E('!$("#skill-editor").inert'));
     assert.ok(await E('$("#skill-message").classList.contains("success")'),await E('$("#skill-message").textContent'));
   };
   // Confirm all displayed inputs, including switches, go through the real launcher.
   // All three profiles use an isolated directory.
   async function roundTrip(parent,child){
     const count=await E(`(()=>{
       const trial=window.trial={};let count=0;
       for(const pick of document.querySelectorAll('[data-pick]')){
         pick.click();
         for(const key of Array.from(document.querySelectorAll('#skill-tabs button'),b=>b.dataset.edit)){
           document.querySelector('[data-edit="'+key+'"]').click();
           for(const row of document.querySelectorAll('#skill-list [data-id]')){
             const f=SkillBook.byKey.get(row.dataset.id);
             const adjust=n=>{count++;return n===f.max?f.min:f.max};
             if(f.unit==='开关'){
               row.querySelector('[data-switch]').click();
               trial[f.id]=adjust(f.initial);
             }else if(Array.isArray(f.initial)){
               trial[f.id]=f.initial.map((n,i)=>{const v=adjust(n);setNumber(f.id,v,i);return v});
             }else setNumber(f.id,trial[f.id]=adjust(f.initial));
           }
         }
       }
       return count;
     })()`);
     assert.equal(count,533);await apply();
     assert.deepEqual(await E('SkillBook.fields.filter(f=>!SkillBook.same(SkillBook.values[f.hero][f.key],trial[f.id])).map(f=>f.id)'),[]);
     const snapshot='JSON.stringify(SkillBook.values)',expected=await E(snapshot);
     await wait(async()=>await parent.evaluate(snapshot)===expected&&await child.evaluate(snapshot)===expected);
     await act('reset-all');await apply();
     await check('SkillBook.fields.every(f=>SkillBook.same(SkillBook.values[f.hero][f.key],f.initial))');
   }
   async function missileScale(){
     await click('[data-pick=asuka]');await act('tab-p');
     await E(`window.adjustSkillSlider=(key,v)=>{
       const el=document.querySelector('[data-id="asuka.'+key+'"] input[type="range"]');
       el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));
     };adjustSkillSlider('extra',4);adjustSkillSlider('enlarge',0);adjustSkillSlider('area',0);IsleArt.preload()`);
     await check('$("#skill-hint").textContent.includes("数量 10 → 14 枚　尺寸 56 → 56　爆炸半径 202 → 202")');
     await apply();await E('$("#skill-list").scrollTop=178');await pic('editor-zero');await delay(180);
     const pixels=async()=>E(`[false,true].map(rage=>{
       const c=document.createElement('canvas');c.width=c.height=512;
       const ctx=c.getContext('2d'),tools=IsleArt.tools(ctx),p={shots:[]};
       BattleSkills.cast(p,'asuka',7,{x:100,y:200},[{x:120,y:200}],10,()=>{},rage);
       const b=p.shots[0],count=p.shots.length;p.shots.length=1;
       Object.assign(b,{x:256,y:256,angle:0});
       IsleArt.shots(p,tools);
       const im=ctx.getImageData(0,0,512,512).data;
       let x0=512,x1=0,y0=512,y1=0;
       for(let y=0;y<512;y++)for(let x=0;x<512;x++)if(im[4*(y*512+x)+3]>8){
         x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
       }
       return [count,b.size,b.reach,x1-x0+1,y1-y0+1];
     })`);
     const zero=await pixels();
     assert.deepEqual(zero.map(v=>v.slice(0,3)),[[10,56,202],[14,56,202]]);
     assert.ok(zero[0][4]>35);
     for(const k of [3,4])assert.ok(Math.abs(zero[0][k]-zero[1][k])<=1);
     await E("adjustSkillSlider('area',25);adjustSkillSlider('enlarge',50)");
     await act('tab-a');await E('setNumber("asuka.size",40);setNumber("asuka.radius",120,7)');
     await check('$("#skill-hint").textContent.includes("尺寸 40 → 60　爆炸半径 120 → 150")');
     await apply();
     const scaled=await pixels();
     assert.deepEqual(scaled.map(v=>v.slice(0,3)),[[10,40,120],[14,60,150]]);
     for(const k of [3,4])assert.ok(Math.abs(scaled[0][k]*1.5-scaled[1][k])<=2);
     console.log('Missile counts, sizes, radii, rendered pixel bounds',zero,scaled);
     await act('reset-all');await apply();
   }
   await run(async parent=>{
    await parent.open('?mode=parent'+suffix[1]);
    await run(async child=>{
     await child.open(suffix[2]);
     assert.equal(await child.evaluate('JSON.stringify(SkillBook.values)'),await parent.evaluate('JSON.stringify(SkillBook.values)'));
     const read=({evaluate})=>evaluate(`(()=>{
       const S=BattleSkills,p={shots:[],magic:[]},target={x:250,y:200,r:8,hp:100};
       S.cast(p,"asuka",7,{x:200,y:200},[target],10,()=>{},true);
       p.shots.length=1;S.advance(p,.3,[target],(m,n)=>m.hp-=n);
       return [BattleSkills.base.asuka,BattleSkills.frostTime(7),BattleSkills.wardLimit(7),BattleSkills.rageTime(8),BattleSkills.bounces(7),SkillBook.values.ana.petals,SnowBalance.strength("asuka",7),target.hp,p.magic.some(S.zone)]})()`);
     const fresh=[4.45,8,10,6.5,3,3,15,82,false],custom=[9.25,12,14,11,4,4,22,82,true];
     assert.deepEqual(await read(parent),fresh);assert.deepEqual(await read(child),fresh);
     await click('[name=target][value=lab]');await click('[name=target][value=parent]');
     await apply();
     const changed=async p=>wait(async()=>JSON.stringify(await read(p))===JSON.stringify(custom));
     await changed(parent);
     assert.deepEqual(await read(child),fresh);assert.deepEqual(await read({evaluate:E}),fresh);
     await click('[name=target][value=standard]');await click('[name=target][value=parent]');await apply();
     await changed(child);await child.open(suffix[2]);assert.deepEqual(await read(child),custom);assert.deepEqual(await read(parent),custom);assert.deepEqual(await read({evaluate:E}),fresh);
     await click('[name=target][value=lab]');await click('[name=target][value=parent]');await apply();
     assert.deepEqual(await read({evaluate:E}),custom);await pic('editor-scope');
     await act('changed');await check('document.querySelectorAll(".sk-row").length===9');
     await pic('editor-custom');await act('clear');
     await call('Browser.setDownloadBehavior',{behavior:'allow',downloadPath:dir});
     const exported=path.join(dir,'Snowbell-skills.json');
     await act('export');await wait(()=>fs.existsSync(exported));
     const file=JSON.parse(fs.readFileSync(exported,'utf8')),values=file.values;
     assert.equal(values['asuka.rate'],75);assert.equal(values['asuka.radiation'],1);
     assert.ok(!Object.hasOwn(values,'asuka.player'));
     // An older file can still carry the retired option alongside valid settings.
     values['asuka.player']=100;
     fs.writeFileSync(exported,JSON.stringify(file));
     await act('reset-all');
     const {root:dom}=await call('DOM.getDocument');
     const {nodeId}=await call('DOM.querySelector',{nodeId:dom.nodeId,selector:'#skill-file'});
     await call('DOM.setFileInputFiles',{nodeId,files:[exported]});
     await wait(()=>E('$("#skill-summary").textContent.startsWith("9 ")'));
     await act('cancel');await check('$("#lab-stats").textContent.includes("18 秒")');
     await E('keyEl("d-lab-dragon").click()');await delay(1300);
     await check('$("#di-team .berserk")&&$(".rage-clock")');
     await E('keyEl("d-lab").click()');await delay(250);await launch();
     await act('reset-all');await apply();
     await missileScale();
     assert.deepEqual(await read(parent),custom);assert.deepEqual(await read(child),custom);
     await click('[name=target][value=standard]');await click('[name=target][value=parent]');
     await roundTrip(parent,child);await act('cancel');
     await E('keyEl("d-lab-cancel").click()');
     await check('BattleSkills.base.asuka===4.45&&$("#di-hud")');
     await wait(async()=>JSON.stringify(await read(child))===JSON.stringify(fresh)&&JSON.stringify(await read(parent))===JSON.stringify(fresh));
     assert.ok(await child.evaluate('!window.SkillEditor&&!window.DragonLab'));
     assert.ok(await parent.evaluate('!window.SkillEditor&&!window.DragonLab'));
     console.log('203 editable parameters, legacy radiation settings, search, linear fill, invalid values, undo, independent targets, all profiles and live reset passed');
    },root);
   },root);
 },root);
}
exercise().catch(err=>{console.error(err);process.exitCode=1}).finally(async()=>{
 for(const p of children)if(p.exitCode===null)p.kill();
 await new Promise(r=>setTimeout(r,450));
 if(path.dirname(dir)===path.resolve(os.tmpdir())&&path.basename(dir).startsWith('skill-host-'))
   fs.rmSync(dir,{recursive:true,force:true,maxRetries:6,retryDelay:200});
});
