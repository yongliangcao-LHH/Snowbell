'use strict';
window.MythArt=(()=>{
 const TAU=Math.PI*2,{sin,cos}=Math,art={},dyed={};
 const order=['guard','wing','spark','mage'];
 const colors=['#ff4524','#00dbcb','#ac55ff','#ffaf23'];
 const effects={Frozen:'Freeze',Rooted:'Root',Pulled:'Pull',Chilled:'Slow'};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const point=(o,a,r)=>({x:o.x+r*cos(a),y:o.y+r*sin(a)});
 const {along,ray,progress}=MythFight;
 function preload(){
   if(art.sage)return;
   function load(key,src){
     const img=art[key]=new Image();
     if(key==='sage')img.onload=()=>{
       // Cache the casting pose with the same dark palette and rim as Asuka's rage.
       const body=art.eyes=document.createElement('canvas');
       const size=body.width=body.height=img.naturalWidth/3;
       const g=body.getContext('2d');
       g.filter='grayscale(1) brightness(.31) contrast(1.4) drop-shadow(0 0 8px #ff2448)';
       g.drawImage(img,size,size,size,size,0,0,size,size);
     };
     if(key==='seals')img.onload=()=>{
       // Cache a combat-size sheet. Fine gold edges otherwise shimmer on small missiles.
       const sheet=document.createElement('canvas');
       sheet.width=sheet.height=320;
       const g=sheet.getContext('2d');
       g.imageSmoothingQuality='high';g.drawImage(img,0,0,320,320);
       art.seals=sheet;
     };
     img.src=src;
   }
   for(const [id,name] of [['sage','sage-poses'],['lord','guardians'],['yao','spirits'],['seals','seals']])load(id,'art/myth/'+name+'.png');
   for(const id of Team.ids)load(id,Team.src(id));
 }
 function tile(c,key,i,x,y,size,mirror=false){
   const img=art[key];
   if(!img?.width||img.complete===false)return;
   const cols=key==='sage'?3:2,w=img.width/cols,h=img.height/2;
   c.save();c.translate(x,y);if(mirror)c.scale(-1,1);
   c.drawImage(img,(i%cols)*w,Math.floor(i/cols)*h,w,h,-size/2,-size/2,size,size);
   c.restore();
 }
 function spirit(c,kind,x,y,size,mirror=false){tile(c,'yao',order.indexOf(kind),x,y,size,mirror)}
 // Animate a single sprite and the time bar while the combat canvas is idle.
 // The save clock drives both, including after a tab switch or reload.
 function interlude(p,r){
   const dragon=!r.myth,i=r.seals,sage=r.myth&&i===4,b=p.boss,size=dragon?468:sage?349:320+i*17;
   const next=dragon?'Sky Dragon':sage?['','II   ·   Celestial Arts','III   ·   72 Changes','Sun Wukong'][r.bar]:'Seal '+(i+1)+' of 4';
   const pose=dragon?'bm-dragon':sage?'bm-menu':'bm-guardian bm-g'+i;
   const y=dragon?b.y-32:clamp(b.y,295,665)-24;
   $('#di-stage').classList.add('bm-rest');
   $('#di-hud').inert=true;
   $('#di-dialog').innerHTML=at('<div class="bm-aura"></div><div class="'+pose+'"></div>',
     b.x-size/2,y-size/2,size,size,'bm-body','scale:'+(b.facing===1?-1:1)+' 1')+
     at('<strong>'+next+'</strong><div><i></i></div>',485,807,630,126,'bm-countdown bm-title');
   p.body=$('.bm-body');p.timer=$('.bm-countdown i');
   if(dragon)p.finaleMove={x:800-b.x,y:495-y,scale:620/size-1};
   advance(p,r.shift);
   if(sage&&r.bar===2&&window.requestIdleCallback){
     const forms=Team.ids.filter(id=>!dyed[id]);
     const warm=()=>{
       if(p.mode!=='hold'||!forms.length)return;
       bake(forms.shift());
       if(forms.length)requestIdleCallback(warm);
     };
     requestIdleCallback(warm);
   }
 }
 function advance(p,left){
   p.timer.style.transform='scaleX('+(1-left/3)+')';
   if(data.reduced)return;
   if(p.finaleMove){
     // Ease into the position and scale of the dragon in the team finale.
     const {x,y,scale}=p.finaleMove,t=(1+cos(Math.PI*left/3))/2;
     p.body.style.transform='translate('+x*t+'px,'+y*t+'px) scale('+(1+scale*t)+')';
     return;
   }
   p.body.style.opacity=Math.min(1,left/.55);
   p.body.style.transform='translateY('+(left-3)*14+'px)';
 }
 function resume(p){
   $('#di-dialog').replaceChildren();p.body=p.timer=null;
   $('#di-stage').classList.remove('bm-rest');
   $('#di-hud').inert=false;
 }
 const words=[
   'A hundred eyes, and you still surprised me!',
   'Even in the mist, you saw the way through.',
   'My sting was sharp, but your courage was stronger.',
   'Take the last seal to the altar and let the mountain hear you.',
   'You stood together. You have earned my respect.'
 ];
 function farewell(i){
   const sage=i===4;
   const portrait=sage?'':at('',500,16,600,600,'bm-guardian bm-g'+i);
   const seals=repeat(4,j=>'<i class="bm-emblem bm-g'+j+(j>i?' dim':'')+'"></i>');
   return '<section class="bm-farewell'+(sage?' bm-throne':'')+'">'+portrait+
     '<div class="bm-veil"></div>'+
     txt(SnowIsland.lords[i].toUpperCase(),150,525,1300,66,38,'bm-credit')+
     txt('“'+words[i]+'”',60,598,1480,94,i===3?43:50,'bm-title')+
     at(seals,500,716,600,94,'bm-trophies')+
     big('d-accept',sage?'Continue':'Return',800,848,370,101,sage?'play':'undo')+'</section>';
 }
 function status(p,r){
   if(!p.castPanel){
     $('#di-hud').insertAdjacentHTML('beforeend',
       '<div class="bm-resist"></div>'+
       '<div class="bm-skill" hidden><b></b><strong></strong><small></small><i></i></div><div class="bm-control" hidden></div>');
     p.castPanel=$('.bm-skill');p.controlPanel=$('.bm-control');
   }
   const res=Math.round(BattleSkills.resist(p.boss)*1000)/10;
   if(res!==p.resistance){
     p.resistance=res;
     $('.bm-resist').textContent='RES '+res+'% · Ice Arrow Immune';
   }
   const cast=p.boss.channel||p.warnings.find(w=>w.kind==='eyes'),box=p.castPanel,control=p.control;
   box.hidden=!cast||!!r.shift;
   if(!box.hidden){
     if(cast!==p.lastCast){
       p.lastCast=cast;
       const locked=cast.kind==='eyes';
       box.classList.toggle('bm-locked',locked);
       box.firstElementChild.textContent=locked?'':'72  ✦  '+Team.name(cast.id);
       box.querySelector('strong').textContent=locked?'Golden Eyes':cast.name;
       box.querySelector('small').textContent=locked?'Locked on':effects[cast.control]||'';
     }
     const w=cast.warning||cast;
     const progress=1-clamp(w.time/w.max,0,1);
     box.lastElementChild.style.transform='scaleX('+progress+')';
     box.classList.toggle('fired',progress===1);
   }
   if(p.controlType!==control?.type){
     p.controlType=control?.type;
     $('#di-team').dataset.control=control?.type||'';
   }
   p.controlPanel.hidden=!control;
   if(control){
     const label=control.type+'  ·  '+(Math.ceil(control.left*10)/10).toFixed(1)+'s';
     if(label!==p.controlPanel.textContent)p.controlPanel.textContent=label;
   }
 }
 // Bake the violet enemy palette once per sprite. The original party shares
 // neither the sheet nor the blend mode, even on a simultaneous cast.
 function bake(key){
   if(!dyed[key]){
     const hero=Team.ids.includes(key);
     if(hero&&!art[key]?.naturalWidth)return;
     const canvas=document.createElement('canvas');
     canvas.width=canvas.height=hero||key==='unit'?400:128;
     const g=canvas.getContext('2d'),w=canvas.width;
     g.filter='grayscale(1) contrast(1.28) brightness(1.15)';
     if(hero)g.drawImage(art[key],w/6,0,2*w/3,w);
     else IsleArt.tools(g).sprite(key,w/2,w/2,w);
     g.filter='none';g.globalCompositeOperation='source-atop';
     const tint=g.createLinearGradient(0,0,w*.28,w);
     tint.addColorStop(0,'#ff299e90');tint.addColorStop(1,'#9817ffbd');
     g.fillStyle=tint;g.fillRect(0,0,w,w);
     dyed[key]=canvas;
   }
 }
 function echo(c,key,x,y,size,a=0){
   bake(key);
   if(!dyed[key])return;
   c.save();c.translate(x,y);c.rotate(a);c.drawImage(dyed[key],-size/2,-size/2,size,size);c.restore();
 }
 function projectile(p,b){
   const {circle,stroke}=p.tools;
   if(b.seal!=null){
     stroke(b.x,b.y,point(b,b.angle+Math.PI,b.r*2.5),b.r*.75,colors[b.seal]+'ae');
     tile(p.ctx,'seals',b.seal,b.x,b.y,b.r*2.45);
     return;
   }
   stroke(b.x,b.y,point(b,b.angle+Math.PI,b.r*2.5),b.r*.66,'#da44ff88');
   circle(b.x,b.y,b.r+3,'#57096f','#ffadfb',3);
   echo(p.ctx,b.style,b.x,b.y,b.r*2.05,b.angle+Math.PI/2);
 }
 function staff(c,stroke,w){
   const a=Math.atan2(w.to.y-w.from.y,w.to.x-w.from.x),length=Math.hypot(w.to.y-w.from.y,w.to.x-w.from.x);
   const end=point(w.from,a,length*Math.min(1,progress(w)*5));
   c.save();c.shadowColor='#ff8b0c';c.shadowBlur=14;
   stroke(w.from.x,w.from.y,end,33,'#70320f');
   stroke(w.from.x,w.from.y,end,24,'#ce141c');
   stroke(end.x,end.y,point(end,a,-Math.min(97,length*.32)),29,'#ffd255');
   stroke(w.from.x,w.from.y-6,{x:end.x,y:end.y-6},5,'#fff8bf');c.restore();
 }
 function warnings(p,r,{circle,sprite,stroke}){
   const c=p.ctx;
   for(const w of p.warnings){
     const {from:o,to:q,kind:k,r:radius,echo:id,seal}=w;
     if(k==='eyes')continue;
     const fired=w.time<=0,u=1-clamp(w.time/w.max,0,1),t=progress(w);
     const edge=id?'#ffddfd':'#ffdf86',color=id?'#ee21ff':colors[seal]||'#ff5028',ink=id?'#400239':'#571523';
     c.save();
     if(w.shape==='burst'){
       if(!fired)for(let j=0;j<w.n;j++){
         const a=ray(w,j),dest=point(o,a,120+95*u);
         stroke(o.x,o.y,dest,id?16:10,ink+'b3');stroke(o.x,o.y,dest,id?8:4,id?color:edge);
         if(id)echo(c,id,dest.x,dest.y,62,a+Math.PI/2);
         else if(seal!=null)tile(c,'seals',seal,dest.x,dest.y,51);
         else circle(dest.x,dest.y,7,'#fff2ab');
       }
     }else if(w.shape==='line'){
       if(!fired||!['wind','clone','dash'].includes(k)){
         stroke(o.x,o.y,q,radius*2,color+(fired?'b8':'53'));
         if(id){
           const a=Math.atan2(q.y-o.y,q.x-o.x);
           for(const s of [-1,1]){
             const l=point(o,a+s*Math.PI/2,radius),end=point(q,a+s*Math.PI/2,radius);
             stroke(l.x,l.y,end,9,ink);stroke(l.x,l.y,end,4,edge);
           }
         }
         stroke(o.x,o.y,q,fired?17:6,ink);
         stroke(o.x,o.y,along(w,u),fired?12:5,edge);
         if(fired&&['laser','sword','gaze'].includes(k)){
           stroke(o.x,o.y,q,radius*1.22,edge);
           stroke(o.x,o.y,q,16,'#ffffed');
         }
       }
       if(seal!=null){
         const v=along(w,k==='cross'?.5:k==='dash'&&fired?t:Math.min(.68,248/(Math.hypot(q.x-o.x,q.y-o.y)||1)));
         tile(c,'seals',seal,v.x,v.y,fired?103:81);
       }else if(k==='staff'&&fired)staff(c,stroke,w);
       if(k==='clone'){
         const a=along(w),back=along(w,Math.max(0,t-.3));
         if(fired)stroke(back.x,back.y,a,93,'#ffb72d82');
         c.globalAlpha*=.72;
         circle(a.x,a.y,83,'#ffbe2b4f','#ffe9a9',3);
         tile(c,'sage',fired?1:0,a.x,a.y-39,213,q.x>o.x);
       }
       if(k==='wind'){
         const a=along(w);
         for(let j=0;j<6;j++){
           const v=point(a,p.t*6+j*TAU/6,radius*.87);
           echo(c,'rose',v.x,v.y,50,t*7);
         }
         circle(a.x,a.y,radius,null,edge,5);
       }
       if(id&&k!=='wind'){
         const v=along(w,Math.min(.5,322/(Math.hypot(q.x-o.x,q.y-o.y)||1)));
         echo(c,id,v.x,v.y,96,Math.atan2(q.y-o.y,q.x-o.x)+Math.PI/2);
       }
     }else if(w.shape==='cone'){
       c.beginPath();c.moveTo(o.x,o.y);c.arc(o.x,o.y,radius,w.a-w.spread,w.a+w.spread);c.closePath();
       c.fillStyle=fired?'#ff5116b0':'#f9363056';c.fill();c.strokeStyle=edge;c.lineWidth=4;c.stroke();
       if(fired){
         for(let j=0;j<32;j++){
           const f=(j*.133+p.flight*1.27)%1;
           const a=point(o,w.a+w.spread*sin(j*14.5)*.85,f*radius);
           sprite('fire',a.x,a.y,63+f*119,w.a+Math.PI/2);
         }
       }
     }else{
       const aid=k==='guard';
       if(id){
         circle(q.x,q.y,radius,null,ink,13);
         if(k==='pull'){
           c.setLineDash([24,12]);circle(q.x,q.y,576,'#ea19ff20',edge,5);c.setLineDash([]);
         }
       }
       circle(q.x,q.y,radius,aid?'#f778ff52':color+(fired?'98':'43'),edge,4);
       circle(q.x,q.y,Math.max(1,radius*u),null,aid?'#fff':ink,7);
       if(id&&!fired)circle(q.x,q.y,Math.max(1,radius*u),null,'#ff70ff',4);
       if(k==='swing'&&fired){
         const a=w.a+t*TAU;
         for(let j=0;j<2;j++){
           const start=a+Math.PI*j;
           c.beginPath();c.arc(q.x,q.y,radius-22,start-1.45,start);
           c.strokeStyle='#ffdb53';c.lineWidth=22;c.stroke();
           staff(c,stroke,{...w,to:point(q,start,radius)});
         }
       }else if(k==='spike')echo(c,'lance',q.x,q.y-(fired?57:0),fired?167:75);
       else if(k==='pull'){
         echo(c,'moon',q.x,q.y,137,p.flight);
         for(let j=0;j<6;j++){
           const v=point(q,j*TAU/6+p.flight,287-98*t);
           stroke(v.x,v.y,point(v,j*TAU/6+p.flight+Math.PI,63),7,edge);
         }
       }else if(id)echo(c,id,q.x,q.y,fired?radius*1.14:Math.min(83,radius));
       else if(seal!=null)tile(c,'seals',seal,q.x,q.y,Math.min(radius*1.5,fired?156:99));
       else if(k==='slam')sprite('fire',q.x,q.y,fired?135:67);
     }
     c.restore();
   }
 }
 // Source coordinates relative to the centre of the 512px casting pose.
 const pupils=[[-42,-110,.32],[-26,-112,-.32]];
 function goldenEyes(c,p,b,w,x,y,size,circle,stroke){
   const fired=w.fired,charge=clamp(w.time/w.max,0,1);
   c.save();c.translate(x,y);c.scale(-b.facing,1);
   if(art.eyes)c.drawImage(art.eyes,-size/2,-size/2,size,size);
   else tile(c,'sage',4,0,0,size);
   c.restore();
   const scale=size/512;
   for(const [dx,dy] of pupils){
     const ox=x-b.facing*dx*scale,oy=y+dy*scale;
     stroke(ox,oy,p,fired?16:5,fired?'#f32c16':'#d71a34b0');
     stroke(ox,oy,p,fired?6:2,fired?'#ffe892':'#ff9562');
   }
   // Paint both eyes over the rays, even when one beam crosses the other eye.
   c.save();c.translate(x,y);c.scale(-b.facing*scale,scale);
   for(const [dx,dy,tilt] of pupils){
     const glow=c.createRadialGradient(dx,dy,0,dx,dy,14);
     glow.addColorStop(0,'#ff1233');glow.addColorStop(1,'#ff001600');
     circle(dx,dy,14,glow);
     c.beginPath();c.ellipse(dx,dy,7,4.6,tilt,0,TAU);
     c.lineWidth=2;c.strokeStyle='#690013';c.stroke();
     c.fillStyle='#ff0a2c';c.fill();
     circle(dx-1,dy-1,2.5,'#fff4cc');
   }
   c.restore();
   circle(p.x,p.y,87+45*charge,fired?'#ff831965':null,'#ffdf75',6);
   circle(p.x,p.y,96+45*charge,null,'#dd3e18',4);
 }
 function draw(p,r,{circle,stroke,sprite,shadow}){
   const c=p.ctx,b=p.boss,sage=r.seals===4,n=data.reduced?0:1;
   const x=b.x,y=b.y-(b.lift||0)*n-24+sin(p.flight*3.5)*n*4;
   const size=sage?349:320+r.seals*17;
   shadow(b,size,101);
   const glow=c.createRadialGradient(x,y,36,x,y,218);
   glow.addColorStop(0,b.form?'#ef70ffc4':sage?'#ff9c32b0':colors[r.seals]+'a0');glow.addColorStop(1,'#ff613300');
   circle(x,y,218,glow);
   if(b.guard>0)circle(x,y,152,'#a721fb48','#ffb7f9',7);
   if(!sage)tile(c,'lord',r.seals,x,y,size,b.facing===1);
   else if(b.form){
     if(Team.ids.includes(b.form)){
       circle(x,y,145,'#4c0739b8','#ff9cf9',5);
       echo(c,b.form,x,y,276);
     }
     else tile(c,b.form.slice(0,-1),Number(b.form.at(-1)),x,y,291,b.facing===1);
     for(let j=0;j<11;j++){
       const a=j*TAU/11+p.flight*n*2;
       sprite('sparkle',x+137*cos(a),y+138*sin(a),j%2?18:30,a);
     }
     if(b.channel)echo(c,b.channel.icon,x+105,y-79,83);
   }else{
     if(b.pose===1&&!data.reduced){
       c.save();c.globalAlpha*=.14;
       for(let j=3;j>=1;j--){
         tile(c,'sage',1,x-b.facing*j*33,y,size,b.facing===1);
       }
       c.restore();
     }
     const eyes=p.warnings.find(w=>w.kind==='eyes');
     if(eyes)goldenEyes(c,p,b,eyes,x,y,size,circle,stroke);
     else tile(c,'sage',b.pose||0,x,y,size,b.facing===1);
   }
   if(b.recovery){
     const label='+'+Math.round(b.recovery.amount),top=y-150-32*(1.1-b.recovery.left);
     c.save();c.globalAlpha*=Math.min(1,b.recovery.left*4);c.textAlign='center';
     c.font='bold 38px Trebuchet MS,sans-serif';c.lineWidth=7;c.strokeStyle='#321634';
     c.strokeText(label,x,top);c.fillStyle='#98ffc8';c.fillText(label,x,top);c.restore();
   }
   if(b.flash>0)sprite('sparkle',x+55,y-6,70,p.t);
   if(p.chill>0){circle(x,y,140,'#2299ff30','#c2f2ff',4);sprite('frost',x-93,y-94,71)}
   if(p.control){
      circle(p.x,p.y,108,null,'#3c103c',13);circle(p.x,p.y,108,null,'#ff8ce4',6);
      echo(c,p.control.type==='Rooted'?'rose':p.control.type==='Pulled'?'moon':'frost',p.x+83,p.y-63,58);
   }
 }
 return {preload,spirit,projectile,warnings,draw,status,interlude,advance,resume,farewell};
})();
