'use strict';
// Both battle modes pass their own damage handler and list of living targets.
// Coordinates are in game units. No renderer or wall-clock timer resolves hits.
window.BattleSkills=(()=>{
 const names={
   elsa:['Ice Volley','Deep Frost'],asuka:['Rocket Rain','Unit-02'],
   ana:['Rose Ring','Heart Song'],saber:['Blade Dance','Sun Shield'],lan:['Moonlight','Full Moon']
 };
 const TAU=2*Math.PI;
 const {values:V,at}=window.SkillBook;
 const {elsa:E,asuka:A,ana:N,saber:B,lan:L,common:C}=V;
 const column=key=>Object.defineProperties({},Object.fromEntries(Object.keys(names).map(id=>[id,{get:()=>V[id][key],enumerable:true}])));
 const base=column('base'),interval=column('interval');
 const point=({x,y})=>({x,y});
 const range=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
 const direction=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const polar=(o,a,d)=>({x:o.x+Math.cos(a)*d,y:o.y+Math.sin(a)*d});
 // Internal ranks count upgrades (0..7). Every displayed skill starts at Lv. 1.
 const MAX_RANK=7;
 const rank=a=>Math.min(MAX_RANK,Math.max(0,a));
 const TALENT_MAX=15;
 const progress=lv=>Math.max(0,Math.min(1,(lv-1)/(TALENT_MAX-1)));
 const resist=m=>m.kind==='wukong'?Math.max(.9,(1+C.resist/100)/2):
   m.kind==='dragon'?C.resist/100:m.elite?Math.min(.6,Math.max(.2,m.resist??.2)):0;
 const control=(m,key,seconds)=>{m[key]=Math.max(m[key]||0,seconds*(1-resist(m)))};
 const count=(id,a)=>V[id].count[rank(a)];
 const bounces=a=>L.hops[rank(a)];
 // The arena uses the same team and exploration progress as a field spawn.
 function mobLife(kind,r,arena=false,params=V.enemy){
   const level=Math.min(30,r.level-1),tier=Math.min(3,Math.floor(level/3));
   const growth=1.42+.11*(r.party.length-1)+.09*Math.min(16,level)+.018*level;
   const field=(params[kind]+tier)*growth*(1.20+.0005*r.explored)*(r.myth?params.mountain:1);
   return arena?field*params.arena:field;
 }
 const frostTime=b=>E.duration[rank(b)];
 const frostReach=b=>E.reach[rank(b)];
 const frostSlow=lv=>at(E.slow,lv)/100;
 const arrowTime=a=>E.freeze[rank(a)];
 const freezeArrow=(m,a)=>{
   if(m.kind!=='dragon'||!E.immune)control(m,'frozen',arrowTime(a));
 };
 const mastery=lv=>1+C.mastery/100*Math.sqrt(Math.max(0,lv-TALENT_MAX));
 const poisonRate=lv=>at(N.venom,lv)/100*mastery(lv);
 const rageTime=lv=>at(A.rage,lv);
 const rageRate=(remaining,dt)=>dt+A.rate/100*Math.min(Math.max(0,remaining||0),dt);
 const rocketRadius=(a,rage=false,params=A)=>params.radius[rank(a)]*(rage?1+params.area/100:1);
 // The editor preview and both games use the same launch-time snapshot.
 const rockets=(a,rage=false,params=A)=>({
   count:params.count[rank(a)]+(rage?params.extra:0),
   size:params.size*(rage?1+params.enlarge/100:1),
   reach:rocketRadius(a,rage,params)
 });
 const rocketDamage=(n,rage)=>rage?n*(1+A.power/100):n;
 const ultimate=(base,lv)=>base*(1+C.ult/100*Math.min(14,lv-1)+C.ultLate/100*Math.sqrt(Math.max(0,lv-15)));
 // Refresh one timer regardless of how many petals cross the same target.
 function poison(m,lv){
   if(m.hp<=0)return;
   m.poison=N.poison*(m.kind==='wukong'?1-resist(m):1);m.venom=poisonRate(lv);
 }
 function tickPoison(m,dt,hit,dragonHP){
   if(!(m.poison>0)||dt<=0||m.hp<=0)return;
   const active=Math.min(dt,m.poison);
   m.poison-=active;
   if(m.poison<1e-8)m.poison=0;
   const rate=dragonHP?dragonHP/N.dragonDiv:m.elite?m.max/N.bossDiv:m.max;
   hit(m,rate*m.venom*active,true);
 }
 function ailments(m){
   return {frozen:m.frozen||0,poison:m.poison||0,venom:m.poison>0?m.venom:0};
 }
 function restoreAilments(m,saved){
   const time=(t,cap)=>Number.isFinite(t)?Math.max(0,Math.min(cap,t)):0;
   const sage=m.kind==='wukong',scale=sage?1-resist(m):1;
   const limit=sage?Math.max(Math.max(...E.duration)*E.chill/100,...E.spikes)*scale:180;
   m.frozen=time(saved?.frozen,limit);
   m.poison=Number.isFinite(saved?.venom)?time(saved.poison,N.poison*scale):0;
   m.venom=m.poison?Math.max(0,Math.min(1e6,saved.venom)):0;
 }
 // The healing petals reach enemies next to the protected hero or crystal.
 function heartSong(p,origin,group,lv,b=0){
   const reach=N.reach[rank(b)];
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
     e.inside.add(m);control(m,'frozen',left*E.chill/100);
   }
   if(dt>0)hit(m,Math.min(dt,left));
 }
 const moonTime=b=>L.pull[rank(b)];
 const orbitRadius=a=>B.radius[rank(a)];
 const spin=a=>B.spin[rank(a)];
 const power=(id,a,lv=1+a)=>base[id]*(1+C.rank/100*rank(a)/MAX_RANK+C.level/100*Math.min(14,lv-1)+(mastery(lv)-1))*
   (id==='saber'?1+B.amp/100*rank(a)/MAX_RANK:1);
 const xpCost=lv=>(lv-1)**2+5;
 // A ward counts hits in both modes. The ultimate can add layers before
 // or during Sun Shield, but there is only one break per combined ward.
 const wardLimit=b=>B.wardLayers[rank(b)];
 const wardSize=w=>w?w.base+w.bonus:0;
 const wardLeft=w=>w?wardSize(w)-w.spent:0;
 const wardDamage=layers=>layers*B.breakDamage;
 const maxRipple=(window.SkillBook.byKey.get('saber.wardLayers').max+window.SkillBook.byKey.get('saber.cap').max)*
   window.SkillBook.byKey.get('saber.breakDamage').max;
 const ward=(b,w)=>({base:wardLimit(b),bonus:w?.bonus||0,spent:w?.spent||0});
 function addLayers(w,n){
   if(!n)return w;
   const out=w||{base:0,bonus:0,spent:0};
   out.bonus=Math.min(B.cap,out.bonus+n);
   return out;
 }
 function restoreWard(b,saved,oldUnit=50){
   if(!saved)return null;
   const w=ward(b);
   if(Number.isInteger(saved.absorbed)&&saved.absorbed>=0){
     // A live legacy ward always retains at least its last hit.
     w.spent=Math.min(w.base-1,Math.floor(saved.absorbed/oldUnit));
   }else{
     if(saved.base===0)w.base=0;
     if(Number.isInteger(saved.bonus)&&saved.bonus>0)w.bonus=Math.min(saved.bonus,B.cap);
     if(Number.isInteger(saved.spent)&&saved.spent>=0)w.spent=saved.spent;
   }
   return wardLeft(w)>0?w:null;
 }
 function block(p,owner,origin){
   const w=owner.ward;
   if(!w)return false;
   w.spent++;
   if(!wardLeft(w)){
     owner.ward=null;
     shockwave(p,origin,wardDamage(w.spent));
   }
   return true;
 }
 // The cast viewport is immutable. A wave from a corner travels farther
 // than a wave from the middle, and both reach the opposite corner.
 function shockwave(p,origin,damage,t=0,view=p.cam,seen=new Set()){
   const area=point(view||{x:0,y:0});
   const reach=Math.hypot(800+Math.abs(origin.x-area.x-800),500+Math.abs(origin.y-area.y-500))+28;
   p.magic.push({...point(origin),kind:'ripple',area,reach,life:B.wave,t,damage,seen});
 }
 function detonate(p,origin,reach,t=0,height){
   // Scale the column once so the cap clears the HUD. Panning never moves it.
   const h=(origin.y-(p.cam?.y||0)-122)/(480*reach/380);
   const rise=Math.max(.46,Math.min(1,Number.isFinite(height)?height:h));
   p.magic.push({...point(origin),kind:'bomb',life:Math.max(2.8,A.exposure+1),reach,t,rise});
 }
 // Rage impacts leave ground exposure without replaying Unit-02's mushroom cloud.
 function residue(p,origin,reach,t=0){
   if(!A.exposure||!reach)return;
   const same=p.magic.find(e=>e.kind==='residue'&&e.x===origin.x&&e.y===origin.y&&e.reach===reach);
   if(same){same.t=Math.min(t,same.t);return}
   p.magic.push({...point(origin),kind:'residue',life:A.exposure+1,reach,t});
 }
 const zone=e=>e.kind==='bomb'||e.kind==='residue';
 function fallout(p){
   return p.magic.filter(e=>zone(e)&&A.exposure&&e.t<A.exposure+1).map(({kind,x,y,reach,t,rise})=>({x,y,reach,t,...(kind==='residue'?{minor:true}:{rise})}));
 }
 function restoreFallout(p,a){
   if(!Array.isArray(a))return;
   for(const q of a.slice(-192)){
     if(!q||![q.x,q.y,q.reach,q.t].every(Number.isFinite)||q.t<0||q.t>=A.exposure+1)continue;
     if(q.minor&&q.reach>0&&q.reach<=6000)residue(p,q,q.reach,q.t);
     else if(!q.minor&&q.reach>=30&&q.reach<=1500)detonate(p,q,q.reach,q.t,q.rise);
   }
 }
 // Fractions always use maximum HP. Two overlapping pools use the longer
 // remaining exposure for this frame, never two independent damage ticks.
 function irradiate(p,dt,group,hit,hero,maximum,immune=false){
   const zones=p.magic.filter(e=>zone(e)&&e.t<A.exposure);
   if(!zones.length||dt<=0)return 0;
   const duration=m=>{
     let time=0;
     for(const q of zones)if((m.x-q.x)**2+(m.y-q.y)**2<=q.reach**2){
       time=Math.max(time,Math.min(dt,A.exposure-q.t));
       if(time===dt)break;
     }
     return time;
   };
   for(const m of group){
     const time=duration(m);
     if(!time||m.hp<=0)continue;
     const rate=m===p.boss?maximum*A.dragon/100:m.max*(m.elite?A.boss:A.mob)/100;
     if(rate>0)hit(m,time*rate,true);
   }
   return immune?0:duration(hero)*A.player/100;
 }
 function heartIcon(hp,i,svg){
   if(hp<=i)return '<span class="j-empty">'+svg+'</span>';
   if(hp>=i+1)return '<span>'+svg+'</span>';
   const hidden=100*(1-hp+i);
   return '<span class="partial-heart"><i class="j-empty">'+svg+'</i><i style="clip-path:inset('+hidden+'% 0 0)">'+svg+'</i></span>';
 }
 const waveRadius=e=>e.reach*(1-(1-Math.max(0,Math.min(1,(e.t*1.55/e.life-.075)/1.36)))**2);
 function ripple(e,prev,group,hit){
   const inner=waveRadius({...e,t:prev}),outer=waveRadius(e);
   for(const m of group){
     if(m.hp<=0||e.seen.has(m))continue;
     const a=e.area;
     if(m.x+m.r<a.x||m.x-m.r>a.x+1600||m.y+m.r<a.y||m.y-m.r>a.y+1000)continue;
     const d=range(e,m);
     if(d-m.r>outer||d+m.r<inner)continue;
     e.seen.add(m);if(e.damage)hit(m,e.damage);
   }
 }
 function crosses(a,b,m,width){
   const dx=b.x-a.x,dy=b.y-a.y;
   const u=Math.max(0,Math.min(1,((m.x-a.x)*dx+(m.y-a.y)*dy)/(dx*dx+dy*dy||1)));
   return (m.x-a.x-u*dx)**2+(m.y-a.y-u*dy)**2<=(width+m.r)**2;
 }
 function light(p,group,a,damage,hit,random=Math.random){
   const cap=count('lan',a),min=Math.min(cap,L.min),n=min+Math.floor(random()*(cap-min+1));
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
       hit(m,damage*Math.pow(L.retain/100,j),'moonlight');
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
   const n=count('saber',a),radius=orbitRadius(a),PAIR=B.pair,ORBIT=B.orbit;
   if(ring.left<=0){
     ring.left-=dt;
     const pairs=Math.floor((-ring.left+1e-8)/PAIR);
     if(pairs*2<n){
       p.swords=Array.from({length:pairs*2},(_,i)=>blade(i,pairs*2,true));
       return false;
     }
     ring.left+=ORBIT+Math.ceil(n/2)*PAIR;
   }else ring.left-=dt;
   function blade(i,num,charging=false){
     const angle=ring.angle+TAU*i/num;
     return {...polar(origin,angle,radius),radius,a:angle,size:B.blade,charging};
   }
   ring.angle=(ring.angle+dt*spin(a))%TAU;
   const release=ring.left<=1e-8;
   p.swords=[];
   for(let i=0;i<n;i++){
     const b=blade(i,n);
     if(release){
       p.shots.push({...b,kind:'pierce',id:'saber',rank:rank(a),angle:b.a,damage:damage*B.pierce/100,age:0,width:B.line,hits:new Set()});
       continue;
     }
     p.swords.push(b);
     for(const m of group)if(!(m.hp<=0)&&range(b,m)<m.r+B.edge&&(m.cut||0)<=p.t){
       m.cut=p.t+B.gap;hit(m,damage*B.cut/100,'orbit');
     }
     for(const f of p.bad)if(p.parry<=0&&f.age<10&&range(b,f)<f.r+B.guard){
       f.age=10;p.parry=B.parry;p.magic.push({kind:'blast',...point(f),reach:55,life:.32,t:0});
     }
   }
   if(release){ring.left=Math.min(0,ring.left);sfx('cast')}
   return !release;
 }
 function cast(p,id,a,origin,group,damage,hit,rage=false){
   if(!group.length)return;
   if(id==='lan')return light(p,group,a,damage,hit);
   const salvo=id==='asuka'?rockets(a,rage):null;
   const n=salvo?salvo.count:id==='saber'?1:count(id,a);
   const kind={elsa:'lance',asuka:'rocket',ana:'bud',saber:'sword'}[id];
   for(let i=0;i<n;i++){
     const to=i===0&&p.boss?p.boss:group[i%group.length];
     const side=i-(n-1)/2,angle=direction(origin,to);
     const shot={...point(origin),rank:rank(a),id,kind,to,angle,side,damage,age:0,size:id==='ana'?N.bud:V[id].size};
     if(kind==='bud'){
       // The parent is purely a carrier. Its three children cannot enter this branch.
       shot.angle=angle+side*.27;shot.travel=0;shot.index=i;
     }else if(kind==='rocket'){
       shot.x-=35;shot.y-=40;
       shot.size=salvo.size;shot.reach=salvo.reach;
       if(n>10)shot.side*=9/(n-1);
       if(rage){
         shot.rage=true;shot.damage=rocketDamage(damage,true);
         shot.radiation=A.radiation;
       }
     }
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
     const speedUp=1+C.speed/100*(b.rank||0);
     if(b.kind==='pierce'){
       const end=polar(b,b.angle,B.fly*dt*speedUp);
       for(const m of group)if(!(m.hp<=0)&&!b.hits.has(m)&&crosses(b,end,m,b.width??B.line)){
         b.hits.add(m);hit(m,b.damage,'pierce',b);
       }
       Object.assign(b,end);
       if(b.age<B.flight)next.push(b);
       continue;
     }
     if(b.age>4)continue;
     if(!b.to||b.to.hp<=0||!group.includes(b.to))b.to=group.find(m=>!(m.hp<=0));
     if(!b.to)continue;
     if(b.kind==='bud'){
       const d=Math.min(N.split-b.travel,N.travel*dt*speedUp);
       const end=polar(b,b.angle,d);
       touch(b,end);b.travel+=d;Object.assign(b,end);
       if(b.travel<N.split-1e-6){next.push(b);continue}
       const pool=p.focusRoses&&b.to===p.boss?[b.to]:[b.to,...group.filter(m=>m!==b.to&&!(m.hp<=0))];
       for(let j=0;j<N.petals;j++){
         const to=pool[j%pool.length];
         const spread=N.petals===1?0:2*j/(N.petals-1)-1;
         const q=polar(b,b.angle+spread*1.43,24);
         next.push({...q,id:'ana',rank:b.rank,kind:'rose',to,angle:direction(q,to),side:spread,
           damage:b.damage*N.retain/100,age:0,size:N.size});
       }
       p.magic.push({kind:'bloom',...point(b),life:.33,t:0});
       continue;
     }
     const speed=V[b.id].speed*speedUp;
     b.angle=direction(b,b.to)+b.side*(b.kind==='rose'?1.13:.36)*Math.max(0,1-3*b.age);
     if(range(b,b.to)>speed*dt+b.to.r+5){
       const end=polar(b,b.angle,speed*dt);
       if(b.kind==='rose')touch(b,end);
       Object.assign(b,end);next.push(b);continue;
     }
     const direct=b.to;
     if(b.kind==='rose')touch(b,direct);
     if(b.kind!=='lance'||direct.kind!=='wukong'){
       if(b.kind==='lance')freezeArrow(direct,b.rank);
       hit(direct,b.damage,b.kind,b);
     }
     const radius=b.kind==='rocket'?(b.reach??rocketRadius(b.rank||0,b.rage)):b.kind==='lance'?E.radius[rank(b.rank||0)]:0;
     if(!radius)continue;
     // The switch is captured at launch. Older saved rage missiles always left a pool.
     if(b.kind==='rocket'&&b.rage&&(b.radiation??1))residue(p,direct,radius);
     // Several simultaneous hits can share the same detonation artwork.
     if(!b.rage||!p.magic.some(e=>e.kind==='burst'&&e.rage&&e.reach===radius&&e.t===0&&e.x===direct.x&&e.y===direct.y))
       p.magic.push({kind:b.kind==='rocket'?'burst':'chill',...point(direct),rage:b.rage,reach:radius,life:.42,t:0});
     for(const m of group)if(m!==direct&&!(m.hp<=0)&&range(m,direct)<=radius+m.r){
       if(b.kind==='lance'&&m.kind==='wukong')continue;
       if(b.kind==='lance')freezeArrow(m,b.rank);
       hit(m,b.damage*(b.kind==='rocket'?A.splash:E.splash)/100,'splash',b);
     }
   }
   if(p.shots===old)p.shots=next;
 }
 return {mobLife,mastery,ultimate,rageTime,rageRate,rockets,rocketRadius,rocketDamage,wardLimit,residue,zone,TALENT_MAX,progress,resist,control,arrowTime,blizzard,frostContact,poisonRate,poison,tickPoison,ailments,restoreAilments,heartSong,
   get WAVE_TIME(){return B.wave},get EXPOSURE(){return A.exposure},wardDamage,maxRipple,shockwave,detonate,fallout,restoreFallout,irradiate,heartIcon,names,MAX_RANK,rank,xpCost,frostReach,frostSlow,orbitRadius,spin,ward,addLayers,restoreWard,wardSize,wardLeft,block,waveRadius,ripple,get WARD_CD(){return B.second},get ORBIT(){return B.orbit},get PAIR(){return B.pair},get BEAM(){return B.beam[0]/2},get ROCKET(){return A.radius[0]},get SPLIT(){return N.split},base,interval,count,bounces,frostTime,moonTime,power,crosses,light,orbit,cast,advance};
})();
