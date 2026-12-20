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
 const count=(id,a)=>{
   const k=Math.min(10,a);
   if(id==='saber')return 2+2*Math.floor(k/2);
   if(id==='lan')return Math.min(10,1+k);
   return 2+Math.floor(k*(id==='ana'?.6:.8));
 };
 const bounces=a=>Math.min(3,1+Math.floor(a/4));
 const frostTime=b=>1+Math.min(4,b);
 const moonTime=b=>3+Math.min(4,b)*.5;
 const power=(id,a)=>base[id]*(1+.04*Math.min(a,10)+.035*Math.sqrt(Math.max(0,a-10)))*
   (id==='saber'?1+.32*Math.min(a,10):1);
 function crosses(a,b,m,width){
   const dx=b.x-a.x,dy=b.y-a.y;
   const u=Math.max(0,Math.min(1,((m.x-a.x)*dx+(m.y-a.y)*dy)/(dx*dx+dy*dy||1)));
   return Math.hypot(m.x-a.x-u*dx,m.y-a.y-u*dy)<=width+m.r;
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
   const n=count('saber',a);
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
     return {...polar(origin,angle,151),a:angle,charging};
   }
   ring.angle=(ring.angle+dt*2.39)%TAU;
   const release=ring.left<=1e-8;
   p.swords=[];
   for(let i=0;i<n;i++){
     const b=blade(i,n);
     if(release){
       p.shots.push({...b,kind:'pierce',id:'saber',angle:b.a,damage:damage*1.8,age:0,size:83,hits:new Set()});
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
     const shot={...point(origin),id,kind,to,angle,side,damage,age:0,size:id==='saber'?73:id==='asuka'?56:46};
     if(kind==='bud'){
       // The parent is purely a carrier. Its three children cannot enter this branch.
       shot.angle=angle+side*.27;shot.travel=0;shot.index=i;
     }else if(kind==='rocket'){shot.x-=35;shot.y-=40}
     p.shots.push(shot);
   }
 }
 function advance(p,dt,group,hit,slow){
   const next=[],old=p.shots;
   for(const b of old){
     if(p.shots!==old)break; // dragon phase change
     b.age+=dt;
     if(b.kind==='pierce'){
       const end=polar(b,b.angle,1260*dt);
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
       const d=Math.min(SPLIT-b.travel,400*dt);
       b.travel+=d;Object.assign(b,polar(b,b.angle,d));
       if(b.travel<SPLIT-1e-6){next.push(b);continue}
       const pool=p.focusRoses&&b.to===p.boss?[b.to]:[b.to,...group.filter(m=>m!==b.to&&!(m.hp<=0))];
       for(let j=0;j<3;j++){
         const to=pool[j%pool.length];
         const q=polar(b,b.angle+(j-1)*1.43,24);
         next.push({...q,id:'ana',kind:'rose',to,angle:direction(q,to),side:j-1,
           damage:b.damage*.9,age:0,size:34});
       }
       p.magic.push({kind:'bloom',...point(b),life:.33,t:0});
       continue;
     }
     const speed={rocket:579,lance:685,sword:800,rose:606}[b.kind];
     b.angle=direction(b,b.to)+b.side*(b.kind==='rose'?1.13:.36)*Math.max(0,1-3*b.age);
     if(range(b,b.to)>speed*dt+b.to.r+5){
       Object.assign(b,polar(b,b.angle,speed*dt));next.push(b);continue;
     }
     const direct=b.to;
     hit(direct,b.damage,b.kind,b);
     const radius=b.kind==='rocket'?ROCKET:b.kind==='lance'?71:0;
     if(b.kind==='lance')slow(direct);
     if(!radius)continue;
     p.magic.push({kind:b.kind==='rocket'?'burst':'chill',...point(direct),reach:radius,life:.42,t:0});
     for(const m of group)if(m!==direct&&!(m.hp<=0)&&range(m,direct)<=radius+m.r){
       if(b.kind==='lance')slow(m);
       hit(m,b.damage*(b.kind==='rocket'?.65:.5),'splash');
     }
   }
   if(p.shots===old)p.shots=next;
 }
 return {names,ORBIT,PAIR,BEAM,ROCKET,SPLIT,base,interval,count,bounces,frostTime,moonTime,power,crosses,light,orbit,cast,advance};
})();
