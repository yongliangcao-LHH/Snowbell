'use strict';
// The EXEs pass a private loopback port in the fragment. Opening the page
// directly is also supported within a single browser storage partition.
window.SkillSync=(()=>{
 const mode=window.dragonLab?'lab':parentMode?'parent':'standard';
 const labels={lab:'龙岛测试版',parent:'家长版',standard:'正式版'};
 const match=location.protocol==='file:'&&/^#skills=(\d{1,5}\/[0-9a-f]{32})$/.exec(location.hash);
 const url=match?'http://127.0.0.1:'+match[1]:'';
 const key='lab/snowbell/skill-sets/1',cached=saveKey('snowbell/last-skill-set');
 let sets={},signature='',serial=0,offline=false;
 function read(key){
   try{return JSON.parse(localStorage.getItem(key)||'{}')||{}}catch{return {}}
 }
 function accept(data,notify=true){
   if(!data||typeof data!=='object'||Array.isArray(data))throw Error('没有读到有效的技能配置');
   const next={};
   for(const k of Object.keys(labels))next[k]=SkillBook.validate(data[k]??{});
   sets=next;const text=JSON.stringify(next[mode]);
   if(text===signature)return;
   signature=text;
   const previous={...SkillBook.values.enemy};
   SkillBook.apply(next[mode]);
   if(url)try{localStorage.setItem(cached,text)}catch{}
   if(notify){
     if(screen==='dragon')window.Dragon?.retune(previous);
     if(screen==='guard')window.Guard?.retune(previous);
     if(document.querySelector('#lab'))window.DragonLab?.update();
   }
 }
 async function request(update){
   const r=await fetch(url,{method:update?'POST':'GET',cache:'no-store',credentials:'omit',
     signal:AbortSignal.timeout(4500),body:update?JSON.stringify(update):undefined});
   if(!r.ok)throw Error('配置写入失败');
   return r.json();
 }
 async function refresh(notify=true){
   const seq=++serial;
   try{
     const data=url?await request():read(key);
     if(seq===serial){accept(data,notify);offline=false}
   }catch{
     if(seq!==serial)return;
     offline=true;
     if(!signature){
       try{accept({[mode]:read(cached)},false)}catch{accept({},false)}
     }
   }
 }
 let writing=false;
 async function publish(targets,changes){
   if(!window.dragonLab||writing||!targets.length||targets.some(k=>!Object.hasOwn(labels,k)))throw Error('请选择生效范围');
   const clean=SkillBook.validate(changes);
   const patch=Object.fromEntries(targets.map(k=>[k,clean]));
   writing=true;++serial;
   try{
      let saved;
      if(url)saved=await request(patch);
      else{
        saved={...read(key),...patch};
        localStorage.setItem(key,JSON.stringify(saved));
      }
      for(const k of targets){
        const result=SkillBook.validate(saved[k]);
        if(Object.keys(result).length!==Object.keys(clean).length||
            Object.entries(clean).some(([id,value])=>!SkillBook.same(value,result[id])))throw Error('未保存');
      }
      accept(saved);offline=false;
   }catch{
      offline=true;
      throw Error(url?'未能同步，请重新打开龙岛测试版后再试。':'无法保存，请允许本机存储。');
   }finally{writing=false}
 }
 const poll=()=>{if(!writing)refresh()};
 async function start(){
   await refresh(false);
   if(url){
     setInterval(poll,4000);
     addEventListener('focus',poll);
     addEventListener('pagehide',()=>navigator.sendBeacon(url+'/close',''));
   }else addEventListener('storage',e=>{if(e.key===key)poll()});
 }
 return {start,mode,labels,publish,profile:k=>structuredClone(sets[k]||{}),get connected(){return !!url&&!offline},get offline(){return offline}};
})();
