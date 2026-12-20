'use strict';
// All simulation time is measured in active combat seconds. Visuals never deal damage.
window.IslePowers=(()=>{
 const names={elsa:'Ice Spires',asuka:'Self-Destruct',ana:'Rose Storm',saber:'Excalibur',lan:'Sword Dance'};
 const PERIOD=25,REBUILD=15,ULTIMATE=120;
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const spot=p=>({x:p.x,y:p.y});
 const alive=p=>p.foes.filter(f=>f.hp>0);
 const inArea=(a,m)=>m.x+m.r>=a.x&&m.x-m.r<=a.x+1600&&m.y+m.r>=a.y&&m.y-m.r<=a.y+1000;
 const visible=(p,m)=>inArea(p.cam,m);
 const targets=(p,area=p.cam)=>[...alive(p),...(p.boss?[p.boss]:[])].filter(m=>inArea(area,m));
 const level=(r,id)=>1+r.ranks[id][0]+r.ranks[id][1]+(r.bonus?.[id]||0);
 const talentRank=lv=>BattleSkills.rank(lv-1);
 const danceTime=lv=>4+6*talentRank(lv)/7;
 // Single-target budgets. Every source uses the same personal level curve.
 const scale=lv=>1+.085*Math.min(15,lv-1)+.12*Math.sqrt(Math.max(0,lv-16));
 const blast=lv=>68*scale(lv);
 const resist=m=>m.kind==='dragon' ? .7 : m.elite?clamp(m.resist??.2,.2,.6):0;
 const control=(m,key,seconds)=>{m[key]=Math.max(m[key]||0,seconds*(1-resist(m)))};
 const {count,frostTime,moonTime}=BattleSkills;
 function secondary(id,b){
   const v=BattleSkills.rank(b);
   return ({elsa:[14,13.75,13.5,13.25,13,12.75,12.5,12][v],
     ana:[16,15.25,14.5,13.75,13,12.25,11.5,11][v],
     saber:BattleSkills.WARD_CD,asuka:REBUILD,lan:[16,15.5,15,14.5,14,13.75,13.5,13][v]})[id];
 }
 function join(r,id){
   r.clocks[id]??=PERIOD;
   r.second[id]??=id==='asuka'?0:secondary(id,r.ranks[id][1]);
 }
 function init(p,r){
   p.magic=[];p.iceTrail=[];p.chill=0;p.protect=0;p.call=null;p.machine=null;p.shatter=0;p.dancer=null;
   r.clocks??={};r.second??={};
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
   const b=r.ranks.elsa[1],radius=BattleSkills.frostReach(b)/2;
   p.iceTrail=p.iceTrail.filter(q=>(q.age+=dt)<6);
   const latest=p.iceTrail.at(-1);
   const moved=latest?dist(latest,elsa):0;
   if(!latest||moved>=24||moved>.01&&latest.age>=.10||latest.radius!==radius){
     p.iceTrail.push({...spot(elsa),age:0,radius});
   }else if(moved<=.01)latest.age=0;
   // The exact footprint at the moving hero's feet covers sub-sample movement.
   const all=alive(p);
   if(p.boss)all.push(p.boss);
   for(const m of all){
     m.iceSlow=0;
     const onIce=dist(m,elsa)<=radius+m.r||p.iceTrail.some(q=>
       q.age<=5&&(m.x-q.x)**2+(m.y-q.y)**2<=(q.radius+m.r)**2);
     if(!onIce)continue;
     m.iceSlow=BattleSkills.frostSlow(b)*(1-resist(m));
     const perSecond=m===p.boss?r.maxLife*.001:m.max*(m.elite?.01:.03);
     if(perSecond>0&&dt>0)hit(m,perSecond*dt,true);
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
 function beamHits(a,o,m){
   const x=m.x-o.x,y=m.y-o.y;
   return x*Math.cos(a)+y*Math.sin(a)>=-m.r&&Math.abs(x*Math.sin(a)-y*Math.cos(a))<=m.r+BattleSkills.BEAM;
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
   u.t+=dt;u.delay-=dt;u.alert=remaining<=1.2;u.reach=313+96*talentRank(lv)/7;
   const group=targets(p).filter(m=>u.alert||canBite(m));
   const edible=m=>!m.elite&&m!==p.boss;
   if(u.grab){
     u.grab.t+=dt;
     if(u.grab.t<.72&&!u.alert){keepInView(p,u);return}
     u.grab=null;
   }
   if(!group.length)u.alert=false;
   if(u.alert){
     if(p.boss)u.lock=p.boss;
     else if(!u.lock||!group.includes(u.lock)||!u.aimed){
       u.aimed=true;
       const score=m=>group.reduce((s,n)=>s+(dist(m,n)<u.reach?(n.elite?4:1):0),0);
       u.lock=group.sort((a,b)=>score(b)-score(a))[0];
     }
   }else if(!u.lock||!group.includes(u.lock)){
     const score=m=>dist(m,u)+(edible(m)?0:310);
     u.lock=group.sort((a,b)=>score(a)-score(b))[0];
   }
   const q=u.lock||{x:p.x+144,y:p.y-87},d=dist(u,q)||1;
   const move=Math.min(Math.max(0,1-(u.lock&&!u.alert?q.r+42:0)/d),dt*(u.alert?1570:893+55*b)/d);
   if(d>8)u.side=q.x>u.x?1:-1;
   if(!data.reduced){u.trail.unshift(spot(u));u.trail.length=Math.min(6,u.trail.length)}
   u.x+=(q.x-u.x)*move;u.y+=(q.y-u.y)*move;
   keepInView(p,u);
   if(u.lock&&u.delay<=0&&!u.alert&&dist(u,q)<q.r+63){
     const food=edible(q);
     u.grab={...spot(q),t:0,foe:food?q.kind:null,width:q.w||82};
     if(food)hit(q,q.hp);
     else hit(q,blast(lv)/4);
     sfx('pop');
     u.delay=food?1.55-b*.11:3.5-b*.14;u.lock=null;
   }
 }
 function castSecond(id,p,r){
   const b=r.ranks[id][1];
   if(id==='asuka'){build(p);sfx('summon');return true}
   if(id==='saber'){
     if(r.ward)return false;
     r.ward=BattleSkills.ward(b,BattleSkills.ISLE_HIT);effect(p,'ward',p,1.1,{color:'#ffdb68'});sfx('save');
   }else if(id==='ana'){
     if(r.hp>=6)return false;
     r.hp=Math.min(6,r.hp+1);effect(p,'ward',p,1.1,{color:'#ff739b'});sfx('heart');
   }else if(id==='elsa'){
     const origin=p.spirits.elsa||p,reach=BattleSkills.frostReach(b),group=targets(p).filter(m=>dist(origin,m)<=reach+m.r);
     if(!group.length)return false;
     const life=frostTime(b);
     for(const m of group)control(m,'frozen',life);
     effect(p,'snow',origin,life,{reach});sfx('freeze');
     announce(p,id,'Deep Frost');
   }else{
     // Snapshot once. New spawns never join an existing moon.
     const group=targets(p);
     if(!group.length)return false;
     const q={x:p.cam.x+800,y:p.cam.y+442};
     effect(p,'moon',q,moonTime(b),{group,total:blast(level(r,id))/2});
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
     effect(p,'spikes',p.cam,1.72,{spikes,k,freeze:1.6+.24*talentRank(lv)});
     sfx('freeze');
   }else if(id==='asuka'){
     const unit=p.machine;
     BattleSkills.detonate(p,unit,unit.reach);
     p.machine=null;r.second.asuka=REBUILD;
     for(const m of [...alive(p),...(p.boss?[p.boss]:[])])if(dist(unit,m)<=unit.reach+m.r)hit(m,blast(lv));
     sfx('detonate');
   }else if(id==='ana'){
     const number=Math.min(8,lv),spent=new Map(),bounds=spot(p.cam);
     const sorted=group.sort((a,b)=>a===p.boss?-1:b===p.boss?1:dist(u,a)-dist(u,b));
     for(let i=0;i<number;i++){
       const q=sorted[i%sorted.length],a=Math.atan2(q.y-u.y,q.x-u.x)+.32*Math.floor(i/sorted.length);
       effect(p,'roseWind',u,4.6,{a,spent,k,bounds,index:i,direction:i%2?1:-1,seen:new Set()});
     }
     sfx('heart');
   }else if(id==='saber'){
     let best=-1,angle=0;
     for(const m of group){
       const a=Math.atan2(m.y-u.y,m.x-u.x);
       const count=group.reduce((n,f)=>n+(beamHits(a,u,f)?f===p.boss?100:f.elite?3:1:0),0);
       if(count>best){best=count;angle=a}
     }
     effect(p,'sword',u,1.6,{angle,k});sfx('note');
   }else{
     const life=danceTime(lv);
     p.dancer=effect(p,'dance',u,life,{lv,next:0,index:0,sky:spot(p.cam)});
     p.protect=Math.max(p.protect,life);sfx('cast');
   }
   return true;
 }
 function boundedHit(e,m,n,limit,hit){
   const prior=e.spent.get(m)||0;
   const amount=Math.max(0,Math.min(n,limit-prior));
   if(amount){e.spent.set(m,prior+amount);hit(m,amount)}
 }
 function moveWind(p,e,dt){
   const d=dt*390;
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
   effect(p,'slash',m,.32,{from,to:spot(e),a});
   e.last=m;e.index++;
   // Preserve the damage order of complete single-target talent casts.
   const perStrike=(2+.03*talentRank(e.lv))*scale(e.lv)/scale(Math.min(8,e.lv));
   for(const foe of pool)if(foe===m||BattleSkills.crosses(from,e,foe,21))hit(foe,perStrike);
   if(e.index%3===1)sfx('bolt');
 }
 function advance(p,e,dt,hit){
   const prev=e.t;
   e.t+=dt;
   const active=Math.min(e.life,e.t)-prev;
   if(e.kind==='sword'&&!e.fired&&e.t>=.86){
     e.fired=true;sfx('cast');
     for(const m of [...alive(p),...(p.boss?[p.boss]:[])])if(beamHits(e.angle,e,m))hit(m,94*e.k);
   }else if(e.kind==='spikes'&&!e.fired&&e.t>=.35){
     e.fired=true;
     for(const m of targets(p,e)){
       e.spikes.push({x:m.x-e.x,y:m.y-e.y,focus:true,seed:0});
       control(m,'frozen',e.freeze);hit(m,50*e.k);
     }
     p.bad=p.bad.filter(b=>!inArea(e,b));
   }else if(e.kind==='roseWind'){
     moveWind(p,e,active);
     for(const m of targets(p,e.bounds))if(!e.seen.has(m)&&dist(e,m)<85+m.r){
       e.seen.add(m);control(m,'root',2.35);
       if(!e.spent.has(m))push(p,m,146);
       boundedHit(e,m,37*e.k,54*e.k,hit);
     }
   }else if(e.kind==='moon'){
     for(const m of e.group){
       if(m!==p.boss&&m.hp<=0)continue;
       if(m===p.boss){
         // The dragon follows a flight path, so apply a displacement after its move.
         m.gravity={x:e.x,y:e.y,weight:(1-resist(m))*Math.min(1,e.t*3)};
       }else{
         const d=dist(m,e)||1;
         const step=Math.min(1,active*720*(1-resist(m))/d);
         m.x+=(e.x-m.x)*step;m.y+=(e.y-m.y)*step;
       }
       hit(m,e.total*active/e.life);
     }
   }else if(e.kind==='dance'){
     while(e.t+1e-8>=e.next&&e.next<e.life-1e-8){slash(p,e,hit);e.next+=.21}
     if(e.t>=e.life)p.dancer=null;
   }
 }
 function step(p,r,dt,hit){
   // The dragon has two complete health bars. Reward surviving between long
   // cooldowns without raising the damage of automatic projectiles.
   const impact=(m,n)=>hit(m,n*(m===p.boss?[4,3.5,3,2.5,2][r.party.length-1]:1));
   p.protect-=dt;p.shatter-=dt;p.chill-=dt;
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
     if(!r.second[id]&&id==='asuka'&&!p.machine)castSecond(id,p,r);
     else if(!r.second[id]&&id!=='asuka'&&castSecond(id,p,r)&&id!=='saber')r.second[id]=secondary(id,r.ranks[id][1]);
     if(id==='asuka'&&p.machine)chase(p,r,dt,impact);
     if(!r.clocks[id]&&ready&&talent(id,p,r,impact))r.clocks[id]=PERIOD;
   }
   if(p.magic.some(e=>e.kind==='bomb')){
     const dose=BattleSkills.irradiate(p,dt,[...alive(p),...(p.boss?[p.boss]:[])],hit,p,r.maxLife,p.protect>0||!!p.dancer);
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
 return {init,join,step,iceField,danceTime,pursue,thaw,push,level,control,resist,secondary,blast,scale,count,visible,
   frostTime,moonTime,names,PERIOD,REBUILD,ULTIMATE};
})();
