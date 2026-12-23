'use strict';
// Only numeric combat parameters go through this schema. No scripts or save data.
window.SkillBook=(()=>{
 const names={elsa:'艾莎',asuka:'明日香',ana:'安娜',saber:'Saber',lan:'蓝兔',enemy:'怪物',common:'通用'};
 const titles={elsa:['寒冰箭','暴风雪','冰刺','冰原','寒霜'],asuka:['火箭雨','二号机','自爆','狂暴与辐射','爆破'],
  ana:['玫瑰','治疗','玫瑰风暴','花毒','治愈'],saber:['飞剑','护盾','贯穿剑气',null,'圣盾'],lan:['月光','满月','星空剑舞',null,'守护']};
 const sections={a:'一技能',b:'二技能',t:'天赋',p:'被动',u:'绝招',td:'塔防',growth:'成长',team:'队伍',mob:'普通怪',elite:'小首领与宫殿',lords:'巨龙与山门',sage:'孙悟空',cloud:'塔防怪物'};
 const fields=[],byKey=new Map(),values={};
 const line=(a,b,n=8)=>Array.from({length:n},(_,i)=>+(a+(b-a)*i/(n-1)).toFixed(10));
 const talent=(a,b)=>line(a,b,15);
 function group(hero,section){
   return (key,label,initial,unit='',min=0,max=10000,step=1)=>{
     const id=hero+'.'+key;
     if(byKey.has(id))throw Error(id);
     const field={id,hero,section,key,label,initial,unit,min,max,step};
     fields.push(field);byKey.set(id,field);
   };
 }
 const missiles=[2,3,4,5,6,7,8,10];
 function hero(id,base,interval,count,speed,size,ultimate,td,cap,second,secondCap){
   const a=group(id,'a'),t=group(id,'t'),u=group(id,'u'),tower=group(id,'td');
   a('base','龙岛基础伤害',base,'点',0,9999,.05);
   a('interval',id==='saber'?'自动飞剑发射间隔':'龙岛发射间隔',interval,'秒',.12,60,.01);
   a('count',id==='lan'?'月光数量上限':id==='saber'?'环绕飞剑数量':id==='asuka'?'每轮导弹数量':'每轮数量',count,'个',1,id==='ana'?16:32,1);
   if(speed){
     a('speed',id==='ana'?'子花飞行速度':id==='saber'?'自动飞剑速度':'飞行速度',speed,'单位/秒',50,5000);
     a('size',id==='ana'?'子花大小':id==='asuka'?'导弹尺寸':id==='saber'?'自动飞剑尺寸':'弹体大小',size,'单位',5,220);
   }
   t('period','天赋冷却',25,'秒',2,300,.5);
   u('ult','对巨龙基础伤害',ultimate,'%',0,100,.5);
   if(id!=='saber')tower('tdTime','一技能冷却',15,'秒',.5,180,.5);
   tower('tdBase','一技能单目标额度',td,'点',0,9999,.5);
   tower('tdCap','一技能后半程上限',cap,'%',0,100);
   if(second){
     tower('tdSecond','二技能单目标额度',second,'点',0,9999,.5);
     tower('tdLimit','二技能后半程上限',secondCap,'%',0,100);
   }
 }
 hero('elsa',3.25,1.08,missiles,685,46,10,16,60,16,35);
 hero('asuka',4.45,1.52,missiles,579,56,20,15,55,23,70);
 hero('ana',1.85,1.23,[2,3,4,4,5,6,7,8],606,34,5,10,35);
 hero('saber',10.5,.96,[2,4,4,6,8,8,10,12],800,73,15,22,65);
 hero('lan',7.8,1.32,[1,2,3,4,5,6,8,10],0,0,12,15,55,11.5,35);
 const cd=(id,curve)=>group(id,'b')('second','技能冷却',curve,'秒',.5,240,.25);
 {
   const a=group('elsa','a'),b=group('elsa','b'),t=group('elsa','t'),p=group('elsa','p'),u=group('elsa','u');
   a('freeze','冰冻时间',line(1,2),'秒',0,30,.1);
   a('splash','溅射伤害',50,'%',0,300);a('radius','溅射半径',line(71,85),'单位',0,1200);
   a('immune','巨龙免疫冰箭冻结',1,'开关',0,1);
   cd('elsa',[14,13.75,13.5,13.25,13,12.75,12.5,12]);
   b('duration','持续时间',line(1,8),'秒',.1,60,.1);
   b('reach','龙岛风雪半径',line(590,758),'单位',20,2000);
   group('elsa','td')('tdReach','暴风雪半径',944,'单位',20,2000);
   b('dps','每秒基础伤害',5,'点',0,9999,.5);
   b('chill','冻结占剩余时间',100,'%',0,300);
   t('damage','冰刺基础伤害',50,'点',0,9999);
   t('delay','破土延迟',.35,'秒',.05,5,.05);
   t('spikes','冰冻时间',talent(1.6,3.28),'秒',0,30,.1);
   t('clear','清除火球',1,'开关',0,1);
   p('ratio','半径占暴风雪范围',25,'%',1,200);
   p('linger','离开后保留',5,'秒',0,20,.5);
   p('slow','冰面减速',talent(20,60),'%',0,100,.1);
   p('mob','普通怪每秒失血',3,'%',0,100,.1);
   p('boss','首领每秒失血',1,'%',0,100,.1);
   p('dragon','巨龙每秒失血',.1,'%',0,100,.01);
   u('slowTime','减速基础时长',5,'秒',0,120,.5);
   u('pace','巨龙剩余行动速度',39,'%',0,100);
   u('spawn','延迟增援',4,'秒',0,60,.5);
 }
 {
   const a=group('asuka','a'),b=group('asuka','b'),t=group('asuka','t'),p=group('asuka','p');
   a('splash','溅射伤害',65,'%',0,300);a('radius','爆炸半径',line(174,202),'单位',0,1500);
   b('rebuild','自爆后重建',15,'秒',.5,240,.5);
   b('bite','普通怪进食间隔',line(1.55,.78),'秒',.1,20,.01);
   b('bossBite','首领撕咬间隔',line(3.5,2.52),'秒',.1,30,.01);
   b('quarter','每口占自爆伤害',25,'%',0,300);
   b('biteReach','单体撕咬距离',63,'单位',1,1000);
   b('unlock','群吞解锁等级',8,'级',1,8);
   b('diameter','群吞直径',700,'单位',100,3000);
   b('chase','追击速度',line(893,1278),'单位/秒',10,5000);
   t('damage','自爆基础伤害',68,'点',0,9999);
   t('reach','爆炸半径',talent(313,409),'单位',30,1500,.1);
   t('warning','爆炸预警时间',1.2,'秒',.1,10,.1);
   t('rush','冲刺速度',1570,'单位/秒',10,5000);
   p('rage','狂暴持续时间',talent(5,10),'秒',0,90,.5);
   p('radiation','狂暴导弹产生辐射区',1,'开关',0,1);
   p('extra','狂暴额外导弹数量',0,'枚',0,32);
   p('rate','狂暴射速加成',0,'%',0,300);
   p('power','导弹伤害加成',40,'%',0,500);
   p('area','爆炸半径加成',0,'%',0,300);
   p('enlarge','导弹尺寸加成',0,'%',0,300);
   p('exposure','辐射持续时间',5,'秒',0,60,.5);
   p('mob','辐射 · 普通怪每秒',20,'%',0,100,.1);
   p('boss','辐射 · 首领每秒',5,'%',0,100,.1);
   p('dragon','辐射 · 巨龙每秒',1,'%',0,100,.1);
   p('player','辐射 · 玩家或水晶',1,'%/秒',0,100,.1);
 }
 {
   const a=group('ana','a'),b=group('ana','b'),t=group('ana','t'),p=group('ana','p'),u=group('ana','u');
   a('split','母花分裂距离',128,'单位',1,1500);
   a('travel','母花飞行速度',400,'单位/秒',50,5000);
   a('bud','母花大小',46,'单位',5,220);
   a('petals','分裂数量',3,'朵',1,10);
   a('retain','子花保留伤害',90,'%',0,300);
   cd('ana',[16,15.25,14.5,13.75,13,12.25,11.5,11]);
   b('heal','恢复爱心',1,'颗',.1,6,.1);
   b('reach','治疗花瓣半径',line(143,227),'单位',1,2000);
   t('winds','龙卷风数量',talent(1,8).map(Math.floor),'道',1,24);
   t('damage','单道基础伤害',37,'点',0,9999);
   t('limit','同目标总伤害上限',54,'点',0,99999);
   t('duration','持续时间',4.6,'秒',.1,30,.1);
   t('speedWind','龙卷风速度',390,'单位/秒',5,4000);
   t('width','碰撞半径',85,'单位',5,600);
   t('root','缠绕时间',talent(1.65,2.35),'秒',0,30,.1);
   t('push','击退距离',talent(106,146),'单位',0,800,.1);
   p('poison','中毒持续时间',5,'秒',0,60,.5);
   p('venom','普通怪每秒失血',talent(10,20),'%',0,100,.1);
   p('bossDiv','首领毒伤除数',3,'倍',1,1000,.1);
   p('dragonDiv','巨龙毒伤除数',30,'倍',1,1000,.1);
   u('hearts','恢复爱心',3,'颗',0,6,.1);
 }
 {
   const a=group('saber','a'),b=group('saber','b'),t=group('saber','t'),u=group('saber','u');
   a('amp','满级额外增伤',320,'%',0,2000);
   a('orbit','环绕时间',15,'秒',.2,120,.5);
   a('pair','每两把蓄力',.5,'秒',.05,10,.05);
   a('radius','剑圈半径',[151,158,165,172,179,186,193,220],'单位',10,1200);
   a('blade','环绕与飞出剑尺寸',82,'单位',5,400);
   a('edge','环绕命中半径',41,'单位',1,600);
   a('guard','格挡判定半径',44,'单位',1,600);
   a('line','飞出穿透半径',30,'单位',1,600);
   a('spin','旋转角速度',line(2.39,3.65),'弧度/秒',.1,40,.01);
   a('cut','近身伤害倍率',70,'%',0,1000);
   a('gap','近身命中间隔',.52,'秒',.05,10,.01);
   a('parry','格挡间隔',.46,'秒',.05,10,.01);
   a('pierce','穿透伤害倍率',180,'%',0,1000);
   a('fly','飞出速度',1260,'单位/秒',10,5000);
   a('flight','飞出时间',1.55,'秒',.1,10,.05);
   b('second','破盾后冷却',18,'秒',.1,240,.5);
   b('wardLayers','护盾层数',[1,2,3,4,5,6,7,8],'层',1,99);
   b('breakDamage','破盾每层伤害',30,'点',0,10000,.5);
   b('wave','涟漪时长',1.55,'秒',.3,10,.05);
   t('damage','剑气基础伤害',94,'点',0,9999);
   t('beam','剑气总宽度',talent(288,360),'单位',10,2000,.1);
   t('delay','蓄力时间',.86,'秒',.05,10,.01);
   u('layers','获得护盾层数',2,'层',0,30);
   u('cap','护盾层数上限',3,'层',1,30);
 }
 {
   const a=group('lan','a'),b=group('lan','b'),t=group('lan','t'),u=group('lan','u');
   a('min','月光最少数量',1,'道',1,32);
   a('hops','每道折射次数',[1,1,1,2,2,2,3,3],'次',0,12);
   a('retain','每次折射保留伤害',50,'%',0,300);
   cd('lan',[16,15.5,15,14.5,14,13.75,13.5,13]);
   b('pull','牵引时间',[3,3.25,3.5,3.75,4,4.25,4.5,5],'秒',.1,60,.1);
   b('moon','满月基础总伤害',34,'点',0,9999);
   b('speed','牵引速度',720,'单位/秒',0,4000);
   t('dance','剑舞持续时间',talent(4,10),'秒',.1,60,.1);
   t('damage','每刀基础伤害',talent(2,2.9),'点',0,9999,.1);
   t('gap','斩击间隔',.21,'秒',.05,5,.01);
   t('width','路径判定半径',21,'单位',1,600);
   t('immune','蓝兔主角剑舞无敌',1,'开关',0,1);
   u('protect','全队无敌时长',5,'秒',0,120,.5);
 }
 {
   const g=group('common','growth'),q=group('common','team'),td=group('common','td');
   g('rank','一技能满级加成',40,'%',0,500);
   g('speed','弹速每级加成',2,'%',0,100,.1);
   g('level','一技能每级增伤',1,'%',0,100,.1);
   g('mastery','15 级后平方根增伤',5,'%',0,100,.1);
   g('scale','二技能与天赋每级增伤',8.5,'%',0,100,.1);
   g('late','16 级后平方根增伤',12,'%',0,100,.1);
   g('ult','绝招每级增伤',1.5,'%',0,100,.1);
   g('ultLate','绝招后期平方根增伤',3,'%',0,100,.1);
   q('lead','主角一技能倍率',120,'%',1,1000);
   q('interval','主角间隔倍率',82,'%',10,500);
   q('factor','二技能与天赋对龙倍率',[4,3.5,3,2.5,2],'倍',0,100,.1);
   q('resist','巨龙控制抵抗',70,'%',0,100);
   q('charge','绝招共用蓄力',120,'秒',1,900);
   q('potion','药剂增加蓄力',5,'秒',0,300,.5);
   q('guardian','绝招对守卫倍率',2,'倍',0,100,.1);
   td('start','一技能初始倍率',70,'%',0,100);
   td('king','云王技能伤害倍率',80,'%',0,500);
   td('witch','女巫技能伤害倍率',200,'%',0,500);
   td('tap','点按普通伤害',5,'点',0,1000);
   td('tapBoss','点按女巫伤害',10,'点',0,1000);
   td('summon','伙伴对女巫伤害',70,'%',0,100);
   td('summonCap','伙伴对女巫伤害上限',145,'点',0,9999);
 }
 {
   const mob=group('enemy','mob'),elite=group('enemy','elite'),boss=group('enemy','lords'),
     sage=group('enemy','sage'),cloud=group('enemy','cloud');
   mob('spark','火花怪基础血量',5,'点',1,10000,.5);
   mob('wing','飞翼怪基础血量',4,'点',1,10000,.5);
   mob('guard','守卫小怪基础血量',15,'点',1,10000,.5);
   mob('mage','法师小怪基础血量',8,'点',1,10000,.5);
   mob('mountain','山境小怪血量倍率',3,'倍',.1,100,.1);
   mob('arena','首领战小怪血量倍率',2,'倍',.1,100,.1);
   elite('wild','野外小首领基础血量',57,'点',1,10000);
   elite('reinforcement','巨龙增援首领基础血量',41,'点',1,10000);
   elite('palace','宫殿守卫基础血量',100,'点',1,10000);
   elite('rescue','按救援顺序的血量倍率',[4,6,6,8],'倍',.1,100,.5);
   boss('base','按人数锁定的基础血量',[7250,11750,17400,21900,26250],'点',1,100000);
   boss('dragon','巨龙各阶段血量倍率',[1,2,4],'倍',.01,100,.1);
   boss('gates','四座山门血量倍率',[1,2,3,4],'倍',.01,100,.1);
   sage('wukong','各阶段血量倍率',[2,4.5,6],'倍',.01,100,.1);
   sage('tempo','各阶段出招速度',[100,125,140],'%',50,250);
   sage('pursuit','追击速度',[595,740,830],'单位/秒',50,2500);
   sage('heal','变身安娜自动回复',10,'%',0,100,.5);
   cloud('puff','普通云怪基础血量',5,'点',1,10000);
   cloud('dash','飞行云怪基础血量',4,'点',1,10000);
   cloud('shell','盔甲怪基础血量',11,'点',1,10000);
   cloud('king','云王基础血量',34,'点',1,10000);
   cloud('witch','星之女巫血量',760,'点',1,100000);
 }
 const clone=x=>Array.isArray(x)?x.slice():x;
 const same=(a,b)=>Array.isArray(a)?Array.isArray(b)&&a.length===b.length&&a.every((n,i)=>n===b[i]):a===b;
 function check(f,n){
   return Number.isFinite(n)&&n>=f.min&&n<=f.max&&(f.step!==1||Number.isInteger(n));
 }
 function validate(set){
   if(!set||typeof set!=='object'||Array.isArray(set))throw Error('方案格式错误');
   const clean={};
   for(const [id,v] of Object.entries(set)){
     // Older exports used points. Convert the curve once and keep unrelated overrides.
     if(id==='saber.capacity'&&Array.isArray(v)&&v.length===8&&v.every(n=>Number.isInteger(n)&&n>=10&&n<=100000)){
       if(!Object.hasOwn(set,'saber.wardLayers')){
         const curve=v.map(n=>Math.min(99,Math.ceil(n/50)));
         if(!same(curve,byKey.get('saber.wardLayers').initial))clean['saber.wardLayers']=curve;
       }
       continue;
     }
     if((id==='saber.growth'||id==='saber.reflect')&&Number.isFinite(v))continue;
     const f=byKey.get(id);
     if(!f)throw Error('未知参数，请使用本版导出的方案');
     const ok=Array.isArray(f.initial)?Array.isArray(v)&&v.length===f.initial.length&&v.every(n=>check(f,n)):check(f,v);
     if(!ok)throw Error(names[f.hero]+' · '+f.label+' 需要 '+f.min+'～'+f.max+(f.step===1?' 的整数':''));
     if(!same(v,f.initial))clean[id]=clone(v);
   }
   return clean;
 }
 function apply(set){
   const clean=validate(set);
   for(const {hero,id,key,initial} of fields)(values[hero]??={})[key]=clone(clean[id]??initial);
 }
 const at=(series,lv)=>series[Math.min(series.length,Math.max(1,lv))-1];
 apply({});
 return {names,titles,sections,fields,byKey,values,check,validate,apply,at,clone,same};
})();
