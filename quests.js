// Pinewood and Mirror Lake. The journey owns navigation and progression.
// Each round accepts a small array of move indices; even saved moves go
// through the same checks as button presses before reaching the renderer.
(() => {
'use strict';
const names=['Acorn Garland','Little Mittens','Fir Tree Trail','Forest Picnic',
  'Hidden Pairs','Firefly Song','Ice Bridge','Pinewood Bells',
  'Mirror Garden','Spinning Fish','Pearl Puzzle','Berry Picnic',
  'Duckling Cove','Ripple Song','Crystal Mirrors','The Lake Lights'];
const garland=(row,choices)=>({kind:'garland',row,choices});
const mitt=(sample,choices)=>({kind:'mitt',sample,choices});
const route=(trees,duck=false)=>({kind:'route',trees,duck});
const picnic=(a,b,choices)=>({kind:'picnic',a,b,choices});
const pairs=(cards)=>({kind:'pairs',cards});
const song=(tune)=>({kind:'song',tune});
const span=(length)=>({kind:'span',length});
const mirror=(left,holes)=>({kind:'mirror',left,holes});
const fish=(from,to)=>({kind:'fish',from,to});
const pearls=(holes,offset)=>({kind:'pearls',holes,offset});
const share=(guests)=>({kind:'share',guests});
const beam=(row,mirrors,goal)=>({kind:'beam',row,mirrors,goal});
const ring={kind:'ring'};
const rounds=[
 [garland('ababab','bca'),garland('ccacca','cab'),garland('abfabfa','fba')],
 [mitt('rs',['gm','rm','rs']),mitt('gf',['gf','rf','gs']),mitt('bm',['bf','bm','rm'])],
 [route([5,7,9,11]),route([0,4,6,11])],
 [picnic(2,2,[3,4,5]),picnic(3,4,[7,6,8]),picnic(4,5,[8,10,9])],
 [pairs('afbbaf'),pairs('basafbsf')],
 [song([0,2]),song([2,1,0])],
 [span(4),span(5)],
 [garland('aacaac','bca'),span(6),route([1,4,5,11]),ring],
 [mirror('afbsfa',[1,4]),mirror('bsafab',[0,5,3,1])],
 [fish(0,1),fish(1,3),fish(3,2)],
 [pearls([4,8],0),pearls([6,1,5],1)],
 [share(3),share(4)],
 [route([0,6,9,11],true),route([0,2,5,11],true)],
 [song([1,2,0]),song([2,0,1,2])],
 [beam(2,[[10,0]],2),beam(2,[[9,0],[1,0]],3)],
 [mirror('asfsab',[1,5,2]),beam(1,[[5,1],[9,1],[11,0]],3),ring]
];
// A compact seed per activity fixes its numbers, artwork, answers and positions.
// Keep the most recent draw even after the host removes a completed save slot.
let seeds=null,deck=[];
const recent=new Map();
const seedKey=i=>saveKey('snowbell/quests/last/2/'+i);
function variant(base,j,seed){
 let x=seed>>>0;
 const draw=n=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return Math.floor(x/4294967296*n)};
 const pick=list=>list[draw(list.length)];
 const shuffle=list=>{
   const arr=Array.from(list);
   for(let k=arr.length-1;k>0;k--){const p=draw(k+1);[arr[p],arr[k]]=[arr[k],arr[p]]}
   return arr;
 };
 const answers=n=>{
   const near=Array.from({length:10},(_,i)=>i+1).filter(i=>i!==n&&Math.abs(n-i)<=2);
   return shuffle([n,...shuffle(near).slice(0,2)]);
 };
 switch(base.kind){
 case 'picnic':{
   if(j===1){
     const a=6+draw(5),b=1+draw(Math.min(5,a-2));
     return {...picnic(a,b,answers(a-b)),minus:true};
   }
   const total=j===0?3+draw(4):7+draw(4);
   const min=Math.max(1,total-5),max=Math.min(5,total-1),a=min+draw(max-min+1);
   return picnic(a,total-a,answers(total));
 }
 case 'share':{
   const [guests,each]=pick(j===0?[[2,2],[2,3],[3,1],[4,1]]:[[2,4],[3,3],[4,2],[3,2]]);
   return {...share(guests),each,order:shuffle([0,1,2,3]),choices:answers(guests*each)};
 }
 case 'span':{
   const n=pick(region===7||j?[6,7,8]:[4,5,6]);
   return {...span(n),order:shuffle([0,1,2,3])};
 }
 case 'garland':{
   const chars=shuffle('afcbsm').slice(0,3);
   const code=base.row.length===7?'0120120':j===0&&region!==7?'010101':pick(['001001','011011','010010']);
   return garland(Array.from(code,n=>chars[n]).join(''),shuffle(chars).join(''));
 }
 case 'mitt':{
   const [a,b]=shuffle('rgb'),[u,v]=shuffle('mfsx');
   return mitt(a+u,shuffle([a+u,b+u,a+v]));
 }
 case 'route':{
   // Every map has a clear path from tile 8 to the bell on tile 3.
   const walls=pick([[5,7,9,11],[0,4,6,11],[1,4,5,11],[0,6,9,11],[0,2,5,11],[0,1,4,6],[1,2,5,11],[0,2,4,6],[0,1,4,5],[4,5,6,2]]);
   return route(walls,base.duck);
 }
 case 'pairs':{
   const faces=shuffle('afcbsmx').slice(0,base.cards.length/2);
   return pairs(shuffle([...faces,...faces]).join(''));
 }
 case 'song':{
   const tune=[];
   for(let k=0;k<base.tune.length;k++)tune.push(pick([0,1,2].filter(i=>i!==tune.at(-1))));
   return song(tune);
 }
 case 'mirror':{
   const chars=shuffle('afcbsmx').slice(0,4);
   const left=shuffle([...chars,chars[0],chars[1]]);
   const holes=shuffle(chars).slice(0,base.holes.length).map(c=>left.indexOf(c));
   return {...mirror(left.join(''),holes),options:shuffle(chars)};
 }
 case 'fish':{
   const to=draw(4);
   return fish((to+1+draw(3))%4,to);
 }
 case 'pearls':{
   // Spread holes across distinct rows and columns. Every move is forced.
   const cols=shuffle([0,1,2]);
   return {...pearls(shuffle([0,1,2]).slice(0,base.holes.length).map(r=>r*3+cols[r]),draw(3)),
      symbols:shuffle('xfbsac').slice(0,3).join('')};
 }
 case 'beam':{
   const flip=draw(2),c=draw(3);
   const tile=n=>flip?(2-(n>>2))*4+n%4:n;
   const shift=base.mirrors.length===1?draw(4):c;
   const turns=base.mirrors.map(([v,d],k)=>[tile(k===2?v:(v>>2)*4+shift),d^flip]);
   return beam(flip?2-base.row:base.row,turns,tile(turns.length===1?shift:base.goal));
 }
 default:return base;
 }
}
// Compare the actual answers, not simply the seed. For choice puzzles also
// move the correct button. In open-ended puzzles change the target or path.
function signature(q){
 switch(q.kind){
 case 'picnic':{
   const n=q.minus?q.a-q.b:q.a+q.b;return [n,q.choices.indexOf(n)];
 }
 case 'share':{
   const n=q.guests*(q.each||2);
   return [n,q.each||2,q.choices?.indexOf(n),q.order?.[0]];
 }
 case 'span':return [q.length,(q.order||[0,1,2,3]).indexOf(3)];
 case 'garland':return [q.row.at(-1),q.choices.indexOf(q.row.at(-1))];
 case 'mitt':return [q.sample,q.choices.indexOf(q.sample)];
 case 'pairs':return [q.cards.lastIndexOf(q.cards[0]),q.cards[0]];
 case 'song':return [q.tune[0]];
 case 'route':{
   const path=[];let at=8;
   while(at!==3&&path.length<12){at=onward(at,q.trees);if(at==null)throw Error('Blocked trail');path.push(at)}
   return [path.join(',')];
 }
 case 'fish':return [q.to,(q.to+4-q.from)%4];
 case 'mirror':{
   const c=q.left[q.holes[0]];return [c,(q.options||[...new Set(q.left)]).indexOf(c)];
 }
 case 'pearls':{
   const i=q.holes[0],s=((i/3|0)+i%3+q.offset)%3;return [(q.symbols||'xfb')[s],s];
 }
 case 'beam':return [q.goal,q.mirrors[0][0]];
 default:return [];
 }
}
function validSeeds(v){
 return Array.isArray(v)&&v.length===rounds[region].length&&v.every(n=>Number.isInteger(n)&&n>=0&&n<=4294967295);
}
function sameBridgeSolution(q,last){
 const before=last.order||[0,1,2,3];
 return q.order.some((a,i)=>q.order.some((b,k)=>
   a+b+2===q.length&&before[i]+before[k]+2===last.length));
}
function deal(saved){
 const source=rounds[region],key=seedKey(region);
 if(saved?.v===1){
   seeds=null;deck=source;
 }else if(saved?.v===2&&validSeeds(saved.seeds)){
   seeds=[...saved.seeds];deck=source.map((b,j)=>variant(b,j,seeds[j]));
 }else{
   let previous=recent.get(region);
   if(previous===undefined)try{previous=JSON.parse(localStorage.getItem(key))}catch{}
   seeds=[];deck=[];
   const hasPrevious=validSeeds(previous);
   for(const [j,b] of source.entries()){
     const last=hasPrevious?variant(b,j,previous[j]):b;
     const old=signature(last);
     const first=Math.floor(Math.random()*4294967296);
     // A deterministic stride handles even consecutive identical RNG samples.
     for(let attempt=0;;attempt++){
       const seed=(first+Math.imul(attempt,0x9e3779b9))>>>0;
       const q=variant(b,j,seed),answer=signature(q);
       if(answer.some((a,k)=>a===old[k]))continue;
       if(q.kind==='span'&&sameBridgeSolution(q,last))continue;
       if(j>0&&deck[j-1].kind===q.kind){
         const prior=signature(deck[j-1])[0];
         if(['picnic','route'].includes(q.kind)&&answer[0]===prior)continue;
         if(['share','span'].includes(q.kind)&&answer[0]<=prior)continue;
       }
       seeds.push(seed);deck.push(q);break;
     }
   }
 }
 recent.set(region,seeds);
 SnowSave.write(key,seeds);
}

// A key is local to a single scene. Buttons always use the host's pointer dispatcher.
const skin=document.createElement('style');
skin.textContent=`
.q-clue{pointer-events:none}
.q-pip{display:grid;place-items:center;border-radius:50%;background:#372967;box-shadow:0 2px #c2aefb,inset 0 4px 5px #2b1549b3}
.q-pip.now{background:#e99650;box-shadow:0 0 0 4px #ffe58a,0 0 25px #fff4bd}
.q-pip>svg{width:86%;height:86%}
.q-disc{box-shadow:0 0 0 5px #fff9ea,0 0 0 10px #e9ac76,0 10px 0 10px #a75a6a,0 20px 17px #2b1f6978;background:linear-gradient(#fffef0,#ffefca);border-radius:50%;display:grid;place-items:center}
.q-disc>svg{width:81%;height:81%}
.q-square{background:linear-gradient(155deg,#fffffe,#dbffff 60%,#a1e1ff);box-shadow:0 0 0 5px #fffcf4,0 0 0 10px #62b6df,0 11px 0 9px #505cac,0 21px 16px #291c6188;border-radius:36px;display:grid;place-items:center}
.q-square>svg{width:80%;height:80%}
.q-nest{background:linear-gradient(170deg,#aa7067,#7a4a62 56%,#54284e);border:8px solid #ffd69a;box-shadow:0 0 0 5px #713558,inset 0 0 0 4px #bc7961,inset 0 7px 24px #321436bf,0 12px #683054,0 22px 22px #34144c59;border-radius:50px}
.q-water{background:linear-gradient(178deg,#8ae3fa,#55bae9 38%,#3772bf);border:7px solid #f5ffff;box-shadow:0 0 0 5px #527bcb,0 11px #315499,0 25px 22px #16275a67,inset 0 12px 30px #317cbe99;border-radius:52px}
.q-turn>svg{filter:drop-shadow(0 6px 5px #195c8199)}
.q-gap{font-size:78px;line-height:1;display:grid;place-items:center;border:7px dashed #ffe98a;border-radius:34px;background:#45265ec9;color:#fffaca}
.q-glow{box-shadow:0 0 0 8px #ffbe56,0 0 0 13px #ffffae,0 0 44px 10px #fff394,inset 0 0 0 5px white;background:#ffffcf}
.q-flash{filter:brightness(1.2) drop-shadow(0 0 18px #ffff89);scale:1.09}
.q-left{transform:scaleX(-1)}
.q-tile.q-open{background:linear-gradient(#ffffef,#fce6a9);box-shadow:0 0 0 6px #fff9db,0 0 0 11px #f5a65a,0 11px 0 10px #9e5165}
.q-tile.q-match{background:linear-gradient(#e8fff8,#acffe4);box-shadow:0 0 0 6px #fff,0 10px 0 6px #469faa}
.q-tile{background:linear-gradient(#b87df3,#6750b3);box-shadow:0 0 0 5px #fff3db,0 0 0 10px #6b509e,0 10px 0 10px #4a367a,0 21px 17px #3724615c}
.q-tile>svg{width:74%;height:74%}
.q-banner .badge{width:64px;flex:none}
.q-blank{background:#26306d6e;color:#fff;border:5px dashed #fcfdffc7;border-radius:25px}
.q-taken{filter:brightness(1.15) drop-shadow(0 0 10px #ffeb89)}
.q-magic{filter:drop-shadow(0 0 8px #ffffdc) drop-shadow(0 0 16px #ffc45f)}
.q-buddy.banner{justify-content:space-between;gap:4px;padding:0 16px 0 6px;font-size:34px}
.q-buddy>svg{width:52px;height:52px}
.q-buddy .team-face{width:84px;height:84px}
.q-player{filter:drop-shadow(0 4px 2px #172a5766)}
.q-player:before{content:"";position:absolute;bottom:0;left:12%;right:12%;height:14%;border-radius:50%;background:#3a247036}
`;
document.head.append(skin);
let region=-1,stage=0,moves=[],past=[],view=null,tries=0,run=0,blocked=false,showing=false;
const key=i=>'q-'+i;
const elFor=i=>document.querySelector('[data-k="'+key(i)+'"]');
const tap=(i,label,html,cx,cy,w,h=w,cls='',style='')=>btn(key(i),label,html,cx-w/2,cy-h/2,w,h,cls,style);
const pin=(html,cx,cy,w,h=w,cls='',style='')=>at(html,cx-w/2,cy-h/2,w,h,cls,style);
const apply=(a,i)=>[...a,i];
const tones=['tap','pop','note'];
function chime(n){if(audio.chime)audio.chime(n);else sfx(tones[n%3])}
// Promise-free timers are cancelled by the parent on navigation. The token
// also invalidates callbacks immediately on replay or a mid-sequence undo.
function wait(ms,fn){
 const stamp=run;
 later(ms,function done(){
   if(stamp!==run || region<0)return;
   if(modal.firstChild || document.hidden){later(200,done);return}
   fn();
 });
}

// Illustrated tokens are small enough to reuse on mittens, garlands and ponds.
const ornament={
 a:g('rotate(-21 50 50)',
  path('M21 44Q17 76 50 95Q85 79 80 44Z',gl('wood'),'#85394b',4)+
  path('M35 56Q34 66 42 73','none','#ffdd8c',6)+
  path('M48 28Q46 13 61 6','none','#6a3652',8)+
  path('M12 49Q13 17 49 20Q88 20 87 49Q50 59 12 49Z',gl('bronze'),'#76344c',4)+
  path('M25 42L33 33 44 44 56 31 66 42 76 35','none','#ffcd87',4)+
  path('M56 14Q74 -6 92 16Q69 28 56 14Z',gl('leaf'),'#247952',3)),
 b:glyphs.berry,
 c:path('M17 73Q-5 29 82 5Q111 81 24 83Z',gl('leaf'),'#226f61',5)+
   path('M9 94L76 21 M24 75L23 49 M40 62L65 59 M48 49L48 27','none','#fff1a1',5),
 f:repeat(5,i=>g('rotate('+72*i+' 50 50)',path('M49 56Q16 36 29 15Q39 0 50 10Q61 1 70 16Q80 37 49 56Z',gl('ruby'),'#a6326e',3)))+
   circ(50,50,20,gl('yellow'),'#aa3e5d',4)+circ(43,44,6,'#fffbe3'),
 s:glyphs.star,m:glyphs.moon,x:glyphs.frost,
 d:path('M11 53Q0 72 29 85Q76 105 93 52L67 58Q80 10 50 8Q17 5 22 43Z',gl('yellow'),'#8f4b53',4)+
   path('M31 42Q18 45 10 34Q-3 51 25 55Z',gl('wood'),'#984552',3)+
   path('M39 67Q61 55 68 71Q61 83 37 78Z',gl('gold'),'#d68236',2)+
   circ(36,31,6,'#3b2b50')+circ(34,29,2,'#fff')+elip(48,42,7,4,'#ff9995'),
 fish:path('M68 46Q82 16 97 19L90 50L97 79Q81 83 68 58Z',gl('yellow'),'#983455',4)+
   path('M20 35Q27 8 53 8L62 36M18 68Q24 92 50 91L55 66',gl('yellow'),'#983455',4)+
   path('M4 55Q12 15 47 25Q69 31 77 51Q67 79 34 78Q11 75 4 55Z',gl('ruby'),'#923452',4)+
   path('M45 27Q61 51 43 75M57 33Q72 52 56 70','none','#fff1d5',6)+
   circ(26,45,10,'#fff')+circ(23,45,7,'#3c2758')+circ(21,42,2,'white')+
   path('M9 59Q16 66 23 60','none','#692044',3),
 lily:path('M53 47L89 35C75 7-1 15 6 59Q20 100 73 85Q108 71 93 52Z',gl('leaf'),'#267b88',4)+
   path('M18 66Q31 73 47 68M20 36Q26 31 36 31','none','#a9f8b2',4),
 rock:path('M7 61L26 26L65 18L88 34L96 68L73 83L31 79Z','#7691bf','#365791',5)+
   path('M9 57L29 26L67 17L85 30L64 54L46 46 27 63Z',gl('ice'),'#48739c',3),
 back:repeat(5,i=>g('rotate('+i*72+' 50 50)',path('M50 50Q19 18 50 12Q81 18 50 50Z','none','#dfbcfc',4)))+
   circ(50,50,13,gl('gold'),'#fff6b3',4)
};
const nouns={a:'acorn',b:'berry',c:'leaf',f:'flower',s:'star',m:'moon',x:'snowflake'};
const mark=t=>svg(ornament[t]||glyphs[t]);
const mini=(t,x,y,w,cls='')=>pin(mark(t),x,y,w,w,cls);
const motif=(t,x,y,w)=>g('translate('+(x-w/2)+' '+(y-w/2)+') scale('+(w/100)+')',ornament[t]||glyphs[t]);
const choose=(opts,right,cy=784)=>Array.from(opts,(t,i)=>tap(i,nouns[t]||t,mark(t),643+i*325,cy,180,180,'q-disc'+(right===i?' q-glow':''))).join('');
function pickOne(ask,tip,body,answer,step,sound='good'){
 return {ask,tip,body,target:answer,complete:step.length>0,sound,
   next:i=>i===answer?[i]:null};
}
function garlands({row,choices},steps){
 const pitch=row.length<7?154:140, n=row.length, left=952-(n-1)*pitch/2;
 let body=pin(svg(path('M15 18Q545 224 1075 18','none','#7a4160',18)+
   path('M15 16Q545 222 1075 16','none','#ffda8d',9)+
   [26,1064].map(x=>circ(x,20,19,gl('gold'),'#983d5a',4)).join(''),1090,161),952,294,1090,161,'sh');
 for(let i=0;i<n;i++){
   const x=left+pitch*i,t=(x-422)/1060,y=232+412*t*(1-t),cy=y+106;
   const hole=i===n-1&&!steps.length;
   body+=pin(svg(path('M18 0V77','none','#b05a53',7)+circ(18,12,12,gl('gold'),'#7e4049',4),36,82),x,y+37,36,82,'sh')+
    pin(hole?'?':mark(row[i]),x,cy,pitch-36,pitch-36,hole?'q-gap':('q-disc '+(i===n-1?'q-glow':'')),'border-radius:50%');
 }
 body+=choose(choices,steps[0]);
 return pickOne('What comes next?','Look for the same shape.',body,choices.indexOf(row.at(-1)),steps);
}
function knit(code,flip=false){
 const [color,shape]=code;
 const felt={r:['ruby','#963356'],g:['leaf','#197b75'],b:['blue','#2e53a2']}[color];
 const thumb=path('M23 125Q5 96 18 75L17 46Q17 6 51 5Q89 6 87 44L85 65Q105 36 115 57Q123 76 83 116L77 133Z',gl(felt[0]),felt[1],5);
 const dots=repeat(6,i=>circ(28+10*i,32+3*(i%2),2.8,'#fff2ce'));
 const seam=path('M27 103L38 95 48 104 59 95 69 104 80 95','none','#fff3c5',4);
 return svg(g(flip?'translate(120 0) scale(-1 1)':'translate(0 0)',thumb+dots+seam+
   path('M25 57Q21 25 39 17','none','#fff9ccaa',5)+
   rect(14,113,73,33,14,gl('ice'),'#5d609f',4)+
   repeat(5,i=>path('M'+(27+12*i)+' 124v13','none','#72a6dc',3)))+
   motif(shape,flip?67:53,65,51),120,154);
}
function mittens({sample,choices},steps){
 let body=pin('',952,373,610,378,'q-nest')+pin(knit(sample),826,366,233,295,'sh q-clue');
 body+=steps.length?pin(knit(sample,true),1097,366,233,295,'sh q-magic'):pin('?',1095,363,203,268,'q-gap');
 choices.forEach((v,i)=>{body+=tap(i,nouns[v[1]]+' mitten',knit(v,true),624+327*i,773,211,258,'q-square'+(steps[0]===i?' q-glow':''))});
 return pickOne('Find the matching mitten.','Which one matches?',body,choices.indexOf(sample),steps);
}
function math({a,b,choices,minus=false},steps){
 const count=(n,x)=>{
  let out=pin('',x,384,410,317,'plaque');
  for(let j=0;j<n;j++){
   const slots=[[],[[0,0]],[[-70,0],[70,0]],[[0,-65],[-84,58],[84,58]],[[-83,-61],[83,-61],[-83,61],[83,61]],[[-110,-71],[112,-71],[-110,71],[112,71],[0,0]]];
   const [dx,dy]=slots[n][j];
   out+=tap('count'+x+'_'+j,'Count berry',mark('b'),x+dx,382+dy,118,118,'q-count sh');
  }
  return out;
 };
 let body='';
 if(minus){
   body+=pin('',952,382,908,337,'plaque');
   for(let i=0;i<a;i++){
     const x=642+(i%5)*155,y=313+Math.floor(i/5)*137;
     body+=i<a-b?tap('count_'+i,'Count berry',mark('b'),x,y,118,118,'q-count sh'):
       pin(mark('b'),x,y,111,111,'','opacity:.39')+pin(svg(path('M18 11L87 87','none','#78325d',10)),x,y,101);
   }
 }else body=count(a,683)+count(b,1221)+txt('+',892,321,122,122,96);
 body+=txt(a+(minus?' − ':' + ')+b+' = '+(steps.length?choices[steps[0]]:'?'),723,578,458,94,62,'banner');
 choices.forEach((v,i)=>{body+=tap(i,String(v),String(v),684+i*269,818,162,154,'slab'+(steps[0]===i?' sel':''),'font-size:90px')});
 return pickOne(minus?'How many are left?':'How many in all?','Tap to count.',body,choices.indexOf(minus?a-b:a+b),steps);
}

// Every adjacent route is allowed, including backtracking. Breadth-first
// search serves only as a hint, so an off-route tap never restarts the child.
const delta=[-4,1,4,-1];
function adjacent(a,b){return b>=0&&b<12&&Math.abs((a>>2)-(b>>2))+Math.abs(a%4-b%4)===1}
function onward(start,trees){
 const q=[[start]],seen=new Set([start]);
 for(const line of q){
   const last=line.at(-1);
   if(last===3)return line[1];
   for(const d of delta){
    const x=last+d;
    if(adjacent(last,x)&&!trees.includes(x)&&!seen.has(x)){
      q.push([...line,x]);seen.add(x);
    }
   }
 }
}
function trail({trees,duck},steps){
 const here=steps.at(-1)??8, route=[8,...steps];
 const x=i=>607+(i%4)*226,y=i=>(duck?268:321)+(i>>2)*(duck?167:207);
 const nextCell=onward(here,trees);
 const size=duck?138:164;
 let body=pin('',946,duck?438:532,966,duck?555:705,duck?'q-water':'q-nest');
 body+=pin(svg(repeat(3,j=>repeat(3,i=>path('M'+x(i)+' '+y(j*4)+'h226','none','#fff5df68',9)))+
   repeat(4,i=>path('M'+x(i)+' '+y(0)+'V'+y(8),'none','#fff5df68',9))+
   path('M'+route.map(v=>[x(v),y(v)].join(' ')).join('L'),'none','#fff587',16),1600,1000),800,500,1600,1000);
 for(let i=0;i<12;i++){
   const reachable=adjacent(here,i),rock=trees.includes(i);
   const tile=duck?mark('lily'):svg(elip(50,56,48,43,'#894957')+elip(50,49,48,42,gl('wood'))+
     elip(50,49,43,38,gl('yellow'))+path('M13 44Q34 9 74 23','none','#ffffbe',5));
   const used=route.includes(i);
   if(rock)body+=pin(duck?mark('rock'):pine(),x(i),y(i)-7,size,size+14,'sh');
   else{
     let top='';
     if(i===here)top=duck?mini('d',size/2,size*.36,119):pin(portrait(),size/2,size*.39,119,160,'q-player');
     else if(i===3)top=mini('bell',size/2,size*.36,size*.79,'q-magic');
     else if(used)top=mini('paw',size/2,size/2,size*.48);
     else if(reachable)top=mini('sparkle',size/2,size/2,size*.45);
     const cell=tile+top,cls=(reachable?'q-taken':'sh');
     body+=i===here?pin(cell,x(i),y(i),size,size,cls):tap(i,i===3?'Bell':'Step '+(1+i),cell,x(i),y(i),size,size,cls);
   }
 }
 if(duck)delta.forEach((d,j)=>{
   body+=tap(12+j,['Up','Right','Down','Left'][j],svg(g('rotate('+(90*j-90)+' 50 50)',glyphs.next)),621+216*j,835,142,141,'q-square');
 });
 return {body,ask:duck?'Guide the little duck.':'Lead me to the bell.',tip:'Tap the next step.',
   target:nextCell,complete:here===3,sound:'step',next:i=>{
     const dest=i>=12&&duck?here+delta[i-12]:i;
     if(!adjacent(here,dest)||trees.includes(dest))return null;
     return route.includes(dest)?route.slice(1,route.indexOf(dest)+1):apply(steps,dest);
   }};
}
function pairTiles({cards},steps){
 const n=cards.length,cols=n/2,pitch=cols===3?300:252,w=cols===3?226:196;
 let body='';
 const held=steps.length%2?steps.at(-1):null;
 for(let i=0;i<n;i++){
   const x=958+pitch*(i%cols-(cols-1)/2),y=367+(i>=cols?318:0);
   const open=steps.includes(i),done=open&&held!==i;
   const symbol=open?mark(cards[i]):mark('back');
   const cls='q-square q-tile '+(done?'q-match':open?'q-open':'');
   body+=done?pin(symbol,x,y,w,w,cls)+badge('check',x+w*.42,y-w*.42,62):
     tap(i,open?nouns[cards[i]]:'Card '+(1+i),symbol,x,y,w,w,cls);
 }
 const target=held===null?Array.from(cards).findIndex((v,i)=>!steps.includes(i)):Array.from(cards).findIndex((v,i)=>v===cards[held]&&!steps.includes(i));
 return {body,ask:'Find the pairs.',tip:'Look for the same shape.',target,complete:steps.length===n,sound:held===null?'pop':'good',next:i=>{
    if(i>=n)return null;
    if(i===held)return steps.slice(0,-1);
    if(steps.includes(i)||held!==null&&cards[held]!==cards[i])return null;
    return apply(steps,i);
 }};
}
const signals='sfm';
function melody({tune},steps){
 let body=pin('',958,327,220+tune.length*140,182,'puzzle');
 for(let j=0;j<tune.length;j++){
   const active=j===steps.length,d=active?'q-gap':steps[j]!=null?'cell':'q-blank';
   body+=pin(steps[j]!=null?mark(signals[steps[j]]):active?'?':'',892+(j-(tune.length-1)/2)*143,324,118,118,d+' q-slot'+j);
 }
 body+=orb('q-listen','Play the lights again',958+tune.length*70-47,269,113,'replay',true);
 for(let i=0;i<3;i++){
   const x=633+i*320;
   body+=tap(i,nouns[signals[i]],mark(signals[i]),x,648,207,207,'q-disc q-light');
   body+=at(svg(path('M11 57Q48 17 89 57Q79 74 50 75Q21 75 11 57Z',gl('leaf'),'#207279',4)+
   path('M48 60Q17 57 10 28Q51 24 48 60M52 60Q91 52 92 30Q48 18 52 60',gl('leaf'),'#207279',4)),x-99,696,198,198,'sh');
 }
 return {body,ask:showing?'Watch the lights.':"Now it's your turn!",tip:'Watch the lights.',target:tune[steps.length],complete:tune.length===steps.length,
   sound:'melody',next:i=>i===tune[steps.length]?apply(steps,i):null};
}
function playTune(){
 run++;showing=true;blocked=false;
 draw();say('Watch the lights.');
 const tune=spec().tune;
 const flash=j=>{
   if(j===tune.length){
    showing=false;draw();say(view.ask);return;
   }
   const i=tune[j],el=elFor(i),slot=$('.q-slot'+j);
   slot.classList.add('q-glow');slot.innerHTML=mark(signals[i]);
   el.classList.add('q-flash','q-glow');chime(i);
   wait(705,()=>{el.classList.remove('q-flash','q-glow');slot.classList.remove('q-glow');wait(155,()=>flash(j+1))});
 };
 wait(950,()=>flash(0));
}
function iceStrip(n,second=false){
 return svg(repeat(n,i=>{
   const x=100*i;
   return g('translate('+x+' 0)',rect(2,6,96,88,16,gl(second?'blue':'sky'),'#3955a7',5)+
      path('M12 57V26Q12 15 23 15H74','none','#fff',5)+motif('x',50,49,47)+
      path('M20 80H80','none','#acf3ff',5));
 }),100*n,100);
}
function bridgeIce({length,order=[0,1,2,3]},steps){
 const w=924/length,l=955-w*length/2,sum=steps.reduce((a,i)=>a+1+i,0);
 let body=pin('',955,393,1098,352,'q-water');
 for(let j=0;j<length;j++)body+=pin('',l+w*(j+.5),392,w-10,w-10,'q-blank');
 let off=0;
 for(const [j,i] of steps.entries()){
  body+=at(iceStrip(i+1,j>0),l+w*off,392-w/2,w*(i+1),w,'sh');off+=i+1;
 }
 body+=pin(svg(path('M14 39Q9 10 66 12L119 40V253L15 264Z',gl('wood'),'#77324d',6)+
  snowcap(8,10,118),127,268),435,386,119,263,'sh')+
   pin(svg(path('M4 50Q58 2 112 16L118 250L4 240Z',gl('wood'),'#77324d',6)+snowcap(2,10,117),127,268),1470,386,119,263,'sh')+
   badge('bell',1473,265,89,'q-magic');
 const options=order;
 for(const [j,i] of options.entries()){
   const x=[705,1190,705,1190][j],y=[681,681,866,866][j];
   const bw=(i+1)*96+38;
   body+=tap(i,(i+1)+' ice blocks',iceStrip(i+1),x,y,bw,128,'sh');
 }
 const ok=i=>i>=0&&i<=3&&(steps.length?i+1===length-sum:length-i-1>=1&&length-i-1<=4);
 return {body,ask:steps.length?'Which one fits?':'Which two fit?',tip:'Count the empty spaces.',target:options.find(ok),
   complete:sum===length,sound:'freeze',next:i=>ok(i)?apply(steps,i):null};
}

function reflect({left,holes,options=[...new Set(left)]},steps){
 const active=holes[steps.length];
 let body=pin('',958,431,1068,533,'puzzle');
 body+=pin(svg(rect(7,5,18,427,8,gl('ice'),'#655da1',4)+motif('x',16,10,62)+motif('x',16,428,62),32,440),958,428,32,440,'ice');
 for(let i=0;i<6;i++){
   const col=i%3,row=i>=3?1:0,x1=543+col*154,x2=2*958-x1,cy=321+row*214;
   const missing=holes.includes(i)&&holes.indexOf(i)>=steps.length;
   body+=pin(mark(left[i]),x1,cy,133,157,'cell q-left'+(active===i?' q-clue':''));
   body+=pin(missing?(active===i?'?':''):mark(left[i]),x2,cy,133,157,missing?(active===i?'q-gap':'q-blank'):'cell');
 }
 for(const [i,t] of options.entries())body+=tap(i,nouns[t],mark(t),958+(i-(options.length-1)/2)*246,841,148,148,'q-disc');
 const target=options.indexOf(left[active]);
 return {body,ask:'Make both sides match.',tip:'Look for the same shape.',target,complete:steps.length===holes.length,
   sound:'sparkle',next:i=>i===target?apply(steps,i):null};
}
function spinner({from,to},steps){
 const angle=(from+steps.length)%4;
 let body=pin('',954,523,1052,627,'q-water');
 const fishAt=(q)=>svg(g('rotate('+90*q+' 50 50)',ornament.fish));
 body+=pin(fishAt(to),702,516,305,305,'q-turn q-clue')+
  txt('=',878,418,143,161,116,'caption')+
  tap(0,'Turn the fish',fishAt(angle),1209,521,327,327,'q-turn')+
  orb('q-rotate','Turn the fish',1147,729,126,'replay',true);
 for(let i=0;i<7;i++)body+=pin(svg(circ(50,50,42,'#fffbff44','#bdfbff',7)+circ(32,30,10,'#ffffffc7')),555+124*i,278+(i%3)*13,30+9*(i%3));
 return {body,ask:'Turn the fish around.',tip:'Make both sides match.',target:0,complete:angle===to,
    sound:'pop',next:i=>i===0?apply(steps,i):null};
}
function latin({holes,offset,symbols='xfb'},steps){
 let body=pin('',799,539,685,688,'puzzle');
 const symbol=j=>(Math.floor(j/3)+j%3+offset)%3;
 const active=holes[steps.length],right=symbol(active);
 for(let i=0;i<9;i++){
   const empty=holes.includes(i)&&holes.indexOf(i)>=steps.length;
   const related=!empty&&(i%3===active%3||(i/3|0)===(active/3|0));
   body+=pin(empty?(i===active?'?':''):mark(symbols[symbol(i)]),
    603+(i%3)*196,343+(i/3|0)*196,177,177,empty?(i===active?'q-gap':'q-blank'):'cell'+(related?' q-clue':''));
 }
 for(let i=0;i<3;i++)body+=tap(i,nouns[symbols[i]],mark(symbols[i]),1322,314+222*i,164,164,'q-disc');
 return {body,ask:'Fill the empty spots.',tip:'One of each.',target:right,complete:steps.length===holes.length,
    sound:'good',next:i=>i===right?apply(steps,i):null};
}
function sharing({guests,each=2,order=[0,1,2,3],choices},steps){
 const total=guests*each,n=total-steps.length,quiz=choices&&n<=0;
 const bowls=Array.from({length:guests},(_,i)=>steps.slice(0,total).filter(v=>v===i).length);
 let body=pin('',954,314,1054,212,'plaque');
 if(quiz){
   choices.forEach((v,i)=>{body+=tap(i,String(v),String(v),692+i*262,310,159,136,'slab'+(steps[total]===i?' sel':''),'font-size:83px')});
 }else for(let i=0;i<total;i++){
   const x=954+(i-(total-1)/2)*111;
   body+=pin(i<n?mark('b'):'',x,320,100,100,i<n?'sh':'q-blank','border-radius:50%');
 }
 for(const [i,count] of bowls.entries()){
   const x=954+(i-(guests-1)/2)*(guests===3?330:276);
   const p=order[i],animal=['deer','fox','duck','snowman'][p];
   const animalPic=[img('deer'),img('fox'),mark('d'),snowman(true)][p];
   body+=quiz?pin(animalPic,x,573,225,207,'sh'):tap('guest'+i,'Give a berry to '+animal,animalPic,x,573,225,207,'sh');
   let bowl=svg(path('M10 6Q112 27 217 7L205 83Q190 121 165 127H62Q27 126 21 84Z',gl(i%2?'vio':'blue'),'#413582',6)+
     rect(4,9,219,22,10,gl('rim'),'#734158',4),227,130);
   const size=each>2?56:82;
   for(let j=0;j<each;j++){
     const row=each>2?Math.floor(j/2):0;
     const dx=each===1||each===3&&j===2?105:70+71*(j%2);
     bowl+=pin(count>j?mark('b'):'',dx,each>2?57+row*55:88,size,size,count>j?'q-taken':'q-blank','border-radius:50%');
   }
   body+=quiz?pin(bowl,x,754,211,153,'sh'):tap(i,'Share with '+animal,bowl,x,754,211,153,'sh');
   if(count===each)body+=badge('check',x+82,675,74,'ice');
 }
 if(quiz){
   const target=choices.indexOf(total);
   return {body,ask:'How many in all?',tip:"Let's count the berries.",target,complete:n<0,sound:'good',
     next:i=>i===target?apply(steps,i):null};
 }
 return {body,ask:'Share the berries fairly.',tip:'Tap to count.',complete:n===0,target:bowls.indexOf(Math.min(...bowls)),
  sound:'pop',next:i=>bowls[i]<each?apply(steps,i):null};
}
// Mirror state is parity-based. Trace the actual ray, even when the child
// flips a downstream tile first. The target is the first misaligned mirror.
function ray({row,mirrors,goal},steps){
 const grid=new Map(mirrors.map(([v,o],j)=>[v,o^Number(steps.includes(j))]));
 const x=i=>622+221*(i%4),y=i=>322+198*(i>>2);
 let body=pin('',953,526,1118,724,'puzzle'),dir=1,cell=row*4,hit=false;
 const pts=[[454,y(cell)]];
 for(let j=0;j<30;j++){
   if(cell===goal){pts.push([x(cell),y(cell)]);hit=true;break}
   if(grid.has(cell)){
    const slash=grid.get(cell);
    pts.push([x(cell),y(cell)]);
    dir=slash?[1,0,3,2][dir]:[3,2,1,0][dir];
   }
   const dst=cell+delta[dir];
   if(!adjacent(cell,dst)){
    pts.push([x(cell)+[0,139,0,-139][dir],y(cell)+[-111,0,111,0][dir]]);break;
   }
   cell=dst;
 }
 for(let i=0;i<12;i++){
  body+=pin('',x(i),y(i),177,165,'q-blank','opacity:.32');
 }
 const d='M'+pts.map(p=>p.join(' ')).join('L');
 body+=at(svg(path(d,'none','#ffd445',27)+path(d,'none','#ffffdd',13),1600,1000),0,0,1600,1000,'q-magic');
 for(const [j,[i]] of mirrors.entries()){
    const line=grid.get(i)?'M17 83L83 17':'M17 17L83 83';
    const face=svg(circ(50,50,48,'#2048879e','#d6ecff',2)+
      path(line,'none','#754681',24)+path(line,'none','#76e9ff',18)+path(line,'none','#fff',6)+
      circ(50,50,9,gl('gold'),'#7b507b',3)+
      (grid.get(i)?path('M17 31Q23 14 43 12L34 5M42 12L34 20','none','#fffbbc',5):
       path('M60 12Q77 15 86 34L90 20M86 34L72 28','none','#fffbbc',5)));
    body+=tap(j,'Turn mirror '+(j+1),face,x(i),y(i),175,175,'q-turn');
 }
 const start=454;
 body+=badge('star',start,y(row*4),125,'q-magic')+badge('bell',x(goal),y(goal),145,hit?'shiny':'sh');
 // The optimal remaining flips are derived from traced geometry in the stage
 // definitions: both bends rise on flat levels, the lake finale turns down first.
 const goalDir=mirrors.map(([,o])=>1-o);
 const target=mirrors.findIndex(([v],j)=>grid.get(v)!==goalDir[j]);
 return {body,ask:'Turn the mirrors.',tip:'Light up the bell!',target,complete:hit,sound:'cast',
  next:i=>mirrors[i]?(steps.includes(i)?steps.filter(v=>v!==i):apply(steps,i)):null};
}
const buddy=()=>Team.buddy(region<8?1:2);
const bellSpell=()=>Team.leader()==='elsa'?'arrow':Team.glyph(Team.leader());
const hasMech=()=>buddy()==='asuka'||Team.leader()==='asuka';
function light(_spec,steps){
 const id=buddy();
 let body=tap('greet',Team.name(id),Team.actor(id,170,395,390,''),1350,735,340,400)+
   (hasMech()?actor('mech',546,946,254):'')+
   pin(lantern('bell',!!steps.length),932,484,391,622,steps.length?'shiny':'sh')+
   badge(bellSpell(),411,519,127,'ice');
 body+=tap(0,'Light the bell',mark('bell'),932,530,224,219,'pulse ring shiny');
 return pickOne('Light up the bell!','Tap the glowing bell.',body,0,steps,'cast');
}
const layouts={garland:garlands,mitt:mittens,route:trail,picnic:math,pairs:pairTiles,song:melody,span:bridgeIce,mirror:reflect,fish:spinner,pearls:latin,share:sharing,beam:ray,ring:light};
const spec=()=>deck[stage];
const layout=values=>layouts[spec().kind](spec(),values);

function draw(){
 view=layout(moves);
 const n=rounds[region].length,ask=view.ask,id=buddy(),finale=spec().kind==='ring';
 const progress=pin('',211,201,n*65+38,78,'banner')+
   repeat(n,j=>pin(j<stage||j===stage&&view.complete?icon('star'):'',211+(j-(n-1)/2)*65,200,46,46,'q-pip'+(j===stage?' now':'')));
 const helper=finale?'':tap('buddy','Ask '+Team.name(id)+' for a hint',
   Team.face(id)+Team.name(id)+icon('lamp'),211,330,286,104,'banner q-buddy');
 const h=finale?475:512;
 const top=orb('map','Map',34,31,98,'map',true)+
   orb('settings','Settings',1468,31,98,'gear')+
   orb('q-help','Help',1340,31,98,'lamp')+
   orb('q-back',past.length?'Undo':'Restart level',162,31,98,past.length?'undo':'replay')+
   btn('q-hear','Hear the clue again',`<span class="badge">${region%8+1}</span><span>${ask}</span><span class="say">${icon('hear')}</span>`,
     320,31,960,98,'banner q-banner','font-size:'+(ask.length>23?43:49)+'px');
 paint(actor('princess',209,938,h)+progress+view.body+helper+top);
}
function store(){window.SnowJourney.store({v:seeds?2:1,seeds,region,stage,moves:[...moves]})}
function quiet(){
 run++;blocked=false;showing=false;tries=0;
}
function begin(){
 quiet();past=[];store();
 if(spec().kind==='ring'&&hasMech())audio.entrance();
 if(spec().kind==='song')playTune();
 else{draw();say(view.ask)}
}
function advance(){
 blocked=true;
 wait(data.reduced?390:850,()=>{
   if(stage+1===rounds[region].length){Discovery.ask(region+8,window.SnowJourney.win);return}
   stage++;moves=[];begin();
 });
}
function start(i,saved){
 if(!Number.isInteger(i)||i<0||i>=rounds.length)return;
 quiet();region=i;stage=0;moves=[];past=[];
 bg(i<8?'forest':'lake');
 const history=[];
 const restoring=(saved?.v===1||saved?.v===2&&validSeeds(saved.seeds))&&saved.region===i&&Number.isInteger(saved.stage)&&saved.stage>=0&&saved.stage<rounds[i].length;
 deal(restoring?saved:null);
 if(restoring){
   stage=saved.stage;
   if(Array.isArray(saved.moves)&&saved.moves.length<=16){
     for(const move of saved.moves){
       if(!Number.isInteger(move)||move<0||move>11||move>=4&&['song','span','mirror','fish','pearls','share','beam'].includes(spec().kind))break;
       const frame=layout(moves);
       if(frame.complete)break;
       const next=frame.next(move);
       if(next===null)break;
       history.push(moves);
       moves=next;
     }
   }
 }
 // Closed during the final sparkle? Re-open the solved scene without asking
 // the child to do it twice, or jump to the next step in the same outing.
 if(layout(moves).complete){
   if(stage+1===rounds[i].length){draw();advance();return}
   stage++;moves=[];history.length=0;
 }
 begin();past=history;
}
function stop(){
 quiet();region=-1;moves=[];past=[];view=null;
}
function reset(){
 stop();stage=0;seeds=null;deck=[];recent.clear();
 for(let i=0;i<rounds.length;i++){
   SnowSave.write(seedKey(i));
 }
}
function clearClues(){
 document.querySelectorAll('#game .hint').forEach(e=>e.classList.remove('hint'));
 document.querySelector('#game .guide')?.remove();elFor('together')?.remove();
 elFor('buddy')?.style.removeProperty('visibility');
}
function help(){
 if(showing){quiet();draw()}
 clearClues();
 const el=elFor(view.target);
 if(!el)return;
 const focus=document.querySelectorAll('#game .q-clue');
 tries++;
 if(tries===1&&focus.length){
   focus.forEach(node=>node.classList.add('hint'));
   say(view.tip);return;
 }
 pointTo(key(view.target));
 say(view.ask);
 if(tries>=3){
   elFor('buddy')?.style.setProperty('visibility','hidden');
   game.insertAdjacentHTML('beforeend',tap('together','Together','Together',211,330,249,80,'slab sel'));
 }
}
function wrongPick(el){
 const specNow=spec();
 sfx('oops');
 animate(el,[{translate:'0px'},{translate:'-12px'},{translate:'9px'},{translate:'0px'}],350);
 const again=()=>{
  if(tries>=1){help();return}
  tries++;
  say(specNow.kind==='song'?"Let's try again.":view.tip);
 };
 if(specNow.kind==='span'){
   const n=specNow.length,w=924/n,first=moves.length?moves[0]+1:0;
   const count=Number(el.dataset.k.slice(2))+1;
   const scene=at(iceStrip(count,true),493+first*w,392-w/2,w*count,w,'q-too-far','opacity:.62');
   game.insertAdjacentHTML('beforeend',scene);blocked=true;
   wait(690,()=>{blocked=false;document.querySelector('#game .q-too-far')?.remove();again()});
 }else if(specNow.kind==='pairs'){
   const i=Number(el.dataset.k.slice(2));
   el.innerHTML=mark(specNow.cards[i]);el.classList.add('q-open');
   blocked=true;
   wait(950,()=>{blocked=false;moves=moves.slice(0,-1);past.pop();store();draw();again()});
 }else again();
}
function applyTurn(i,el){
 const step=spec(),kind=step.kind,next=view.next(i);
 if(!next){wrongPick(el);return}
 if(!el)return;
 clearClues();
 tries=0;run++;
 const was=view.ask,noise=view.sound;
 past.push(moves);if(past.length>24)past.shift();
 moves=next;store();
 const [x,y]=centerOf(el);
 if(noise==='melody')chime(i);else sfx(noise);
 if(kind==='ring'||kind==='span'){
   const [ox,oy]=palmPoint(209,938,kind==='ring'?475:512);
   fly(kind==='span'?'frost':bellSpell(),ox,oy,kind==='span'?924:x,kind==='span'?384:y,430);
   if(kind==='ring')fly(Team.glyph(buddy()),1280,682,x,y,430);
 }
 draw();
 if(kind==='fish'){
   animate(elFor(0),[{rotate:'-90deg'},{rotate:'0deg'}],275);
 }
 if(kind==='route'){
   const piece=document.querySelector('#game .q-player');
   if(piece)animate(piece,[{translate:'0px -21px'},{translate:'0px'}],330);
 }
 if(kind==='share'&&was==='Share the berries fairly.')fly('berry',954,318,x,y,335);
 if(kind==='song'||kind==='pairs')animate(elFor(i),[{scale:'.83'},{scale:'1.07'},{scale:'1'}],380);
 if(view.complete){
   if(kind==='ring'){
     wait(440,()=>{sfx('note');sparkle(x,y,29)});
   }else{
     sparkle(x,y,20);
     if(noise!=='good')wait(250,()=>sfx('good'));
   }
   advance();
 }else if(was!==view.ask)say(view.ask);
}
function act(k,el){
 if(region<0||!k.startsWith('q-')||blocked)return;
 const t=k.slice(2);
 if(t==='hear'||t==='listen'){
   if(spec().kind==='song')playTune();else say(view.ask);
   return;
 }
 if(t==='back'){
   sfx('tap');quiet();
   if(!past.length){moves=[];stage=0;deal(null);begin()}
   else{moves=past.pop();store();draw();say(view.ask)}
   return;
 }
 if(t==='help')return help();
 if(t==='buddy'){sfx('sparkle');sparkle(116,330,9);return help()}
 if(t==='greet'){
   const id=buddy();
   if(id==='asuka')audio.entrance();
   say(Team.greet(id));sparkle(1350,655,12);return;
 }
 if(t==='together')return applyTurn(view.target,elFor(view.target));
 if(showing)return;
 if(t.startsWith('count')&&spec().kind==='picnic'){
   if(el.classList.contains('q-taken'))return;
   el.classList.add('q-taken');
   el.insertAdjacentHTML('beforeend',badge('check',59,62,75));
   say(['','One.','Two.','Three.','Four.','Five.','Six.','Seven.','Eight.','Nine.','Ten.'][document.querySelectorAll('#game .q-count.q-taken').length]);
   return;
 }
 if(t==='rotate'&&spec().kind==='fish')return applyTurn(0,elFor(0));
 if(t.startsWith('guest')&&spec().kind==='share'){
   const i=Number(t.slice(5));return applyTurn(i,elFor(i));
 }
 if(!/^\d+$/.test(t)||!el||!el.isConnected)return;
 applyTurn(+t,el);
}
window.Quests={names,start,act,stop,reset};
})();
