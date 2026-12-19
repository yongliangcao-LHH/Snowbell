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
     }else if(e.kind==='moon'){
       const d=u*e.reach;
       const color=['#98ebff','#5ac2ff','#8c9fff'][e.pass];
       circle(0,0,d,null,color,7);
       for(let i=0;i<9;i++){
         const a=TAU*i/9+(soft?0:2.4*u)+e.pass*.42;
         c.beginPath();c.arc(0,0,d,a-.45,a);c.lineWidth=4;c.strokeStyle='#f1feff';c.stroke();
         sprite('moon',d*cos(a),d*sin(a),60,a);
       }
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
      const {x,y,side,reach:r,t}=v;
      const landing=soft?0:480*Math.max(0,1-t*2)**2;
      const alert=t>=5;
      for(let i=1;i<v.trail.length;i++)stroke(v.trail[i-1].x,v.trail[i-1].y,v.trail[i],20-i*2,'#ff6e3088');
      circle(x,y,65,'#7133534f','#ffdf8f',3);
      if(alert){
        circle(x,y,r,'#ff3b382b','#ff6153',8);circle(x,y,r*(t-5),null,'#fff49a',6);
      }
      const wobble=soft?0:sin(t*(alert?31:14));
      sprite('unit',x+(alert?5*wobble:0),y-65-landing-Math.abs(wobble)*12,191,wobble*.09,side>0);
      if(alert)circle(x,y-64,92,'#ff21214e','#fff7a6',3);
      else if(v.meal)for(let k=0;k<v.meal;k++)sprite('star',x-46+k*18,y+29,21);
   }
   c.restore();
 }
 return {seal,effects};
})();
