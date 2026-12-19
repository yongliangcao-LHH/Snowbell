'use strict';
// All geometry is in a 1600 x 1000 design space. Small glyphs use a 100 unit square.
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const svg=(body,w=100,h=w,extra='')=>`<svg aria-hidden="true" viewBox="0 0 ${w} ${h}" ${extra} xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const g=(tx,s)=>`<g transform="${tx}">${s}</g>`;
const path=(d,col='none',stroke='none',width=0)=>`<path d="${d}" stroke-linecap="round" stroke-linejoin="round" stroke="${stroke}" stroke-width="${width}" fill="${col}"/>`;
const circ=(x,y,r,col,st='none',sw=0)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="${st}" stroke-width="${sw}"/>`;
const elip=(x,y,a,b,col)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${col}"/>`;
const rect=(x,y,w,h,r,fill,st='none',sw=0)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${st}" stroke-width="${sw}"/>`;
const gl=n=>`url(#${n})`;
const grad=(name,colors)=>`<linearGradient id="${name}" x2="0" y2="1">${colors.split(' ').map((c,i,a)=>`<stop offset="${i/(a.length-1)}" stop-color="#${c}"/>`).join('')}</linearGradient>`;
const gradients={
 rim:'fffbe1 ffd875 e88a32',vio:'b997ff 8762d8 623d9d',blue:'90f8ff 37bcec 2870c1',sky:'feffff 89f7ff 4596ed',
 gold:'fff7a2 ffc339 ff851a',yellow:'ffffd7 ffe479 ffab27',ruby:'ff9c90 ee4559 a61a58',ice:'ffffff e2fbff 90deff 5db2f5',
 wood:'ffd798 e8934d aa522a',leaf:'b1ef75 38b681 168168',plum:'ac90ed 7742a9 3d296d',glass:'e7ffff 99ebfa 638eda',bronze:'fabd65 c46b37 773453'
};
document.body.insertAdjacentHTML('beforeend',`<svg style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true"><defs>${Object.entries(gradients).map(a=>grad(...a)).join('')}</defs></svg>`);
const outline=(d)=>path(d,'#fffcf1','#533481',3.5);
const starD='M46 9Q50 -1 55 9L66 32 90 35Q102 36 94 45L75 63 80 88Q81 98 72 93L50 81 28 93Q18 98 20 87L25 63 7 46Q-2 37 10 35L35 32Z';
const star=path(starD,gl('gold'),'#b75c2e',5)+path(starD,'none','#fff5ae',2.1)+path('M49 10L50 53 13 40 38 37Z','#fffab4')+path('M51 54L88 41 71 61 74 85Z','#fff1a266')+circ(33,44,4,'#fff');
const glint=path('M50 0Q55 44 96 50Q55 54 50 100Q44 55 4 50Q44 45 50 0','#fffedd');
const arm='M50 50V7M39 16L50 26 61 16';
const frost=repeat(6,i=>g(`rotate(${i*60} 50 50)`,path(arm,'none','#2373b8',10)))+repeat(6,i=>g(`rotate(${i*60} 50 50)`,path(arm,'none','#b9ffff',5)))+circ(50,50,11,'white','#388cce',3);
const berry=path('M51 30Q64 8 82 10Q82 28 60 30M50 27Q42 3 21 9Q25 30 50 27',gl('leaf'),'#1d7866',4)+path('M51 36L52 14','none','#147764',5)+circ(50,56,36,gl('ruby'),'#9d2953',4)+elip(37,41,10,7,'#fff6e8')+circ(27,54,3,'#ffdaba');
const moon=path('M68 8A44 44 0 1 0 91 74Q56 83 43 52Q33 24 68 8',gl('vio'),'#543b9e',5)+path('M16 55Q10 33 34 19','none','#e1d3ff',5)+g('translate(59 28) scale(.35)',glint.replace('#fffedd','#8a5ace'));
const bell=path('M41 20V14Q41 0 50 3Q60 0 60 15V24','none','#a5502d',8)+circ(50,83,13,gl('gold'),'#ae482b',4)+path('M14 76Q24 62 24 42A26 25 0 1 1 76 42Q76 63 86 76Z',gl('yellow'),'#ae512b',4)+rect(11,70,78,12,6,gl('gold'),'#a8512f',4)+path('M34 48Q34 32 47 29','none','#ffffcf',7)+path('M24 55H76V66H24Z','#fb5261');
const note=path('M38 18L86 7Q92 6 92 13V67C92 87 56 90 57 73Q57 57 81 58V32L43 41V78C42 98 6 101 7 84Q7 68 32 69V25Q32 20 38 18',gl('gold'),'#8e442d',4)+path('M42 24L83 15','none','#fff7c8',5);
const paw=elip(50,64,28,21,'#6456a3')+repeat(4,i=>elip(17+i*22,i===0||i===3?44:26,9,13,'#6456a3'));
const hand=path('M43 90Q35 85 29 72L12 50C5 39 18 32 26 41L36 51V14C37 2 52 2 52 15V38C55 27 66 31 67 39C72 31 82 38 82 45C89 42 95 48 94 58L88 81Q83 94 76 94H48Z','#fff7ed','#663c6e',5)+path('M42 81Q53 88 77 84','none','#ffc69b',5);
const snowcap=(x,y,w)=>g(`translate(${x} ${y}) scale(${w/120})`,path('M0 18Q4 8 20 7Q28 -4 45 3Q64 -6 79 5Q106 -1 120 18Q115 25 103 21Q94 38 82 19Q64 16 53 21Q42 39 33 20Q4 25 0 18',gl('ice'),'#5497d5',1.7)+path('M6 15Q19 4 31 8Q46 -4 58 6Q89 0 110 13Q71 10 6 15','white'));
const glyphs={
 star,moon,bell,frost,note,berry,paw,hand,sparkle:glint,
 play:path('M22 13Q22 4 33 10L88 43Q101 50 88 58L33 91Q22 97 22 86Z','#783054'),
 next:path('M34 14L72 50 34 86','none','#783054',20),
 hear:outline('M8 36H27L52 13V87L27 65H8Z')+path('M65 32Q85 51 65 69M78 18Q108 50 78 82','none','#fff8dc',8),
 mute:outline('M8 36H27L52 13V87L27 65H8Z')+path('M68 37L92 63M68 63L92 37','none','#fff8dc',8),
 home:outline('M6 46L50 6 94 46V54H83V90H58V61H42V90H17V54H6Z'),
 close:path('M22 22L78 78M78 22L22 78','none','#fff',16),
 replay:path('M19 35A35 35 0 1 1 21 72','none','#fff',13)+path('M4 12L47 42 6 54Z','#fff'),
 undo:path('M38 13L5 45 38 75V56Q82 51 88 87Q104 30 38 32Z','#fff'),
 gear:repeat(8,i=>g(`rotate(${i*45} 50 50)`,rect(41,3,18,29,4,'#fff')))+circ(50,50,36,'#fff')+circ(50,50,16,'#754cc1'),
 expand:repeat(4,i=>g(`rotate(${i*90} 50 50)`,path('M12 36V12H37','none','white',11))),
 lamp:rect(36,72,28,19,7,'#fcfcff','#703d90',3)+path('M34 72Q34 65 24 55A33 32 0 1 1 76 55Q65 65 65 72Z',gl('yellow'),'#933d5f',4)+path('M30 36Q33 20 47 20','none','white',7)+path('M50 71V52L41 43M50 52L60 43','none','#f09421',5),
 map:path('M5 20L36 7 65 20 95 7V80L64 93 36 80 5 93Z','#fff2c4','#572e70',5)+path('M36 10L64 22V90L36 78Z','#8dd8cf')+path('M17 66Q38 27 75 52','none','#935189',5).replace('<path','<path stroke-dasharray="4 9"')+path('M68 39L85 56M68 56L85 39','none','#f05354',7),
 lock:path('M28 46V30A22 22 0 0 1 72 30V48','none','#715489',12)+rect(13,40,74,51,12,gl('yellow'),'#986054',4)+circ(50,61,8,'#674477')+rect(46,63,8,15,4,'#674477'),
 check:path('M12 49L37 76 88 23','none','#197768',18)+path('M12 45L37 72 88 19','none','#baffed',9),
 arrow:path('M14 85L78 22M27 71L8 70M32 66L34 89','none','#2479c3',15)+path('M14 85L78 22M27 71L8 70M32 66L34 89','none','#d3fbff',7)+path('M95 6L77 56 45 25Z',gl('ice'),'#376bc3',5)
};
const icon=k=>svg(glyphs[k]||star);
const orbface=(k,blue=false)=>svg(circ(50,53,46,'#493179')+circ(50,50,46,gl('rim'),'#643d80',2)+circ(50,49,40,gl(blue?'blue':'vio'),'white',2)+path('M19 36Q40 -3 81 30Q53 20 19 36','#fff5')+g('translate(21 20) scale(.58)',glyphs[k]||star));
function logo(){
 const title=(t,y,size,len,fill)=>['#2c256a','#5472bb','#342476','#fffce5','none'].map((stroke,i)=>`<text class="letter" x="440" y="${y+[16,12,5,1,0][i]}" fill="${fill}" stroke="${stroke}" stroke-width="${[34,30,27,11,0][i]}" letter-spacing="-2" text-anchor="middle" font-size="${size}" textLength="${len}" lengthAdjust="spacingAndGlyphs">${t}</text>`).join('');
 return svg(title('Snowbell',180,192,810,gl('ice'))+title('Valley',342,197,578,gl('yellow'))+
 snowcap(45,44,116)+snowcap(663,39,130)+snowcap(204,89,81)+snowcap(385,215,99)+
 g('translate(45 233) rotate(-13) scale(.83)',frost)+g('translate(750 214) rotate(10) scale(.86)',frost)+
 g('translate(379 -48) rotate(-8 50 50) scale(1.08)',bell)+
 path('M219 460Q441 405 664 460L636 473 648 505Q435 461 232 505L245 478Z',gl('plum'),'#ffc978',6)+
 `<text x="440" y="478" font-size="37" letter-spacing="3" fill="#fffcd7" text-anchor="middle">THE LOST SONG</text>`,880,540);
}
function lantern(shape,lit=false){
 return svg(path('M97 7V66','none','#703a5e',12)+path('M97 7V66','none','#ffce68',5)+
 circ(97,68,24,'none','#794265',16)+circ(97,68,24,'none','#ffd276',8)+
 path('M14 113H180L164 268H30Z',gl(lit?'yellow':'glass'),'#703b5a',9)+
 path('M27 119L42 252M165 120L152 251','none','#fff8bc',6)+
 path('M4 119L82 73H111L190 119Z',gl('bronze'),'#693357',8)+snowcap(9,65,174)+
 rect(6,110,182,20,10,gl('rim'),'#773c4d',6)+
 rect(17,253,160,29,13,gl('rim'),'#76344b',7)+circ(97,295,13,gl('gold'),'#923d39',5)+
 g('translate(42 133) scale(1.1)',glyphs[shape]),194,320);
}
function snowman(hat){
 return svg(path('M75 217L10 146M33 168L39 145M167 222L239 152M216 175V144','none','#85452a',13)+
 elip(123,294,103,17,'#6555953d')+circ(122,217,81,gl('ice'),'#5896cc',4)+
 path('M148 155Q161 219 218 203L214 167Q182 175 167 143',gl('ruby'),'#a33650',4)+
 rect(55,139,137,38,15,gl('ruby'),'#913753',5)+circ(122,101,62,gl('ice'),'#548dcc',4)+
 circ(102,91,7,'#32395a')+circ(146,91,7,'#32395a')+path('M117 103L175 113 117 119Z','#ff9838','#c0652e',3)+
 path('M98 123Q114 147 136 128','none','#434369',5)+elip(86,113,13,9,'#ffbabc')+
 repeat(3,i=>circ(121,198+i*32,8,'#5a5991'))+
 (hat?g('rotate(-7 115 64)',rect(73,2,101,65,15,gl('plum'),'#49235f',4)+rect(74,36,99,20,3,gl('ruby'))+rect(47,55,147,20,10,gl('vio'),'#3d3465',4)+snowcap(64,-14,107)+g('translate(130 24) scale(.42)',star)):'')
 ,250,315);
}
function plank(n,ghost=false){
 return svg(repeat(n,i=>{
 let x=i*100;
 return rect(x+2,4,96,102,12,ghost?'#13488189':gl('bronze'),ghost?'#e4fcff':'#833f30',4).replace('<rect',ghost?'<rect stroke-dasharray="12 9"':'<rect')+
 (ghost?'':rect(x+2,1,96,91,11,gl('wood'),'#813e30',4)+
 path(`M${x+13} 39q24 -9 46 -2t27 -1M${x+18} 62q25 4 65 -1`,'none','#b45a3299',4)+
 path(`M${x+12} 15h71`,'none','#ffe6a3',4)+circ(x+50,74,6,'#894b36')+circ(x+50,72,4,'#ffcc8e'));
 }),100*n,110);
}
function basket(){
 return svg(path('M34 155Q27 -7 182 12 Q323 4 320 159','none','#8d4634',26)+
 path('M34 155Q27 -7 182 12 Q323 4 320 159','none','#ffbd65',14)+
 path('M16 169Q179 95 342 169L310 295H45Z','#803d33','#743044',9)+
 path('M17 169Q180 199 343 169L318 278Q313 305 287 307H70Q46 307 41 286Z',gl('wood'),'#783a38',7)+
 repeat(7,i=>path(`M${44+i*45} 193L${72+i*36} 301`,'none','#aa502f',7))+
 repeat(3,i=>path(`M${35+5*i} ${214+i*28}q${145-i*5} 15 ${290-10*i} 0`,'none','#ffbb67',11))+
 path('M14 172Q180 193 345 172','none','#873a2e',30)+path('M14 170Q180 192 345 170','none','#ffbf69',18),360,320);
}
function wheel(kind){
 return svg(repeat(10,i=>g(`rotate(${i*36} 100 100)`,rect(85,2,30,40,9,gl('bronze'),'#723840',6)))+
 circ(100,100,80,gl('wood'),'#743c4a',7)+circ(100,100,67,gl('ice'),'#a85643',6)+g('translate(49 49) scale(1.02)',glyphs[kind]),200,200);
}
function pine(){
 return svg(rect(87,260,26,64,10,gl('wood'))+repeat(3,i=>{
 let y=144-i*70,x=7+14*i;
 return path(`M${x} ${y+115}Q${x+50} ${y+60} 100 ${y}Q${194-x} ${y+69} ${200-x} ${y+115}Q100 ${y+143} ${x} ${y+115}`,gl('leaf'),'#147d86',5)+
 path(`M${x+2} ${y+102}Q${x+48} ${y+57} 100 ${y-8}Q${193-x} ${y+60} ${198-x} ${y+102}Q${194-x} ${y+118} 100 ${y+93}Q${x} ${y+121} ${x+2} ${y+102}`,gl('ice'),'#88bcdf',4);
 }),200,335)
}
