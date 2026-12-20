'use strict';
// Use one transform for the HUD, battle canvases, pointer and touch coordinates.
const SnowDisplay=(()=>{
 const key=saveKey('snowbell/display/1');
 const sizes={
   '16:9':['960x540','1280x720','1366x768','1600x900','1920x1080','2560x1440','3840x2160'],
   '16:10':['1280x800','1440x900','1600x1000','1680x1050','1920x1200','2560x1600','2880x1800','3840x2400'],
   '4:3':['800x600','1024x768','1280x960','1600x1200','2048x1536'],
   '5:4':['1280x1024','1600x1280'],
   '3:2':['1440x960','1920x1280','2160x1440','2256x1504','3000x2000'],
   '18:9':['1440x720','2160x1080','2880x1440'],
   '19.5:9':['2340x1080','2532x1170','2796x1290'],
   '20:9':['1600x720','2400x1080','3200x1440'],
   '21:9':['2560x1080','3440x1440','3840x1600','5120x2160'],
   '32:9':['3840x1080','5120x1440']
 };
 const ratios=Object.keys(sizes);
 let pref={aspect:'auto',resolution:'auto',full:false},bufferScale=1.6,message='';
 try{
   const s=JSON.parse(localStorage.getItem(key));
   if(ratios.includes(s?.aspect)){
     pref.aspect=s.aspect;
     if(sizes[s.aspect].includes(s.resolution))pref.resolution=s.resolution;
   }
   pref.full=s?.full===true;
 }catch{}
 const persist=()=>SnowSave.write(key,pref);
 const chosen=()=>pref.resolution==='auto'?null:pref.resolution.split('x').map(Number);
 const desktop=()=>matchMedia('(display-mode: fullscreen)').matches;
 const expanded=()=>!!document.fullscreenElement||desktop();
 function canvas(node){
   const c=node.getContext('2d');
   const w=Math.round(1600*bufferScale),h=Math.round(1000*bufferScale);
   if(node.width!==w||node.height!==h){
      // A paused battle does not redraw until the modal closes.
      let previous;
      if(node.dataset.fitted){
         previous=document.createElement('canvas');
         previous.width=node.width;previous.height=node.height;
         previous.getContext('2d').drawImage(node,0,0);
      }
      node.width=w;node.height=h;
      if(previous)c.drawImage(previous,0,0,w,h);
   }
   c.setTransform(w/1600,0,0,h/1000,0,0);node.dataset.fitted='1';return c;
 }
 function fit(){
   const box=document.getElementById('display-frame');
   const rect=box.getBoundingClientRect(),dpr=window.devicePixelRatio||1;
   const w=Math.max(1,rect.width),h=Math.max(1,rect.height),preset=chosen();
   const [a,b]=preset||(pref.aspect==='auto'?[w,h]:pref.aspect.split(':').map(Number));
   const fit=Math.min(w/a,h/b,preset&&!expanded()?1/dpr:Infinity);
   const width=a*fit,height=b*fit;
   const scale=Math.min(width/1600,height/1000);
   const stage=document.getElementById('world');
   stage.style.transform='translate(-50%,-50%) scale('+scale+')';
   const surround=document.getElementById('display-backdrop');
   surround.style.width=width+'px';surround.style.height=height+'px';
   bufferScale=preset?Math.min(a/1600,b/1000):Math.min(2.4,Math.max(1.6,Math.ceil(scale*dpr*8)/8));
   for(const item of document.querySelectorAll('#snow,#di-stage,#td-magic,#td-soil'))canvas(item);
   const readout=document.getElementById('display-size');
   if(readout){
      readout.textContent=message||'View  '+Math.round(width*dpr)+' × '+Math.round(height*dpr)+' px  ·  '+Math.round(100*dpr)+'%';
      for(const id of ['fullscreen','windowed']){
         const active=expanded()===(id==='fullscreen');
         const button=keyEl('display-'+id);
         button.classList.toggle('sel',active);button.setAttribute('aria-pressed',String(active));
      }
   }
   return scale;
 }
 // App windows may accept resizeTo. Ordinary tabs keep the same fitted
 // client area if the browser owns the outer window.
 function requestSize(){
   const preset=chosen();
   if(!preset||expanded())return;
   const dpr=window.devicePixelRatio||1;
   const frameX=Math.max(0,outerWidth-innerWidth),frameY=Math.max(0,outerHeight-innerHeight);
   const factor=Math.min(1/dpr,(window.screen.availWidth-frameX)/preset[0],(window.screen.availHeight-frameY)/preset[1]);
   if(factor<=0)return;
   try{window.resizeTo(Math.round(preset[0]*factor+frameX),Math.round(preset[1]*factor+frameY))}catch{}
 }
 let restore=pref.full;
 async function mode(full){
   restore=false;message='';
   try{
     if(full&&!expanded())await document.documentElement.requestFullscreen();
     if(!full&&document.fullscreenElement)await document.exitFullscreen();
     if(!full&&desktop())message='Press F11 to exit browser full screen';
     if(!full)requestSize();
   }catch{message=full?'Full screen unavailable · Try F11':'Press F11 to exit full screen'}
   pref.full=full&&expanded();persist();resize();
 }
 function menu(){
   return at('Display',817,204,558,64,'setting-title center')+
     btn('display-windowed','Windowed','Windowed',832,292,253,80,'slab screen-mode')+
     btn('display-fullscreen','Full screen','Full screen',1110,292,253,80,'slab screen-mode')+
     at('<label for="display-aspect">Aspect ratio</label><select id="display-aspect"></select>',830,406,538,116,'screen-option')+
     at('<label for="display-resolution">Resolution</label><select id="display-resolution"></select>',830,537,538,116,'screen-option')+
     at('<output id="display-size" aria-live="polite"></output>',800,670,590,62,'center screen-readout');
 }
 function bind(){
   const ratio=document.getElementById('display-aspect'),res=document.getElementById('display-resolution');
   const list=()=>{
     res.replaceChildren(new Option('Auto · Fit window','auto'));
     for(const k of pref.aspect==='auto'?ratios:[pref.aspect]){
       const group=document.createElement('optgroup');group.label=k;
       for(const val of sizes[k])group.append(new Option(val.replace('x',' × '),val));
       res.append(group);
     }
     ratio.value=pref.aspect;res.value=pref.resolution;
   };
   ratio.add(new Option('Auto · Match screen','auto'));
   for(const k of ratios)ratio.add(new Option(k,k));
   ratio.onchange=()=>{
     message='';pref.aspect=ratio.value;pref.resolution='auto';list();persist();resize();
   };
   res.onchange=()=>{
     message='';pref.resolution=res.value;
     if(res.value!=='auto')pref.aspect=ratios.find(k=>sizes[k].includes(res.value));
     list();persist();requestSize();resize();
   };
   message='';list();resize();
 }
 document.addEventListener('fullscreenchange',()=>{
    pref.full=!!document.fullscreenElement;persist();resize();
 });
 // Browsers allow fullscreen restoration only after a user gesture.
 function firstGesture(e){
   if(!e.isTrusted||!restore||e.target.closest('#overlay,[data-k="full"],[data-k="settings"]'))return;
   mode(true);
 }
 document.addEventListener('click',firstGesture,true);
 window.addEventListener('DOMContentLoaded',()=>{if(!restore)requestSize();resize()},{once:true});
 return {fit,menu,bind,canvas,mode,toggle:()=>mode(!expanded())};
})();
