'use strict';
window.Palace=(()=>{
 const courts={
   elsa:['Frost Palace','#2b64aa','#7aebff','#103154',167],
   asuka:['Ember Palace','#b74139','#ffaf5b','#531c43',-37],
   ana:['Rose Palace','#ad4277','#ff9fba','#512054',288],
   saber:['Sun Palace','#965423','#ffda64','#4a2741',15],
   lan:['Moon Palace','#4e45b7','#b5abff','#221c52',218]
 };
 const name=id=>courts[id][0];
 function front(id,open=false){
   const [,stone,light,shade,turn]=courts[id];
   return '<div class="pc-facade" style="--stone:'+stone+';--light:'+light+';--shade:'+shade+';--turn:'+turn+'deg">'+
     '<img src="art/castle.png" alt=""><span class="pc-gem">'+Team.face(id)+'</span>'+
     '<span class="pc-key">'+icon(open?'check':'lock')+'</span></div>';
 }
 function hall(id){
   const [,stone,light,shade]=courts[id];
   const defs='<defs><linearGradient id="pc-wall" x2="0" y2="1"><stop stop-color="'+shade+'"/><stop offset="1" stop-color="'+stone+'"/></linearGradient>'+
      '<linearGradient id="pc-pillar"><stop stop-color="'+shade+'"/><stop offset=".33" stop-color="#fff2cb"/><stop offset=".53" stop-color="'+light+'"/><stop offset="1" stop-color="'+stone+'"/></linearGradient>'+
      '<radialGradient id="pc-floor"><stop stop-color="'+stone+'"/><stop offset="1" stop-color="'+shade+'"/></radialGradient></defs>';
   const panel=rect(0,0,1600,1000,0,'url(#pc-wall)')+repeat(9,i=>g('translate('+(i*200)+' 0)',
     path('M-80 280V130Q-80 55 0 20 Q80 55 80 130V280Z',light+'a8','#ffdfa0',7)+
     path('M-70 174H70M0 40V270M-60 122L60 234M60 122L-60 234','none',shade+'ad',6)+
     g('translate(-18 121) scale(.36)',glyphs[Team.glyph(id)])));
   const floor=rect(0,276,1600,735,0,'url(#pc-floor)')+
     repeat(16,i=>path('M'+(i*113-60)+' 280 L'+(i*236-1000)+' 1000','none','#fff4cb18',3))+
     repeat(8,i=>rect(0,280+i*54+i*i*7,1600,3,0,'#fff4cb18'))+
     path('M0 272H1600M0 294H1600','none','#f7ce88',6);
   const crest=g('translate(800 545) scale(1 .62)',
      [327,350,384].map(r=>circ(0,0,r,'none',light+'85',5)).join('')+
      repeat(16,i=>g('rotate('+i*22.5+')',path('M0 -330L75 -157L0 -78L-75 -157Z',light+'12',light+'49',4)+
        path('M0 -381L14 -366L0 -351L-14 -366Z','#ffda8499'))));
   const col=repeat(8,i=>g('translate('+(100+i*200)+' 0)',
     rect(-24,-5,48,271,8,'url(#pc-pillar)',shade,3)+rect(-39,235,78,26,5,light,shade,4)+
     rect(-52,260,104,29,6,'url(#pc-pillar)',shade,4)));
   const flags=[214,1386].map(x=>g('translate('+x+' 0)',path('M-55 -20H55V178L0 221L-55 178Z',shade,'#fbd886',7)+
     g('translate(-33 104) scale(.66)',glyphs[Team.glyph(id)]))).join('');
   return at(svg(defs+panel+floor+crest+col+flags,1600,1000),0,0,1600,1000,'pc-hall')+
     at(Team.face(id)+badge('lock',83,84,47),749,150,100,100,'pc-prison');
 }
 return {name,front,hall};
})();
