'use strict';
window.IsleArt=(()=>{
 const TAU=Math.PI*2, {cos,sin}=Math;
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
 function spires(c,e,u,soft,{circle,sprite}){
   const phase=Math.min(1,Math.max(0,(e.t-.17)/.32));
   circle(0,0,e.reach,'#243f9d49','#9affff',6);
   for(const point of e.spikes){
     const x=point.x-e.x,y=point.y-e.y;
     c.save();c.translate(x,y);
     c.scale(1,.32);circle(0,0,52,'#2935818c','#dbffff',5);c.scale(1,1/.32);
     if(e.t>.15){
       const h=(soft?1:phase)*(132+37*sin(x));
       const skew=23*sin(y);
       const face=(fill,...pts)=>{
         c.beginPath();c.moveTo(pts[0],pts[1]);
         for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
         c.closePath();c.fillStyle=fill;c.fill();c.strokeStyle='#cfffff';c.lineWidth=2;c.stroke();
       };
       face('#3976e4',-35,-7,skew,-h,2,8);
       face('#8eedff',2,8,skew,-h,33,-18);
       face('#eefeff',-32,-9,skew,-h,skew-1,-h*.61);
       if(phase===1&&u<.58)sprite('sparkle',skew,-h,40);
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
     if(e.t<0)continue;
     const u=e.t/e.life;
     c.save();c.translate(e.x,e.y);
     c.globalAlpha=Math.min(1,(1-u)*5)*(soft ? .60 : 1);
     if(e.kind==='ice'){
       for(let i=0;i<10;i++){
         const a=i*2.4,d=44+u*(70+i*6);
         sprite('lance',d*cos(a),d*sin(a)+70*u*u,18+i%3*8,a+u*5);
       }
     }else if(e.kind==='snow'||e.kind==='rain'){
       const ice=e.kind==='snow',r=e.reach;
       circle(0,0,r,ice?'#5ae9fc1d':'#43ffd528',ice?'#d0ffffa6':'#bbffd9cc',4);
       if(!soft)for(let i=0;i<5;i++){
         c.beginPath();const a=1.26*i+e.t*(ice?2.6:1.6);
         c.arc(0,0,r*(.63+.075*i),a,a+1.56);
         c.strokeStyle=ice?'#e8ffff70':'#ffd8e993';c.lineWidth=2+i;c.stroke();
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
     }else if(e.kind==='catch'){
       const x=(e.target.x-e.x)*u,y=(e.target.y-e.y-48)*u;
       sprite(e.foe,x,y,e.width*(1-u),u*3);
       circle(x,y,42*(1-u),'#fff4a655','#fff8c2',4);
     }else if(e.kind==='spikes')spires(c,e,u,soft,tools);
     else if(e.kind==='moon')lunar(c,e,u,soft,tools);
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
         stroke(0,0,{x:1800,y:0},6,'#ffc43d8c');
         circle(0,0,28+58*t,'#fff47366','#fffdbe',5);
         for(let i=0;i<10;i++){
           const a=i*TAU/10+(soft?0:t*3),r=168-128*t;
           sprite('star',r*cos(a),r*sin(a),26+12*t);
         }
         sprite('sword',12,-67,151,Math.PI/4);
       }else{
         for(const [w,col] of [[186,'#ff8a2040'],[115,'#ffc92ec0'],[66,'#fff29a'],[24,'#fff']])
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
      if(alert)circle(x,y-64,92,'#ff21214e','#fff7a6',3);
   }
   c.restore();
 }
 function potion(p,g,{circle}){
   const c=p.ctx;c.save();c.translate(g.x,g.y+(data.reduced?0:5*Math.sin(p.t*4)));
   circle(0,0,41,'#1c645588','#d6fffc',3);
   c.fillStyle='#ffcc77';c.fillRect(-11,-35,22,18);
   circle(0,5,24,'#2cf8de','#fff',4);
   circle(-10,-5,5,'white');
   c.beginPath();c.moveTo(4,-11);c.lineTo(-9,8);c.lineTo(0,8);c.lineTo(-4,21);c.lineTo(12,1);c.lineTo(3,1);
   c.fillStyle='#163780';c.fill();c.restore();
 }
 return {seal,effects,potion};
})();
