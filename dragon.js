'use strict';
window.Dragon=(()=>{
 const KEY=saveKey('snowbell/isle/1'),TAU=2*Math.PI,MAX=6,OLD_BOSS=2100;
 const island=SnowIsland;
 const cooldown=25;
 // Percentage of one dragon health bar, independent of team size and rank.
 const ult={elsa:[10,'Chill'],asuka:[20,'Blast'],ana:[5,'Heal'],saber:[15,'Shield'],lan:[12,'Guard']};
 const options={
   elsa:[['More ice arrows','arrow'],['Longer freeze','frost']],
   asuka:[['More rockets','star'],['Bigger blasts','mech']],
   ana:[['More petals','rose'],['Heal faster','heart']],
   saber:[['More swords','sword'],['Block a hit','shield']],
   lan:[['More blades','moon'],['Wider sweeps','wave']]
 };
 const hearts=path('M50 90C38 78 3 56 8 29C12 9 37 5 50 23C66 5 89 10 93 30C98 57 67 78 50 90Z','#fc5986','#8e2858',6)+path('M19 34Q20 24 30 23','none','white',7);
 const descriptions={elsa:['More ice arrows!','Freeze them all!'],asuka:['More rockets!','Bigger blasts!'],
   ana:['More petals!','Heal faster!'],saber:['More swords!','A magic shield!'],lan:['More moon blades!','Wider sweeps!']};
 const weapon={
  heart:hearts, shield:path('M50 5L90 20Q94 70 50 94Q6 70 10 20Z','#4ba3e9','#fff3c2',8)+g('translate(23,18) scale(.55)',star),
  sword:path('M50 3L63 19 56 72H44L37 19Z','#fffdda','#9d672d',4)+path('M50 9V69','none','#ffe481',5)+path('M50 70V92M25 64Q50 76 75 64','none','#885232',12)+path('M50 70V92M25 64Q50 76 75 64','none','#ffdb51',7)+circ(50,72,9,'#70f0ff','#916132',4),
  rose:repeat(6,i=>g(`rotate(${i*60} 50 50)`,elip(50,27,17,23,'#fff')+elip(50,28,14,20,'#ff6298')))+circ(50,50,16,'#ffe665','#ae5060',3),
  wave:path('M6 66Q29 8 78 24Q44 43 95 67Q48 93 6 66Z','#6cc9fd','#304297',5)+path('M19 67Q41 35 48 62T78 66','none','white',5),
  lance:path('M50 4L69 52 50 95 30 52Z','#76eeff','#3f65bc',5)+path('M50 6V89L35 51Z','white'),
  rocket:path('M50 3Q73 29 62 72H38Q26 29 50 3Z','#fff3bd','#902953',5)+path('M34 48L14 72 35 66M66 48L86 72 65 66M44 78L50 97 56 78','#ff6a43','#9b375c',4)+circ(50,37,11,'#f64846'),
  fire:path('M50 4Q40 28 67 45L78 24C126 130 -25 104 17 39L29 51Q22 21 50 4Z','#ff6639','#ac2253',5)+path('M44 39Q43 56 62 62L69 49C91 103 15 99 31 61Z','#ffed76')
 };
 const pic=k=>k==='mech'?img('mech'):weapon[k]?svg(weapon[k]):icon(k);
 const art={};
 function preload(){
   if(art.dragon)return;
   const load=(key,src)=>{const i=art[key]=new Image();i.src=src};
   const defs='<defs>'+Object.entries(gradients).map(p=>grad(...p)).join('')+'</defs>';
   for(const kind of [...Object.keys(weapon),'moon','star','sparkle','frost','spark','wing','guard','mage']){
      const mob=['spark','wing','guard','mage'].includes(kind);
      let markup=mob?DrakeArt.foe(kind):svg(defs+(weapon[kind]||glyphs[kind]),100,100,'width="200" height="200"');
      load(kind,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup));
   }
   load('dragon','art/dragon.png');load('unit','art/unit-02.png');
 }
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const point=(x,y)=>({x,y}),clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
 const roll=n=>Math.floor(Math.random()*n),pick=a=>a[roll(a.length)];
 let run=null,scene=null,frame=0,pen=null,cache=null,loaded=false;
 const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 const levelOf=r=>1+r.party.reduce((n,id)=>n+r.ranks[id][0]+r.ranks[id][1],0);
 const needed=()=>5+Math.min(25,Math.floor((run.level-1)*1.45));
 const team=()=>run.party;
 const onMap=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=island.box.left&&x<=island.box.right&&y>=island.box.top&&y<=island.box.bottom;
 function fresh(order){
   return {v:4,explored:0,wardenIn:22,wardens:0,order,party:[order[0]],hp:MAX,charge:0,shield:0,help:0,stars:0,total:0,level:1,
     ranks:Object.fromEntries(order.map(id=>[id,[0,0]])),phase:'play',draft:null,joined:false,
     x:island.spawn.x,y:island.spawn.y,avoid:-1,nav:-1,battle:false,life:0,maxLife:0,shift:0,fury:false,reborn:false,crowns:0,gems:[]};
 }
 // Preserve old wave saves. Only resume an existing dragon fight if combat
 // had already begun. A complete team no longer starts the fight by itself.
 function convert(p){
   const r=fresh(p.order);
   r.party=r.order.slice(0,p.stage+1);r.ranks=p.ranks;r.phase=p.phase;
   r.hp=p.hp;r.help=p.help;r.shield=p.shield;r.charge=p.charge;
   r.level=levelOf(r);r.total=[0,9,22,39,60][p.stage]+p.stars;
   r.stars=Math.min(p.stars,4+Math.floor((r.level-1)*1.45));
   r.joined=!!p.joined;r.draft=p.draft||null;
   if(p.phase==='meet'){
     r.draft=p.order[p.stage+1];Object.assign(r,island.places[p.stage]);
   }
   if(p.stage===4&&(p.life<OLD_BOSS||p.phase==='retry')){
      r.battle=true;r.maxLife=OLD_BOSS;r.life=p.life;Object.assign(r,island.places[island.gate]);
   }
   return r;
 }
 function decode(p){
   if(!p||!Array.isArray(p.order)||p.order[0]!==Team.leader()||p.order.length!==5||
      new Set(p.order).size!==5||!p.order.every(Team.valid)||!valid(p.hp,MAX)||
      !valid(p.shield,3)||!valid(p.help,2)||!Number.isFinite(p.charge)||p.charge<0||p.charge>(p.v===4?cooldown:100)||
      !p.order.every(id=>Array.isArray(p.ranks?.[id])&&p.ranks[id].length===2&&
        p.ranks[id].every(n=>valid(n,Number.MAX_SAFE_INTEGER))))return null;
   const legacy=[1,2,3].includes(p.v);
   if(p.v===1){
     if(!valid(p.stage,4)||!valid(p.stars,[9,13,17,21,0][p.stage])||!valid(p.life,OLD_BOSS)||
        p.stage===4&&p.phase==='meet')return null;
     p=convert(p);
   }
   if(p.v===2||p.v===3)island.migrate(p);
   if(legacy){SkyDragon.upgrade(p);p.charge*=cooldown/100;p.reborn=false}
   p.reborn=!!(p.maxLife&&p.reborn);
   p.fury=p.reborn||!!p.maxLife&&p.life<=p.maxLife/2;
   p.wardenIn=Number.isFinite(p.wardenIn)?clamp(p.wardenIn,0,42):22;
   p.wardens=valid(p.wardens,1e6)?p.wardens:0;
   const w=p.warden;
   if(w&&(!Number.isFinite(w.hp)||!Number.isFinite(w.max)||w.hp<=0||w.hp>w.max||
      !Number.isFinite(w.x)||!Number.isFinite(w.y)||!['guard','mage'].includes(w.kind)))p.warden=null;
   p.shift=p.fury&&Number.isFinite(p.shift)?clamp(p.shift,0,3):0;
   p.explored=Number.isFinite(p.explored)?clamp(p.explored,0,600):0;
   if(p.v!==4||!Array.isArray(p.party)||p.party[0]!==p.order[0]||
      !p.party.every(Team.valid)||new Set(p.party).size!==p.party.length||
      !valid(p.stars,1000)||!valid(p.total,Number.MAX_SAFE_INTEGER)||!valid(p.crowns,Number.MAX_SAFE_INTEGER)||
      !onMap(p.x,p.y)||!['play','gate','meet','choice','retry'].includes(p.phase)||
      !valid(p.maxLife,SkyDragon.health.at(-1))||!valid(p.life,p.maxLife)||typeof p.battle!=='boolean'||
      p.battle&&(!p.maxLife||!island.near(p,island.gate))||
      p.phase==='gate'&&(!island.near(p,island.gate)||p.battle)||
      p.phase==='meet'&&(p.battle||p.party.includes(p.draft)||!Team.valid(p.draft)||
          !island.near(p,p.order.indexOf(p.draft)-1))||
      p.phase==='choice'&&!p.party.includes(p.draft))return null;
   p.clocks=Object.fromEntries(p.party.filter(id=>Number.isFinite(p.clocks?.[id])).map(id=>[id,p.clocks[id]]));
   p.level=levelOf(p);
   if(!Number.isSafeInteger(p.level))return null;
   if(!valid(p.nav,4)||!island.available(p,p.nav))p.nav=-1;
   if(!valid(p.avoid,4))p.avoid=-1;
   if(!Array.isArray(p.gems)||p.gems.length>512||p.gems.some(g=>!g||!Number.isFinite(g.x)||
      !Number.isFinite(g.y)||!Number.isFinite(g.t)))p.gems=[];
   if(!p.hp)p.phase='retry';
   return p;
 }
 function read(){
    if(!loaded){
      loaded=true;
      try{cache=decode(JSON.parse(localStorage.getItem(KEY)))}catch{cache=null}
    }
    return cache;
 }
 function reset(){cache=null;loaded=true;SnowSave.write(KEY)}
 const hasSave=()=>!!read();
 function save(){
   if(!run||!scene||['menu','won','finale'].includes(scene.mode))return;
   const p=scene;
   if(p.boss){
      run.arena={x:p.x,y:p.y,t:p.t,flight:p.flight,fire:p.fire,pattern:p.pattern};
   }else{
      run.x=p.x;run.y=p.y;run.nav=p.nav;
      const w=p.foes.find(m=>m.elite&&m.hp>0);
      run.warden=w?{x:w.x,y:w.y,hp:w.hp,max:w.max,kind:w.kind}:null;
      run.gems=p.gems.map(g=>({x:g.x,y:g.y,t:g.t}));
   }
   cache={...run,life:Math.ceil(run.life),charge:run.charge};
   SnowSave.write(KEY,cache);
 }
 function stop(){
    save();cancelAnimationFrame(frame);SnowSummon.stop();audio.dragon(0);scene=null;run=null;pen=null;
 }
 function start(){
    if(!SnowJourney.unlocked()||screen!=='dragon')return;
    preload();bg('haven');audio.dragon(1);
    const p=read();
    scene={mode:'menu'};
    let html=at('',0,0,1600,1000,'di-sunset')+orb('map','Worlds',35,29,98,'map',true)+orb('settings','Settings',1465,29,98,'gear')+
      txt('Dragon Isle',450,44,700,116,74,'banner')+
      at('<img alt="The sky dragon" src="art/dragon.png">',889,132,670,677,'di-dragon bob')+
      Team.actor(Team.leader(),258,880,534,'enter princess')+
      at('',433,233,485,464,'di-panel')+
      txt('Explore the island!',447,256,454,74,42,'di-text')+
      at(Team.ids.filter(id=>id!==Team.leader()).map(id=>`<span>${Team.face(id)}</span>`).join(''),477,352,402,94,'di-friends')+
      at(icon('hand'),488,488,74,75)+txt('Tap to move',569,485,322,75,38,'di-text')+
      at(icon('star'),490,578,68,68)+txt('Auto attack',565,568,321,83,38,'di-text')+
      big('d-begin',p?'Continue':'Let’s go!',685,763,409,122)+
      (!parentMode&&p?btn('d-fresh','New run',icon('replay')+'New run',1079,846,312,89,'j-link'):'');
    if(parentMode){
       const label=p?'New run':'Choose hero';
       html+=txt('Parent mode',156,44,259,68,34,'di-parent')+
         btn('d-hero',label,'<span>'+icon(p?'replay':'star')+'</span>'+label,1041,841,400,94,'j-link');
    }
    paint(html);
    if(!navigator.userActivation||navigator.userActivation.hasBeenActive)say('Explore the island!');
 }
 function begin(restart){
    const hero=Team.leader();
    run=(!restart&&read())||fresh([hero,...Team.deal(hero)]);
    setup();save();
 }
 function destination(i){
    if(scene.boss||!island.available(run,i))return;
    const goal=island.places[i];
    scene.nav=i;scene.tx=goal.x;scene.ty=goal.y;scene.cue=0;if(run.avoid===i)run.avoid=-1;
    sfx('tap');
    if(i===island.gate)say('The dragon lives in the castle!');
    else say('Follow the map!');
 }
 function pointPlayer(p,x,y){
    const q=p.boss?{x:clamp(x,112,1488),y:clamp(y,242,778)}:island.inside(x+p.cam.x,y+p.cam.y);
    p.tx=q.x;p.ty=q.y;p.nav=-1;p.cue=0;
 }
 function controls(c){
   const start=e=>{
      if(!e.isPrimary||e.button!==0||scene.mode!=='active'||modal.firstChild)return;
      const [x,y]=coords(e);
      pen={id:e.pointerId,x,y,ox:x,oy:y,drag:false};
      c.setPointerCapture(e.pointerId);pointPlayer(scene,x,y);
   };
   const move=e=>{
      if(!pen||e.pointerId!==pen.id||scene.mode!=='active'||modal.firstChild)return;
      const [x,y]=coords(e);
      pen.x=x;pen.y=y;
      if(Math.hypot(x-pen.ox,y-pen.oy)>9)pen.drag=true;
   };
   const lift=e=>{
      if(!pen||e.pointerId!==pen.id)return;
      if(pen.drag||e.type==='pointercancel'){scene.tx=scene.x;scene.ty=scene.y}
      else if(!scene.boss&&e.type==='pointerup'&&scene.mode==='active'){
         // Tap any visible part of a guest or the tall castle to walk to its feet.
         const x=pen.x+scene.cam.x,y=pen.y+scene.cam.y;
         const i=island.places.findIndex((q,i)=>island.available(run,i)&&
           Math.abs(q.x-x)<(i===island.gate?213:114)&&q.y-y<(i===island.gate?405:180)&&y-q.y<128);
         if(i!==-1)destination(i);
      }
      pen=null;
   };
   c.addEventListener('pointerdown',start);
   c.addEventListener('pointermove',move);
   for(const event of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(event,lift);
   const chart=$('#di-mini');
   if(!scene.boss&&chart)chart.addEventListener('pointerdown',e=>{
      if(!e.isPrimary||e.button!==0||scene.mode!=='active'||modal.firstChild||e.target.closest('button'))return;
      const b=chart.getBoundingClientRect();
      const to=island.inside((e.clientX-b.left)*island.width/b.width,(e.clientY-b.top)*island.height/b.height);
      scene.nav=-1;scene.tx=to.x;scene.ty=to.y;scene.cue=0;sfx('tap');
   });
 }
 function setup(){
   cancelAnimationFrame(frame);pen=null;
   const boss=run.battle,arena=boss&&run.arena;
   const x=boss?(Number.isFinite(arena?.x)?clamp(arena.x,112,1488):391):run.x;
   const y=boss?(Number.isFinite(arena?.y)?clamp(arena.y,242,778):505):run.y;
   const nav=!boss&&valid(run.nav,4)?run.nav:-1;
   scene={mode:'active',x,y,tx:island.places[nav]?.x??x,ty:island.places[nav]?.y??y,nav,
     cam:{x:0,y:0},t:Number.isFinite(arena?.t)?arena.t:0,last:0,dtSave:0,foes:[],shots:[],bad:[],
     gems:boss?[]:run.gems.map(g=>({...g})),fx:[],warnings:[],
     moving:false,flash:0,attack:{},spirits:{},spawn:.65,hit:2,heal:8,barrier:11,
     flight:Number.isFinite(arena?.flight)?arena.flight:0,
     fire:Number.isFinite(arena?.fire)?clamp(arena.fire,1.15,3.22):2.3,pattern:valid(arena?.pattern,1e6)?arena.pattern:0,
     boss:boss?{x:1251,y:460,r:138,kind:'dragon',flash:0}:null,
     cue:boss?3.6:2.7,text:boss?'Watch out for fire!':'Tap to move',parry:0,sound:0,teamNodes:[],hud:''};
   IslePowers.init(scene,run);
   if(!boss&&run.warden)WildHunt.spawn(scene,run,run.warden);
   paint((boss?'':'<div id="di-land"></div>')+
     '<canvas id="di-stage" width="2560" height="1600"></canvas><div id="di-team"></div>'+
     (boss?'':'<div id="di-markers"></div><div id="di-mini"></div>')+
     '<div id="di-hud"></div><div id="di-dialog"></div>');
   const c=$('#di-stage');scene.ctx=c.getContext('2d');scene.ctx.scale(1.6,1.6);
   controls(c);
   if(!boss)island.mount(scene,run);
   squad();hud();audio.dragon(boss?2:1);
   if(boss&&run.life===0)return victory();
   if(run.phase==='choice')showUpgrade();
   else if(run.phase==='retry')lose();
   else if(run.phase==='meet')meet(run.draft);
   else if(run.phase==='gate')gate();
   else say(boss?'Here comes the dragon!':'Explore the island!');
   render();frame=requestAnimationFrame(tick);
 }
 function squad(){
    const group=team();
    $('#di-team').innerHTML=group.map((id,i)=>Team.actor(id,0,50,i===0?164:128,'di-members '+(i?'':'di-lead'))).join('');
    scene.teamNodes=Array.from($('#di-team').children);
    group.forEach((id,i)=>{
      scene.spirits[id]={x:scene.x,y:scene.y};
      scene.attack[id]=i*.15;
    });
    formation(0);
 }
 function formation(dt){
   const offsets=[[0,0],[-109,78],[109,78],[-138,-53],[138,-53]],p=scene;
   team().forEach((id,i)=>{
     const unit=p.spirits[id],dest=!i?p:p.boss?
       point(clamp(p.x+offsets[i][0],59,1541),clamp(p.y+offsets[i][1],196,810)):
       point(p.x+offsets[i][0],p.y+offsets[i][1]);
     const follow=i&&dt?Math.min(1,dt*8):1;
     unit.x+=(dest.x-unit.x)*follow;unit.y+=(dest.y-unit.y)*follow;
     const el=p.teamNodes[i];
     el.style.transform=`translate3d(${unit.x-p.cam.x}px,${unit.y-p.cam.y+(data.reduced||!p.moving?0:-Math.abs(Math.sin(p.t*10+i))*10)}px,0)`;
     el.style.zIndex=String(Math.round(unit.y));
     if(!i)el.style.opacity=p.flash>0?'.58':'1';
   });
 }
 const meter=n=>'<span class="di-bar"><i style="width:'+clamp(n,0,100)+'%"></i></span>';
 function canCast(p){
   return p.mode==='active'&&run.charge>=cooldown&&(!p.boss||!run.shift)&&
     (p.boss||p.foes.some(m=>m.hp>0)||run.hp<MAX&&team().includes('ana'));
 }
 function dock(){
   const p=scene,wrap=$('#di-dock'),ranks=team().map(id=>1+run.ranks[id][0]+run.ranks[id][1]);
   const key=team().join()+ranks.join()+!!p.boss;
   if(key!==p.dockKey){
     p.dockKey=key;p.dockStatus=null;
     wrap.innerHTML='<div class="di-clock"><strong></strong><div class="di-bar"><i></i></div></div>'+
       repeat(5,i=>{
         const id=team()[i];
         if(!id)return '<div class="di-seat dim">'+icon('lock')+'</div>';
         const [portion,label]=ult[id],tip=Team.name(id)+' · '+label+' · '+portion+'%';
         return '<button data-k="d-ult-'+id+'" aria-label="'+tip+'" class="di-seat">'+Team.face(id)+
          '<b>'+ranks[i]+'</b><small>'+(p.boss?portion+'% ': '')+label+'</small></button>';
       });
     p.dockBar=wrap.querySelector('i');p.dockLabel=wrap.querySelector('strong');
   }
   const ready=!!canCast(p),time=Math.ceil(cooldown-run.charge);
   const status=time+'-'+ready+'-'+p.mode;
   if(p.dockStatus===status)return;
   p.dockStatus=status;
   p.dockBar.style.width=100*(cooldown-time)/cooldown+'%';
   p.dockLabel.textContent=ready?'Pick one!':time?'Special · '+time+'s':'Charged';
   wrap.classList.toggle('ready',ready);
   for(const button of wrap.querySelectorAll('button'))button.disabled=!ready;
 }
 function unleash(id){
   const p=scene;
   if(!team().includes(id)||!canCast(p))return;
   const finish=()=>{
     if(scene!==p||p.mode!=='casting')return;
     if(p.boss&&!run.life)return victory();
     p.mode='active';p.last=0;hud();render();
   };
   if(!SnowSummon.play(id,null,finish,finish))return;
   // Commit at selection so a skipped animation or reload cannot repeat the cast.
   p.mode='casting';pen=null;run.charge=0;p.hit=2.5;p.bad=[];p.warnings=[];p.call=null;
   for(const foe of p.foes)damage(foe,foe.hp);
   p.foes=[];p.spawn=1.6;
   if(p.boss){damage(p.boss,Math.floor(run.maxLife*ult[id][0]/100));p.fire=Math.max(p.fire,1.4)}
   if(id==='ana')run.hp=MAX;
   if(id==='saber')run.shield=Math.min(3,run.shield+2);
   if(id==='lan')p.protect=5;
   if(id==='elsa'&&(!p.boss||!run.shift)){p.chill=5;p.spawn=4}
   hud();save();render();
 }
 function hud(){
    const n=team().length,enemy=!!scene.boss,progress=enemy?run.life/run.maxLife:run.stars/needed();
    if(!$('#di-status')){
      $('#di-hud').innerHTML=orb('map','Worlds',25,24,92,'map',true)+orb('settings','Settings',1478,24,92,'gear')+
        btn('d-pause','Pause',svg(rect(24,17,19,66,7,'white')+rect(57,17,19,66,7,'white')),1356,24,92,92,'di-pause')+
        '<div id="di-status"></div>'+'<div id="di-dock" class="di-panel" style="left:'+(enemy?235:420)+'px"></div>';
    }
    dock();
    const sig=[run.hp,run.shield,scene.protect>0,scene.call?.name,run.fury,run.reborn,run.shift>0,n,run.level,run.stars,Math.ceil(progress*100),scene.cue>0,scene.text].join();
    if(scene.hud===sig)return;scene.hud=sig;
    const title=enemy?(run.reborn?'III · Rebirth':run.fury?'II · Fury':'I · Dragon'):'Lv. '+run.level;
    const amount=enemy?Math.ceil(progress*100)+'%':run.stars+' / '+needed();
    $('#di-status').innerHTML=
      at(repeat(MAX,i=>'<span class="'+(i>=run.hp?'j-empty':'')+'">'+svg(hearts)+'</span>')+(run.shield||scene.protect>0?'<span>'+pic('shield')+'</span>':''),135,26,392,87,'di-hearts di-panel')+
      at('<strong>'+title+'</strong>'+meter(progress*100)+'<b>'+(enemy?'':icon('star'))+amount+'</b>',549,26,776,87,'di-panel di-progress '+(enemy?'di-danger'+(run.fury?' di-fury':''):''))+
      (enemy&&run.shift>0?txt(run.reborn?'Phase 3 · Rebirth':'Phase 2 · Dragon Fury',376,248,848,128,63,'di-phase enter'):
       scene.call?txt(scene.call.name,564,133,472,64,35,'di-call enter','--call:'+scene.call.color):
       scene.cue>0&&(enemy||scene.y-scene.cam.y>480)?txt(scene.text,526,enemy?132:289,548,69,35,'banner di-cue'):'');
 }
 // Every modal suspends movement, attacks and collection. Navigation resumes after a level-up.
 function panel(body){
   pen=null;$('#di-dialog').innerHTML='<div class="di-modal">'+body+'</div>';
 }
 function resume(){
   scene.mode='active';run.phase='play';scene.hit=2;scene.hud='';scene.cue=0;
   $('#di-dialog').innerHTML='';hud();save();
 }
 function stay(){
   scene.tx=scene.x;scene.ty=scene.y;scene.nav=-1;
 }
 function meet(id){
   stay();run.phase='meet';scene.mode='meet';run.draft=id;save();
   panel(at('',365,119,870,764,'di-panel')+
      txt('A friend is here!',446,162,706,104,69,'di-text')+
      Team.actor(id,608,764,473,'enter')+
      txt(Team.name(id),783,292,373,98,69,'di-text')+
      txt(Team.talent(id),777,397,384,83,45,'di-text')+
      big('d-join','Join us!',966,527,368,108,'star')+
      big('d-later','Later',966,671,296,92,'undo','alt'));
   SnowMusic.feature(id,5.2);say(Team.greet(id));sfx('win');
 }
 function gate(){
    stay();run.phase='gate';scene.mode='gate';save();
    panel(at('',300,130,1000,737,'di-panel')+
       txt('Ready for the dragon?',330,161,940,98,63,'di-text')+
       at('<img src="art/castle.png" alt="">',332,284,512,512,'sh')+
       at('<img src="art/dragon.png" alt="">',826,271,279,279,'bob')+
       big('d-fight','Let’s go!',1037,553,365,110,'play')+
       big('d-later','Later',1037,697,293,89,'undo','alt'));
    say('Ready for the dragon?');sfx('note');
 }
 function encounter(){
    const p=scene;
    if(run.avoid>=0&&!island.near(p,run.avoid,96))run.avoid=-1;
    for(const i of island.places.keys()){
       // Cross the north road without interrupting an explicit trip to another camp.
       if(p.nav>=0&&p.nav!==i)continue;
       if(i===run.avoid||!island.available(run,i)||!island.near(p,i))continue;
       if(i===island.gate)gate();else meet(run.order[i+1]);
       return true;
    }
    return false;
 }
 function fight(){
   // This is the only transition into a new boss fight. A map shortcut,
   // elapsed time, XP or a full party can never trigger it.
   if(scene.mode!=='gate'||run.battle||!island.near(scene,island.gate))return;
   save();run.battle=true;run.phase='play';run.help=0;run.arena=null;
   if(!run.maxLife){run.shift=0;run.fury=false;run.reborn=false;run.maxLife=SkyDragon.health[team().length-1];run.life=run.maxLife}
   setup();save();
 }
 function backToIsland(){
   run.battle=false;run.arena=null;run.phase='play';run.avoid=island.gate;run.nav=-1;
   if(!run.hp)run.hp=MAX;
   setup();save();
 }
 function showUpgrade(){
    scene.mode='choice';run.phase='choice';scene.preview=false;save();
    const id=run.draft,names=Team.skills(id);
    let body=txt('Choose a power',450,91,700,110,61,'banner')+
     Team.actor(id,300,805,512,'enter')+txt(Team.name(id),113,830,374,85,44,'banner');
    options[id].forEach(([tip,kind],i)=>{
      const lv=run.ranks[id][i]+1,name=names[i];
      body+=btn('d-pick'+i,name,at(pic(kind),92,41,206,206,'sh')+
        txt(name,0,257,390,87,48,'panel-title')+
        txt(tip,0,350,390,63,36,'')+
        txt('Lv. '+(lv+1),66,445,260,73,37,'banner'),555+478*i,265,408,590,'plaque di-card enter','--tint:'+Team.color(id))+
        orb('d-hear'+i,'Hear '+name,865+478*i,274,92,'hear',true);
    });
    panel(body);say(run.joined?'Join us!':'Level up!');
    const p=scene,level=run.level;
    const waiting=()=>p===scene&&p.mode==='choice'&&run.level===level&&!p.preview&&!modal.firstChild;
    later(1120,()=>{if(waiting())say('Choose a power.')});
    if(level===1)later(2750,()=>{if(waiting())say('Tap a power to hear it.')});
 }
 function recruit(){
    const id=run.draft;
    if(!Team.valid(id)||team().includes(id)||!island.near(scene,run.order.indexOf(id)-1))return;
    run.party.push(id);run.hp=Math.min(MAX,run.hp+2);run.help=0;run.joined=true;
    squad();island.mount(scene,run);hud();render();showUpgrade();
 }
 function choose(i){
    const id=run.draft;
    if(i!==0&&i!==1||!team().includes(id))return;
    run.ranks[id][i]++;run.level=levelOf(run);
    if(id==='saber'&&i===1)run.shield=Math.max(run.shield,1);
    if(id==='ana'&&i===1)run.hp=Math.min(MAX,run.hp+1);
    sfx('upgrade');run.joined=false;run.draft=null;resume();
    say(Team.cheer(id));sparkle(scene.x-scene.cam.x,scene.y-scene.cam.y,16);
 }
 function pause(){
   scene.mode='paused';save();audio.stopVoice();
   panel(at('',359,226,882,548,'di-panel')+txt('Paused',552,280,496,97,71,'di-text')+
    big('d-resume','Resume',975,447,361,114)+big('map','Worlds',601,447,321,114,'map','alt')+
    (scene.boss?big('d-explore','Explore',800,611,334,94,'undo','alt'):
     txt('Lv. '+run.level+'     ·     '+run.total+' stars',443,596,714,112,46,'di-text')));
 }
 function lose(){
    scene.mode='retry';run.phase='retry';save();
    panel(at('',296,219,1008,572,'di-panel')+
      txt('Try again?',423,255,754,98,69,'di-text')+
      txt('Keep your team or start a new run.',346,362,908,69,38,'di-text')+
      big('d-retry','Try again',1004,467,374,109,'play')+big('d-fresh','New run',583,467,358,109,'replay','alt home-choice')+
      (scene.boss?big('d-explore','Explore',800,629,325,89,'undo','alt'):orb('map','Worlds',742,614,116,'map',true)));
    say("Let's try again.");
 }
 function victory(){
   cancelAnimationFrame(frame);audio.dragon(0);SnowMusic.theme(Team.leader());sfx('win');
   run.phase='play';run.battle=false;run.hp=MAX;run.arena=null;run.life=run.maxLife=run.shift=0;run.fury=run.reborn=false;
   run.crowns++;run.avoid=island.gate;run.nav=-1;
   scene.x=run.x;scene.y=run.y;scene.nav=-1;scene.gems=run.gems;scene.boss=null;scene.foes=run.warden?[{...run.warden,elite:true}]:[];
   // Commit victory once before any animation. Replay and Skip never touch rewards.
   save();SnowJourney.victory();finale();
 }
 function finale(){
   const current=scene;
   scene.mode='finale';pen=null;timerClear();
   const cast=Team.ids.filter(id=>id!==Team.leader()).concat(Team.leader());
   const active=()=>scene===current&&scene.mode==='finale';
   const finish=()=>{if(active())won()};
   const playNext=()=>{
     if(!active())return;
     const id=cast.shift();
     if(!id){
       $('#di-vanish')?.classList.add('di-fade');
       sparkle(800,490,68,['#fff','#ffcf58','#91faff','#ffabd6'],536);
       sfx('win');later(data.reduced?600:1550,finish);return;
     }
     if(!SnowSummon.play(id,null,playNext,finish))finish();
   };
   paint(at('',0,0,1600,1000,'di-sunset')+
     '<div id="di-vanish"><img src="art/dragon.png" alt="Sky Dragon"></div>');
   playNext();
 }
 function won(){
   scene.mode='won';
   let body=at('',0,0,1600,1000,'di-sunset')+txt('We saved the valley!',318,86,964,124,72,'banner')+
     at(icon('star'),705,225,190,190,'shiny bob');
   const lineup=Team.ids.filter(id=>id!==Team.leader());lineup.splice(2,0,Team.leader());
   lineup.forEach((id,i)=>{body+=Team.actor(id,800+(i-(lineup.length-1)/2)*282,785,id===Team.leader()?456:369,'enter')});
   paint(body+big('d-replay','Replay',169,90,255,96,'replay','alt')+big('map','Worlds',395,829,339,106,'map','alt')+big('d-explore','Explore',800,829,361,106,'play')+
      big('d-fresh','New run',1205,829,352,106,'replay','alt'));
   say('We saved the valley!');sparkle(800,329,54,undefined,363);
   for(let i=0;i<4;i++)later(850+i*270,()=>{if(scene?.mode==='won')audio.chime(i)});
 }
 function act(k){
   if(!scene||!SnowJourney.unlocked())return;
   const m=scene.mode;
   if(parentMode&&k==='d-hero'&&m==='menu')return SnowFriends.pick('parent-run');
   if(k==='d-replay'&&m==='won')return finale();
   if(k==='d-begin'&&m==='menu')return begin(false);
   if(k==='d-fresh'&&['menu','retry','won'].includes(m))return parentMode?SnowFriends.pick('parent-run'):begin(true);
   if(k==='d-join'&&m==='meet')return recruit();
   if(k==='d-fight'&&m==='gate')return fight();
   if(k==='d-later'&&(m==='gate'||m==='meet')){
      run.avoid=m==='gate'?island.gate:run.order.indexOf(run.draft)-1;
      run.draft=null;stay();return resume();
   }
   if(k==='d-explore'&&(m==='won'||scene.boss&&['retry','paused'].includes(m)))return backToIsland();
   if(k.startsWith('d-hear')&&m==='choice'){
      scene.preview=true;say(descriptions[run.draft][+k.at(-1)]);return;
   }
   if(k.startsWith('d-pick')&&m==='choice')return choose(+k.at(-1));
   if(k==='d-retry'&&m==='retry'){
      run.hp=MAX;run.shield=1;run.help=Math.min(2,run.help+1);run.phase='play';
      setup();save();return;
   }
   if(k==='d-resume'&&m==='paused')return resume();
   if(m!=='active')return;
   if(k==='d-pause')return pause();
   if(k.startsWith('d-guide'))return destination(+k.at(-1));
   if(k.startsWith('d-ult-'))return unleash(k.slice(6));
 }
const turn=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const polar=(origin,angle,d)=>point(origin.x+Math.cos(angle)*d,origin.y+Math.sin(angle)*d);
 function approach(ob,to,d){
   const distLeft=dist(ob,to);
   if(distLeft<=d){ob.x=to.x;ob.y=to.y}
   else{ob.x+=(to.x-ob.x)*d/distLeft;ob.y+=(to.y-ob.y)*d/distLeft}
   return distLeft;
 }
 const foes={spark:[5,99,76],wing:[4,163,82],guard:[15,78,109],mage:[8,84,96]};
 function spawn(reinforcement){
    const p=scene;
    if(p.foes.length>=(p.boss?19:57))return;
    const n=p.boss?4:Math.min(3,Math.floor((run.level-1)/3));
    const kind=reinforcement?'guard':pick([['spark','spark','wing'],['spark','wing','guard','spark'],['mage','wing','spark','guard'],['guard','spark','mage','wing','wing'],['spark','wing']][n]);
    let xy;
    if(reinforcement)xy=point(reinforcement.x,reinforcement.y);
    else if(p.boss){
      for(let i=0;i<7;i++){
        xy=roll(2)?point(roll(2)?1630:-30,210+roll(550)):point(70+roll(1460),roll(2)?982:9);
        if(dist(xy,p)>472)break;
      }
    }else{
      for(let i=0;i<12;i++){
        const q=polar(p,Math.random()*TAU,565+roll(310));
        xy=point(clamp(q.x,160,island.width-160),clamp(q.y,184,island.height-184));
        if(dist(xy,p)>460)break;
      }
      if(dist(xy,p)<410)return;
    }
    const [base,speed,w]=foes[kind];
    const level=Math.min(30,run.level-1);
    const hp=p.boss?(base+Math.min(3,team().length-1))*2.15:
       (base+n)*(1.42+.11*(team().length-1)+.09*Math.min(16,level)+.018*level)*
        (1.20+.0005*run.explored);
    p.foes.push({...xy,kind,hp,max:hp,r:w*.38,w,speed:speed+5*n+Math.min(28,level*1.5),
      slow:0,frozen:0,root:0,flash:0,phase:Math.random()*TAU,fire:2+Math.random()});
 }
 function ring(o,color,r,d=.42){
   if(!data.reduced)scene.fx.push({...point(o.x,o.y),color,r,d,time:d});
 }
 function hurt(){
    const p=scene;
    if(p.hit>0||p.protect>0)return;
    if(run.shield){run.shield--;sfx('save');ring(p,'#8becff',141)}
    else{run.hp=Math.max(0,run.hp-1);sfx('oops');p.flash=.33;ring(p,'#ff4967',130)}
    p.hit=1.9+run.help*.6;
 }
 function damage(m,n){
   if(m===scene.boss){SkyDragon.strike(scene,run,n);return}
   if(m.hp<=0)return;
   m.hp-=n;m.flash=.10;
   if(m.hp>0)return;
   if(m.frozen>0)IslePowers.thaw(scene,m);
   ring(m,'#fffacd',51);
   if(!scene.boss){
      const count=m.elite?8:1;
      if(m.elite){run.wardens++;run.wardenIn=40;run.warden=null;sfx('win');ring(m,'#ffeb66',207)}
      for(let j=0;j<count;j++)scene.gems.push({...polar(m,TAU*j/count,m.elite?72:0),t:0});
   }
   if(scene.sound<=0){sfx('pop');scene.sound=.22}
 }
 function fireball(o,angle,speed,r){
   scene.bad.push({...point(o.x,o.y),angle,speed,r,age:0});
 }
 function enemyStep(dt){
   const p=scene,n=team().length-1;
   if((p.spawn-=dt)<=0){
     const rate=p.boss?[5.6,4,3.2,2.9,2.7][n]:Math.max(.43,1.25/(1+n*.21+Math.min(run.level-1,24)*.06));
     const count=p.boss?1:2+roll(3);
      for(let j=0;j<count;j++)spawn();
      p.spawn=rate*(.78+Math.random()*.42)/(!p.boss&&n>0?1.35:1);
   }
   if(!p.boss){
      p.foes=p.foes.filter(m=>m.elite||dist(m,p)<1540);
      if(!p.foes.some(m=>m.elite)&&(run.wardenIn-=dt)<=0)WildHunt.spawn(p,run);
    }
   for(let i=0;i<p.foes.length;i++){
      const m=p.foes[i];
      m.flash-=dt;m.slow-=dt;
      if(m.frozen>0){
        m.frozen=Math.max(0,m.frozen-dt);
        if(!m.frozen)IslePowers.thaw(p,m);
        continue;
      }
      if(m.root>0){m.root=Math.max(0,m.root-dt);continue}
      const speed=m.speed*(m.slow>0 ? .20 : 1)*(1-run.help*.14);
      if(m.elite)WildHunt.step(m,p,dt,{hurt,fireball,ring,approach,turn});
      else if(m.kind==='mage'&&dist(m,p)<550){
        if((m.fire-=dt)<=0){fireball(m,turn(m,p),174,20);m.fire=3.75}
      }else approach(m,p,speed*dt);
      for(let j=0;j<i;j++){
         const u=p.foes[j],gap=dist(m,u),min=m.r+u.r;
         if(gap<min&&gap>.1){
            const radius=(min-gap)*.22/gap;
            m.x+=(m.x-u.x)*radius;m.y+=(m.y-u.y)*radius;
         }
      }
      if(!m.elite&&dist(m,p)<m.r+32){
        hurt();const a=turn(p,m);Object.assign(m,polar(p,a,198));m.slow=.44;
      }
   }
   for(const b of p.bad){
      b.x+=dt*Math.cos(b.angle)*b.speed;b.y+=dt*Math.sin(b.angle)*b.speed;b.age+=dt;
      if(dist(b,p)<b.r+23){b.age=11;hurt()}
   }
   p.bad=p.bad.filter(b=>b.age<10&&dist(b,p)<1700);
   if(p.boss)SkyDragon.tick(p,run,dt,{hurt,fireball,ring,spawn});
 }
 function targets(){
    const live=scene.foes.filter(m=>m.hp>0);
    if(scene.boss)live.push(scene.boss);
    return live;
 }
 function cast(id,unit){
   const p=scene,[a,b]=run.ranks[id],lead=id===run.order[0],all=targets();
   // More levels always add power. Limit simultaneous projectiles and effect
   // sizes so a long exploration stays readable and smooth on a touch screen.
   const l=Math.min(5,a),r=Math.min(5,b);
   if(!all.length)return;
   all.sort((a,b)=>dist(a,p)-dist(b,p));
   const rate=(lead ? .76 : 1)*[1,.96,.92,.88,.88][team().length-1];
   const n={elsa:2+l,asuka:2+l,ana:2+l,saber:1,lan:1+l}[id];
   p.attack[id]=({elsa:1.08,asuka:1.52,ana:1.01,saber:.91,lan:1.35}[id])*rate;
   if(id==='lan'&&r&&p.t>=(p.tideAt||0)){
      p.tideAt=p.t+6-.44*r;
      for(const m of p.foes)if(!m.frozen&&dist(m,p)<380+28*r)IslePowers.push(p,m,75+15*r);
      ring(p,'#42c4ff',380+28*r,.64);
    }
   if(p.sound<=0){p.sound=.29;sfx('bolt')}
   for(let j=0;j<n;j++){
      const to=p.boss&&j===0?p.boss:all[j%all.length];
      const kind={elsa:'lance',asuka:'rocket',ana:'rose',saber:'sword',lan:'moon'}[id];
      const speed={elsa:685,asuka:579,ana:571,saber:744,lan:784}[id];
      let damage=({elsa:3.8,asuka:5.15,ana:2.65,saber:7.1,lan:5.15}[id])*(lead?1.27:1)*(1+.065*(l+r)+.12*Math.sqrt(a-l+b-r));
      // A lone healer has no damage dealer to support against two full bars.
      if(id==='ana'&&team().length===1&&to===p.boss)damage*=2.1;
      const start=point(unit.x,unit.y-14);
      const angle=turn(start,to);
      const bend=j-(n-1)/2;
      const ob={...start,id,kind,to,origin:start,angle,side:bend,damage,speed,age:0,size:46};
      if(id==='asuka'){ob.x-=40;ob.y-=50;ob.size=56}
      if(id==='saber')ob.size=73;
      if(id==='lan'){
         ob.bossScale=1/(1+.57*l);ob.size=73+r*18;ob.reach=clamp(dist(unit,to)+150,448,1610);ob.hits=new Set();ob.time=ob.reach/1150;
      }
      p.shots.push(ob);
   }
 }
 function swingSwords(dt){
    const p=scene,[count,block]=run.ranks.saber;
    const num=2+Math.min(6,count);p.parry-=dt;
    p.swords=[];
    for(let i=0;i<num;i++){
       const a=p.t*2.39+TAU*i/num,blade=polar(p,a,151);
       p.swords.push({...blade,a});
       for(const m of p.foes){
          if(dist(blade,m)<m.r+44&&(m.cut||0)<p.t){
            m.cut=p.t+.36;damage(m,7+Math.min(count,8));
          }
       }
       for(const b of p.bad)if(p.parry<=0&&b.age<10&&dist(b,blade)<b.r+44){
          b.age=10;p.parry=.46;ring(blade,'#ffd750',49);
        }
    }
    if(block&&(p.barrier-=dt)<0){
       run.shield=Math.max(1,run.shield);p.barrier=15-1.45*Math.min(5,block);
    }
 }
 function attack(dt){
    const p=scene;
    for(const id of team()){
       if(id==='saber')swingSwords(dt);
       if(id==='ana'&&(p.heal-=dt)<=0){
          if(run.hp<MAX){run.hp++;sfx('heart');ring(p,'#6dffb2',212);fly('berry',p.x-p.cam.x,p.y-p.cam.y,314,71)}
          p.heal=11-.9*Math.min(5,run.ranks.ana[1]);
       }
       if((p.attack[id]-=dt)<=0)cast(id,p.spirits[id]);
    }
    IslePowers.step(p,run,dt,damage);
    const foesNow=targets();
    for(const b of p.shots){
       b.age+=dt;
       const r=Math.min(5,run.ranks[b.id][1]);
       if(b.kind==='rose'&&b.age<.48){
          const origin=p.spirits.ana;
          b.angle=b.age*7+TAU*b.side/(2+Math.min(5,run.ranks.ana[0]));
          Object.assign(b,polar(origin,b.angle,91));continue;
       }
       if(b.kind==='moon'){
          const u=b.age/b.time;
          if(u>=2){b.done=true;continue}
          if(u>=1&&!b.back){b.back=true;b.hits.clear()}
          const w=u<1?u:2-u,arc=(98+b.side*115)*Math.sin(Math.PI*u);
          const home=p.spirits.lan;
          const base=u<1?b.origin:point(home.x*(1-w)+b.origin.x*w,home.y*(1-w)+b.origin.y*w);
          let pos=polar(base,b.angle,b.reach*w);
          pos=polar(pos,b.angle+Math.PI/2,arc);
          b.x=pos.x;b.y=pos.y;
          for(const m of foesNow)if(!b.hits.has(m)&&dist(m,b)<m.r+b.size*.61+16*r){
             b.hits.add(m);
             // Multiple blades can cross the same large dragon in both directions.
             damage(m,(b.damage+r*1.2)*(m===p.boss?b.bossScale:1));
          }
          continue;
       }
       if(b.age>3.9||!foesNow.length){b.done=true;continue}
       if(b.to.hp<=0)b.to=foesNow.find(m=>m===p.boss||m.hp>0);
       if(!b.to){b.done=true;continue}
       b.angle=turn(b,b.to)+b.side*1.02*Math.max(0,1-3*b.age);
       const step=b.speed*dt;
       if(dist(b,b.to)<=step+b.to.r+5){
          b.done=true;damage(b.to,b.damage);
          const radius=b.kind==='rocket'?114+r*49:b.kind==='lance'?71+r*44:0;
          if(radius){
             ring(b.to,Team.color(b.id),radius);
             for(const m of p.foes)if(dist(m,b.to)<radius+m.r){
                if(b.kind==='lance')m.slow=1.45+.57*r;
                if(m!==b.to)damage(m,b.damage*.72);
             }
          }
       }else Object.assign(b,polar(b,b.angle,step));
    }
    p.shots=p.shots.filter(m=>!m.done);
    p.foes=p.foes.filter(m=>m.hp>0);
 }
 function collect(dt){
    const p=scene;
    if(run.charge<cooldown){
      run.charge=Math.min(cooldown,run.charge+dt);
      if(run.charge>=cooldown-1e-8){run.charge=cooldown;say('Pick a hero for a special move!')}
    }
    if(p.boss)return;
    for(const g of p.gems){
       g.t+=dt;
       if(g.t<.27)continue;
       if((g.t>6||dist(g,p)<295)&&approach(g,p,dt*790)<60){
          run.stars++;run.total++;
          g.got=true;ring(p,'#fff990',75,.27);sfx('step');
       }
    }
    p.gems=p.gems.filter(g=>!g.got);
 }
 function tick(now){
    const p=scene;
    if(!p||p.mode==='won'||p.mode==='menu')return;
    const dt=p.last?clamp((now-p.last)/1000,0,.074):0;
    p.last=now;frame=requestAnimationFrame(tick);
    if(p.mode!=='active'||modal.firstChild||document.hidden||!dt)return;
    if(!p.boss&&p.t<5&&p.t+dt>=5&&run.level===1){p.cue=2.5;p.text='Collect the stars!';say(p.text)}
    if(p.boss&&run.shift>0){
      run.shift=Math.max(0,run.shift-dt);
      pen=null;stay();p.moving=false;
      if(!run.shift){p.hit=1.4;save()}
      hud();render();return;
    }
    p.t+=dt;p.hit-=dt;p.flash-=dt;p.sound-=dt;p.cue-=dt;
    if(pen?.drag)pointPlayer(p,pen.x,pen.y);
    p.moving=approach(p,point(p.tx,p.ty),391*dt)>4;
    if(!p.boss){
      run.explored=Math.min(600,run.explored+dt);
      island.update(p,run,dt);
    }
    formation(dt);enemyStep(dt);attack(dt);collect(dt);
    if(p.boss&&run.shift>0)save();
    p.fx=p.fx.filter(f=>(f.time-=dt)>0);
    hud();render();
    if(p.boss&&run.life<=0)return victory();
    if(run.hp<=0)return lose();
    if(!p.boss){
       if(encounter())return;
       if(run.stars>=needed()){
          run.stars-=needed();run.draft=pick(team());run.joined=false;
          return showUpgrade();
       }
    }
    if((p.dtSave-=dt)<0){save();p.dtSave=1.2}
 }
 function circle(x,y,r,fill,border,width=4){
   const c=scene.ctx;c.beginPath();c.arc(x,y,r,0,TAU);
   if(fill){c.fillStyle=fill;c.fill()}
   if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
 }
 function sprite(kind,x,y,w,a=0,mirror=false){
    const img=art[kind],c=scene.ctx;
    if(!img?.naturalWidth)return;
    c.save();c.translate(x,y);if(mirror)c.scale(-1,1);
    if(a)c.rotate(a);
    c.drawImage(img,-w/2,-w/2,w,w);c.restore();
 }
 function stroke(x,y,end,w,color){
   const c=scene.ctx;c.beginPath();c.moveTo(x,y);c.lineTo(end.x,end.y);
   c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke();
 }
 function shadow(p,w,dy){
    const c=scene.ctx;c.beginPath();c.ellipse(p.x,p.y+dy,w*.36,w*.12,0,0,TAU);
    c.fillStyle='#18205542';c.fill();
 }
 function render(){
    const p=scene,c=p.ctx,t=p.t;
    c.clearRect(0,0,1600,1000);
    c.save();c.translate(-p.cam.x,-p.cam.y);
    const sway=data.reduced?0:1;
    if(p.moving){
      c.setLineDash([4,21]);stroke(p.x,p.y+28,point(p.tx,p.ty+28),6,'#ffffffb8');c.setLineDash([]);
      circle(p.tx,p.ty+28,29,'#e6fffe52','#fffeda',6);
      circle(p.tx,p.ty+28,10,'#fff5ad');
    }
    for(const g of p.gems){
       circle(g.x,g.y,27,'#ffec815c');sprite('star',g.x,g.y,44,.19*Math.sin(t*6)*sway);
    }
    if(p.boss)SkyDragon.draw(p,run,{circle,sprite,stroke,shadow,polar});
    for(const m of p.foes){
       shadow(m,m.w,m.w*.39);
       if(m.slow>0)circle(m.x,m.y,m.r+13,'#b9faff99','#e2ffff',4);
       sprite(m.kind,m.x,m.y+(m.frozen?0:sway*4*Math.sin(t*4+m.phase)),m.w,0,m.x>p.x);
       if(m.elite)WildHunt.draw(p,m,{circle,sprite,stroke});
       if(m.frozen>0||m.root>0)IsleArt.seal(p,m,{circle,sprite,stroke});
       if(m.flash>0)sprite('sparkle',m.x-9,m.y,45);
       if(!m.elite&&m.hp<m.max){
          stroke(m.x-27,m.y-m.r-7,point(m.x+27,m.y-m.r-7),10,'#41274c');
          stroke(m.x-27,m.y-m.r-7,point(m.x-27+54*m.hp/m.max,m.y-m.r-7),6,'#a0ffbd');
       }
    }
    const centerY=p.y+37;
    c.save();c.translate(p.x,centerY);c.scale(1,.48);
    circle(0,0,81,'#33ddff63','#fff',7);circle(0,0,91,null,'#ffda44',5);c.restore();
    if(p.hit>0||run.shield||p.protect>0)circle(p.x,p.y-22,98,'#97eefe2a',run.shield?'#ffea88':'#8cffff',6);
    if(p.swords){
       circle(p.x,p.y,151,null,'#fffba571',3);
       for(const s of p.swords)sprite('sword',s.x,s.y,81,s.a+Math.PI/2);
    }
    IsleArt.effects(p,{circle,sprite,stroke});
    for(const e of p.fx){
       c.globalAlpha=e.time/e.d;circle(e.x,e.y,e.r*(1-e.time/e.d),e.color+'48',e.color,7);c.globalAlpha=1;
    }
    for(const a of p.shots){
       const dir=a.angle+Math.PI/2;
       stroke(a.x,a.y,polar(a,a.angle+Math.PI,37),10,Team.color(a.id)+'9a');
       sprite(a.kind,a.x,a.y,a.size,a.kind==='moon'||a.kind==='rose'?a.age*8:dir);
    }
    for(const b of p.bad){
       circle(b.x,b.y,b.r+2,'#ff315a72','#fff78d',3);
       sprite('fire',b.x,b.y,b.r*2.16,b.angle+Math.PI/2);
    }
    c.restore();
 }
 window.addEventListener('pagehide',save);
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&scene?.mode==='active')pause()});
 return {start,stop,reset,act,hasSave};
})();
