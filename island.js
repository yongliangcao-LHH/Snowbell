'use strict';
// All locations are world coordinates. A map pin sets a destination only.
// Encounter checks in dragon.js always use the hero's actual position.
window.SnowIsland=(()=>{
 const width=6912,height=4608,gate=4;
 const project=({x,y})=>({x:x*width/4608,y:y*height/3072});
 const margins=project({x:415,y:340});
 const box={left:margins.x,right:width-margins.x,top:margins.y,bottom:height-326*height/3072};
 const spawn=project({x:2304,y:1790});
 const places=[
   {x:668,y:557},{x:3940,y:533},{x:642,y:2490},{x:3909,y:2505},
   {x:2304,y:637}
 ].map(project);
 // The four stone rings on the mountain painting, clockwise from the northeast.
 const shrines=[[1211,226],[1195,830],[355,833],[331,227],[768,512]]
   .map(([x,y])=>({x:x*width/1536,y:y*height/1024}));
 const sites=r=>r.myth?shrines:places;
 const lords=['Hundred Eyes','Lotus Vision','Venom Lord','Lingji','Sun Wukong'];
 function seal(i,done=false){
   if(i===gate)return '<span class="bm-seal">✦</span>';
   return '<span class="bm-badge"><i class="bm-emblem bm-g'+i+'"></i><b>'+(done?'✓':i+1)+'</b></span>';
 }
 const objective=r=>r.seals===4?'✦  Return to the altar':seal(r.seals)+lords[r.seals];
 // Rescale the overworld only. A saved arena is always in screen coordinates.
 function migrate(p){
   const resize=p.v===3?g=>({x:g.x*width/5644,y:g.y*height/3762}):project;
   Object.assign(p,resize(p));
   if(Array.isArray(p.gems))for(const g of p.gems)if(g)Object.assign(g,resize(g));
   const i=p.battle||p.phase==='gate'?gate:p.phase==='meet'?p.order.indexOf(p.draft)-1:-1;
   if(i>=0&&places[i]&&near(p,i,105)&&!near(p,i))Object.assign(p,places[i]);
   p.v=4;
 }
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const inside=(x,y)=>({x:clamp(x,box.left,box.right),y:clamp(y,box.top,box.bottom)});
 function near(p,i,extra=0){
   const q=sites(p)[i];
   return !!q&&Math.hypot(p.x-q.x,p.y-q.y)<=(i===gate?203:164)+extra;
 }
 const name=(r,i)=>r.myth?(i===gate?'Altar':lords[i]):i===gate?'Castle':Palace.name(r.order[i+1]);
 const available=(r,i)=>r.myth?i===r.seals:i===gate||!!places[i]&&!r.party.includes(r.order[i+1]);
 const castle='<img draggable="false" alt="" src="art/castle.png">';
 const mapW=348,mapH=232;
 const edge=[];
 for(let x=103;x<=1497;x+=34){
   edge.push({x,y:x>480&&x<1120?268:214});edge.push({x,y:x<466?606:744});
 }
 for(let y=248;y<744;y+=34){
   if(y<606)edge.push({x:103,y});
   edge.push({x:1497,y});
 }
 function landmark(r,i){
   const pos=places[i],isGate=i===gate,id=r.order[i+1];
   const art=isGate?at(castle,-95,-132,510,510,'di-fort'):at(Palace.front(id,r.rescued.includes(id)),-26,-5,372,372,'di-fort');
   const label=isGate?'Castle':Palace.name(id);
   return at('<i></i><i></i>',pos.x-151,pos.y-37,302,153,'di-portal'+(isGate?' fort':''))+
     btn('d-guide'+i,label,art+txt(label,8,isGate?377:358,304,68,35,'di-town-name'),pos.x-160,pos.y-300,320,402,'di-town');
 }
 function details(){
   // Small drifting pollen gives the meadow depth, independent of camera motion.
   let motes='';
   for(let i=1;i<98;i++){
     const s=6+(i*11)%15;
     motes+=at('',170+(i*871)%(width-340),200+(i*i*83)%(height-400),s,s,'di-mote','animation-delay:-'+i%7+'.'+i%10+'s');
   }
   for(let i=1;i<=170;i++){
     const x=371+(i*2801)%(width-745),y=375+(i*i*389)%(height-732);
     const accent=x<width/2?(y<height/2?'#dabaef':'#ffcf79'):(y<height/2?'#deffff':'#ffc6dc');
     motes+=at('<i></i><i></i><i></i>',x,y,53,29,'di-blooms','--petal:'+accent+';transform:rotate('+(i%55-27)+'deg) scale('+(0.55+i%9*.08)+')');
   }
   return motes;
 }
 function mount(p,r){
   const land=$('#di-land'),markers=$('#di-markers'),mini=$('#di-mini');
   land.style.width=width+'px';land.style.height=height+'px';
   let spots='',pins='',targets='';
   if(r.myth){
     land.className='bm-land';mini.className='bm-mini';
     let buildings='';
     for(const [i,v] of shrines.entries()){
       const done=i<r.seals,active=available(r,i),label=name(r,i);
       const key='d-guide'+i,title=i===4?'Altar':(i+1)+' · '+label;
       const status=active?' active':done?' done':' locked';
       const badge=seal(i,done);
       const art=i===4||done?'':at('',-158,-298,316,316,'bm-guardian bm-g'+i);
       buildings+=i===4?at('',v.x-687,v.y-509,1374,1019,'bm-altar'):
         at('',v.x-630,v.y-625,1260,840,'bm-arch');
       spots+=at('<i></i>'+art+txt((i===gate?active?'✦  ':'◆  ':badge)+label,-184,50,368,59,32,'bm-caption'),v.x,v.y,0,0,'bm-shrine'+status);
       targets+=btn(key,title,badge,v.x/width*mapW-27,v.y/height*mapH-27,54,54,'bm-icon'+status);
       if(active)pins+=btn(key,title,'<span class="di-arrow"></span>'+badge,0,0,94,94,'di-pin bm-icon active');
     }
     // Native-size local relief stays sharp while the outer landscape and
     // minimap share the continuous painting and the same world coordinates.
     land.innerHTML='<img class="di-terrain" draggable="false" alt="" src="art/myth/mountain.png">'+
       '<div class="bm-paving"></div>'+buildings+'<div id="di-towns"></div>';
   }else for(const [i,v] of places.entries()){
      if(!available(r,i))continue;
      const art=i===gate?castle:Team.face(r.order[i+1]);
      const tag=name(r,i),sealed=i!==gate&&!r.rescued.includes(r.order[i+1]);
      spots+=landmark(r,i);
      pins+=btn('d-guide'+i,tag,'<span class="di-arrow"></span><span class="di-pin-art">'+art+'</span>',0,0,94,94,
         'di-pin'+(i===gate?' di-crown':sealed?' pc-sealed':''));
      targets+=btn('d-guide'+i,tag,art,v.x/width*mapW-33,v.y/height*mapH-33,66,66,
         'di-pin-map'+(i===gate?' di-crown':sealed?' pc-sealed':''));
   }
   if(!land.firstChild)land.innerHTML='<img class="di-terrain" draggable="false" alt="" src="art/island.png">'+
     '<div class="di-flecks">'+details()+'</div><div id="di-towns"></div>';
   $('#di-towns').innerHTML=spots;
   markers.innerHTML=pins;
   mini.innerHTML=at('',0,0,mapW*1600/width,mapH*1000/height,'di-viewport')+targets+
     at('',0,0,22,22,'di-here');
   p.chart={land,pins:[...markers.children],towns:[...land.querySelectorAll('.di-town-name')],
     mini:[...mini.querySelectorAll('button')],here:mini.lastElementChild,
     viewport:mini.firstElementChild};
   update(p,r,0);
 }
 function update(p,r,dt){
   const cam=p.cam,ui=p.chart;
   // Raise the camera near the gate to keep the top of the castle below the HUD.
   const gateDistance=r.myth?Math.min(...shrines.map(q=>Math.hypot(p.x-q.x,p.y-q.y))):
     Math.hypot(p.x-places[gate].x,p.y-places[gate].y);
   const lift=242*clamp((840-gateDistance)/605,0,1);
   const goalX=clamp(p.x-800,0,width-1600),goalY=clamp(p.y-524-lift,0,height-1000);
   const speed=dt&&!data.reduced?1-Math.exp(-8*dt):1;
   cam.x+=(goalX-cam.x)*speed;
   cam.y+=(goalY-cam.y)*speed;
   if(Math.abs(goalX-cam.x)<.04)cam.x=goalX;
   if(Math.abs(goalY-cam.y)<.04)cam.y=goalY;
   const key=[p.x,p.y,cam.x,cam.y,p.nav].join(',');
   if(ui.key===key)return;
   ui.key=key;
   const place=(el,x,y)=>el.style.transform='translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0)';
   place(ui.land,-cam.x,-cam.y);
   place(ui.viewport,cam.x*mapW/width,cam.y*mapH/height);
   place(ui.here,p.x*mapW/width-11,p.y*mapH/height-11);
   const taken=[];
   ui.pins.forEach((el,j)=>{
      const i=Number(el.dataset.k.slice(-1)),dest=sites(r)[i];
      if(!r.myth)ui.towns[j].style.visibility=near(p,i,75)?'hidden':'visible';
      el.classList.toggle('di-follow',p.nav===i);
      ui.mini[r.myth?i:j].classList.toggle('di-follow',p.nav===i);
      const x=dest.x-cam.x,y=dest.y-cam.y;
      const visible=x>105&&x<1495&&y>50&&y<825&&!(x<414&&y>628);
      el.hidden=visible;
      if(visible)return;
      const dx=x-800,dy=y-500;
      const scale=Math.min(697/Math.abs(dx||1),(dy<0?286:244)/Math.abs(dy||1));
      let u=800+dx*scale,v=500+dy*scale;
      if(u<466&&v>606)v=606;
      if(u>480&&u<1120&&v<268)v=268;
      // Palaces can line up as the camera reaches the coast. Keep both handles reachable.
      const free=(x,y)=>!taken.some(q=>(q.x-x)**2+(q.y-y)**2<134**2);
      if(!free(u,v)){
         let best=Infinity,closest;
         for(const q of edge){
            const d=(q.x-u)**2+(q.y-v)**2;
            if(d<best&&free(q.x,q.y)){closest=q;best=d}
         }
         u=closest.x;v=closest.y;
      }
      taken.push({x:u,y:v});
      place(el,u-47,v-47);
      el.firstElementChild.style.transform='rotate('+Math.atan2(dest.y-p.y,dest.x-p.x)+'rad)';
   });
 }
 return {width,height,box,spawn,gate,places,shrines,sites,lords,objective,migrate,inside,near,name,available,mount,update};
})();
