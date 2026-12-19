'use strict';
// Only the newest window for this profile may commit saves. A previous window
// can still receive pagehide after a new adventure has already started.
const SnowSave=(()=>{
  const key=saveKey('snowbell/window');
  const id=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random();
  let replaced=false;
  try{localStorage.setItem(key,id)}catch{}
  function active(){
    if(replaced)return false;
    try{
      const owner=localStorage.getItem(key);
      return !owner||owner===id;
    }catch{return true}
  }
  function check(){
    if(document.readyState==='loading'||replaced||active())return;
    replaced=true;
    nav('switched');
    audio.setVolumes({music:0,voice:0,sfx:0});
    bg('aurora');
    paint(at('',259,265,1082,445,'plaque')+
      txt('Open in another window',307,319,986,123,60,'panel-title')+
      big('switch-here','Play here',800,500,440,118,'play'));
  }
  window.addEventListener('storage',e=>{if(e.key===key)check()});
  window.addEventListener('pageshow',check);
  function write(name,value){
    if(!active())return;
    try{
      if(value===undefined)localStorage.removeItem(name);
      else localStorage.setItem(name,JSON.stringify(value));
    }catch{}
  }
  return {write};
})();
