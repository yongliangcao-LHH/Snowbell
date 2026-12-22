'use strict';
// Local MP3s use HTMLAudioElement. file:// media can be silent when routed
// through Web Audio. Gains below are based on the decoded full-track RMS.
window.SnowMusic=(()=>{
 const tracks={
   elsa:[.1903,116.6],ana:[.2406,179.6],asuka:[.1669,78.6],
   saber:[.1456,77.7],lan:[.0399,62.6],dragon:[.2935,12.6],
   mountain:[.18985,0],lingji:[.19987,0],wukong:[.1084,0]
 };
 const base=document.currentScript.src,players=new Map();
 let themeId=null,guest=null,remaining=0,active=null,unlocked=false,master=.45,silent=false;
 let fadeScore=()=>{},last=0,frame=0,duck=1,voice=false;
 function get(id){
   if(players.has(id))return players.get(id);
   const [rms,cue]=tracks[id],audio=new Audio();
   const entry={audio,id,gain:0,cue,level:.072/rms,ready:false,failed:false};
   audio.loop=true;audio.volume=0;
   audio.onplaying=()=>{entry.ready=true;wake()};
   audio.onerror=()=>{entry.failed=true;entry.ready=false;wake()};
   audio.src=new URL('music/'+id+'.mp3',base).href;
   players.set(id,entry);
   return entry;
 }
 function play(entry){
   if(!entry||!entry.audio.paused||entry.failed||!unlocked||!master||document.hidden)return;
   entry.audio.play().catch(e=>{
     if(e.name!=='AbortError'&&active===entry){
       entry.ready=false;
       if(e.name!=='NotAllowedError')entry.failed=true;
       wake();
     }
   });
 }
 function wake(){if(!frame&&!document.hidden)frame=requestAnimationFrame(update)}
 function choose(highlight=false,forceCue=false){
   const id=guest||themeId;
   const next=id&&tracks[id]?get(id):null;
   if((next!==active||forceCue)&&next&&highlight){
     try{next.audio.currentTime=next.cue}catch{}
   }
   active=next;
   play(active);wake();
 }
 function theme(id,preview=false){
   silent=false;themeId=id;guest=null;remaining=0;choose(preview);
 }
 function feature(id,seconds=0){
   guest=id;remaining=seconds;choose(!!id,!!id);
 }
 function silence(){
   silent=true;themeId=guest=active=null;remaining=0;
   for(const e of players.values()){
     e.audio.pause();e.audio.volume=0;e.ready=false;e.gain=0;
   }
   fadeScore(0);
 }
 function update(now){
   frame=0;
   const dt=last?Math.min(.1,(now-last)/1000):.016;last=now;
   if(document.hidden)return;
   if(remaining>0&&(remaining-=dt)<=0)feature(null);
   const target=voice ? .25 : 1;
   duck+=Math.min(1,dt/(voice ? .043 : .16))*(target-duck);
   if(Math.abs(duck-target)<.003)duck=target;
   let changing=false;
   for(const e of players.values()){
     const on=e===active&&e.ready&&!e.failed;
     e.gain=Math.max(0,Math.min(1,e.gain+(on?dt:-dt)));
     // The film and Wukong theme were mastered together. Keep the louder
     // theme adjustable across the full slider, including the top end.
     const volume=e.id==='wukong'?master/(.2+.8*master):master*e.level;
     e.audio.volume=Math.min(1,volume*duck*e.gain);
     if(!master||(!e.gain&&e!==active)){
       if(!e.audio.paused)e.audio.pause();
       e.ready=false;
     }
     if(e.gain>0&&e.gain<1)changing=true;
   }
   fadeScore(silent||active?.ready&&!active.failed?0:1);
   if(changing||remaining>0||duck!==target)wake();
   else last=0;
 }
 function mix(value,speaking){
   master=value;voice=speaking;
   if(!master)for(const e of players.values()){e.audio.volume=0;e.audio.pause();e.ready=false}
   else play(active);
   wake();
 }
 function unlock(onScore){
   unlocked=true;fadeScore=onScore;
   play(active);wake();
 }
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){
     cancelAnimationFrame(frame);last=frame=0;
     for(const e of players.values())e.audio.pause();
   }else{play(active);wake()}
 });
 return {theme,feature,silence,unlock,mix,selected:()=>silent||!!active&&!active.failed};
})();
