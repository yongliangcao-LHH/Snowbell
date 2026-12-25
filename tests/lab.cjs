'use strict';
const run=require('./browser.cjs'),path=require('node:path'),assert=require('node:assert/strict');
run(async({call,open,evaluate:E,delay,shot})=>{
 const preview=process.env.SNOWBELL_PREVIEW;
 const pic=async id=>{if(preview){await delay(270);await shot(path.join(preview,id+'.jpg'))}};
 const check=async expr=>assert.ok(await E('Boolean('+expr+')'),expr);
 await call('Page.addScriptToEvaluateOnNewDocument',{source:`
  let serial=0,now=100,seed=27;
  const pending=new Map();
  window.requestAnimationFrame=cb=>{pending.set(++serial,cb);return serial};
  window.cancelAnimationFrame=id=>pending.delete(id);
  window.advance=n=>{while(n-->0){now+=50;for(const [id,cb] of [...pending])if(pending.delete(id))cb(now)}};
  Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  window.press=k=>keyEl('d-lab'+(k?'-'+k:'')).click();
  window.setLabValue=(key,value)=>{const el=document.getElementById('lab-'+key);el.value=value;el.dispatchEvent(new Event('change'))};
  window.state=()=>JSON.parse(localStorage.getItem('lab/snowbell/isle/1'));
  window.observe=()=>{
    const step=IslePowers.step;IslePowers.step=(p,r,dt,hit)=>{
      window.battle=p;window.round=r;step(p,r,dt,hit);
    }
  };
 `});
 for(const url of ['','?mode=parent']){
   await open(url);
   await check('!window.dragonLab&&!window.DragonLab&&!keyEl("d-lab")');
 }
 const outside='JSON.stringify(Object.keys(localStorage).filter(s=>!s.startsWith("lab/")&&!s.endsWith("/window")).sort().map(s=>[s,localStorage.getItem(s)]))';
 const untouched=await E(outside);
 await open('?mode=lab');
 await check('window.dragonLab&&document.title.includes("龙岛测试版")&&$("#lab-name").textContent.includes("明日香")');
 const bounds=await E(`[...document.querySelectorAll('#lab button,#lab select,#lab input')].map(el=>{
   const r=el.getBoundingClientRect();return !el.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5))?el.outerHTML.slice(0,80):null
 }).filter(Boolean)`);
 assert.deepEqual(bounds,[]);
 await pic('lab');
 await E('observe();press("dragon");advance(18)');
 await check('round.rage>7.8&&battle.boss&&round.level===15&&round.second.asuka>14&&$("#di-team .berserk")');
 await E('advance(11)');await pic('lab-rage');
 await check('battle.shots.some(b=>b.rage&&b.size===56&&b.reach===202)&&round.rage>7');
 await E('advance(30);press("")');await pic('lab-edit');
 await check('$("#lab-lv-elsa").value==="15"&&state().level===15');
 const prev=await E('state()');
 assert.ok(prev.arena.fallout.length>0&&prev.arena.fallout.every(q=>!q.minor));
 await E('advance(60)');
 assert.deepEqual(await E('state()'),prev);
 await open('?mode=lab');await E('observe();press("continue");advance(1)');
 assert.equal(await E('state().rage'),prev.rage);
 assert.deepEqual(await E('state().arena.fallout'),prev.arena.fallout);
 await E('advance(30)');await pic('lab-radiation');
 await E('advance(160)');
 await check('!round.rage&&!$("#di-team .berserk")');
 await E('press("");press("lead-elsa");press("solo");press("preset-1");setLabValue("a-elsa",8)');
 await check('$("#lab-lv-elsa").value==="8"&&$("#lab-b-elsa").value==="1"&&keyEl("d-lab-apply").disabled');
 await E('setLabValue("lv-elsa",15);$("#lab-ready").click();press("dragon");advance(57)');
 await check('round.life<round.maxLife&&!battle.boss.frozen&&round.second.elsa>0');
 await pic('lab-ice');
 await E('advance(6)');await check('!battle.boss.frozen&&round.second.elsa>0');
 await E('press("ready");advance(10)');
 await check('battle.boss.frozen>0&&battle.magic.some(e=>e.kind==="spikes")');
 await E('advance(5)');await pic('lab-spires');
 await E('press("");press("lead-saber");press("solo");setLabValue("lv-saber",15);press("field");advance(6)');
 await check('round.ward.base===10');
 await E('press("");setLabValue("lv-saber",30);press("apply");advance(2)');
 await check('round.level===30&&round.ward.base===10&&BattleSkills.xpCost(round.level)===846');
 await E('press("");press("all");press("preset-30");setLabValue("lv-saber",65);setLabValue("lv-ana",8);setLabValue("b-ana",8)');
 await pic('lab-party');
 await check('$("#lab-xp").textContent.includes("Saber升级需 4101 颗星")');
 await E('press("field");advance(3);round.stars.saber=1200;press("")');
 await check('state().party.length===5&&state().level===159&&state().ranks.ana.join()==="0,7"');
 await open('?mode=lab');await E('press("continue");advance(1)');
 await check('state().stars.saber===1200&&state().level===159');
 await E('observe();press("");press("preset-15");press("dragon");advance(20)');
 await pic('lab-combo');
 await check('round.party.length===5&&round.rage>0&&round.ward.base===10&&round.level===71');
 await check(`[...document.querySelectorAll(".di-call")].every(el=>{
    const box=el.getBoundingClientRect();
    return box.right<$(".rage-clock").getBoundingClientRect().left&&box.left>$(".lab-now").getBoundingClientRect().right
 })`);
 // Retune the running dragon and a partly broken ward while paused, then reload.
 await E('round.life=round.maxLife*.5;round.ward.spent=3;press("")');
 await E('SkillSync.publish(["lab"],{"enemy.base":[1000,2000,3000,4000,4000],"enemy.dragon":[3,4,5],"saber.wardLayers":[1,2,3,4,5,6,7,12]})');
 await check('round.bossParty===5&&round.maxLife===12000&&round.life===6000&&BattleSkills.wardLeft(round.ward)===9');
 await check('state().life===6000&&state().ward.spent===3');
 await open('?mode=lab');await E('observe();press("continue");advance(1)');
 await check('state().maxLife===12000&&state().life===6000&&state().bossParty===5&&state().ward.base===12&&state().ward.spent===3');
 await E('advance(1);press("");SkillSync.publish(["lab"],{})');
 await check('round.maxLife===26250&&BattleSkills.wardLeft(round.ward)===7');
 assert.equal(await E(outside),untouched);
 console.log('Lab profiles isolated, controls hit-tested, rage and residue across reload, dragon arrow immunity, live HP and shield edits across saves, XP > 1000 OK');
},process.argv[2]).catch(e=>{console.error(e);process.exitCode=1});
