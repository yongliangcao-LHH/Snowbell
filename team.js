'use strict';
window.Team=(()=>{
 const ids=['elsa','asuka','ana','saber','lan'];
 const profiles={
  elsa: ['Elsa','#79edff','frost',"I'm Princess Elsa!","Let's make a blizzard!",'Ice Arrow','Ice Lock','Blizzard'],
  asuka:['Asuka','#ff9384','star',"I'm Asuka. Let's go!",'Leave it to me!','Star Bolt','Twin Beams','Unit-02'],
  ana:  ['Ana','#87ffbb','berry',"I'm Ana. Let's go!","I'll heal the crystal!",'Rose Dart','Heart Ring','Bloom'],
  saber:['Saber','#ffdf71','arrow',"I'm Saber. Follow me!",'Shields up!','Sun Edge','Gold Shield','Sunburst'],
  lan:  ['Lan','#b1afff','moon',"I'm Lan. Let's go!",'Moon blades!','Moon Blade','Twin Moons','Moon Dance']
 };
 const valid=id=>ids.includes(id);
 const leader=()=>valid(data.hero)?data.hero:'elsa';
 const spells={
    elsa:['Ice Volley','Deep Frost'],asuka:['Rocket Rain','Big Boom'],
    ana:['Rose Ring','Heart Song'],saber:['Blade Dance','Sun Shield'],lan:['Twin Moons','Blue Tide']
 };
 const skills=id=>spells[id];
 // Deal the other four heroes once per adventure. Last place is the Sky Guard ally.
 function deal(hero,prior){
   const others=ids.filter(id=>id!==hero);
   if(Array.isArray(prior)&&prior.length===4&&others.every(id=>prior.includes(id)))return prior;
   for(let i=others.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));
     [others[i],others[j]]=[others[j],others[i]];
   }
   return others;
 }
 function buddy(n){
   const hero=leader();
   if(!valid(data.hero))return ids.filter(id=>id!==hero)[n];
   data.buddies=deal(hero,data.buddies);
   return data.buddies[n];
 }
 const name=id=>profiles[id][0], color=id=>profiles[id][1], glyph=id=>profiles[id][2];
 const greet=id=>profiles[id][3], cheer=id=>profiles[id][4], talent=(id,tier=2)=>profiles[id][5+tier];
 const src=id=>'art/'+(id==='elsa'?'elsa-start':id)+'.png';
 const img=id=>'<img draggable="false" src="'+src(id)+'" alt="'+name(id)+'">';
 const actor=(id,x,base,h,other='')=>{
    const w=h*2/3;
    return at(portrait(id),x-w/2,base-h,w,h,'hero person-'+id+' '+other)
      .replace('<div ','<div data-person="'+id+'" ');
 };
 const face=id=>'<span class="team-face face-'+id+'" style="--tint:'+color(id)+'">'+img(id)+'</span>';
 return {ids,valid,leader,deal,buddy,skills,name,color,glyph,greet,cheer,talent,src,img,actor,face};
})();
