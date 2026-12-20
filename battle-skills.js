'use strict';
// Both battle modes pass their own damage handler and list of living targets.
// Coordinates are in game units. No renderer or wall-clock timer resolves hits.
window.BattleSkills=(()=>{
 const names={
   elsa:['Ice Volley','Deep Frost'],asuka:['Rocket Rain','Unit-02'],
   ana:['Rose Ring','Heart Song'],saber:['Blade Dance','Sun Shield'],lan:['Moonlight','Full Moon']
 };
 const TAU=2*Math.PI,ORBIT=15,PAIR=.5,SPLIT=128,ROCKET=174,BEAM=144;
 const base={elsa:3.25,asuka:4.45,ana:1.85,lan:7.8,saber:10.5};
 const interval={elsa:1.08,asuka:1.52,ana:1.23,lan:1.32,saber:.96};
 const point=({x,y})=>({x,y});
 const range=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
 const direction=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const polar=(o,a,d)=>({x:o.x+Math.cos(a)*d,y:o.y+Math.sin(a)*d});
 // Internal ranks count upgrades (0..7). Every displayed skill starts at Lv. 1.
 const MAX_RANK=7;
 const rank=a=>Math.min(MAX_RANK,Math.max(0,a));
 const TALENT_MAX=15;
 const progress=lv=>Math.max(0,Math.min(1,(lv-1)/(TALENT_MAX-1)));
 const resist=m=>m.kind==='dragon'?.7:m.elite?Math.min(.6,Math.max(.2,m.resist??.2)):0;
 const control=(m,key,seconds)=>{m[key]=Math.max(m[key]||0,seconds*(1-resist(m)))};
 const volleys=[2,3,4,5,6,7,8,10];
 const counts={elsa:volleys,asuka:volleys,saber:[2,4,4,6,8,8,10,12],
               ana:[2,3,4,4,5,6,7,8],lan:[1,2,3,4,5,6,8,10]};
 const count=(id,a)=>counts[id][rank(a)];
 const bounces=a=>1+Math.floor(rank(a)/3);
 const frostTime=b=>[1,1.5,2,2.5,3,3.5,4,5][rank(b)];
 const frostReach=b=>590+24*rank(b);
 const frostSlow=lv=>(20+40*progress(lv))/100;
 const arrowTime=a=>rank(a)===MAX_RANK?2:1;
 const poisonRate=lv=>(5+5*progress(lv))/100;
 // Refresh one timer regardless of how many petals cross the same target.
 function poison(m,lv){
   if(m.hp<=0)return;
   m.poison=5;m.venom=poisonRate(lv);
 }
 function tickPoison(m,dt,hit,dragonHP){
   if(!(m.poison>0)||dt<=0||m.hp<=0)return;
   const active=Math.min(dt,m.poison);
   m.poison-=active;
   if(m.poison<1e-8)m.poison=0;
   const rate=dragonHP?dragonHP/30:m.elite?m.max/3:m.max;
   hit(m,rate*m.venom*active,true);
 }
 function ailments(m){
   return {frozen:m.frozen||0,poison:m.poison||0,venom:m.poison>0?m.venom:0};
 }
 function restoreAilments(m,saved){
   const time=t=>Number.isFinite(t)?Math.max(0,Math.min(5,t)):0;
   m.frozen=time(saved?.frozen);
   m.poison=Number.isFinite(saved?.venom)?time(saved.poison):0;
   m.venom=m.poison?Math.max(.05,Math.min(.1,saved.venom)):0;
 }
 // The healing petals reach enemies next to the protected hero or crystal.
 function heartSong(p,origin,group,lv){
   const reach=143+84*progress(lv);
   p.magic.push({...point(origin),kind:'ward',color:'#ff739b',life:1.1,t:0,reach});
   for(const m of group)if(range(origin,m)<=reach+m.r)poison(m,lv);
 }
 // Freeze once on entry. Reapplying every frame would cancel boss resistance.
 // Use the exact overlap with the last frame of the cast for continuous damage.
 function blizzard(p,origin,b,lv,left=frostTime(b)){
   const life=frostTime(b);
   const e={...point(origin),kind:'snow',life,t:life-left,reach:frostReach(b),lv,inside:new WeakSet()};
   p.magic.push(e);return e;
 }
 function frostContact(e,m,dt,hit){
   if(m.hp<=0)return;
   const left=e.life-e.t;
   if(left<=0)return;
   if((e.x-m.x)**2+(e.y-m.y)**2>(e.reach+m.r)**2){e.inside.delete(m);return}
   if(!e.inside.has(m)){
     e.inside.add(m);control(m,'frozen',left);
   }
   if(dt>0)hit(m,Math.min(dt,left));
 }
 const moonTime=b=>[3,3.25,3.5,3.75,4,4.25,4.5,5][rank(b)];
 const orbitRadius=a=>151+7*rank(a);
 const spin=a=>2.39+.18*rank(a);
 const power=(id,a,lv=1+a)=>base[id]*(1+.4*rank(a)/MAX_RANK+.01*Math.min(14,lv-1)+.05*Math.sqrt(Math.max(0,lv-15)))*
   (id==='saber'?1+3.2*rank(a)/MAX_RANK:1);
 const xpCost=lv=>{
   const old=5+Math.min(25,Math.floor((lv-1)*1.45));
   const mult=lv<=5?1+lv*.2:lv<=10?2+(lv-6)/8:2.5;
   return Math.ceil(old*mult-1e-8);
 };
 // A heart represents a different amount of damage in the two combat modes.
 const ISLE_HIT=50,TOWER_HIT=5,WARD_CD=18;
 function ward(b,unit,absorbed=0){
   const limit=(1+rank(b))*unit;
   return {limit,absorbed:Number.isInteger(absorbed)&&absorbed>=0&&absorbed<limit&&absorbed%unit===0?absorbed:0};
 }
 function absorb(p,owner,origin,amount){
   const w=owner.ward;
   if(!w)return false;
   w.absorbed+=amount;
   if(w.absorbed>=w.limit){
     shockwave(p,origin,w.absorbed/5);
     owner.ward=null;
   }
   return true;
 }
 // The cast viewport is immutable. A wave from a corner travels farther
 // than a wave from the middle, and both reach the opposite corner.
 const WAVE_TIME=1.55,EXPOSURE=10;
 function shockwave(p,origin,damage,t=0,view=p.cam,seen=new Set()){
   const area=point(view||{x:0,y:0});
   const reach=Math.hypot(800+Math.abs(origin.x-area.x-800),500+Math.abs(origin.y-area.y-500))+28;
   p.magic.push({...point(origin),kind:'ripple',area,reach,life:WAVE_TIME,t,damage,seen});
 }
 function detonate(p,origin,reach,t=0,height){
   // Scale the column once so the cap clears the HUD. Panning never moves it.
   const h=(origin.y-(p.cam?.y||0)-122)/(480*reach/380);
   const rise=Math.max(.46,Math.min(1,Number.isFinite(height)?height:h));
   p.magic.push({...point(origin),kind:'bomb',life:EXPOSURE+1,reach,t,rise});
 }
 function fallout(p){
   return p.magic.filter(e=>e.kind==='bomb').map(({x,y,reach,t,rise})=>({x,y,reach,t,rise}));
 }
 function restoreFallout(p,a){
   if(!Array.isArray(a))return;
   for(const q of a.slice(-2))if(q&&[q.x,q.y,q.reach,q.t].every(Number.isFinite)&&
      q.reach>=313&&q.reach<=409&&q.t>=0&&q.t<EXPOSURE+1)detonate(p,q,q.reach,q.t,q.rise);
 }
 // Fractions always use maximum HP. Two overlapping pools use the longer
 // remaining exposure for this frame, never two independent damage ticks.
 function irradiate(p,dt,group,hit,hero,maximum,immune=false){
   const zones=p.magic.filter(e=>e.kind==='bomb'&&e.t<EXPOSURE);
   if(!zones.length||dt<=0)return 0;
   const duration=m=>{
     let time=0;
     for(const q of zones)if(range(m,q)<=q.reach)time=Math.max(time,Math.min(dt,EXPOSURE-q.t));
     return time;
   };
   for(const m of group){
     const time=duration(m);
     if(!time||m.hp<=0)continue;
     const rate=m===p.boss?maximum*.01:m.max*(m.elite?.05:.15);
     if(rate>0)hit(m,time*rate,true);
   }
   return immune?0:duration(hero)*.01;
 }
 function heartIcon(hp,i,svg){
   if(hp<=i)return '<span class="j-empty">'+svg+'</span>';
   if(hp>=i+1)return '<span>'+svg+'</span>';
   const hidden=100*(1-hp+i);
   return '<span class="partial-heart"><i class="j-empty">'+svg+'</i><i style="clip-path:inset('+hidden+'% 0 0)">'+svg+'</i></span>';
 }
 const waveRadius=e=>e.reach*(1-(1-Math.max(0,Math.min(1,(e.t-.075)/1.36)))**2);
 function ripple(e,prev,group,hit){
   const inner=waveRadius({...e,t:prev}),outer=waveRadius(e);
   for(const m of group){
     if(m.hp<=0||e.seen.has(m))continue;
     const a=e.area;
     if(m.x+m.r<a.x||m.x-m.r>a.x+1600||m.y+m.r<a.y||m.y-m.r>a.y+1000)continue;
     const d=range(e,m);
     if(d-m.r>outer||d+m.r<inner)continue;
     e.seen.add(m);hit(m,e.damage);
   }
 }
 function crosses(a,b,m,width){
   const dx=b.x-a.x,dy=b.y-a.y;
   const u=Math.max(0,Math.min(1,((m.x-a.x)*dx+(m.y-a.y)*dy)/(dx*dx+dy*dy||1)));
   return (m.x-a.x-u*dx)**2+(m.y-a.y-u*dy)**2<=(width+m.r)**2;
 }
 function light(p,group,a,damage,hit,random=Math.random){
   const n=1+Math.floor(random()*count('lan',a));
   let bag=[];
   for(let i=0;i<n;i++){
     // Spread primary beams before drawing a second time. Each beam has its own history.
     bag=bag.filter(m=>!(m.hp<=0));
     if(!bag.length)bag=group.filter(m=>!(m.hp<=0));
     if(!bag.length)break;
     const k=!i&&p.boss&&bag.includes(p.boss)?bag.indexOf(p.boss):Math.floor(random()*bag.length);
     let m=bag.splice(k,1)[0],from=null;
     const seen=new Set();
     for(let j=0;m&&j<=bounces(a);j++){
       seen.add(m);
       p.magic.push({...point(m),kind:'ray',from,depth:j,t:-.039*i-.054*j,life:.55,tilt:(i%5-2)*.11});
       hit(m,damage*Math.pow(.5,j),'moonlight');
       from=point(m);
       let next=null,best=Infinity;
       for(const other of group)if(!(other.hp<=0)&&!seen.has(other)){
         const d=range(m,other);
         if(d<best){next=other;best=d}
       }
       m=next;
     }
   }
 }
 // A positive timer denotes an armed ring. Negative time counts up from the release.
 function orbit(p,ring,dt,origin,a,group,damage,hit){
   const n=count('saber',a),radius=orbitRadius(a);
   if(ring.left<=0){
     ring.left-=dt;
     const pairs=Math.floor((-ring.left+1e-8)/PAIR);
     if(pairs*2<n){
       p.swords=Array.from({length:pairs*2},(_,i)=>blade(i,pairs*2,true));
       return false;
     }
     ring.left+=ORBIT+n/2*PAIR;
   }else ring.left-=dt;
   function blade(i,num,charging=false){
     const angle=ring.angle+TAU*i/num;
     return {...polar(origin,angle,radius),radius,a:angle,charging};
   }
   ring.angle=(ring.angle+dt*spin(a))%TAU;
   const release=ring.left<=1e-8;
   p.swords=[];
   for(let i=0;i<n;i++){
     const b=blade(i,n);
     if(release){
       p.shots.push({...b,kind:'pierce',id:'saber',rank:rank(a),angle:b.a,damage:damage*1.8,age:0,size:83,hits:new Set()});
       continue;
     }
     p.swords.push(b);
     for(const m of group)if(!(m.hp<=0)&&range(b,m)<m.r+41&&(m.cut||0)<=p.t){
       m.cut=p.t+.52;hit(m,damage*.7,'orbit');
     }
     for(const f of p.bad)if(p.parry<=0&&f.age<10&&range(b,f)<f.r+44){
       f.age=10;p.parry=.46;p.magic.push({kind:'blast',...point(f),reach:55,life:.32,t:0});
     }
   }
   if(release){ring.left=Math.min(0,ring.left);sfx('cast')}
   return !release;
 }
 function cast(p,id,a,origin,group,damage,hit){
   if(!group.length)return;
   if(id==='lan')return light(p,group,a,damage,hit);
   const n=id==='saber'?1:count(id,a);
   const kind={elsa:'lance',asuka:'rocket',ana:'bud',saber:'sword'}[id];
   for(let i=0;i<n;i++){
     const to=i===0&&p.boss?p.boss:group[i%group.length];
     const side=i-(n-1)/2,angle=direction(origin,to);
     const shot={...point(origin),rank:rank(a),id,kind,to,angle,side,damage,age:0,size:id==='saber'?73:id==='asuka'?56:46};
     if(kind==='bud'){
       // The parent is purely a carrier. Its three children cannot enter this branch.
       shot.angle=angle+side*.27;shot.travel=0;shot.index=i;
     }else if(kind==='rocket'){shot.x-=35;shot.y-=40}
     p.shots.push(shot);
   }
 }
 function advance(p,dt,group,hit,anaLv=1){
   const touch=(b,end)=>{
     for(const m of group)if(!(m.hp<=0)&&crosses(b,end,m,b.size*.4))poison(m,anaLv);
   };
   const next=[],old=p.shots;
   for(const b of old){
     if(p.shots!==old)break; // dragon phase change
     b.age+=dt;
     const speedUp=1+.02*(b.rank||0);
     if(b.kind==='pierce'){
       const end=polar(b,b.angle,1260*dt*speedUp);
       for(const m of group)if(!(m.hp<=0)&&!b.hits.has(m)&&crosses(b,end,m,30)){
         b.hits.add(m);hit(m,b.damage,'pierce',b);
       }
       Object.assign(b,end);
       if(b.age<1.55)next.push(b);
       continue;
     }
     if(b.age>4)continue;
     if(!b.to||b.to.hp<=0||!group.includes(b.to))b.to=group.find(m=>!(m.hp<=0));
     if(!b.to)continue;
     if(b.kind==='bud'){
       const d=Math.min(SPLIT-b.travel,400*dt*speedUp);
       const end=polar(b,b.angle,d);
       touch(b,end);b.travel+=d;Object.assign(b,end);
       if(b.travel<SPLIT-1e-6){next.push(b);continue}
       const pool=p.focusRoses&&b.to===p.boss?[b.to]:[b.to,...group.filter(m=>m!==b.to&&!(m.hp<=0))];
       for(let j=0;j<3;j++){
         const to=pool[j%pool.length];
         const q=polar(b,b.angle+(j-1)*1.43,24);
         next.push({...q,id:'ana',rank:b.rank,kind:'rose',to,angle:direction(q,to),side:j-1,
           damage:b.damage*.9,age:0,size:34});
       }
       p.magic.push({kind:'bloom',...point(b),life:.33,t:0});
       continue;
     }
     const speed={rocket:579,lance:685,sword:800,rose:606}[b.kind]*speedUp;
     b.angle=direction(b,b.to)+b.side*(b.kind==='rose'?1.13:.36)*Math.max(0,1-3*b.age);
     if(range(b,b.to)>speed*dt+b.to.r+5){
       const end=polar(b,b.angle,speed*dt);
       if(b.kind==='rose')touch(b,end);
       Object.assign(b,end);next.push(b);continue;
     }
     const direct=b.to;
     if(b.kind==='rose')touch(b,direct);
     if(b.kind==='lance')control(direct,'frozen',arrowTime(b.rank));
     hit(direct,b.damage,b.kind,b);
     const radius=b.kind==='rocket'?ROCKET+4*(b.rank||0):b.kind==='lance'?71+2*(b.rank||0):0;
     if(!radius)continue;
     p.magic.push({kind:b.kind==='rocket'?'burst':'chill',...point(direct),reach:radius,life:.42,t:0});
     for(const m of group)if(m!==direct&&!(m.hp<=0)&&range(m,direct)<=radius+m.r){
       if(b.kind==='lance')control(m,'frozen',arrowTime(b.rank));
       hit(m,b.damage*(b.kind==='rocket'?.65:.5),'splash');
     }
   }
   if(p.shots===old)p.shots=next;
 }
 return {TALENT_MAX,progress,resist,control,arrowTime,blizzard,frostContact,poisonRate,poison,tickPoison,ailments,restoreAilments,heartSong,
   WAVE_TIME,EXPOSURE,shockwave,detonate,fallout,restoreFallout,irradiate,heartIcon,names,MAX_RANK,rank,xpCost,frostReach,frostSlow,orbitRadius,spin,ward,absorb,waveRadius,ripple,ISLE_HIT,TOWER_HIT,WARD_CD,ORBIT,PAIR,BEAM,ROCKET,SPLIT,base,interval,count,bounces,frostTime,moonTime,power,crosses,light,orbit,cast,advance};
})();
