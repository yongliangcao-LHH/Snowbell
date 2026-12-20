'use strict';
window.IsleArt=(()=>{
 const TAU=Math.PI*2, {cos,sin}=Math;
 const icons={elsa:['arrow','frost'],asuka:['rocket','mech'],ana:['rose','heart'],saber:['sword','shield'],lan:['moon','full']};
 const hearts=path('M50 90C38 78 3 56 8 29C12 9 37 5 50 23C66 5 89 10 93 30C98 57 67 78 50 90Z','#fc5986','#8e2858',6)+path('M19 34Q20 24 30 23','none','white',7);
 const weapon={
  heart:hearts, shield:path('M50 5L90 20Q94 70 50 94Q6 70 10 20Z','#4ba3e9','#fff3c2',8)+g('translate(23,18) scale(.55)',star),
  sword:path('M50 3L63 19 56 72H44L37 19Z','#fffdda','#9d672d',4)+path('M50 9V69','none','#ffe481',5)+path('M50 70V92M25 64Q50 76 75 64','none','#885232',12)+path('M50 70V92M25 64Q50 76 75 64','none','#ffdb51',7)+circ(50,72,9,'#70f0ff','#916132',4),
  rose:repeat(6,i=>g(`rotate(${i*60} 50 50)`,elip(50,27,17,23,'#fff')+elip(50,28,14,20,'#ff6298')))+circ(50,50,16,'#ffe665','#ae5060',3),
  lance:path('M50 4L69 52 50 95 30 52Z','#76eeff','#3f65bc',5)+path('M50 6V89L35 51Z','white'),
  rocket:path('M50 3Q73 29 62 72H38Q26 29 50 3Z','#fff3bd','#902953',5)+path('M34 48L14 72 35 66M66 48L86 72 65 66M44 78L50 97 56 78','#ff6a43','#9b375c',4)+circ(50,37,11,'#f64846'),
  fire:path('M50 4Q40 28 67 45L78 24C126 130 -25 104 17 39L29 51Q22 21 50 4Z','#ff6639','#ac2253',5)+path('M44 39Q43 56 62 62L69 49C91 103 15 99 31 61Z','#ffed76')
 };
 const fullIcon=()=>svg(circ(50,50,45,'#5147ad','#f9f5ff',5)+circ(50,50,32,'#ffe792','#fffde9',4)+
   circ(35,46,9,'#edbd70')+circ(57,31,6,'#edbd70')+circ(60,65,11,'#edbd70')+g('translate(59,0) scale(.41)',star));
 const pic=k=>k==='full'?fullIcon():k==='mech'?img('mech'):weapon[k]?svg(weapon[k]):icon(k);
 const art={};
 function preload(){
   if(art.dragon)return;
   const load=(key,src)=>{const i=art[key]=new Image();i.src=src};
   const defs='<defs>'+Object.entries(gradients).map(p=>grad(...p)).join('')+'</defs>';
   for(const kind of [...Object.keys(weapon),'moon','star','sparkle','frost','spark','wing','guard','mage']){
      const mob=['spark','wing','guard','mage'].includes(kind);
      let markup=mob?DrakeArt.foe(kind):svg(defs+(weapon[kind]||glyphs[kind]),100,100,'width="200" height="200"');
      load(kind,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(markup));
   }
   for(const kind of ['puff','dash','shell'])load(kind,'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(FrostArt.foe(kind)));
   load('dragon','art/dragon.png');load('fury','art/dragon-fury.png');load('rebirth','art/dragon-rebirth.png');load('unit','art/unit-02.png');
 }
 function tools(c){
   preload();
   function circle(x,y,r,fill,border,width=4){
     c.beginPath();c.arc(x,y,r,0,TAU);
     if(fill){c.fillStyle=fill;c.fill()}
     if(border){c.strokeStyle=border;c.lineWidth=width;c.stroke()}
   }
   function sprite(kind,x,y,w,a=0,mirror=false){
      const img=art[kind];
      if(!img?.naturalWidth)return;
      c.save();c.translate(x,y);if(mirror)c.scale(-1,1);
      if(a)c.rotate(a);
      c.drawImage(img,-w/2,-w/2,w,w);c.restore();
   }
   function stroke(x,y,end,w,color){
     c.beginPath();c.moveTo(x,y);c.lineTo(end.x,end.y);
     c.strokeStyle=color;c.lineWidth=w;c.lineCap='round';c.stroke();
   }
   return {circle,sprite,stroke};
 }
 function night(p){
   const c=p.ctx,soft=data.reduced,t=soft?0:p.t;
   const dx=p.cam.x-p.dancer.sky.x,dy=p.cam.y-p.dancer.sky.y;
   const wrap=(x,w)=>x-Math.floor(x/w)*w;
   c.save();
   const wash=c.createLinearGradient(0,80,470,938);
   wash.addColorStop(0,'#110f49e8');wash.addColorStop(.56,'#241868bd');wash.addColorStop(1,'#0b476ca8');
   c.fillStyle=wash;c.fillRect(0,0,1600,1000);
   c.fillStyle='#edfcff';
   for(let i=0;i<187;i++){
     const velocity=i%9?.18:.32;
     const x=wrap(i*617.37+27-dx*velocity,1600),y=wrap(i*i*31.43+157.87*i+12*sin(i)-dy*velocity,1000);
     c.globalAlpha=.65+.32*sin(i*4+t*3);
     if(i%9)c.fillRect(x,y,2+i%3,2+i%3);
     else p.tools.sprite('sparkle',x,y,18+i%21);
   }
   for(const unit of Object.values(p.spirits)){
     const x=unit.x-p.cam.x,y=unit.y-p.cam.y;
     c.globalAlpha=.6;
     p.tools.circle(x,y-36,85,'#5cbeff5b','#a7ffff',4);
   }
   c.globalAlpha=.85;c.lineWidth=2;c.strokeStyle='#c2e6ff86';
   for(const chain of [[[122,273],[231,214],[335,272],[469,196],[548,281],[440,363],[335,272]],
                       [[1033,269],[1132,359],[1278,218],[1348,344],[1495,259]]]){
      const [x0,y0]=chain[0],x=wrap(x0-dx*.44,1600)-x0,y=wrap(y0-dy*.44,1000)-y0;
      // Draw the neighbouring copy while a constellation crosses the viewport.
      for(const sx of [x,x-1600])for(const sy of [y,y-1000,y+1000]){
        if(sx+x0>1620||sx+x0< -500||sy+y0>1110||sy+y0< -180)continue;
        c.beginPath();
        for(const [a,b] of chain){c.lineTo(a+sx,b+sy);p.tools.sprite('sparkle',a+sx,b+sy,34)}
        c.stroke();
      }
   }
   c.restore();
 }
 function blades(p,origin,{sprite,circle}){
   if(!p.swords?.length)return;
   const c=p.ctx;c.save();
   if(p.swords[0].charging)c.globalAlpha=.51;
   circle(origin.x,origin.y,p.swords[0].radius,null,'#fff7a88a',3);
   for(const b of p.swords){
     c.beginPath();c.arc(origin.x,origin.y,b.radius,b.a-.36,b.a);
     c.strokeStyle='#ffe98c91';c.lineWidth=11;c.stroke();
     sprite('sword',b.x,b.y,82,b.a+Math.PI/2);
   }
   c.restore();
 }
 function shots(p,{sprite,stroke}){
   for(const b of p.shots){
     const rose=b.kind==='bud'||b.kind==='rose',pierce=b.kind==='pierce';
     const d=data.reduced?15:pierce?105:49;
     stroke(b.x-d*cos(b.angle),b.y-d*sin(b.angle),b,pierce?18:11,Team.color(b.id)+'a0');
     sprite(rose?'rose':pierce?'sword':b.kind,b.x,b.y,b.size,rose?b.age*5:b.angle+Math.PI/2);
   }
 }
 function moonlight(c,e,u,soft,{sprite,circle,stroke}){
   const start=e.from?{x:e.from.x-e.x,y:e.from.y-e.y}:{x:e.tilt*1050,y:-1050};
   const width=(1-u*.84)*(e.depth?15/e.depth:42);
   c.globalAlpha*=soft?.75:1;
   for(const [w,color] of [[2.35,'#6752cd43'],[1,'#98baffbd'],[.39,'#fffdeb']]){
     stroke(start.x,start.y,{x:0,y:0},w*width,color);
   }
   const d=e.depth?39:78;
   c.scale(1,.48);circle(0,0,d*(.55+.8*u),'#c3f1ff34','#e6fcff',5);
   c.scale(1,1/.48);
   sprite('sparkle',0,-12,d*(1.21-u*.7));
 }
 function grasp(v,tools){
   const {sprite,circle,stroke}=tools,g=v.grab;
   const u=Math.min(1,g.t/.72),s=v.side,r=Math.min(1,u/.77);
   const mouth={x:v.x+21*s,y:v.y-99};
   const x=g.x+(mouth.x-g.x)*r,y=g.y+(mouth.y-g.y)*r-52*sin(Math.PI*r);
   const palm={x,y:y+16};
   stroke(v.x+49*s,v.y-58,palm,26,'#672345');
   stroke(v.x+49*s,v.y-58,palm,16,'#ff4b28');
   if(g.foe&&u<.83)sprite(g.foe,x,y,Math.min(98,g.width)*(1-r**3*.87),s*r*.9);
   if(u<.76){
     for(const j of [-1,1]){
       const claw={x:x+j*(29-13*r),y:y-11};
       stroke(x,y+23,claw,13,'#692039');stroke(x,y+23,claw,7,'#ff9c45');
       stroke(claw.x,claw.y,{x:x+j*15,y:y-20},6,'#fff6d1');
     }
   }else{
     circle(x,y,19+100*(u-.76),'#ff672845','#fff5a6',4);
     sprite('sparkle',x,y,76);
   }
   if(!g.foe){
     // A bite leaves a pair of closing jaws on the large target.
     for(const j of [-1,1])for(let i=-2;i<=2;i++){
       const a=g.x+i*18,b=g.y+j*(17+32*Math.abs(1-r*1.8)+3*i*i);
       stroke(a,b,{x:a,y:b-13*j},12,'#952642');stroke(a,b,{x:a,y:b-13*j},7,'#fffce8');
     }
   }
 }
 function seal(p,m,{sprite,stroke}){
   const c=p.ctx,r=m.r+22;
   c.save();c.translate(m.x,m.y);
   if(m.frozen>0){
     const g=c.createLinearGradient(-r,-r,r,r);
     for(const [at,col] of [[0,'#ebffffdd'],[.32,'#48baff78'],[.47,'#dcffff96'],[.49,'#81faff36'],[.78,'#6095fb9c'],[1,'#f8ffff']])g.addColorStop(at,col);
     c.beginPath();
     for(let j=0;j<6;j++){const a=TAU*j/6-Math.PI/2;c.lineTo(r*cos(a),1.18*r*sin(a))}
     c.closePath();c.fillStyle=g;c.fill();c.lineWidth=4;c.strokeStyle='#dcffff';c.stroke();
     for(let j=0;j<6;j++){
       const a=TAU*j/6-Math.PI/2;
       stroke(r*cos(a),1.18*r*sin(a),{x:.68*r*cos(a+.45),y:.68*r*sin(a+.45)},3,'#ffffffc7');
     }
     sprite('frost',r*.52,-r*.59,42);
   }else{
     for(let i=-1;i<=1;i++){
       c.beginPath();c.ellipse(0,i*13+6,r*.86,r*.36,.29*i,0,TAU);
       c.lineWidth=6;c.strokeStyle=i?'#308b69':'#a5ff83';c.stroke();
     }
     sprite('rose',r*.73,-r*.35,37);
   }
   c.restore();
 }
 // Low-resolution coverage in map coordinates. One texture is shared by every
 // footprint so that crossing a trail never adds a second layer or a new rim.
 const snowStep=6,snowCols=Math.ceil(1600/snowStep)+4,snowRows=Math.ceil(1000/snowStep)+4;
 const ease=x=>x*x*(3-2*x);
 const grain=(x,y)=>{
   let n=Math.imul(x,374761393)+Math.imul(y,668265263);
   n=Math.imul(n^(n>>>13),1274126177);
   return ((n^(n>>>16))>>>0)/4294967296;
 };
 // Periodic value noise. Never consume gameplay randomness in a draw call.
 function frostNoise(x,y,size){
   const i=Math.floor(x/size),j=Math.floor(y/size),mask=256/size-1;
   const u=ease(x/size-i),v=ease(y/size-j);
   const row=k=>grain(i,k&mask)*(1-u)+grain((i+1)&mask,k&mask)*u;
   return row(j)*(1-v)+row(j+1)*v;
 }
 let crystalNoise;
 function snowLayer(){
   if(!crystalNoise){
     crystalNoise=new Float32Array(256*256);
     for(let y=0;y<256;y++)for(let x=0;x<256;x++){
       crystalNoise[y*256+x]=.47*frostNoise(x,y,16)+.3*frostNoise(x,y,8)+
           .15*frostNoise(x,y,4)+.08*grain(x,y);
     }
   }
   const sheet=document.createElement('canvas');
   sheet.width=snowCols;sheet.height=snowRows;
   const ctx=sheet.getContext('2d');
   return {sheet,ctx,pixels:ctx.createImageData(snowCols,snowRows),
     mask:new Float32Array(snowCols*snowRows),rough:new Float32Array(snowCols*snowRows)};
 }
 function cover(layer,q,age,radius){
   const cx=q.x/snowStep-layer.left-.5,cy=q.y/snowStep-layer.top-.5,r=radius/snowStep;
   const x0=Math.max(0,Math.floor(cx-1.2*r)),x1=Math.min(snowCols-1,Math.ceil(cx+1.2*r));
   const y0=Math.max(0,Math.floor(cy-1.2*r)),y1=Math.min(snowRows-1,Math.ceil(cy+1.2*r));
   const melt=age<=5?1:ease(6-age),inv=1/(r*r);
   const {mask,rough}=layer;
   for(let y=y0;y<=y1;y++){
     const dy=y-cy,band=1.20-dy*dy*inv;
     for(let x=x0,k=y*snowCols+x;x<=x1;x++,k++){
       if(mask[k]>=melt)continue;
       const dx=x-cx;
       const depth=(band-dx*dx*inv+.48*(rough[k]-.5))/.83;
       if(depth>0)mask[k]=Math.max(mask[k],Math.min(1,depth)*melt);
     }
   }
 }
 function frozenFloor(p){
   const c=p.ctx,center=p.spirits.elsa,trail=p.iceTrail;
   const latest=trail.at(-1);
   if(!latest||!center)return;
   const layer=p.snowLayer??=snowLayer();
   const {sheet,ctx,pixels,mask,rough}=layer;
   const left=Math.floor(p.cam.x/snowStep)-2,top=Math.floor(p.cam.y/snowStep)-2;
   const moved=left!==layer.left||top!==layer.top;
   if(moved){
     layer.left=left;layer.top=top;
     for(let j=0,k=0;j<snowRows;j++)for(let i=0;i<snowCols;i++,k++)
       rough[k]=crystalNoise[((j+top)&255)*256+((i+left)&255)];
   }
   const melting=trail[0].age>5;
   if(moved||melting||layer.melting||layer.head!==latest||layer.tail!==trail[0]||
      layer.x!==center.x||layer.y!==center.y){
     layer.head=latest;layer.tail=trail[0];layer.melting=melting;
     layer.x=center.x;layer.y=center.y;
     mask.fill(0);
     cover(layer,center,0,latest.radius);
     for(let j=trail.length-1;j>=0;j--){
       const q=trail[j];
       if(q.x!==center.x||q.y!==center.y||q.radius!==latest.radius)cover(layer,q,q.age,q.radius);
     }
     const rgba=pixels.data;
     for(let k=0;k<mask.length;k++){
       const i=k*4;
       if(!mask[k]){rgba[i+3]=0;continue}
       const a=ease(mask[k]),n=rough[k];
       rgba[i]=91+153*n;rgba[i+1]=182+77*n;rgba[i+2]=248+7*n;
       rgba[i+3]=(150+71*n)*a;
     }
     ctx.putImageData(pixels,0,0);
   }
   c.save();
   c.imageSmoothingEnabled=true;
   c.drawImage(sheet,left*snowStep,top*snowStep,snowCols*snowStep,snowRows*snowStep);
   // Frost flowers and snow grains stay put even when the camera slides.
   const t=data.reduced?0:p.t;
   for(let j=Math.floor(top/8);j<=(top+snowRows)/8;j++){
     for(let i=Math.floor(left/8);i<=(left+snowCols)/8;i++){
       const r=grain(i,j),x=8*i+8*grain(i+301,j),y=8*j+8*grain(i,j+221);
       const u=Math.floor(x)-left,v=Math.floor(y)-top;
       if(u<0||v<0||u>=snowCols||v>=snowRows)continue;
       const a=mask[v*snowCols+u];
       if(a<.06)continue;
       c.globalAlpha=ease(a)*(.58+.21*sin(t*1.8+18*r));
       if(r>.93)p.tools.sprite('frost',x*snowStep,y*snowStep,19+grain(j,i)*20,r*51);
       else if(r>.85)p.tools.sprite('sparkle',x*snowStep,y*snowStep,14+12*sin(t+48*r));
       else{
         c.beginPath();c.arc(x*snowStep,y*snowStep,1+2.3*r,0,TAU);
         c.fillStyle='#f7ffff';c.fill();
       }
     }
   }
   c.restore();
 }
 function ripple(c,e,u,soft,{circle,sprite}){
   const r=BattleSkills.waveRadius(e);
   circle(0,0,r,'#ffdc5212','#ed912776',23);
   circle(0,0,r,null,'#fff49d',10);
   circle(0,0,r*.92,null,'#ffffebe8',3);
   if(soft)return;
   for(let i=0;i<22;i++){
     const a=i*TAU/22;
     sprite(i%3?'sparkle':'star',r*cos(a),r*sin(a),20+12*sin(i+3*u),a);
   }
 }
 // Draw ground magic below creatures, their health bars and warning markers.
 function terrain(p){
   if(p.iceTrail.length)frozenFloor(p);
   const c=p.ctx,soft=data.reduced;
   for(const e of p.magic){
     if(e.kind!=='spikes'||e.t<0)continue;
     const u=e.t/e.life;
     c.save();c.translate(e.x,e.y);
     c.globalAlpha=Math.min(1,(1-u)*5)*(soft?.60:1);
     spires(c,e,u,soft,p.tools);
     c.restore();
   }
 }
 function spires(c,e,u,soft,{circle,sprite}){
   for(const point of e.spikes){
     const {x,y,seed,focus}=point;
     const start=focus?.35:.055+.11*(.5+.5*sin(seed*1.7));
     const phase=soft?1:ease(Math.min(1,Math.max(0,(e.t-start)/(focus?.13:.23))));
     const size=focus?1.05:.66+.18*sin(seed*2.1);
     c.save();c.translate(x,y);c.scale(size,size);
     c.globalAlpha*=focus?.92:.80;
     c.save();c.scale(1,.39);
     const root=c.createRadialGradient(0,0,3,0,0,95);
     root.addColorStop(0,'#2164b8cd');root.addColorStop(.48,'#88ecffc7');root.addColorStop(1,'#a6f9ff00');
     circle(0,0,95,root);
     for(let i=0;i<6;i++){
       const a=seed+i*TAU/6,length=52+17*sin(i*13+x)+19*phase;
       c.beginPath();c.moveTo(0,0);c.lineTo(34*cos(a+.26),34*sin(a+.26));
       c.lineTo(length*cos(a),length*sin(a));c.strokeStyle='#eaffffcb';c.lineWidth=3;c.stroke();
     }
     c.restore();
     if(phase>0){
       const h=phase*(148+31*sin(x));
       const skew=23*sin(y);
       const face=(fill,...pts)=>{
         c.beginPath();c.moveTo(pts[0],pts[1]);
         for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
         c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle='#cfffff';c.lineWidth=2;c.stroke();
       };
       const side=c.createLinearGradient(0,0,0,-h);
       side.addColorStop(0,'#5054cb');side.addColorStop(.51,'#159afa');side.addColorStop(1,'#efffff');
       c.save();c.scale(1,phase);
       face('#b9fbff',-51,-3,-67,-h*.51,-13,-20);
       face('#65c8ff',17,-19,55,-h*.68,48,-6);
       c.restore();
       face(side,-35,-7,skew,-h,2,8);
       face('#8eedff',2,8,skew,-h,33,-18);
       face('#eefeff',-31,-12,skew,-h,skew-2,-h*.64);
       face('#ffffff87',0,-8,skew,-h,9,-38);
       if(phase===1&&u<.58)sprite('sparkle',skew,-h,focus?49:30);
       if(!soft&&e.t-start<.48){
         const t=(e.t-start)/.48;
         c.globalAlpha*=1-t;
         for(let j=0;j<6;j++){
           const a=seed+2.4*j;
           sprite('sparkle',t*86*cos(a),30*t*sin(a)-t*(1-t)*(190+35*j),16+6*sin(a),a+t);
         }
       }
     }
     c.restore();
   }
 }
 function lunar(c,e,u,soft,{circle,sprite}){
   const size=88,cy=-107;
   c.save();c.translate(0,cy);
   const aura=c.createRadialGradient(0,0,60,0,0,340);
   aura.addColorStop(0,'#dfdfffde');aura.addColorStop(.6,'#4333b679');aura.addColorStop(1,'#23148000');
   circle(0,0,340,aura);
   const glow=c.createLinearGradient(-60,-80,50,89);
   glow.addColorStop(0,'#fff');glow.addColorStop(1,'#ffdf83');
   circle(0,0,size,glow,'#fffbea',6);
   for(const [x,y,r] of [[-31,-26,23],[48,5,18],[16,58,13],[-53,25,11]]){
     circle(x,y,r,'#e6ad544d');
   }
   for(let i=0;i<8;i++){
     const a=i*TAU/8+(soft?0:e.t*.57);
     sprite('sparkle',118*cos(a),118*sin(a),i%2?18:32);
   }
   c.restore();
   c.save();c.scale(1,.49);
   for(let i=0;i<4;i++){
     const t=soft?i/4:(i/4+1-e.t*.67%1)%1;
     circle(0,0,65+244*t,null,'#ecebffc9',6);
   }
   c.restore();
   if(!soft)for(const m of e.group){
     if(m.hp<=0)continue;
     const dx=m.x-e.x,dy=m.y-e.y;
     if(Math.hypot(dx,dy)<99)continue;
     c.beginPath();c.moveTo(dx,dy);c.quadraticCurveTo(dx*.5-dy*.26,dy*.5+dx*.26,0,0);
     c.strokeStyle='#7968ffab';c.lineWidth=8;c.stroke();c.strokeStyle='#e7eeff';c.lineWidth=3;c.stroke();
   }
 }
 function cyclone(c,e,u,soft,{sprite}){
   const t=soft?0:e.t*7+e.index;
   for(let i=0;i<8;i++){
     const y=33-i*25,x=(i-3)*3*sin(.5*t+.34*i),r=15+12*i;
     c.beginPath();c.ellipse(x,y,r,10+i*1.82,.13*sin(t),0,TAU);
     c.fillStyle='#ff69a849';c.fill();
     c.beginPath();c.ellipse(x,y,r,11+i*1.82,.13*sin(t),t+i*.65,t+i*.65+4.54);
     c.lineWidth=12;c.strokeStyle='#b4115ed9';c.stroke();c.lineWidth=5;c.strokeStyle='#fff7d3';c.stroke();
     const a=t+i*2;
     sprite(i%3?'rose':'heart',x+r*cos(a),y+20*sin(a),29+i*3,a);
   }
 }
 function effects(p,tools){
   const {circle,sprite,stroke}=tools,c=p.ctx,soft=data.reduced;
   c.save();
   for(const e of p.magic){
     if(e.t<0||e.kind==='spikes')continue;
     const u=e.t/e.life;
     c.save();c.translate(e.x,e.y);
     c.globalAlpha=Math.min(1,(1-u)*5)*(soft ? .60 : 1);
     if(e.kind==='ripple')ripple(c,e,u,soft,tools);
     else if(e.kind==='ray')moonlight(c,e,u,soft,tools);
     else if(e.kind==='burst'||e.kind==='chill'||e.kind==='bloom'){
       const bud=e.kind==='bloom',ice=e.kind==='chill',r=(e.reach||53)*(1-(1-u)**3);
       circle(0,0,r,bud?'#ff87c235':ice?'#6af8ff42':'#ff793424',bud?'#ffcff6':ice?'#efffff':'#ffda83',5);
       if(!soft)for(let j=0;j<(bud?3:7);j++){
         const a=j*TAU/(bud?3:7);
         sprite(bud?'rose':ice?'sparkle':'fire',r*.81*cos(a),r*.81*sin(a),(ice?23:41)*(1-u),a);
       }
     }else if(e.kind==='ice'){
       for(let i=0;i<10;i++){
         const a=i*2.4,d=44+u*(70+i*6);
         sprite('lance',d*cos(a),d*sin(a)+70*u*u,18+i%3*8,a+u*5);
       }
     }else if(e.kind==='snow'||e.kind==='rain'){
       const ice=e.kind==='snow',r=e.reach;
       if(ice){
         const mist=c.createRadialGradient(0,0,0,0,0,r);
         mist.addColorStop(0,'#b6ffff0a');mist.addColorStop(.68,'#90e7ff42');mist.addColorStop(1,'#90e7ff00');
         circle(0,0,r,mist);
       }else circle(0,0,r,'#43ffd528','#bbffd9cc',4);
       if(!soft&&!ice)for(let i=0;i<5;i++){
         c.beginPath();const a=1.26*i+e.t*1.6;
         c.arc(0,0,r*(.63+.075*i),a,a+1.56);
         c.strokeStyle='#ffd8e993';c.lineWidth=2+i;c.stroke();
       }
       for(let i=0;i<(soft?14:65);i++){
         const a=i*2.39996+(soft?0:e.t*(1+i%5*.34)),d=r*Math.sqrt((i*19%67+1)/68);
         const x=cos(a)*d,y=sin(a)*d;
         if(ice)sprite(i%4?'sparkle':'frost',x,y,13+(i%5)*7,a);
         else sprite(i%9?'rose':'heart',x,y,24+i%4*5,a);
       }
     }else if(e.kind==='blast'){
       const r=e.reach*(1-(1-u)**3);
       circle(0,0,r,'#ff7d293b','#ffed9e',9);
       circle(0,0,.82*r,'#ffb93830','#ff7c51',7);
       if(!soft)for(let i=0;i<19;i++){
         const a=i*2.4,d=r*(.45+i%6*.1);
         sprite(i%2?'fire':'star',d*cos(a),d*sin(a),r*.27*(1-u),a);
       }

     }else if(e.kind==='moon')lunar(c,e,u,soft,tools);
     else if(e.kind==='roseWind')cyclone(c,e,u,soft,tools);
     else if(e.kind==='ward'){
       circle(0,0,94+49*u,null,e.color,8);
       sprite(e.color==='#ffdb68'?'shield':'heart',0,-110-43*u,75);
     }else if(e.kind==='bomb'){
       const d=e.reach*Math.min(1,.25+u*2.3);
       circle(0,0,d,'#ff3f2966','#ffea91',12);
       circle(0,0,d*.66,'#ffcc6499','#fff5cd',8);
       for(let i=0;i<14;i++){
         const a=i*TAU/14;
         sprite('fire',d*cos(a)*.84,d*sin(a)*.84,115+23*sin(i),a+1.57);
       }
     }else if(e.kind==='slash'){
       for(const [width,color] of [[42,'#4931beac'],[23,'#68bfff'],[8,'#fff']]){
         stroke(e.from.x-e.x,e.from.y-e.y,{x:e.to.x-e.x,y:e.to.y-e.y},width,color);
         c.beginPath();c.arc(0,0,76+62*u,e.a-2.72,e.a+.71);
         c.strokeStyle=color;c.lineWidth=width*.72;c.stroke();
       }
       sprite('sword',12,-11,128,e.a);
     }else if(e.kind==='sword'){
       c.rotate(e.angle);
       if(!e.fired){
         const t=e.t/.86;
         stroke(0,0,{x:1800,y:0},2*BattleSkills.BEAM,'#ffe87730');
         stroke(0,0,{x:1800,y:0},6,'#ffc43d8c');
         circle(0,0,28+58*t,'#fff47366','#fffdbe',5);
         for(let i=0;i<10;i++){
           const a=i*TAU/10+(soft?0:t*3),r=168-128*t;
           sprite('star',r*cos(a),r*sin(a),26+12*t);
         }
         sprite('sword',12,-67,151,Math.PI/4);
       }else{
         for(const [w,col] of [[2*BattleSkills.BEAM,'#ff8a2059'],[209,'#ffc92ec0'],[131,'#fff29a'],[62,'#fff']])
            stroke(0,0,{x:1940,y:0},w,col);
         if(!soft)for(let j=0;j<17;j++)sprite('sparkle',(e.t*1370+j*431)%1730,j%2?66:-68,40);
       }
     }
     c.restore();
   }
   const v=p.machine;
   if(v){
      const {x,y,side,reach:r,t,alert}=v;
      const landing=soft?0:480*Math.max(0,1-t*2)**2;
      for(let i=1;i<v.trail.length;i++)stroke(v.trail[i-1].x,v.trail[i-1].y,v.trail[i],20-i*2,'#ff6e3088');
      circle(x,y,65,'#7133534f','#ffdf8f',3);
      if(alert){
        circle(x,y,r,'#ff3b382b','#ff6153',8);circle(x,y,r*(.81+.15*sin(t*12)),null,'#fff7a6',6);
      }
      const wobble=soft?0:sin(t*(alert?31:14));
      sprite('unit',x+(alert?5*wobble:0),y-65-landing-Math.abs(wobble)*12,191,wobble*.09,side>0);
      if(v.grab)grasp(v,tools);
      if(alert)circle(x,y-64,92,'#ff21214e','#fff7a6',3);
   }
   c.restore();
 }
 function potion(p,g,{circle,sprite}){
   const c=p.ctx;c.save();c.translate(g.x,g.y+(data.reduced?0:5*Math.sin(p.t*4)));
   if(g.heal){
     circle(0,0,42,'#aa235e81','#ffdddd',3);
     c.fillStyle='#ffdc8a';c.fillRect(-11,-36,22,17);
     circle(0,4,26,'#fd316e','#fff3de',4);
     sprite('heart',0,4,35);
     c.fillStyle='white';c.fillRect(-9,1,18,6);c.fillRect(-3,-5,6,18);
     c.restore();return;
   }
   circle(0,0,41,'#1c645588','#d6fffc',3);
   c.fillStyle='#ffcc77';c.fillRect(-11,-35,22,18);
   circle(0,5,24,'#2cf8de','#fff',4);
   circle(-10,-5,5,'white');
   c.beginPath();c.moveTo(4,-11);c.lineTo(-9,8);c.lineTo(0,8);c.lineTo(-4,21);c.lineTo(12,1);c.lineTo(3,1);
   c.fillStyle='#163780';c.fill();c.restore();
 }
 return {icons,hearts,pic,preload,tools,seal,effects,potion,terrain,night,blades,shots};
})();
