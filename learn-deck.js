'use strict';
// Rebuilding from a seed always gives the same clue, answers and solution.
// Each topic has an illustrated model for the hint and the worked answer.
window.LearnDeck=(()=>{
 const pictures=['star','moon','bell','frost','berry','paw','note'];
 const count=['Count the stars.','Count the moons.','Count the bells.'];
 const listen=['A star.','A moon.','A bell.','A snowflake.'];
 const span=(s,cls='')=>'<span class="ex-piece '+cls+'">'+s+'</span>';
 const pic=i=>span(icon(pictures[i]));
 const digit=n=>span(n,'ex-num');
 const hole=span('?','ex-hole');
 const strip=(s,cls='')=>'<div class="ex-row '+cls+'">'+s+'</div>';
 const arrow=d=>span('<i style="transform:rotate('+d*90+'deg)">➜</i>','ex-arrow');
 const seq=(a,draw=pic)=>strip(a.map(v=>v<0?hole:draw(v)).join(''));
 const grid=(arr,n)=>'<div class="ex-grid" style="--cols:'+n+'">'+arr.join('')+'</div>';
 const range=n=>Array.from({length:n},(_,i)=>i);
 const dots=(n,i=4)=>strip(pic(i).repeat(n),'ex-dots');
 const mark=s=>'<span class="ex-mark">'+s+'</span>';
 const colors=['#f3587a','#4596fa','#31c397','#ffa333'];
 const shape=(color,type)=>span(svg([
   circ(50,50,42,colors[color],'#493577',5),
   rect(10,10,80,80,9,colors[color],'#493577',5),
   path('M50 5L96 90H4Z',colors[color],'#493577',5)
 ][type]));
 const note=i=>span('<i style="background:'+colors[i]+'">'+icon('note')+'</i>','ex-note');
 function make(topic,seed){
   const pick=n=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n);
   function mix(a){
     const z=a.slice();
     for(let i=z.length-1;i>0;i--){const j=pick(i+1);[z[i],z[j]]=[z[j],z[i]]}
     return z;
   }
   const pool=mix(range(7)),[a,b,c]=pool;
   const number=n=>mix(range(9).map(i=>i+1).filter(x=>x!==n&&Math.abs(n-x)<3)).slice(0,2).map(digit);
   function card(ask,board,answer,wrong,model,opt={}){
     const choices=mix([answer,...wrong]);
     return {topic,ask,board,choices,correct:choices.indexOf(answer),model,...opt};
   }
   const math=(ask,board,n,model)=>card(ask,board,digit(n),number(n),model,{help:'Try counting from the left.'});
   const three=(q,board,goal,model)=>card(q,board,pic(goal),pool.filter(x=>x!==goal).slice(0,2).map(pic),model);
   switch(topic){
    case 0:{
      const k=pick(3),n=2+pick(4),other=(k+1+pick(2))%3;
      const pieces=mix([...Array(n).fill(k),...Array(2+pick(2)).fill(other)]);
      const q=math(count[k],seq(pieces),n,seq(Array(n).fill(k))+seq(range(n).map(i=>i+1),digit));
      q.touch=pieces.map(v=>v===k);return q;
    }
    case 1:{
      const row=mix([a,a,a,b]);
      return three('Find the odd one out.',seq(row),b,strip(row.map(i=>i===b?mark(pic(i)):pic(i)).join('')));
    }
    case 2:{
      const from=1+pick(4),numbers=range(5).map(i=>i+from),at=pick(3)+1;
      return math('Which number is missing?',seq(numbers.map((n,i)=>i===at?-1:n),digit),numbers[at],seq(numbers,digit));
    }
    case 3:{
      const have=1+pick(4),n=1+pick(4);
      const q=math('How many more do we need?',strip(pic(a).repeat(have)+span('','ex-space').repeat(n)),n,
        strip(pic(a).repeat(have)+mark(pic(a).repeat(n)))+strip(digit(have)+' + '+digit(n)+' = '+digit(have+n)));
      q.touch=range(n+have).map(i=>i>=have);return q;
    }
    case 4:{
      const more=pick(2),nums=mix([1+pick(2),3+pick(2),5+pick(2)]);
      const best=more?Math.max(...nums):Math.min(...nums);
      const group=n=>dots(n,a);
      return card(more?'Which group has more?':'Which group has fewer?',strip(pic(a)+span(more?'↑':'↓','ex-arrow')),
        group(best),nums.filter(n=>n!==best).map(group),strip(nums.slice().sort((x,y)=>x-y).map(n=>strip(group(n)+digit(n),'ex-set')).join('')));
    }
    case 5:{
      const n=1+pick(4),left=1+pick(4);
      return math('How many are hiding?',strip(pic(a).repeat(left+n))+strip(pic(a).repeat(left)+hole),n,
        strip(pic(a).repeat(left)+mark(pic(a).repeat(n)))+strip(digit(left+n)+' − '+digit(left)+' = '+digit(n)));
    }
    case 6:case 8:case 23:{
      const motif=topic===6?[a,b]:topic===8?(pick(2)?[a,b,c]:[a,a,b]):(pick(2)?[a,b,b,c]:[a,b,c,b]);
      const full=[...motif,...motif],at=topic===6?full.length-1:motif.length+pick(motif.length);
      return three(topic===6?'Which shape comes next?':'Which piece is missing?',seq(full.map((v,i)=>i===at?-1:v)),
        full[at],strip(mark(seq(motif))+mark(seq(motif))));
    }
    case 7:{
      const k=pick(4);
      const q=three('Listen and find the picture.',span(icon('hear'),'ex-listen'),k,pic(k));
      q.clue=listen[k];q.visual=pic(k);
      q.choices=mix([k,...mix(range(4).filter(i=>i!==k)).slice(0,2)]).map(pic);
      q.correct=q.choices.indexOf(pic(k));return q;
    }
    case 9:{
      const x=pick(4),y=pick(3),other=(x+1+pick(3))%4,z=(y+1+pick(2))%3;
      return card('Match the color and the shape.',shape(x,y),shape(x,y),[shape(x,z),shape(other,y)],
        strip(shape(x,y)+' = '+shape(x,y)),{help:'Look at the colors.'});
    }
    case 10:{
      const d=pick(4),dest=[5,7,3,1][d];
      const board=show=>grid(range(9).map(i=>i===dest?pic(2):i===4?(show?arrow(d):pic(5)):span('')),3);
      return card('Which way to the bell?',board(false),arrow(d),[arrow((d+1)%4),arrow((d+3)%4)],board(true));
    }
    case 11:{
      const n=4+pick(5),part=1+pick(n-2),pair=v=>strip(digit(part)+' + '+digit(v-part));
      const q=card('Which two make this number?',strip(digit(n))+dots(n),pair(n),[pair(n-1),pair(n+1)],
        strip(dots(part)+' + '+dots(n-part))+pair(n),{help:'Try these together.'});
      q.touch=Array(n).fill(true);return q;
    }
    case 12:{
      const row=pool.slice(0,4),at=pick(4);
      const q=three('Remember the missing picture.',seq(row.map((v,i)=>i===at?-1:v)),row[at],seq(row));
      q.preview=q.model;return q;
    }
    case 13:case 21:{
      const tune=mix(range(4)).slice(0,3),at=topic===21?1:pick(2)*2;
      const q=card(topic===21?'Find the missing sound.':at?'What came last?':'What came first?',
        seq(tune.map((v,i)=>i===at?-1:v),note),note(tune[at]),tune.filter((_,i)=>i!==at).map(note),
        strip(tune.map((v,i)=>i===at?mark(note(v)):note(v)).join('')),{tune,help:'Watch again.'});
      q.keys=tune.map(v=>q.choices.indexOf(note(v)));return q;
    }
    case 14:{
      const n=4+pick(4),cut=1+pick(n-2);
      const bar=(length,cls='')=>strip(span('',cls+' ex-block').repeat(length),'ex-stick');
      const pair=m=>strip(bar(cut,'coral')+bar(m-cut,'blue'),'ex-pair');
      return card('Build the same length.',bar(n),pair(n),[pair(n-1),pair(n+1)],bar(n)+pair(n),{help:'Try counting from the left.'});
    }
    case 15:case 16:{
      const row=pick(2)?[a,b,c,a]:[a,b,a,c],goal=topic===16?row.slice().reverse():row;
      const wrong=topic===16?[row,[b,c,a,a]]:[[a,c,b,a],[a,b,c,b]];
      const render=v=>topic===16?strip(seq(v),'ex-reflect'):seq(v);
      return card(topic===16?'Find the mirror image.':'Which pattern matches?',strip(seq(row)+(topic===16?'<b class="ex-mirror"></b>'+hole:'')),
        render(goal),wrong.map(render),strip(seq(row)+(topic===16?'<b class="ex-mirror"></b>':' = ')+render(goal)));
    }
    case 17:{
      const d=pick(4),cw=pick(2),end=(d+(cw?1:3))%4;
      const curve=path('M19 16 A65 65 0 0 1 84 81 M70 68 L84 84 L96 68','none','#cb5280',9);
      const turn=span('<i style="transform:rotate('+((d+1)%4)*90+'deg) scaleX('+(cw?1:-1)+')">'+svg(curve)+'</i>','ex-turn');
      return card('Which way will it turn?',strip(arrow(d)+turn+hole),arrow(end),[arrow(d),arrow((end+2)%4)],
        strip(arrow(d)+turn+arrow(end)));
    }
    case 18:{
      const at=pick(9),row=range(9).map(i=>pool[(i%3+Math.floor(i/3))%3]);
      const display=hint=>grid(row.map((v,i)=>i!==at?pic(v):hint?mark(pic(v)):hole),3);
      const q=three('One of each.',display(false),row[at],display(true));q.help='Look at one row at a time.';return q;
    }
    case 19:{
      const bowls=2+pick(2),n=2+pick(3);
      const plates=filled=>strip(('<b class="ex-bowl">'+(filled?pic(4).repeat(n):'?')+'</b>').repeat(bowls));
      const q=math('How many in each bowl?',strip(pic(4).repeat(bowls*n),'ex-small')+plates(false),n,
        plates(true)+strip(Array(bowls).fill(digit(n)).join(' + ')+' = '+digit(n*bowls)));
      q.bowls=bowls;q.touch=Array(n*bowls).fill(true);return q;
    }
    case 20:case 22:{
      // Every option stays in the grid and reaches a distinct destination.
      const x=pick(2)*2,y=1+pick(2)*2,steps=mix([[x,y],[x,(y+2)%4],[y,(x+2)%4]]);
      const ends=steps.map(([u,v])=>4+[1,3,-1,-3][u]+[1,3,-1,-3][v]);
      const walk=row=>seq(row,arrow),targets=mix([1,2,4]);
      const board=show=>grid(range(9).map(i=>{
        if(i===4)return show?arrow(steps[0][0]):pic(5);
        if(show&&i===4+[1,3,-1,-3][steps[0][0]])return arrow(steps[0][1]);
        const j=ends.indexOf(i);
        return j<0?span(''):topic===20?pic(targets[j]):j===0?pic(0):pic(3);
      }),3);
      if(topic===22)return card('Which path reaches the star?',board(false),walk(steps[0]),steps.slice(1).map(walk),board(true));
      return card('Follow the arrows.',strip(board(false)+walk(steps[0])),pic(targets[0]),targets.slice(1).map(pic),board(true));
    }
    default:throw new RangeError('Unknown topic');
   }
 }
 return {make};
})();
