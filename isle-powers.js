'use strict';
// Dragon Isle specials run on the same simulation clock as movement and shots.
// The renderer never advances combat or schedules timers.
window.IslePowers=(()=>{
 const spec={
   elsa:['Blizzard',12],asuka:['Unit-02 Berserk',16],ana:['Rose Storm',15],
   saber:['Excalibur',14],lan:['Moon Dance',12]
 };
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const spot=p=>({x:p.x,y:p.y});
 const alive=p=>p.foes.filter(f=>f.hp>0);
 const duration=(id,r)=>spec[id][1]-(id==='elsa'?Math.min(5,r[1])*.35:0);
 function init(p,r){
   p.magic=[];p.chill=0;p.protect=0;p.call=null;p.nextCall=0;p.machine=null;p.shatter=0;
   r.clocks=r.clocks||{};
   r.party.forEach((id,i)=>{
     const v=r.clocks[id];
     r.clocks[id]=Number.isFinite(v)?clamp(v,0,spec[id][1]):2.5+1.4*i;
   });
 }
 function effect(p,kind,point,life,extra={}){
   const v={kind,...spot(point),life,t:0,...extra};
   p.magic.push(v);return v;
 }
 function thaw(p,m){
   if(!data.reduced)effect(p,'ice',m,.46);
   if(p.shatter<=0){sfx('sparkle');p.shatter=.35}
 }
 function push(p,m,length){
   const a=Math.atan2(m.y-p.y,m.x-p.x);
   const box=p.boss?{left:-60,right:1660,top:0,bottom:1000}:SnowIsland.box;
   m.x=clamp(m.x+Math.cos(a)*length,box.left,box.right);
   m.y=clamp(m.y+Math.sin(a)*length,box.top,box.bottom);
   m.slow=Math.max(m.slow,.75);
 }
 function beamHits(a,o,m){
   const x=m.x-o.x,y=m.y-o.y;
   return x*Math.cos(a)+y*Math.sin(a)>=-m.r&&Math.abs(x*Math.sin(a)-y*Math.cos(a))<=m.r+86;
 }
 function invoke(id,p,r,hit){
   const rank=Math.min(5,r.ranks[id][1]),unit=p.spirits[id];
   const scale=(1+.055*Math.min(12,r.ranks[id][0]+r.ranks[id][1]))*(id===r.order[0]?1.1:1);
   p.call={name:spec[id][0],color:Team.color(id),time:1.4};
   const group=alive(p);
   switch(id){
    case 'elsa':{
      const reach=602+50*rank;
      effect(p,'snow',p,2.5+.22*rank,{reach});
      for(const m of group)if(dist(m,p)<reach+m.r){
        m.frozen=m.elite?1.1:2.5+.22*rank;
        hit(m,2.1*scale);
      }
      // Nearby fireballs crystallise once, leaving later volleys dangerous.
      p.bad=p.bad.filter(b=>{
        if(dist(b,p)>reach*.75)return true;
        if(!data.reduced)effect(p,'ice',b,.43);
        return false;
      });
      if(p.boss){p.chill=Math.max(p.chill,1.65+.09*rank);hit(p.boss,5*scale)}
      sfx('freeze');break;
    }
    case 'asuka':
      p.machine={...spot(unit),start:spot(unit),t:0,meal:0,reach:282+rank*29,scale,
        lock:null,delay:0,trail:[],side:1,landed:false,alert:false};
      sfx('summon');break;
    case 'ana':
      if(r.hp<6)r.hp++;else p.protect=Math.max(p.protect,3.2);
      effect(p,'rain',p,2.6,{reach:475});
      for(const m of group)if(dist(m,p)<475+m.r)m.root=2.6;
      sfx('heart');break;
    case 'saber':{
      const pool=p.boss?[p.boss,...group]:group;
      let best=-1,angle=0;
      for(const m of pool){
        const a=Math.atan2(m.y-unit.y,m.x-unit.x);
        const count=pool.filter(f=>beamHits(a,unit,f)).length;
        if(count>best){best=count;angle=a}
      }
      effect(p,'sword',unit,1.6,{angle,scale,fired:false});sfx('note');break;
    }
    case 'lan':
      for(let i=0;i<3;i++)effect(p,'moon',p,1.15,{t:-i*.38,reach:712+rank*34,scale,pass:i,seen:new Set()});
      sfx('cast');break;
   }
 }
 function visiblePrey(p,m){
   if(p.boss)return m.x>62&&m.x<1538&&m.y>202&&m.y<842;
   if(!p.cam)return true;
   const projected=spot(m);
   keepInView(p,projected);
   return dist(m,projected)<m.r+50;
 }
 function keepInView(p,u){
   if(p.boss||!p.cam)return;
   const x=clamp(u.x-p.cam.x,89,1511);
   const top=x>480&&x<1120?333:263;
   u.x=p.cam.x+x;
   u.y=p.cam.y+clamp(u.y-p.cam.y,top,x<453?642:803);
 }
 function chase(p,u,dt,hit){
   u.t+=dt;u.delay-=dt;
   if(u.t<.5)return;
   if(!u.landed){u.landed=true;effect(p,'blast',u,.43,{reach:188});sfx('bridge')}
   if(u.t<5){
     if(u.delay>0)return;
     // Close the final dash on the boss, even if another add just spawned.
     if(p.boss&&u.t>=3.55)u.lock=p.boss;
     if(!u.lock||u.lock.hp<=0||(!p.boss&&!visiblePrey(p,u.lock))){
       const group=alive(p).filter(m=>visiblePrey(p,m));
       // Prefer an edible monster. A large target can be rammed repeatedly.
       const score=m=>dist(m,u)+(m.kind==='guard'&&u.meal<6?400:0);
       u.lock=group.sort((a,b)=>score(a)-score(b))[0]||p.boss;
     }
     const q=u.lock||{x:p.x+Math.cos(u.t*5)*196,y:p.y+Math.sin(u.t*5)*151};
     const d=dist(u,q)||1,step=Math.min(d,dt*1380);
     u.side=q.x>u.x?1:-1;
     if(!data.reduced){u.trail.unshift(spot(u));u.trail.length=Math.min(9,u.trail.length)}
     u.x+=(q.x-u.x)*step/d;u.y+=(q.y-u.y)*step/d;
     keepInView(p,u);
     if(u.lock&&dist(u,q)<q.r+52){
       const edible=q!==p.boss&&!q.elite&&q.kind!=='guard'&&u.meal<6;
       if(edible){
         u.meal++;effect(p,'catch',q,.34,{target:u,foe:q.kind,width:q.w});
         hit(q,q.hp);u.delay=.1;
       }else{
         hit(q,(q===p.boss?7.2:14)*u.scale);u.delay=.48;
         const a=Math.atan2(u.y-q.y,u.x-q.x)+1.12;
         u.x=q.x+Math.cos(a)*(q.r+105);u.y=q.y+Math.sin(a)*(q.r+105);
         if(p.boss){u.x=clamp(u.x,81,1519);u.y=clamp(u.y,255,794)}
         effect(p,'blast',q,.27,{reach:96});
       }
       u.lock=null;
     }
   }else if(u.t<6){
     if(!u.alert){u.alert=true;u.trail=[];sfx('tap')}
   }else{
     for(const m of alive(p))if(dist(m,u)<u.reach+m.r)hit(m,29*u.scale);
     if(p.boss&&dist(u,p.boss)<u.reach+p.boss.r)hit(p.boss,52*u.scale);
     effect(p,'blast',u,.86,{reach:u.reach});p.machine=null;sfx('save');
   }
 }
 function step(p,r,dt,hit){
   p.nextCall-=dt;p.protect-=dt;p.shatter-=dt;p.chill-=dt;
   if(p.call&&(p.call.time-=dt)<=0)p.call=null;
   const ready=p.boss||p.foes.some(m=>m.hp>0);
   for(const id of r.party){
     r.clocks[id]=Math.max(0,(r.clocks[id]??(2+r.party.length))-dt);
     if(r.clocks[id]||!ready||p.nextCall>0)continue;
     invoke(id,p,r,hit);
     r.clocks[id]=duration(id,r.ranks[id]);p.nextCall=1.48;
   }
   if(p.machine){
     keepInView(p,p.machine);
     chase(p,p.machine,dt,hit);
     if(p.machine)keepInView(p,p.machine);
   }
   for(const e of p.magic){
     e.t+=dt;if(e.t<0)continue;
     if(e.kind==='sword'&&!e.fired&&e.t>=.86){
       e.fired=true;sfx('cast');
       for(const m of alive(p))if(beamHits(e.angle,e,m))hit(m,31*e.scale);
       if(p.boss&&beamHits(e.angle,e,p.boss))hit(p.boss,63*e.scale);
     }
     if(e.kind==='moon'){
       const radius=e.reach*e.t/e.life;
       for(const m of p.boss?[...alive(p),p.boss]:alive(p)){
         if(e.seen.has(m)||Math.abs(dist(m,e)-radius)>m.r+42)continue;
         e.seen.add(m);hit(m,(m===p.boss?9:5)*e.scale);
         if(m!==p.boss&&!m.frozen)push(p,m,54);
       }
       if(e.pass===0)p.bad=p.bad.filter(b=>Math.abs(dist(e,b)-radius)>b.r+35);
     }
   }
   p.magic=p.magic.filter(e=>e.t<e.life);
 }
 return {init,step,thaw,push,duration};
})();
