'use strict';
// TD uses smaller health pools. All hits from a cast share a per-target limit.
window.SnowBalance=(()=>{
 const V=window.SkillBook.values,C=V.common;
 const factor=c=>c.witch?C.witch/100:c.king?C.king/100:1;
 function budget(hero,i,c,wave,waves){
   const h=V[hero],base=(i?h.tdSecond:h.tdBase)||0,cap=((i?h.tdLimit:h.tdCap)||0)/100;
   const full=base*factor(c);
   return c.witch||wave+1<=waves/2?full:Math.min(full,Math.floor(c.max*cap));
 }
 function spend(ledger,c,total,n){
   const prior=ledger[c.index]||0;
   const amount=Math.max(0,Math.min(total-prior,n));
   ledger[c.index]=prior+amount;
   return amount;
 }
 function first(z,c,n,ledger=z.spent,rage=false){
   const cap=budget(z.hero,0,c,z.wave,z.waves.length)*(rage?1+V.asuka.power/100:1);
   return spend(ledger,c,cap,n*factor(c));
 }
 function biteLimit(c,wave,waves){
   if(c.king||c.witch)return budget('asuka',1,c,wave,waves);
   return wave+1>waves/2?Math.floor(V.asuka.tdLimit/100*c.max):c.max;
 }
 function unitDamage(c,wave,waves,spent,blast,b=0){
   const full=budget('asuka',1,c,wave,waves);
   const boss=c.king||c.witch;
   // An ordinary bite consumes the entire available allowance. Boss bites
   // divide the detonation into quarters and cannot spend it twice on reload.
   // A max-rank meal removes the whole ordinary target in one operation.
   // There is no remaining HP on which a later hit could spend a budget.
   if(!boss&&!blast&&b+1>=V.asuka.unlock)return c.hp;
   const limit=biteLimit(c,wave,waves);
   return spend(spent,c,limit,blast?full:boss?full*V.asuka.quarter/100:c.hp);
 }
 function canBite(z,c){
   if(z.b+1>=V.asuka.unlock&&!c.king&&!c.witch)return true;
   const limit=biteLimit(c,z.wave,z.waves.length);
   return (z.unit.spent[c.index]||0)<limit-1e-8;
 }
 const strength=(id,rank)=>V[id].tdBase*(C.start+(100-C.start)*BattleSkills.rank(rank)/BattleSkills.MAX_RANK)/100;
 return {budget,first,unitDamage,canBite,strength};
})();
