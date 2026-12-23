'use strict';
if(window.dragonLab)window.SkillEditor=(()=>{
 const {names,fields,byKey,sections,titles,clone,same,check,validate}=SkillBook;
 const {labels}=SkillSync;
 const el=q=>modal.querySelector(q);
 const list=q=>Array.from(modal.querySelectorAll(q));
 const button=(act,title,cls='',tip=title)=>'<button type="button" class="'+cls+'" data-edit="'+act+'" title="'+tip+'" aria-label="'+tip+'">'+title+'</button>';
 const entries=Object.entries(labels);
 let draft,hero,tab,targets,undo,source,original,changedOnly,saving;
 let mobKind='guard';
 const isOpen=()=>!!el('#skill-editor');
 const get=f=>Object.hasOwn(draft,f.id)?draft[f.id]:f.initial;
 const label=(id,section)=>sections[section]+(titles[id]?.['abtpu'.indexOf(section)]?' · '+titles[id]['abtpu'.indexOf(section)]:'');
 const touched=f=>!same(get(f),f.initial);
 const entriesFor=id=>fields.filter(f=>f.hero===id);
 const num=n=>Number.isFinite(n)?+n.toFixed(3):'';
 function note(message='',kind=''){
   const status=el('#skill-message');
   status.textContent=message;status.className=kind;
 }
 function write(f,v){
   if(same(v,f.initial))delete draft[f.id];
   else draft[f.id]=v;
 }
 function differences(){
   return fields.filter(f=>!same(get(f),original[f.id]??f.initial)).length;
 }
 function selected(f){
   if(!Array.isArray(f.initial))return -1;
   if(f.hero==='common'||f.id==='enemy.base')return DragonLab.read().party.length-1;
   if(f.hero==='enemy')return -1;
   const {a,b,lv}=DragonLab.levels(f.hero);
   return f.initial.length===15?Math.min(14,lv-1):f.section==='a'?a:b;
 }
 function preview(){
   const hint=el('#skill-hint');
   if(query()||changedOnly)return;
   if(hero==='enemy'){
     const params=Object.fromEntries(entriesFor(hero).map(f=>[f.key,get(f)]));
     const {party}=DragonLab.read(),base=params.base[party.length-1];
     const hp=series=>series.map(n=>Math.max(1,Math.round(n*base))).join(' / ');
     const team={party,explored:0,level:party.reduce((v,id)=>v+DragonLab.levels(id).lv-1,1)};
     const field=BattleSkills.mobLife(mobKind,team,false,params);
     const monster=byKey.get('enemy.'+mobKind).label.replace('基础血量','');
     hint.textContent={
       mob:'按当前队伍、探索 0 秒试算　'+monster+' · 龙岛 '+num(field)+' → 首领战 '+num(field*params.arena)+'　山境 '+num(field*params.mountain)+' → 首领战 '+num(field*params.mountain*params.arena),
       elite:'小首领另计人数和战斗时间。宫殿按已救出的伙伴数提升档次，选择稍后入队也计入。',
       lords:party.length+' 人 · 巨龙 '+hp(params.dragon)+'　山门 '+hp(params.gates),
       sage:party.length+' 人 · 三阶段血量 '+hp(params.wukong)+'　变身安娜时按当阶段上限回复。',
       cloud:'云怪和云王还会随关卡、波次成长。星之女巫使用固定血量。'
     }[tab];
   }else if(hero==='saber'&&tab==='b'){
     const layers=get(byKey.get('saber.wardLayers'))[DragonLab.levels('saber').b];
     const damage=get(byKey.get('saber.breakDamage'));
     hint.textContent='每次受击掉 1 层。当前二技能 '+layers+' 层 × 每层 '+damage+' 点，破盾时对每个波及的敌人造成 '+num(layers*damage)+' 点伤害。';
   }else if(hero==='asuka'&&['a','p'].includes(tab)){
     const {a}=DragonLab.levels(hero),params={};
     for(const f of entriesFor(hero))params[f.key]=get(f);
     const from=BattleSkills.rockets(a,false,params),to=BattleSkills.rockets(a,true,params);
     const residue=params.radiation&&params.exposure&&to.reach?num(params.exposure)+' 秒':'关闭';
     hint.textContent='一技能 '+(a+1)+' 级 · 常态 → 狂暴　数量 '+from.count+' → '+to.count+
       ' 枚　尺寸 '+num(from.size)+' → '+num(to.size)+'　爆炸半径 '+num(from.reach)+' → '+num(to.reach)+
       '　狂暴落点辐射 '+residue;
   }else if(hero==='asuka'&&tab==='t'){
     const f=byKey.get('asuka.reach'),i=selected(f);
     hint.textContent='天赋 '+(i+1)+' 级 · 二号机自爆半径 '+num(get(f)[i])+'　导弹爆炸范围请在一技能和被动中调整。';
   }else if(hero==='lan'&&tab==='t'){
     hint.textContent='剑舞无敌仅在蓝兔担任主角时生效。作为伙伴时，她仍会沿途攻击。手动绝招“守护”单独生效。';
   }
 }
 function update(){
   preview();
   const count=fields.filter(touched).length;
   el('[data-edit="reset-hero"]').textContent=hero==='common'?'重置通用参数':'重置'+names[hero];
   el('#skill-summary').textContent=count+' 项自定义 · 共 '+fields.length+' 项';
   for(const b of list('[data-pick]')){
     const id=b.dataset.pick,h=entriesFor(id).filter(touched).length;
     b.querySelector('small').textContent=h?h+' 项自定义':'默认参数';
     b.setAttribute('aria-pressed',String(id===hero&&!query()&&!changedOnly));
   }
   for(const row of list('.sk-row'))row.classList.toggle('sk-edited',touched(byKey.get(row.dataset.id)));
   const current=list('[name=target]:checked').map(x=>x.value);
   targets=current;
   el('[data-edit="apply"]').disabled=saving||!current.length;
   el('[data-edit="undo"]').disabled=!undo;
   el('[data-edit="changed"]').setAttribute('aria-pressed',String(changedOnly));
 }
 const query=()=>el('#skill-search').value.trim().toLowerCase();
 function render(reset=true){
   const search=query(),box=el('#skill-list'),top=reset?0:box.scrollTop;
   const tabs=Object.keys(sections).filter(s=>fields.some(f=>f.hero===hero&&f.section===s));
   if(!tabs.includes(tab))tab=tabs[0];
   el('#skill-tabs').innerHTML=search||changedOnly?'<strong>'+(changedOnly?'全部自定义参数':'搜索全部战斗参数')+'</strong>'+button('clear','返回技能列表'):
     tabs.map(s=>button('tab-'+s,label(hero,s),tab===s?'selected':'')).join('');
   const visible=fields.filter(f=>{
     if(changedOnly&&!touched(f))return false;
     if(!search)return changedOnly||f.hero===hero&&f.section===tab;
     return (names[f.hero]+' '+f.id+' '+label(f.hero,f.section)+' '+f.label).toLowerCase().includes(search);
   });
   const help=search||changedOnly?'找到 '+visible.length+' 项 · 绿色标识是测试版当前等级。':tab==='td'?'塔防专用。单次施放对同一目标有伤害上限，数量和弹道沿用一、二技能。':
      tab==='growth'?'线性成长到对应上限，之后使用平方根增伤。':tab==='team'?'对龙倍率从左到右对应上阵 1～5 人。':
      '绿色标识是测试版当前等级。可用首格统一全级，或按首尾两格等差填充。';
   el('#skill-hint').textContent=help;
   box.innerHTML=visible.map(f=>row(f,search||changedOnly)).join('')||'<p class="sk-empty">当前没有匹配的参数。</p>';
   box.scrollTop=top;update();
 }
 function axis(f,i){
   if(f.id==='enemy.gates')return ['百目真人','魔将莲眼','百眼魔君','灵吉'][i];
   if(f.id==='enemy.rescue')return '第 '+(i+1)+' 位';
   if(f.initial.length===5)return (i+1)+' 人';
   return (i+1)+(f.hero==='enemy'?' 阶段':' 级');
 }
 function valInput(f,v,i=-1){
   const title=names[f.hero]+' '+f.label+(i>=0?' '+axis(f,i):'');
   const valid=check(f,v);
   return '<input type="number" inputmode="decimal" data-slot="'+i+'" aria-label="'+title+'" aria-invalid="'+!valid+'" title="默认 '+num(i<0?f.initial:f.initial[i])+' · 允许 '+f.min+'～'+f.max+'" min="'+f.min+'" max="'+f.max+'" step="'+(f.step===1?1:'any')+'" value="'+num(v)+'">';
 }
 function row(f,search){
   const v=get(f),array=Array.isArray(v),toggle=f.unit==='开关';
   const header='<div class="sk-title">'+(search?'<small>'+names[f.hero]+' · '+label(f.hero,f.section)+'</small>':'')+
     '<b>'+f.label+'</b>'+(toggle?'':'<em>'+f.unit+'</em>')+'</div>';
   let control;
   if(array){
     control='<div class="sk-curve" style="--cols:'+Math.min(8,v.length)+'">'+v.map((n,i)=>'<label class="'+(i===selected(f)?'sk-current':'')+'"><small>'+axis(f,i)+'</small>'+valInput(f,n,i)+'</label>').join('')+'</div>'+
      '<div class="sk-tools">'+button('flat',f.hero==='enemy'?'全行同值':'全级同值','','用首格数值填满这一行')+button('linear','等差填充','','从第一格到最后一格线性分配')+'</div>';
   }else if(toggle){
     const detail=f.id==='asuka.radiation'?'<small>仅控制导弹落点。自爆和导弹的辐射都只伤敌人。</small>':'';
     control='<label class="sk-toggle"><input type="checkbox" data-switch '+(v?'checked':'')+' aria-label="'+f.label+'"><span>'+(v?'开启':'关闭')+'</span>'+detail+'</label>';
   }else{
     const max=f.initial===0?f.max:Math.max(f.min+f.step,Math.min(f.max,Math.max(f.initial*3,v||0,5*f.step)));
     control='<div class="sk-scalar">'+button('minus','−','','减少'+f.label)+valInput(f,v)+button('plus','+','','增加'+f.label)+
      '<input type="range" aria-label="拖动修改'+f.label+'" min="'+f.min+'" max="'+max+'" step="'+f.step+'" value="'+(v??f.initial)+'">'+
      '<small>默认 '+num(f.initial)+'</small></div>';
   }
   return '<section class="sk-row '+(array?'curve':'scalar')+'" data-id="'+f.id+'">'+header+control+button('reset','↺','sk-reset','恢复默认值')+'</section>';
 }
 function open(){
   if(modal.firstChild||!document.querySelector('#lab'))return;
   source='lab';hero=DragonLab.hero();tab='a';changedOnly=false;undo=null;saving=false;
   original=SkillSync.profile(source);draft=structuredClone(original);targets=['lab'];
   game.inert=true;audio.stopVoice();
   modal.innerHTML='<div id="skill-editor" lang="zh-CN" role="dialog" aria-modal="true" aria-label="技能参数">'+
    '<header><div><h1>技能参数</h1><small id="skill-summary"></small></div>'+
    '<input id="skill-search" type="search" placeholder="搜索英雄、怪物或参数" aria-label="搜索全部技能参数">'+
    '<label class="sk-source">载入<select id="skill-source" aria-label="载入已有配置">'+entries.map(([id,n])=>'<option value="'+id+'">'+n+'</option>').join('')+'</select></label>'+
    button('import','导入')+button('export','导出')+'<input type="file" hidden id="skill-file" accept=".json,application/json">'+button('close','×','sk-exit','关闭编辑器')+'</header>'+
    '<div class="sk-body"><aside>'+Object.entries(names).map(([id,n])=>'<button data-pick="'+id+'">'+(id==='common'?'<i>⚙</i>':id==='enemy'?'<i class="sk-enemy" aria-hidden="true"></i>':Team.face(id))+'<span>'+n+'<small></small></span></button>').join('')+
    button('changed','仅看自定义')+'</aside><main><nav id="skill-tabs"></nav><div id="skill-hint"></div><div id="skill-list"></div></main></div>'+
    '<div class="sk-actions">'+button('undo','撤销上次操作')+button('reset-hero','重置当前英雄')+button('reset-all','全部恢复默认')+'<span id="skill-message" role="status" aria-live="polite"></span></div>'+
    '<footer><div><strong>生效范围</strong>'+entries.map(([id,n])=>'<label><input name="target" type="checkbox" value="'+id+'" '+(id==='lab'?'checked':'')+'>'+n+'</label>').join('')+
    '<p>'+(SkillSync.connected?'将整套参数同步至勾选的版本，未勾选的版本保持原样。':'当前仅共享此浏览器内的方案。跨版本同步请使用龙岛测试版启动器。')+'</p></div>'+
    '<div>'+button('cancel','返回')+button('apply','保存并应用','sk-go')+'</div></footer></div>';
   const root=el('#skill-editor');
   root.addEventListener('click',click);
   root.addEventListener('input',input);
   root.addEventListener('focusin',e=>{
     if(e.target.matches('input[data-slot],input[type=range]'))undo=structuredClone(draft);
     const f=byKey.get(e.target.closest('.sk-row')?.dataset.id);
     if(f?.section==='mob'&&f.unit==='点'){mobKind=f.key;preview()}
   });
   el('#skill-source').onchange=e=>{
     source=e.target.value;loadDraft(SkillSync.profile(source),'已载入'+labels[source]+'，勾选生效范围后保存。');
   };
   el('#skill-file').onchange=async e=>{
     const file=e.target.files[0];e.target.value='';if(!file)return;
     try{
       if(file.size>200000)throw Error('文件过大');
       const data=JSON.parse(await file.text());
       if(data.format!=='snowbell-skills-1')throw Error('请选择技能参数 JSON 文件');
       if(isOpen())loadDraft(validate(data.values),'已导入，检查后保存并应用。');
     }catch(err){if(isOpen())note(err.message,'error')}
   };
   render();el('[data-pick="'+hero+'"]').focus();
 }
 function loadDraft(next,message){
   undo=draft;draft=next;changedOnly=false;el('#skill-search').value='';
   render();note(message);
 }
 function input(e){
   const node=e.target;
   if(node.id==='skill-search'){render();note();return}
   if(node.name==='target'){update();note();return}
   const row=node.closest('.sk-row');if(!row)return;
   const f=byKey.get(row.dataset.id);
   if(node.hasAttribute('data-switch')){
     undo=structuredClone(draft);write(f,+node.checked);
     node.nextElementSibling.textContent=node.checked?'开启':'关闭';
   }else{
     const number=node.type==='range'?row.querySelector('input[type=number]'):node;
     const range=row.querySelector('input[type=range]');
     const value=Number.isFinite(node.valueAsNumber)?node.valueAsNumber:null;
     const index=Number(number.dataset.slot);
     if(range&&range===node)number.value=value;
     if(range&&range!==node&&value!=null){range.max=Math.max(+range.max,value);range.value=value}
     if(index<0)write(f,value);
     else{const series=get(f).slice();series[index]=value;write(f,series)}
     number.setAttribute('aria-invalid',String(!check(f,value)));
     if(!check(f,value)){note(f.label+' 允许 '+f.min+'～'+f.max+(f.step===1?' 的整数':''),'error');update();return}
   }
   update();note('待保存 · '+differences()+' 项变化');
 }
 function close(){if(!saving){closeOptions();keyEl('d-lab-settings')?.focus({preventScroll:true})}}
 async function save(){
   if(saving)return;
   if(!targets.length)return note('请先选择生效范围。','error');
   let clean;
   try{clean=validate(draft)}catch(err){
     const f=fields.find(f=>![get(f)].flat().every(n=>check(f,n)));
     if(f){hero=f.hero;tab=f.section;changedOnly=false;el('#skill-search').value='';render();el('[aria-invalid=true]')?.focus()}
     note(err.message,'error');return;
   }
   const chosen=targets.slice(),root=el('#skill-editor');
   saving=true;root.inert=true;note('正在保存…');update();
   try{
     await SkillSync.publish(chosen,clean);
     original=structuredClone(clean);source=chosen[0];el('#skill-source').value=source;
     note('已应用到'+chosen.map(t=>labels[t]).join('、')+'。','success');
   }catch(err){note(err.message,'error')}
   finally{saving=false;root.inert=false;if(isOpen())update()}
 }
 function click(e){
   const b=e.target.closest('button');if(!b||b.disabled||saving)return;
   const act=b.dataset.edit;
   if(b.dataset.pick){
     hero=b.dataset.pick;changedOnly=false;el('#skill-search').value='';tab=hero==='common'?'growth':hero==='enemy'?'mob':tab;
     render();note();return;
   }
   if(act==='clear'){changedOnly=false;el('#skill-search').value='';return render()}
   if(act==='changed'){changedOnly=!changedOnly;return render()}
   if(act.startsWith('tab-')){tab=act.slice(4);return render()}
   if(act==='apply')return save();
   if(act==='cancel'||act==='close')return close();
   if(act==='import')return el('#skill-file').click();
   if(act==='export'){
     try{
       const body=JSON.stringify({format:'snowbell-skills-1',values:validate(draft)},null,2);
       const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([body],{type:'application/json'}));
       link.download='Snowbell-skills.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),10000);
       note('已导出本页整套参数。');
     }catch(err){note(err.message,'error')}
     return;
   }
   if(act==='undo'){if(undo){draft=undo;undo=null;render(false);note('已撤销，保存后生效。')}return}
   undo=structuredClone(draft);
   if(act==='reset-all')draft={};
   else if(act==='reset-hero'){for(const f of entriesFor(hero))delete draft[f.id]}
   else{
     const f=byKey.get(b.closest('.sk-row').dataset.id),v=get(f);
     if(act==='reset')delete draft[f.id];
     else if(act==='flat'||act==='linear'){
       if(!check(f,v[0])||act==='linear'&&!check(f,v.at(-1)))return note('请先填入有效的起点和终点。','error');
       write(f,v.map((_,i)=>{
         const x=act==='flat'?v[0]:v[0]+(v.at(-1)-v[0])*i/(v.length-1);
         return f.step===1?Math.round(x):+x.toFixed(10);
       }));
     }else if(act==='minus'||act==='plus'){
       const n=(v??f.initial)+(act==='plus'?1:-1)*f.step;
       write(f,+Math.min(f.max,Math.max(f.min,n)).toFixed(6));
     }
   }
   render(false);note('待保存 · '+differences()+' 项变化');
 }
 function key(e){
   if(e.key==='Escape'){
     if(query()){el('#skill-search').value='';render()}
     else close();
   }
   else if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();save()}
 }
 return {open,key,isOpen};
})();
