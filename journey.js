'use strict';
// Three learning worlds share one gate for both adventures.
window.SnowJourney=(()=>{
 const key=saveKey('snowbell/worlds/2');
 const chapters=['Bellbrook','Pinewood','Mirror Lake','Sky Guard'];
 const scenery=['mill','forest','lake','field'];
 const notesAt=[4,8];
 const state={wins:[0,0,0],entry:-1,slots:{},crown:false,gift:false,taught:0};
 const allCounts=()=>[data.won,...state.wins];
 const lessons=()=>allCounts().slice(0,3);
 const unlocked=()=>parentMode||window.dragonLab||lessons().every(n=>n===8);
 let here=-1;
 const valid=i=>Number.isInteger(i)&&i>=0&&i<24;
 const group=i=>Math.floor(i/8);
 const title=i=>i<16?Quests.names[i]:Guard.names[i-16];
 const reached=i=>valid(i)&&i%8<=state.wins[group(i)];
 const allowed=i=>reached(i)&&(i<16||unlocked());
 const saveAll=()=>SnowSave.write(key,state);
 try{
   const old=JSON.parse(localStorage.getItem(key));
   if(old&&old.wins?.length===3){
     state.wins=state.wins.map((v,i)=>Number.isInteger(old.wins[i])?Math.min(8,Math.max(0,old.wins[i])):0);
     // An older save may contain a Sky Guard battle before the new gate opens.
     for(let i=0;i<24;i++)if(reached(i)&&old.slots?.[i]&&typeof old.slots[i]==='object')state.slots[i]=old.slots[i];
     const ready=unlocked();
     state.taught=(old.taught&7)|((1<<Math.min(3,state.wins[2]))-1);
     if(allowed(old.entry)||old.entry===24&&ready)state.entry=old.entry;
     // Old crowns only recorded a dragon win, before Wukong existed.
     state.gift=ready&&!!old.gift;
     state.crown=state.gift;
     if(!data.hero&&(state.entry>=0||state.wins.some(Boolean))){
       data.hero='elsa';data.buddies=Team.deal(data.hero);save();
     }
   }
 }catch{}
 let focused=valid(state.entry)?group(state.entry)+1:0;
 const focus=n=>{focused=n};
 const bookFriend=()=>Team.buddy(focused);
 const main=()=>{focus(0);here=-1;state.entry=-1;saveAll()};
 function reset(){
   state.wins.fill(0);
   state.slots={};
   state.crown=state.gift=false;
   main();
 }
 const active=()=>allowed(state.entry)||state.entry===24&&unlocked();
 const notes=()=>[data.won,...state.wins].flatMap(count=>notesAt.map(mark=>state.gift||count>=mark));
 function sound(i,el){
   if(!notes()[i])return wrong(el);
   audio.chime([0,1,2,0,2,3,2,0][i]);sparkle(...centerOf(el),9);
 }
 const power=()=>Math.max(...state.wins.map(n=>powerAtWorld(n)));
 function powerAtWorld(n){return n>=8?4:n>=6?3:n>=4?2:n>=1?1:0}
 const link=(k,label,pic,x,y,w,h,css='')=>btn('j-'+k,label,`<span>${pic}</span>${label}`,x-w/2,y-h/2,w,h,'j-link '+css);
 const worldButton=(x,y)=>link('worlds','Worlds',icon('map'),x,y,276,88);
 const bossArt=n=>'<img src="art/'+(n===3?'witch':'dragon')+'.png" draggable="false" alt="">';
 function battleLinks(x,y,w){
    const pad=22,half=(w-pad)/2;
    return [3,4].map((n,j)=>{
      const label=n===3?'Sky Guard':'Dragon Isle';
      const lock=unlocked()?'':badge('lock',half-12,5,54,'sh');
      return btn('j-zone'+n,label+(unlocked()?'':', locked'),'<span>'+bossArt(n)+'</span>'+label+lock,
          x+j*(half+pad),y,half,99,'j-link j-shortcut '+(n===3?'j-guard':'j-dragon'));
    }).join('');
 }
 const links=()=>btn('j-worlds','Worlds','<span>'+icon('map')+'</span>Worlds',487,833,223,99,'j-link j-small')+
   btn('numbers','Numbers','<i>123</i>Numbers',732,833,244,99,'j-link j-math j-small')+
   battleLinks(998,833,562);
 const hasProgress=()=>active()||allCounts().some(Boolean)||Object.keys(state.slots).length>0;
 function partner(n,x,y){
   const id=Team.buddy(n);
   return btn('j-buddy'+n,Team.name(id),at(Team.face(id),-7,-7,98,98)+Team.name(id),x,y,245,83,'j-buddy');
 }
 function worlds(){
   nav('worlds');bg('aurora');
   const counts=lessons(),done=counts.filter(n=>n===8).length,open=unlocked();
   let html=at('',0,0,1600,1000,'j-dusk')+orb('home','Home',39,31,98)+orb('settings','Settings',1462,31,98,'gear')+
     txt('Choose a world',436,29,728,96,57,'banner')+actor('princess',174,817,510,'enter')+
     txt(Team.name(Team.leader()),44,850,254,82,44,'banner');
   for(let n=0;n<3;n++){
      const friend=Team.buddy(n),doneHere=counts[n]===8;
      const stars=repeat(8,i=>'<span class="'+(i<counts[n]?'':'j-empty')+'">'+icon('star')+'</span>');
      const card=Team.actor(friend,195,283,249,'j-guest')+
        at('',0,0,377,355,'j-shade')+
        txt(chapters[n],5,209,367,56,48,'j-region')+
        txt('with '+Team.name(friend),8,263,360,37,29,'j-with')+
        at(stars,18,304,340,42,'j-stars')+
        badge(doneHere?'check':['bell','paw','frost'][n],47,48,68,'j-world-emblem'+(doneHere?' complete':''));
      html+=btn('j-zone'+n,chapters[n]+' with '+Team.name(friend)+', '+counts[n]+' of 8',card,
        333+n*416,163,389,367,'j-place j-school enter','background-image:url(art/'+scenery[n]+'.png)');
   }
   const progress=repeat(3,i=>'<i class="'+(counts[i]===8?'earned':'')+'">'+icon(counts[i]===8?'check':'star')+'</i>');
   const heading=open?(parentMode?'Parent mode · Choose a battle':'Choose a battle'):'Finish all 3 worlds';
   html+=at('<i></i>'+heading+(open?'':'<span>'+progress+'</span><b>'+done+' / 3</b>')+'<i></i>',329,552,1224,89,'j-bridge');
   for(const n of [3,4]){
     const guard=n===3,title=guard?chapters[3]:'Dragon Isle';
     const sub=guard?'with '+Team.name(Team.buddy(3)):state.crown?'Song restored!':'Find your friends';
     const label=!open?'Locked':guard?state.wins[2]+' / 8':Dragon.hasSave()?'Continue':state.crown?'Play again':'Play';
     const pic=at(bossArt(n),-14,-11,295,285,'j-boss');
     const status=at('<span>'+icon(open?guard&&state.wins[2]===8?'check':'play':'lock')+'</span>'+label,276,172,277,75,'j-access');
     const card=pic+txt(title,240,24,340,78,51,'j-region')+txt(sub,241,99,338,53,33,'j-with')+status;
     html+=btn('j-zone'+n,title+', '+label,card,333+(n-3)*625,662,596,276,
       'j-place j-battle enter '+(guard?'j-keep':'j-isle')+(open?' j-open':''));
   }
   paint(html);say('Pick a trail.');
 }
 function locked(n){
   if(screen!=='worlds')worlds();
   const gate=keyEl('j-zone'+n);
   if(gate)wrong(gate);
   say('Finish the three learning worlds first.');
   pointTo('j-zone'+lessons().findIndex(count=>count<8));
 }
 function fifth(){
   if(!unlocked())return locked(4);
   nav('dragon');here=state.entry=24;saveAll();
   Dragon.start();
 }
 function victory(){if(unlocked()&&screen==='dragon'){state.crown=state.gift=true;saveAll()}}
 function battlePrize(){
   return at(bossArt(3),669,316,272,255,'bob j-boss')+at(bossArt(4),966,315,270,255,'bob j-boss');
 }
 function celebrate(){
   sparkle(810,433,23,undefined,170);sparkle(1098,433,23,undefined,170);
   later(590,()=>say('Both battles are open!'));
   later(1940,()=>[0,1,2,3].forEach((v,i)=>later(170*i,()=>audio.chime(v))));
 }
 function zone(n){
  if(n===4)return fifth();
  if(n===3&&!unlocked())return locked(3);
  if(!Number.isInteger(n)||n<0||n>3)return;
  if(n===0)return mapView();
  focus(n);
  nav('trails');bg(scenery[n]);
  let html=orb('home','Home',36,35,96)+orb('book','My Song',1340,35,96,'note')+orb('settings','Settings',1458,35,96,'gear')+
    txt(chapters[n],483,34,634,99,60,'banner')+actor('princess',203,912,477);
  const won=state.wins[n-1];
  const art=[[],['star','frost','paw','berry','moon','note','arrow','bell'],['frost','moon','star','berry','paw','note','lamp','bell']];
  const pts=[[470,693],[776,651],[1094,704],[1376,572],[1367,302],[1048,261],[745,326],[429,255]];
  const trail='M470 693C614 517 898 716 1094 704Q1489 721 1367 302Q1289 168 1048 261T429 255';
  html+=at(svg(path(trail,'none','#4838729c',28)+path(trail,'none','#fff6c9',11).replace('<path','<path stroke-dasharray="7 24"'),1600,1000),0,0,1600,1000);
  for(let [i,[x,y]] of pts.entries()){
   const number=(n-1)*8+i;
   const locked=i>won;
   const pic=locked?icon('lock'):n===3?(i===7?bossArt(3):FrostArt.foe(['puff','dash','shell','boss','dash','shell','puff'][i])):icon(art[n][i]);
   html+=btn('j-stage'+number,locked?'Locked':title(number),pic+
   `<span class="idx ${i<won?'gold':''}">${i+1}</span>`+(i<won?badge('check',18,9,50):''),x-75,y-75,150,150,'sticker '+(locked?'locked':i===won?'active':''));
  }
  if(n<3)html+=Discovery.button(n);
  html+=partner(n,57,169)+worldButton(1369,909)+txt(won<8?title((n-1)*8+won):'All clear!',412,860,737,100,49,'banner');
  paint(html);say(n===3?'Guard the crystal!':'Choose a path.');
 }
 function map(){
   if(visible())return zone(group(here)+1);
   if(screen==='book'||screen==='dragon')return worlds();
   return mapView();
 }
 function visible(){return ['quest','guard','cleared'].includes(screen)&&valid(here)}
 function load(i,restart=false){
   if(valid(i)&&i>=16&&!unlocked())return locked(3);
   if(!allowed(i))return;
   focus(group(i)+1);
   nav(i<16?'quest':'guard');here=state.entry=i;
   if(restart)delete state.slots[i];
   saveAll();
   if(i<16&&!restart&&Discovery.resume(i+8,win))return;
   if(i<16)Quests.start(i,state.slots[i]);
   else Guard.start(i-16,state.slots[i]);
 }
 function store(obj){
  if(!visible()||screen==='cleared')return;
  state.slots[here]=obj;saveAll();
 }
 function win(){
   if(!visible()||screen==='cleared')return;
   const i=here,g=group(i),num=i%8+1;
   const before=powerAt(data.won),wasOpen=unlocked();
   const fresh=state.wins[g]<num;
   state.wins[g]=Math.max(state.wins[g],num);
   state.entry=g*8+Math.min(7,state.wins[g]);
   delete state.slots[i];saveAll();
   nav('cleared');
   const note=notesAt.includes(num),last=num===8,justOpened=!wasOpen&&unlocked();
   const prize=note?icon('note'):g===2?FrostArt.gem():icon('star');
   paint(at('',0,0,1600,1000,'veil','background:#20155077')+
    actor('princess',300,937,704,'enter')+at('',557,129,887,736,'plaque enter')+
    txt(justOpened?'Both battles are open!':last?chapters[g+1]+' complete!':title(i),582,166,835,96,56,'panel-title')+
    (justOpened?battlePrize():at(prize,856,288,294,294,'bob shiny'))+
    at(repeat(8,j=>`<span class="${j<state.wins[g]?'':'j-empty'}">${icon('star')}</span>`),650,589,710,72,'j-stars')+
    orb('map','Map',641,705,105,'map',true)+orb('j-again','Replay',1259,705,105,'replay')+
    big('j-next',justOpened?'Battles':last?'Worlds':'Next',1000,689,374,114,last?'map':'next'));
   growMagic(before);sfx('win');sparkle(994,431,42,undefined,280);
   if(justOpened)return celebrate();
   if(note&&fresh)later(460,()=>audio.chime(g+1));
   later(960,()=>say(g===2?'You saved the crystal!':note?'The stars are back!':'Great job!'));
   if(last&&notes().every(Boolean))later(2300,()=>[0,1,2,0,2,3,2,0].forEach((v,i)=>later(360*i,()=>audio.chime(v))));
 }
 function act(k){
   if(k.startsWith('j-buddy')){
     const friend=Team.buddy(+k.at(-1));if(friend==='asuka')audio.entrance();
     say(Team.greet(friend));sparkle(...centerOf(keyEl(k)));return;
   }
   if(k==='j-main')return mapView();
   if(k==='j-worlds')return worlds();
   if(k.startsWith('j-zone'))return zone(+k.slice(6));
   if(k.startsWith('j-stage')){
     let n=+k.slice(7);
     if(valid(n)&&n>=16&&!unlocked())return locked(3);
     if(allowed(n))return load(n);
     return wrong(keyEl(k));
   }
   if(k==='j-again')return load(here,true);
   if(k==='j-next')return here%8===7?worlds():load(here+1);
 }
 const needsLesson=n=>n<3&&!(state.taught&(1<<n));
 function taught(n){if(n<3){state.taught|=1<<n;saveAll()}}
 return {needsLesson,taught,main,focus,bookFriend,reset,active,hasProgress,unlocked,victory,partner,map,worlds,worldButton,links,battleLinks,battlePrize,celebrate,load,act,resume:()=>state.entry===24?fifth():load(state.entry),store,win,notes,sound,power};
})();
