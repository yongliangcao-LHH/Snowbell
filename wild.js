'use strict';
window.WildHunt=(()=>{
 function spawn(p,r,saved){
   const kind=saved?.kind||(r.wardens%2?'mage':'guard');
   const hp=63+23*r.party.length+6*Math.min(30,r.level);
   const x=p.x+(p.x<SnowIsland.width/2?570:-570),y=p.y+(p.y<SnowIsland.height/2?162:-162);
   p.foes.push({x,y,kind,elite:true,hp,max:hp,r:62,w:173,speed:127,fire:1.2,flash:0,
     phase:0,root:0,slow:0,frozen:0,...saved});
   if(!saved){
     p.cue=2.2;p.text=kind==='guard'?'Forest King':'Storm Mage';
     say('A little boss is coming!');
   }
 }
 function step(m,p,dt,{hurt,fireball,ring,approach,turn}){
   const mage=m.kind==='mage',d=Math.hypot(m.x-p.x,m.y-p.y);
   if(m.mark){
     if((m.mark.t-=dt)>0)return;
     const q=m.mark;
     if(mage){
       const a=turn(m,q);
       for(let i=-2;i<=2;i++)fireball(m,a+i*.26,213,22);
     }else{
       m.x=q.x;m.y=q.y;ring(q,'#ff963e',161,.62);
       if(Math.hypot(q.x-p.x,q.y-p.y)<156)hurt();
     }
     m.fire=mage?2.85:2.4;m.mark=null;sfx('cast');
   }else{
     m.fire-=dt;
     if(d<(mage?525:300)&&m.fire<=0)m.mark={x:p.x,y:p.y,t:1.15};
     else if(d>(mage?390:106))approach(m,p,(d>935?489:m.speed)*(m.slow>0 ? .35 : 1)*dt);
   }
 }
 function draw(p,m,{circle,sprite,stroke}){
   const q=m.mark;
   if(q){
     if(m.kind==='guard'){
       circle(q.x,q.y,144,'#fa305950','#fff989',5);
       circle(q.x,q.y,144*(1-q.t/1.15),null,'#dc2758',6);
     }else for(let i=-2;i<=2;i++){
       const a=Math.atan2(q.y-m.y,q.x-m.x)+i*.26;
       stroke(m.x,m.y,{x:m.x+350*Math.cos(a),y:m.y+350*Math.sin(a)},7,'#ffb644');
     }
   }
   const x=m.x,y=m.y-102;
   stroke(x-79,y,{x:x+79,y},23,'#382150');
   stroke(x-79,y,{x:x-79+158*Math.max(0,m.hp)/m.max,y},14,m.kind==='guard'?'#ffc72e':'#ef94ff');
   for(const i of [-1,0,1])sprite('star',x+i*26,y-32+Math.abs(i)*7,i?28:42);
 }
 return {spawn,step,draw};
})();
