'use strict';
// Enemy spells own their targets and timers. Nothing here equips a hero passive,
// mutates a hero's cooldowns or sends friendly projectiles through enemy logic.
window.MythFight=(()=>{
 const TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const point=({x,y})=>({x,y}),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x);
 const polar=(o,a,d)=>({x:o.x+Math.cos(a)*d,y:o.y+Math.sin(a)*d});
 const inside=q=>({x:clamp(q.x,136,1464),y:clamp(q.y,284,733)});
 const M=window.SkillBook.values.enemy;
 const echoes={
   elsa:['Ice Volley','Deep Frost','Ice Spires','Chill'],
   ana:['Rose Ring','Rose Storm'],
   saber:['Blade Dance','Sun Shield','Excalibur','Shield'],
   lan:['Moonlight','Full Moon','Guard']
 };
 const spells=Object.entries(echoes).flatMap(([id,names])=>names.map(name=>({id,name})));
 const durations={Frozen:1.92,Rooted:2.24,Chilled:3.2,Pulled:3.12};
 const controls={frost:'Frozen',spike:'Frozen',wind:'Rooted',pull:'Pulled',chill:'Chilled'};
 function afflict(p,r,type){
   if(p.controlGrace>0||window.IslePowers?.invulnerable(p,r))return;
   const left=durations[type];
   p.control={type,left};p.controlGrace=left+.58;
   // A landed control sets up one telegraphed strike after normal hit recovery.
   // The target stays fixed. Protection, a dodge or a cleared warning can stop it.
   if(r.seals===4&&r.bar===3&&p.boss){
     const from=point(p.boss),to=type==='Pulled'?{x:800,y:490}:point(p);
     const line=type==='Frozen'||type==='Chilled',a=angle(from,to);
     p.warnings.push({kind:line?'staff':'slam',shape:line?'line':'circle',combo:true,
       from,to:line?polar(from,a,dist(from,to)+160):to,a,r:line?68:153,
       time:2.06,max:2.06,duration:.34});
   }
 }
 function movement(p){
   switch(p.control?.type){
     case 'Frozen':case 'Rooted':return 0;
     case 'Chilled':return .47;
     case 'Pulled':return .66;
     default:return 1;
   }
 }
 const lords=[
   ['gaze','slam','fan','gaze','staff'],
   ['ring','laser','lotus','fan','cross'],
   ['dash','cross','staff','lotus','slam','ring'],
   ['lotus','laser','cross','ring','gaze','slam','fan']
 ];
 const martial=['dash','staff','leap','swing','dash','slam'];
 const magic=['fire','dash','clones','staff','eyes','leap','swing','clones','fire','slam'];
 const eyeInterval=.5;
 const animals=['yao0','lord0','yao1','lord1','yao2','lord2','yao3','lord3'];
 function init(p,r,arena){
   const b=p.boss;
   if(Number.isFinite(arena?.target?.x)&&Number.isFinite(arena.target.y))Object.assign(b,inside(arena.target));
   Object.assign(b,{pose:0,guard:0,form:null,facing:-1,formTime:0,action:null});
   if(r.seals===4)b.kind='wukong';
   if(!arena)p.fire=r.seals===4?.7:.9;
   p.control=null;p.controlGrace=0;
   p.anaCycle=Number.isSafeInteger(arena?.anaCycle)?arena.anaCycle:-1;
   const state=arena?.control;
   if(r.seals===4&&r.bar===3&&Object.hasOwn(durations,state?.type)&&Number.isFinite(state.left)&&state.left>0){
     p.control={type:state.type,left:Math.min(durations[state.type],state.left)};
     p.controlGrace=p.control.left+.58;
   }
 }
 function lineDistance(p,a,b){
   const x=b.x-a.x,y=b.y-a.y;
   const t=clamp(((p.x-a.x)*x+(p.y-a.y)*y)/(x*x+y*y||1),0,1);
   return Math.hypot(p.x-a.x-x*t,p.y-a.y-y*t);
 }
 function cast(p,r,ring){
   const b=p.boss,from=point(b),target=point(p),a=angle(from,target),i=p.pattern++;
   const sage=r.seals===4;
   let seal=sage?null:r.seals;
   const add=(kind,delay,extra={})=>{
     const w={kind,from,to:target,a,time:delay,max:delay,duration:.29,r:110,seal,...extra};
     p.warnings.push(w);
     return w;
   };
   const line=(kind,width,delay,extra={})=>add(kind,delay,{shape:'line',to:polar(from,a,2020),r:width,...extra});
   const burst=(n,ring=false,echo='',delay=.77)=>add('burst',delay,{shape:'burst',n,ring,echo});
   const zone=(kind,q,radius,delay,extra={})=>add(kind,delay,{shape:'circle',to:q,r:radius,...extra});
   const cross=(q,col,delay,width)=>{
     line('cross',width,delay,{from:{x:0,y:q.y},to:{x:1600,y:q.y},echo:col});
     line('cross',width,delay,{from:{x:q.x,y:0},to:{x:q.x,y:1000},echo:col});
   };
   // One named attack per warning. The timer and collision share this snapshot.
   let kind;
   if(!sage)kind=lords[r.seals][i%lords[r.seals].length];
   else if(r.bar===1)kind=martial[i%martial.length];
   else if(r.bar===2)kind=magic[i%magic.length];
   else{
     const cycle=spells.length+animals.length*2,step=i%cycle;
     if(step<spells.length){
       const {id,name}=spells[step];
       // Consecutive rose spells are a single transformation. Replaying an
       // unfinished warning on load must never repeat its healing.
       if(id==='ana'&&p.anaCycle!==Math.floor(i/cycle)){
         p.anaCycle=Math.floor(i/cycle);
         const healed=Math.min(r.maxLife-r.life,r.maxLife*M.heal/100);
         if(healed>0){
           r.life+=healed;ring(b,'#ff8aae',196);sfx('heart');
           b.recovery={left:1.1,amount:healed};
         }
       }
       const before=p.warnings.length;
       let rest=1.58;
       switch(name){
         case 'Ice Volley':burst(7,false,'lance',.94);break;
         case 'Deep Frost':zone('frost',target,164,1.1,{echo:'frost',duration:.52});rest=1.96;break;
         case 'Ice Spires':
           for(let j=-3;j<=3;j++){
             const q={x:target.x+195*j,y:clamp(target.y+108*Math.sin(j*1.7),235,770)};
             if(q.x>12&&q.x<1588)zone('spike',q,77,.98+Math.abs(j)*.09,{echo:'lance'});
           }
           rest=1.84;break;
         case 'Chill':zone('chill',from,423,1.06,{echo:'frost'});break;
         case 'Rose Ring':burst(14,true,'rose',.88);break;
         case 'Rose Storm':
           for(const offset of [-.29,0,.29]){
             const end=polar(from,a+offset,1590);
             line('wind',68,1.03,{to:end,echo:'rose',duration:1.62});
           }
           rest=2.7;break;
         case 'Blade Dance':burst(9,true,'sword',1.04);break;
         case 'Sun Shield':case 'Shield':case 'Guard':
           zone('guard',from,165,.81,{echo:'shield'});break;
         case 'Excalibur':line('sword',86,1.18,{echo:'sword'});rest=1.9;break;
         case 'Moonlight':{
           const wall={x:clamp(target.x+318,85,1515),y:target.y<500?800:191};
           line('moon',38,.92,{to:wall,echo:'moon'});
           line('moon',38,1.34,{from:wall,to:polar(wall,angle(wall,target),1650),echo:'moon'});
           rest=1.92;break;
         }
         case 'Full Moon':
           zone('pull',{x:800,y:490},173,1.12,{echo:'moon',duration:durations.Pulled});rest=1.3+durations.Pulled;break;
       }
       const first=p.warnings.slice(before).reduce((a,b)=>a.max<=b.max?a:b);
       b.form=id;b.formTime=rest;
       b.channel={name,id,icon:first.echo,warning:first,control:first.kind==='burst'&&first.echo==='lance'?'Frozen':controls[first.kind]};
       b.facing=target.x<from.x?-1:1;p.fire=rest;sfx('cast');return;
     }
     const index=step-spells.length;
     if(index%2===0){
       const k=index/2;
       b.form=animals[k];b.formTime=1.29;
       if(b.form.startsWith('lord'))seal=Number(b.form.at(-1));
       kind=['slam','gaze','dash','lotus','swing','cross','fan','ring'][k];
     }else kind=magic[(i+Math.floor(i/cycle))%magic.length];
   }
   p.fire=sage?[0,1.42,1.36,1.32][r.bar]:[1.12,.98,.84,.68][r.seals]+(r.party.length<3?.19:0);
   switch(kind){
     case 'dash':{
       const to=inside(polar(from,a,dist(from,target)+244));
       b.action=line(kind,68,.62,{to,duration:.29});break;
     }
     case 'leap':
       b.action=zone(kind,inside(target),173,.97,{duration:.39});break;
     case 'staff':
       b.action=line(kind,59,.69,{to:polar(from,a,Math.min(984,dist(from,target)+153)),duration:.34});break;
     case 'slam':
       zone(kind,target,sage?170:142,.91);
       if(!sage&&r.seals>=2)burst(8,true);
       break;
     case 'swing':
       b.action=zone(kind,from,267,.74,{duration:.43});break;
     case 'fire':
       add(kind,.85,{shape:'cone',r:850,spread:.38,duration:1.01});p.fire=2.01;break;
     case 'clones':{
       // Move the whole ring near a wall so none of the six origins overlap.
       const x=clamp(target.x,670,930),y=clamp(target.y,475,542);
       for(let j=0;j<6;j++){
         const theta=TAU*j/6;
         const origin={x:x+520*Math.cos(theta),y:y+215*Math.sin(theta)};
         const end=inside(polar(origin,angle(origin,target),dist(origin,target)+137));
         line('clone',56,.78+(j%3)*.19,{from:origin,to:end,duration:.38});
       }
       p.fire=1.66;
       break;
     }
     case 'eyes':{
       const eyes=add('eyes',1.62,{shape:'lock',duration:r.bar===2?1:1.5,next:eyeInterval});
       // The next cast's timer pauses while the beams are on.
       p.fire=eyes.max+.12;
       break;
     }
     case 'fan':burst(5+r.seals);break;
     case 'ring':burst(11+r.seals*2,true);break;
     case 'laser':line('laser',66,1.01);break;
     case 'gaze':
       for(const j of [-1,0,1])line(kind,32,.98,{to:polar(from,a+j*.36,2060)});
       break;
     case 'cross':cross(target,'',1.01,43);break;
     case 'lotus':
       zone('lotus',target,115,.88);
       for(let j=0;j<6;j++)zone('lotus',polar(target,j*TAU/6,265),86,1.39);
       break;
   }
   b.pose=['eyes','fire','clones'].includes(kind)?4:kind==='slam'?5:0;
   b.facing=target.x<from.x?-1:1;b.poseTime=p.fire-.12;
 }
 const ray=(w,j)=>w.a+(w.ring?j*TAU/w.n:(j-(w.n-1)/2)*.235);
 const progress=w=>clamp(-w.time/w.duration,0,1);
 const along=(w,t=progress(w))=>({x:w.from.x+(w.to.x-w.from.x)*t,y:w.from.y+(w.to.y-w.from.y)*t});
 function fireEyes(w,p,dt,hurt){
   p.boss.facing=p.x<p.boss.x?-1:1;
   w.time-=dt;
   // Both rays share one hit per completed half-second, including the endpoint.
   while(w.next<=w.duration&&-w.time+1e-8>=w.next){
     hurt(true);
     w.next+=eyeInterval;
   }
   if(w.next>w.duration)w.time=-w.duration;
 }
 function resolve(w,p,r,dt,{hurt,ring,fireball}){
   const b=p.boss,t=progress(w);
   if(w.kind==='leap'&&w.time>0){
     const u=clamp(1-w.time/w.max,0,1);
     Object.assign(b,along(w,u));b.lift=Math.sin(u*Math.PI)*219;b.pose=u<.7?2:5;
   }
   if(w.time>0)return;
   const first=!w.fired;
   if(first){w.fired=true;sfx('cast')}
   if(w.kind==='dash'||w.kind==='clone'){
     const q=along(w);
     if(w.kind==='dash'){Object.assign(b,q);b.pose=1}
     if(lineDistance(p,w.prev||w.from,q)<w.r+18)hurt();
     w.prev=q;return;
   }
   if(w.kind==='leap'){b.lift=0;b.pose=3;Object.assign(b,w.to)}
   if(w.kind==='staff'||w.kind==='swing')b.pose=3;
   if(w.kind==='wind'){
     if(dist(along(w),p)<w.r+18){afflict(p,r,controls[w.kind]);hurt()}return;
   }
   if(w.kind==='pull'){
     if(first&&dist(p,w.to)<576)afflict(p,r,controls[w.kind]);
     if(p.control?.type==='Pulled'){
       const f=Math.min(1,dt*305/(dist(p,w.to)||1));
       p.x+=(w.to.x-p.x)*f;p.y+=(w.to.y-p.y)*f;
     }
   }
   if(!first&&!['fire','frost','pull','swing'].includes(w.kind))return;
   if(w.kind==='burst'){
     for(let j=0;j<w.n;j++)fireball(w.from,ray(w,j),w.echo?343:219+23*r.seals,23,w);
   }else if(w.kind==='guard'){
     b.guard=2.96;ring(b,'#f284ff',180);
   }else if(w.shape==='cone'){
     if(dist(w.from,p)<w.r&&Math.cos(angle(w.from,p)-w.a)>Math.cos(w.spread))hurt();
   }else if(w.shape==='line'){
     if(lineDistance(p,w.from,w.to)<w.r+14)hurt();
   }else{
     if(first)ring(w.to,w.echo?'#f894ff':'#ffb553',w.r);
     if(dist(w.to,p)<w.r+14){
       if(w.kind!=='pull'&&controls[w.kind])afflict(p,r,controls[w.kind]);
       hurt();
     }
   }
 }
 function tick(p,r,dt,api){
   const b=p.boss;
   b.flash-=dt;b.guard-=dt;p.controlGrace-=dt;
   if(b.recovery&&(b.recovery.left-=dt)<=0)b.recovery=null;
   if(p.control&&(p.control.left-=dt)<=0)p.control=null;
   for(const key of ['frozen','root','slow'])b[key]=Math.max(0,(b[key]||0)-dt);
   // Once emitted, the laser runs on battle time even if Wukong is slowed or stunned.
   const beam=p.warnings.find(w=>w.kind==='eyes'&&w.fired);
   if(beam){
     fireEyes(beam,p,dt,api.hurt);
     if(beam.time<=-beam.duration)p.warnings=p.warnings.filter(w=>w!==beam);
   }
   if(b.frozen||b.root)return;
   const pace=dt*(p.chill>0?window.SkillBook.values.elsa.pace/100:b.slow>0?.82:1);
   const sage=r.seals===4,d=pace*(sage?M.tempo[r.bar-1]/100:1);
   p.flight+=d;
   if(b.form&&(b.formTime-=d)<=0){b.form=null;b.channel=null}
   if((b.poseTime-=d)<=0)b.pose=0;
   if(!beam&&(p.fire-=d)<=0)cast(p,r,api.ring);
   // Only Golden Eyes can track the party after the wind-up starts.
   if(!b.action&&!p.warnings.some(w=>!w.combo&&(w.time>0||w.kind==='fire'||w.kind==='eyes'))){
     const a=angle(b,p),near=dist(b,p);
     const speed=(sage?M.pursuit[r.bar-1]:112+25*r.seals)*pace*(1-(b.iceSlow||0));
     const q=polar(b,a+(near>(sage?[247,174,132][r.bar-1]:523)?0:Math.PI*.59),speed);
     Object.assign(b,inside(q));b.facing=p.x<b.x?-1:1;
     if(!b.form)b.pose=1;
   }
   if(b.gravity){
     const q=b.gravity;
     Object.assign(b,inside({x:b.x+(q.x-b.x)*q.weight*d*4,y:b.y+(q.y-b.y)*q.weight*d*4}));
     b.gravity=null;
   }
   if(b.drift){Object.assign(b,inside(b));b.drift=null}
   for(const w of p.warnings){
     if(w===beam)continue;
     if(w.kind==='eyes'){
       b.facing=p.x<b.x?-1:1;
       w.time-=d;
       if(w.time<=1e-8){
         // Only the part of this frame after lock-on counts towards the first hit.
         const remaining=d>0?Math.max(0,-w.time)*dt/d:0;
         w.fired=true;w.time=0;sfx('cast');
         fireEyes(w,p,remaining,api.hurt);
       }
       continue;
     }
     const delta=w.combo?dt:d;
     w.time-=delta;resolve(w,p,r,delta,api);
     if(w.time<=-w.duration&&b.action===w)b.action=null;
   }
   p.warnings=p.warnings.filter(w=>w.time>-w.duration);
   if(!b.action&&dist(b,p)<b.r+14)api.hurt();
 }
 return {init,tick,ray,along,progress,echoes,afflict,movement};
})();
