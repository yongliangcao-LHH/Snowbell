// The crossing schedule is the single source of truth for both the drawing
// and the answer. Each set bit swaps two neighboring lanes in that column.
'use strict';
window.SnowPipes=(()=>{
 const signs=['star','frost','moon','berry','bell','note','paw'];
 const count=level=>level===7?3:4;
 const laneY=(n,i)=>550+(i-(n-1)/2)*(n===3?242:184);
 const lanes=(level)=>level===7?[1,2]:[1,2,4,5];
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 const random=n=>Math.floor(Math.random()*n);
 const list=n=>Array.from({length:n},(_,i)=>i);
 function exchange(lane,mask){
   if(mask&(1<<lane))return lane+1;
   if(lane>0&&(mask&(1<<(lane-1))))return lane-1;
   return lane;
 }
 function trace(start,columns){
   let lane=start,turns=0;
   for(const column of columns){
     let next=exchange(lane,column);
     if(lane!==next)turns++;
     lane=next;
   }
   return {end:lane,turns};
 }
 // Discard networks with a straight giveaway or an isolated decorative lane.
 const patterns=new Map();
 function options(level){
   if(patterns.has(level))return patterns.get(level);
   const n=count(level),out=[];
   function extend(columns){
     if(columns.length<n){
       for(const mask of lanes(level))extend([...columns,mask]);
       return;
     }
     if(columns.reduce((x,y)=>x|y)!==(1<<(n-1))-1)return;
     if(n===4&&!columns.includes(5))return;
     for(let start=0;start<n;start++){
       const {end,turns}=trace(start,columns);
       if(turns>=n-1)out.push({start,end,columns});
     }
   }
   extend([]);
   patterns.set(level,out);
   return out;
 }
 function valid(level,r){
   if(level!==7&&level!==8)return false;
   const n=count(level);
   const array=(a,b)=>Array.isArray(a)&&a.length===n&&list(n).every(i=>b(a[i]));
   return !!r&&r.v===1&&r.level===level&&Number.isInteger(r.start)&&r.start>=0&&r.start<n
    &&array(r.columns,m=>lanes(level).includes(m))
    &&array(r.bends,v=>Number.isInteger(v)&&v>=0&&v<64)
    &&array(r.symbols,k=>signs.includes(k))&&new Set(r.symbols).size===n
    &&options(level).some(p=>p.start===r.start&&p.columns.every((m,i)=>r.columns[i]===m));
 }
 function deal(level,previous){
   if(level!==7&&level!==8)throw new RangeError('Pipe level must be 7 or 8');
   const n=count(level),old=valid(level,previous)?previous:null;
   const last=old?trace(old.start,old.columns).end:-1;
   let candidates=options(level).filter(p=>p.end!==last);
   if(old){
     const changed=candidates.filter(p=>p.start!==old.start&&p.columns.some((m,i)=>old.columns[i]!==m));
     if(changed.length)candidates=changed;
   }
   const {start,columns,end}=pick(candidates);
   // The answer must be a different picture as well as a different button.
   const symbols=[];
   symbols[end]=pick(signs.filter(k=>k!==old?.symbols[last]));
   for(const i of list(n))if(i!==end)symbols[i]=pick(signs.filter(k=>!symbols.includes(k)&&k!==old?.symbols[i]));
   return {v:1,level,start,columns:[...columns],bends:list(n).map(()=>random(64)),symbols};
 }

 const left=548,right=1340,origin=462,answerX=1446;
 function layout(record){
   const n=count(record.level),step=(right-left)/n,span=n===3?76:63,r=n===3?31:24;
   const streams=list(n).map(i=>({lane:i,d:'M'+origin+' '+laneY(n,i)+'H'+left,under:[]}));
   const bridges=[];
   for(let col=0;col<n;col++){
     const mask=record.columns[col],flags=record.bends[col],x=left+(col+.5)*step;
     for(const route of streams){
       const current=route.lane,next=exchange(current,mask);
       const y=laneY(n,current),endY=laneY(n,next),mid=(y+endY)/2;
       if(current===next){
         // A soft detour on idle rows; the lane remains physically separate.
         const off=(flags&32?1:-1)*(n===3?40:27);
         const bend=(current===0?Math.abs(off):current===n-1?-Math.abs(off):off);
         route.d+=' C'+(x-22)+' '+y+' '+(x-61)+' '+(y+bend)+' '+x+' '+(y+bend)+
           ' S'+(x+22)+' '+y+' '+(x+step/2)+' '+y;
         continue;
       }
       const bit=Math.min(current,next),sign=next>current?1:-1;
       const vertical=(sign===1)!==Boolean(flags&(1<<bit));
       const across=!!(flags&(8<<bit));
       if(vertical===across)route.under.push({x,y:mid,across});
       if(vertical){
         route.d+=' H'+(x-r)+' Q'+x+' '+y+' '+x+' '+(y+r*sign)+
           ' V'+(endY-r*sign)+' Q'+x+' '+endY+' '+(x+r)+' '+endY;
         bridges.push({x,y:mid,across});
       }else{
         const a=x-span,b=x+span;
         route.d+=' H'+(a-r)+' Q'+a+' '+y+' '+a+' '+(y+r*sign)+
          ' V'+(mid-r*sign)+' Q'+a+' '+mid+' '+(a+r)+' '+mid+
          ' H'+(b-r)+' Q'+b+' '+mid+' '+b+' '+(mid+r*sign)+
          ' V'+(endY-r*sign)+' Q'+b+' '+endY+' '+(b+r)+' '+endY;
       }
       route.d+=' H'+(x+step/2);
       route.lane=next;
     }
   }
   for(const route of streams)route.d+=' H'+(answerX-55);
   return {streams,bridges};
 }
 // A round polished tube with the same shading on every route. Each bridge
 // cuts a clean gap in the lower tube before repainting the upper sleeve.
 function tube(d,width,onTop=false){
   const stroke=(color,size,dx=0,dy=0)=>
    '<path d="'+d+'" fill="none" transform="translate('+dx+' '+dy+')" stroke="'+color+
    '" stroke-width="'+size+'" stroke-linejoin="round" stroke-linecap="'+(onTop?'butt':'round')+'"/>';
   return stroke(onTop?'#182443':'#15123f75',width+(onTop?19:7),0,onTop?1:5)+
     stroke('#273064',width)+stroke('#526eb5',width-5)+
     stroke('#70d1ee',width-10,-.8,-1.5)+stroke('#b8f7ff',width-15,-1.6,-2)+
     stroke('#f5ffff',width-24,-3,-4);
 }
 function overlap({x,y,across},width){
   const r=35,d=across?'M'+(x-r)+' '+y+'h'+2*r:'M'+x+' '+(y-r)+'v'+2*r;
   const sleeve=g('translate('+x+' '+y+') rotate('+(across?0:90)+')',
      [-1,1].map(side=>rect(33*side-4,-width/2,8,width,3,gl('ice'),'#33477a',2)).join(''));
   return tube(d,width,true)+sleeve;
 }
 function coupling(x,y){
   return g('translate('+x+' '+y+')',rect(-11,-23,22,46,6,gl('bronze'),'#442357',4)+
    rect(-15,-26,13,52,5,gl('rim'),'#743259',3)+rect(4,-26,11,52,5,gl('rim'),'#743259',3)+
    path('M-10-17H-7 M8-17H11','none','#fff9a6',5));
 }
 function backdrop(){
   const filigree=path('M0 7H35Q48 7 48 19Q50 35 35 34Q22 34 26 23M63 7H93','none','#ffe9a7',3)+
     path('M103 7L117 0L131 7L117 14Z','#ffc773','#fff4ba',2);
   const corners=['translate(406 189)','translate(1512 189) scale(-1 1)',
    'translate(406 911) scale(1 -1)','translate(1512 911) scale(-1 -1)'];
   const studs=corners.map(c=>g(c,filigree)).join('');
   const dots=repeat(28,i=>g('translate('+(534+i*391%798)+' '+(211+i*227%683)+') scale('+
    (.07+i%4*.028)+')',glint.replace('#fffedd','#9eeaff37')));
   const border=rect(0,0,1188,788,66,'#261d51ac','#4f346e',8)+
    rect(4,4,1180,780,62,gl('rim'),'#ffe5ad',5)+
    rect(18,18,1152,752,53,'#282054','#914452',5)+
    rect(24,24,1140,740,49,'url(#pipeNight)','#8278b5',4)+
    rect(31,31,1126,726,43,'url(#pipeLattice)','none',0);
   return '<defs>'+grad('pipeNight','504984 353b7e 272463')+
    '<pattern id="pipeLattice" width="88" height="88" patternUnits="userSpaceOnUse">'+
      path('M0 0L88 88M0 88L88 0','none','#a8f0ff0b',2)+circ(44,44,2,'#ccaaff2b')+
    '</pattern></defs>'+g('translate(365 156)',border)+dots+studs;
 }
 function seal(active){
   const gem=path('M50 78C45 73 13 55 18 36C21 20 40 20 50 32C61 20 78 20 82 36C87 55 57 74 50 78Z',
     gl('ruby'),'#972553',4)+path('M26 39Q28 30 38 32','none','#fff6e2',6);
   const stopper=circ(50,50,31,gl('plum'),'#433264',4)+
     circ(50,50,22,'#43356d','#9674c7',3)+path('M40 51H60','none','#abb0db',7);
   return svg(circ(50,53,45,'#26204e','#1f204b',3)+
     circ(50,49,45,active?gl('gold'):gl('glass'),active?'#fff3a7':'#343963',3)+
     circ(50,49,38,active?gl('yellow'):'#475292',active?'#e38435':'#252558',3)+
     (active?gem:stopper));
 }
 function medallion(name){
   return svg(repeat(12,i=>g('rotate('+(i*30)+' 60 60)',rect(52,3,16,26,5,gl('rim'),'#78364c',3)))+
    circ(60,60,48,gl('bronze'),'#56274c',4)+circ(60,59,44,gl('rim'),'#ffdf90',2)+
    circ(60,59,38,'#fff7df','#a65952',3)+
    g('translate(28 26) scale(.64)',glyphs[name]),120);
 }
 function view(level,record){
   if(!valid(level,record))throw new Error('Invalid saved pipe network');
   const n=count(level),width=n===3?41:36;
   const {streams,bridges}=layout(record),active=streams[record.start];
   const y=laneY(n,record.start);
   let plate=backdrop()+streams.map(p=>tube(p.d,width)).join('')+
    bridges.map(b=>overlap(b,width)).join('')+
    list(n).map(i=>coupling(533,laneY(n,i))+coupling(1353,laneY(n,i))).join('');
   // Both assist layers sit over the finished crossings. They are blank until
   // the child asks for help or traces with a finger from the heart.
   const cutouts=active.under.map(({x,y,across})=>rect(x-(across?15:19),y-(across?19:15),
     across?30:38,across?38:30,1,'#393939')).join('');
   plate+='<defs><mask id="pipe-overpass" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="1000">'+
     rect(0,0,1600,1000,0,'#fff')+cutouts+'</mask></defs>';
   plate+='<g class="pipe-guide" visibility="hidden"><g mask="url(#pipe-overpass)"><path class="pipe-route" d="'+active.d+
     '" pathLength="100" fill="none" stroke="#fd7659" stroke-width="15" stroke-linecap="round"/>'+
     '<path class="pipe-light" d="'+active.d+
     '" pathLength="100" fill="none" stroke="#ffec8f" stroke-width="8" stroke-linecap="round"/></g>'+
     '<circle class="pipe-drop" r="14" fill="#fffde5" stroke="#ffa634" stroke-width="6"/></g>';
   let scene=at(svg(plate,1600,1000),0,0,1600,1000,'pipe-board')+actor('princess',172,931,479);
   for(let i=0;i<n;i++){
     const size=n===3?206:166,cy=laneY(n,i);
     scene+=at(seal(i===record.start),origin-64,cy-64,128,128,i===record.start?'pipe-start':'pipe-stop')+
       btn('gear'+i,record.symbols[i]+' wheel',medallion(record.symbols[i]),answerX-size/2,cy-size/2,size,size,'pipe-choice');
   }
   const arrow=svg(path('M8 23L37 50 8 77M53 23L82 50 53 77','none','#8e3856',26)+
     path('M8 23L37 50 8 77M53 23L82 50 53 77','none','#ffcc38',18)+
     path('M8 23L37 50 8 77M53 23L82 50 53 77','none','#fffce6',7));
   scene+=at(arrow,327,y-29,59,59,'pipe-prompt');
   return {scene,ask:'Which symbol is connected?',target:'gear'+active.lane,tip:'Follow the pipe.',focus:'.pipe-start'};
 }
 // Trace only a short arc ahead of the last point. This prevents cutting
 // across intersections, while a lifted finger can resume at the same place.
 const tracks=new WeakMap();
 function track(){
   const board=document.querySelector('#game .pipe-board');
   if(!board)return null;
   if(!tracks.has(board)){
     const curve=board.querySelector('.pipe-route'),length=curve.getTotalLength();
     const steps=Math.ceil(length/6),points=list(steps+1).map(i=>curve.getPointAtLength(i*length/steps));
     tracks.set(board,{board,curve,length,steps,points,head:0,epoch:0,
       group:board.querySelector('.pipe-guide'),inner:board.querySelector('.pipe-light'),
       dot:board.querySelector('.pipe-drop')});
   }
   return tracks.get(board);
 }
 function mark(p,step){
   p.head=step;
   const point=p.points[step],dash=(100*step/p.steps)+' 101';
   p.curve.setAttribute('stroke-dasharray',dash);
   p.inner.setAttribute('stroke-dasharray',dash);
   p.dot.setAttribute('cx',point.x);p.dot.setAttribute('cy',point.y);
   p.group.setAttribute('visibility','visible');
 }
 function hint(record){
   const p=track();
   if(!p||!valid(record?.level,record))return;
   const epoch=++p.epoch;
   const finish=Math.max(p.head,Math.round(p.steps*.73));
   if(data.reduced){mark(p,finish);return}
   const from=p.head,t0=performance.now();
   function glow(t){
     if(p.epoch!==epoch||!p.board.isConnected)return;
     const current=Math.min(finish,from+Math.round(Math.max(0,t-t0)*.081));
     mark(p,current);
     if(current<finish)requestAnimationFrame(glow);
   }
   requestAnimationFrame(glow);
 }
 function coord(p,e){
   const rect=p.board.getBoundingClientRect();
   return [(e.clientX-rect.left)*1600/rect.width,(e.clientY-rect.top)*1000/rect.height];
 }
 let drag=null;
 function nearby(p,i,x,y){const a=p.points[i];return Math.hypot(a.x-x,a.y-y)}
 function touch(e){
   if(!e.isPrimary||e.button!==0||e.target.closest('button')||modal.firstChild)return;
   const p=track();if(!p)return;
   const [x,y]=coord(p,e);
   if(nearby(p,0,x,y)<76)mark(p,0);
   else if(nearby(p,p.head,x,y)>60)return;
   p.epoch++;
   drag={p,id:e.pointerId};
 }
 function move(e){
   if(!drag||drag.id!==e.pointerId)return;
   const p=drag.p;
   if(!p.board.isConnected||modal.firstChild){drag=null;return}
   const [x,y]=coord(p,e);
   let best=p.head,distance=63;
   for(let i=Math.max(p.head-12,0);i<=Math.min(p.steps,p.head+21);i++){
     const d=nearby(p,i,x,y);
     if(d<distance){distance=d;best=i}
   }
   if(best!==p.head)mark(p,best);
 }
 const end=e=>{if(drag?.id===e.pointerId)drag=null};
 document.addEventListener('pointerdown',touch);
 document.addEventListener('pointermove',move);
 document.addEventListener('pointerup',end);
 document.addEventListener('pointercancel',end);
 window.addEventListener('blur',()=>{drag=null});
 function stop(){
   drag=null;
   const active=tracks.get(document.querySelector('#game .pipe-board'));
   if(active)active.epoch++;
 }
 return {deal,valid,view,hint,stop};
})();
