'use strict';
// Run real casts, hits and radiation. Skip only UI, storage and the summon movie.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.argv[2]||path.resolve(__dirname,'..');
const read=id=>fs.readFileSync(path.join(root,id+'.js'),'utf8');
const noop=()=>'';
const ctx={saveKey:noop,addEventListener:noop,document:{addEventListener:noop},sfx:noop,say:noop,
  SnowSummon:{play:()=>true},IsleArt:{},Team:{color:noop},data:{reduced:true}};
ctx.window=ctx;vm.createContext(ctx);
for(const f of ['skill-config','battle-skills','island','isle-powers'])vm.runInContext(read(f),ctx);
vm.runInContext(read('dragon')
  .replace(/function (hud|save|render)\(\)\{/g,'function $1(){return;')
  .replace('return {start,stop,reset,act,hasSave,retune};','return {use(p,r){scene=p;run=r},hurt,unleash};'),ctx);
const {Dragon,IslePowers:P,BattleSkills:S,SkillBook:book}=ctx;
function cast(lead,rank=0){
  const party=lead?['lan','saber']:['saber','lan'];
  const r={party,order:party,hp:6,help:0,shield:0,ranks:{lan:[rank,rank],saber:[0,0]},
    clocks:{lan:0,saber:60},second:{lan:60,saber:60},charge:book.values.common.charge};
  const m={x:950,y:450,hp:10000,max:10000,guardian:true,r:35};
  const p={x:700,y:450,mode:'active',hit:0,cam:{x:0,y:0},spirits:{lan:{x:700,y:450}},foes:[m]};
  P.init(p,r);Dragon.use(p,r);
  const step=dt=>P.step(p,r,dt,(q,n)=>{q.hp-=n});
  step(.05);
  assert.ok(p.dancer&&m.hp<m.max,'Dance must still slash when Lan is a teammate');
  assert.equal(p.protect,0,'Dance must not grant or extend Guard');
  return {p,r,step};
}
for(const lead of [false,true])for(const enabled of [0,1]){
  book.apply({'lan.immune':enabled});
  const {p,r,step}=cast(lead),immune=lead&&!!enabled;
  assert.equal(P.invulnerable(p,r),immune);
  Dragon.hurt();assert.equal(r.hp,immune?6:5);
  p.hit=0;
  for(const zone of [S.detonate,S.residue]){
    p.magic=p.magic.filter(e=>!S.zone(e));
    zone(p,p,80);step(.25);
    assert.equal(r.hp,immune?6:5,'Standing in fallout must be safe even without immunity');
  }
}
book.apply({});
{
  const {p,r,step}=cast(true);
  step(P.danceTime(1)-.05);
  assert.equal(p.dancer,null);assert.ok(!P.invulnerable(p,r));
  Dragon.hurt();assert.equal(r.hp,5);
}
{
  const {p,r}=cast(true);
  r.ward=S.ward(7);
  Dragon.hurt();assert.equal(r.ward.spent,0);
  book.apply({'lan.immune':0});
  assert.ok(p.dancer&&!P.invulnerable(p,r));
  Dragon.hurt();assert.equal(r.ward.spent,1);
}
book.apply({});
{
  const {p,r,step}=cast(false,7);
  Dragon.unleash('lan');p.mode='active';p.hit=0;
  assert.equal(p.protect,book.values.lan.protect);
  Dragon.hurt();assert.equal(r.hp,6);
  step(book.values.lan.protect);
  assert.ok(p.dancer&&!P.invulnerable(p,r));
  Dragon.hurt();assert.equal(r.hp,5);
}
{
  const {p,r}=cast(false);
  r.ranks.saber[1]=7;r.ward=S.ward(7);r.second.saber=0;
  Dragon.unleash('saber');
  assert.equal(S.wardLeft(r.ward),12);
  p.mode='active';p.hit=0;
  Dragon.hurt();Dragon.hurt();
  assert.equal(S.wardLeft(r.ward),11,'Recovery prevents a second hit in the same frame');
  Dragon.hurt(true);
  assert.equal(S.wardLeft(r.ward),10,'Golden Eyes still costs one layer');
  for(let i=0;i<10;i++){
    assert.ok(!p.magic.some(e=>e.kind==='ripple'));
    p.hit=0;Dragon.hurt();
  }
  assert.equal(r.ward,null);assert.equal(r.hp,6);
  assert.equal(r.second.saber,20);
  assert.deepEqual(Array.from(p.magic.filter(e=>e.kind==='ripple'),e=>e.damage),[240]);
  p.hit=0;Dragon.hurt();assert.equal(r.hp,5);
}
console.log('Sword Dance lead vs teammate, switch, direct hits, radiation, ward and independent Guard expiry passed');
