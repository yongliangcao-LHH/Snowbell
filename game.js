'use strict';
const $=sel=>document.querySelector(sel), game=$('#game'), world=$('#world'), modal=$('#overlay'), fx=$('#fx'), audio=window.SnowAudio;
const tag=saveKey('snowbell/save/1');
let data={won:0,current:1,states:{},vol:{music:.45,voice:1,sfx:.7},mute:false,reduced:false,visited:false};
try{
 const old=JSON.parse(localStorage.getItem(tag));
 if(old && Number.isInteger(old.won)&&old.won>=0&&old.won<=8){
  data.won=old.won;
  data.hero=Team.valid(old.hero)?old.hero:old.visited||old.won?'elsa':null;
  if(data.hero)data.buddies=Team.deal(data.hero,old.buddies);
  data.pipeHistory=old.pipeHistory||{};
  const open=Math.min(8,data.won+1);
  data.current=Number.isInteger(old.current)&&old.current>0&&old.current<=open?old.current:open;
  data.mute=!!old.mute;data.reduced=!!old.reduced;data.visited=!!old.visited||old.won>0;
  for(let k of Object.keys(data.vol))if(Number.isFinite(old.vol?.[k]))data.vol[k]=Math.max(0,Math.min(1,old.vol[k]));
  for(let i=1;i<=open;i++){
   let st=old.states?.[i];
   if(!Number.isInteger(st?.step)||st.step<0||st.step>[0,2,0,4,2,2,2,1,4][i])continue;
   let clean={step:st.step};
   if(i===2)clean.mask=st.mask&3;
   if(i>=3){
     if((i===7||i===8)&&st.pipes)clean.pipes=st.pipes;
     clean.quiz=SnowNumbers.validStory(i,st.quiz)?st.quiz:SnowNumbers.story(i,i===3&&st.step>0&&!st.quiz);
     if(i===4||i===8)clean.board=clean.step?clean.quiz.need:(clean.quiz.options.includes(st.board)?st.board:0);
     if(i===5&&st.step===2)clean.eaten=[1,2,4,8,16].includes(st.eaten)&&st.eaten<(1<<clean.quiz.big)?st.eaten:1;
     if(i===6)clean.counted=st.counted&1023;
   }
   data.states[i]=clean;
  }
 }
}catch{}
const save=()=>SnowSave.write(tag,data);
function preferences(){
  audio.setVolumes(data.mute?{music:0,sfx:0,voice:0}:data.vol);
  world.classList.toggle('reduced',data.reduced);save();
}
let scale=1;
function resize(){scale=SnowDisplay.fit()}
window.addEventListener('resize',resize);resize();preferences();
let screen='home',lv=0,s={},busy=false,timers=[],line='',miss=0,lastHint='',guided=false;
let ctas={},labels={},scenery='',undo=[],drag=null;
const names=['','A Little Star','Snowy Clues','Little Tracks','The Missing Bridge','Snack Time','A Tasty Bite','The Silent Bells','The First Light'];
const chars={princess:'Princess Elsa',pilot:'Asuka',ana:'Ana',saber:'Saber',mech:'Unit-02',fox:'Fox',deer:'Deer'};
const sfx=k=>audio.sfx(k),say=t=>audio.say(t);
const later=(ms,fn)=>{let id=setTimeout(()=>{timers=timers.filter(x=>x!==id);fn()},ms);timers.push(id);return id};
const pc=(x,y,w,h)=>`left:${x}px;top:${y}px;width:${w}px;height:${h}px;`;
const at=(html,x,y,w,h=w,cls='',style='')=>`<div class="pos ${cls}" style="${pc(x,y,w,h)}${style}">${html}</div>`;
function btn(k,label,html,x,y,w,h=w,cls='',style=''){
  return `<button type="button" data-k="${k}" aria-label="${label}" class="pos ${cls}" style="${pc(x,y,w,h)}${style}">${html}</button>`;
}
const keyEl=k=>document.querySelector(`[data-k="${k}"]`);
const orb=(k,t,x,y,w=94,face=k,blue=false)=>btn(k,t,orbface(face,blue),x,y,w,w,'orb');
const big=(k,t,cx,y,w=330,h=105,ic='play',cl='')=>btn(k,t,(ic?icon(ic):'')+t,cx-w/2,y,w,h,'cta '+cl);
const img=k=>`<img draggable="false" src="art/${({pilot:'asuka.png',mech:'unit-02.png',ana:'ana.png',saber:'saber.png'})[k]||k+'.svg'}" alt="${chars[k]}">`;
// Match the original chapter save. Replays never take a skill away.
const hairMilestones=[1,4,6,8]; // Arrow, Asuka, Ice Lock, Blizzard
const hairMask=[23,38,44,49,56];
const powerAt=won=>Math.max(hairMilestones.filter(stage=>stage<=won).length,window.SnowJourney?.power()||0);
function portrait(id=Team.leader()){
 if(id!=='elsa')return '<div class="portrait">'+Team.img(id)+'</div>';
 const power=powerAt(data.won);
 return `<div class="portrait" data-power="${power}" style="--frost:${hairMask[power]}%">
  <img draggable="false" class="teal" src="art/elsa-start.png" alt="${chars.princess}">
  <img draggable="false" class="silver" src="art/elsa-start.png" alt="">
 </div>`;
}
function growMagic(before){
 const power=powerAt(data.won);
 if(before===power||data.reduced)return;
 const hero=$('.princess .portrait');
 if(!hero?.querySelector('.silver')){sparkle(291,455,19,[Team.color(Team.leader()),'#fff']);return}
 const from=hairMask[before],to=hairMask[power];
 animate(hero.querySelector('.silver'),[
  {maskPosition:'0% '+from+'%'},{maskPosition:'0% '+to+'%'}
 ],1650,{delay:380,fill:'backwards'});
 later(620,()=>sparkle(168,500,15,undefined,93));
 later(1110,()=>sparkle(390,365,12,undefined,83));
}
function actor(k,x,base,h,other=''){
  if(k==='princess')return Team.actor(Team.leader(),x,base,h,'princess '+other);
  const width=h*(k==='mech'?.95:1);
  return at(img(k),x-width/2,base-h,width,h,'hero '+k+' '+other);
}
// Match the hand on the five different poses, including the right-facing heroes.
function palmPoint(x,base,h){
 const [dx,dy]={elsa:[.20,.70],asuka:[.245,.70],ana:[.158,.68],saber:[.247,.584],lan:[.17,.661]}[Team.leader()];
 return [x+dx*h,base-dy*h];
}
const badge=(k,x,y,w,c='')=>at(icon(k),x-w/2,y-w/2,w,w,c);
const txt=(t,x,y,w,h,sz,c='caption',style='')=>at(t,x,y,w,h,`center ${c}`,`font-size:${sz}px;${style}`);
function bg(name){
  if(scenery!==name){scenery=name;document.body.style.setProperty('--scenery',`url("art/${name}.png")`)}
}
function timerClear(){timers.forEach(clearTimeout);timers=[];busy=false;drag=null;fx.innerHTML='';}
function nav(page){
  Discovery.stop();
  if(screen==='quest')Quests.stop();
  if(screen==='guard')Guard.stop();
  if(screen==='dragon')Dragon.stop();
  if(screen==='level'&&window.SnowPipes?.stop)SnowPipes.stop();
  timerClear();modal.innerHTML='';audio.stopVoice();
  game.inert=false;screen=page;
  SnowMusic.theme(['home','map','intro','worlds','trails','guard','dragon','party','cleared'].includes(page)?data.hero:null);
  undo=[];miss=0;guided=false;line='';lastHint='';
}
function paint(html){game.innerHTML=html}
function animate(el,frames,ms=500,extra={}){if(!el||data.reduced)return;return el.animate(frames,{duration:ms,easing:'ease-in-out',...extra})}
function sparkle(x,y,count=14,colors=['#ffe362','#fff','#7effff','#ffaae2'],dist=110){
  if(data.reduced)return;
  for(let i=0;i<count;i++){
    const el=document.createElement('div'),a=Math.PI*2*i/count,r=dist*(.5+Math.random()),w=17+Math.random()*26;
    el.className='pos';el.style.cssText=pc(x-w/2,y-w/2,w,w);
    el.innerHTML=svg(sparklePath(colors[i%colors.length]));fx.append(el);
    const dx=r*Math.cos(a),dy=r*Math.sin(a);
    el.animate([{transform:'scale(.25)'},{opacity:1,offset:.6,transform:`translate(${dx*.75}px,${dy*.75}px) scale(1)`},{transform:`translate(${dx}px,${dy+30}px) scale(.1)`,opacity:0}],{duration:550+Math.random()*450,fill:'forwards'}).onfinish=()=>el.remove();
  }
}
function sparklePath(c){return glyphs.sparkle.replace('#fffedd',c)}
function centerOf(el){
  let a=el.getBoundingClientRect(),b=world.getBoundingClientRect();return [(a.left+a.width/2-b.left)/scale,(a.top+a.height/2-b.top)/scale]
}
function pointTo(k){
  const el=keyEl(k);if(!el)return;
  $('.guide')?.remove();el.classList.add('hint');
  let [x,y]=centerOf(el);game.insertAdjacentHTML('beforeend',badge('hand',Math.min(1535,x+24),Math.min(920,y+60),110,'guide'));
}
function fly(k,x0,y0,x,y,ms=620){
  if(data.reduced)return;
  fx.insertAdjacentHTML('beforeend',badge(k,x0,y0,94,'ice'));
  let el=fx.lastElementChild,dx=x-x0,dy=y-y0;
  animate(el,[{transform:'scale(.35)'},{transform:`translate(${dx/2}px,${dy/2-90}px) scale(1.05)`},{transform:`translate(${dx}px,${dy}px) scale(.7)`}],ms,{fill:'forwards'}).onfinish=()=>el.remove();
}
function twinkles(){
 return [[554,187],[620,135],[1287,609],[1450,388],[625,491],[1180,160],[505,630],[144,195],[734,552],[814,80]].map(([x,y],i)=>at(icon('sparkle'),x,y,28+i%3*10,28+i%3*10,'shiny',`animation:twinkle ${2+i%3}s ${-i*.4}s infinite;`)).join('');
}
function intro(){
 nav('intro');bg('aurora');
 paint(actor('princess',326,936,715,'enter')+
  txt(Team.name(Team.leader()),628,163,748,112,64,'banner')+
  at('',625,368,799,282,'plaque enter')+
  at(svg(repeat(5,i=>path(`M0 ${10+i*28}H700`,'none','#8c759d',3)),700,140),677,446,696,140)+
  repeat(8,i=>badge('note',713+i*88,526-(i%4)*22,73,'lost'))+
  big('begin',"Let's go!",1039,760,365,108,'play'));
 say(Team.greet(Team.leader()));
 later(2830,()=>{
  say('My notes flew away!');
  document.querySelectorAll('.lost').forEach((el,i)=>{
    animate(el,[{opacity:1},{transform:`translate(${260-i*28}px,-380px) rotate(${30+i*11}deg)`,opacity:0}],1150,{delay:i*105,fill:'forwards'});
  });
 });
 later(4600,()=>say("Let's find the lost notes!"));
 later(6800,()=>level(1));
}
function blizzard(){
 say(Team.cheer(Team.leader()));sfx('freeze');
 if(data.reduced)return;
 for(let i=0;i<38;i++){
  const sz=32+Math.random()*72;
  fx.insertAdjacentHTML('beforeend',badge(Team.glyph(Team.leader()),...palmPoint(398,931,635),sz,'ice'));
  const el=fx.lastElementChild;
  animate(el,[{opacity:.2,transform:'scale(.2)'},{opacity:.95,transform:`translate(${Math.random()*650-140}px,${-Math.random()*390-30}px) rotate(120deg)`},{opacity:0,transform:`translate(${Math.random()*1570-530}px,540px) rotate(405deg)`}],1700+Math.random()*900,{delay:Math.random()*850,fill:'both'}).onfinish=()=>el.remove();
 }
}
function home(){
 nav('home');bg('aurora');
 const active=data.visited||SnowJourney.active()||SnowJourney.hasProgress();
 const [handX,handY]=palmPoint(307,938,793);
 paint(actor('princess',307,938,793,'enter')+
  btn('magic',Team.name(Team.leader()),icon(Team.glyph(Team.leader())),handX-54,handY-130,108,108,'bob ice')+
  at(logo(),585,118,848,520,'sh enter')+twinkles()+
  (active?
    orb('j-main','Bellbrook',541,653,102,'map',true)+
    big('play','Continue',838,651,337,108,'play','home-choice')+
    big('new-game','New Game',1217,651,345,108,'star','alt home-choice')+
    orb('book','My song',1415,653,102,'note'):
    big('new-game','New Game',1000,651,422,108))+
  SnowJourney.links()+SnowFriends.link()+txt(releaseVersion,32,925,161,51,29,'release')+
  orb('mute','Sound',1118,30,90,data.mute?'mute':'hear')+orb('full','Full screen',1233,30,90,'expand')+orb('settings','Settings',1348,30,90,'gear')+SnowExit.button());
}
function askNewGame(){
 if(screen!=='home'||modal.firstChild)return;
 sfx('tap');
 if(!data.visited&&!SnowJourney.hasProgress()&&!SnowNumbers.hasPractice())return SnowFriends.pick('new');
 audio.stopVoice();game.inert=true;
 modal.innerHTML=`<div class="shade" role="dialog" aria-modal="true" aria-label="Start a new game?">
   ${at('',316,229,968,537,'plaque')+badge('star',800,234,141,'shiny')+
    txt('Start a new game?',351,314,898,90,66,'panel-title')+
    txt('All five worlds and powers will reset.',342,415,916,65,43,'')+
    txt('Your number practice will start over too.',342,478,916,60,36,'')+
    big('new-back','Back',1008,586,325,105,'undo')+
    big('new-start','Start over',619,586,369,105,'replay','alt home-choice')}
 </div>`;
 keyEl('new-back').focus({preventScroll:true});
}
function startOver(){
 if(screen!=='home'||!modal.querySelector('[data-k="new-start"]'))return;
 SnowFriends.pick('new');
}
function chooseHero(hero,route){
 if(screen!=='pick'||!Team.valid(hero))return;
 if(route==='new'){
   // Commit only after the final choice. Backing out leaves the entire old save intact.
   data={won:0,current:1,states:{},visited:true,hero,buddies:Team.deal(hero),vol:data.vol,mute:data.mute,reduced:data.reduced};
   SnowJourney.reset();Discovery.reset();SnowNumbers.reset();Quests.reset();Dragon.reset();
   lv=0;s={};puzzle={};save();sfx('sparkle');return intro();
 }
 data.buddies=Team.deal(hero,hero===data.hero?data.buddies:null);
 data.hero=hero;save();sfx('sparkle');
 if(parentMode&&route==='parent-run'){
   Dragon.reset();
   SnowJourney.act('j-zone4');
   return Dragon.act('d-begin');
 }
 SnowJourney.act(route);
}
function mapView(){
 nav('map');bg('map');
 SnowJourney.focus(0);
 const pts=[[320,520],[539,645],[709,739],[937,687],[1138,518],[943,350],[1076,193],[1329,323]];
 const route='M320 520 Q419 490 539 645Q639 740 709 739 Q870 756 937 687Q1100 657 1138 518 Q1168 428 943 350 Q863 240 1076 193Q1243 179 1329 323';
 const signs=['star','lamp','paw','gear','berry','berry','bell','note'];
 let html=at(svg(path(route,'none','#d7f7ffd9',30)+path(route,'none','#5e64a8',11).replace('<path','<path stroke-dasharray="9 25"'),1600,1000),0,0,1600,1000)+
  orb('home','Home',38,35,98)+orb('book','My song',1343,35,96,'note')+orb('settings','Settings',1460,35,96,'gear')+txt('Bellbrook',556,30,488,98,56,'banner')+actor('princess',154,664,310);
 pts.forEach(([x,y],i)=>{
  const n=i+1,locked=n>data.won+1,done=n<=data.won;
  let label=locked?'Locked':names[n];
  const body=icon(locked?'lock':signs[i])+`<span class="idx ${done?'gold':''}">${n}</span>`+(done?badge('check',18,8,48):'');
  html+=btn('lv'+n,label,body,x-65,y-65,130,130,'sticker '+(locked?'locked':done?'':'active'));
 });
 html+=Discovery.button(0)+SnowJourney.partner(0,55,776)+txt(data.won===8?'Bellbrook complete!':names[data.won+1],440,876,720,88,43,'banner')+SnowJourney.worldButton(1338,905);
 paint(html);say('Choose a path.');
}
function book(){
 nav('book');bg('aurora');
 let html=orb('map','Map',39,35,100)+orb('home','Home',1450,35,100)+txt('My Song',545,45,510,102,59,'banner')+
 actor('princess',258,946,580)+at('',494,218,1000,610,'plaque enter')+
 txt(Team.name(Team.leader()),586,252,815,73,59,'panel-title');
 const coords=[0,-1,-2,0,-2,-3,-4,-2];
 html+=at(svg(repeat(5,i=>path(`M20 ${10+i*24}H870`,'none','#72588d88',3)),900,140),544,385,900,140);
 const song=SnowJourney.notes();
 for(let i=0;i<8;i++)html+=btn('song'+i,`Note ${i+1}`,icon('note'),562+i*110,415+coords[i]*14,80,80,song[i]?'pulse':'',song[i]?'':'filter:grayscale(1);opacity:.25');
 html+=SnowJourney.worldButton(1000,902);
 const lead=Team.leader(),gm=Team.glyph(lead),friend=SnowJourney.bookFriend();
 for(const [i,label,k] of [[0,Team.talent(lead,0),lead==='elsa'?'arrow':gm],[1,Team.name(friend)],[2,Team.talent(lead,1),gm],[3,Team.talent(lead),gm]]){
  const x=571+i*230,ready=powerAt(data.won)>i;
  const face=i===1?Team.img(friend):i===3?svg(g('translate(0 12) scale(.65)',glyphs[gm])+g('translate(51 1) scale(.5)',glyphs[gm])+g('translate(46 56) scale(.46)',glyphs[gm])):icon(k);
  html+=btn('perk'+i,label,ready?face:icon('lock'),x,566,155,155,'slab');
  html+=txt(ready?label:`Level ${hairMilestones[i]}`,x-36,735,227,68,37,'');
 }
 paint(html);
}
function options(){
 if(busy||modal.firstChild)return;
 audio.stopVoice();game.inert=true;
 let html=at('',128,72,1344,850,'plaque')+txt('Settings',476,100,648,96,65,'panel-title')+orb('resume','Back',1398,47,110,'close')+
    at('',792,225,4,481,'setting-rule')+at('Sound & motion',206,204,540,64,'setting-title center');
 for(let [i,n,l,k] of [[0,'voice','Voice','hear'],[1,'music','Music','note'],[2,'sfx','Sounds','bell']]){
   html+=at(icon(k)+l,214,292+i*102,214,76,'slabel')+
      at(`<input type="range" aria-label="${l}" min="0" max="1" step=".05" data-vol="${n}" value="${data.vol[n]}">`,448,292+i*102,270,76)
 }
 html+=btn('reduce','Gentle motion',(data.reduced?'✓ ':'')+'Gentle motion',212,617,370,81,'slab '+(data.reduced?'sel':''))+
    orb('mute','Sound on or off',626,610,93,data.mute?'mute':'hear')+SnowDisplay.menu()+
    orb('home','Home',213,756,94)+big('resume','Back',800,758,340,89,'play')+
    txt('Snowbell Valley · '+releaseVersion,534,859,532,43,26,'release-settings');
 modal.innerHTML=`<div class="shade" role="dialog" aria-modal="true" aria-label="Settings">${html}</div>`;
 SnowDisplay.bind();
}
function closeOptions(){modal.innerHTML='';game.inert=false;Discovery.refresh()}
modal.addEventListener('input',e=>{const k=e.target.dataset.vol;if(k){data.mute=false;data.vol[k]=+e.target.value;preferences();modal.querySelector('[data-k="mute"]').innerHTML=orbface('hear')}});
modal.addEventListener('change',e=>{if(e.target.dataset.vol==='voice')say("Let's go!");else sfx('note')});
// A scene only describes what is currently visible. State changes are handled by act().
function level(n,restart=false){
 SnowJourney.main();
 nav('level');lv=n;data.current=n;data.visited=true;
 s=(!restart&&data.states[n])||{step:0};
 if(!restart&&Discovery.resume(n-1,award))return;
 if((n===2&&s.mask===3)||(n===3&&s.step>=4))return finish();
 if(n>=3&&!s.quiz)s.quiz=SnowNumbers.story(n);
 if(n>=7&&!SnowPipes.valid(n,s.pipes)){
    data.pipeHistory??={};
    s.pipes=SnowPipes.deal(n,data.pipeHistory[n]);
    data.pipeHistory[n]=s.pipes;
 }
 bg([1,7,8].includes(lv)?'aurora':'mill');
 const greeting=(n===4&&s.step===0&&!s.board);
 render(!greeting);
 if(greeting){
   if(Team.buddy(0)==='asuka')audio.entrance();
   const greet=()=>!modal.firstChild&&s.step===0&&!s.board&&!miss;
   later(700,()=>{if(greet())say(Team.buddy(0)==='asuka'?"I'm Asuka. Let's build a bridge!":Team.greet(Team.buddy(0)))});
   later(3730,()=>{if(greet())say(line)});
 }else if(n===8&&s.step===0&&!s.board&&Team.buddy(0)==='asuka')audio.entrance();
}
let puzzle={};
function render(talk=true){
 data.states[lv]={...s};save();
 const layouts=[null,first,difference,tracks,bridge,fruit,remaining,bells,finale];
 puzzle=layouts[lv]();
 const {scene,ask,tip,target,focus,guide}=puzzle;
 let ribbon=btn('hear','Hear the clue again',`<span class="badge">${lv}</span><span>${ask}</span><span class="say">${icon('hear')}</span>`,320,31,960,98,'banner',`font-size:${ask.length>23?43:49}px`);
 paint(scene+orb('map','Map',34,31,98,'map',true)+orb('settings','Settings',1468,31,98,'gear')+
  orb('help','Help',1340,31,98,'lamp')+orb('undo',undo.length?'Undo':'Restart level',162,31,98,undo.length?'undo':'replay')+ribbon);
 if(talk && ask!==line)say(ask);
 line=ask;
 if(guide)pointTo(target);
}
function change(fields,talk=true){
 undo.push({...s});s={...s,...fields};miss=0;guided=false;render(talk);
}
function checkpoint(step,other={}){change({step,...other})}
function hint(){
 let {focus,target,tip,ask}=puzzle;
 miss++;
 if(miss===1&&target.startsWith('gear'))SnowPipes.hint(s.pipes);
 if(!focus || miss>=2){pointTo(target);say(miss===1?(tip||ask):ask)}
 else{for(const e of document.querySelectorAll(focus))e.classList.add('hint');say(tip||ask)}
 if(miss>=3&&!guided){
  guided=true;
  game.insertAdjacentHTML('beforeend',btn('together','Together','Together',29,(lv===4||lv===8)&&!s.step?686:887,258,80,'slab sel'));
 }
}
function wrong(el,msg){
 sfx('oops');
 animate(el,[{translate:'0px'},{translate:'-10px'},{translate:'8px'},{translate:'-5px'},{translate:'0px'}],400);
 miss++;
 if(screen!=='level'){miss=0;return}
 if(miss>=2){miss--;hint()}else if(msg)say(msg);
}
function hold(ms,then){
 busy=true;
 later(data.reduced?Math.min(ms,350):ms,()=>{busy=false;then()})
}
function castAt(el,then,frozen=false){
 let [x,y]=centerOf(el),hero=$('.princess'),h=hero.offsetHeight;
 let [ox,oy]=palmPoint(hero.offsetLeft+hero.offsetWidth/2,hero.offsetTop+h,h);
 sfx(frozen?'freeze':'cast');fly(Team.leader()==='elsa'?(frozen?'frost':'arrow'):Team.glyph(Team.leader()),ox,oy,x,y,570);
 hold(575,()=>{
  sparkle(x,y,20);el.classList.add('ice');
  if(frozen)el.insertAdjacentHTML('beforeend',at('',1,1,el.offsetWidth-2,el.offsetHeight-2,'iceblock'));
  hold(680,then);
 });
}
function first(){
 const phase=s.step,order=['moon','star','frost'];
 const [hx,hy]=palmPoint(294,941,723);
 const lamps=order.map((shape,i)=>{
  const body=lantern(shape,phase===3&&i===1);
  return (phase===2?btn('lamp'+i,shape,body,666+i*273,221,222,411,'sh lamp'):at(body,666+i*273,221,222,411,'sh'));
 }).join('');
 const windowFrame=svg(path('M19 629V245C19 -49 894 -49 894 245V629Z','#2c539e40','#53336c',30)+path('M19 629V245C19 -49 894 -49 894 245V629Z','none',gl('rim'),16)+rect(-4,610,922,65,25,gl('wood'),'#603665',9)+rect(-8,604,929,24,12,gl('ice'),'#8d6484',3),914,686);
 const fog=phase<2?(''+repeat(9,i=>badge('frost',80+i%3*325+(i%2)*19,150+Math.floor(i/3)*159,i%2?82:118,'',''))):'';
 let scene=at(windowFrame,591,165,911,685,'sh')+
  lamps+(phase<2?(phase===0?at(fog,625,193,843,575,'frost'):btn('wipe','Wipe the window',fog,625,193,843,575,'frost wipe')):'')+
  actor('princess',294,941,723)+
  (phase===0?btn('palm','Tap my hand',icon('sparkle'),hx-76,hy-124,152,175,'ring shiny'):badge('star',hx,hy-74,113,'bob shiny'));
 if(phase===1)scene+=badge('star',1045,486,146,'shiny');
 return {scene,ask:['Tap my hand.','Wipe the window.','Find the star!'][phase],target:['palm','wipe','lamp1'][phase],guide:phase<2,focus:'.shiny',tip:'Which one matches?'};
}
function difference(){
 const mask=s.mask||0;
 let scene=actor('princess',146,934,349);
 for(let j=0;j<2;j++){
  let card=at(snowman(!j),36,111,315,401)+
    (j?repeat(3,i=>at(icon('paw'),353+i*62,494-i*45,54,54,'',`rotate:${28+i*9}deg`)):'');
  for(const [i,t,x,y,w,h] of [[0,'Hat',90,48,203,143],[1,'Tracks',327,376,233,184]]){
    card+=mask&(1<<i)?at('',x,y,w,h,'found'):btn('diff'+i+j,t,'',x,y,w,h,'clue'+i);
  }
  scene+=at(card,234+j*663,203,623,639,'photo sh','rotate:'+(j?1.8:-1.8)+'deg');
 }
 scene+=at(badge('star',64,53,75,mask&1?'':'')+badge('star',173,53,75),790,870,236,103,'banner');
 scene+=repeat(2,i=>mask&(1<<i)?'':at('',821+i*109,890,74,75,'','background:#493991aa;border-radius:50%'));
 return {scene,ask:mask?'One more to find!':'Find two differences.',target:mask&1?'diff11':'diff00',tip:mask&1?'Look at the snow.':'Look at the hat.',focus:`.clue${mask&1?1:0}`};
}
function trackFace(value){
 const dots=repeat(value,i=>{
   const col=i%5,row=Math.floor(i/5),width=Math.min(5,value-row*5);
   const x=100+(col-(width-1)/2)*31,y=value<=5?133:115+row*34;
   return circ(x,y,12.5,'#493776');
 });
 return svg(g('translate(44 28) scale(.44)',paw)+
  `<text x="123" y="74" text-anchor="middle" font-size="62" font-weight="bold" fill="#4172ac">${value}</text>`+dots,200);
}
function tracks(){
 const n=s.step,{points,first}=s.quiz;
 let scene=at('',414,204,1089,624,'pane','opacity:.83')+actor('princess',212,934,490);
 const pts=points.slice(0,n).map(a=>a.join(',')).join(' ');
 scene+=at(svg(`<polyline points="${pts}" fill="none" stroke="#8179b2" stroke-linejoin="round" stroke-width="32"/><polyline points="${pts}" fill="none" stroke="#fdea87" stroke-linejoin="round" stroke-width="19"/><path id="rubber" stroke="#734da4" stroke-width="10" stroke-dasharray="11 13" stroke-linecap="round"/>`,1600,1000),0,0,1600,1000,'','pointer-events:none');
 for(let [i,[x,y]] of points.entries()){
  const value=first+i;
  scene+=btn('track'+i,value===1?'1 dot':value+' dots',trackFace(value),x-97,y-97,194,194,'foot '+(i<n?'done':''));
 }
 return {scene,ask:n?'Follow the tracks.':SnowNumbers.startClue(first),target:'track'+n,tip:'Count the dots.',focus:'.foot:not(.done)'};
}
function rocks(){
 return at(svg(path('M0 330H1600V1000H0Z',gl('blue'))+
  repeat(15,i=>path(`M${(i*447)%1460} ${420+i*37}q35 13 76 0t66 0`,'none','#d2f9ff77',6))+
  path('M0 285Q240 254 454 330L428 411Q373 494 388 588L254 633 0 610Z',gl('ice'),'#4d78ba',6)+
  path('M1600 290L1300 272 1180 334 1207 438 1175 552 1286 631 1600 652Z',gl('ice'),'#4d78ba',6)+
  path('M0 243Q232 217 452 313L404 495Q290 562 0 502Z','#effaff')+
  path('M1600 216Q1336 205 1173 318L1207 517Q1321 534 1600 532Z','#effaff')+
  path('M0 740Q250 628 608 696T1133 731Q1320 655 1600 700V1000H0Z',gl('ice'),'#6ca8e5',7),1600,1000),0,0,1600,1000,'','pointer-events:none;top:159px');
}
function bridgePartner(x,y,h){
 const friend=Team.buddy(0);
 if([friend,Team.leader()].includes('asuka'))return actor('mech',x,y,h,'slide');
 return badge(Team.glyph(friend),x,y-h*.5,h*.56,'ice bob');
}
function bridge(){
 const need=s.quiz.need,n=need+2,unit=800/n,phase=s.step;
 let scene=rocks()+actor('princess',232,651,445)+Team.actor(Team.buddy(0),1393,634,414,phase===0&&!s.board?'slide':'');
 scene+=at(plank(n,true),401,495,800,unit*1.1,'gap')+at(plank(2),401,495,unit*2,unit*1.1,'sh');
 if(phase<2&&s.board){
   scene+=at(plank(s.board),401+unit*2,495,s.board*unit,unit*1.1,'sh '+(s.board===need?'shiny ghostBoard':''),'pointer-events:none');
   if(s.board>need)scene+=at('',1202,493,unit,unit*1.1,'','background:#df466d66;border:6px dashed #ffefba;border-radius:14px');
 }
 if(phase===0){
  const opts=s.quiz.options;
  opts.forEach((len,i)=>{
    let w=len*92;
    scene+=btn('board'+len,`${len} planks`,plank(len),[260,790,1323][i]-w/2,807,w,134,'board sh '+(s.board===len?'sel':''));
  });
  if(s.board)scene+=orb('clear','Remove plank',685,666,97,'undo');
 }else if(phase===1){
  scene+=btn('call','Call '+Team.name(Team.buddy(0)),Team.img(Team.buddy(0)),1267,186,266,455,'ring','opacity:.01')+
   btn('summon','Call '+Team.name(Team.buddy(0)),Team.img(Team.buddy(0)),693,733,217,217,'sticker active ring','overflow:hidden');
 }else{
  scene+=at(plank(need),401+2*unit,495,need*unit,unit*1.1,'sh delivery');
  scene+=bridgePartner(1355,957,338)+
   btn('cross','Cross the bridge',icon('next'),1064,315,131,131,'sticker ring');
 }
 return {scene,ask:['Which one fits?', "Let's call our friend!",'Tap the other side.'][phase],target:['board'+need,'summon','cross'][phase],tip:phase?'Tap the other side.':'Count the empty spaces.',focus:phase?null:'.gap'};
}
const berryXY=[[71,134],[178,134],[285,134],[122,45],[231,45]];
function berries(n,x,y,selectable=false,taken=0){
 return at(basket(),x,y,360,320,'sh')+berryXY.slice(0,n).map(([dx,dy],i)=>{
  if(taken&(1<<i))return '';
  return selectable?btn('eat'+i,'Give a berry',icon('berry'),x+dx-53,y+dy-53,106,106,'redfruit sh'):badge('berry',x+dx,y+dy,103,'sh');
 }).join('')
}
function fruit(){
 if(!s.step){
  return {scene: actor('princess',217,907,541)+actor('deer',1310,562,376)+
  s.quiz.baskets.map((v,i)=>berries(v,489+i*538,526)+btn('basket'+v,v+' berries','',465+536*i,475,414,408,'basket')).join(''),
  ask:'Which basket has more?',target:'basket'+s.quiz.big,focus:'.basket',tip:"Let's count the berries."};
 }
 let target='eat'+[4,3,2,1,0].find(i=>i<s.quiz.big&&!(s.eaten&(1<<i)));
 const scene=actor('princess',238,926,621)+actor('deer',1289,858,538)+berries(s.quiz.big,561,529,true,s.eaten)+
  at('',607,263,250,133,'banner')+
  repeat(2,i=>badge(i+1<s.step?'check':'berry',674+i*109,328,83));
 return {scene,ask:s.step===1?'Feed the deer two berries.':'One more berry!',focus:'.redfruit',target};
}
function remaining(){return SnowNumbers.question(s.quiz.rounds[s.step],s.step,3,s.counted)}
function bells(){
 if(s.step)return gears();
 let scene=actor('princess',221,926,507)+at('',455,197,667,664,'puzzle');
 const [a,b,c]=s.quiz.grid;
 [a,b,c,b,'?',a,c,a,b].forEach((k,i)=>{
   scene+=at(k==='?'?'?':icon(k),501+i%3*196,241+Math.floor(i/3)*196,181,181,k==='?'?'hole center':'cell '+(i===3||i===5?'middle':''));
 });
 for(const [i,k] of s.quiz.options.entries())scene+=btn('shape'+i,k,icon(k),1225,221+i*221,180,171,'slab option');
 return {scene,ask:"What's missing?",target:'shape'+s.quiz.options.indexOf(c),tip:'One of each.',focus:'.middle'};
}
function gears(){return SnowPipes.view(lv,s.pipes)}
function finale(){
 if(s.step<3)return bridge();
 if(s.step===3)return gears();
 return {scene:actor('princess',318,917,652)+Team.actor(Team.buddy(0),1356,915,459)+at(lantern('star',true),625,35,422,696,'shiny')+
  btn('light','Light the star',icon('star'),727,328,217,217,'pulse ring shiny')+badge(Team.leader()==='elsa'?'arrow':Team.glyph(Team.leader()),453,389,110,'ice'),ask:'Light the star!',target:'light'};
}
function finish(){Discovery.ask(lv-1,award)}
function award(){
 const oldPower=powerAt(data.won),wasOpen=SnowJourney.unlocked();
 if(lv===8)data.completed=true;
 data.won=Math.max(data.won,lv);delete data.states[lv];data.current=Math.min(8,data.won+1);save();
 nav('win');sfx('win');
 const justOpened=!wasOpen&&SnowJourney.unlocked();
 const lead=Team.leader(),friend=Team.buddy(0);
 const rewards=['',Team.talent(lead,0),'Sharp eyes!','Trail finder!',Team.name(friend)+' joins you!','Snack time!',Team.talent(lead,1),'The bells sing!','Another note!'];
 const trophies=['',lead==='elsa'?'arrow':Team.glyph(lead),'star','paw','friend','deer',Team.glyph(lead),'bell','note'];
 let k=trophies[lv],picture=lv===4?Team.img(friend):chars[k]?img(k):icon(k);
 let scene=at('',0,0,1600,1000,'veil','background:#25206755;backdrop-filter:blur(3px)')+
  actor('princess',300,937,704,'enter')+at('',557,129,887,736,'plaque enter')+
  txt(justOpened?'Both battles are open!':rewards[lv],606,178,800,100,justOpened?58:68,'panel-title')+
  (justOpened?SnowJourney.battlePrize():at(picture,848,305,308,300,'bob '+(chars[k]?'sh':'shiny')))+
  repeat(8,i=>badge('star',724+i*78,646,57,i<data.won?'':'', ''))+
  orb('map','Map',644,705,105,'map',true)+orb('again','Replay this level',1253,705,105,'replay')+
  big(justOpened?'j-worlds':'next',justOpened?'Battles':lv===8?'Explore':'Next',1002,696,381,110,justOpened?'map':lv===8?'note':'next');
 if(lv===8)scene+=actor('fox',1471,957,219);
 paint(scene);
 growMagic(oldPower);
 for(const el of [...game.querySelectorAll('.pos')].filter(e=>e.style.width==='57px').slice(data.won))el.style.filter='grayscale(1) opacity(.35)';
 sparkle(998,416,44,undefined,313);
 if(justOpened)return SnowJourney.celebrate();
 later(530,()=>say(({1:lead==='elsa'?'Ice arrow!':Team.cheer(lead),4:Team.cheer(friend),6:lead==='elsa'?'Ice lock!':Team.cheer(lead),8:'Another note!'})[lv]||'We did it!'));
}
function party(){
 nav('party');bg('aurora');
 paint(actor('princess',398,931,635)+Team.actor(Team.buddy(0),1173,922,414)+
  btn('fox','Pet the fox',img('fox'),752,682,254,254,'hero fox')+
  btn('ring','Play the bell',icon('bell'),703,211,220,220,'shiny bob')+
  btn('draw',Team.talent(Team.leader()),icon(Team.glyph(Team.leader())),474,366,120,120,'ice pulse')+
  orb('map','Map',36,34,104,'map',true)+orb('home','Home',1463,33,104)+
  txt('Bellbrook complete!',425,46,750,105,56,'banner')+
  big('book','My Song',810,489,300,96,'note')+bridgePartner(1437,933,315)+SnowJourney.worldButton(1319,212));
 sparkle(812,300,54,undefined,430);sfx('note');
}
function act(k,el){
 if(busy)return;
 if(screen==='switched'){
   if(k==='switch-here')location.reload();
   return;
 }
 if(k==='mute'){
  data.mute=!data.mute;preferences();
  for(let b of document.querySelectorAll('[data-k="mute"]'))b.innerHTML=orbface(data.mute?'mute':'hear');
  sfx('tap');return;
 }
 if(k==='full')return SnowDisplay.toggle();
 if(k==='display-fullscreen'||k==='display-windowed')return SnowDisplay.mode(k==='display-fullscreen');
 if(k==='quit')return SnowExit.open();
 if(k==='new-game')return askNewGame();
 if(k==='new-back'){closeOptions();sfx('tap');keyEl('new-game')?.focus({preventScroll:true});return}
 if(k==='new-start')return startOver();
 if(window.dragonLab&&k==='d-lab-settings')return SkillEditor.open();
 if(k==='settings')return options();
 if(k==='resume'){closeOptions();if(screen==='level'&&!Discovery.isOpen())say(line);return}
 if(k==='reduce'){data.reduced=!data.reduced;preferences();closeOptions();options();return}
 if(window.dragonLab&&screen==='dragon'&&['map','home'].includes(k)){closeOptions();return Dragon.act('d-lab')}
 if(k==='home')return home();
 if(k==='book')return book();
 if(k==='map')return SnowJourney.map();
 if(k.startsWith('ex-'))return Discovery.act(k);
 if(k.startsWith('j-')){
   if(!Team.valid(data.hero)&&!SnowJourney.hasProgress()&&!data.visited&&['j-worlds','j-zone3','j-zone4'].includes(k))return SnowFriends.pick(k);
   return SnowJourney.act(k);
 }
 if(screen==='dragon')return Dragon.act(k,el);
 if(k==='friends')return SnowFriends.open();
 if(screen==='friends'||screen==='pick')return SnowFriends.act(k,el);
 if(k==='numbers')return SnowNumbers.open();
 if(screen==='numbers')return SnowNumbers.act(k,el);
 if(screen==='quest')return Quests.act(k,el);
 if(screen==='guard')return Guard.act(k,el);
 if(k==='begin')return level(1);
 if(k==='play'){
  sfx('tap');
  if(SnowJourney.active())return SnowJourney.resume();
  if(!data.visited)return intro();
  if(data.won===8&&!data.states[data.current])return party();
  return level(data.current)
 }
 if(k==='magic'){sparkle(...centerOf(el));say("Let's find the lost notes!");sfx('sparkle');return}
 if(k==='next')return lv===8?party():level(lv+1);
 if(k==='again')return level(lv,true);
 if(k==='draw')return blizzard();
 if(k==='ring'||k==='fox'){
   sfx({ring:'note',draw:'cast',fox:'pop'}[k]);sparkle(...centerOf(el));animate(el,[{rotate:'-6deg'},{rotate:'9deg'},{rotate:'0deg'}]);return;
 }
 if(k.startsWith('lv')){
  const n=+k.slice(2);
  if(n>data.won+1){wrong(el);return}
  sfx('tap');return level(n);
 }
 if(k.startsWith('song'))return SnowJourney.sound(+k.at(-1),el);
 if(k.startsWith('perk')){
  const i=+k.at(-1);
  if(powerAt(data.won)<=i)return wrong(el);
  if(i===3)return blizzard();
  if(i===1&&SnowJourney.bookFriend()==='asuka')audio.entrance();
  sfx(['cast','summon','freeze'][i]);sparkle(...centerOf(el));say(i===1?Team.cheer(SnowJourney.bookFriend()):Team.leader()==='elsa'?(i?'Ice lock!':'Ice arrow!'):Team.cheer(Team.leader()));return;
 }
 if(screen!=='level')return;
 if(k==='undo'){
   if(!undo.length)return level(lv,true);
   s=undo.pop();guided=false;miss=0;render();sfx('tap');return;
 }
 if(k==='help')return hint();
 if(k==='together')return act(puzzle.target,keyEl(puzzle.target));
 if(k==='hear'){say(line);return}
 if(lv===1){
   if(k==='palm'){sfx('sparkle');sparkle(...centerOf(el));checkpoint(1)}
   if(k==='wipe'){sfx('freeze');animate(el,[{opacity:1},{opacity:0}],430,{fill:'forwards'});hold(430,()=>checkpoint(2))}
   if(k.startsWith('lamp')){
     if(k!=='lamp1')return wrong(el,"Which one matches?");
     el.innerHTML=lantern('star',true);castAt(el,finish);
   }
   return
 }
 if(lv===2){
   if(!k.startsWith('diff'))return;
   const mask=(s.mask||0)|(1<<+k[4]);
   sparkle(...centerOf(el));sfx('good');change({mask},mask!==3);if(mask===3)hold(660,finish);return
 }
 if(lv===3){
   if(!k.startsWith('track'))return;
   let idx=+k.slice(-1);
   if(idx<s.step)return;
   if(idx!==s.step)return wrong(el,"Count the dots.");
   const currentDrag=drag;
   sfx('step');sparkle(...s.quiz.points[idx],9);
   checkpoint(idx+1);drag=currentDrag;
   if(idx===3)hold(705,finish);return
 }
 if((lv===4||lv===8)&&s.step<3){
   const need=s.quiz.need;
   if(k==='clear'){s.board=null;guided=false;render();sfx('tap');return}
   if(k.startsWith('board')){
    const n=+k.at(-1);
    if(n!==need){
      s.board=n;guided=false;render(false);
      return wrong(keyEl(k),n===need-1&&Team.buddy(0)==='asuka'?'One more space.':'Count the empty spaces.');
    }
    sfx('bridge');sparkle(964,553);change({board:n,step:1});return;
   }
   if(k==='summon'||k==='call'){
    sfx('summon');say(Team.buddy(0)==='asuka'?'I can lift it!':Team.cheer(Team.buddy(0)));sparkle(1305,684,27);
    change({step:2},false);
    animate($('.delivery'),[{transform:'translate(302px,135px) scale(.5)',opacity:0},{transform:'translate(160px,-87px) scale(.83)',opacity:1},{transform:'translate(0px,0px) scale(1)'}],1120,{fill:'both'});
    hold(1350,()=>{sfx('bridge');say(line)});return
   }
   if(k==='cross'){
    sfx('step');
    el.style.visibility='hidden';const a=$('.princess');
    animate(a,[{translate:'0px'},{translate:'815px'}],1630,{fill:'forwards'});
    animate(a.querySelector('.portrait'),[{transform:'translateY(0)'},{transform:'translateY(-30px) rotate(3deg)'},{transform:'translateY(0)'}],270,{iterations:6});
    hold(1650,()=>lv===4?finish():checkpoint(3));return
   }
   return
 }
 if(lv===5){
  if(k.startsWith('basket')&&k!==puzzle.target)return wrong(el,"Let's count the berries.");
  if(k===puzzle.target&&!s.step){sfx('good');checkpoint(1);return}
  if(k.startsWith('eat')){
    const eaten=(s.eaten||0)|(1<<+k.at(-1));
    const [x,y]=centerOf(el);sfx('pop');fly('berry',x,y,1169,593,485);el.style.visibility='hidden';
    hold(500,()=>{
     sparkle(1169,593,9);
     if(s.step===1)change({step:2,eaten});else finish();
    });
  }
  return
 }
 if(lv===6){
  if(k.startsWith('count')){
    change({counted:SnowNumbers.count(s.quiz.rounds[s.step],+k.slice(5),s.counted||0)},false);return;
  }
  if(k.startsWith('answer')){
   if(k!==puzzle.target)return wrong(el,'Tap to count.');
   sparkle(...centerOf(el));el.classList.add('sel');sfx('good');hold(630,()=>s.step===2?finish():checkpoint(s.step+1,{counted:0}));
  }
  return;
 }
 if(lv===7&&s.step===0){
   if(k!==puzzle.target)return wrong(el,'One of each.');
   $('.hole').innerHTML=icon(s.quiz.solution);sfx('good');sparkle(786,519);hold(750,()=>checkpoint(1));return
 }
 if(k.startsWith('gear')){
   if(k!==puzzle.target){animate(el,[{rotate:'-13deg'},{rotate:'13deg'},{rotate:'0deg'}]);return wrong(el,'Follow the pipe.')}
   return castAt(el,()=>lv===7?finish():checkpoint(4),true)
 }
 if(k==='light')return castAt(el,finish);
}
// One pointer controls the game. Native keyboard clicks remain accessible.
function pick(e){
 const key=e.target.closest('button');
 if(key&&!key.disabled&&(!modal.firstElementChild||modal.contains(key)))return key;
}
function coords(e){const a=world.getBoundingClientRect();return [(e.clientX-a.left)/scale,(e.clientY-a.top)/scale]}
let activePointer=null;
document.addEventListener('pointerdown',e=>{
 if(e.button!==0||!e.isPrimary||activePointer!==null)return;
 if(e.pointerType==='mouse')audio.unlock();
 if(e.target.closest('input,select,label,#skill-editor'))return;
 activePointer=e.pointerId;
 if(busy)return;
 let el=pick(e);
 if(!el){
   if(screen==='level'&&lv===2&&e.target.closest('.photo'))wrong(e.target.closest('.photo'));
   return;
 }
 const k=el.dataset.k;drag={k,el,xy:coords(e)};
 if(k.startsWith('track')){act(k,el);return}
 if(k.startsWith('board')||k.startsWith('shape')||k.startsWith('eat'))drag.moveable=true;
});
document.addEventListener('pointermove',e=>{
 if(e.pointerId!==activePointer||!drag||busy)return;
 let [x,y]=coords(e),[x0,y0]=drag.xy;
 if(drag.k.startsWith('track')){
   if(s.step>0&&s.step<4){
    let [a,b]=s.quiz.points[s.step-1];
    $('#rubber')?.setAttribute('d',`M${a} ${b}L${x} ${y}`);
    let [nx,ny]=s.quiz.points[s.step];
    if(Math.hypot(nx-x,ny-y)<106)act('track'+s.step,keyEl('track'+s.step));
   }
 }else if(drag.moveable){
  drag.el.style.zIndex=7;drag.el.style.translate=`${x-x0}px ${y-y0}px`;
 }else if(drag.k==='wipe'&&Math.hypot(x-x0,y-y0)>45){
  act(drag.k,drag.el);drag=null;
 }
});
function release(e,cancel){
 if(e.pointerId!==activePointer)return;
 activePointer=null;const d=drag;drag=null;
 if(!d)return;
 d.el.style.translate='';d.el.style.zIndex='';
 if(d.k.startsWith('track')){$('#rubber')?.removeAttribute('d');return}
 if(cancel||busy||!d.el.isConnected)return;
 const [x,y]=coords(e);
 if(d.moveable||Math.hypot(x-d.xy[0],y-d.xy[1])<62||d.k==='wipe')act(d.k,d.el);
}
document.addEventListener('pointerup',e=>{audio.unlock();release(e,false)});
document.addEventListener('pointercancel',e=>release(e,true));
window.addEventListener('blur',()=>{if(activePointer!==null)release({pointerId:activePointer},true)});
document.addEventListener('click',e=>{if(e.target.closest('#skill-editor'))return;const b=pick(e);if(b&&e.detail===0){audio.unlock();act(b.dataset.k,b)}});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&(document.fullscreenElement||e.target.closest('select')))return;
 if(window.SkillEditor?.isOpen())return SkillEditor.key(e);
 if(e.key==='Escape'&&!busy&&screen!=='switched'){
  if(modal.firstElementChild)closeOptions();else if(window.dragonLab&&screen==='dragon')Dragon.act('d-lab');else if(screen!=='home')home();else options();
 }
});
const ctx=$('#snow').getContext('2d');
const flakes=Array.from({length:84},()=>[Math.random()*1600,Math.random()*1000,Math.random()*2.6+1,Math.random()*20+17]);
let lastFrame=0;
function snow(t){
 requestAnimationFrame(snow);if(t-lastFrame<30)return;
 let dt=Math.min(.1,(t-lastFrame)/1000);lastFrame=t;
 ctx.clearRect(0,0,1600,1000);if(data.reduced||screen==='map')return;
 for(let [i,f] of flakes.entries()){
   f[1]+=f[3]*dt;if(f[1]>1006)f[1]=-5;
   ctx.beginPath();ctx.arc(f[0]+Math.sin(t*.00067+i)*21,f[1],f[2],0,Math.PI*2);
   ctx.fillStyle=`rgba(255,255,255,${.55+.36*Math.sin(i+t*.001)})`;ctx.fill()
 }
}
requestAnimationFrame(snow);
window.addEventListener('DOMContentLoaded',async()=>{
  await SkillSync.start();
  if(!parentMode&&!window.dragonLab)return home();
  if(!data.hero){data.hero='elsa';data.buddies=Team.deal(data.hero);save()}
  SnowJourney.act('j-zone4');
},{once:true});
