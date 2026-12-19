// Dragon Isle miniatures. All colours, glints and contours are baked into the
// individual SVG so the canvas renderer can cache one Image per species.
'use strict';
window.DrakeArt=(()=>{
 const ink='#39194f',blue='#292065',pine='#154860',ochre='#99422e';
 const paints={
  gold:'fffbb0 ffcd42 eb7826',pearl:'fffefb fff6c9 ffbc75',
  sun:'ffffae ffcb36 ff790c',ember:'ffbb47 ff5e18 f63353',flame:'fffe94 ff922d f13a37',
  ruby:'ff8867 f34149 b81a53',wine:'ff6057 d72842 841938',mauve:'ffb0f9 bb6ae7 7d36b8',
  iris:'eed8ff bba2ff 7777f5',indigo:'9589ff 5041cc 32227d',night:'846cce 493886 291e5d',
  aqua:'d8fffa 61ffff 168dd6',mint:'cdffbe 60f59b 12b8b7',leaf:'5cebb1 04bc8a 197d8f',
  steel:'ffffff 99d4ff 6a7ad5'
 };
 const color=c=>paints[c]?'url(#d-'+c+')':c;
 const style=(f,s,w)=>' fill="'+color(f)+'"'+(s?' stroke="'+s+'" stroke-width="'+w+'"':'');
 const p=(d,f,s,w=2.6)=>'<path d="'+d+'"'+style(f,s,w)+'/>';
 const line=(d,c,w=2)=>p(d,'none',c,w);
 const ellipse=(x,y,rx,ry,c,s,w=2.5)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"'+style(c,s,w)+'/>';
 const dot=(x,y,r,c,s,w)=>ellipse(x,y,r,r,c,s,w);
 const g=(tr,body)=>'<g transform="'+tr+'">'+body+'</g>';
 const mirror=body=>body+g('translate(100 0) scale(-1 1)',body);
 const shine=(x,y,k=1)=>g('translate('+x+' '+y+') scale('+k+')',p('M0-8 Q2-2 6 0Q2 2 0 8Q-2 2-6 0Q-2-2 0-8Z','#ffffe9'));
 function star(x,y,k,fill='gold',edge=ochre){
   return g('translate('+x+' '+y+') scale('+k+')',
    p('M0-10L3-4 10-3 5 2 6 9 0 6-6 9-5 2-10-3-3-4Z',fill,edge,2.2)+
    p('M0-8L0 1-7-2-2-3Z','#fffbc4'));
 }
 function eye(x,y,k=1){
   return g('translate('+x+' '+y+') scale('+k+')',
     ellipse(0,0,7.9,10.2,'#fff',ink,1.8)+ellipse(-.8,.1,6.6,9.4,ink)+
     p('M-6 3Q-1 6 4 2Q4 9-1 8Q-6 8-6 3Z','#9769ff')+
     dot(-2.9,-4.3,3.3,'white')+dot(2.1,.4,1.45,'#fffcd5'));
 }
 function face(x,y,k,cheek='#ff8ba3'){
   return g('translate('+x+' '+y+') scale('+k+')',
     ellipse(-20,8,6,3.1,cheek)+ellipse(20,8,6,3.1,cheek)+
     eye(-12,-2,.96)+eye(12,-2)+
     p('M-5 6Q0 8 5 6Q4 14 0 14Q-4 14-5 6Z',ink,ink,1.5)+
     p('M-3 11Q0 8 3 11Q1 15-3 11Z','#ff7898'));
 }
 function sprite(body){
   const defs=Object.entries(paints).filter(([id])=>body.includes('url(#d-'+id+')')).map(([id,colors])=>
     '<linearGradient id="d-'+id+'" x1="0.2" y1="0" x2="0.52" y2="1">'+
     colors.split(' ').map((rgb,i)=>'<stop offset="'+i/2+'" stop-color="#'+rgb+'"/>').join('')+'</linearGradient>').join('');
   return '<svg xmlns="http://www.w3.org/2000/svg" width="384" height="384" viewBox="0 0 100 100" stroke-linecap="round" stroke-linejoin="round"><defs>'+defs+'</defs>'+body+'</svg>';
 }

 // A dancing spark with a tuft like a shooting star.
 const spark=sprite(
   p('M16 73Q1 61 12 39Q11 50 21 49Q14 35 29 25Q29 36 38 37Q30 20 56 3Q50 21 68 25Q76 27 74 15Q89 25 81 44Q95 36 93 29Q101 53 85 70Q77 88 54 90Z','ember',ink,3.1)+
   p('M17 57Q22 61 27 55Q22 47 29 39L36 47Q45 45 45 33Q54 37 51 27Q76 32 69 48Q81 43 79 36Q89 47 78 63L58 78Z','sun')+
   mirror(ellipse(36,86,9.8,7.7,'ember',ink,2.7))+
   p('M48 24Q50 20 54 24L64 40L85 44Q91 46 86 53L73 66L76 85Q76 91 70 89L50 79L31 89Q24 92 24 85L27 66L13 52Q7 45 17 43L37 40Z','sun',ochre,2.8)+
   p('M47 32L50 27L62 46L79 48L66 58Q51 73 31 66L20 49L40 46Z','#fff7a0')+
   p('M40 41L50 28L45 44L20 47Z','#ffffe2')+
   face(49,56,.92,'#fe7780')+
   mirror(g('rotate(-15 20 69)',ellipse(19,70,8.8,6.7,'flame',ochre,2.5)+line('M14 69L17 67','#fff899',2.5)))+
   shine(28,49,.43)+shine(64,32,.48)+shine(85,76,.81)+
   p('M17 29Q8 27 14 16Q25 25 17 29Z','gold',ochre,2));
 // Indigo night drake with broad scalloped wings and tiny crescent horns.
 const wing=sprite(
   mirror(
     p('M33 49Q16 23 3 34Q10 41 5 49Q16 48 13 61Q24 56 24 69L39 65Z','indigo',blue,2.9)+
     p('M29 52Q18 38 8 37Q13 42 10 46Q18 45 16 56Q24 53 27 63Z','mauve')+
     line('M27 54Q23 48 13 45M29 54L20 54',blue,1.7)
   )+
   p('M57 67Q85 75 90 63Q94 88 64 84Z','indigo',blue,2.8)+
   p('M83 69L88 57L98 61L94 69Z','mauve',blue,2)+
   ellipse(50,71,21,20,'indigo',blue,2.7)+ellipse(50,76,14,13,'iris')+
   mirror(ellipse(36,86,8,7,'night',blue,2.6)+ellipse(33,83,3,2,'#af99ff'))+
   mirror(
     p('M25 40Q14 35 15 7Q37 15 42 30Z','indigo',blue,3)+
     p('M24 33L21 17Q31 22 34 31Z','mauve')+
     p('M31 28Q35 19 34 10Q45 15 45 27Z','gold',blue,2.5)
   )+
   p('M20 47Q19 28 40 24L49 16L55 24Q83 25 81 49L84 54L77 57Q78 71 49 72Q25 72 22 60L16 57L21 54Z','indigo',blue,3)+
   p('M24 47Q29 33 43 40L49 47Q68 27 76 47Q84 68 50 69Q22 67 24 47Z','iris')+
   p('M52 26Q42 26 46 33Q49 38 57 32Q52 44 42 37Q35 27 52 26Z','gold',blue,1.7)+
   face(49,51,.91)+p('M44 57H48L46 61Z M50 57H54L52 61Z','white')+
   mirror(ellipse(31,70,6.3,7.4,'night',blue,2)+line('M28 68L30 66','#a098ff',2))+
   star(50,75,.55)+shine(70,32,.59));

 // A round little guardian in a winged bronze helm, carrying a ruby shield.
 const guard=sprite(
   p('M65 72Q84 78 89 54Q105 85 72 88Z','ruby',ink,2.8)+
   p('M76 75L80 66L85 70L88 60Q89 78 78 80Z','gold')+
   ellipse(47,73,25,19,'wine',ink,3)+
   mirror(ellipse(35,88,12,7.7,'wine',ink,2.9)+p('M26 90L30 85L32 90M33 90L36 85L39 90','pearl'))+
   p('M31 65L62 58L66 80Q47 95 28 80Z','steel',ink,2.2)+
   line('M31 71Q46 82 62 71M32 77Q46 87 60 77','#3c457c',2)+
   p('M33 31L16 22L21 44Q15 42 11 47L18 53Q17 72 44 71Q69 72 78 57L86 46L76 44L81 24L61 30Z','ruby',ink,3)+
   ellipse(43,58,22,11,'pearl')+
   face(44,50,.97,'#ff9691')+
   mirror(p('M27 41Q7 41 5 14Q10 11 23 24L31 14L36 36Z','gold',ink,2.8)+
    p('M11 20L23 31L23 35Q14 31 11 20Z','#fffcbd'))+
   p('M18 43Q15 9 49 10Q79 10 79 46Q67 35 46 35Q25 35 18 43Z','wine',ink,3)+
   p('M27 30Q31 14 47 15Q31 23 33 29Z','ruby')+
   p('M34 14Q49 6 68 18Q64 12 61 10Q72 2 58 3Q40 3 34 14Z','ruby',ink,2.3)+
   p('M19 34Q31 25 48 27Q63 26 77 34L80 46Q62 37 46 37Q27 36 18 44Z','gold',ink,2.3)+
   p('M46 7Q60 14 56 29L47 41L37 29Q34 16 46 7Z','gold',ink,2.4)+
   p('M46 14L52 24L46 33L40 24Z','aqua',blue,1.7)+
   shine(44,21,.47)+
   p('M24 62Q9 55 8 71Q9 82 25 81Q36 77 24 62Z','steel',ink,2.7)+
   line('M11 73L18 73M12 68L18 68',blue,1.6)+
   g('translate(2 3) rotate(9 69 69)',
    p('M68 51Q74 58 88 58Q91 84 68 92Q47 85 48 58Q61 57 68 51Z','gold',ink,2.7)+
    p('M68 58L82 63Q84 77 68 86Q53 77 54 63Z','wine',ochre,2)+
    star(68,71,.92)+shine(82,61,.48)));
 // An emerald star mage with a high soft hat, a floating gem and a tiny cape.
 const mage=sprite(
   p('M43 59Q14 68 9 85Q29 79 47 91L90 90Q91 74 68 57Z','night',blue,2.6)+
   line('M14 82Q23 77 32 78M87 87Q83 76 81 74','#ffd26f',3)+
   ellipse(55,75,20,16,'leaf',pine,2.8)+ellipse(51,78,12,10,'mint')+
   p('M65 74Q90 83 91 54Q105 79 75 89Z','leaf',pine,2.9)+
   mirror(ellipse(36,88,10,7,'leaf',pine,2.6)+ellipse(33,85,3.2,1.7,'#adfacc'))+
   p('M30 39L19 32L21 47L14 46Q20 57 26 58Q33 71 52 71Q74 70 80 56Q88 57 95 40L83 44L87 29L72 35Z','leaf',pine,2.7)+
   p('M26 41L36 46L29 50ZM78 44L86 39L80 51Z','mint')+
   ellipse(52,52,23,16,'mint')+
   face(52,52,.91)+
   p('M35 67Q50 74 69 66L70 77Q53 84 35 77Z','night',ink,2.7)+
   star(53,73,.82)+
   p('M29 30Q39 8 66 6Q86 2 89 18L70 16L77 33Z','indigo',blue,3)+
   p('M36 26Q44 16 62 12L53 23Z','mauve')+
   p('M31 23Q53 25 72 19L76 29Q55 36 27 30Z','gold',ochre,2.1)+
   p('M20 35C22 27 37 31 54 29Q82 21 89 31Q94 41 48 39Q19 43 20 35Z','night',blue,2.6)+
   line('M26 35L43 34','#ad99ff',2.3)+star(88,19,.76)+
   p('M58 14L67 26L58 36L49 27Z','gold',ochre,1.9)+
   p('M58 19L63 26L58 32L53 26Z','mint',pine,1.4)+
   line('M15 51L27 91',ink,8)+line('M15 51L27 91','#f7ab35',4)+
   p('M16 50Q1 50 6 36L16 43L25 30Q35 48 16 50Z','gold',ink,2.5)+
   dot(15,33,10.8,'aqua',pine,2.3)+shine(14,31,.85)+
   ellipse(23,71,8.2,7.4,'leaf',pine,2.5)+ellipse(21,69,4,2.4,'#b2ffc8')+
   ellipse(74,70,7.9,8.3,'leaf',pine,2.5)+
   shine(74,68,.5)+shine(6,61,.75));
 const sprites={spark,wing,guard,mage};
 return {foe:kind=>sprites[kind]||spark};
})();
