'use strict';
window.SnowFriends = (() => {
  const {ids,name,color,glyph,talent} = Team;
  const heart = svg(path('M50 89C41 80 3 56 7 30C10 9 36 2 50 23C67 3 91 10 93 31Q94 55 50 89Z',gl('ruby'),'#972a61',5)+path('M18 36Q18 18 33 22','none','#fff4ed',8));
  const guard = svg(path('M50 5L91 20Q94 70 50 95Q6 70 9 20Z',gl('rim'),'#573385',5)+
    path('M50 15L81 26Q81 64 50 83Q19 62 19 26Z',gl('blue'),'#fff9bf',3)+g('translate(26 22) scale(.48)',star));
  const sign = id => id==='ana' ? heart : id==='saber' ? guard : icon(glyph(id));
  const sound = {elsa:'freeze',asuka:'summon',ana:'heart',saber:'save',lan:'sparkle'};
  const tint = id => '--tint:'+color(id);
  const center = index => 800+(index-2)*302;
  let selected = null, route = '', repeatTap = false;

  function link(){
    const portraits = ids.map(id=>'<span class="fr-medal">'+Team.face(id)+'</span>').join('');
    return btn('friends','Friends','<span class="fr-faces">'+portraits+'</span>Friends',41,29,369,88,'fr-link');
  }

  function header(picking){
    const width=picking?668:502;
    const title=picking?'Choose your hero':'Friends';
    const heading=picking
      ? btn('f-hear',title,title+'<span class="say">'+icon('hear')+'</span>',800-width/2,35,width,98,'banner fr-banner','font-size:55px')
      : txt(title,800-width/2,35,width,98,66,'banner fr-banner');
    return at('',0,0,1600,1000,'fr-wash '+(picking?'fr-night':''))+
      orb('home','Home',38,30,100)+orb('settings','Settings',1462,30,100,'gear')+
      heading+
      badge('star',817-width/2,84,89,'sh')+badge('star',783+width/2,84,89,'sh');
  }

  function pedestal(id,x,y,w){
    return at('',x-w/2,y-35,w,70,'fr-stand',tint(id));
  }

  function tag(id){
    return '<span class="fr-sign">'+sign(id)+'</span>'+name(id);
  }

  function speak(id,magic){
    SnowMusic.theme(id,true);
    say(magic?Team.cheer(id):Team.greet(id));
    sfx(magic?sound[id]:'tap');
  }

  // Keep the selection local until the player taps Play. Going home never
  // overwrites a previous game or changes the active leader.
  function pick(destination){
    nav('pick');bg('aurora');
    selected=Team.leader();route=destination;repeatTap=false;
    let out=header(true);
    for(const [i,id] of ids.entries()){
      const light=at('',-12,7,314,476,'fr-ray')+pedestal(id,145,450,256);
      const check=at(icon('check'),211,41,76,76,'fr-check');
      const figure=Team.actor(id,145,451,403,'fr-candidate');
      const label=at(tag(id),14,500,262,86,'fr-name');
      out+=btn('f-pick-'+id,name(id),light+figure+check+label,center(i)-145,153,290,592,
        'fr-option',tint(id)).replace('<button ','<button aria-pressed="'+(selected===id)+'" ');
    }
    out+=btn('f-talent','Hear the power','',314,830,515,112,'fr-talent')+
      big('f-play','Play',1071,824,372,119);
    paint(out);
    updateTalent();
    say('Choose your hero.');
  }

  function updateTalent(){
    const el=keyEl('f-talent');
    el.style.setProperty('--tint',color(selected));
    el.setAttribute('aria-label',name(selected)+' · '+talent(selected));
    el.innerHTML='<span class="fr-seal">'+sign(selected)+'</span>'+talent(selected)+
      '<span class="fr-listen">'+icon('hear')+'</span>';
  }

  function select(id,magic){
    if(id!==selected)fx.replaceChildren();
    selected=id;
    for(const who of ids)keyEl('f-pick-'+who).setAttribute('aria-pressed',String(who===id));
    updateTalent();
    speak(id,magic);
    const x=center(ids.indexOf(id));
    sparkle(x,575,20,[color(id),'#fff9ba','#fff'],152);
    if(magic){
      for(const a of [-1,0,1])fly(glyph(id),400,878,x+a*95,344+a*26,610+Math.abs(a)*125);
    }
  }

  function signature(id){
    if(id==='asuka')return actor('mech',1021,663,474,'enter fr-mech');
    const core=id==='ana'?FrostArt.gem():sign(id);
    const mote=id==='saber'?icon('star'):sign(id);
    let art=at('',824,254,335,335,'fr-circle')+at(core,880,300,224,238,'fr-spell');
    const count=id==='lan'?2:6;
    const size=id==='lan'?115:74;
    let sparkles='';
    for(let j=0;j<count;j++){
      const a=j*2*Math.PI/count;
      sparkles+=at(mote,216+171*Math.sin(a)-size/2,216+171*Math.cos(a)-size/2,size,size,
        'fr-spark','animation-delay:-'+j*.27+'s');
    }
    art+=at(sparkles,775,205,432,432,id==='lan'?'fr-orbit':'');
    return '<div class="fr-effect enter" style="'+tint(id)+'">'+art+'</div>';
  }

  function draw(){
    let out=header(false);
    if(selected){
      const id=selected;
      out+=at('',0,147,1600,561,'fr-glow',tint(id))+
        pedestal(id,571,670,397)+signature(id)+
        btn('f-replay','Replay '+name(id),Team.actor(id,246,518,509,'enter'),325,154,492,550,'fr-figure')+
        btn('f-effect','Show '+talent(id),'',816,181,441,501,'fr-figure')+
        btn('f-all','Show everyone',icon('undo')+'All friends',44,321,260,84,'fr-name','--tint:#ffd5ef')+
        btn('f-voice','Hear '+name(id)+' read the same clue',icon('hear')+'Voice',44,454,260,84,'fr-name',tint(id))+
        btn('f-spell',talent(id),talent(id),1267,367,288,88,'banner fr-power');
    }
    for(const [i,id] of ids.entries()){
      const x=center(i);
      if(!selected)out+=pedestal(id,x,655,265)+
        btn('f-figure-'+id,name(id),Team.actor(id,145,457,436,'enter'),x-145,199,290,493,'fr-figure');
      out+=btn('f-'+id,name(id)+' · '+talent(id),tag(id),x-131,719,262,85,
        'fr-name'+(selected===id?' fr-on':''),tint(id));
    }
    out+=SnowJourney.worldButton(466,906)+SnowJourney.battleLinks(632,856,641);
    paint(out);
  }

  function open(){
    nav('friends');bg('lake');selected=null;repeatTap=false;draw();say("Let's help our friends!");
  }

  function act(k){
    if(screen==='pick'){
      if(k==='f-play')return chooseHero(selected,route);
      if(k==='f-hear')return say('Choose your hero.');
      if(k==='f-talent')return select(selected,true);
      const id=ids.find(who=>k==='f-pick-'+who);
      if(id)select(id,false);
      return;
    }
    if(k==='f-all'){SnowMusic.theme(null);selected=null;audio.stopVoice();sfx('tap');draw();return}
    if(k==='f-voice'&&selected)return audio.say("Let's find the lost notes!",selected);
    const casting=k==='f-effect'||k==='f-spell';
    const id=casting||k==='f-replay'?selected:ids.find(who=>k==='f-'+who||k==='f-figure-'+who);
    if(!id)return;
    if(id!==selected)fx.replaceChildren();
    repeatTap=casting||(id===selected&&!repeatTap);
    selected=id;
    draw();
    speak(id,repeatTap);
    if(!repeatTap)sfx(sound[id]);
    sparkle(1005,398,33,[color(id),'#fff','#fff7ae'],245);
    if(id==='elsa'||id==='lan'){
      for(let j=0;j<6;j++)fly(glyph(id),669,322,328+j*190,546+Math.random()*117,760+j*96);
    }
  }
  return {link,open,pick,act};
})();
