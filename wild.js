'use strict';
window.WildHunt=(()=>{
 // Type, name, resistance, aura, attack range, recovery.
 const types={
   guard:['guard','Forest King',.2,'#ffbf35',300,2.8],
   mage:['mage','Storm Mage',.3,'#d295ff',530,3.25],
   hawk:['wing','Wind Talon',.4,'#5ffded',495,3.4],
   nova:['spark','Sun Flare',.5,'#ff7649',410,3.2],
   briar:['guard','Briar Knight',.55,'#73eb8a',490,3.6],
   eclipse:['mage','Night Weaver',.6,'#b5a2ff',530,3.65]
 };
 const order=Object.keys(types),TAU=2*Math.PI;
 const guardFor={elsa:'eclipse',ana:'briar',lan:'hawk',saber:'guard',asuka:'nova'};
 // Count completed rescues, including "Later" and pre-palace save parties.
 function stage(r){
   const rescued=new Set([...(r.rescued||[]),...r.party.slice(1)]);
   return Math.min(4,rescued.size+1);
 }
 const M=window.SkillBook.values.enemy;
 const factor=t=>t?M.rescue[t-1]:2;
 const lifeKey=(tier,boss)=>tier?'palace':boss?'reinforcement':'wild';
 function health(r,tier,boss){
   const n=r.party.length;
   const extra=tier?39*n+6*Math.min(20,r.level):boss?13*n:18*n+4*Math.min(22,r.level);
   const base=M[lifeKey(tier,boss)]+extra;
   return Math.max(1,Math.round(factor(tier)*Math.round(base*growth(r))));
 }
 const frequency=t=>[2.6,2.6,3.2,3.75,4.8][t]||2.6;
 const extraRays=t=>Math.max(0,t-1)*3;
 const growth=r=>1+Math.min(1200,r.elapsed||0)/3000;
 const range=(m,p)=>Math.hypot(m.x-p.x,m.y-p.y);
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 function record(m){
   const {x,y,hp,max,type,fire,scale,tier}=m;
   return {x,y,hp,max,type,fire,scale,tier,base:M[m.lifeKey],multiplier:factor(tier),...BattleSkills.ailments(m)};
 }
 function valid(m){
   return m&&order.includes(m.type)&&Number.isFinite(m.x)&&Number.isFinite(m.y)&&
    Math.abs(m.x)<8200&&Math.abs(m.y)<5600&&Number.isFinite(m.hp)&&Number.isFinite(m.max)&&m.hp>0&&m.hp<=m.max;
 }
 function spawn(p,r,saved=null,type=null){
   const inside=p.boss||p.room;
   const id=saved?.type||type||order[(r.spawned||0)%order.length];
   if(!saved&&!p.room)r.spawned=(r.spawned||0)+1;
   const [kind,name,resist,color]=types[id],scale=growth(r);
   const tier=p.room?stage(r):0;
   const hp=health(r,tier,p.boss);
   const right=p.x<(inside?800:SnowIsland.width/2),above=p.y<(inside?500:SnowIsland.height/2);
   const x=inside?(p.room?1185:right?1420:180):p.x+(right?585:-585);
   const y=inside?(p.room?495:above?663:309):p.y+(above?169:-169);
   const m={x,y,kind,name,lifeKey:lifeKey(tier,p.boss),resist:tier?[0,.2,.35,.5,.6][tier]:resist,color,type:id,elite:true,guardian:!!p.room,tier,hp,max:hp,
     r:p.room?88:57,w:p.room?237:154,fire:1.1/frequency(tier),flash:0,phase:0,root:0,slow:0,frozen:0,scale};
   if(saved){
     BattleSkills.restoreAilments(m,saved);
     Object.assign(m,{x:saved.x,y:saved.y,hp:saved.hp,max:saved.max});
     // An editor change while away from a room should preserve the HP fraction.
     // With the same settings, keep the original roll and time scaling intact.
     const base=saved.base??window.SkillBook.byKey.get('enemy.'+m.lifeKey).initial;
     const multiplier=saved.multiplier??(tier?window.SkillBook.byKey.get('enemy.rescue').initial[tier-1]:2);
     if(p.room&&saved.tier!==tier||base!==M[m.lifeKey]||multiplier!==factor(tier)){
       m.hp=saved.hp/saved.max*hp;m.max=hp;
     }else if(Number.isFinite(saved.scale))m.scale=clamp(saved.scale,1,1.4);
     m.fire=Number.isFinite(saved.fire)?clamp(saved.fire,0,5):1/frequency(tier);
   }else if(!p.room){
     p.cue=2.2;p.text=name;
     if(!p.boss)say('A little boss is coming!');
   }
   p.foes.push(m);return m;
 }
 function populate(p,r,dt){
   if(p.room)return;
   const dragon=!!p.boss,phase=r.bar===2?2:r.bar===3?1:0;
   p.wardenIn=Math.max(0,p.wardenIn-dt);
   const cap=dragon?[1,2,3][phase]:Math.min(3,2+Math.floor(r.elapsed/180));
   if(p.wardenIn>0||p.foes.filter(m=>m.elite).length>=cap)return;
   spawn(p,r);
   p.wardenIn=dragon?[24,19,15][phase]:Math.max(17,26-r.elapsed*.01);
 }
 function step(m,p,dt,{hurt,fireball,ring,approach,turn},r){
   const id=m.type,d=range(m,p),scale=growth(r);
   if(scale>m.scale){
     const change=scale/m.scale;m.hp*=change;m.max*=change;m.scale=scale;
   }
   const [,,,,reach,rest]=types[id],speed=(1+(scale-1)*.6)*(1+.08*Math.max(0,m.tier-1));
   // Keep the warning readable while shortening the entire attack cycle.
   const cycle=(rest/speed+1.2)/frequency(m.tier),warning=Math.min(1.2,cycle*.82);
   if(m.mark){
     if((m.mark.t-=dt)>0)return;
     const q=m.mark,a=turn(m,q);
     if(id==='mage'||id==='nova'){
       const n=id==='mage'?5:11;
       for(let i=0;i<n;i++)fireball(m,a+(id==='mage'?(i-2)*.26:i*Math.PI*2/n),209*speed,22);
     }else if(id==='hawk'){
       const dx=q.x-m.x,dy=q.y-m.y,t=clamp(((p.x-m.x)*dx+(p.y-m.y)*dy)/(dx*dx+dy*dy||1),0,1);
       if(Math.hypot(p.x-m.x-dx*t,p.y-m.y-dy*t)<72)hurt();
       m.x=q.x;m.y=q.y;ring(q,'#66ffff',119);
     }else if(id==='eclipse'){
       if(Math.min(Math.abs(p.x-q.x),Math.abs(p.y-q.y))<54)hurt();
       ring(q,'#e788ff',153);
     }else{
       if(id==='guard'){m.x=q.x;m.y=q.y}
       for(const zone of q.zones){
         ring(zone,m.color,zone.r,.59);if(range(zone,p)<zone.r+9)hurt();
       }
     }
     const rays=extraRays(m.tier);
     for(let j=0;j<rays;j++)fireball(m,TAU*j/rays,139*speed,17);
     m.fire=Math.max(0,cycle-(q.warning||warning)+q.t);m.mark=null;sfx('cast');
   }else{
     m.fire-=dt;
     if(d<reach*1.22&&m.fire<=0){
       const q=m.mark={x:p.x,y:p.y,t:Math.max(.01,warning+Math.max(-dt,m.fire)),warning};
       if(id==='guard')q.zones=[{x:q.x,y:q.y,r:145}];
       if(id==='briar')q.zones=[-1,0,1].map(i=>({x:q.x+201*i,y:q.y+93*i,r:99}));
     }else if(d>reach*.45){
       approach(m,p,(d>810?540:185*speed)*(m.slow>0 ? .82 : 1)*(1-(m.iceSlow||0))*(1-r.help*.1)*dt);
     }
   }
 }
 function draw(p,m,{circle,sprite,stroke}){
   const q=m.mark,id=m.type,c=p.ctx;
   if(q){
     const rays=extraRays(m.tier),origin=id==='hawk'||id==='guard'?q:m;
     for(let j=0;j<rays;j++){
       const a=TAU*j/rays;
       stroke(origin.x,origin.y,{x:origin.x+204*Math.cos(a),y:origin.y+204*Math.sin(a)},5,'#fff6aa');
     }
     if(q.zones){
       for(const zone of q.zones){
         circle(zone.x,zone.y,zone.r,'#fa305950','#fff989',5);
         circle(zone.x,zone.y,zone.r*(1-q.t/q.warning),null,'#dc2758',6);
       }
     }else if(id==='hawk'){
       stroke(m.x,m.y,q,125,'#fe265f66');stroke(m.x,m.y,q,7,'#fff599');
     }else if(id==='eclipse'){
       stroke(p.cam.x,q.y,{x:p.cam.x+1600,y:q.y},96,'#cd275a77');
       stroke(q.x,p.cam.y,{x:q.x,y:p.cam.y+1000},96,'#cd275a77');
     }else{
       const n=id==='mage'?5:11;
       for(let i=0;i<n;i++){
         const a=Math.atan2(q.y-m.y,q.x-m.x)+(id==='mage'?(i-2)*.26:i*Math.PI*2/n);
         stroke(m.x,m.y,{x:m.x+340*Math.cos(a),y:m.y+340*Math.sin(a)},6,'#ffc645');
       }
     }
   }
   const x=m.x,y=m.y-m.w*.57;
   circle(x,m.y,m.w*.51,null,m.color,5);
   stroke(x-78,y,{x:x+78,y},21,'#382150');
   stroke(x-78,y,{x:x-78+156*Math.max(0,m.hp)/m.max,y},13,m.color);
   c.save();c.textAlign='center';c.font='bold 21px Trebuchet MS';c.lineWidth=5;
   c.strokeStyle='#331556';c.fillStyle='white';
   const label=m.name+' · RES '+Math.round(m.resist*100)+'%';
   c.strokeText(label,x,y-18);c.fillText(label,x,y-18);c.restore();
   sprite('star',x,y-57,m.guardian?52:36);
 }
 return {types,health,frequency,guardFor,valid,record,spawn,populate,step,draw,growth,stage,factor};
})();
