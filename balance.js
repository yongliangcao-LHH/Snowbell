'use strict';
// Use a single damage budget per enemy per cast. A rocket or returning blade may
// cross the same enemy several times, but cannot multiply its damage budget.
window.SnowBalance=(()=>{
 const powers={
   elsa: [[16,.60],[0,0]],
   asuka:[[15,.55],[23,.70]],
   ana:  [[10,.35],[0,0]],
   saber:[[22,.65],[0,0]],
   lan:  [[15,.55],[5,.15]]
 };
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 function budget(hero,i,c,wave,waves,scale=1){
   const [base,cap]=powers[hero][i];
   let damage=base*scale*(c.witch?2:c.king ? .8 : 1);
   if(!c.witch&&wave+1>waves/2)damage=Math.min(damage,c.max*cap);
   return Math.floor(damage);
 }
 function unitDamage(c,wave,waves,spent,blast){
   const remaining=budget('asuka',1,c,wave,waves)-(spent[c.index]||0);
   const amount=Math.max(0,Math.min(remaining,blast?46:c.witch?14:9));
   spent[c.index]=(spent[c.index]||0)+amount;
   return amount;
 }
 function volley(hero,i,clouds,wave,waves){
   const front=clouds.filter(c=>c.hp>0).sort((a,b)=>(a.lane.length-a.travel)-(b.lane.length-b.travel));
   const hits=new Map();
   function tag(c,scale=1){
     hits.set(c,Math.max(hits.get(c)||0,budget(hero,i,c,wave,waves,scale)));
   }
   let center=front[0];
   if(!center)return {hits};
   if(hero==='elsa')for(const c of i?front:front.slice(0,3))tag(c);
   if(hero==='asuka'&&!i){
     for(const target of front.slice(0,4)){
       tag(target);
       for(const c of front)if(distance(c,target)<=112)tag(c,.45);
     }
   }
   if(hero==='ana'&&!i)for(const c of front)if(distance(c,center)<=335)tag(c);
   if(hero==='saber'&&!i){
     center=front.reduce((a,b)=>b.hp>a.hp?b:a);
     for(const c of front)if(distance(c,center)<=160)tag(c,c===center?1:.45);
   }
   if(hero==='lan'){
     if(i)front.forEach(c=>tag(c));
     else{
       // Both arcs travel from the heroine's hand to the far end of the pack.
       center=front.at(-1);
       const dx=center.x-143,dy=center.y-585,d2=dx*dx+dy*dy||1;
       for(const c of front){
         const t=Math.max(0,Math.min(1,((c.x-143)*dx+(c.y-585)*dy)/d2));
         if(Math.hypot(c.x-143-t*dx,c.y-585-t*dy)<=172)tag(c);
       }
     }
   }
   return {hits,center};
 }
 return {volley,unitDamage};
})();
