'use strict';
window.MythArt=(()=>{
 const TAU=Math.PI*2,{sin,cos}=Math,art={},dyed={};
 const order=['guard','wing','spark','mage'];
 const effects={Frozen:'Freeze',Rooted:'Root',Pulled:'Pull',Chilled:'Slow'};
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const point=(o,a,r)=>({x:o.x+r*cos(a),y:o.y+r*sin(a)});
 const {along,ray,progress}=MythFight;
 function preload(){
   if(art.sage)return;
   function load(key,src){
     const img=art[key]=new Image();img.src=src;
   }
   for(const [id,name] of [['sage','sage-poses'],['lord','guardians'],['yao','spirits']])load(id,'art/myth/'+name+'.png');
   for(const id of Team.ids)load(id,Team.src(id));
 }
 function tile(c,key,i,x,y,size,mirror=false){
   const img=art[key];
   if(!img?.complete||!img.naturalWidth)return;
   const cols=key==='sage'?3:2,w=img.naturalWidth/cols,h=img.naturalHeight/2;
   c.save();c.translate(x,y);if(mirror)c.scale(-1,1);
   c.drawImage(img,(i%cols)*w,Math.floor(i/cols)*h,w,h,-size/2,-size/2,size,size);
   c.restore();
 }
 function spirit(c,kind,x,y,size,mirror=false){tile(c,'yao',order.indexOf(kind),x,y,size,mirror)}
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
   const cast=p.boss.channel,box=p.castPanel,control=p.control;
   box.hidden=!cast||!!r.shift;
   if(!box.hidden){
     if(cast!==p.lastCast){
       p.lastCast=cast;
       box.firstElementChild.textContent='72  ✦  '+Team.name(cast.id);
       box.querySelector('strong').textContent=cast.name;
       box.querySelector('small').textContent=effects[cast.control]||'';
     }
     const progress=1-clamp(cast.warning.time/cast.warning.max,0,1);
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
 function echo(c,key,x,y,size,a=0){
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
   c.save();c.translate(x,y);c.rotate(a);c.drawImage(dyed[key],-size/2,-size/2,size,size);c.restore();
 }
 function projectile(p,b){
   const {circle,stroke}=p.tools;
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
     const {from:o,to:q,kind:k,r:radius,echo:id}=w;
     const fired=w.time<=0,u=1-clamp(w.time/w.max,0,1),t=progress(w);
     const edge=id?'#ffddfd':'#ffdf86',color=id?'#ee21ff':'#ff5028',ink=id?'#400239':'#851720';
     c.save();
     if(w.shape==='burst'){
       if(!fired)for(let j=0;j<w.n;j++){
         const a=ray(w,j),dest=point(o,a,120+95*u);
         stroke(o.x,o.y,dest,id?16:10,ink+'b3');stroke(o.x,o.y,dest,id?8:4,id?color:edge);
         if(id)echo(c,id,dest.x,dest.y,62,a+Math.PI/2);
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
         if(fired&&['eyes','laser','sword','gaze'].includes(k)){
           stroke(o.x,o.y,q,radius*1.22,edge);
           stroke(o.x,o.y,q,16,'#ffffed');
         }
       }
       if(k==='staff'&&fired)staff(c,stroke,w);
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
       const aid=k==='heal'||k==='guard';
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
       }else if(k==='bite')echo(c,'unit',along(w,u).x,along(w,u).y,195);
       else if(k==='rocket'){
         const v=along(w,u);
         echo(c,'rocket',v.x,v.y-238*sin(Math.PI*u),90,Math.PI);
       }else if(k==='spike')echo(c,'lance',q.x,q.y-(fired?57:0),fired?167:75);
       else if(k==='pull'){
         echo(c,'moon',q.x,q.y,137,p.flight);
         for(let j=0;j<6;j++){
           const v=point(q,j*TAU/6+p.flight,287-98*t);
           stroke(v.x,v.y,point(v,j*TAU/6+p.flight+Math.PI,63),7,edge);
         }
       }else if(id)echo(c,id,q.x,q.y,fired?radius*1.14:Math.min(83,radius));
       else if(k==='lotus'||k==='slam')sprite(k==='lotus'?'rose':'fire',q.x,q.y,fired?135:67);
     }
     c.restore();
   }
 }
 function draw(p,r,{circle,stroke,sprite,shadow}){
   const c=p.ctx,b=p.boss,sage=r.seals===4,n=data.reduced?0:1;
   const x=b.x,y=b.y-(b.lift||0)*n-24+sin(p.flight*3.5)*n*4;
   const size=sage?349:320+r.seals*17;
   shadow(b,size,101);
   const glow=c.createRadialGradient(x,y,36,x,y,218);
   glow.addColorStop(0,b.form?'#ef70ffc4':'#ff9c32b0');glow.addColorStop(1,'#ff613300');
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
     tile(c,'sage',b.pose||0,x,y,size,b.facing===1);
     for(const w of p.warnings)if(w.kind==='eyes'){
       const q=w.from;
       circle(q.x,q.y,w.time>0?6:13,'#fff5b3','#ff8610',3);
       if(w.time<=0){
         stroke(q.x,q.y,w.to,15,'#fa5a1b');
         stroke(q.x,q.y,w.to,7,'#fffadd');
       }
     }
   }
   if(b.flash>0)sprite('sparkle',x+55,y-6,70,p.t);
   if(p.chill>0){circle(x,y,140,'#2299ff30','#c2f2ff',4);sprite('frost',x-93,y-94,71)}
   if(p.control){
      circle(p.x,p.y,108,null,'#3c103c',13);circle(p.x,p.y,108,null,'#ff8ce4',6);
      echo(c,p.control.type==='Rooted'?'rose':p.control.type==='Pulled'?'moon':'frost',p.x+83,p.y-63,58);
   }
 }
 return {preload,spirit,projectile,warnings,draw,status};
})();
