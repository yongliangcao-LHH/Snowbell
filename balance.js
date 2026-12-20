'use strict';
// TD uses smaller health pools. All hits from a cast share a per-target limit.
window.SnowBalance=(()=>{
 const powers={
   elsa: [[16,.60],[10,.35]],
   asuka:[[15,.55],[23,.70]],
   ana:  [[10,.35],[0,0]],
   saber:[[22,.65],[0,0]],
   lan:  [[15,.55],[11.5,.35]]
 };
 function budget(hero,i,c,wave,waves){
   const [base,cap]=powers[hero][i];
   const full=base*(c.witch?2:c.king?.8:1);
   return c.witch||wave+1<=waves/2?full:Math.min(full,Math.floor(c.max*cap));
 }
 function spend(ledger,c,total,n){
   const prior=ledger[c.index]||0;
   const amount=Math.max(0,Math.min(total-prior,n));
   ledger[c.index]=prior+amount;
   return amount;
 }
 function first(z,c,n,ledger=z.spent){
   const cap=budget(z.hero,0,c,z.wave,z.waves.length);
   return spend(ledger,c,cap,n*(c.witch?2:c.king?.8:1));
 }
 function biteLimit(c,wave,waves){
   if(c.king||c.witch)return budget('asuka',1,c,wave,waves);
   return wave+1>waves/2?Math.floor(powers.asuka[1][1]*c.max):c.max;
 }
 function unitDamage(c,wave,waves,spent,blast,b=0){
   const full=budget('asuka',1,c,wave,waves);
   const boss=c.king||c.witch;
   // An ordinary bite consumes the entire available allowance. Boss bites
   // divide the detonation into quarters and cannot spend it twice on reload.
   // A max-rank meal removes the whole ordinary target in one operation.
   // There is no remaining HP on which a later hit could spend a budget.
   if(!boss&&!blast&&b===BattleSkills.MAX_RANK)return c.hp;
   const limit=biteLimit(c,wave,waves);
   return spend(spent,c,limit,blast?full:boss?full/4:c.hp);
 }
 function canBite(z,c){
   if(z.b===BattleSkills.MAX_RANK&&!c.king&&!c.witch)return true;
   const limit=biteLimit(c,z.wave,z.waves.length);
   return (z.unit.spent[c.index]||0)<limit-1e-8;
 }
 const strength=(id,rank)=>powers[id][0][0]*(.7+.3*BattleSkills.rank(rank)/BattleSkills.MAX_RANK);
 return {budget,first,unitDamage,canBite,strength};
})();
