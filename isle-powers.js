'use strict';
// All simulation time is measured in active combat seconds. Visuals never deal damage.
window.IslePowers=(()=>{
 const names={elsa:'Ice Spires',asuka:'Self-Destruct',ana:'Rose Storm',saber:'Excalibur',lan:'Sword Dance'};
 const {values:V,at}=window.SkillBook;
 const {elsa:E,asuka:A,ana:N,saber:B,lan:L,common:C}=V;
 const period=id=>V[id].period;
 const distance2=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2;
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const spot=p=>({x:p.x,y:p.y});
 const alive=p=>p.foes.filter(f=>f.hp>0);
 const inArea=(a,m)=>m.x+m.r>=a.x&&m.x-m.r<=a.x+1600&&m.y+m.r>=a.y&&m.y-m.r<=a.y+1000;
 const visible=(p,m)=>inArea(p.cam,m);
 const targets=(p,area=p.cam)=>[...alive(p),...(p.boss?[p.boss]:[])].filter(m=>inArea(area,m));
 const level=(r,id)=>1+r.ranks[id][0]+r.ranks[id][1]+(r.bonus?.[id]||0);
 const {progress,resist,control,count,frostTime,moonTime}=BattleSkills;
 const danceTime=lv=>at(L.dance,lv);
 // Guard has its own timer. A partner's dance still attacks but cannot protect the lead.
 const invulnerable=(p,r)=>p.protect>0||!!(p.dancer&&r.party[0]==='lan'&&L.immune);
 const windCount=lv=>at(N.winds,lv);
 const windRoot=lv=>at(N.root,lv);
 const windPush=lv=>at(N.push,lv);
 const beamWidth=lv=>at(B.beam,lv)/2;
 const blastRange=lv=>at(A.reach,lv);
 const spikeFreeze=lv=>at(E.spikes,lv);
 const scale=lv=>1+C.scale/100*Math.min(15,lv-1)+C.late/100*Math.sqrt(Math.max(0,lv-16));
 const blast=lv=>A.damage*scale(lv);
 function secondary(id,b){
   if(id==='asuka')return A.rebuild;
   if(id==='saber')return B.second;
   return V[id].second[BattleSkills.rank(b)];
 }
 function join(r,id){
   r.clocks[id]??=period(id);
   r.second[id]??=id==='asuka'?0:secondary(id,r.ranks[id][1]);
 }
 function init(p,r){
   p.magic=[];p.iceTrail=[];p.chill=0;p.protect=0;p.call=null;p.machine=null;p.shatter=0;p.dancer=null;
   r.clocks??={};r.second??={};
   r.rage=r.party.includes('asuka')&&Number.isFinite(r.rage)?clamp(r.rage,0,BattleSkills.rageTime(level(r,'asuka'))):0;
   for(const id of r.party)join(r,id);
   if(r.party.includes('asuka')&&!r.second.asuka)build(p);
 }
 function effect(p,kind,point,life,extra={}){
   const v={kind,...spot(point),life,t:0,...extra};
   p.magic.push(v);return v;
 }
 function announce(p,id,name){
   // Recruitment and older saves can line several casts up on the same frame.
   (p.call??=[]).push({name,color:Team.color(id),time:1.75});
 }
 // Sample in world coordinates. Overlap renews coverage, never damage.
 function iceField(p,r,dt,hit){
   const elsa=p.spirits?.elsa;
   if(!elsa)return;
   const b=r.ranks.elsa[1],radius=BattleSkills.frostReach(b)*E.ratio/100;
   p.iceTrail=p.iceTrail.filter(q=>(q.age+=dt)<E.linger+1);
   const latest=p.iceTrail.at(-1);
   const moved=latest?dist(latest,elsa):0;
   if(!latest||moved>=24||moved>.01&&latest.age>=.10||latest.radius!==radius){
     p.iceTrail.push({...spot(elsa),age:0,radius});
   }else if(moved<=.01)latest.age=0;
   // The exact footprint at the moving hero's feet covers sub-sample movement.
   const lv=level(r,'elsa'),slow=BattleSkills.frostSlow(lv),damage=BattleSkills.mastery(lv);
   for(let i=p.foes.length-1;i>=-1;i--){
     const m=i<0?p.boss:p.foes[i];
     if(!m||m.hp<=0)continue;
     m.iceSlow=0;
     let onIce=distance2(m,elsa)<=(radius+m.r)**2;
     for(let j=p.iceTrail.length-1;!onIce&&j>=0;j--){
       const q=p.iceTrail[j];
       if(q.age>E.linger)break;
       onIce=distance2(m,q)<=(q.radius+m.r)**2;
     }
     if(!onIce)continue;
     m.iceSlow=slow*(1-resist(m));
     const perSecond=m===p.boss?r.maxLife*E.dragon/100:m.max*(m.elite?E.boss:E.mob)/100;
     if(perSecond>0&&dt>0)hit(m,perSecond*dt*damage,true);
   }
 }
 function thaw(p,m){
   if(!data.reduced)effect(p,'ice',m,.46);
   if(p.shatter<=0){sfx('sparkle');p.shatter=.35}
 }
 function push(p,m,length){
   const a=Math.atan2(m.y-p.y,m.x-p.x);
   const box=p.boss||p.room?{left:66,right:1534,top:193,bottom:806}:SnowIsland.box;
   const d=length*(1-resist(m));
   if(m===p.boss){
     m.drift={x:Math.cos(a)*d,y:Math.sin(a)*d};
     m.x+=m.drift.x;m.y+=m.drift.y;
     return;
   }
   m.x=clamp(m.x+Math.cos(a)*d,box.left,box.right);
   m.y=clamp(m.y+Math.sin(a)*d,box.top,box.bottom);
 }
 function beamHits(a,o,m,width){
   const x=m.x-o.x,y=m.y-o.y;
   return x*Math.cos(a)+y*Math.sin(a)>=-m.r&&Math.abs(x*Math.sin(a)-y*Math.cos(a))<=m.r+width;
 }
 function build(p){
   p.machine={...spot(p),lock:null,delay:.25,trail:[],side:1,t:0,alert:false};
   effect(p,'blast',p,.42,{reach:115});
 }
 function keepInView(p,u){
   const x=clamp(u.x-p.cam.x,80,1520);
   u.x=p.cam.x+x;
   u.y=p.cam.y+clamp(u.y-p.cam.y,226,(!p.boss&&!p.room&&x<425)?645:787);
 }
 function chase(p,r,dt,hit){
   return pursue(p,BattleSkills.rank(r.ranks.asuka[1]),r.clocks.asuka,level(r,'asuka'),dt,hit);
 }
 function pursue(p,b,remaining,lv,dt,hit,canBite=()=>true){
   const u=p.machine;
   u.t+=dt;u.delay-=dt;u.alert=remaining<=A.warning;u.reach=blastRange(lv);
   const edible=m=>!m.elite&&m!==p.boss;
   if(u.grab){
     u.grab.t+=dt;
     if(u.grab.t<(u.grab.life||.72)&&!u.alert){keepInView(p,u);return}
     u.grab=null;
   }
   const biteRadius=A.diameter/2,feast=BattleSkills.rank(b)+1>=A.unlock;
   const group=targets(p).filter(m=>u.alert||canBite(m));
   if(!group.length)u.alert=false;
   if(u.alert){
     if(p.boss)u.lock=p.boss;
     else if(!u.lock||!group.includes(u.lock)||!u.aimed){
       u.aimed=true;
       let best=-1;
       for(const m of group){
         let score=0;
         for(const n of group)if(distance2(m,n)<u.reach**2)score+=n.elite?4:1;
         if(score>best){best=score;u.lock=m}
       }
     }
   }else if(!u.lock||!group.includes(u.lock)||feast){
     let best=Infinity;u.lock=null;
     for(const m of group){
       const score=dist(m,u)+(edible(m)?0:310);
       if(score<best){best=score;u.lock=m}
     }
   }
   const q=u.lock||{x:p.x+144,y:p.y-87},d=dist(u,q)||1;
   const sweeping=feast&&u.lock&&edible(q)&&!u.alert;
   const stop=sweeping&&d<=biteRadius&&u.delay<=0?d:u.lock&&!u.alert?
     (sweeping?Math.min(biteRadius,q.r+42):q.r+Math.min(42,A.biteReach)):0;
   const move=Math.min(Math.max(0,1-stop/d),dt*(u.alert?A.rush:A.chase[b])/d);
   if(d>8)u.side=q.x>u.x?1:-1;
   if(!data.reduced){u.trail.unshift(spot(u));u.trail.length=Math.min(6,u.trail.length)}
   u.x+=(q.x-u.x)*move;u.y+=(q.y-u.y)*move;
   keepInView(p,u);
   if(u.lock&&u.delay<=0&&!u.alert&&dist(u,q)<=(sweeping?biteRadius:q.r+A.biteReach)+1e-6){
     const food=edible(q);
     const grab=m=>({...spot(m),foe:edible(m)?m.kind:null,width:m.w||82});
     const gap=food?A.bite[b]:A.bossBite[b];
     const g=u.grab={...grab(q),t:0,life:Math.min(gap,.72)};
     hit(q,food?q.hp:blast(lv)*A.quarter/100,g);
     if(sweeping){
       // Use the unit's position at the bite. Every victim contributes a
       // separate lift animation, but the whole group shares one recovery.
       g.radius=biteRadius;g.others=[];
       for(const m of p.foes){
         if(m===q||m.hp<=0||!edible(m)||distance2(u,m)>(biteRadius+1e-6)**2||!canBite(m))continue;
         const item=grab(m);
         hit(m,m.hp,item);g.others.push(item);
       }
     }
     sfx('pop');
     u.delay=gap;u.lock=null;
   }
 }
 function castSecond(id,p,r){
   const b=r.ranks[id][1];
   if(id==='asuka'){build(p);sfx('summon');return true}
   if(id==='saber'){
     if(r.ward)return false;
     r.ward=BattleSkills.ward(b,BattleSkills.ISLE_HIT,0,level(r,id));effect(p,'ward',p,1.1,{color:'#ffdb68'});sfx('save');
   }else if(id==='ana'){
     if(r.hp>=6)return false;
     r.hp=Math.min(6,r.hp+N.heal);
     BattleSkills.heartSong(p,p,[...p.foes,...(p.boss?[p.boss]:[])],level(r,id),b);sfx('heart');
   }else if(id==='elsa'){
     const origin=p.spirits.elsa||p,reach=BattleSkills.frostReach(b);
     const inside=m=>distance2(origin,m)<=(reach+m.r)**2;
     if(!(p.boss&&inside(p.boss))&&!p.foes.some(m=>m.hp>0&&inside(m)))return false;
     BattleSkills.blizzard(p,origin,b,level(r,id));sfx('freeze');
     announce(p,id,'Deep Frost');
   }else{
     // Snapshot once. New spawns never join an existing moon.
     const group=targets(p);
     if(!group.length)return false;
     const q={x:p.cam.x+800,y:p.cam.y+442};
     effect(p,'moon',q,moonTime(b),{group,total:L.moon*scale(level(r,id))});
     announce(p,id,'Full Moon');sfx('cast');
   }
   return true;
 }
 function talent(id,p,r,hit){
   const lv=level(r,id),k=scale(lv),u=p.spirits[id]||p;
   const group=targets(p);
   if(!group.length)return false;
   if(id==='asuka'){
     const u=p.machine;
     if(!u||!group.some(m=>dist(u,m)<=u.reach+m.r))return false;
   }
   announce(p,id,names[id]);
   if(id==='elsa'){
     const spikes=[];
     for(let j=0;j<5;j++)for(let i=0;i<8;i++){
       const seed=i*13.3+j*5.6;
       spikes.push({x:88+200*i+52*Math.sin(seed),y:204+159*j+51*Math.sin(seed*1.73),seed});
     }
     // effect copies the cast viewport. Both the roots and the hit area stay there.
     effect(p,'spikes',p.cam,E.delay+1.37,{spikes,k,delay:E.delay,freeze:spikeFreeze(lv)});
     sfx('freeze');
   }else if(id==='asuka'){
     const unit=p.machine;
     BattleSkills.detonate(p,unit,unit.reach);
     p.machine=null;r.second.asuka=A.rebuild;r.rage=BattleSkills.rageTime(lv);
     for(const m of [...alive(p),...(p.boss?[p.boss]:[])])if(dist(unit,m)<=unit.reach+m.r)hit(m,blast(lv));
     sfx('detonate');
   }else if(id==='ana'){
     const number=windCount(lv),spent=new Map(),bounds=spot(p.cam);
     const sorted=group.sort((a,b)=>a===p.boss?-1:b===p.boss?1:dist(u,a)-dist(u,b));
     for(let i=0;i<number;i++){
       const q=sorted[i%sorted.length],a=Math.atan2(q.y-u.y,q.x-u.x)+.32*Math.floor(i/sorted.length);
       effect(p,'roseWind',u,N.duration,{a,spent,k,lv,bounds,index:i,width:N.width,direction:i%2?1:-1,seen:new Set()});
     }
     sfx('heart');
   }else if(id==='saber'){
     const width=beamWidth(lv);
     let best=-1,angle=0;
     for(const m of group){
       const a=Math.atan2(m.y-u.y,m.x-u.x);
       const count=group.reduce((n,f)=>n+(beamHits(a,u,f,width)?f===p.boss?100:f.elite?3:1:0),0);
       if(count>best){best=count;angle=a}
     }
     effect(p,'sword',u,B.delay+.74,{angle,k,width,delay:B.delay});sfx('note');
   }else{
     const life=danceTime(lv);
     p.dancer=effect(p,'dance',u,life,{lv,next:0,index:0,sky:spot(p.cam)});
     sfx('cast');
   }
   return true;
 }
 function boundedHit(e,m,n,limit,hit){
   const prior=e.spent.get(m)||0;
   const amount=Math.max(0,Math.min(n,limit-prior));
   if(amount){e.spent.set(m,prior+amount);hit(m,amount)}
 }
 function moveWind(p,e,dt){
   const d=dt*N.speedWind;
   if(e.index===0&&p.boss&&!e.seen.has(p.boss)){
     const delta=Math.atan2(p.boss.y-e.y,p.boss.x-e.x)-e.a;
     e.a+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*2.2,dt*2.2);
   }
   e.a+=dt*(Math.sin(2.1*e.t+e.index)*.8+e.direction*.27);
   e.x+=Math.cos(e.a)*d;e.y+=Math.sin(e.a)*d;
   const {x,y}=e.bounds;
   const left=x+60,right=x+1540,top=y+233,bottom=y+785;
   if(e.x<left||e.x>right)e.a=Math.PI-e.a;
   if(e.y<top||e.y>bottom)e.a=-e.a;
   e.x=clamp(e.x,left,right);e.y=clamp(e.y,top,bottom);
 }
 function slash(p,e,hit){
   const pool=targets(p);
   if(!pool.length)return;
   const choices=pool.length>1?pool.filter(m=>m!==e.last):pool;
   const m=e.index?choices[Math.floor(Math.random()*choices.length)]:
     pool.reduce((a,b)=>dist(e,a)<=dist(e,b)?a:b);
   const a=Math.atan2(m.y-e.y,m.x-e.x);
   const x=m.x+Math.cos(a)*(m.r+50),y=m.y+Math.sin(a)*(m.r+50);
   const from=spot(e);
   e.x=clamp(x,p.cam.x+52,p.cam.x+1548);e.y=clamp(y,p.cam.y+204,p.cam.y+758);
   effect(p,'slash',m,.32,{from,to:spot(e),a,width:L.width});
   e.last=m;e.index++;
   // Preserve the damage order of complete single-target talent casts.
   const perStrike=at(L.damage,e.lv)*scale(e.lv)/scale(Math.min(BattleSkills.TALENT_MAX,e.lv));
   for(const foe of pool)if(foe===m||BattleSkills.crosses(from,e,foe,L.width))hit(foe,perStrike);
   if(e.index%3===1)sfx('bolt');
 }
 function snow(p,e,dt,hit){
   const origin=p.spirits.elsa||p;
   e.x=origin.x;e.y=origin.y;
   const dps=E.dps*scale(e.lv);
   const chill=(m,time)=>hit(m,dps*time,true);
   for(const m of p.foes)BattleSkills.frostContact(e,m,dt,chill);
   if(p.boss)BattleSkills.frostContact(e,p.boss,dt,chill);
 }
 function advance(p,e,dt,hit){
   if(e.kind==='snow')snow(p,e,dt,hit);
   const prev=e.t;
   e.t+=dt;
   const active=Math.min(e.life,e.t)-prev;
   if(e.kind==='sword'&&!e.fired&&e.t>=e.delay){
     e.fired=true;sfx('cast');
     for(const m of [...alive(p),...(p.boss?[p.boss]:[])])if(beamHits(e.angle,e,m,e.width))hit(m,B.damage*e.k);
   }else if(e.kind==='spikes'&&!e.fired&&e.t>=e.delay){
     e.fired=true;
     for(const m of targets(p,e)){
       e.spikes.push({x:m.x-e.x,y:m.y-e.y,focus:true,seed:0});
       control(m,'frozen',e.freeze);hit(m,E.damage*e.k);
     }
     if(E.clear)p.bad=p.bad.filter(b=>!inArea(e,b));
   }else if(e.kind==='roseWind'){
     const from=spot(e);
     moveWind(p,e,active);
     for(let i=p.foes.length-1;i>=-1;i--){
       const m=i<0?p.boss:p.foes[i];
       if(!m||m.hp<=0||!inArea(e.bounds,m)||!BattleSkills.crosses(from,e,m,e.width??N.width))continue;
       BattleSkills.poison(m,e.lv);
       if(e.seen.has(m))continue;
       e.seen.add(m);control(m,'root',windRoot(e.lv));
       if(!e.spent.has(m))push(p,m,windPush(e.lv));
       boundedHit(e,m,N.damage*e.k,N.limit*e.k,hit);
     }
   }else if(e.kind==='moon'){
     for(const m of e.group){
       if(m!==p.boss&&m.hp<=0)continue;
       if(m===p.boss){
         // The dragon follows a flight path, so apply a displacement after its move.
         m.gravity={x:e.x,y:e.y,weight:(1-resist(m))*Math.min(1,e.t*3)*L.speed/720};
       }else{
         const d=dist(m,e)||1;
         const step=Math.min(1,active*L.speed*(1-resist(m))/d);
         m.x+=(e.x-m.x)*step;m.y+=(e.y-m.y)*step;
       }
       hit(m,e.total*active/e.life);
     }
   }else if(e.kind==='dance'){
     while(e.t+1e-8>=e.next&&e.next<e.life-1e-8){slash(p,e,hit);e.next+=L.gap}
     if(e.t+1e-8>=e.life&&p.dancer===e)p.dancer=null;
   }
 }
 function step(p,r,dt,hit){
   // The dragon has three complete health bars. Reward surviving between long
   // cooldowns without raising the damage of automatic projectiles.
   const partyFactor=C.factor[r.party.length-1];
   const impact=(m,n,quiet)=>hit(m,n*(m===p.boss?partyFactor:1),quiet===true);
   if(r.party.includes('ana')){
     for(const m of p.foes)BattleSkills.tickPoison(m,dt,hit);
     if(p.boss)BattleSkills.tickPoison(p.boss,dt,hit,r.maxLife);
   }
   r.rage=r.rage>dt+1e-8?r.rage-dt:0;
   p.protect=p.protect>dt+1e-8?p.protect-dt:0;
   p.shatter-=dt;p.chill-=dt;
   if(p.call){
     for(const label of p.call)label.time-=dt;
     while(p.call.length&&p.call[0].time<=0)p.call.shift();
     if(!p.call.length)p.call=null;
   }
   iceField(p,r,dt,hit);
   const ready=p.boss||p.foes.some(m=>m.hp>0);
   for(const id of r.party){
     join(r,id);
     const dec=n=>n-dt<1e-8?0:n-dt;
     r.clocks[id]=dec(r.clocks[id]);r.second[id]=dec(r.second[id]);
     if(p.control?.type==='Frozen')continue;
     if(!r.second[id]&&id==='asuka'&&!p.machine)castSecond(id,p,r);
     else if(!r.second[id]&&id!=='asuka'&&castSecond(id,p,r)&&id!=='saber')r.second[id]=secondary(id,r.ranks[id][1]);
     if(id==='asuka'&&p.machine)chase(p,r,dt,impact);
     if(!r.clocks[id]&&ready&&talent(id,p,r,impact))r.clocks[id]=period(id);
   }
   if(p.magic.some(BattleSkills.zone)){
     const dose=BattleSkills.irradiate(p,dt,[...alive(p),...(p.boss?[p.boss]:[])],hit,p,r.maxLife,invulnerable(p,r));
     if(dose)r.hp=Math.max(0,r.hp-6*dose);
     p.exposed=dose>0;
   }else p.exposed=false;
   // Newly created slash trails and ice shards get their full lifetime.
   const n=p.magic.length;
   for(let i=0;i<n;i++){
     const e=p.magic[i];
     if(e.kind==='ripple'){
       const prev=e.t;e.t+=dt;
       BattleSkills.ripple(e,prev,[...alive(p),...(p.boss?[p.boss]:[])],(m,n)=>{
         hit(m,n);effect(p,'goldHit',m,.43);
       });
     }else advance(p,e,dt,impact);
   }
   p.magic=p.magic.filter(e=>e.t<e.life);
 }
 return {init,join,step,invulnerable,iceField,danceTime,windCount,windRoot,windPush,beamWidth,blastRange,spikeFreeze,get biteRadius(){return A.diameter/2},pursue,thaw,push,level,control,resist,secondary,blast,scale,count,visible,
   frostTime,moonTime,names,period,get PERIOD(){return A.period},get REBUILD(){return A.rebuild},get ULTIMATE(){return C.charge}};
})();
