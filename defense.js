'use strict';
window.Guard=(()=>{
const goal=[204,443];
 const speedKey=saveKey('snowbell/guard/pace');
 let pace=1;
 try{if(localStorage.getItem(speedKey)==='2')pace=2}catch{}
 function speedButton(){
   return btn('td-pace','Battle speed '+pace+'x',pace+'×',21,141,110,71,'td-pace'+(pace===2?' fast':''));
 }
 const single=[[1570,426],[1150,426],[916,582],[632,582],[463,443],goal];
 const bend=[[1570,282],[1136,282],[1106,598],[788,665],[640,335],[391,335],goal];
 const north=[[1568,237],[1279,237],[1043,438],[759,438],[578,270],[360,270],goal];
 const south=[[1568,695],[1256,695],[1043,438],[759,438],[547,637],[386,637],goal];
 const zig=[[1560,665],[1390,665],[1245,333],[978,333],[851,636],[577,636],[421,443],goal];
 const crown=[[1565,258],[1198,258],[1024,561],[815,650],[665,423],[474,294],[349,294],goal];
 const ridge=[[1565,683],[1251,683],[1100,456],[840,302],[680,462],[402,587],goal];
 const field1=[[1318,263],[993,345],[746,435],[430,650]];
 const field2=[[1328,451],[939,417],[826,250],[573,642],[404,545]];
 const field3=[[1475,429],[1125,556],[850,240],[742,457],[493,332],[371,682]];
 const field4=[[1362,465],[1195,625],[954,252],[870,458],[678,240],[436,510],[572,666]];
 const field5=[[1357,458],[1005,262],[1001,655],[787,275],[487,474],[789,667]];
 const field6=[[1449,530],[1269,432],[1063,708],[1012,243],[654,245],[429,447],[602,679]];
 const field7=[[1357,458],[1003,240],[1014,662],[790,661],[443,446],[563,697]];
 // Paths are ordered from the entrance to the gem. Each letter is one arrival.
 const courses=[
  ['First Flurries',[single],field1,[
    'pppppp','ppdpppdp','sppdpspdp','ppsddpsbppdsdp'
  ],10,1.57,1],
  ['Windy Bend',[bend],field2,[
    'ppdppdp','ddppdpdpp','spspddpsdd','ssddppsbpdsdsddd'
  ],10,1.39,1.08],
  ['Snowball Parade',[zig],field3,[
    'pppsppp','sppdsppd','ppddsdsppp','psdsppdbdppd','spsddspsbdsddbsddd'
  ],15,1.28,1.11],
  ['The Little Crown',[single],field1,[
    'ppddspdp','pspdsppdd','spbppdsppd','sdsppdspdds','sppdsbssddpsdbsdddp'
  ],15,1.23,1.10],
  ['Twin Trails',[north,south],field5,[
    'pdpdpdpp','pspddsppd','ppdsdpdpsp','bsppddspspd','sdsdsppddsdd','ssddbsdsppsdbbssdddp'
  ],15,1.19,1.11],
  ['Lantern Pass',[crown],field4,[
    'ssppddps','ppddpsdds','sdppssdbpp','sspsddssdppd','bpspddspbsddd','dssdbssddsbbdpssdsdddpdsdd'
  ],15,1.15,1.13],
  ['Crystal Crossing',[crown,ridge],field6,[
    'dddpppsps','ssddsspppp','psdbddsspp','dspdsdpsdsdd','ssbsddsdbppdd','bsddspbsddsdsd','ssbsddddbssdsdsbbpssddssddd'
  ],15,1.13,1.16],
  ['The Star Witch',[north,ridge],field7,[
    'pdsdsdppp','dspbppdsdp','ssddsdsdppp','dsppbsdddspp','psdsddbspdsds','sbssdsdpsbddds',
    'ssbdsdsdbppdsdd','dsbsddsdsbsddpsbbsssddsbbdddsbbssdddsdd'
  ],20,1.11,1.19]
 ];
 const names=courses.map(c=>c[0]);
 // Health, speed, touch target and bounty. All damage sources use the same payout.
 const stats={p:['puff',5,98,101,1],d:['dash',4,155,92,1],s:['shell',11,79,111,2],b:['boss',34,61,157,5]};
 const costs=[5,8,12];
 const prices=['A new tower costs five coins.','Eight coins for level two.','Twelve coins for level three.'];
 const coin=svg(circ(50,53,44,'#e98316','#9a4c28',5)+circ(50,47,43,gl('gold'),'#fff9ac',4)+
   circ(50,47,32,'#ffca28','#ef8c15',5)+path('M50 19L69 47 50 76 31 47Z','#fff7aa','#e18a12',4)+
   path('M50 22L50 47 34 47Z','#fff')+path('M15 33Q22 19 35 15','none','white',6));
 const friendTip='Your friend can help once per stage!';
 const finalTip="Save your friend's magic for a big crowd!";
 const restTip='Your friend needs to rest.';
 const anchor={x:goal[0],y:413};
 const symbol=i=>IsleArt.pic(IsleArt.icons[z.hero][i]);
 const V=window.SkillBook.values;
 const duration=i=>i?IslePowers.secondary(z.hero,z.b)+(z.hero==='asuka'?IslePowers.PERIOD:0):
   z.hero==='saber'?BattleSkills.ORBIT+Math.ceil(BattleSkills.count('saber',z.a)/2)*BattleSkills.PAIR:V[z.hero].tdTime;
 const coolTip=()=>Team.skills(z.hero).map((name,i)=>name+' '+duration(i)+'s').join(' · ');
 const bossTip='The Star Witch is coming!';
 const breakTip='Tap the stars to break her spell!';
 const witchTip='Tap the witch!';
 const finale=()=>z.wave===z.waves.length-1;
 const showdown=()=>z.level===7&&finale();
 const witchPic='<img draggable="false" src="art/witch.png" alt="">';
 const witchHP=760;
 const witchPeriod=()=>z.broken?1.6:2.4;
 const moonPath=[[1410,446],[1168,401],[908,471],[675,395],[370,443]];

 const types=['bolt','frost','star'],captions=['Ice Arrow','Frost','Starlight'];
 const radius={bolt:309,frost:291,star:266},reload={bolt:.84,frost:1.12,star:1.79},strength={bolt:2,frost:1,star:3};
 const heart=svg(path('M50 90Q-6 53 9 24Q24 1 50 24Q76 1 91 24Q106 53 50 90','#ff5e85','#ad345e',6)+path('M20 38Q21 24 34 25','none','white',7));
 const shield=svg(path('M50 7L91 20Q91 76 50 94Q9 76 9 20Z','#60baff','#fff5a9',6)+g('translate(22,18) scale(.56)',star));
 const sword=svg(path('M18 71L74 9 95 5 90 27 29 84Z','#f0fcff','#4554c6',5)+path('M27 74L87 14','none','#79b5fc',5)+path('M8 93L28 72M9 54L45 89','none','#8a491c',13)+path('M8 93L28 72M9 54L45 89','none','#ffe469',8));

 let z=null;
 function road(pts){
   let left=0;
   const parts=pts.slice(1).map(([x,y],i)=>{
    let [a,b]=pts[i],length=Math.hypot(x-a,y-b);
    const part={x:a,y:b,start:left,end:left+length,dx:(x-a)/length,dy:(y-b)/length};
    left+=length;return part;
   });
   return {parts,length:left,d:'M'+pts.join('L')};
 }
 function trail(){
   const fill=(color,width,dashed=false)=>z.paths.map(p=>{
    let s=path(p.d,'none',color,width);
    return dashed?s.replace('<path','<path stroke-dasharray="9 29"'):s;
   }).join('');
   const marks=z.paths.map(p=>g(`translate(${p.parts[0].x-69},${p.parts[0].y})`,path('M15 -18L-3 0 15 18M-13 -18L-31 0 -13 18','none','#5e65a7',11))).join('');
   const strokes=fill('#6861ab',98)+fill('#faf8ff',86)+fill('#a6ddfa',73)+fill('#fcffff',9,true)+marks;
   return at(svg(strokes,1600,1000),0,0,1600,1000)+at(FrostArt.gem(),95,298,223,226,'sh');
 }
 function savePowers(){
   const u=z.unit;
   const wave=z.magic.find(e=>e.kind==='ripple');
   return {rage:z.rage,fallout:BattleSkills.fallout(z),ward:z.ward&&{...z.ward},wave:wave&&{t:wave.t,damage:wave.damage,seen:Array.from(wave.seen,c=>c.index)},
     hero:z.hero,spent:{...z.spent},released:{...z.released},orbit:z.orbit&&{...z.orbit},
     unit:u&&{t:u.t,x:u.x,y:u.y,side:u.side,delay:u.delay,reach:u.reach,alert:u.alert,
        grab:u.grab?{...u.grab}:null,spent:{...u.spent},lock:u.lock?.index},
     shots:z.shots.map(b=>({...b,to:b.to?.index,hits:b.hits&&Array.from(b.hits,m=>m.index)})),
     moon:z.moon&&{t:z.moon.t,targets:z.moon.group.map(m=>m.index)}};
 }
 function loadPowers(v){
   if(!v||v.hero&&v.hero!==z.hero)return;
   const find=i=>z.clouds.find(c=>c.index===i);
   const ledger=src=>Object.fromEntries(z.clouds.filter(c=>src?.[c.index]>0).map(c=>[c.index,bounded(src[c.index],500)]));
   if(z.hero==='asuka'){
     BattleSkills.restoreFallout(z,v.fallout);
     z.rage=bounded(v.rage,BattleSkills.rageTime(1+z.a+z.b));
   }
   if(v.wave&&z.hero==='saber'&&Number.isFinite(v.wave.t)&&v.wave.t>=0&&v.wave.t<BattleSkills.WAVE_TIME){
     const seen=new Set(Array.isArray(v.wave.seen)?v.wave.seen.map(find).filter(Boolean):[]);
     BattleSkills.shockwave(z,anchor,bounded(v.wave.damage,BattleSkills.reflected(BattleSkills.wardLimit(z.b,BattleSkills.TOWER_HIT,1+z.a+z.b))),v.wave.t,z.cam,seen);
   }
   z.spent=ledger(v.spent);z.released=ledger(v.released);
   const u=v.unit;
   if(u&&z.hero==='asuka'&&Number.isFinite(u.t)&&u.t>=0&&u.t<IslePowers.PERIOD){
     const grab=u.grab&&{...u.grab};
     if(grab?.others)grab.others=Array.isArray(grab.others)?grab.others.slice(0,40).filter(q=>q&&
        [q.x,q.y,q.width].every(Number.isFinite)&&typeof q.foe==='string'):[];
     z.unit={x:bounded(u.x,1600),y:bounded(u.y,800),t:u.t,side:u.side===-1?-1:1,
       delay:bounded(u.delay,30),spent:ledger(u.spent),trail:[],reach:bounded(u.reach,1500),
       alert:!!u.alert,lock:find(u.lock),grab:grab&&[grab.x,grab.y,grab.t,grab.width].every(Number.isFinite)?{...grab}:null};
     z.cool[1]=duration(1)-u.t;
   }
   if(Number.isFinite(v.orbit?.left)&&z.hero==='saber'&&z.cool[0]){
     z.orbit={left:Math.max(-duration(0),Math.min(BattleSkills.ORBIT,v.orbit.left)),angle:bounded(v.orbit.angle,Math.PI*2),shot:bounded(v.orbit.shot,1)};
     BattleSkills.orbit(z,z.orbit,0,anchor,z.a,[],0,()=>{});
   }
   if(v.moon&&z.hero==='lan'&&Array.isArray(v.moon.targets)){
     const group=v.moon.targets.map(find).filter(Boolean);
     if(group.length)startMoon(group,bounded(v.moon.t,BattleSkills.moonTime(z.b)));
   }
   if(Array.isArray(v.shots))for(const b of v.shots.slice(0,256)){
     if(b?.id!==z.hero||!['pierce','sword','rocket','lance','rose','bud'].includes(b.kind)||
        ![b.x,b.y,b.age,b.angle,b.size,b.damage,b.side??0,b.travel??0].every(Number.isFinite))continue;
     z.shots.push({...b,to:find(b.to),hits:b.kind==='pierce'?new Set(Array.isArray(b.hits)?b.hits.map(find).filter(Boolean):[]):undefined});
   }
   z.clouds.forEach(position);
 }
 function persist(){
   if(!z||z.mode==='ending')return;
   const {level,wave,hearts,coins,used,pending,choice,ice,shield,cool,retries}=z;
   const towers=z.towers.map(t=>t&&{...t});
   const live=z.mode==='prep'?null:{
     spawn:z.spawn,timer:z.timer,earned:z.earned,barrier:z.barrier,
     broken:z.broken,strike:z.strike,defeated:z.defeated,
     clouds:z.clouds.filter(c=>c.hp>0).map(({index,hp,travel,slow,rose,chill,frozen,poison,venom,cut})=>
       ({index,hp,travel,slow,rose,chill,frozen,poison,venom,cut:Math.max(0,(cut||0)-z.t)}))
   };
   SnowJourney.store({v:6,powers:savePowers(),ready:z.ready,level,wave,hearts,coins,used,pending,choice,ice,shield,cool:[...cool],towers,live,retries});
   z.saveIn=.5;
 }
 const bounded=(value,max)=>Number.isFinite(value)?Math.min(max,Math.max(0,value)):0;
 function loadSlot(slot){
   if(slot?.level!==z.level||!Number.isInteger(slot.wave)||!z.waves[slot.wave]||
      !Number.isFinite(slot.hearts)||slot.hearts<=0||slot.hearts>3||!Array.isArray(slot.towers)||slot.towers.length!==z.sites.length||
      !slot.towers.every(t=>!t||types.includes(t.kind)&&[1,2,3].includes(t.rank)))return;
   const amount=slot.coins??slot.energy*costs[0];
   if(!Number.isSafeInteger(amount)||amount<0)return;
   z.wave=slot.wave;z.hearts=slot.hearts;z.coins=amount;
   z.towers=slot.towers.map(t=>t?{kind:t.kind,rank:t.rank,wait:bounded(t.wait,2)}:null);
   if(!z.towers.some(Boolean))z.coins=Math.max(z.coins,5);
   z.used=!!slot.used;
   z.cool=[0,1].map(i=>bounded(slot.cool?.[i],duration(i)));
   if(z.hero==='saber'&&slot.shield){
     z.ward=BattleSkills.ward(z.b,BattleSkills.TOWER_HIT,slot.powers?.ward?.absorbed,1+z.a+z.b);
     z.cool[1]=0;
   }
   z.retries=bounded(slot.retries,4);
   z.ready=Number.isFinite(slot.ready)?bounded(slot.ready,8):z.retries||!z.wave?8:5;
   z.choice=Number.isInteger(slot.choice)&&slot.choice>=0&&slot.choice<=Math.min(2,z.level)?slot.choice:0;
   const live=slot.live,len=z.waves[z.wave].length;
   if(!live){loadPowers(slot.powers);return}
   if(!Number.isInteger(live.spawn)||live.spawn<0||live.spawn>len||
      !Array.isArray(live.clouds)||live.clouds.length>len||
      !live.clouds.every(c=>Number.isInteger(c?.index)&&
         ((c.index>=0&&c.index<live.spawn)||(c.index===-1&&showdown()&&live.spawn===len))&&
         Number.isFinite(c.hp)&&c.hp>0))return;
   z.mode='paused';z.spawn=live.spawn;z.timer=bounded(live.timer,5);
   z.earned=bounded(live.earned,999);z.strike=bounded(live.strike,slot.v===6?3:6)/(slot.v===6?1:2);
   z.pending=z.used&&!!slot.pending;
   z.ice=z.hero==='elsa'?bounded(slot.ice,BattleSkills.frostTime(z.b)):0;
   z.defeated=showdown()&&!!live.defeated;
   for(const record of live.clouds){
     const boss=record.index===-1||z.waves[z.wave][record.index]==='b';
     addCloud(record.index,slot.v!==6&&boss?{...record,hp:record.hp*2}:record);
   }
   loadPowers(slot.powers||live);
   if(z.ice)startBlizzard(z.ice,true);
   if(z.witch){
      z.barrier=live.barrier&7;z.broken=!!live.broken;z.strike=Math.min(z.strike,witchPeriod());
   }
 }
 function start(level,slot){
   const [title,paths,sites,waves,coins,gap,speed]=courses[level];
   z={level,title,ready:8,lesson:false,hold:false,paths:paths.map(road),sites,waves,coins,gap,speed,wave:0,used:false,pending:false,
      towers:sites.map(()=>null),choice:0,hearts:3,mode:'prep',timer:0,clouds:[],serial:0,undo:[],cool:[0,0],
      rage:0,ward:null,get shield(){return !!this.ward},ice:0,frame:0,last:0,hero:Team.leader(),friend:Team.buddy(3),spawn:0,sound:0,
      a:level,b:level,cam:{x:0,y:0},t:0,x:312,y:462,magic:[],shots:[],swords:[],bad:[],
      get foes(){return this.clouds},get machine(){return this.unit},orbit:null,spent:{},released:{},moon:null,
      unit:null,witch:null,barrier:0,broken:false,defeated:false,strike:2.4,earned:0,retries:0,saveIn:0};
   bg('field');audio.battle(true);
   paint(trail()+(z.hero==='asuka'?'<canvas class="td-land" id="td-soil" width="1600" height="1000" aria-hidden="true"></canvas>':'')+actor('princess',143,794,300,'enter')+
     '<div class="td-land" id="td-range"></div><div class="td-land" id="td-sites"></div><div class="td-land" id="td-clouds"></div>'+
     '<canvas class="td-land" id="td-magic" width="2400" height="1500" aria-hidden="true"></canvas><div id="td-effects" class="td-land"></div><div class="td-land" id="td-charms"></div><div class="td-hud td-control" id="td-hud"></div>');
   z.ctx=SnowDisplay.canvas($('#td-magic'));
   z.tools=IsleArt.tools(z.ctx);z.soil=$('#td-soil')&&SnowDisplay.canvas($('#td-soil'));
   if(z.hero==='asuka'){
     z.pilot=$('.princess.person-asuka');
     game.insertAdjacentHTML('beforeend',at('',30,713,217,58,'rage-clock td-rage').replace('<div ','<div id="td-rage" hidden '));
   }
   loadSlot(slot);rageHUD();drawMagic();
   if(z.wave||z.retries||z.mode!=='prep')SnowJourney.taught(level);
   z.lesson=SnowJourney.needsLesson(level);
   if(z.lesson&&!z.towers.some(Boolean))z.choice=level;
   refresh();
   if(z.pending)impact();
   if(z.mode==='paused')pause();
   else{
     say(showdown()?bossTip:finale()?(z.used?'Ready for more?':finalTip):z.paths.length>1?'Protect both paths!':level===0?prices[0]:'Choose a tower.');
     if(z.lesson)pointTo('td-type'+level);
     else if(!z.towers.some(Boolean))pointTo('td-site1');
   }
   persist();
   z.frame=requestAnimationFrame(tick);
 }
 function stop(){
   if(z){
     persist();
     cancelAnimationFrame(z.frame);z=null;
   }
   window.SnowSummon?.stop();audio.battle(false);
 }
 if(typeof window.addEventListener==='function'){
   window.addEventListener('pagehide',persist);
   document.addEventListener('visibilitychange',()=>{if(z){z.last=0;persist()}});
 }
 function sitesHTML(){
   return z.sites.map(([x,y],i)=>{
      const t=z.towers[i];
      const rank=t?.rank||0,cost=costs[rank];
      const price=rank===3?'MAX':(t?'↑':'')+coin+cost;
      const chip='<span class="td-price'+(rank===3?' max':'')+'">'+price+'</span>';
      if(!t)return btn('td-site'+i,'Build for '+cost+' coins',FrostArt.pad()+chip,x-62,y-62,124,124,'td-pad empty');
      const label=captions[types.indexOf(t.kind)]+', level '+rank+(cost?', upgrade for '+cost+' coins':', max level');
      const level='<span class="td-rank r'+rank+'">'+rank+'</span>';
      return btn('td-site'+i,label,FrostArt.tower(t.kind,rank)+level+chip,x-68,y-105,136,136,'td-pad');
   }).join('');
 }
 function updateBank(){
    $('#td-coins').textContent=z.coins;
    z.towers.forEach((t,i)=>{
       const el=keyEl('td-site'+i),price=costs[t?.rank||0];
       el.classList.toggle('funded',z.coins>=price);
    });
 }
 function updateStats(){
    $('#td-health').innerHTML=repeat(3,i=>BattleSkills.heartIcon(z.hearts,i,heart));
    updateBank();
    const remaining=z.ward?Math.ceil((z.ward.limit-z.ward.absorbed)/BattleSkills.TOWER_HIT):0;
    $('#td-shield').innerHTML=z.ward?at(shield,83,281,241,241,'ice')+txt('×'+remaining,252,280,91,60,38,'td-ward'):'';
 }
 function countWave(){
   const seq=z.waves[z.wave];
   $('#td-count').textContent=z.mode==='prep'?seq.length+' clouds':z.spawn+' / '+seq.length;
   $('#td-fill').style.transform='scaleX('+(z.mode==='prep'?0:z.spawn/seq.length)+')';
 }
 function showCharge(){
   const el=keyEl('td-spell3'),id=z.friend;
   el.classList.toggle('urgent',z.mode==='wave'&&!z.used&&!!z.alert);
   el.classList.toggle('spent',z.used);
   el.setAttribute('aria-label',Team.name(id)+(z.used?', resting':', clear once per stage'));
   $('#td-charge').textContent=z.used?'×0':'×1';
   el.querySelector('.td-tag').textContent=z.used?'Resting':Team.name(id)+' · Clear';
 }
 function topBar(){
   const wave=(finale()?'Final ':'Wave ')+(z.wave+1)+' / '+z.waves.length;
   const seq=z.waves[z.wave],boss=seq.includes('b');
   const strip='<i id="td-fill"></i>'+at(showdown()?witchPic:FrostArt.foe(boss?'boss':'puff'),-9,-8,62,62)+'<b id="td-count"></b>';
   const prompt='<span id="td-title"><span class="say">'+icon('hear')+'</span>'+z.title+'<span class="td-wave">'+wave+'</span></span>'+
      '<span id="td-boss-bar">'+witchPic+'<span>The Star Witch</span><span class="td-meter"><i></i></span><b></b></span>';
   return orb('map','Map',28,30,94,'map',true)+orb('settings','Settings',1474,30,94,'gear')+
    orb('td-help','Help',1357,30,94,'hand')+speedButton()+
    at('<div id="td-health" class="td-hearts"></div>',151,45,224,69,'td-status')+
    btn('td-hear','Listen',prompt,402,31,694,91,'banner'+(finale()?' td-last':''))+
    at(strip,168,130,205,48,'td-progress'+(finale()?' td-last':''))+
    btn('td-bank','Coins and tower upgrades',coin+'<b id="td-coins"></b><span>?</span>',1127,35,190,91,'td-bank')+'<div id="td-shield"></div>';
 }
 function bottomBar(){
    const prep=z.mode==='prep';
    let html=at('',16,798,1568,187,'td-holder');
    const card=(k,name,pic,x,w,c='',extra='')=>btn(k,name,at(pic,0,0,w-10,102,'td-face')+extra+'<span class="td-tag">'+name+'</span>',x,818,w,138,'td-select '+c);
    for(let i=0;i<3;i++){
      const locked=i>z.level;
      html+=card('td-type'+i,locked?'Stage '+(i+1):captions[i],locked?icon('lock'):FrostArt.tower(types[i]),39+i*160,143,locked?'td-dark':z.choice===i?'picked':'');
    }
    html+=at('',518,819,5,139,'td-divider')+at(Team.face(z.hero),539,832,97,97,'td-player');
    const labels=Team.skills(z.hero);
    for(let i=0;i<2;i++){
      html+=card('td-spell'+i,labels[i],symbol(i),649+i*175,157,'td-power',
        '<span class="td-clock" id="cool'+i+'"></span>');
    }
    html+=at('',998,819,5,139,'td-divider')+
      card('td-spell3',Team.name(z.friend),at(Team.img(z.friend),0,z.friend==='lan'?-30:-6,171,219),1022,181,'td-summon','<span id="td-charge"></span>');
    if(prep)html+=orb('td-undo','Undo',1227,841,98,'undo',true);
    if(prep&&z.lesson){
       html+=big('td-go','Go!',1444,830,192,111,'play')+
         txt('New! '+captions[z.level]+' · '+['Single shot','Slow clouds','Hit a group'][z.level],479,141,642,73,36,'td-tutorial');
    }else if(prep){
       html+=btn('td-pause','Pause countdown','<b id="td-ready">'+Math.ceil(z.ready)+'</b>'+svg(rect(21,16,21,68,6,'white')+rect(58,16,21,68,6,'white')),1348,830,194,113,'j-link td-start');
    }else html+=btn('td-pause','Pause','<span class="td-icon">'+svg(rect(18,9,24,82,7,'white')+rect(58,9,24,82,7,'white'))+'</span>Pause',1243,830,302,112,'j-link');
    return html;
 }
 function refresh(){
    $('#td-sites').innerHTML=sitesHTML();
    $('#td-hud').innerHTML=topBar()+bottomBar();
    updateStats();cooldowns();showCharge();countWave();drawBoss();
    if(z.lesson)keyEl('td-type'+z.level).classList.add('td-new');
    $('.guide')?.remove();
 }
 function cooldowns(){
   z.cool.forEach((n,i)=>{
    const el=$('#cool'+i);
    if(i&&z.ward){
      const hits=Math.ceil((z.ward.limit-z.ward.absorbed)/BattleSkills.TOWER_HIT);
      if(el.textContent!=='×'+hits)el.textContent='×'+hits;
      el.classList.add('active');
      el.style.setProperty('--angle',Math.ceil((1-z.ward.absorbed/z.ward.limit)*360)+'deg');return;
    }
    const active=i?z.unit?Math.max(0,IslePowers.PERIOD-z.unit.t):0:Math.max(0,z.orbit?.left||0);
    const t=n>0?String(Math.ceil(active||n)):'';
    if(el.textContent!==t)el.textContent=t;
    el.classList.toggle('active',active>0);
    if(n>0){
      const span=i?IslePowers.PERIOD:BattleSkills.ORBIT;
      const total=duration(i);
      const rebuilding=i?z.hero==='asuka':z.hero==='saber';
      const portion=active?active/span:n/(rebuilding?total-span:total);
      el.style.setProperty('--angle',Math.ceil(Math.min(1,portion)*360)+'deg');
    }
   });
 }
 function drawBoss(){
   const foe=z.witch;
   keyEl('td-hear').classList.toggle('td-show-boss',!!foe);
   if(!foe)return;
   const frac=foe.hp/foe.max;
   $('#td-boss-bar i').style.transform='scaleX('+frac+')';
   $('#td-boss-bar b').textContent=Math.ceil(frac*100)+'%';
   $('#td-count').textContent=z.barrier?'Star shield':'Boss';
   $('#td-fill').style.transform='scaleX('+frac+')';
   foe.el.classList.toggle('td-protected',!!z.barrier);
   const row=$('#td-charms'),phrase=z.barrier?'Tap the stars!':'Tap the witch!';
   if(row.dataset.mask===String(z.barrier))return;
   row.dataset.mask=String(z.barrier);
   row.innerHTML=txt(phrase,426,139,477,76,39,'td-boss-tip enter')+
     repeat(3,i=>z.barrier&(1<<i)?btn('td-charm'+i,'Break the star spell',icon('star'),439+162*i,236,127,127,'td-charm'):'');
 }
 function shatter(i){
   if(!z.witch||!(z.barrier&(1<<i)))return;
   z.barrier&=~(1<<i);sparkle(502+i*162,297,18);sfx('good');drawBoss();
   if(!z.barrier){z.broken=true;z.strike=Math.min(z.strike,witchPeriod());say('You broke the spell!');ring(z.witch.x,z.witch.y,174)}
   persist();
 }
function flash(content,x,y,w,h,frames,duration=560,cls=''){
   if(data.reduced)return;
   const layer=$('#td-effects');
   layer.insertAdjacentHTML('beforeend',at(content,x,y,w,h,cls));
   const el=layer.lastElementChild;
   animate(el,frames,duration,{fill:'forwards'}).onfinish=()=>el.remove();
 }
 function ring(x,y,r,delay=false){
   const html=at('',0,0,r*2,r*2,'td-ring');
   flash(html,x-r,y-r,r*2,r*2,[{transform:'scale(.1)'},{transform:'scale(1)',opacity:1,offset:.4},{opacity:0}],delay?1470:520);
 }
 function missile(x,y,toX,toY,kind){
   const dx=toX-x,dy=toY-y,turn=Math.atan2(dy,dx)*180/Math.PI+45;
   const directed=kind==='arrow'||kind==='sword';
   const size=directed?70:48;
   const angle=directed?turn:0;
   flash(kind==='sword'?sword:icon(kind),x-size/2,y-size/2,size,size,[
    {transform:`rotate(${angle}deg) scale(.48)`},
    {transform:`translate(${dx}px,${dy}px) rotate(${angle+(angle?0:135)}deg)`}],
    Math.min(390,105+Math.hypot(dx,dy)*.24),'ice');
 }
 function cleanse(c,num,fromFriend=false,quiet=false,meal=null){
   if(c.hp<=0)return;
   if(c.witch&&z.barrier)return;
   c.hp=Math.max(0,c.hp-num);
   if(c.witch){
     if(!z.broken&&c.hp<=c.max/2){
       // A summon just before the halfway mark still lands its full hit.
       if(!fromFriend)c.hp=c.max/2;
       z.barrier=7;
       sfx('freeze');say(breakTip);ring(c.x,c.y,150);
     }
     drawBoss();
   }else c.hpBar.style.transform='scaleX('+(c.hp/c.max)+')';
   if(c.hp>0){
     if(!quiet)animate(c.el.firstElementChild,[{scale:'.84'},{scale:'1'}],190);return;
   }
   c.el.remove();
   if(!meal)sparkle(c.x,c.y,c.witch?42:4,undefined,c.witch?225:57);
   if(c.witch){
     z.defeated=true;$('#td-charms').innerHTML='';
     sfx('win');say('You broke the spell!');
   }
   if(z.sound<=0){sfx('pop');z.sound=.14}
   z.coins+=c.bounty;z.earned+=c.bounty;
   if(meal)meal.bounty+=c.bounty;
   else{reward(c);updateBank()}
 }
 function reward(c){
   const x=Math.min(c.x,1532),y=c.y;
   flash(coin+'+'+c.bounty,x-47,y-85,94,48,[
      {scale:'.65'},{scale:'1',offset:.2},{translate:'0 -33px',opacity:1,offset:.65},{translate:'0 -54px',opacity:0}
   ],880,'td-drop');
   flash(coin,x-21,y-21,42,42,[
      {transform:'scale(.45)'},{transform:'translateY(-50px) scale(1.15)',offset:.3},
      {transform:'translate('+(1192-x)+'px,'+(79-y)+'px) scale(.75)'}
   ],680);
 }
 function addCloud(index,record){
   const witch=index===-1,seq=z.waves[z.wave],type=seq[index],id=++z.serial;
   const [name,hp,speed,size,bounty]=witch?['witch',witchHP,51,242,15]:stats[type];
   const lane=witch?road(moonPath):z.paths[(index+z.wave)%z.paths.length];
   const progress=z.wave/(z.waves.length-1);
   // Later packs are denser. A stage can still be won without the one-time summon.
   const surge=[.37,.42,.55,.74,.88,1,1.1,1.16][z.level];
   const difficulty=1+progress*.56+(finale()?surge*(type==='b'?.5:1):progress**2*z.level*.1);
   const life=witch?witchHP:(type==='b'?2:1)*Math.round((hp+[0,1,2,2,3,4,5,6][z.level])*difficulty*(type==='b'?1+z.level*.025:1));
   const pic=witch?'<span class="td-witch-art">'+witchPic+'</span>':
     FrostArt.foe(name)+'<span class="td-hp '+(type==='b'?'big':'')+'"><i></i></span>';
   const html=btn('td-cloud'+id,witch?'Tap the Star Witch':'Tap cloud',pic,0,0,size,size,'td-foe td-shadow'+(witch?' td-witch':''));
   $('#td-clouds').insertAdjacentHTML('beforeend',html);
   const node=$('#td-clouds').lastElementChild;
   const c={id,index,witch,king:type==='b',resist:witch?.6:.4,rose:bounded(record?.rose,4),bounty,hp:record?Math.min(life,record.hp):life,max:life,speed:witch?speed*1.18:speed*z.speed*(type==='b'?1.12:1),
     kind:name,r:size*.38,w:size,elite:witch||type==='b',cut:bounded(record?.cut,.52),
     chill:bounded(record?.chill,.85),size,el:node,hpBar:node.querySelector('.td-hp i'),lane,travel:bounded(record?.travel,lane.length),slow:bounded(record?.slow,6)};
   BattleSkills.restoreAilments(c,record);
   if(record&&record.frozen==null)c.frozen=z.ice;
   z.clouds.push(c);
   if(witch){z.witch=c;audio.battle('witch')}
   else c.hpBar.style.transform='scaleX('+(c.hp/c.max)+')';
   if(!record&&!witch){
     z.timer=z.gap*(finale()?(index%6===5?1.8:.62):1-.18*progress);
     countWave();
   }
   position(c);
   // The witch may enter between simulation steps, just before autosave.
   if(z.storm&&!record){
     BattleSkills.frostContact(z.storm,c,0);
     position(c);
   }
 }
 const frozen=c=>c.frozen>0;
 const caught=c=>z.moon?.group.includes(c);
 function position(c){
   const p=c.lane.parts.find(part=>part.end>c.travel)||c.lane.parts.at(-1);
   c.x=p.x+p.dx*(c.travel-p.start);
   c.y=p.y+p.dy*(c.travel-p.start);
   if(caught(c)){
     const m=z.moon,i=m.group.indexOf(c),a=i*2.4;
     const w=Math.min(1,m.t*1.65*V.lan.speed/720,(m.life-m.t)*3)*(c.witch?.3:c.king?.65:1);
     const r=Math.min(188,38*Math.sqrt(i));
     c.x+=(m.x+r*Math.cos(a)-c.x)*w;c.y+=(m.y+r*.59*Math.sin(a)-c.y)*w;
   }
   c.el.classList.toggle('slow',c.slow>0||c.rose>0||c.chill>0||frozen(c));
   c.el.classList.toggle('td-frozen',frozen(c));
   c.el.classList.toggle('td-poison',c.poison>0);
   c.el.style.transform='translate3d('+(c.x-c.size/2)+'px,'+(c.y-c.size/2)+'px,0)';
 }
 function hitCrystal(){
   if(BattleSkills.absorb(z,z,anchor,BattleSkills.TOWER_HIT)){
     if(!z.ward)z.cool[1]=BattleSkills.WARD_CD;
     sfx(z.ward?'save':'shatter');ring(...goal,174);
   }
   else{z.hearts=Math.max(0,z.hearts-1);sfx('oops');sparkle(...goal,12,['#ff78b6','#fff'],84)}
   updateStats();
 }
 function move(c,dt){
   c.slow=Math.max(0,c.slow-dt);
   const moving=Math.max(0,dt-c.frozen);
   c.frozen=Math.max(0,c.frozen-dt);c.chill=Math.max(0,c.chill-dt);
   c.rose=Math.max(0,c.rose-dt);
   const pace=c.slow>0?(c.witch?.73:.43):c.rose>0?((c.witch||c.king) ? .8 : .6):c.chill>0?.82:1;
   if(!frozen(c)&&!caught(c)&&!z.barrier)c.travel=Math.min(c.lane.length,c.travel+c.speed*moving*pace);
   position(c);
   if(c.travel<c.lane.length)return;
   if(c.witch){
     // She cannot slip past the gem. Break the star seal, then win a duel.
     if(!frozen(c)&&!caught(c)&&!z.barrier){
       z.strike-=moving;
       if(z.strike<=0){
         z.strike+=witchPeriod();missile(c.x,c.y,...goal,'moon');hitCrystal();say(witchTip);
       }
     }
     return;
   }
   c.hp=0;c.el.remove();hitCrystal();
 }
 function shoot(t,i,dt){
   t.wait=Math.max(0,t.wait-dt);
   if(t.wait)return;
   const [x,y]=z.sites[i],kind=t.kind;
   let target=null,best=Infinity;
   for(const c of z.clouds){
     let left=c.lane.length-c.travel;
     if(c.hp>0&&left<best&&Math.hypot(c.x-x,c.y-y)<=radius[kind]+(t.rank-1)*39){
         best=left;target=c;
     }
   }
   if(!target)return;
   t.wait=reload[kind]*[1,.82,.68][t.rank-1];
   missile(x,y-60,target.x,target.y,kind==='bolt'?'arrow':kind);
   if(z.sound<=0){sfx('bolt');z.sound=.22}
   // Retrying a wave strengthens existing towers as well as keeping coins.
   const hit=strength[kind]+t.rank-1+z.retries;
   if(kind==='star'){
     const splash=140+(t.rank-1)*16;
     ring(target.x,target.y,splash);
     z.clouds.forEach(c=>{if(Math.hypot(c.x-target.x,c.y-target.y)<splash)cleanse(c,hit)});
   }else{
     if(kind==='frost'){
       for(const c of z.clouds)if(Math.hypot(c.x-target.x,c.y-target.y)<=70+t.rank*26)c.slow=2.4+t.rank*.4;
     }
     cleanse(target,hit);
   }
 }
 function drawMagic(){
   if(!z.dirty&&!z.shots.length&&!z.swords.length&&!z.unit&&!z.magic.length)return;
   z.ctx.clearRect(0,0,1600,1000);
   z.dirty=!!(z.shots.length||z.swords.length||z.unit||z.magic.length);
   if(z.soil){
     z.soil.clearRect(0,0,1600,1000);
     IsleArt.fallout(z.soil,z.magic);
   }
   IsleArt.blades(z,anchor,z.tools);
   IsleArt.effects(z,z.tools);
   IsleArt.shots(z,z.tools);
 }
 function startBlizzard(left,restored=false){
   // The tower spell is centered on the board and covers all lanes by default.
   const e=z.storm=BattleSkills.blizzard(z,{x:800,y:500},z.b,1+z.a+z.b,left);
   e.reach=V.elsa.tdReach;z.ice=left;
   for(const c of z.clouds){
     if(restored)e.inside.add(c);
     else BattleSkills.frostContact(e,c,0);
     position(c);
   }
 }
 function coldDamage(c,seconds){
   const limit=SnowBalance.budget('elsa',1,c,z.wave,z.waves.length);
   cleanse(c,limit*seconds/Math.max(...V.elsa.duration),false,true);
 }
 const poisonDamage=(c,n)=>cleanse(c,n,false,true);
 function startMoon(group,t=0){
   z.moon={kind:'moon',x:800,y:442,life:BattleSkills.moonTime(z.b),t,group};
   z.magic.push(z.moon);
 }
 function detonate(){
   const u=z.unit;
   for(const c of z.clouds){
     if(c.hp<=0||Math.hypot(u.x-c.x,u.y-c.y)>u.reach+c.r)continue;
     const hit=SnowBalance.unitDamage(c,z.wave,z.waves.length,u.spent,true);
     if(hit)cleanse(c,hit);
   }
   BattleSkills.detonate(z,u,u.reach);
   z.rage=BattleSkills.rageTime(1+z.a+z.b);
   sfx('detonate');z.unit=null;
 }
 function hunt(dt){
   const u=z.unit,meal={bounty:0};
   IslePowers.pursue(z,z.b,IslePowers.PERIOD-u.t-dt,1+z.a+z.b,dt,(c,n,item)=>{
     const hit=SnowBalance.unitDamage(c,z.wave,z.waves.length,u.spent,false,z.b);
     if(hit<c.hp)item.foe=null;
     if(hit)cleanse(c,hit,false,false,item.foe?meal:null);
   },c=>SnowBalance.canBite(z,c));
   if(meal.bounty){
     // Keep the animated lift visible even when several coins drop at once.
     const x=u.x+(u.x>1300?-202:202);
     reward({x,y:Math.max(230,u.y-70),bounty:meal.bounty});updateBank();
   }
   if(u.t+1e-8>=IslePowers.PERIOD)detonate();
 }
 const front=()=>z.clouds.filter(c=>c.hp>0).sort((a,b)=>(a.lane.length-a.travel)-(b.lane.length-b.travel));
 function hitFirst(c,n,kind,shot){
   const amount=SnowBalance.first(z,c,n,shot?.released?z.released:z.spent,shot?.rage);
   if(amount)cleanse(c,amount);
 }
 function rageHUD(){
   if(!z.pilot||z.shownRage===Math.ceil(z.rage))return;
   z.shownRage=Math.ceil(z.rage);
   z.pilot.classList.toggle('berserk',z.rage>0);
   const badge=$('#td-rage');badge.hidden=!z.rage;
   badge.textContent='RAGE · '+z.shownRage+'s';
 }
 function skills(dt){
   z.t+=dt;
   if(z.hero==='asuka'){
     const dose=BattleSkills.irradiate(z,dt,z.clouds,(c,n)=>cleanse(c,n,false,true),anchor);
     if(dose){
       const last=Math.ceil(z.hearts*50);
       z.hearts=Math.max(0,z.hearts-3*dose);
       if(Math.ceil(z.hearts*50)!==last)updateStats();
     }
     $('#td-health').classList.toggle('irradiated',dose>0);
   }
   for(const e of z.magic.slice()){
     const prev=e.t;e.t+=dt;
     if(e.kind==='ripple')BattleSkills.ripple(e,prev,z.clouds,(c,n)=>{
       cleanse(c,n);z.magic.push({kind:'goldHit',x:c.x,y:c.y,t:0,life:.43});
     });
   }
   if(z.moon){
     const m=z.moon,active=Math.min(dt,Math.max(0,m.life-m.t+dt));
     for(const c of m.group)if(c.hp>0){
       const total=SnowBalance.budget('lan',1,c,z.wave,z.waves.length);
       cleanse(c,total*active/m.life,false,true);
     }
     if(m.t>=m.life){
       z.moon=null;
       for(const c of m.group)if(c.hp>0)position(c);
     }
   }
   z.magic=z.magic.filter(e=>e.t<e.life);
   if(z.unit)hunt(dt);
   rageHUD();
   if(!z.orbit&&!z.shots.length)return;
   const group=front();
   if(z.orbit){
     if(!z.cool[0]){z.orbit=null;z.swords=[]}
     else{
       const n=SnowBalance.strength('saber',z.a);
       const armed=BattleSkills.orbit(z,z.orbit,dt,anchor,z.a,group,n,hitFirst);
       if(armed&&(z.orbit.shot-=dt)<=0&&group.length){
         BattleSkills.cast(z,'saber',z.a,anchor,group,n,hitFirst);
         z.orbit.shot=BattleSkills.interval.saber;
       }
     }
   }
   BattleSkills.advance(z,dt,group,hitFirst,1+z.a+z.b);
 }
 function finishWave(lost){
    if(lost){
      if(z.unit)z.cool[1]=IslePowers.REBUILD;
      if(z.orbit)z.cool[0]=Math.min(z.cool[0],duration(0)-BattleSkills.ORBIT);
      z.unit=null;z.orbit=null;z.ward=null;z.swords=[];z.rage=0;rageHUD();
    }
    else if(z.unit){z.unit.spent={};z.unit.lock=null;z.unit.grab=null}
    z.shots=[];z.spent={};z.released={};z.moon=null;z.storm=null;z.ice=0;
    z.magic=lost?[]:z.magic.filter(e=>BattleSkills.zone(e)||e.kind==='ripple');
    drawMagic();
    z.clouds=[];$('#td-clouds').innerHTML='';
    if(!lost&&finale()){
      // Save a cleared field before the short victory sparkle. Guard.stop()
      // must not re-create a slot after SnowJourney.win() has removed it.
      persist();z.mode='ending';
      sfx('save');sparkle(...goal,24);later(showdown()?1550:530,()=>SnowJourney.win());return;
    }
    if(z.witch)audio.battle(true);
    z.mode='prep';z.ready=lost?8:5;z.hearts=3;
    z.ice=0;z.alert=false;z.witch=null;z.barrier=0;z.broken=false;z.strike=2.4;z.defeated=false;
    $('#td-charms').innerHTML='';delete $('#td-charms').dataset.mask;
    if(!lost){z.wave++;z.retries=0}
    else z.retries=Math.min(4,z.retries+1);
    z.undo=[];refresh();persist();
    sfx(lost?'heart':'good');
    say(lost?"Let's try that wave again.":showdown()?bossTip:finale()&&!z.used?finalTip:z.wave===1&&!z.used?friendTip:'Ready for more?');
    const label=(lost?'Try again!':'All clear!')+(z.earned?' <span>'+coin+'+'+z.earned+'</span>':'');
    const layer=$('#td-effects');
    layer.insertAdjacentHTML('beforeend',at(label,527,327,535,105,'banner td-result'));
    const result=layer.lastElementChild;
    if(data.reduced)later(1450,()=>result.remove());
    else animate(result,[{scale:'.6'},{scale:1,offset:.18},{opacity:1,offset:.74},{opacity:0}],1580).onfinish=()=>result.remove();
    if(lost)hint(false);
 }
 function tick(now){
   if(!z)return;
   const dt=z.last?Math.max(0,Math.min(.09,(now-z.last)/1000)):0;
   z.last=now;z.frame=requestAnimationFrame(tick);
   if(modal.firstChild||document.hidden||z.hold){z.last=0;return}
   // Repeat the same bounded simulation step. Never advance the next wave,
   // break a tutorial or double a hit when a frame ends in a different mode.
   const mode=z.mode;
   for(let i=0;i<pace&&z&&z.mode===mode&&!z.barrier;i++)simulate(dt);
   // Finish the last hit's animation without applying damage between waves.
   if(z&&(mode==='prep'||mode==='ending')&&z.magic.length){
     z.magic=z.magic.filter(e=>(e.t+=dt*pace)<(e.kind==='bomb'?3:e.life));
     drawMagic();
   }
   if(z&&mode==='wave')drawMagic();
 }
 function simulate(dt){
   if(z.mode==='prep'&&!z.lesson){
     const before=Math.ceil(z.ready);
     z.ready=Math.max(0,z.ready-dt);
     if(z.ready<=0)return begin();
     if(before!==Math.ceil(z.ready)){
       $('#td-ready').textContent=Math.ceil(z.ready);
       if(z.ready<=3)sfx('tap');
     }
     return;
   }
   if(z.mode!=='wave'){z.last=0;return}
   if(z.barrier)return;
   z.timer-=dt;z.sound-=dt;
   const attackTime=BattleSkills.rageRate(z.rage,dt);
   z.cool[0]=Math.max(0,z.cool[0]-attackTime);
   z.cool[1]=Math.max(0,z.cool[1]-dt);
   if(z.cool[0]<1e-8)z.cool[0]=0;
   if(z.cool[1]<1e-8)z.cool[1]=0;
   z.rage=z.rage>dt+1e-8?z.rage-dt:0;
   const length=z.waves[z.wave].length;
   if(z.timer<=0&&z.spawn<length)addCloud(z.spawn++);
   for(const c of z.clouds){
     if(z.storm)BattleSkills.frostContact(z.storm,c,dt,coldDamage);
     if(c.poison>0)BattleSkills.tickPoison(c,dt,poisonDamage);
     if(c.hp>0)move(c,dt);
     if(z.hearts<=0)return finishWave(true);
   }
   skills(dt);cooldowns();
   if(z.storm){
     z.ice=Math.max(0,z.storm.life-z.storm.t);
     if(z.ice<1e-8){z.ice=0;z.storm=null}
   }
   if(z.hearts<=0)return finishWave(true);
   z.towers.forEach((t,i)=>{if(t&&!z.barrier)shoot(t,i,dt)});
   if(z.barrier){persist();return}
   z.clouds=z.clouds.filter(c=>c.hp>0);
   if(!z.clouds.length&&z.spawn===length){
     if(!showdown()||z.defeated)return finishWave(false);
     addCloud(-1);
     drawBoss();say(witchTip);sfx('summon');persist();
   }
   if(!z.used){
      const ready=z.clouds.length>=5&&z.clouds.some(c=>c.lane.length-c.travel<c.speed*3.5);
      if(z.alert!==ready){z.alert=ready;showCharge()}
   }
   z.saveIn-=dt;
   if(z.saveIn<=0)persist();
 }
 function begin(){
   if(z.lesson){
      if(!z.towers.some(Boolean))return hint();
      SnowJourney.taught(z.level);z.lesson=false;
    }
   z.magic=[];drawMagic();
   z.mode='wave';z.timer=0;z.spawn=0;z.sound=0;z.earned=0;z.undo=[];z.last=0;
   z.towers.forEach(t=>{if(t)t.wait=0});
   $('.td-result')?.remove();
   $('#td-range').innerHTML='';refresh();sfx('step');persist();
   say(showdown()?bossTip:finale()&&!z.used?finalTip:z.wave===0?'Tap clouds to earn coins!':'Here they come!');
 }
 function pause(){
   if(z.mode==='prep')z.hold=true;else z.mode='paused';
   z.last=0;persist();
   $('#td-hud').insertAdjacentHTML('beforeend','<div class="td-pause"></div>'+
    big('td-resume','Resume',800,421,398,139)+orb('map','Map',742,623,114,'map',true));
   say('Get ready!');
 }
 function guide(){
   game.inert=true;
   let html=at('',244,69,1112,848,'plaque')+orb('resume','Back',1286,48,107,'close')+
     txt('Coins & towers',405,95,790,87,60,'panel-title')+
     btn('td-earn','Earn coins',icon('hear')+'Defeat clouds to earn coins',403,195,794,71,'td-listen');
   Object.values(stats).forEach(([name,,,,amount],i)=>{
      html+=at(FrostArt.foe(name)+'+'+amount+coin,366+219*i,283,207,83,'td-bounty');
   });
   costs.forEach((cost,i)=>{
     const tower=FrostArt.tower(types[z.choice],i+1);
     const label=['Build','Level 2','Level 3 · MAX'][i];
     const card=at(tower,59,7,146,142)+at(icon('hear'),12,16,43,43,'td-audio')+
       txt(label,1,146,263,52,33,'')+at(coin+cost,63,202,139,55,'td-fee');
     html+=btn('td-price'+i,prices[i],card,346+i*316,393,274,285,'slab'+(i===2?' sel':''));
     if(i<2)html+=at(icon('next'),613+i*316,517,56,56);
   });
   const id=z.friend;
   html+=btn('td-once',friendTip,Team.face(id)+'Once per stage',309,733,413,105,'td-listen td-once')+
         btn('td-clock',coolTip(),symbol(0)+Math.ceil(duration(0))+'s '+symbol(1)+Math.ceil(duration(1))+'s',744,733,261,105,'td-listen td-clock-info')+
         big('resume','Back',1155,730,253,106,'play');
   modal.innerHTML='<div class="shade" role="dialog" aria-modal="true" aria-label="Coins and towers">'+html+'</div>';
   say('Tap clouds to earn coins!');
 }
 function hint(speak=true){
    if(z.mode==='prep'){
     const index=z.sites.findIndex((site,i)=>!z.towers[i]);
     const upgrade=z.towers.findIndex(t=>t&&t.rank<3&&z.coins>=costs[t.rank]);
     const next=index>=0&&z.coins>=costs[0]?index:upgrade;
     if(next>=0)pointTo('td-site'+next);
     else if(z.lesson)pointTo('td-go');
     if(speak)say(next<0?(showdown()?bossTip:finale()&&!z.used?finalTip:"Let's go!"):prices[z.towers[next]?.rank||0]);
    }else{
     if(z.witch){
        if(z.barrier){
           pointTo(document.querySelector('.td-charm').dataset.k);if(speak)say(breakTip);
        }else{
           ring(z.witch.x,z.witch.y,145);if(speak)say(witchTip);
        }
        return;
     }
     if(!z.used&&z.clouds.filter(c=>c.hp>0).length>=4){
        pointTo('td-spell3');if(speak)say(friendTip);return;
     }
     const c=z.clouds.find(c=>c.hp>0);
     if(c)ring(c.x,c.y,106);
     if(speak)say('Tap the little clouds!');
    }
 }
 function build(i){
    const old=z.towers[i],[x,y]=z.sites[i];
    const kind=old?.kind||types[z.choice];
    const rank=old?.rank||0,price=costs[rank];
    if(rank>=3||z.coins<price){
      sfx('tap');ring(x,y,radius[kind]+Math.max(0,rank-1)*39,true);
      say(rank===3?'This tower is at max level!':'We need more coins.');
      if(rank<3){
         flash('Need '+coin+(price-z.coins),x-86,y-132,172,49,[{opacity:1},{translate:'0 -21px',offset:.72},{opacity:0}],1200,'td-drop short');
         animate(keyEl('td-bank'),[{scale:1},{scale:1.13,offset:.4},{scale:1}],480);
      }
      return;
    }
    if(z.mode==='prep')z.undo.push({i,old,price});
    z.coins-=price;z.towers[i]={rank:rank+1,kind,wait:0};
    sparkle(x,y-37,13);ring(x,y,radius[kind]+rank*39,true);
    sfx(old?'upgrade':'build');
    $('#td-sites').innerHTML=sitesHTML();updateStats();
    persist();
    if(z.mode==='prep'&&z.lesson)pointTo('td-go');
    say(rank===2?'This tower is at max level!':prices[rank+1]);
 }
 function powerFX(i,targets){
   const hero=z.hero,pic=symbol(i),hue=Team.color(hero);
   const pulse=(x,y,size=113)=>flash(pic,x-size/2,y-size/2,size,size,
     [{scale:'.15'},{scale:'1.12',offset:.58},{opacity:0,scale:'1.5'}],720,'td-glow');
   flash(Team.skills(hero)[i],565,145,470,78,[
     {scale:'.6'},{scale:'1',offset:.25},{opacity:1,offset:.7},{opacity:0,translate:'0 -28px'}
   ],1130,'td-call');
   flash('<div class="td-aura" style="--light:'+hue+'"></div>',0,0,1600,795,[{opacity:0},{opacity:.72,offset:.25},{opacity:0}],920);
   if(z.mode!=='wave')pulse(806,439,219);
   else if(i&&hero==='elsa')for(const m of targets)pulse(m.x,m.y);
   else if(i&&(hero==='ana'||hero==='saber'))pulse(...goal,242);
 }
 function power(i){
   const casting=z.mode==='wave',hero=z.hero;
   if(z.cool[i]>0){sfx('tap');return}
   if(z.barrier){say(breakTip);return}
   const support=i===1&&(hero==='ana'||hero==='saber');
   if(casting&&support&&(hero==='ana'?z.hearts===3:z.shield)){
     ring(...goal,151);sfx('tap');return;
   }
   const group=front();
   if(casting&&!support&&!group.length){say('Wait for more clouds!');return}
   powerFX(i,group);
   say(hero==='asuka'&&i?'Unit zero two, fire!':Team.skills(hero)[i]+'!');
   sfx(({elsa:'freeze',ana:'heart',asuka:'summon',saber:'save',lan:'cast'})[hero]);
   if(!casting)return;
   z.cool[i]=duration(i);
   if(!i){
     // Lower ranks can rearm while the previous swords are still in flight.
     z.released=z.spent;z.spent={};
     for(const b of z.shots)b.released=true;
     if(hero==='saber'){
       z.orbit={left:BattleSkills.ORBIT,angle:0,shot:0};
       skills(0);
     }else{
       const [x,y]=palmPoint(143,794,300);
       BattleSkills.cast(z,hero,z.a,{x,y},group,SnowBalance.strength(hero,z.a),hitFirst,z.rage>0);
     }
   }else{
     if(hero==='asuka')z.unit={t:0,x:z.x,y:z.y,spent:{},trail:[],delay:.25,side:1};
     if(hero==='elsa')startBlizzard(BattleSkills.frostTime(z.b));
     if(hero==='ana'){
       z.hearts=Math.min(3,z.hearts+V.ana.heal);
       BattleSkills.heartSong(z,anchor,group,1+z.a+z.b,z.b);
     }
     if(hero==='saber'){z.ward=BattleSkills.ward(z.b,BattleSkills.TOWER_HIT,0,1+z.a+z.b);z.cool[1]=0}
     if(hero==='lan')startMoon(group);
     updateStats();
   }
   cooldowns();drawMagic();persist();
 }
 function impact(){
   if(!z.pending)return;
   z.pending=false;
   for(const c of z.clouds){
     if(z.friend==='ana'&&c.hp>0)BattleSkills.poison(c,1+z.a+z.b);
     if(c.hp>0)cleanse(c,c.witch?Math.min(V.common.summonCap,Math.floor(c.hp*V.common.summon/100)):c.hp,true);
   }
   persist();
 }
 function summon(){
   if(z.used){say(restTip);return}
   if(z.mode!=='wave'){say(friendTip);return}
   if(z.barrier){say(breakTip);return}
   if(!z.clouds.some(c=>c.hp>0)){say('Wait for more clouds!');return}
   if(z.witch&&z.witch.hp<=1){say(witchTip);return}
   const stage=z;
   z.mode='casting';z.used=true;z.pending=true;z.last=0;
   showCharge();persist();
   const valid=()=>z===stage&&z.mode==='casting';
   const done=()=>{
     if(!valid())return;
     impact();
     z.mode='wave';z.last=0;persist();
   };
   if(!SnowSummon.play(z.friend,()=>{if(valid())impact()},done)&&valid()){
     // A declined animation never consumes the charge.
     z.mode='wave';z.used=false;z.pending=false;showCharge();persist();
   }
 }
 function act(k,el){
    if(!z||z.mode==='ending'||z.mode==='casting')return;
    if(z.mode==='paused'||z.hold){
       if(k==='td-resume'){if(z.hold)z.hold=false;else z.mode='wave';z.last=0;refresh();persist();sfx('tap')}
       return;
    }
    if(k==='td-pause'&&(z.mode==='wave'||z.mode==='prep'&&!z.lesson))return pause();
    if(k==='td-pace'){
       pace=pace===1?2:1;SnowSave.write(speedKey,pace);
       const button=keyEl(k);
       button.textContent=pace+'×';button.classList.toggle('fast',pace===2);
       button.setAttribute('aria-label','Battle speed '+pace+'x');sfx('tap');return;
    }
    if(k==='td-bank')return guide();
    if(k.startsWith('td-price'))return say(prices[+k.at(-1)]);
    if(k==='td-earn')return say('Tap clouds to earn coins!');
    if(k==='td-once')return say(friendTip);
    if(k==='td-clock')return say(coolTip());
    if(k==='td-go'&&z.mode==='prep'&&z.lesson)return begin();
    if(k==='td-help'||k==='td-hear')return hint();
    $('.guide')?.remove();game.querySelectorAll('.hint').forEach(e=>e.classList.remove('hint'));
    if(k.startsWith('td-charm'))return shatter(+k.at(-1));
    if(z.barrier)return hint();
    if(k==='td-undo'&&z.mode==='prep'){
       if(!z.undo.length)return hint();
       const {i,old,price}=z.undo.pop();z.coins+=price;z.towers[i]=old;refresh();persist();sfx('tap');return;
    }
    if(k.startsWith('td-site'))return build(+k.at(-1));
    if(k.startsWith('td-type')){
       const i=+k.at(-1);
       if(i>z.level){sfx('tap');return}
       z.choice=i;refresh();sfx('tap');
       if(z.mode==='prep'&&z.lesson)hint();
       return;
    }
    if(k==='td-spell3')return summon();
    if(k==='td-spell0'||k==='td-spell1')return power(+k.at(-1));
    if(k.startsWith('td-cloud')){
      const c=z.clouds.find(c=>c.el===el);
      if(!c||c.hp<=0)return;
      const lead=z.hero;
      if(lead==='lan')z.magic.push({kind:'ray',x:c.x,y:c.y,tilt:.1,depth:0,t:0,life:.42});
      else missile(...palmPoint(143,794,300),c.x,c.y,lead==='elsa'?'arrow':lead==='saber'?'sword':Team.glyph(lead));
      sfx('cast');cleanse(c,c.witch?V.common.tapBoss:V.common.tap);
      if(c.witch)persist();
    }
 }
 function retune(){
   if(!z||!$('#td-hud'))return;
   z.cool=z.cool.map((v,i)=>Math.min(v,duration(i)));
   if(z.ward){
     const taken=z.ward.absorbed;
     z.ward=taken<BattleSkills.wardLimit(z.b,BattleSkills.TOWER_HIT,1+z.a+z.b)?
       BattleSkills.ward(z.b,BattleSkills.TOWER_HIT,taken,1+z.a+z.b):null;
     if(!z.ward)z.cool[1]=BattleSkills.WARD_CD;
   }
   if(z.unit)z.cool[1]=Math.max(0,duration(1)-z.unit.t);
   z.rage=Math.min(z.rage,BattleSkills.rageTime(1+z.a+z.b));
   updateStats();rageHUD();
 }
 return {names,start,act,stop,retune};
})();
