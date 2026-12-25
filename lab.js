'use strict';
// This control surface exists only in the separate local Dragon Lab launcher.
if(window.dragonLab)window.DragonLab=(()=>{
 const ids=Team.ids, names={elsa:'艾莎',ana:'安娜',asuka:'明日香',saber:'Saber',lan:'蓝兔'};
 const short={elsa:['寒冰箭','暴风雪'],ana:['玫瑰','治疗'],asuka:['火箭雨','二号机'],saber:['飞剑','护盾'],lan:['月光','满月']};
 const S=BattleSkills,P=IslePowers,V=SkillBook.values;
 let config,active,original,live;
 const rankCap=S.MAX_RANK;
 const bound=(n,min,max)=>Math.max(min,Math.min(max,Math.floor(Number(n)||min)));
 const field=(id,part)=>document.getElementById('lab-'+part+'-'+id);
 const control=(action,text,cls='')=>'<button type="button" class="'+cls+'" data-k="d-lab-'+action+'">'+text+'</button>';
 function level(id,n){
   const hero=config[id],lv=bound(n,1,999),points=Math.min(lv-1,2*rankCap);
   hero.lv=lv;hero.a=Math.ceil(points/2);hero.b=Math.floor(points/2);
 }
 function adjust(id,key,value){
   const hero=config[id],other=key==='a'?'b':'a';
   hero[key]=bound(value,1,rankCap+1)-1;
   // Reallocate when possible. At the two ends the personal level follows
   // the chosen ranks, keeping every setup achievable in a normal game.
   const points=hero.lv-1;
   hero[other]=bound(points-hero[key],0,rankCap);
   hero.lv=hero.a===rankCap&&hero.b===rankCap?Math.max(15,hero.lv):1+hero.a+hero.b;
 }
 const measure=n=>Number(n.toFixed(2));
 function details(id){
   const {lv,a,b}=config[id],n=S.count(id,a);
   return {
    elsa:[n+' 箭 · 冻结 '+measure(S.arrowTime(a))+' 秒','暴风雪持续 '+S.frostTime(b)+' 秒','冰面减速 '+measure(100*S.frostSlow(lv))+'%'],
    asuka:[n+' 枚飞弹 · 爆炸半径 '+S.rocketRadius(a),b+1>=V.asuka.unlock?'群吞直径 '+P.biteRadius*2:'单体吞食 · '+measure(V.asuka.bite[b])+' 秒','狂暴持续 '+measure(S.rageTime(lv))+' 秒'],
    ana:[n+' 朵母花 · '+n*V.ana.petals+' 朵子花','治疗冷却 '+measure(P.secondary('ana',b))+' 秒','每秒花毒 '+measure(S.poisonRate(lv)*100)+'%'],
    saber:[n+' 把飞剑 · 半径 '+S.orbitRadius(a),'护盾 '+S.wardLimit(b)+' 层 · 破盾 '+measure(S.wardDamage(S.wardLimit(b)))+' 点','剑气宽度 '+measure(P.beamWidth(lv)*2)],
    lan:['最多 '+n+' 道月光 · '+S.bounces(a)+' 次折射','满月牵引 '+S.moonTime(b)+' 秒','剑舞持续 '+measure(P.danceTime(lv))+' 秒']
   }[id];
 }
 function roster(){
   return [active,...ids.filter(id=>id!==active&&config[id].on)];
 }
 function read(){
   const party=roster(),order=[...party,...ids.filter(id=>!party.includes(id))],ranks={},bonus={};
   for(const id of ids){
     const {lv,a,b}=config[id];
     ranks[id]=[a,b];bonus[id]=lv-1-a-b;
   }
   return {party,order,ranks,bonus,ready:$('#lab-ready').checked};
 }
 function update(){
   const party=roster(),lv=party.reduce((v,id)=>v+config[id].lv-1,1);
   for(const id of ids){
     const h=config[id];
     const row=field(id,'row');
     row.classList.toggle('active',id===active);row.classList.toggle('bench',!h.on);
     const pick=field(id,'on');
     pick.checked=h.on;pick.disabled=id===active;
     const lead=row.querySelector('button');
     lead.setAttribute('aria-pressed',String(id===active));
     lead.querySelector('small').textContent=id===active?'主角':'设为主角';
     for(const key of ['lv','a','b']){
        const input=field(id,key),val=key==='lv'?h.lv:h[key]+1;
        if(input!==document.activeElement||input.type!=='number')input.value=val;
     }
     field(id,'cap').textContent=h.lv>=15?'15 MAX':'Lv. '+h.lv;
   }
   const card=$('#lab-avatar');
   if(card.dataset.hero!==active){
     card.dataset.hero=active;card.innerHTML=Team.actor(active,176,300,292);
   }
   $('#lab-name').textContent=names[active]+' · Lv. '+config[active].lv;
   $('#lab-note').textContent=active==='elsa'&&V.elsa.immune?'巨龙免疫寒冰箭的直击和溅射冻结。暴风雪与冰刺仍可冻结巨龙。':
     '等级可输入 1～999，默认均分技能点。调整技能会自动分配剩余点数。';
   $('#lab-stats').innerHTML=details(active).map(s=>'<div>'+s+'</div>').join('');
   $('#lab-xp').textContent=party.length+' 人 · 队伍 Lv. '+lv+' · '+names[active]+'升级需 '+S.xpCost(config[active].lv)+' 颗星';
   const same=original&&active===original[0]&&party.length===original.length&&party.every(id=>original.includes(id));
   if(live){
     keyEl('d-lab-apply').disabled=!same;
     $('#lab-hint').textContent=same?'应用等级保留战场。选择新战场会替换测试存档。':'换队后请选择新战场。取消可回到原来的战斗。';
   }
 }
 function panel(saved,inBattle){
   live=inBattle;original=saved?.party?.slice();active=original?.[0]||'asuka';config={};
   const rankList=Array.from({length:8},(_,i)=>'<option>'+(i+1)+'</option>').join('');
   const rows=ids.map(id=>{
     const [a,b]=saved?.ranks?.[id]||[0,0];
     config[id]={a,b,lv:1+a+b+(saved?.bonus?.[id]||0),on:!!original?.includes(id)||id===active};
     if(!saved)level(id,15);
     const rank=(key,i)=>'<label>'+short[id][i]+'<select id="lab-'+key+'-'+id+'" aria-label="'+names[id]+short[id][i]+'">'+rankList+'</select></label>';
     return '<div class="lab-row" id="lab-row-'+id+'">'+
       '<input id="lab-on-'+id+'" type="checkbox" aria-label="'+names[id]+'加入队伍">'+
       control('lead-'+id,Team.face(id)+'<span>'+names[id]+'<small></small></span>','lab-lead')+
       '<input type="number" min="1" max="999" step="1" id="lab-lv-'+id+'" aria-label="'+names[id]+'等级">'+
       rank('a',0)+rank('b',1)+'<strong id="lab-cap-'+id+'"></strong></div>';
   }).join('');
   return '<section lang="zh-CN" id="lab" aria-label="龙岛测试版">'+
    '<header><div><small>SNOWBELL VALLEY　 /　 DRAGON LAB　 '+releaseVersion+'</small><h1>龙岛测试版</h1></div>'+
    '<div class="lab-bar">'+control('settings','技能参数','tuning')+control('solo','单人')+control('all','全队')+[1,8,15,30].map(n=>control('preset-'+n,'全员 '+n+' 级')).join('')+'</div></header>'+
    '<div class="lab-body"><div class="lab-table"><div class="lab-head"><span>上阵</span><span>点击头像切换主角</span><span>个人等级</span><span>一技能</span><span>二技能</span><span>天赋</span></div>'+
    rows+'<div id="lab-note" class="lab-note"></div></div>'+
    '<aside><div id="lab-avatar"></div><h2 id="lab-name"></h2><div id="lab-stats"></div>'+
    '<label><input type="checkbox" id="lab-ready" checked> 技能立即就绪</label></aside></div>'+
    '<footer><div><h3 id="lab-xp"></h3><p id="lab-hint">测试独立存档。战斗中点击左上角“调级”可随时返回。</p></div>'+
    '<div class="lab-bar">'+(live?control('cancel','取消')+control('apply','应用等级','apply'):saved?control('continue','继续上次'):'')+
    control('field','进入原野','field')+control('dragon','挑战巨龙','boss')+
    control('mountain','黑神话','field')+control('sage','召唤悟空','boss')+'</div></footer></section>';
 }
 function mount(){
   for(const id of ids){
     field(id,'on').onchange=e=>{config[id].on=e.target.checked;update()};
     const number=field(id,'lv');
     number.oninput=()=>{if(number.value!==''){level(id,number.value);update()}};
     number.onchange=()=>{level(id,number.value);number.value=config[id].lv;update()};
     number.onblur=()=>{number.value=config[id].lv};
     for(const key of ['a','b'])field(id,key).onchange=e=>{adjust(id,key,e.target.value);update()};
   }
   update();
 }
 function edit(action){
   if(action==='solo'||action==='all')for(const id of ids)config[id].on=action==='all'||id===active;
   else if(action.startsWith('preset-'))for(const id of ids)level(id,action.slice(7));
   else if(action.startsWith('lead-')){
     const next=action.slice(5);if(!ids.includes(next))return;
     if(roster().length===1)config[active].on=false;
     active=next;config[active].on=true;
   }
   update();
 }
 return {panel,mount,edit,read,update,hero:()=>active,levels:id=>config[id]};
})();
