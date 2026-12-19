'use strict';
window.SnowNumbers=(()=>{
const numberWords=['Zero.','One.','Two.','Three.','Four.','Five.','Six.','Seven.','Eight.','Nine.','Ten.'];
 const key=saveKey('snowbell/numbers/3');
 let history={},practice=null,current=null;
 const choose=a=>a[Math.floor(Math.random()*a.length)];
 const range=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>i+lo);
 const except=(a,n)=>choose(a.filter(i=>i!==n));
 function shuffle(a){
    let b=a.slice();
    for(let i=b.length-1;i>0;i--){
       const j=Math.floor(Math.random()*(i+1));[b[i],b[j]]=[b[j],b[i]];
    }
    return b;
 }
 function saveSession(){
   SnowSave.write(key,{history,practice});
 }
 const choices=(answer,others,oldSlot)=>{
   const slot=except([0,1,2],oldSlot);
   const list=shuffle(others.filter(x=>x!==answer)).slice(0,2);
   list.splice(slot,0,answer);return list;
 };
 function problem(kind,prev,last){
   // Enumerate the tiny domain first. This guarantees a different result even with repeated random samples.
   const rows=[];
   for(let a=1;a<=10;a++)for(let b=1;b<=10;b++){
      if(kind==='more'||kind==='less'){
         if(a!==b)rows.push([a,b,kind==='more'?Math.max(a,b):Math.min(a,b)]);
      }else if(kind==='minus'){
         if(a>=4&&b<a)rows.push([a,b,a-b]);
      }else if(a+b<=10&&a+b>=4)rows.push([a,b,kind==='gap'?b:a+b]);
   }
   const [a,b,answer]=choose(rows.filter(([a,b,result])=>result!==prev?.answer&&result!==last&&
    (kind!=='gap'||a!==prev?.a)&&!(a===prev?.a&&b===prev?.b)));
   const options=choices(answer,range(Math.max(0,answer-2),Math.min(10,answer+2)),prev?.options?.indexOf(prev.answer));
   return {kind,a,b,answer,options};
 }
 function make(id,modes){
    const prev=history[id]||[],list=[];
    modes.forEach((kind,i)=>list.push(problem(kind,prev[i],list.at(-1)?.answer??prev.at?.(-1)?.answer)));
    history[id]=list;return list;
 }
 // Pick a path through a 3 by 2 grid, then vary the exact touch targets.
 // A step never skips over a cell. Opposite diagonals share a midpoint.
 const trails=[];
 function extendTrail(cells){
    if(cells.length===4){
       if(cells[0]+cells[1]===cells[2]+cells[3])return;
       if(cells.some(i=>i%3===0)&&cells.some(i=>i%3===2))trails.push(cells);
       return;
    }
    for(let i=0;i<6;i++){
       if(cells.includes(i)||cells.length&&Math.abs(i%3-cells.at(-1)%3)>1)continue;
       extendTrail([...cells,i]);
    }
 }
 extendTrail([]);
 const anchor=i=>[598+360*(i%3),355+320*Math.floor(i/3)];
 function trail(old){
    const previous=validStory(3,old)?old.cells:[];
    const cells=choose(trails.filter(path=>path.every((v,i)=>v!==previous[i])));
    const points=cells.map(i=>{
       const [x,y]=anchor(i);
       return [x+Math.floor(Math.random()*87)-43,y+Math.floor(Math.random()*65)-32];
    });
    return {first:except(range(1,7),old.first),cells,points};
 }
 function startClue(first){
    return first===1?'Start with one dot.':'Start with '+numberWords[first].slice(0,-1).toLowerCase()+' dots.';
 }
 function story(n,resumeOldTracks=false){
   const key='story'+n,old=history[key]||{};
   let q={};
   switch(n){
    case 3:
       q=trail(old);
       if(resumeOldTracks)q.first=1;
       break;
    case 4:case 8:{
       const need=except(n===4?[2,3,4]:[3,4,5],old.need);
       q={need,options:choices(need,[1,2,3,4,5],old.options?.indexOf(old.need)),gear:except([0,1,2],old.gear)};
       break;
    }
    case 5:{
       const big=except([3,4,5],old.big),small=choose(range(1,big-1));
       q={big,baskets:shuffle([big,small])};break;
    }
    case 6:
       q={rounds:make('storyMath',['minus','plus','gap'])};break;
    case 7:{
       const symbols=['star','moon','frost'],solution=except(symbols,old.solution);
       const grid=shuffle(symbols.filter(s=>s!==solution));grid.push(solution);
       q={solution,grid,options:choices(solution,symbols,old.options?.indexOf(old.solution)),gear:except([0,1,2],old.gear)};
       break;
    }
    default:return {};
   }
   history[key]=q;saveSession();return q;
 }
 const between=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
 function validRows(rows,count){
   return Array.isArray(rows)&&rows.length===count&&rows.every(q=>{
     if(!q||!between(q.a,1,10)||!between(q.b,1,10)||!between(q.answer,0,10))return false;
     const expected={minus:q.a-q.b,plus:q.a+q.b,gap:q.b,more:Math.max(q.a,q.b),less:Math.min(q.a,q.b)}[q.kind];
     return expected===q.answer&&(q.kind!=='gap'||q.a+q.b<=10)&&
      Array.isArray(q.options)&&q.options.length===3&&new Set(q.options).size===3&&q.options.includes(q.answer)&&q.options.every(i=>between(i,0,10));
   });
 }
 function validStory(n,q){
    if(!q)return false;
    if(n===3){
       return between(q.first,1,7)&&Array.isArray(q.cells)&&q.cells.length===4&&
        trails.some(path=>path.every((cell,i)=>q.cells[i]===cell))&&
        Array.isArray(q.points)&&q.points.length===4&&q.points.every((p,i)=>{
           const [x,y]=anchor(q.cells[i]);
           return Array.isArray(p)&&p.length===2&&between(p[0],x-43,x+43)&&between(p[1],y-32,y+32);
        });
    }
    if(n===6)return validRows(q.rounds,3);
    if(n===5)return between(q.big,3,5)&&Array.isArray(q.baskets)&&q.baskets.length===2&&q.baskets.includes(q.big)&&
      q.baskets.every(x=>between(x,1,q.big))&&q.baskets[0]!==q.baskets[1];
    if(!between(q.gear,0,2)||!Array.isArray(q.options)||new Set(q.options).size!==3||q.options.length!==3)return false;
    if(n===4||n===8)return between(q.need,2,5)&&q.options.includes(q.need)&&q.options.every(i=>between(i,1,5));
    return n===7&&Array.isArray(q.grid)&&q.grid[2]===q.solution&&[q.grid,q.options].every(a=>a.slice().sort().join()==='frost,moon,star');
 }
 try{
   const old=JSON.parse(localStorage.getItem(key));
   if(old?.history&&typeof old.history==='object')history=old.history;
   if(old?.practice&&between(old.practice.step,0,4)&&validRows(old.practice.rows,5))practice=old.practice;
 }catch{}
 function question(q,index,n,counted=0){
    const {kind,a,b,answer,options}=q;
    const smaller=kind==='less',compare=smaller||kind==='more';
    const title={more:'Tap the bigger number.',less:'Tap the smaller number.',plus:'How many in all?',minus:'How many are left?',gap:'Find the missing number.'}[kind];
    let scene=actor('princess',215,935,535)+at('',433,196,1080,478,'pane')+
       at(repeat(n,i=>`<span class="${i<=index?'':'j-empty'}">${icon('star')}</span>`),49,242,336,73,'j-stars');
    const symbol=(k,i,x,y,w=99)=>{
       let html=k==='gap'?svg(circ(50,50,45,'#fff5d9','#bc7c44',5)+`<text x="50" y="72" text-anchor="middle" font-size="66" fill="#543887">?</text>`):icon('berry');
       if(k==='gone')return at(html,x-w/2,y-w/2,w,w,'','opacity:.47')+at(svg(path('M13 13L86 86','none','#704381',10)),x-w/2,y-w/2,w,w);
       if(counted&(1<<i))html+=badge('check',w/2,w/2,w*.72);
       return btn('count'+i,'Count',html,x-w/2,y-w/2,w,w,'remain');
    };
    const group=(v,x,y,dim=96,k='',offset=0,cols=5)=>repeat(v,i=>{
       const row=Math.floor(i/cols),len=Math.min(cols,v-row*cols);
       return symbol(k,offset+i,x+(i%cols-(len-1)/2)*(dim+4),y+(row-(Math.ceil(v/cols)-1)/2)*(dim+6),dim);
    });
    let equation='';
    if(compare){
       for(let [j,val] of [a,b].entries()){
         const x=686+j*575;
         scene+=group(val,x,432,84,'',10*j)+
          btn('answer'+val,''+val,''+val,x-116,735,232,165,'slab','font-size:91px');
       }
       scene+=at('',972,258,5,345,'','border-left:5px dashed #8da5ce')+txt('?',921,375,108,108,76,'banner');
    }else{
       if(kind==='minus'){
         equation=a+' &minus; '+b+' = ?';
         const cols=Math.min(5,a);
         scene+=repeat(a,i=>symbol(i<answer?'':'gone',i,970+(i%cols-(cols-1)/2)*146,391+(Math.floor(i/cols)-(Math.ceil(a/cols)-1)/2)*133,117));
       }else{
         equation=kind==='gap'?a+' + ? = '+(a+b):a+' + '+b+' = ?';
         scene+=group(a,699,399,100,'',0,4)+txt('+',899,321,149,149,102,'')+group(b,1244,399,100,kind==='gap'?'gap':'',a,4);
       }
       scene+=txt(equation,750,561,440,105,63,'banner')+
          options.map((v,i)=>btn('answer'+v,''+v,''+v,594+i*289,747,183,154,'slab','font-size:91px')).join('');
    }
    return {scene,ask:title,target:'answer'+answer,focus:'.remain',tip:'Tap to count.'};
 }
 function count(q,i,mask){
    let group=i<10?1023:1023<<10;
    if(q.kind==='gap')group=i<q.a?(1<<q.a)-1:1023^((1<<q.a)-1);
    const next=mask|(1<<i);
    say(numberWords[(next&group).toString(2).split('1').length-1]);return next;
 }
function open(restart=false){
   nav('numbers');bg('forest');
   if(!practice||restart)practice={rows:make('trail',[choose(['more','less']),'plus','minus','gap',choose(['minus','plus','gap'])]),step:0};
   current={counted:0,hints:0};saveSession();show();
 }
 function show(){
   const i=practice.step,q=practice.rows[i];
   current.view=question(q,i,5,current.counted);
   const {scene,ask}=current.view;
   paint(scene+orb('home','Home',38,31,98)+orb('num-again','New questions',159,31,98,'replay')+
    orb('settings','Settings',1468,31,98,'gear')+orb('num-help','Help',1340,31,98,'lamp')+
    btn('num-hear','Hear again',`<span class="badge">${i+1}</span>${ask}<span class="say">${icon('hear')}</span>`,310,31,974,98,'banner','font-size:47px'));
   if(!current.counted)say(ask);
 }
 function act(k,el){
    if(k==='num-again')return open(true);
    if(!practice)return;
    const q=practice.rows[practice.step],v=current.view;
    if(k==='num-hear')return say(v.ask);
    if(k.startsWith('count')){
      current.counted=count(q,+k.slice(5),current.counted);show();return;
    }
    if(k==='num-help'||(k.startsWith('answer')&&k!==v.target)){
       if(k!=='num-help')wrong(el);
       if(++current.hints>=2)pointTo(v.target);
       else document.querySelectorAll('.remain').forEach(e=>e.classList.add('hint'));
       return say('Tap to count.');
    }
    if(k!==v.target)return;
    sparkle(...centerOf(el));el.classList.add('sel');sfx('good');say(numberWords[q.answer]);
    hold(980,()=>{
      if(++practice.step<5)return open();
      practice=null;saveSession();audio.chime(3);
      paint(actor('princess',337,931,673,'enter')+
       at('',632,170,784,624,'plaque enter')+txt('Great job!',671,240,699,96,75,'panel-title')+
       at(repeat(5,()=>`<span>${icon('star')}</span>`),709,384,634,144,'j-stars')+
       orb('home','Home',776,568,118,'home',true)+big('num-again','Play again',1107,572,364,107,'replay'));
      sparkle(995,451,44,undefined,270);say('Great job!');
    });
 }
 function reset(){history={};practice=null;current=null;saveSession()}
 return {story,validStory,startClue,question,count,open,act,reset,hasPractice:()=>!!practice};
})();
