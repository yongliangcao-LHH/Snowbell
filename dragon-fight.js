'use strict';
// Coordinates here are in the fixed arena, independent of the overworld scale.
window.SkyDragon=(()=>{
 const previous=[725,1175,1740,2190,2625],legacyHealth=previous.map(h=>h*5),health=previous.map(h=>h*10),old=[580,940,1390,1750,2100];
 const sin=Math.sin,cos=Math.cos,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
 const fraction=(x,n)=>clamp(x/n,0,1);
 const M=window.SkillBook.values.enemy;
 const maximum=1e7; // 100,000 base HP × the largest editable multiplier.
 const single=r=>r.myth&&r.seals<4;
 function capacity(r,bar){
   const scale=!r.myth?M.dragon[bar-1]:single(r)?M.gates[r.seals]:M.wukong[bar-1];
   return Math.max(1,Math.round(r.baseLife*scale));
 }
 // Keep the original party size even for custom profiles with duplicate values.
 function reconcile(r){
   if(!r.baseLife)return !r.maxLife&&!r.bossParty;
   const size=r.bossParty??(health.indexOf(r.baseLife)+1);
   if(!Number.isInteger(size)||size<1||size>5||!Number.isFinite(r.baseLife)||r.baseLife<=0||r.baseLife>100000)return false;
   r.bossParty=size;r.baseLife=M.base[size-1];
   if(r.maxLife){
     const cap=capacity(r,r.bar);
     if(!Number.isFinite(cap))return false;
     if(r.maxLife!==cap)r.life=r.life/r.maxLife*cap;
     r.maxLife=cap;
   }
   return true;
 }
 function start(r){
   r.bossParty ||= health.indexOf(r.baseLife)+1||r.party.length;
   r.baseLife=M.base[r.bossParty-1];
   r.bar=1;r.shift=0;r.life=r.maxLife=capacity(r,1);
 }
 function rebirth(r){
   const was=r.maxLife;
   r.maxLife=Math.round(was*1.5);
   r.life=Math.ceil(r.life*r.maxLife/was);
 }
 function upgrade(r){
   if(!r.maxLife)return;
   const tier=Math.max(old.indexOf(r.maxLife),previous.indexOf(r.maxLife));
   if(tier>=0){
     r.life=Math.ceil(r.life*legacyHealth[tier]/r.maxLife);
     r.maxLife=legacyHealth[tier];
   }
   r.fury=r.life<=r.maxLife/2;
 }
 function upgradeSix(r){
   if(!r.maxLife)return;
   const i=legacyHealth.findIndex(h=>(r.reborn?Math.round(h*1.5):h)===r.maxLife);
   const next=i<0?2*r.maxLife:health[i]*(r.reborn?1.5:1);
   r.life=Math.ceil(r.life*next/r.maxLife);
   r.maxLife=next;
 }
 function upgradeSeven(r){
   // The old first bar covered both I and II. Preserve the fraction of the
   // current stage and its ordinal, including a save made during a reveal.
   r.v=8;r.myth=false;r.seals=0;r.cleared=r.crowns>0;r.bar=1;r.shift=0;
   if(r.maxLife){
     r.baseLife=r.reborn?Math.round(r.maxLife/1.5):r.maxLife;
     r.bar=r.reborn?3:r.life<=r.maxLife/2?2:1;
     const remaining=r.life/r.maxLife*(r.bar===2?2:1);
     r.maxLife=r.baseLife*[1,2,4][r.bar-1];
     r.life=Math.ceil(remaining*r.maxLife);
   }
   delete r.fury;delete r.reborn;
 }
 function upgradeEight(r){
   r.v=9;
   if(!r.myth||r.seals!==4||!r.maxLife||r.bar<2||r.bar>3||
      r.maxLife!==r.baseLife*(r.bar+1)||!Number.isFinite(r.life))return;
   // The old reveal installed the next bar halfway through its three seconds.
   // Resume the remaining time with the previous, empty bar still on screen.
   if(r.shift>0&&r.shift<=1.5&&r.life===r.maxLife){
     r.bar--;r.life=0;
   }else r.life*=1.5;
   r.maxLife=r.baseLife*[2,4.5,6][r.bar-1];
 }
 const frequency=r=>r.bar===2?4.8:r.bar===3?3.6:2.5;
 function strike(p,r,n,quiet=false){
   if(r.shift>0||!r.life)return;
   if(p.boss.guard>0)n*=.5;
   r.life=Math.max(0,r.life-n);if(!quiet)p.boss.flash=.09;
   if(!r.life){
     r.shift=3;p.call=null;p.cue=0;p.hud='';p.bad=[];p.warnings=[];
     sfx(!r.myth?'roar':single(r)||r.bar===3?'note':'summon');
   }
 }
 // The first two dragon bars refill at the midpoint. Every final bar
 // stays empty for the full interval before the victory sequence.
 function transition(p,r,dt){
   const was=r.shift;
   if(!was)return false;
   r.shift=was-dt<=1e-8?0:was-dt;
   if(!r.life&&(single(r)||r.bar===3))return !r.shift;
   const change=r.myth?!r.shift:was>1.5&&r.shift<=1.5;
   if(change){
     r.bar++;r.life=r.maxLife=capacity(r,r.bar);
     p.pattern=0;p.fire=r.myth?.45:1.15/frequency(r);p.spawn=2;p.foes=[];p.wardenIn=13;
     p.shots=[];p.magic=[];p.iceTrail=[];p.dancer=null;p.call=null;p.chill=0;p.hud='';
     if(r.myth){
       p.control=null;p.controlGrace=0;p.fx=[];p.swords=[];p.exposed=false;
       p.boss.facing=p.x<1251?-1:1;
     }
     if(p.machine){p.machine.lock=null;p.machine.grab=null}
     Object.assign(p.boss,{x:1251,y:460,frozen:0,poison:0,venom:0,root:0,slow:0,iceSlow:0,
       gravity:null,drift:null,flash:0,guard:0,form:null,channel:null,pose:0,action:null,lift:0});
     if(!r.myth)say('The dragon is back!');
     sfx(r.bar===2&&!r.myth?'freeze':'cast');
   }
   if(!r.shift)p.hit=1.4;
   return change||!r.shift;
 }
 const opacity=r=>!r.shift?1:r.shift>1.5?fraction(r.shift-1.65,1.35):fraction(1.45-r.shift,1.3);
 function queue(p,r){
   const b=p.boss;
   const ice=r.bar===2,advanced=r.bar>1;
   const moves=ice?['nova','cross','dive','meteor','sweep','summon','fan','lanes']:
     advanced?['fan','meteor','sweep','dive','summon','cross']:['fan','meteor','beam','lanes'];
   const kind=moves[p.pattern++%moves.length];
   const origin={x:b.x-136,y:b.y+38},a=Math.atan2(p.y-origin.y,p.x-origin.x);
   const add=(time,x=p.x,y=p.y,extra={})=>p.warnings.push({x,y,origin,a,kind,time,max:time,r:132,...extra});
   if(kind==='cross'||kind==='lanes'){
     add(1.57,p.x,p.y,{r:54});
     if(p.pattern===4&&!advanced)say('Look out for the red lines!');
   }else if(kind==='nova'){
     for(let i=0;i<3;i++)add(1.08+i*.48,p.x,p.y,{rays:14,a:a+i*.16});
   }else if(kind==='fan'){
     add(.95,p.x,p.y,{rays:advanced?7:5});
     if(advanced)add(1.51,p.x,p.y,{rays:6});
   }else if(kind==='meteor'){
     add(1.62);
     if(advanced){
       const sign=p.x<800?1:-1;
       for(let i=1;i<=2;i++)add(1.62+.34*i,p.x+sign*i*257,clamp(p.y+((i===1)?109:-89),237,758));
     }
   }else if(kind==='summon'){
     for(const x of [172,1428])add(1.52,x,p.y>480?266:710,{r:98});
   }else if(kind==='dive')add(1.65,p.x,p.y,{start:{x:b.x,y:b.y},r:164});
   else add(kind==='sweep'?1.38:1.68);
   p.fire=(ice?1.96:advanced?2.2:2.75)+(r.party.length<3?(advanced ? .48 : .6):0);
   if(kind==='sweep'||kind==='dive'||kind==='nova')p.fire=Math.max(p.fire,kind==='sweep'?3.22:2.81);
   // Increase the cadence of new patterns, preserving each wind-up.
   p.fire/=frequency(r);
   if(p.pattern===2&&!ice)say('Watch out for fire!');
 }
 // Identical center lines for warnings and collision checks.
 const lanes=w=>w.kind==='cross'?[w.y]:[w.y-257,w.y,w.y+257];
 const ray=(w,i)=>w.kind==='nova'?w.a+i*Math.PI*2/w.rays:w.a+(i-(w.rays-1)/2)*.24;
 const sweepAngle=w=>w.a-.49+.98*fraction(-w.time,1.56);
 function tick(p,r,dt,{hurt,fireball,ring,spawn}){
   const b=p.boss;
   b.flash-=dt;
   for(const status of ['root','frozen','slow'])b[status]=Math.max(0,(b[status]||0)-dt);
   if(b.frozen||b.root)return;
   const d=dt*(p.chill>0 ? window.SkillBook.values.elsa.pace/100 : b.slow>0 ? .82 : 1);
   p.flight+=d*(1-(b.iceSlow||0));
   b.x=1220+126*cos(p.flight*.59);b.y=475+130*sin(p.flight*.85);
   if(b.gravity){
     const q=b.gravity;
     b.x+=(q.x-b.x)*q.weight;b.y+=(q.y-b.y)*q.weight;
     b.gravity=null;
   }
   if(b.drift){
     b.x+=b.drift.x;b.y+=b.drift.y;
     const decay=Math.exp(-dt*4);
     b.drift.x*=decay;b.drift.y*=decay;
     if(Math.hypot(b.drift.x,b.drift.y)<1)b.drift=null;
   }
   if((p.fire-=d)<=0){const carry=p.fire;queue(p,r);p.fire+=carry}
   for(const w of p.warnings){
     w.time-=d;
     if(w.kind==='dive'){
       const t=fraction(-w.time,.39),back=fraction(-w.time-.54,.58);
       const x=w.start.x+(w.x-w.start.x)*t,y=w.start.y+(w.y-w.start.y)*t;
       b.x=x+(b.x-x)*back;b.y=y+(b.y-y)*back-Math.sin(Math.PI*back)*137;
     }
     if(w.time>0||w.fired)continue;
     const once=w.kind!=='sweep';
     if(!w.began){sfx('cast');w.began=true}
     if(w.kind==='lanes'||w.kind==='cross'){
       if(lanes(w).some(y=>Math.abs(p.y-y)<w.r+12)||w.kind==='cross'&&Math.abs(p.x-w.x)<w.r+12)hurt();
     }else if(w.kind==='fan'||w.kind==='nova'){
       for(let i=0;i<w.rays;i++)fireball(w.origin,ray(w,i),r.bar===2?284:r.bar===3?252:217,w.kind==='nova'?23:29);
     }else if(w.kind==='summon'){
       spawn(w);
     }else if(w.kind==='meteor'||w.kind==='dive'){
       if(w.kind==='dive'&&w.time>-.39)continue;
       ring(w,'#ff812c',w.r*1.2,.73);
       if(Math.hypot(p.x-w.x,p.y-w.y)<w.r+12)hurt();
     }else{
       const a=once?w.a:sweepAngle(w);
       const dx=p.x-w.origin.x,dy=p.y-w.origin.y;
       if(Math.abs(dx*sin(a)-dy*cos(a))<87&&cos(a)*dx+sin(a)*dy>=0)hurt();
     }
     w.fired=once||w.time<=-1.56;
   }
   p.warnings=p.warnings.filter(w=>w.time>-(w.kind==='sweep'?1.56:w.kind==='dive'?1.13:.36));
   if(Math.hypot(p.x-b.x,p.y-b.y)<151&&!p.warnings.some(w=>w.kind==='dive'))hurt();
 }
 function warnings(p,r,{circle,sprite,stroke,polar}){
   const c=p.ctx;
   for(const w of p.warnings){
     const fire=w.time<=0;
     if(w.kind==='lanes'||w.kind==='cross'){
       const mark=(x,y,to)=>{
         stroke(x,y,to,2*w.r,fire?'#ed4468':'#bf134766');
         stroke(x,y,to,fire?43:6,fire?'#fff':'#ffeb91');
       };
       for(const y of lanes(w))mark(0,y,{x:1600,y});
       if(w.kind==='cross')mark(w.x,0,{x:w.x,y:1000});
     }else if(w.kind==='beam'||w.kind==='sweep'){
       const a=w.kind==='sweep'?sweepAngle(w):w.a;
       const q=w.origin,to=polar(q,a,1950);
       if(w.kind==='sweep'&&!fire){
         c.beginPath();c.moveTo(q.x,q.y);c.arc(q.x,q.y,1920,w.a-.49,w.a+.49);
         c.closePath();c.fillStyle='#e52a4d33';c.fill();
         stroke(q.x,q.y,polar(q,w.a+.49,1920),6,'#ffdd9e');
       }
       stroke(q.x,q.y,to,142,fire?'#ff5634':'#ce174974');
       stroke(q.x,q.y,to,fire?93:7,fire?'#ffde71':'#fff6ae');
       if(fire)stroke(q.x,q.y,to,35,'#fff');
     }else if(w.kind==='fan'||w.kind==='nova'){
       if(!fire){
         for(let i=0;i<w.rays;i++)stroke(w.origin.x,w.origin.y,polar(w.origin,ray(w,i),231),7,'#ffeb92');
         sprite(r.bar===2?'frost':'fire',w.origin.x,w.origin.y,99);
       }
     }else if(w.time>-.54){
       if(w.kind==='dive')stroke(w.start.x,w.start.y,w,70,'#fe375352');
       circle(w.x,w.y,w.r,fire?'#ff7a2ccc':w.kind==='summon'?'#9d49c992':'#fe37536a','#fff68c',6);
       circle(w.x,w.y,fraction(w.max-w.time,w.max)*w.r,null,'#912e59',6);
       sprite(w.kind==='summon'?'guard':w.kind==='dive'?(r.bar===2?'rebirth':'fury'):r.bar===2?'frost':'fire',w.x,w.y,fire?149:91);
     }
   }
 }
 function draw(p,r,{circle,sprite,stroke,shadow,polar}){
   const c=p.ctx,b=p.boss,soft=data.reduced;
   const ice=r.bar===2,base=ice?496:r.bar===3?468:444,turn=r.shift>0?sin(r.shift*Math.PI/3):0;
   const y=b.y-32-turn*(soft?0:121),x=b.x;
   shadow(b,429,162);
   if(b.flash>0)circle(x,y,168,'#fff6b583');
   if(r.bar>1){
     const aura=c.createRadialGradient(x,y,93,x,y,322);
     aura.addColorStop(0,ice?'#bdffffe0':'#fff994e0');aura.addColorStop(.64,ice?'#4987ffdf':'#ff432998');aura.addColorStop(1,'#ff6d2d00');
     circle(x,y,322,aura);
     if(ice){
       circle(x,y,224,null,'#ffe9a3',4);
       for(let i=0;i<7;i++){
         const a=i*Math.PI*2/7+(soft?0:p.flight*.75);
         sprite('frost',x+224*cos(a),y+224*sin(a),52,a+Math.PI/2);
       }
     }
   }
   if(ice){
     c.save();c.translate(x,y);c.rotate(soft?0:p.flight*.29);
     for(let i=0;i<12;i++){
       c.rotate(Math.PI/6);
       stroke(0,-212,{x:0,y:-234},4,'#d7ffff');
       if(i%3===0)sprite('star',0,-240,42);
     }
     c.restore();
   }
   sprite(ice?'rebirth':r.bar===3?'fury':'dragon',x,y,base);
   if(r.bar>1){
     const n=soft?4:15;
     for(let i=0;i<n;i++){
       const a=i*2.4+(soft?0:p.flight*.43),d=203+turn*(42+i*8)+22*sin(a*4);
       sprite(ice?'sparkle':'fire',x+d*cos(a),y+d*sin(a),i%3?16:26,a);
     }
   }
   if(p.chill>0){circle(x,y,183,'#72deff33','#dbffff',6);sprite('frost',x-127,y-117,72)}
 }
 return {get health(){return M.base},reconcile,maximum,rebirth,upgrade,upgradeSix,upgradeSeven,upgradeEight,start,single,capacity,frequency,strike,transition,opacity,tick,draw,warnings};
})();
