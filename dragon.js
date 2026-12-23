'use strict';
window.Dragon=(()=>{
 const KEY=saveKey('snowbell/isle/1'),TAU=2*Math.PI,MAX=6,OLD_BOSS=2100;
 const island=SnowIsland;
 const V=window.SkillBook.values,C=V.common,potionLife=60;
 const ult={elsa:'Chill',asuka:'Blast',ana:'Heal',saber:'Shield',lan:'Guard'};
 const {icons,hearts,pic,preload}=IsleArt;
 function upgradeText(id,i,rank){
   if(!i){
     const n=BattleSkills.count(id,rank);
     if(id==='elsa')return n+' arrows · Ice '+Number(BattleSkills.arrowTime(rank).toFixed(2))+'s';
     if(id==='lan')return Math.min(n,V.lan.min)+'–'+n+' rays · '+BattleSkills.bounces(rank)+' hops';
     if(id==='saber')return n+' blades · R '+BattleSkills.orbitRadius(rank);
     return n+' '+({saber:'blades',elsa:'arrows',asuka:'rockets',ana:'flowers'})[id]+' · ATK ↑';
   }
   if(id==='saber')return BattleSkills.wardLimit(rank)+' × Shield';
   const cd=IslePowers.secondary(id,rank);
   return ({elsa:'Freeze '+IslePowers.frostTime(rank)+'s',asuka:rank+1>=V.asuka.unlock?'Group bite · R '+IslePowers.biteRadius:'Faster bites',lan:'Pull '+IslePowers.moonTime(rank)+'s',
      ana:'Heal · '+cd+'s'})[id];
 }

 const descriptions={elsa:['More ice arrows!','Freeze them all!'],asuka:['More rockets!','Unit zero two, fire!'],
   ana:['More petals!','Heal faster!'],saber:['More swords!','A magic shield!'],lan:['Moonlight!','Full Moon!']};

 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const point=(x,y)=>({x,y}),clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
 const roll=n=>Math.floor(Math.random()*n),pick=a=>a[roll(a.length)];
 let run=null,scene=null,frame=0,pen=null,cache=null,loaded=false;
 const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 const interlude=r=>!r.life&&(r.myth||r.bar===3);
 function validTransition(r){
   if(!r.shift)return true;
   if(!r.maxLife)return false;
   if(!r.life)return interlude(r)||r.shift>1.5;
   return !r.myth&&r.shift<=1.5&&r.bar>1&&r.life===r.maxLife;
 }
 const levelOf=r=>1+r.party.reduce((n,id)=>n+IslePowers.level(r,id)-1,0);
 const needed=id=>BattleSkills.xpCost(IslePowers.level(run,id));
 // The front of the queue owns the next star. Batch pickups and old shared
 // balances follow exactly the same turns as individual pickups.
 function dealStars(r,count){
   const n=r.turns.length,each=Math.floor(count/n),extra=count%n;
   if(each)for(const id of r.turns)r.stars[id]+=each;
   for(let i=0;i<extra;i++){
     const id=r.turns.shift();
     r.stars[id]++;r.turns.push(id);
   }
 }
 function nextUpgrade(){
   let best,left=Infinity;
   for(const id of run.turns){
     const gap=needed(id)-run.stars[id];
     if(gap<=0)return id;
     if(gap<left){left=gap;best=id}
   }
   return best;
 }
 const portionOf=id=>BattleSkills.ultimate(V[id].ult,IslePowers.level(run,id));
 const capped=id=>run.ranks[id].every(n=>n===BattleSkills.MAX_RANK);
 const team=()=>run.party;
 const onMap=(x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=island.box.left&&x<=island.box.right&&y>=island.box.top&&y<=island.box.bottom;
 function fresh(order,party=[order[0]]){
   return {v:10,bonus:{},ward:null,explored:0,elapsed:0,wardenIn:16,wardens:0,spawned:0,elites:[],rescued:[],rooms:{},room:null,order,party,hp:MAX,charge:0,shield:0,help:0,total:0,level:1,
     stars:Object.fromEntries(party.map(id=>[id,0])),turns:party.slice(),
     ranks:Object.fromEntries(order.map(id=>[id,[0,0]])),phase:'play',draft:null,joined:false,
     x:island.spawn.x,y:island.spawn.y,avoid:-1,nav:-1,battle:false,life:0,maxLife:0,shift:0,
     baseLife:0,bar:1,cleared:false,myth:false,seals:0,crowns:0,gems:[]};
 }
 // Preserve old wave saves. Only resume an existing dragon fight if combat
 // had already begun. A complete team no longer starts the fight by itself.
 function convert(p){
   const r=fresh(p.order);
   r.party=r.order.slice(0,p.stage+1);r.ranks=p.ranks;r.phase=p.phase;
   r.hp=p.hp;r.help=p.help;r.shield=p.shield;r.charge=p.charge;
   r.level=levelOf(r);r.total=[0,9,22,39,60][p.stage]+p.stars;
   r.stars=p.stars;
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
      new Set(p.order).size!==5||!p.order.every(Team.valid)||!Number.isFinite(p.hp)||p.hp<0||p.hp>MAX||
      !valid(p.shield,30)||!valid(p.help,2)||!Number.isFinite(p.charge)||p.charge<0||p.charge>(p.v>=5?900:p.v===4?25:100)||
      !p.order.every(id=>Array.isArray(p.ranks?.[id])&&p.ranks[id].length===2&&
        p.ranks[id].every(n=>valid(n,Number.MAX_SAFE_INTEGER))))return null;
   const legacy=[1,2,3].includes(p.v),prior=p.v===4;
   if(p.v===1){
     if(!valid(p.stage,4)||!valid(p.stars,[9,13,17,21,0][p.stage])||!valid(p.life,OLD_BOSS)||
        p.stage===4&&p.phase==='meet')return null;
     p=convert(p);
   }
   if(p.v===2||p.v===3)island.migrate(p);
   if(legacy){SkyDragon.upgrade(p);p.charge*=C.charge/100;p.reborn=false}
   if(prior)p.charge=p.charge*C.charge/25;
   if(legacy||prior){
     p.v=5;
     if(p.warden)p.elites=[{...p.warden,type:p.warden.kind}];
     delete p.warden;
     if(p.phase==='meet')p.phase='palace';
   }
   if(p.v<8)p.reborn=!!(p.maxLife&&p.reborn);
   if(p.v===5){
     if(p.reborn)SkyDragon.rebirth(p);
     p.v=6;
   }
   if(p.v===6){
     SkyDragon.upgradeSix(p);
     for(const group of [p.elites,p.arena?.elites,...Object.values(p.rooms||{}).map(a=>a?.elites)]){
       if(!Array.isArray(group))continue;
       for(const m of group)if(WildHunt.valid(m)){
         m.hp*=2;m.max*=2;
         if(Number.isFinite(m.fire))m.fire/=WildHunt.frequency(m.tier);
       }
     }
     if(Number.isFinite(p.arena?.fire))p.arena.fire/=p.reborn?4.8:p.fury?3.6:2.5;
     p.v=7;
   }
   if(p.v===7)SkyDragon.upgradeSeven(p);
   if(p.v===8)SkyDragon.upgradeEight(p);
   // Old ranks above eight remain hero levels, with no extra projectiles.
   p.bonus=Object.fromEntries(p.order.map(id=>{
     let bonus=valid(p.bonus?.[id],Number.MAX_SAFE_INTEGER)?p.bonus[id]:0;
     p.ranks[id]=p.ranks[id].map(n=>{bonus+=n-BattleSkills.rank(n);return BattleSkills.rank(n)});
     return [id,bonus];
   }));
   p.charge=Math.min(p.charge,C.charge);p.shield=Math.min(p.shield,V.saber.cap);
   const previousWard=p.ward;
   p.ward=p.party?.includes?.('saber')?BattleSkills.restoreWard(p.ranks.saber[1],previousWard):null;
   if(p.shield&&p.party?.includes?.('saber')&&!p.retryShield){
     p.ward=BattleSkills.addLayers(p.ward,p.shield);p.shield=0;
   }
   p.wardenIn=Number.isFinite(p.wardenIn)?clamp(p.wardenIn,0,42):22;
   p.wardens=valid(p.wardens,1e6)?p.wardens:0;
   p.spawned=valid(p.spawned,1e6)?p.spawned:p.wardens;
   p.elapsed=Number.isFinite(p.elapsed)?clamp(p.elapsed,0,1200):clamp(p.explored||0,0,600);
   p.elites=Array.isArray(p.elites)?p.elites.filter(WildHunt.valid).slice(0,3):[];
   p.rooms=p.rooms&&typeof p.rooms==='object'&&!Array.isArray(p.rooms)?p.rooms:{};
   p.room=Team.valid(p.room)?p.room:null;
   p.rescued=Array.isArray(p.rescued)?p.rescued.filter(Team.valid):[];
   p.shift=Number.isFinite(p.shift)?clamp(p.shift,0,3):0;
   p.explored=Number.isFinite(p.explored)?clamp(p.explored,0,600):0;
   if(!Array.isArray(p.party)||p.party[0]!==p.order[0]||
      !p.party.every(Team.valid)||new Set(p.party).size!==p.party.length)return null;
   if(p.v===9&&valid(p.stars,Number.MAX_SAFE_INTEGER)){
     const balance=p.stars;
     p.stars=Object.fromEntries(p.party.map(id=>[id,0]));p.turns=p.party.slice();
     dealStars(p,balance);p.v=10;
   }
   if(p.v!==10||!Array.isArray(p.turns)||p.turns.length!==p.party.length||
      !p.party.every(id=>p.turns.includes(id)&&valid(p.stars?.[id],Number.MAX_SAFE_INTEGER))||
      !valid(p.total,Number.MAX_SAFE_INTEGER)||!valid(p.crowns,Number.MAX_SAFE_INTEGER)||
      !onMap(p.x,p.y)||!['play','gate','palace','meet','choice','retry','portals','ritual','farewell','gift','won'].includes(p.phase)||
      !valid(p.seals,4)||typeof p.myth!=='boolean'||!valid(p.bar,3)||!p.bar||
      p.myth&&(!p.cleared||p.room||['palace','meet','gate','portals'].includes(p.phase))||
      p.phase==='portals'&&(!p.cleared||p.battle||!island.near(p,island.gate))||
      p.phase==='farewell'&&(!p.myth||!p.battle||p.life||p.shift||p.seals===4&&p.bar!==3)||
      ['ritual','gift','won'].includes(p.phase)&&(!p.myth||p.seals!==4||p.battle||!island.near(p,4))||
      !valid(p.maxLife,SkyDragon.maximum)||!Number.isFinite(p.life)||p.life<0||p.life>p.maxLife||typeof p.battle!=='boolean'||
      !SkyDragon.reconcile(p)||
      !validTransition(p)||
      p.battle&&(!p.maxLife||!island.near(p,p.myth?p.seals:island.gate))||
      p.phase==='gate'&&(!island.near(p,island.gate)||p.battle)||
      p.room&&(p.battle||p.party.includes(p.room)||p.rescued.includes(p.room)||!['play','retry'].includes(p.phase)||
        !island.near(p,p.order.indexOf(p.room)-1))||
      ['meet','palace'].includes(p.phase)&&(p.battle||p.party.includes(p.draft)||!Team.valid(p.draft)||
          !island.near(p,p.order.indexOf(p.draft)-1))||
      p.phase==='choice'&&!p.party.includes(p.draft))return null;
   // A defeated dragon in an older save can predate the three-bar system.
   if(p.battle&&!p.myth&&!p.life&&!p.shift&&p.bar<3){
     p.bar=3;p.maxLife=SkyDragon.capacity(p,3);
   }
   if(p.phase==='meet'&&!p.rescued.includes(p.draft))p.phase='palace';
   for(const key of ['clocks','second']){
     const times=p[key];
     p[key]=Object.fromEntries(p.party.filter(id=>Number.isFinite(times?.[id])).map(id=>[id,clamp(times[id],0,
       key==='clocks'?IslePowers.period(id):IslePowers.secondary(id,p.ranks[id][1]))]));
   }
   if(previousWard&&!p.ward&&p.party.includes('saber'))p.second.saber=BattleSkills.WARD_CD;
   p.orbit=p.party.includes('saber')&&Number.isFinite(p.orbit?.left)&&Number.isFinite(p.orbit.angle)?
       {left:clamp(p.orbit.left,-160,BattleSkills.ORBIT),angle:p.orbit.angle%TAU}:null;
   p.level=levelOf(p);
   if(!Number.isSafeInteger(p.level))return null;
   if(!valid(p.nav,4)||!island.available(p,p.nav))p.nav=-1;
   if(!valid(p.avoid,4))p.avoid=-1;
   if(!Array.isArray(p.gems)||p.gems.length>512||p.gems.some(g=>!g||!Number.isFinite(g.x)||
      !Number.isFinite(g.y)||!Number.isFinite(g.t)))p.gems=[];
   if(!p.hp&&!(p.battle&&interlude(p)))p.phase='retry';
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
 function checkpoint(){
   cache={...run};
   SnowSave.write(KEY,cache);
 }
 function save(){
   if(!run||!scene||!scene.foes||['menu','won','finale','portals','ritual','gift'].includes(scene.mode))return;
   const p=scene;
   const elites=p.foes.filter(m=>m.elite&&m.hp>0).map(WildHunt.record);
   const gems=p.gems.map(g=>({x:g.x,y:g.y,t:g.t,potion:!!g.potion,heal:!!g.heal}));
   const surface=p.iceTrail.map(({x,y,age,radius})=>({x,y,age,radius}));
   const wave=p.magic.find(e=>e.kind==='ripple');
   const pulse=wave?{area:wave.area,x:wave.x,y:wave.y,t:wave.t,damage:wave.damage,
      eliteHits:p.foes.filter(m=>m.elite&&m.hp>0).map(m=>wave.seen.has(m)),dragonHit:wave.seen.has(p.boss)}:null;
   const storm=p.magic.find(e=>e.kind==='snow');
   const snow=storm?{left:storm.life-storm.t,dragonInside:storm.inside.has(p.boss),
      touched:p.foes.filter(m=>m.elite&&m.hp>0).map(m=>storm.inside.has(m))}:null;
   const record={surface,pulse,snow,ailments:p.boss&&BattleSkills.ailments(p.boss),fallout:BattleSkills.fallout(p),x:p.x,y:p.y,t:p.t,flight:p.flight,fire:p.fire,pattern:p.pattern,
      elites,gems,wardenIn:p.wardenIn,spawn:p.spawn,cleared:!!p.room&&p.guardian?.hp<=0};
   if(p.boss){
     if(run.myth||interlude(run))record.target={x:p.boss.x,y:p.boss.y};
     if(run.myth){
       if(p.control)record.control={...p.control};
       record.anaCycle=p.anaCycle;
       // Never resume a dangerous cast without showing its full warning.
       if(p.warnings.some(w=>!w.fired&&!w.combo&&(p.boss.channel||w.kind==='eyes'))){
         record.pattern=Math.max(0,p.pattern-1);record.fire=.38;
       }
     }
     run.arena=record;
   }
   else if(p.room)run.rooms[p.room]=record;
   else{
      run.x=p.x;run.y=p.y;run.nav=p.nav;run.wardenIn=p.wardenIn;
      run.elites=elites;run.gems=gems;run.surface=surface;run.pulse=pulse;run.snow=snow;run.fallout=record.fallout;
   }
   checkpoint();
 }
 function stop(){
    save();cancelAnimationFrame(frame);scene?.endVideo?.();SnowSummon.stop();audio.dragon(0);scene=null;run=null;pen=null;
 }
 function start(){
    if(!SnowJourney.unlocked()||screen!=='dragon')return;
    preload();bg('haven');
    const p=read(),myth=p?.myth;
    audio.dragon(1,myth?'mountain':null);
    scene={mode:'menu'};
    if(window.dragonLab){
      paint(DragonLab.panel(p,false));DragonLab.mount();return;
    }
    let html=at('',0,0,1600,1000,'di-sunset')+orb('map','Worlds',35,29,98,'map',true)+orb('settings','Settings',1465,29,98,'gear')+
      txt(myth?'Black Myth':'Dragon Isle',450,44,700,116,74,'banner')+
      (myth?at('',889,132,670,670,'bm-menu di-dragon bob'):
        at('<img alt="The sky dragon" src="art/dragon.png">',889,132,670,677,'di-dragon bob'))+
      Team.actor(Team.leader(),258,880,534,'enter princess')+
      at('',433,233,485,464,'di-panel')+
      txt(myth?(p.seals<4?'Seal '+(p.seals+1)+' of 4':'Sun Wukong'):'Explore the island!',447,256,454,74,42,'di-text')+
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
    if(!myth&&(!navigator.userActivation||navigator.userActivation.hasBeenActive))say('Explore the island!');
 }
 function begin(restart){
    const hero=Team.leader();
    run=(!restart&&read())||fresh([hero,...Team.deal(hero)]);
    setup();save();
 }
 function destination(i){
    if(scene.boss||scene.room)return;
    if(!island.available(run,i)){
      if(run.myth){
         scene.cue=1.6;scene.text=run.seals===4?'Follow the star':i<run.seals?'Seal collected':'Find seal '+(run.seals+1)+' first';
         sfx('tap');
      }
      return;
    }
    const goal=island.sites(run)[i];
    scene.nav=i;scene.tx=goal.x;scene.ty=goal.y;scene.cue=0;if(run.avoid===i)run.avoid=-1;
    sfx('tap');
    if(i===island.gate&&!run.myth&&!run.cleared)say('The dragon lives in the castle!');
    else say('Follow the map!');
 }
 function pointPlayer(p,x,y){
    const q=p.boss||p.room?{x:clamp(x,112,1488),y:clamp(y,242,778)}:island.inside(x+p.cam.x,y+p.cam.y);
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
      else if(!scene.boss&&!scene.room&&e.type==='pointerup'&&scene.mode==='active'){
         // Tap any visible part of a guest or the tall castle to walk to its feet.
         const x=pen.x+scene.cam.x,y=pen.y+scene.cam.y;
         const i=island.sites(run).findIndex((q,i)=>island.available(run,i)&&
           Math.abs(q.x-x)<(i===island.gate?213:run.myth?170:114)&&q.y-y<(i===island.gate?405:run.myth?300:180)&&y-q.y<128);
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
   if(run.phase==='portals'||run.phase==='gate'&&run.cleared&&!run.maxLife)return portals();
   if(run.phase==='ritual')return ritual();
   if(run.phase==='farewell')return farewell();
   if(run.phase==='gift'||run.phase==='won')return gift();
   const boss=run.battle,room=run.room,fixed=!!(boss||room);
   const arena=boss?run.arena:room?run.rooms[room]:null;
   const x=fixed?(Number.isFinite(arena?.x)?clamp(arena.x,112,1488):391):run.x;
   const y=fixed?(Number.isFinite(arena?.y)?clamp(arena.y,242,778):505):run.y;
   const nav=!fixed&&valid(run.nav,4)?run.nav:-1;
   scene={mode:'active',myth:run.myth,x,y,tx:island.sites(run)[nav]?.x??x,ty:island.sites(run)[nav]?.y??y,nav,
     cam:{x:0,y:0},t:Number.isFinite(arena?.t)?arena.t:0,last:0,dtSave:0,foes:[],shots:[],bad:[],
     room,wardenIn:fixed?(Number.isFinite(arena?.wardenIn)?clamp(arena.wardenIn,0,30):13):run.wardenIn,
     gems:(fixed?(Array.isArray(arena?.gems)?arena.gems.filter(g=>g&&Number.isFinite(g.t)&&
       Number.isFinite(g.x)&&Number.isFinite(g.y)).slice(0,512):[]):run.gems).map(g=>({...g})),fx:[],warnings:[],
     moving:false,flash:0,attack:{},spirits:{},spawn:Number.isFinite(arena?.spawn)?clamp(arena.spawn,0,8):room?3:.65,hit:2,
     flight:Number.isFinite(arena?.flight)?arena.flight:0,
     fire:Number.isFinite(arena?.fire)?clamp(arena.fire,0,run.myth?4.42:3.35):2.3/SkyDragon.frequency(run),pattern:valid(arena?.pattern,1e6)?arena.pattern:0,
     boss:boss?{x:1251,y:460,r:run.myth?97:138,kind:'dragon',flash:0}:null,
     cue:run.myth?0:boss?3.6:2.7,text:boss?(run.bar===2?'Ice Dragon':'Watch out for fire!'):room?'Rescue '+Team.name(room)+'!':'Tap to move',parry:0,sound:0,teamNodes:[],hud:''};
   if(run.myth){
     MythArt.preload();
     if(boss)MythFight.init(scene,run,arena);
   }else if(boss&&interlude(run)&&Number.isFinite(arena?.target?.x)&&Number.isFinite(arena.target.y)){
     scene.boss.x=clamp(arena.target.x,0,1600);scene.boss.y=clamp(arena.target.y,0,1000);
   }
   IslePowers.init(scene,run);
   const elites=fixed?(Array.isArray(arena?.elites)?arena.elites.filter(WildHunt.valid).slice(0,3):[]):run.elites;
   if(room){
     if(arena?.cleared)return clearRoom();
     scene.guardian=WildHunt.spawn(scene,run,elites[0],WildHunt.guardFor[room]);
   }else for(const m of elites)WildHunt.spawn(scene,run,m);
   const ground=fixed?arena:run;
   if(team().includes('elsa')&&Array.isArray(ground?.surface)){
     scene.iceTrail=ground.surface.filter(q=>q&&[q.x,q.y,q.age,q.radius].every(Number.isFinite)&&
       q.age>=0&&q.age<V.elsa.linger+1&&q.radius>0&&q.radius<=4000).slice(-440).map(q=>({...q}));
   }
   if(team().includes('asuka'))BattleSkills.restoreFallout(scene,ground?.fallout);
   if(scene.boss)BattleSkills.restoreAilments(scene.boss,arena?.ailments);
   const snow=ground?.snow;
   if(team().includes('elsa')&&Number.isFinite(snow?.left)&&snow.left>0){
     const b=run.ranks.elsa[1],left=Math.min(BattleSkills.frostTime(b),snow.left);
     const e=BattleSkills.blizzard(scene,scene,b,IslePowers.level(run,'elsa'),left);
     scene.foes.forEach((m,i)=>{if(snow.touched?.[i])e.inside.add(m)});
     if(scene.boss&&snow.dragonInside)e.inside.add(scene.boss);
   }
   const pulse=ground?.pulse;
   if(team().includes('saber')&&pulse&&[pulse.x,pulse.y,pulse.t,pulse.damage].every(Number.isFinite)&&
      pulse.t>=0&&pulse.t<BattleSkills.WAVE_TIME&&pulse.damage>=0&&pulse.damage<=BattleSkills.maxRipple){
     const seen=new Set(scene.foes.filter((m,i)=>pulse.eliteHits?.[i]));
     if(pulse.dragonHit&&scene.boss)seen.add(scene.boss);
     const area=[pulse.area?.x,pulse.area?.y].every(Number.isFinite)?pulse.area:
        fixed?{x:0,y:0}:{x:pulse.x-800,y:pulse.y-500};
     BattleSkills.shockwave(scene,pulse,pulse.damage,pulse.t,area,seen);
   }
   paint((room?Palace.hall(room):boss?(run.myth?'<div class="bm-court"></div>':''):'<div id="di-land"></div>')+
     '<canvas id="di-stage" width="2560" height="1600"></canvas><div id="di-team"></div>'+
     (fixed?'':'<div id="di-markers"></div><div id="di-mini"></div>')+
     '<div id="di-hud"></div><div id="di-dialog"></div>');
   const c=$('#di-stage');scene.ctx=SnowDisplay.canvas(c);
   controls(c);
   if(!fixed)island.mount(scene,run);
   squad();
   const storm=scene.magic.find(e=>e.kind==='snow');
   if(storm)Object.assign(storm,scene.spirits.elsa);
   hud();audio.dragon(boss?2:1,run.myth?mountainTheme():null);
   if(boss&&interlude(run))return finishBattle();
   if(run.myth){
     if(boss&&run.seals===4&&!arena&&run.phase==='play'){
       scene.reveal=2.1;
       $('#di-dialog').innerHTML='<div class="bm-reveal">'+txt('Sun Wukong',150,703,1300,120,91,'bm-title')+'</div>';
     }
   }
   if(run.phase==='choice')showUpgrade();
   else if(run.phase==='retry')lose();
   else if(run.phase==='meet')meet(run.draft);
   else if(run.phase==='palace')palace(run.draft);
   else if(run.phase==='gate')gate();
   else if(!run.myth&&!run.shift)say(boss?'Here comes the dragon!':room?"Let's help our friends!":'Explore the island!');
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
     const unit=p.spirits[id],dest=!i?p:p.boss||p.room?
       point(clamp(p.x+offsets[i][0],59,1541),clamp(p.y+offsets[i][1],196,810)):
       point(p.x+offsets[i][0],p.y+offsets[i][1]);
     const follow=i&&dt?Math.min(1,dt*8):1;
     unit.x+=(dest.x-unit.x)*follow;unit.y+=(dest.y-unit.y)*follow;
     const el=p.teamNodes[i];
     const pos=id==='lan'&&p.dancer?p.dancer:unit;
     el.style.transform=`translate3d(${pos.x-p.cam.x}px,${pos.y-p.cam.y+(data.reduced||!p.moving?0:-Math.abs(Math.sin(p.t*10+i))*10)}px,0)`;
     el.style.zIndex=String(Math.round(pos.y));
     if(!i)el.style.opacity=p.flash>0?'.58':'1';
   });
 }
 const meter=n=>'<span class="di-bar"><i style="width:'+clamp(n,0,100)+'%"></i></span>';
 function canCast(p){
   return p.mode==='active'&&!p.reveal&&p.control?.type!=='Frozen'&&run.charge>=C.charge&&(!p.boss||!run.shift)&&
     (p.boss||p.foes.some(m=>m.hp>0)||run.hp<MAX&&team().includes('ana'));
 }
 function dock(){
   const p=scene,wrap=$('#di-dock'),ranks=team().map(id=>IslePowers.level(run,id));
   const key=team().join()+ranks.join()+!!p.boss;
   if(key!==p.dockKey){
     p.dockKey=key;p.dockStatus=null;
     wrap.innerHTML='<div class="di-clock"><strong></strong><div class="di-bar"><i></i></div></div>'+
       repeat(5,i=>{
         const id=team()[i];
         if(!id)return '<div class="di-seat dim">'+icon('lock')+'</div>';
         const portion=Number((portionOf(id)*(p.room?C.guardian:1)).toFixed(2));
         const label=ult[id],tip=Team.name(id)+' · '+label+(p.room||p.boss?' · '+portion+'%':'');
         return '<button data-k="d-ult-'+id+'" aria-label="'+tip+'" class="di-seat">'+Team.face(id)+
          '<i class="pc-timer"></i><span class="pc-level"></span><b>'+ranks[i]+'</b><small>'+(p.room||p.boss?portion+'% ': '')+label+'</small></button>';
       });
     p.coolNodes=Array.from(wrap.querySelectorAll('button'),(b,i)=>({id:team()[i],ring:b.querySelector('i.pc-timer'),text:b.querySelector('.pc-level')}));
     p.dockBar=wrap.querySelector('.di-bar i');p.dockLabel=wrap.querySelector('strong');
   }
   const ready=!!canCast(p),time=Math.ceil(C.charge-run.charge);
   for(const node of p.coolNodes){
      const id=node.id,repair=id==='asuka'&&run.second[id]>0;
      const left=Math.ceil(run.clocks[id]||0),label=repair?'↻'+Math.ceil(run.second[id]):left||'✦';
      if(node.label===label&&node.left===left)continue;
      node.label=label;node.left=left;
      node.ring.style.setProperty('--time',100*(1-left/IslePowers.period(id))+'%');
      node.text.textContent=label;node.text.className='pc-level'+(repair?' rebuilding':left?'':' lit');
   }
   const status=time+'-'+ready+'-'+p.mode;
   if(p.dockStatus===status)return;
   p.dockStatus=status;
   p.dockBar.style.width=100*(C.charge-time)/C.charge+'%';
   p.dockLabel.textContent=ready?'Pick one!':time?'Ult · '+Math.floor(time/60)+':'+String(time%60).padStart(2,'0'):'Charged';
   wrap.classList.toggle('ready',ready);
   for(const button of wrap.querySelectorAll('button'))button.disabled=!ready;
 }
 function unleash(id){
   const p=scene;
   if(!team().includes(id)||!canCast(p))return;
   const finish=()=>{
     if(scene!==p||p.mode!=='casting')return;
     if(p.boss&&interlude(run))return finishBattle();
     if(p.room&&p.guardian.hp<=0)return clearRoom();
     p.mode='active';p.last=0;hud();render();
   };
   if(!SnowSummon.play(id,null,finish,finish))return;
   // Commit at selection so a skipped animation or reload cannot repeat the cast.
   p.mode='casting';pen=null;run.charge=0;p.hit=2.5;p.bad=[];p.call=null;
   p.warnings=run.myth?p.warnings.filter(w=>w.kind==='eyes'):[];
   for(const foe of p.foes){
     if(foe.guardian){
       damage(foe,foe.max*portionOf(id)*C.guardian/100);
       foe.mark=null;foe.fire=Math.max(foe.fire,1.4);
     }else damage(foe,foe.hp);
   }
   p.foes=p.foes.filter(m=>m.hp>0);p.spawn=1.6;
   if(p.boss){
      damage(p.boss,Math.floor(run.maxLife*portionOf(id)/100));p.fire=Math.max(p.fire,1.4);
      if(run.myth){
        p.boss.action=null;p.boss.lift=0;p.boss.pose=0;
        p.boss.form=p.boss.channel=null;
        if(id==='lan')p.control=null;
      }
   }
   if(id==='ana'){
      run.hp=Math.min(MAX,run.hp+V.ana.hearts);
      const lv=IslePowers.level(run,id);
      for(const m of p.foes)BattleSkills.poison(m,lv);
      if(p.boss&&!run.shift)BattleSkills.poison(p.boss,lv);
   }
   if(id==='saber')run.ward=BattleSkills.addLayers(run.ward,V.saber.layers);
   if(id==='lan')p.protect=Math.max(V.lan.protect,p.protect);
   if(id==='elsa'&&(!p.boss||!run.shift)){p.chill=p.boss?V.elsa.slowTime*(1-IslePowers.resist(p.boss)):0;p.spawn=V.elsa.spawn}
   hud();save();
   if(!p.boss||!interlude(run))render();
 }
 function hud(){
    const n=team().length,enemy=!!scene.boss,guardian=scene.guardian;
    const sage=enemy&&run.myth&&run.seals===4;
    const hero=enemy||guardian?null:nextUpgrade();
    const progress=guardian?Math.max(0,guardian.hp/guardian.max):enemy?run.life/run.maxLife:Math.min(1,run.stars[hero]/needed(hero));
    if(!$('#di-status')){
      const home=window.dragonLab?
        btn('d-lab','调整等级','调级',18,24,101,92,'lab-open')+btn('d-lab-ready','技能就绪','技能就绪',25,135,142,58,'lab-open lab-now'):
        orb('map','Worlds',25,24,92,'map',true);
      $('#di-hud').innerHTML=home+orb('settings','Settings',1478,24,92,'gear')+
        btn('d-pause','Pause',svg(rect(24,17,19,66,7,'white')+rect(57,17,19,66,7,'white')),1356,24,92,92,'di-pause')+
        '<div id="di-status"></div>'+'<div id="di-dock" class="di-panel" style="left:'+(enemy||guardian?235:420)+'px"></div>';
    }
    dock();
    if(sage)MythArt.status(scene,run);
    const gain=scene.potionTime>0?scene.potionGain:0;
    const remaining=BattleSkills.wardLeft(run.ward);
    const rage=Math.ceil(run.rage||0);
    const asuka=scene.teamNodes[team().indexOf('asuka')];
    if(asuka)asuka.classList.toggle('berserk',!!rage);
    const immune=IslePowers.invulnerable(scene,run);
    const sig=[rage,Math.ceil(run.hp*50),scene.exposed,scene.promotion?.text,run.shield,remaining,immune,gain,scene.call?.map(c=>c.name).join('|'),run.bar,run.shift>0,n,run.level,hero,run.stars[hero],Math.ceil(progress*100),scene.cue>0,scene.text].join();
    if(scene.hud===sig)return;scene.hud=sig;
    const callLeft=scene.exposed?446:window.dragonLab?184:64,callRight=rage?1218:1536;
    const title=guardian?'Guard '+guardian.tier+' / 4':!enemy?'Team Lv. '+run.level:run.myth?
      (SkyDragon.single(run)?island.lords[run.seals]:['','I','II','III'][run.bar]+' · Wukong'):
      ['','I · Dragon','II · Ice Dragon','III · Fury'][run.bar];
    const status=enemy&&run.bar>1?(run.myth?' bm-sage':run.bar===2?' di-ice':' di-fury'):'';
    const reveal=run.bar===2?'II · Ice Dragon   ×2 HP':'III · Fury   ×4 HP';
    const amount=enemy||guardian?Math.ceil(progress*100)+'%':run.stars[hero]+' / '+needed(hero);
    $('#di-status').innerHTML=
      at(repeat(MAX,i=>BattleSkills.heartIcon(run.hp,i,svg(hearts)))+(remaining?'<span class="di-ward">'+pic('shield')+'<b>'+remaining+'</b></span>':run.shield||immune?'<span>'+pic('shield')+'</span>':''),135,26,392,87,'di-hearts di-panel')+
      at('<strong>'+title+'</strong>'+(hero?Team.face(hero):'')+meter(progress*100)+'<b>'+(hero?icon('star'):'')+amount+'</b>',549,26,776,87,'di-panel di-progress '+(enemy||guardian?'di-danger'+status:''))+
      (run.myth&&!enemy?txt(island.objective(run),32,window.dragonLab?212:143,387,57,28,'bm-caption active'):'')+
      (rage?txt('RAGE · '+rage+'s',1234,127,260,56,32,'rage-clock'):'')+
      (scene.exposed?txt('☢  −'+V.asuka.player+'% / s',235,122,194,55,29,'di-dose'):'')+
      (scene.promotion?at(pic(scene.promotion.icon)+'<span>'+scene.promotion.text+'</span>',440,204,720,78,'di-promotion enter'):'')+
      (gain?txt(gain===true?'Full!':'+'+gain+'s',724,723,152,60,36,'di-potion-gain'):'')+
      (enemy&&run.shift>0?(!run.myth&&run.life>0?txt(reveal,270,196,840,108,56,'di-phase enter'+status):''):
       scene.call&&!(sage&&run.bar===3)?at(scene.call.map(({color,name})=>'<span class="center di-call enter" style="--call:'+color+'">'+name+'</span>').join(''),
         callLeft,129,callRight-callLeft,62,'di-casts'+(scene.call.length>2||callRight-callLeft<900?' many':'')):
       scene.cue>0&&(guardian||enemy||scene.y-scene.cam.y>480)?txt(scene.text,526,guardian?265:enemy?132:289,548,69,35,'banner di-cue'):'');
 }
 // Every modal suspends movement, attacks and collection. Navigation resumes after a level-up.
 function panel(body){
   pen=null;$('#di-dialog').innerHTML='<div class="di-modal">'+body+'</div>';
 }
 function resume(){
   scene.mode='active';run.phase='play';scene.hit=2;scene.hud='';scene.cue=0;
   scene.reveal=0;
   $('#di-dialog').innerHTML='';hud();save();
 }
 function stay(){
   scene.tx=scene.x;scene.ty=scene.y;scene.nav=-1;
 }
 function palace(id){
   if(run.rescued.includes(id))return meet(id);
   stay();run.draft=id;run.phase=scene.mode='palace';save();
   const guard=WildHunt.types[WildHunt.guardFor[id]][1];
   panel(at('',273,109,1054,770,'di-panel')+
     txt(Palace.name(id),356,155,888,93,67,'di-text')+
     at(Palace.front(id),314,282,454,454)+
     txt('Rescue '+Team.name(id),782,273,490,99,57,'di-text')+
     txt('Defeat '+guard,772,371,512,63,37,'pc-guard')+
     txt('Guard '+WildHunt.stage(run)+' / 4  ·  HP ×'+WildHunt.factor(WildHunt.stage(run)),782,439,490,54,32,'di-text')+
     big('d-enter',run.rooms[id]?'Continue':'Enter',1022,515,362,115,'play')+
     big('d-later','Later',1022,682,293,92,'undo','alt'));
   say("Let's help our friends!");
 }
 function enterRoom(){
   const id=run.draft;
   if(!Team.valid(id)||run.rescued.includes(id)||team().includes(id)||!island.near(scene,run.order.indexOf(id)-1))return;
   save();run.room=id;run.phase='play';run.help=0;run.nav=-1;run.draft=null;
   setup();save();
 }
 // Arena coordinates are local. Leave unclaimed rewards around the world exit
 // before discarding the room, without restarting the lifetime of a potion.
 function returnDrops(){
   for(const [j,g] of scene.gems.entries()){
     const q=polar(run,TAU*j/9,96);
     run.gems.push({...island.inside(q.x,q.y),potion:!!g.potion,heal:!!g.heal,t:g.t});
   }
 }
 function clearRoom(){
   const id=run.room;
   if(!id||run.rescued.includes(id))return;
   run.rescued.push(id);
   returnDrops();
   delete run.rooms[id];run.room=null;run.draft=id;run.phase='meet';run.nav=-1;run.hp=Math.max(1,run.hp);
   setup();save();
 }
 function meet(id){
   stay();run.phase='meet';scene.mode='meet';run.draft=id;save();
   panel(at('',365,119,870,764,'di-panel')+
      txt('Friend rescued!',446,162,706,104,69,'di-text')+
      Team.actor(id,608,764,473,'enter')+
      txt(Team.name(id),783,292,373,98,69,'di-text')+
      txt(IslePowers.names[id],763,397,412,83,43,'di-text')+
      big('d-join','Join us!',966,527,368,108,'star')+
      big('d-later','Later',966,671,296,92,'undo','alt'));
   SnowMusic.feature(id,5.2);say(Team.greet(id));sfx('win');
 }
 function gate(){
   if(run.cleared&&!run.maxLife){stay();save();return portals()}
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
    for(const i of island.sites(run).keys()){
       // Cross the north road without interrupting an explicit trip to another palace.
       if(p.nav>=0&&p.nav!==i)continue;
       if(i===run.avoid||!island.available(run,i)||!island.near(p,i))continue;
       if(run.myth){
         stay();save();
         if(i===4&&!run.maxLife)ritual();
         else enterMythBattle();
       }else if(i===island.gate)gate();else palace(run.order[i+1]);
       return true;
    }
    return false;
 }
 function fight(){
   // This is the only transition into a new boss fight. A map shortcut,
   // elapsed time, XP or a full party can never trigger it.
   if(scene.mode!=='gate'||run.battle||!island.near(scene,island.gate))return;
   save();run.battle=true;run.phase='play';run.help=0;
   if(!run.maxLife)SkyDragon.start(run);
   setup();save();
 }
 function backToIsland(){
   if(scene.mode==='won'){
     Object.assign(run,run.isleState||island.places[4],{myth:false,seals:0,isleState:null});
   }else save();
   run.avoid=run.myth?run.seals:run.room?run.order.indexOf(run.room)-1:island.gate;
   run.battle=false;run.room=null;run.phase='play';run.nav=-1;
   if(!run.hp)run.hp=MAX;
   setup();save();
 }
 function showUpgrade(){
    const id=run.draft;
    if(run.ranks[id].includes(BattleSkills.MAX_RANK)){
       const i=run.ranks[id].findIndex(n=>n<BattleSkills.MAX_RANK);
       let text,icon;
       if(capped(id)){
          run.bonus[id]=(run.bonus[id]||0)+1;
          refreshWard(id);
          text='Lv. '+IslePowers.level(run,id)+' · ATK ↑';icon=icons[id][0];
       }else{
          upgradeSkill(id,i);
          text=Team.skills(id)[i]+' · Lv. '+(run.ranks[id][i]+1)+(capped(id)?' MAX':' ↑');icon=icons[id][i];
       }
       run.level=levelOf(run);run.draft=null;run.joined=false;run.phase='play';scene.cue=0;
       scene.mode='active';$('#di-dialog').innerHTML='';
       const last=scene.promotion;
       scene.promotion={text:Team.name(id)+' · '+text,icon,time:2.15};
       if(last?.time>1.5)scene.promotion={...last,next:scene.promotion};
       ring(scene,'#fff7a0',140);sfx('upgrade');hud();save();
       return;
    }
    scene.mode='choice';run.phase='choice';scene.preview=false;save();
    const next=IslePowers.level(run,id)+1;
    let body=txt('Choose a power',450,52,700,104,60,'banner')+
     txt(IslePowers.names[id]+'  ·  '+(next>=BattleSkills.TALENT_MAX?'15 MAX':'Lv. '+next),497,169,606,68,39,'banner')+
     Team.actor(id,300,805,512,'enter')+txt(Team.name(id)+' · Lv. '+next,113,830,374,85,40,'banner');
    Team.skills(id).forEach((name,i)=>{
      const kind=icons[id][i];
      const lv=run.ranks[id][i]+1,tip=upgradeText(id,i,lv);
      const dots='<div class="di-ranks">'+repeat(8,j=>'<i class="'+(j<lv?'filled':j===lv?'next':'')+'"></i>')+'</div>';
      const card=btn('d-pick'+i,name,at(pic(kind),92,35,206,206,'sh')+
        txt(name,0,245,390,82,46,'panel-title')+
        txt(tip,0,317,390,66,33,'')+
        at(dots,51,397,288,19)+
        txt('Lv. '+lv+' → '+(lv+1),50,455,290,73,37,'banner'),555+478*i,265,408,590,'plaque di-card enter','--tint:'+Team.color(id));
      body+=card+orb('d-hear'+i,'Hear '+name,865+478*i,274,92,'hear',true);
    });
    panel(body);say(run.joined?'Join us!':'Level up!');
    const p=scene,level=run.level;
    const waiting=()=>p===scene&&p.mode==='choice'&&run.level===level&&!p.preview&&!modal.firstChild;
    later(1120,()=>{if(waiting())say('Choose a power.')});
    if(level===1)later(2750,()=>{if(waiting())say('Tap a power to hear it.')});
 }
 function recruit(){
    const id=run.draft;
    if(!Team.valid(id)||team().includes(id)||!run.rescued.includes(id)||!island.near(scene,run.order.indexOf(id)-1))return;
    run.party.push(id);run.hp=Math.min(MAX,run.hp+2);run.help=0;run.joined=true;
    run.stars[id]=0;run.turns.unshift(id);
    IslePowers.join(run,id);squad();island.mount(scene,run);hud();render();showUpgrade();
 }
 function refreshWard(id){
    if(id!=='saber'||!run.ward)return;
    run.ward=BattleSkills.restoreWard(run.ranks.saber[1],run.ward);
    if(!run.ward)run.second.saber=BattleSkills.WARD_CD;
 }
 function upgradeSkill(id,i){
    run.ranks[id][i]++;run.level=levelOf(run);
    refreshWard(id);
    if(i===1&&id!=='asuka')run.second[id]=Math.min(run.second[id]??Infinity,IslePowers.secondary(id,run.ranks[id][1]));
 }
 function choose(i){
    const id=run.draft;
    if(i!==0&&i!==1||!team().includes(id)||run.ranks[id][i]>=BattleSkills.MAX_RANK)return;
    upgradeSkill(id,i);
    sfx('upgrade');run.joined=false;run.draft=null;resume();
    say(id==='lan'?Team.skills(id)[i]+'!':Team.cheer(id));sparkle(scene.x-scene.cam.x,scene.y-scene.cam.y,16);
 }
 function pause(){
   scene.mode='paused';save();audio.stopVoice();
   const group=team(),combat=scene.boss||scene.room;
   const h=402+group.length*97,y=(1000-h)/2;
   const timer=t=>t>0?Math.ceil(t)+'s':'Ready';
   const rows=group.map(id=>{
      const [a,b]=run.ranks[id],lv=IslePowers.level(run,id);
      const status=id==='asuka'&&run.rage?'Rage '+Math.ceil(run.rage)+'s':id==='asuka'&&scene.machine?'Active':id==='saber'&&run.ward?
        BattleSkills.wardLeft(run.ward)+' × Shield':timer(run.second[id]);
      const passive=id==='elsa'?'Ice −'+Math.round(BattleSkills.frostSlow(lv)*100)+'%':
        id==='ana'?'Poison '+Number((BattleSkills.poisonRate(lv)*100).toFixed(1))+'%':
        id==='lan'?Number(IslePowers.danceTime(lv).toFixed(1))+'s dance':id==='saber'?'Width '+Math.round(2*IslePowers.beamWidth(lv)):'Blast '+Math.round(IslePowers.blastRange(lv));
      const skill=n=>n===BattleSkills.MAX_RANK?'8 MAX':'Lv. '+(n+1);
      return '<div class="di-line" style="--tint:'+Team.color(id)+'">'+
        '<span>'+Team.face(id)+'</span><div>'+Team.name(id)+'<small>Lv. '+lv+'</small></div>'+
        '<div class="di-xp">'+run.stars[id]+' / '+needed(id)+'</div>'+
        '<div>'+Team.skills(id)[0]+'<small>'+skill(a)+'</small></div>'+
        '<div>'+Team.skills(id)[1]+'<small>'+skill(b)+' · '+status+'</small></div>'+
        '<div>'+IslePowers.names[id]+'<small>'+timer(run.clocks[id])+' · '+passive+'</small></div></div>';
   }).join('');
   panel(at('',156,y,1288,h,'di-panel')+txt('Paused',550,y+20,500,80,64,'di-text')+
     at('<div class="di-line di-head"><i></i><div>Hero</div><div>Stars</div><div>Attack</div><div>Skill</div><div>Talent</div></div>'+rows,
        204,y+110,1192,65+group.length*97,'di-list')+
     txt('Team Lv. '+run.level+'     ·     Next star → '+Team.name(run.turns[0]),300,y+h-220,1000,65,36,'di-text')+
     big('d-resume','Resume',combat?1173:998,y+h-140,366,103)+
     big('map',window.dragonLab?'调级':'Worlds',combat?427:602,y+h-140,331,103,'map','alt')+
     (combat?big('d-explore','Explore',791,y+h-140,331,103,'undo','alt'):''));
 }
 function lose(){
    scene.mode='retry';run.phase='retry';save();
    panel(at('',296,219,1008,572,'di-panel')+
      txt('Try again?',423,255,754,98,69,'di-text')+
      txt('Keep your team or start a new run.',346,362,908,69,38,'di-text')+
      big('d-retry','Try again',1004,467,374,109,'play')+big('d-fresh','New run',583,467,358,109,'replay','alt home-choice')+
      (scene.boss||scene.room?big('d-explore','Explore',800,629,325,89,'undo','alt'):orb('map','Worlds',742,614,116,'map',true)));
    say("Let's try again.");
 }
 function portals(){
   cancelAnimationFrame(frame);pen=null;
   run.phase='portals';run.nav=-1;checkpoint();
   scene={mode:'portals'};audio.dragon(0);SnowMusic.theme(Team.leader());
   const door=(key,side,label,hint,x)=>btn(key,label,
     '<span class="bm-view"></span><span class="bm-host"></span><strong>'+label+'</strong><small>'+hint+'</small>',x,197,529,634,'bm-door '+side);
   paint('<section class="bm-portals">'+txt('The castle gates are open',210,44,1180,110,70,'bm-title')+
     door('d-exit','west','Dragon Isle','←   Castle exit',220)+
     door('d-next','east','Black Myth','Enter the mountain   →',851)+
     at(team().map(id=>Team.face(id)).join('')+'<b>Lv. '+run.level+'</b>',350,863,900,92,'bm-party')+'</section>');
 }
 function enterMountain(sage=false){
   // World coordinates, clouds, loot and damage zones belong to a single map.
   // All heroes, ranks, bonus levels, charge and cooldowns stay on the same run.
   run.isleState=Object.fromEntries(['x','y','gems','elites','surface','pulse','snow','fallout','spawned','wardenIn']
     .map(k=>[k,run[k]]));
   Object.assign(run,{myth:true,seals:sage?4:0,phase:'play',nav:-1,avoid:-1,battle:false,arena:null,
     gems:[],elites:[],surface:[],pulse:null,snow:null,fallout:[],spawned:0,help:0,bar:1,
     x:island.width/2,y:island.height/2+365});
   if(sage){Object.assign(run,island.shrines[4]);return ritual()}
   setup();save();
 }
 function ritual(){
   cancelAnimationFrame(frame);pen=null;run.phase='ritual';checkpoint();
   audio.stopVoice();audio.dragon(0);SnowMusic.silence();MythArt.preload();
   const p=scene={mode:'ritual'};
   paint('<section class="bm-film"><video playsinline poster="art/myth/throne.png" aria-label="Sun Wukong"></video>'+
      big('d-play-film','Play',800,709,304,101)+
      btn('d-skip','Skip film','Skip »',1353,44,199,77,'bm-skip')+'</section>');
   const video=$('.bm-film video'),play=keyEl('d-play-film');
   video.volume=data.mute?0:data.vol.music;
   play.hidden=true;
   let closed=false,playing=false;
   p.endVideo=()=>{
      closed=true;video.onended=video.onerror=null;
      video.pause();video.removeAttribute('src');video.load();
   };
   p.complete=()=>{
      if(scene!==p||closed)return;
      p.endVideo();enterMythBattle();
   };
   p.play=()=>{
      if(closed||document.hidden)return;
      play.hidden=true;
      video.play().catch(()=>{
         if(!closed&&!document.hidden)play.hidden=false;
      });
   };
   p.visibility=()=>{
      if(document.hidden){playing=!video.paused;video.pause()}
      else if(playing)p.play();
      else play.hidden=false;
   };
   video.onended=p.complete;
   video.onerror=()=>{play.hidden=true;keyEl('d-skip').textContent='Continue »'};
   video.src='art/myth/ritual.mp4';p.play();
 }
 function enterMythBattle(){
   if(!run.myth||!island.near(run,run.seals))return;
   run.battle=true;run.phase='play';run.help=0;run.nav=-1;
   if(!run.maxLife)SkyDragon.start(run);
   setup();save();
 }
 function mountainTheme(){
   return run.battle&&run.seals===4?'wukong':run.battle&&run.seals===3?'lingji':'mountain';
 }
 function finishBattle(){
   const p=scene;
   cancelAnimationFrame(frame);pen=null;p.mode='hold';
   run.shift||=3;
   stay();p.moving=false;p.flash=0;p.dancer=null;p.control=null;
   p.potionTime=0;p.exposed=false;p.call=p.promotion=null;
   formation(0);hud();
   MythArt.interlude(p,run);
   save();frame=requestAnimationFrame(tick);
 }
 function leaveBattle(){
   run.phase='play';run.battle=false;run.hp=MAX;run.arena=null;run.life=run.maxLife=run.shift=0;
   run.bar=1;run.help=0;run.avoid=run.myth?run.seals:island.gate;run.nav=-1;
 }
 function victory(){
   cancelAnimationFrame(frame);pen=null;audio.dragon(0);sfx('win');
   returnDrops();
   if(run.myth){
     // Bank drops once, but keep the encounter open until the player answers.
     run.arena=null;run.phase='farewell';checkpoint();return farewell();
   }
   leaveBattle();SnowMusic.theme(Team.leader());
   run.cleared=true;run.phase='portals';
   checkpoint();finale();
 }
 function farewell(){
   timerClear();audio.stopVoice();SnowMusic.theme(run.seals===4?'wukong':mountainTheme());
   scene={mode:'farewell'};
   paint(MythArt.farewell(run.seals));
 }
 function accept(){
   if(run.phase==='won')return gift(); // Replay has no rewards.
   leaveBattle();
   if(SkyDragon.single(run)){
     run.seals++;setup();save();
     scene.cue=2.6;scene.text=run.seals===4?'Altar unlocked!':'Seal '+run.seals+' of 4';
     sparkle(scene.x-scene.cam.x,scene.y-scene.cam.y,28);
     return;
   }
   run.crowns++;
   run.giftNotes=SnowJourney.notes().map((n,i)=>n?-1:i).filter(i=>i>=0);
   run.phase='gift';checkpoint();gift();
 }
 function finale(){
   const current=scene;
   scene.mode='finale';pen=null;timerClear();
   const cast=Team.ids.filter(id=>id!==Team.leader()).concat(Team.leader());
   const active=()=>scene===current&&scene.mode==='finale';
   const finish=()=>{if(active())portals()};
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
   paint(at('',0,0,1600,1000,'di-sunset')+'<div id="di-vanish"><img src="art/dragon-fury.png" alt="Sky Dragon"></div>');
   playNext();
 }
 function gift(){
   timerClear();audio.dragon(0);SnowMusic.theme('wukong');
   if(run.phase==='gift'){
     SnowJourney.victory();run.phase='won';checkpoint();
   }
   const current=scene={mode:'won'};
   const missing=run.giftNotes||[],notes=missing.length?missing:[0,1,2,3,4,5,6,7];
   const message=missing.length?'These last notes are yours. Your song is whole!':'Your song is whole. Let it ring across the valley!';
   paint('<section class="bm-gift">'+
     txt('SUN WUKONG',326,491,948,63,38,'bm-credit')+
     txt('“May your song light the way home.”',60,557,1480,86,54,'bm-title')+
     txt(message,80,644,1440,64,40,'bm-quote')+
     repeat(8,i=>at(icon('note'),423+96*i,752-18*Math.sin(i*1.26),76,76,notes.includes(i)?'bm-note':'bm-found',
       'animation-delay:'+(0.4+.19*notes.indexOf(i))+'s'))+
     big('d-replay','Replay',180,69,277,92,'replay','alt')+
     big('map',window.dragonLab?'调级':'Worlds',395,855,339,99,'map','alt')+
     big('d-explore','Explore',800,855,361,99)+big('d-fresh','New run',1205,855,352,99,'replay','alt')+'</section>');
   notes.forEach((i,j)=>later(820+190*j,()=>{if(scene===current)audio.chime([0,1,2,0,2,3,2,0][i])}));
 }
 // Test controls are bound only in the isolated laboratory. They use the
 // same ranks, cooldowns, scenes, damage handlers and saves as a normal run.
 function primeTest(){
   run.charge=C.charge;run.clocks??={};run.second??={};scene.call=null;
   for(const id of team()){
     run.clocks[id]=id==='asuka'?.8:.35;
     run.second[id]=id==='asuka'?0:.12;
     if(scene?.attack)scene.attack[id]=0;
   }
 }
 function labAction(k){
   const m=scene.mode;
   if(k==='d-lab-ready'){
     if(m==='active'&&!run.shift){primeTest();hud();save();sfx('tap')}
     return;
   }
   if(k==='d-lab'||k==='d-fresh'){
     if(m==='lab'){resume();return}
     if(m==='menu'||m==='casting'||m==='finale')return;
     if(m==='active'||m==='paused'){
       save();scene.mode='lab';audio.stopVoice();
       panel(DragonLab.panel(run,true));DragonLab.mount();
     }else{stop();start()}
     return;
   }
   if(m!=='lab'&&m!=='menu')return;
   const action=k.slice('d-lab-'.length);
   if(action==='continue'&&m==='menu'&&hasSave())return begin(false);
   if(action==='cancel'&&m==='lab')return resume();
   if(!['apply','field','dragon','mountain','sage'].includes(action))return DragonLab.edit(action);
   const cfg=DragonLab.read();
   if(action==='apply'){
     if(m!=='lab'||team()[0]!==cfg.party[0]||team().length!==cfg.party.length||team().some(id=>!cfg.party.includes(id)))return;
     run.ranks=cfg.ranks;run.bonus=cfg.bonus;run.level=levelOf(run);
     run.rage=Math.min(run.rage,BattleSkills.rageTime(IslePowers.level(run,'asuka')));
     refreshWard('saber');
     if(cfg.ready){
       // Remove the old level's spells before giving the new build its turn.
       scene.magic=scene.magic.filter(BattleSkills.zone);scene.shots=[];scene.dancer=null;
       scene.protect=0;scene.call=null;scene.swords=[];run.orbit=null;
       primeTest();
     }
     scene.dockKey='';resume();render();return;
   }
   // Only an explicit new field or dragon battle replaces the lab save.
   cancelAnimationFrame(frame);timerClear();
   data.hero=cfg.order[0];data.buddies=cfg.order.slice(1);preferences();
   run=fresh(cfg.order,cfg.party);run.ranks=cfg.ranks;run.bonus=cfg.bonus;
   run.level=levelOf(run);run.rescued=run.party.slice(1);
   if(action==='dragon'){
     Object.assign(run,island.places[island.gate]);
     run.battle=true;SkyDragon.start(run);
   }else if(action==='mountain'||action==='sage'){
     run.cleared=true;Object.assign(run,island.places[4]);
     if(cfg.ready)primeTest();
     return enterMountain(action==='sage');
   }
   if(cfg.ready)primeTest();
   setup();save();
 }
 function act(k){
   if(!scene||!SnowJourney.unlocked())return;
   const m=scene.mode;
   if(m==='hold')return;
   if(window.dragonLab&&(k.startsWith('d-lab')||k==='d-fresh'))return labAction(k);
   if(parentMode&&k==='d-hero'&&m==='menu')return SnowFriends.pick('parent-run');
   if(k==='d-replay'&&m==='won')return farewell();
   if(k==='d-exit'&&m==='portals')return backToIsland();
   if(k==='d-next'&&m==='portals')return enterMountain();
   if(k==='d-skip'&&m==='ritual')return scene.complete();
   if(k==='d-play-film'&&m==='ritual')return scene.play();
   if(k==='d-accept'&&m==='farewell')return accept();
   if(k==='d-begin'&&m==='menu')return begin(false);
   if(k==='d-fresh'&&['menu','retry','won'].includes(m))return parentMode?SnowFriends.pick('parent-run'):begin(true);
   if(k==='d-enter'&&m==='palace')return enterRoom();
   if(k==='d-join'&&m==='meet')return recruit();
   if(k==='d-fight'&&m==='gate')return fight();
   if(k==='d-later'&&['gate','meet','palace'].includes(m)){
      run.avoid=m==='gate'?island.gate:run.order.indexOf(run.draft)-1;
      run.draft=null;stay();return resume();
   }
   if(k==='d-explore'&&(m==='won'||(scene.boss||scene.room)&&['retry','paused'].includes(m)))return backToIsland();
   if(k.startsWith('d-hear')&&m==='choice'){
      scene.preview=true;say(descriptions[run.draft][+k.at(-1)]);return;
   }
   if(k.startsWith('d-pick')&&m==='choice')return choose(+k.at(-1));
   if(k==='d-retry'&&m==='retry'){
      run.hp=MAX;run.shield=1;run.retryShield=true;run.help=Math.min(2,run.help+1);run.phase='play';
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
 const foes={spark:[99,76],wing:[163,82],guard:[78,109],mage:[84,96]};
 function spawn(reinforcement){
    const p=scene;
    if(p.foes.length>=(p.boss?26:p.room?5:57))return;
    const n=p.boss?4:p.room?0:Math.min(3,Math.floor((run.level-1)/3));
    const kind=run.myth?['guard','wing','spark','mage'][run.spawned++%4]:
      reinforcement?'guard':pick([['spark','spark','wing'],['spark','wing','guard','spark'],['mage','wing','spark','guard'],['guard','spark','mage','wing','wing'],['spark','wing']][n]);
    let xy;
    if(reinforcement)xy=point(reinforcement.x,reinforcement.y);
    else if(p.boss||p.room){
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
    const [speed,w]=foes[kind],level=Math.min(30,run.level-1);
    const hp=BattleSkills.mobLife(kind,run,p.boss||p.room);
    p.foes.push({...xy,kind,hp,max:hp,r:w*.38,w,speed:speed+5*n+Math.min(28,level*1.5),
      slow:0,frozen:0,root:0,flash:0,phase:Math.random()*TAU,fire:2+Math.random()});
 }
 function ring(o,color,r,d=.42){
   if(!data.reduced)scene.fx.push({...point(o.x,o.y),color,r,d,time:d});
 }
 function hurt(locked=false){
    const p=scene;
    if((locked!==true&&p.hit>0)||IslePowers.invulnerable(p,run))return;
    const hasSecond=run.ward?.base;
    if(BattleSkills.block(p,run,p)){
      if(!run.ward&&hasSecond)run.second.saber=BattleSkills.WARD_CD;
      sfx(run.ward?'save':'shatter');ring(p,'#ffde65',130);
    }else if(run.shield){run.shield--;sfx('save');ring(p,'#8becff',141)}
    else{run.hp=Math.max(0,run.hp-1);sfx('oops');p.flash=.33;ring(p,'#ff4967',130)}
    p.hit=1.9+run.help*(p.boss?2.35:1.1);
 }
 function damage(m,n,quiet=false){
   if(m===scene.boss){SkyDragon.strike(scene,run,n,quiet===true);return}
   if(m.hp<=0)return;
   m.hp-=n;if(quiet!==true)m.flash=.10;
   if(m.hp>0)return;
   if(m.frozen>0)IslePowers.thaw(scene,m);
   ring(m,'#fffacd',51);
   const p=scene;
   if(m.elite){
      run.wardens++;sfx('win');ring(m,'#ffeb66',207);
   }
   if(!p.boss){
      const count=m.elite?8:1;
      for(let j=0;j<count;j++)p.gems.push({...polar(m,TAU*j/count,m.elite?72:0),t:0});
   }
   if(m.elite||Math.random()<(p.boss ? .2 : .05)){
      const q=p.boss||p.room?point(clamp(m.x,133,1467),clamp(m.y,252,758)):island.inside(m.x,m.y);
      p.gems.push({...q,potion:true,t:0});
   }
   if(!m.elite&&!p.boss&&!p.room&&Math.random()<.03){
     p.gems.push({...island.inside(m.x+40,m.y-22),heal:true,t:0});
   }
   if(scene.sound<=0){sfx('pop');scene.sound=.22}
 }
 function fireball(o,angle,speed,r,{echo:style,seal=null}={}){
   scene.bad.push({...point(o.x,o.y),angle,speed,r,style,seal,age:0});
 }
 function enemyStep(dt){
   const p=scene,n=team().length-1;
   if((p.spawn-=dt)<=0){
     const rate=p.room?5.8:p.boss?[4.8,4.1,3.65,3.2,2.85][n]:
        Math.max(.43,1.25/(1+n*.21+Math.min(run.level-1,24)*.06));
     const count=p.room?1:p.boss?2+(run.bar===2?1:0):2+roll(3);
     for(let j=0;j<count;j++)spawn();
     p.spawn=rate*(.78+Math.random()*.42)/(!p.boss&&!p.room&&n>0?1.35:1);
   }
   if(!p.boss&&!p.room)p.foes=p.foes.filter(m=>m.elite||dist(m,p)<1540);
   if(!run.myth)WildHunt.populate(p,run,dt);
   for(let i=0;i<p.foes.length;i++){
      const m=p.foes[i];
      m.flash-=dt;m.slow-=dt;
      if(m.frozen>0){
        m.frozen=Math.max(0,m.frozen-dt);
        if(!m.frozen)IslePowers.thaw(p,m);
        continue;
      }
      if(m.root>0){m.root=Math.max(0,m.root-dt);continue}
      const speed=m.speed*(m.slow>0 ? .82 : 1)*(1-(m.iceSlow||0))*(1-run.help*.14);
      if(m.elite)WildHunt.step(m,p,dt,{hurt,fireball,ring,approach,turn},run);
      else if(m.kind==='mage'&&dist(m,p)<550){
        if((m.fire-=dt)<=0){fireball(m,turn(m,p),174,20);m.fire=3.75}
      }else approach(m,p,speed*dt);
      for(let j=0;j<i;j++){
         const u=p.foes[j],min=m.r+u.r,dx=m.x-u.x,dy=m.y-u.y;
         if(Math.abs(dx)>=min||Math.abs(dy)>=min)continue;
         const square=dx*dx+dy*dy;
         if(square<min*min&&square>.01){
            const gap=Math.sqrt(square);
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
      if(dist(b,p)<b.r+23){
        if(b.style==='lance')MythFight.afflict(p,run,'Frozen');
        b.age=11;hurt();
      }
   }
   p.bad=p.bad.filter(b=>b.age<10&&dist(b,p)<1700);
   if(p.boss)(run.myth?MythFight:SkyDragon).tick(p,run,dt,{hurt,fireball,ring,spawn});
 }
 function targets(){
    const live=scene.foes.filter(m=>m.hp>0);
    if(scene.boss)live.push(scene.boss);
    return live;
 }
 function attack(dt){
    const p=scene;
    p.parry-=dt;
    p.focusRoses=!!p.boss&&team().length===1;
    for(const id of team()){
       if(p.control?.type==='Frozen')break;
       const a=run.ranks[id][0],lead=id===run.order[0];
       const amount=BattleSkills.power(id,a,IslePowers.level(run,id))*(lead?C.lead/100:1);
       if(id==='saber'){
         const ring=run.orbit??={left:BattleSkills.ORBIT,angle:0};
         if(!BattleSkills.orbit(p,ring,dt,p,a,targets(),amount,damage))continue;
       }
       const raging=id==='asuka'&&run.rage>0;
       p.attack[id]-=raging?BattleSkills.rageRate(run.rage,dt):dt;
       if(p.attack[id]>1e-8)continue;
       const group=targets().sort((a,b)=>dist(a,p)-dist(b,p));
       if(!group.length)continue;
       if(id==='lan'){
         const visible=group.filter(m=>IslePowers.visible(p,m));
         if(!visible.length)continue;
         BattleSkills.light(p,visible,a,amount,damage);
       }else{
         const unit=p.spirits[id];
         BattleSkills.cast(p,id,a,point(unit.x,unit.y-14),group,amount,damage,raging);
       }
       p.attack[id]=BattleSkills.interval[id]*(lead?C.interval/100:1)+(id==='asuka'?Math.max(-.12,p.attack[id]):0);
       if(p.sound<=0){p.sound=.29;sfx('bolt')}
    }
    IslePowers.step(p,run,dt,damage);
    if(p.shots.length)BattleSkills.advance(p,dt,targets(),damage,team().includes('ana')?IslePowers.level(run,'ana'):1);
    p.foes=p.foes.filter(m=>m.hp>0);
 }
 function collect(dt){
    const p=scene;
    const before=run.charge;
    p.potionTime=(p.potionTime||0)-dt;
    // Snap natural charge first so a rounding error cannot spend a potion.
    const add=t=>{run.charge=run.charge+t>=C.charge-1e-8?C.charge:run.charge+t};
    add(dt);
    let bottles=0,stars=0;
    for(const g of p.gems){
       g.t+=dt;
       if(g.t<.27||(g.heal||g.potion)&&g.t>=potionLife||g.potion&&run.charge>=C.charge||g.heal&&run.hp>=MAX)continue;
       const near=g.potion||g.heal?dist(g,p)<234:g.t>6||dist(g,p)<295;
       if(near&&approach(g,p,dt*790)<60){
          g.got=true;
          if(g.heal){
             run.hp=Math.min(MAX,run.hp+1);sfx('heart');ring(p,'#ff6e9c',148);
             p.magic.push({kind:'ward',...point(p.x,p.y),t:0,life:.85,color:'#ff739b'});
          }else if(g.potion){
             add(C.potion);bottles++;
          }else{
             stars++;
             ring(p,'#fff990',75,.27);sfx('step');
          }
       }
    }
    if(stars){dealStars(run,stars);run.total+=stars}
    if(bottles){
       p.potionGain=run.charge===C.charge||bottles*C.potion;
       p.potionTime=1.25;ring(p,'#7dffea',152);sfx('sparkle');
    }
    if(before<C.charge&&run.charge===C.charge)say('Pick a hero for a special move!');
    p.gems=p.gems.filter(g=>!g.got&&(!(g.potion||g.heal)||g.t<potionLife));
 }
 function tick(now){
    const p=scene;
    if(!p||p.mode==='won'||p.mode==='menu')return;
    const elapsed=p.last?Math.max(0,(now-p.last)/1000):0,dt=Math.min(elapsed,.074);
    p.last=now;frame=requestAnimationFrame(tick);
    if(p.mode==='hold'){
      if(document.hidden||modal.firstChild||!elapsed)return;
      if(!SkyDragon.transition(p,run,elapsed))return MythArt.advance(p,run.shift);
      if(!run.life)return victory();
      MythArt.resume(p);
      p.mode='active';formation(0);hud();render();save();
      return;
    }
    if(p.mode!=='active'||modal.firstChild||document.hidden||!dt)return;
    if(p.reveal){
      const panel=$('.bm-reveal');
      p.reveal=Math.max(0,p.reveal-dt);
      if(panel)panel.style.opacity=Math.min(1,p.reveal/.7);
      if(!p.reveal){panel?.remove();hud()}
      return;
    }
    if(!p.boss&&!p.room&&p.t<5&&p.t+dt>=5&&run.level===1){p.cue=2.5;p.text='Collect the stars!';say(p.text)}
    if(p.boss&&run.shift>0){
      if(interlude(run))return finishBattle();
      pen=null;stay();p.moving=false;
      if(SkyDragon.transition(p,run,dt)){formation(0);save()}
      hud();render();return;
    }
    if(p.promotion&&(p.promotion.time-=dt)<=0)p.promotion=p.promotion.next||null;
    p.t+=dt;p.hit-=dt;p.flash-=dt;p.sound-=dt;p.cue-=dt;
    if(pen?.drag)pointPlayer(p,pen.x,pen.y);
    const speed=p.control?MythFight.movement(p):1;
    p.moving=speed>0&&approach(p,point(p.tx,p.ty),391*dt*speed)>4;
    run.elapsed=Math.min(1200,run.elapsed+dt);
    if(!p.boss&&!p.room){
      run.explored=Math.min(600,run.explored+dt);
      island.update(p,run,dt);
    }
    formation(dt);enemyStep(dt);attack(dt);collect(dt);
    if(p.boss&&interlude(run))return finishBattle();
    if(p.boss&&run.shift>0)save();
    p.fx=p.fx.filter(f=>(f.time-=dt)>0);
    hud();render();
    if(p.room&&p.guardian.hp<=0)return clearRoom();
    if(run.hp<=0)return lose();
    if(!p.boss&&!p.room){
       if(encounter())return;
       const id=nextUpgrade(),cost=needed(id);
       if(run.stars[id]>=cost){
          run.stars[id]-=cost;run.draft=id;run.joined=false;
          return showUpgrade();
       }
    }
    if((p.dtSave-=dt)<0){save();p.dtSave=1.2}
 }

 function shadow(p,w,dy){
    const c=scene.ctx;c.beginPath();c.ellipse(p.x,p.y+dy,w*.36,w*.12,0,0,TAU);
    c.fillStyle='#18205542';c.fill();
 }
 function render(){
    const p=scene,c=p.ctx,t=p.t;
    const {circle,sprite,stroke}=p.tools??=IsleArt.tools(c);
    c.clearRect(0,0,1600,1000);
    if(p.dancer)IsleArt.night(p);
    c.save();c.translate(-p.cam.x,-p.cam.y);
    IsleArt.terrain(p);
    const sway=data.reduced?0:1;
    if(p.moving){
      c.setLineDash([4,21]);stroke(p.x,p.y+28,point(p.tx,p.ty+28),6,'#ffffffb8');c.setLineDash([]);
      circle(p.tx,p.ty+28,29,'#e6fffe52','#fffeda',6);
      circle(p.tx,p.ty+28,10,'#fff5ad');
    }
    for(const g of p.gems){
       if(g.potion||g.heal){IsleArt.potion(p,g,{circle,sprite});continue}
       circle(g.x,g.y,27,'#ffec815c');sprite('star',g.x,g.y,44,.19*Math.sin(t*6)*sway);
    }
    const erupting=p.magic.some(e=>e.kind==='bomb'&&e.t<2.8);
    if(p.boss&&!run.myth){
       c.save();c.globalAlpha=SkyDragon.opacity(run);
       if(!erupting)SkyDragon.warnings(p,run,{circle,sprite,stroke,polar});
       SkyDragon.draw(p,run,{circle,sprite,stroke,shadow,polar});
       if(p.boss.frozen>0||p.boss.root>0)IsleArt.seal(p,p.boss,{sprite,stroke});
       c.restore();
    }
    for(const m of p.foes){
       const pad=m.elite?350:m.w;
       if(m.x<p.cam.x-pad||m.y<p.cam.y-pad||m.x>p.cam.x+1600+pad||m.y>p.cam.y+1000+pad)continue;
       shadow(m,m.w,m.w*.39);
       if(m.slow>0)circle(m.x,m.y,m.r+13,'#b9faff99','#e2ffff',4);
       const y=m.y+(m.frozen?0:sway*4*Math.sin(t*4+m.phase));
       if(run.myth)MythArt.spirit(c,m.kind,m.x,y,m.w*1.25,m.x>p.x);
       else sprite(m.kind,m.x,y,m.w,0,m.x>p.x);
       if(m.elite&&!erupting)WildHunt.draw(p,m,{circle,sprite,stroke});
       if(m.frozen>0||m.root>0)IsleArt.seal(p,m,{circle,sprite,stroke});
       if(m.flash>0)sprite('sparkle',m.x-9,m.y,45);
       if(!m.elite&&m.hp<m.max){
          stroke(m.x-27,m.y-m.r-7,point(m.x+27,m.y-m.r-7),10,'#41274c');
          stroke(m.x-27,m.y-m.r-7,point(m.x-27+54*m.hp/m.max,m.y-m.r-7),6,'#a0ffbd');
       }
    }
    const centerY=p.y+37;
    c.save();c.translate(p.x,centerY);c.scale(1,.48);
    const iceLead=run.order[0]==='elsa';
    if(iceLead){
       const shade=c.createRadialGradient(0,0,12,0,0,95);
       shade.addColorStop(0,'#214b9b86');shade.addColorStop(1,'#2a599a00');
       circle(0,0,95,shade);
    }else{
       circle(0,0,81,'#33ddff63','#fff',7);circle(0,0,91,null,'#ffda44',5);
    }
    c.restore();
    if(run.shield||run.ward||IslePowers.invulnerable(p,run)||p.hit>0&&!iceLead){
       const lead=p.dancer&&team()[0]==='lan'?p.dancer:p;
       circle(lead.x,lead.y-22,98,'#97eefe2a',run.shield||run.ward?'#ffea88':'#8cffff',6);
    }else if(p.hit>0){
       const x=p.x,y=p.y-20,glow=c.createRadialGradient(x,y,12,x,y,119);
       glow.addColorStop(0,'#adfaffda');glow.addColorStop(1,'#9eeeff00');
       circle(x,y,119,glow);
       for(let i=0;i<5;i++)sprite('sparkle',x+82*Math.cos(i*2.4),y+73*Math.sin(i*2.4),22+8*sway*Math.sin(t*5+i));
    }
    IsleArt.blades(p,p,{circle,sprite,stroke});
    IsleArt.effects(p,{circle,sprite,stroke});
    if(erupting){
       if(p.boss&&!run.myth)SkyDragon.warnings(p,run,{circle,sprite,stroke,polar});
       for(const m of p.foes)if(m.elite)WildHunt.draw(p,m,{circle,sprite,stroke});
    }
    if(p.boss?.poison>0&&!run.shift)IsleArt.poison(p,p.boss,p.tools);
    for(const m of p.foes)if(m.poison>0&&IslePowers.visible(p,m))IsleArt.poison(p,m,p.tools);
    for(const e of p.fx){
       c.globalAlpha=e.time/e.d;circle(e.x,e.y,e.r*(1-e.time/e.d),e.color+'48',e.color,7);c.globalAlpha=1;
    }
    IsleArt.shots(p,{circle,sprite,stroke});
    // Keep the face, staff and attack markers legible above Unit-02 and
    // allied area spells. The party itself still stands in front of this layer.
    if(p.boss&&run.myth){
       c.save();
       MythArt.warnings(p,run,p.tools);
       MythArt.draw(p,run,{circle,sprite,stroke,shadow});
       if(p.boss.frozen>0||p.boss.root>0)IsleArt.seal(p,p.boss,p.tools);
       c.restore();
    }
    for(const b of p.bad){
       if(b.style||b.seal!=null){MythArt.projectile(p,b);continue}
       if(p.boss&&!run.myth&&run.bar===2){
          circle(b.x,b.y,b.r+2,'#355ffff0','#d5ffff',3);
          sprite('frost',b.x,b.y,b.r*2.16,b.angle);continue;
       }
       circle(b.x,b.y,b.r+2,'#ff315a72','#fff78d',3);
       sprite('fire',b.x,b.y,b.r*2.16,b.angle+Math.PI/2);
    }
    c.restore();
 }
 window.addEventListener('pagehide',save);
 document.addEventListener('visibilitychange',()=>{
    if(scene?.mode==='hold'){
      scene.last=0;
      if(document.hidden)save();
    }
    if(scene?.mode==='ritual')scene.visibility();
    if(document.hidden&&scene?.mode==='active')pause();
 });
 function retune(previous){
   if(!run||!scene||!scene.attack){loaded=false;return}
   if(previous){
     SkyDragon.reconcile(run);
     const changed=key=>!SkillBook.same(previous[key],V.enemy[key]);
     for(const m of scene.foes){
       const arena=scene.boss||scene.room;
       const resize=m.elite?changed(m.lifeKey)||scene.room&&changed('rescue'):
         changed(m.kind)||run.myth&&changed('mountain')||arena&&changed('arena');
       if(!resize)continue;
       const max=m.elite?WildHunt.health(run,m.tier,scene.boss):BattleSkills.mobLife(m.kind,run,arena);
       m.hp=m.hp/m.max*max;m.max=max;
       if(m.elite)m.scale=WildHunt.growth(run);
     }
   }
   run.charge=Math.min(run.charge,C.charge);
   run.shield=Math.min(run.shield,V.saber.cap);
   for(const id of team()){
     run.clocks[id]=Math.min(run.clocks[id],IslePowers.period(id));
     run.second[id]=Math.min(run.second[id],IslePowers.secondary(id,run.ranks[id][1]));
     scene.attack[id]=Math.min(scene.attack[id],V[id].interval*(team()[0]===id?C.interval/100:1));
   }
   refreshWard('saber');
   if(run.orbit)run.orbit.left=Math.min(run.orbit.left,BattleSkills.ORBIT);
   if(run.rage)run.rage=Math.min(run.rage,BattleSkills.rageTime(IslePowers.level(run,'asuka')));
   scene.dockKey='';scene.hud='';
   if($('#di-hud'))hud();
   save();
 }
 return {start,stop,reset,act,hasSave,retune};
})();
