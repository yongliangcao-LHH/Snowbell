'use strict';
// A bonus card at the end of each lesson and five-card practice on each map.
// Only the original lesson may award progress. Practice has its own save.
window.Discovery=(()=>{
 const key=saveKey('snowbell/discovery/1');
 const random=()=>Math.floor(Math.random()*4294967296);
 const validSeed=n=>Number.isInteger(n)&&n>=0&&n<4294967296;
 const chapter=i=>Math.floor(i/8);
 const empty=()=>({pending:{},round:{},last:{},review:{},seen:{}});
 let state=empty(),active=null,playback=0;
 try{
   const s=JSON.parse(localStorage.getItem(key));
   if(s){
     for(let i=0;i<24;i++){
       for(const id of ['pending','last','seen'])if(validSeed(s[id]?.[i]))state[id][i]=s[id][i];
       if(s.review?.[i]===true)state.review[i]=true;
     }
     for(let n=0;n<3;n++){
       const r=s.round?.[n];
       if(Array.isArray(r?.list)&&r.list.length===5&&new Set(r.list).size===5&&
          r.list.every(i=>Number.isInteger(i)&&chapter(i)===n)&&Number.isInteger(r.at)&&r.at>=0&&r.at<5&&
          validSeed(r.seed)&&Number.isInteger(r.solved)&&r.solved>=0&&r.solved<=r.at)state.round[n]=r;
     }
   }
 }catch{}
 const save=()=>SnowSave.write(key,state);
 const stop=()=>{playback++;active=null};
 const reset=()=>{stop();state=empty();SnowSave.write(key)};
 function nextSeed(i){
   let seed=random();
   if(i in state.last){
     const last=LearnDeck.make(i,state.last[i]);
     const hash=q=>[q.ask,q.board,q.preview,q.tune,q.clue,q.choices.slice().sort()].join();
     for(let j=0;j<30&&hash(LearnDeck.make(i,seed))===hash(last);j++)seed=(seed+2654435769)>>>0;
   }
   state.last[i]=seed;
   return seed;
 }
 function show(i,seed,done,round){
   timerClear();playback++;
   if(screen==='level')SnowPipes.stop();
   active={i,q:LearnDeck.make(i,seed),done,round,misses:new Set(),attempts:0,taps:[],guided:false,preview:i===12,won:false};
   line=active.q.ask;
   bg(['mill','forest','lake'][chapter(i)]);
   draw();hear();
 }
 function ask(i,done){
   state.pending[i]??=nextSeed(i);save();
   show(i,state.pending[i],done);
 }
 function resume(i,done){
   if(!(i in state.pending))return false;
   ask(i,done);return true;
 }
 function practice(n){
   if(![0,1,2].includes(n))return;
   nav('practice');
   if(!state.round[n]){
     const candidates=Array.from({length:8},(_,j)=>n*8+j);
     const score=i=>(state.seen[i]||0)*.15+Math.random();
     const order=candidates.map(i=>[i,score(i)]).sort((x,y)=>
       Number(!!state.review[y[0]])-Number(!!state.review[x[0]])||x[1]-y[1]).map(x=>x[0]);
     state.round[n]={list:order.slice(0,5),at:0,seed:nextSeed(order[0]),solved:0};
   }
   const r=state.round[n];save();show(r.list[r.at],r.seed,null,r);
 }
 function complete(){
   const {i,done,round:r,won,guided,misses}=active,n=chapter(i);
   stop();
   state.seen[i]=(state.seen[i]||0)+1;
   if(won&&!guided&&!misses.size)delete state.review[i];
   else if(guided||misses.size)state.review[i]=true;
   if(!r){delete state.pending[i];save();done();return}
   if(won)r.solved++;
   if(++r.at<5){r.seed=nextSeed(r.list[r.at]);return practice(n)}
   delete state.round[n];save();timerClear();sfx('win');
   paint(at('',260,142,1080,720,'plaque')+txt('Practice complete!',348,202,904,99,68,'panel-title')+
     at(repeat(5,j=>'<span class="'+(j<r.solved?'':'j-empty')+'">'+icon('star')+'</span>'),428,360,745,132,'j-stars')+
     txt(r.solved+' / 5',600,522,400,81,53,'panel-title')+
     big('j-zone'+n,'Map',575,661,299,112,'map','alt')+big('ex-start'+n,'More',1014,661,337,112,'replay'));
   say(r.solved===5?'Great job!':"Let's practice some more!");
 }
 function draw(){
   const {q,i,round:r,misses,won,preview,guided}=active;
   const muted=data.mute||data.vol.voice===0;
   const help=guided||won;
   const shown=preview?q.preview:help?q.model:q.visual&&muted?q.visual:q.board;
   const top=r?'Practice · '+(r.at+1)+' / 5':'Bonus · '+(i%8+1);
   const label=won?'Great job!':preview?'Look closely':guided?'Together':top;
   const cue=q.clue&&muted?q.clue:q.ask;
   let html=at('',0,0,1600,1000,'ex-veil')+orb('j-zone'+chapter(i),'Map',43,34,98,'map',true)+
     orb('settings','Settings',1458,34,98,'gear')+
     btn('ex-hear','Listen again',icon('hear')+cue,225,32,1150,105,'banner ex-title')+
     actor('princess',171,886,418)+at('',305,204,1209,661,'plaque ex-sheet')+
     txt(label,663,158,493,89,42,'banner ex-label'+(won?' ex-good':''))+
     at(shown,359,254,1101,312,'ex-board'+(help?' ex-worked':''))+
     at('',383,579,1048,4,'ex-divider');
   if(preview)html+=big('ex-hide','Ready',902,654,350,125,'check');
   else q.choices.forEach((v,j)=>{
     const correct=j===q.correct,reveal=won||active.attempts>=2&&guided;
     const cls=correct&&reveal?' ex-right':misses.has(j)?' ex-miss':'';
     html+=btn('ex-pick'+j,'Choice '+(j+1),v+(correct&&won?'<b>'+icon('check')+'</b>':''),
       365+373*j,619,340,197,'ex-choice'+cls);
   });
   if(!won){
     html+=big('ex-skip','Skip',1410,891,208,84,'next','alt');
     if(!preview)html+=big('ex-help','Hint',444,889,238,88,'lamp','alt');
     if(q.preview&&!preview)html+=big('ex-watch','Watch again',900,889,386,88,'replay');
     else if(q.tune||q.clue)html+=big('ex-play','Listen',900,889,336,88,'hear');
   }else html+=big('ex-next','Next',900,882,340,99,'next');
   paint(html);
   if(q.touch&&!help)counting(q);
   if(won)for(const b of game.querySelectorAll('.ex-choice'))b.disabled=true;
 }
 // Counters can be touched in any order. A tapped object is counted only once.
 function counting(q){
   const board=document.querySelector('.ex-board');
   const selector=q.topic===11?'.ex-dots .ex-piece':'.ex-piece';
   const pieces=board.querySelectorAll(selector),plates=board.querySelectorAll('.ex-bowl');
   for(const bowl of plates)bowl.textContent='';
   pieces.forEach((piece,index)=>{
     const button=document.createElement('button');
     button.className='ex-counter';button.dataset.k='ex-count'+index;
     button.setAttribute('aria-label','Count '+(index+1));
     piece.replaceWith(button);button.append(piece);
     const number=active.taps.indexOf(index);
     if(number<0)return;
     button.disabled=true;
     if(q.bowls){
       plates[number%q.bowls].append(piece.cloneNode(true));button.classList.add('ex-moved');
     }else button.insertAdjacentHTML('beforeend','<b>'+(number+1)+'</b>');
   });
 }
 function countItem(index){
   const {q,taps}=active;
   if(!q.touch||taps.includes(index))return;
   if(!q.touch[index]){say(q.ask);return}
   taps.push(index);draw();
   const number=q.bowls?Math.ceil(taps.length/q.bowls):taps.length;
   if(!q.bowls||taps.length%q.bowls===0)say(['','One.','Two.','Three.','Four.','Five.','Six.','Seven.','Eight.','Nine.','Ten.'][number]);
   else sfx('step');
 }
 function playNotes(){
   const {q}=active;
   const turn=++playback;
   q.tune.forEach((v,index)=>later(index*780,()=>{
     if(!active||turn!==playback||modal.firstChild)return;
     audio.chime(v);
     const el=keyEl('ex-pick'+q.keys[index]);
     el?.classList.add('ex-sounding');later(600,()=>el?.classList.remove('ex-sounding'));
   }));
 }
 function hear(){
   if(!active)return;
   const {q,preview,won}=active,turn=++playback;
   say(won?'Great job!':q.clue||q.ask);
   if(!preview&&!won&&q.tune)later(1740,()=>{if(active&&turn===playback)playNotes()});
 }
 function hint(){
   active.guided=true;state.review[active.i]=true;save();
   playback++;draw();say(active.q.help||'Try these together.');
 }
 function act(k){
   if(k.startsWith('ex-start'))return practice(+k.at(-1));
   if(!active)return;
   const {q,won,misses}=active;
   if(k==='ex-hear')return hear();
   if(k==='ex-next'&&won||k==='ex-skip'&&!won)return complete();
   if(won)return;
   if(k.startsWith('ex-count'))return countItem(+k.slice(8));
   if(k==='ex-play')return q.tune?playNotes():hear();
   if(k==='ex-hide'||k==='ex-watch'){
     active.preview=k==='ex-watch';active.guided=false;draw();return;
   }
   if(k==='ex-help')return hint();
   if(!k.startsWith('ex-pick')||active.preview)return;
   const j=+k.at(-1);
   playback++;
   if(j!==q.correct){
     misses.add(j);state.review[active.i]=true;save();sfx('tap');
     if(++active.attempts>=2)return hint();
     draw();say('You can do it!');return;
   }
   active.won=true;draw();sfx('good');say('Great job!');
   sparkle(535+j*373,704,19);
 }
 const button=n=>big('ex-start'+n,'Practice',174,n?301:187,270,92,'lamp','alt ex-start');
 return {act,ask,resume,reset,stop,button,isOpen:()=>!!active,refresh:()=>{if(active){draw();hear()}}};
})();
