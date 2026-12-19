'use strict';
// Each sequence owns its own two drawing surfaces. The supplied portraits
// stand between the far and near layers, without deforming the artwork.
window.SnowSummon=(()=>{
  const W=1600,H=1000,TAU=Math.PI*2,IMPACT=5.25,END=6.60;
  const {sin,cos,pow,PI}=Math;
  let active=null;
  const clamp=x=>Math.min(1,Math.max(0,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const ramp=(t,a,b)=>smooth((t-a)/(b-a));
  const fade=(t,a,b,c,d)=>ramp(t,a,b)*(1-ramp(t,c,d));
  const fract=x=>x-Math.floor(x);
  const rand=n=>fract(sin(n*71.653+102.4)*10911.729);
  const dots=Array.from({length:210},(_,i)=>[rand(i),rand(i+1101),rand(i+355),rand(i+620)]);
  const colors=(grad,list)=>{
    list.forEach((color,i)=>grad.addColorStop(i/(list.length-1),color));
    return grad;
  };
  const grad=(c,x,y,X,Y,...palette)=>colors(c.createLinearGradient(x,y,X,Y),palette);
  function glow(c,x,y,r,col,opacity=1,flat=1){
    if(r<1||opacity<=0)return;
    c.save();c.globalAlpha*=clamp(opacity);c.translate(x,y);c.scale(1,flat);
    c.fillStyle=colors(c.createRadialGradient(0,0,0,0,0,r),[col,col+'59',col+'00']);
    c.fillRect(-r,-r,r*2,r*2);c.restore();
  }
  function line(c,color,width){
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function circle(c,x,y,r,color,width=0){
    if(r<=0)return;
    c.beginPath();c.arc(x,y,r,0,TAU);
    if(width)line(c,color,width);else{c.fillStyle=color;c.fill()}
  }
  function poly(c,pts,fill,stroke,w=1.7){
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();
    if(fill){c.fillStyle=fill;c.fill()}
    if(stroke)line(c,stroke,w);
  }
  const gleam=new Path2D('M0 -1Q.081 -.1 .78 0 Q.081 .1 0 1 Q-.081 .1 -.78 0Q-.081 -.1 0 -1');
  function starlet(c,x,y,r,color='#fffdd9',a=0){
    c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);c.fillStyle=color;c.fill(gleam);c.restore();
  }
  function twinkle(c,t,n,h=920){
    for(let i=0;i<n;i++){
      const [a,b,s,k]=dots[i],x=a*W,y=h*b;
      c.globalAlpha=.44+.34*sin(t*(1+k)+a*27);
      if(i%4)circle(c,x,y,s*2.4+1,'#fffdf7');
      else starlet(c,x,y,4+s*15,'#fffade',.24*sin(i+t));
    }
    c.globalAlpha=1;
  }
  function fan(c,x,y,n,r,t,color){
    c.save();c.translate(x,y);c.rotate(t);
    c.fillStyle=colors(c.createRadialGradient(0,0,0,0,0,r),[color+'b0',color+'50',color+'00']);
    for(let i=0;i<n;i++){
      c.rotate(TAU/n);const half=r*(.009+rand(i)*.073);
      c.beginPath();c.moveTo(0,0);c.lineTo(r,-half);c.lineTo(r,half);c.fill();
    }
    c.restore();
  }
  function peak(c,y,h,fill,seed){
    c.beginPath();c.moveTo(0,1000);
    for(let i=0;i<=40;i++)c.lineTo(40*i,y-h*(.45*sin(i*.67+seed)+.18*sin(i*3+seed)+.37*rand(seed+i)));
    c.lineTo(1600,1000);c.fillStyle=fill;c.fill();
  }
  function burst(c,t,x,y,color,reduced){
    const p=ramp(t,4.95,6.28),alpha=fade(t,4.74,5.27,5.36,6.43);
    if(!alpha)return;
    c.save();c.globalAlpha=alpha*(reduced?.38:.88);
    glow(c,x,y,370+p*1220,color,.87);
    glow(c,x,y,285+p*695,'#fffdf2',.84,.56);
    if(!reduced){
      const r=50+Math.sqrt(p)*1420;
      circle(c,x,y,r,color+'80',17);
      circle(c,x,y,r*.92,'#fffbd1bb',4);
      for(const [a,b,s,k] of dots){
        const angle=a*TAU,d=53+p*(645+1130*s);
        starlet(c,x+cos(angle)*d,y+sin(angle)*d,3+22*k,b<.48?color:'#fff',angle-.91);
      }
    }
    c.restore();
  }
  function place(el,dx,dy,k,alpha=1,mirror=false){
    el.style.opacity=clamp(alpha);
    el.style.transform='translate('+dx+'px,'+dy+'px) scale('+(mirror?-k:k)+','+k+')';
  }
  function platform(c,x,y,r,t,accent){
    c.save();c.translate(x,y);c.scale(1,.18);
    glow(c,0,0,r*1.4,accent);
    circle(c,0,0,r,'#ffffffed',7);
    circle(c,0,0,r*.88,accent,18);
    c.rotate(t*.18);
    for(let j=0;j<8;j++){
      c.rotate(PI/4);
      poly(c,[0,-r*1.13,15,-r,0,-r*.92,-15,-r],'#fffed5');
    }
    c.restore();
  }

  // Elsa sends a seed of ice out of her palm. It splits along six axes,
  // freezes the floor, then fans out into a flurry of separate prisms.
  function prism(c,x,y,h,w,angle){
    if(h<1)return;
    c.save();c.translate(x,y);c.rotate(angle);
    const near=-h*.72;
    poly(c,[0,-h,w,near,w*.8,-h*.07,0,0,-w*.83,-h*.08,-w,near],
      grad(c,0,-h,0,0,'#f2ffff','#37d5ff','#2850ce'),'#e3ffff',2);
    poly(c,[0,-h,0,-h*.13,-w,near],'#e1ffffa1');
    poly(c,[0,-h,w,near,0,near*.76,-w,near],'#edffffad');
    poly(c,[w,near,w*.8,-h*.07,0,0,0,near*.76],'#2935c23d');
    poly(c,[-w*.8,near,-w*.3,near*.87,-w*.7,-h*.15],'#efffff9d');
    c.restore();
  }
  function iceSeal(c,x,y,r,a){
    if(r<2)return;
    c.save();c.translate(x,y);c.rotate(a);
    c.scale(r/310,r/310);
    circle(c,0,0,280,'#b3fbff99',3);
    circle(c,0,0,266,'#ffffff8f',1);
    for(let i=0;i<6;i++){
      c.rotate(PI/3);
      prism(c,0,0,327,26,0);
      for(const d of [-1,1]){
        prism(c,0,-132,143,17,d*.85);
        prism(c,0,-184,82,12,d*.85);
        poly(c,[0,-156,d*77,-134,d*100,-57,0,-112],d>0?'#59ddffc8':'#657cf7d9','#ecffff',3);
      }
      c.save();c.rotate(PI/6);prism(c,0,-144,103,18,0);starlet(c,0,-280,29);c.restore();
    }
    circle(c,0,0,70,'#efffffc6');circle(c,0,0,70,'#fff',3);
    glow(c,0,0,124,'#ffffff');starlet(c,0,0,74);c.restore();
  }
  function elsa(o,t,m){
    const {back:b,front:f,hero,gentle}=o;
    const scale=1+(gentle?0:.45*(1-ramp(t,0,1.7)));
    const x=1030,y=420,build=ramp(t,.99,3.77),release=ramp(t,4.7,5.9);
    const lift=812*(scale-1)-10*sin(m*2);
    place(hero,0,lift,scale);
    twinkle(b,m,86,564);platform(b,336,897,297,m,'#6cefff');
    const ax=336+168*scale,ay=910-589*scale+lift;
    // Frost travels on three staggered drafts, all from the same hand.
    for(let j=0;j<3;j++){
      f.save();f.globalAlpha=fade(t,.45,1.5,4.35,5.36);
      f.beginPath();f.moveTo(ax,ay);
      const wobble=sin(m*2.28+j*1.9)*167;
      f.bezierCurveTo(ax+255,ay+wobble,x-210,y-wobble*1.27,x,y);
      line(f,'#60eaff32',23);line(f,'#d8ffffe1',2.2);f.restore();
    }
    glow(f,ax,ay,112,'#85eaff',ramp(t,.2,1));starlet(f,ax,ay,36+6*sin(m*2.1));
    glow(b,x,y,565*build,'#1f3f9e',.93);
    fan(b,x,y,21,620*build+1,m*.084,'#a2ffff');
    f.save();f.globalAlpha=1-ramp(t,5.02,5.8);
    iceSeal(f,x,y,(317+13*sin(m*2))*build*(1+(gentle?0:release*.95)),m*.39);f.restore();
    for(let j=0;j<21;j++){
      const q=rand(j+138),u=rand(j+358),pos=(j+q)*78;
      prism(b,pos,958,((pos<620?89:190)+u*297)*ramp(t,1.48+q*1.66,3.38+q*1.08),20+u*47,(pos-850)*.00033);
      prism(f,pos,1065,(105+u*241)*ramp(t,2.7+q,4+q),28+q*41,(q-.5)*.71);
    }
    for(let i=0;i<(gentle?58:196);i++){
      const [a,k,s,q]=dots[i],phase=fract(k+m*(.046+.077*s));
      const xx=fract(a-.075*m+s*phase*.16)*1780-90;
      const yy=phase*1150-90;
      if(i%9===0)prism(b,xx,yy,36+q*71,6+s*7,m*1.21+i);
      else circle(f,xx,yy,1+s*4.9,'#ebffffcf');
    }
    if(!gentle&&release){
      f.save();f.globalAlpha=1-ramp(t,5.6,6.35);
      for(let i=0;i<54;i++){
        const a=TAU*i/54,d=(164+release*(520+rand(i)*1027));
        prism(f,x+d*cos(a),y+d*sin(a),147*rand(i+15),9+rand(i)*16,a+PI/2);
      }
      f.restore();
    }
    burst(f,t,x,y,'#91f9ff',gentle);
  }

  // Asuka's launch bay: landing lights, targeting iris and three converging
  // beams. The iris and the jet wash follow Unit-02 rather than the pilot.
  function asuka(o,t,m){
    const {back:b,front:f,hero,unit,gentle}=o;
    const land=ramp(t,.72,2.04),charge=ramp(t,1.86,4.41),fire=fade(t,4.29,4.99,5.33,6.19);
    const dx=gentle?0:(land-1)*139-32*fire;
    const dy=gentle?0:-(1-land)*775+sin(PI*ramp(t,1.84,2.35))*32;
    const size=gentle?1:1.27-.27*ramp(t,.55,2.01);
    place(hero,0,0,size);
    place(unit,dx,dy,1,land,true);
    // Illuminated hangar floor and receding runways.
    b.fillStyle=grad(b,0,637,0,1000,'#ffb743','#86255b','#230f36');
    b.fillRect(0,637,1600,363);
    for(let i=-8;i<=8;i++){
      b.beginPath();b.moveTo(997,637);b.lineTo(997+i*320,1000);line(b,'#ffc16c8f',3);
    }
    for(let j=0;j<11;j++){
      const y=637+392*pow(fract(j/11+m*.25),2);
      b.fillStyle='#fff6b281';b.fillRect(0,y,1600,2);
    }
    for(let i=0;i<21;i++){
      const x=i*81,w=77,ht=40+rand(i+4)*251;
      b.fillStyle=i%2?'#422244':'#351b42';b.fillRect(x,637-ht,w,ht);
      b.fillStyle='#ffb73a';b.fillRect(x,635-ht,w,7);
      for(let j=0;j<5;j++)b.fillRect(x+j*14,654-ht,7,4);
    }
    for(let j=0;j<5;j++){
      const d=j*153;
      poly(b,[1114+d,0,1176+d,0,1371+d,574,1307+d,574],'#fff7aa14');
      poly(b,[d-130,0,d-67,0,d+63,196,d,196],'#ff967b3d');
    }
    twinkle(b,m,36,500);platform(b,745,894,439,m,'#ffa35c');
    const x=1086+dx,y=469+dy;
    if(land>0){
      b.save();b.globalAlpha=land;
      fan(b,750,480,19,1010,m*.2,'#ffae62');
      glow(b,752,874,593,'#ff9955',.8,.3);b.restore();
    }
    // A segmented rotating power core, with counter-rotating callipers.
    if(charge>0){
      f.save();f.translate(x,y);f.scale(charge,charge);
      glow(f,0,0,233,'#ef3f16');glow(f,0,0,144,'#ffd765');
      for(let j=0;j<3;j++){
        f.save();f.rotate((j===1?-1:1)*m*(j+1)*.67);
        const r=64+j*47;
        for(let k=0;k<8;k++){
          f.rotate(PI/4);f.beginPath();f.arc(0,0,r,.018,.68);
          line(f,j===1?'#75ffff':'#fff5a1',j===1?9:4);
          if(j===2)poly(f,[r-20,0,r+9,-9,r+9,9],'#fff6ba');
        }
        f.restore();
      }
      circle(f,0,0,59,'#fff7ae');circle(f,0,0,41,'#fff');f.restore();
    }
    for(let j=0;j<(gentle?28:91);j++){
      const [a,s,q,r]=dots[j],progress=fract(a+m*(.23+s*.33));
      const X=progress*1840-220,Y=q*1010-120*progress;
      poly(f,[X,Y,X+23+r*42,Y-11,X+12,Y+5],j%3?'#ffb96f98':'#fff9ada1');
    }
    if(fire>0){
      f.save();f.translate(x,y);f.rotate(-.31);
      const len=gentle?905:905*ramp(t,4.29,4.83);
      for(let j=-1;j<2;j++){
        const w=(j===0?159:42)*fire;
        const yy=j*288,yy2=j*147;
        poly(f,[0,yy2,len,yy-w,len,yy+w],j?'#fff49bcd':'#ff6d29dd');
        poly(f,[0,yy2,len,yy-w*.68,len,yy+w*.68],'#ffef68');
        poly(f,[0,yy2,len,yy-w*.4,len,yy+w*.4],'#fffef8');
      }
      glow(f,12,0,364,'#fff488',fire,.42);f.restore();
    }
    burst(f,t,1322,379,'#ffd875',gentle);
  }

  // Ana grows two vines following the parametric outline of a heart.
  // Unfurling leaves precede the roses, whose petals scatter on the wind.
  const leaf=new Path2D('M0 0 Q-5 -33 51 -10 Q40 24 0 0Z');
  const petal=new Path2D('M0 11 Q-23 6 -16 -10 Q-13 -19 0 -13 Q11 -20 16 -10 Q23 6 0 11Z');
  const hearts=new Path2D('M0 26 C-7 18 -39 -1 -24 -18 Q-15 -30 0 -14 Q14 -30 24 -18 C39 -1 7 18 0 26Z');
  function rose(c,x,y,size,turn,peach){
    if(size<.04)return;
    c.save();c.translate(x,y);c.scale(size,size);c.rotate(turn);
    const petalColor=grad(c,0,-16,0,13,'#fff7d7',peach?'#ffb5a0':'#ff7999',peach?'#ec6751':'#bb1655');
    for(let j=0;j<3;j++){
      const n=7-2*j;
      for(let i=0;i<n;i++){
        c.rotate(TAU/n);c.save();c.translate(0,-20);
        c.fillStyle=petalColor;c.fill(petal);
        c.strokeStyle='#ffe4d5';c.lineWidth=.88;c.stroke(petal);c.restore();
      }
      c.scale(.66,.66);c.rotate(.41);
    }
    circle(c,0,0,16,'#ffe79f');starlet(c,0,0,25);c.restore();
  }
  function rosePath(q,side){
    const a=(1-q)*PI;
    return [800+side*541*pow(sin(a),3),438-31.5*(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a))];
  }
  function ana(o,t,m){
    const {back:b,front:f,hero,gentle}=o;
    const swell=ramp(t,.08,1.6),wind=ramp(t,4.17,5.72);
    place(hero,0,gentle?0:48*(1-swell),gentle?1:.91+swell*.09);
    twinkle(b,m,93,921);
    fan(b,800,479,15,911,m*.09,'#ffed8c');
    glow(b,800,527,540,'#ff6d8a',.8);
    platform(b,800,914,381,m,'#ffc48c');
    const growth=ramp(t,.48,3.46);
    for(let side of [-1,1]){
      b.beginPath();
      for(let i=0;i<=142;i++){
        const [x,y]=rosePath(i*growth/142,side);b.lineTo(x,y);
      }
      line(b,'#ffdc8c64',53);line(b,'#177958',13);line(b,'#d0e57b',4);
      for(let i=0;i<24;i++){
        const u=(i+.5)/24;
        const p=ramp(growth,u-.09,u);
        if(p<=0)continue;
        const [x,y]=rosePath(u,side);
        b.save();b.translate(x,y);b.scale(p,p);b.rotate((i%2?PI:0)-u*4*side);
        b.fillStyle=grad(b,0,-14,18,16,'#cfff8a','#61ce74','#148378');
        b.fill(leaf);b.restore();
        if(i%2===0){
          rose(b,x,y,p*(1.13+.63*rand(i)),i+.09*m,i%4===0);
          starlet(b,x+32,y-32,p*12*(.79+.2*sin(t*2+i)));
        }
      }
      const [gx,gy]=rosePath(growth,side);
      glow(b,gx,gy,95,'#fff79d',fade(t,.6,1,3.4,4.3));
    }
    for(let i=0;i<(gentle?48:144);i++){
      const [a,s,k,r]=dots[i];
      const xx=fract(a+.05*m+.067*sin(m*2+s*17))*1820-110;
      const yy=fract(r+.093*m)*1260-130;
      const c=i%4===0?f:b;
      c.save();c.translate(xx,yy);c.rotate(m*2+17*r);
      c.scale(.16+.75*k,.31+.58*sin(m+i));
      c.fillStyle=i%3?'#fff7dacc':i%2?'#fb5191ec':'#fca2bdee';c.fill(petal);
      c.restore();
    }
    for(let i=0;i<14;i++){
      const [a,k,s]=dots[i];
      rose(f,44+i*118,958+a*51,(1.45+1.55*k)*ramp(t,.26+.7*s,1.84+s),i+.07*m,k>.49);
    }
    const charge=fade(t,2.7,3.92,5.27,5.99);
    if(charge){
      const q=charge*(3+sin(m*3)*.2+wind*1.71);
      f.save();f.translate(800,625);f.scale(q,q);
      glow(f,0,0,55,'#fff4aa');
      f.fillStyle=grad(f,0,-25,0,26,'#ffeacc','#ff8d96','#ed2264');f.fill(hearts);
      f.strokeStyle='#fffdcd';f.lineWidth=2;f.stroke(hearts);starlet(f,-13,-11,9);f.restore();
    }
    if(wind&&!gentle){
      f.save();f.globalAlpha=1-ramp(t,5.4,6.37);
      for(let i=0;i<80;i++){
        const a=i*2.4+.31*m,y=wind*(490+rand(i)*702);
        f.save();f.translate(800+cos(a)*y,625+sin(a)*y);
        const scale=.18+rand(i+413)*.77;f.scale(scale,scale);
        f.fillStyle=i%2?'#fff6c9':'#ff7ca9';f.fill(hearts);f.restore();
      }
      f.restore();
    }
    burst(f,t,800,625,'#ffb7ab',gentle);
  }

  // Saber calls a blade down through the sun. A pair of intersecting
  // arcs continues the sword's motion beyond its tip.
  function sword(c,x,y,r,a){
    if(r<=0)return;
    c.save();c.translate(x,y);c.rotate(a);c.scale(r,r);
    glow(c,0,-267,466,'#fff9b9',.85,.67);
    const metal=grad(c,-51,0,51,0,'#ffcd77','#fefce4','#fff5ae','#7fb8f1','#fafaff');
    const gilt=grad(c,0,-82,0,70,'#fffcca','#ffd24f','#cc5e11','#ffe993');
    poly(c,[-39,0,-52,-383,0,-556,52,-383,39,0],metal,'#ffed6f',11);
    poly(c,[0,-533,38,-382,0,-37,-38,-382],'#fffff5cc');
    poly(c,[0,-479,9,-334,0,-58,-9,-334],'#ffc035');
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      poly(c,[10,9,94,-17,171,-84,134,5,88,39,9,48],gilt,'#8f421b',5);
      poly(c,[30,13,89,-2,152,-59,108,4,65,26],'#fffab5');
      poly(c,[7,-8,72,-76,58,-17,18,18],'#ffcd45','#fffdb8',3);
      c.restore();
    }
    poly(c,[-18,30,18,30,17,175,-17,175],'#313a95','#ffd962',7);
    for(let j=0;j<6;j++){
      c.beginPath();c.moveTo(-14,51+j*19);c.lineTo(14,64+j*19);line(c,'#fbd77f',5);
    }
    poly(c,[0,139,32,175,0,218,-32,175],gilt,'#fff6ad',4);
    poly(c,[0,-65,66,5,0,77,-66,5],gilt,'#fff6ad',4);
    poly(c,[0,-35,34,4,0,46,-34,4],grad(c,0,-32,0,44,'#d5ffff','#47cfff','#3e2f9e'),'#7e4414',4);
    starlet(c,-10,-13,17);starlet(c,0,-511,47);c.restore();
  }
  function saber(o,t,m){
    const {back:b,front:f,hero,gentle}=o;
    const rise=ramp(t,.1,1.76),charge=ramp(t,1.35,3.53),slash=ramp(t,4.27,5.26);
    const cx=568,cy=407+75*(1-rise);
    place(hero,gentle?0:(1-rise)*116,0,gentle?1:1.12-.12*rise);
    glow(b,cx,cy,635,'#ffbb46');fan(b,cx,cy,25,1286,m*.08,'#ffe998');
    circle(b,cx,cy,222,'#fff9d5');circle(b,cx,cy,237,'#fff0a4',5);
    circle(b,cx,cy,278,'#fff1aeba',3);
    b.save();b.translate(cx,cy);b.rotate(m*.081);
    for(let i=0;i<32;i++){
      b.rotate(TAU/32);
      poly(b,[0,-239,21,-271,0,i%2===0?-380:-309,-21,-271],'#ffdf65c2','#fffaae',3);
      starlet(b,0,-278,15);
    }
    b.restore();
    peak(b,682,140,'#b554649d',37);
    peak(b,811,121,'#663a72af',15);
    peak(b,928,106,'#482855f7',76);
    twinkle(b,m,100);platform(b,1200,907,332,m,'#ffe479');
    for(let j=0;j<(gentle?2:6);j++){
      const x=rand(j+92)*1640,w=17+rand(j)*46;
      poly(b,[x-w,0,x+w,0,x-411+w*1.2,1000,x-411-w*2,1000],'#fffacf24');
    }
    const turn=gentle?0:-.59*ramp(t,3.52,4.23)+2.20*slash;
    f.save();f.globalAlpha=fade(t,1.03,2.39,5.18,5.71);
    sword(f,cx+(gentle?0:78*slash),655+(gentle?0:142*(1-charge)),.8+.24*charge,turn);
    f.restore();
    if(t>4.27){
      f.save();f.globalAlpha=fade(t,4.27,4.86,5.29,6.04);
      for(let j=0;j<3;j++){
        f.beginPath();f.arc(cx+39,655,493+j*47,-PI*.72,-PI*.69+2.45*(gentle?1:slash));
        line(f,'#ffb22067',89);line(f,'#fff684de',42);line(f,'#fffde5',12);
      }
      f.restore();
    }
    for(let i=0;i<(gentle?29:89);i++){
      const [a,k,s]=dots[i],x=a*1650,y=1100-fract(k+m*(s*.13+.06))*1200;
      const c=i%3?b:f;
      c.save();c.translate(x,y);c.rotate(a*2+m*.43);const s2=.36+s;
      c.scale(s2,s2);poly(c,[0,-25,7,0,0,28,-7,0],i%2?'#fff5aaa6':'#fffce1e6');c.restore();
    }
    burst(f,t,867,440,'#ffe064',gentle);
  }

  // Lan draws the moon up from its reflection. Each blade runs along
  // its own elliptic path with the trail sampled behind the moving tip.
  function crescent(c,x,y,r,a,flip){
    if(r<1)return;
    c.save();c.translate(x,y);c.rotate(a);c.scale(r/74,(flip?-1:1)*r/74);
    glow(c,0,0,123,'#84eaff',.79);
    c.beginPath();c.moveTo(48,-65);c.bezierCurveTo(-34,-39,-36,45,53,69);
    c.bezierCurveTo(-71,108,-96,-93,48,-65);c.closePath();
    c.fillStyle=grad(c,-59,-68,35,48,'#d9ffff','#45efff','#717bff','#e8c4ff');c.fill();
    line(c,'#ffffff',3);starlet(c,-36,-31,24);c.restore();
  }
  function lan(o,t,m){
    const {back:b,front:f,hero,gentle}=o;
    const rise=ramp(t,.05,1.97),full=ramp(t,1.49,3.75),rush=ramp(t,4.39,5.58);
    const x=506,y=gentle?348:348+392*(1-rise);
    place(hero,gentle?0:162*(1-rise),-11*sin(m*2.4),1);
    twinkle(b,m,128,640);
    glow(b,x,y,492,'#8bc1ff');
    circle(b,x,y,242,grad(b,0,y-242,0,y+242,'#fffad4','#ffe6f4','#e6d7ff'));
    for(let i=0;i<19;i++){
      const [a,k,s]=dots[i],r=169*s;
      circle(b,x+r*sin(a*TAU),y+r*cos(a*TAU),21+44*k,'#b6adff31');
    }
    circle(b,x,y,261,'#e0feffaf',3);circle(b,x,y,272,'#e0eeffaa',1.5);
    peak(b,606,126,'#5154a4',101);
    peak(b,646,79,'#333477',73);
    // Distant violet mist and a long rippling column of reflected light.
    b.fillStyle=grad(b,0,650,0,1000,'#7bd7f4','#414eb0','#211858');b.fillRect(0,650,W,350);
    glow(b,x,732,340,'#f8e0ff',.72,.73);
    for(let i=0;i<125;i++){
      const [a,k,s]=dots[i];const yy=k*345;
      const xx=i%2?a*W:x+sin(m*1.4+i)*98+(a-.5)*318;
      b.fillStyle=Math.abs(xx-x)<174?'#fff3fd8c':'#62dbff74';
      b.fillRect(xx,654+yy,32+s*110+28*cos(m+i),1+4*k);
    }
    platform(b,1218,891,328,m,'#8bebff');
    for(let j=0;j<4;j++){
      const side=j%2?-1:1;
      const phase=(gentle?.25:m*.32+m*m*.035)+j/4;
      const radius=full*(245+52*(j%2))+rush*(gentle?32:734);
      function orbit(delay){
        const a=TAU*(phase-delay);
        return [x+radius*cos(a),y+radius*sin(a)*.79*side+53*cos(a)*side];
      }
      if(radius>1){
        f.save();f.globalAlpha=fade(t,1.6,2.53,5.4,6.23);
        f.beginPath();for(let i=0;i<=36;i++)f.lineTo(...orbit((36-i)/300));
        line(f,'#76efff36',31);line(f,'#a59bff94',16);line(f,'#efffffde',4);
        crescent(f,...orbit(0),full*(64+19*(j%2)),TAU*phase*side-1.7,j%2);f.restore();
      }
    }
    for(let j=0;j<4;j++){
      const y0=843+j*47,amplitude=(28+full*24+rush*(gentle?20:132))*(1-j*.15);
      f.beginPath();f.moveTo(-40,1140);
      for(let i=0;i<=90;i++){
        const xx=i*19-50;
        f.lineTo(xx,y0+amplitude*(sin(xx*.006+m*1.75+j)+.33*sin(xx*.014-m*1.74+j)));
      }
      f.lineTo(1670,1120);f.closePath();
      f.fillStyle=grad(f,0,y0-amplitude,0,y0+145,'#95f6fbb0','#4f7beebe','#30257999');
      f.fill();line(f,j%2?'#acf8fcdd':'#e0ceff',4);
    }
    for(let i=0;i<(gentle?28:73);i++){
      const [a,s,k]=dots[i];
      const xx=a*1630+43*sin(m+k*42),yy=1052-fract(s+m*(.08+.16*k))*517;
      circle(f,xx,yy,k*7+2,'#a7e8ffb0');
      if(k>.65)starlet(f,xx,yy,17*k);
    }
    burst(f,t,x,y,'#a9dfff',gentle);
  }

  const scenes={
    elsa:{title:'Frost Burst',line:'Frost burst!',pos:[336,910,840],left:1030,
      tint:'#8af7ff',edge:'#263c93',draw:elsa,
      cues:[[.25,'sparkle'],[.7,'say'],[1.8,'freeze'],[3,'note'],[4.42,'cast'],[5.24,'win']]},
    asuka:{title:'Unit-02',line:'Unit zero two, fire!',pos:[298,953,710],left:1110,
      tint:'#ff8b32',edge:'#862035',draw:asuka,
      cues:[[.04,'entrance'],[1.24,'summon'],[1.99,'bridge'],[2.32,'say'],[4.26,'cast'],[5.23,'save']]},
    ana:{title:'Rose Storm',line:'Rose storm!',pos:[800,934,793],left:800,
      tint:'#ffb0c9',edge:'#9b2656',draw:ana,
      cues:[[.25,'heart'],[.9,'say'],[1.84,0],[2.22,1],[2.6,2],[3.05,3],[4.26,'sparkle'],[5.2,'win']]},
    saber:{title:'Sunburst',line:'Sunburst!',pos:[1200,922,804],left:862,
      tint:'#ffdc6f',edge:'#7e3a2d',draw:saber,
      cues:[[.25,'note'],[1.11,'say'],[1.94,'upgrade'],[3.63,'summon'],[4.4,'cast'],[5.2,'save']]},
    lan:{title:'Moon Dance',line:'Moon dance!',pos:[1218,915,809],left:506,
      tint:'#baabff',edge:'#38217c',draw:lan,
      cues:[[.12,'sparkle'],[.72,'say'],[1.84,'cast'],[2.71,2],[3.46,3],[4.44,'freeze'],[5.2,'win']]}
  };

  function surface(layer){
    const el=document.createElement('canvas');
    el.width=W;el.height=H;layer.append(el);
    const c=el.getContext('2d');
    c.lineCap='round';c.lineJoin='round';return c;
  }
  function render(o){
    const {layer,scene,elapsed:t,back,front,gentle,title}=o;
    const m=gentle?t*.11:t;
    layer.style.opacity=fade(t,0,.35,5.71,END);
    title.style.opacity=fade(t,.31,.81,3.53,4.26);
    if(!gentle)title.style.transform='translateY('+(31*(1-ramp(t,.31,.92)))+'px)';
    back.clearRect(0,0,W,H);front.clearRect(0,0,W,H);
    scene.draw(o,t,m);
    while(o.next<scene.cues.length&&t>=scene.cues[o.next][0]){
      const cue=scene.cues[o.next++][1];
      if(cue==='say')say(scene.line);
      else if(cue==='entrance')audio.entrance();
      else if(typeof cue==='number')audio.chime(cue);
      else sfx(cue);
    }
  }
  function blockKey(e){
    if(active?.skip&&(e.key==='Escape'||e.key==='Enter'||e.key===' ')){
      e.preventDefault();e.stopPropagation();active.skip();return;
    }
    if(['Escape',' ','Enter','Tab'].includes(e.key)){
      e.preventDefault();e.stopPropagation();
    }
  }
  function interrupt(e){e.stopPropagation()}
  function visibility(){
    const o=active;if(!o)return;
    cancelAnimationFrame(o.frame);
    o.last=null;
    if(!document.hidden)o.frame=requestAnimationFrame(o.tick);
  }
  function clean(o){
    cancelAnimationFrame(o.frame);
    document.removeEventListener('visibilitychange',visibility);
    document.removeEventListener('keydown',blockKey,true);
    o.layer.remove();SnowMusic.feature(null);
    if(!o.inert)game.inert=false;
    active=null;
  }
  function stop(){
    if(!active)return;
    clean(active);
    audio.stopVoice();
  }
  function play(id,onImpact,onFinish,onSkip){
    if(active||!Object.hasOwn(scenes,id))return false;
    const scene=scenes[id];
    const layer=document.createElement('div');
    layer.className='snow-summon su-'+id;
    layer.setAttribute('role','status');
    layer.setAttribute('aria-label',Team.name(id)+' — '+scene.title);
    layer.style.cssText='opacity:0;--s-tint:'+scene.tint+';--s-edge:'+scene.edge+';--s-left:'+scene.left+'px';
    layer.innerHTML='<div class="su-sky"></div>';
    const back=surface(layer);
    if(id==='asuka')layer.insertAdjacentHTML('beforeend',actor('mech',745,904,825,'su-unit'));
    layer.insertAdjacentHTML('beforeend',Team.actor(id,...scene.pos,'su-person'));
    const front=surface(layer);
    layer.insertAdjacentHTML('beforeend','<div class="su-frame"></div><div class="su-title"><i>'+
      Team.name(id)+'</i><b>'+scene.title+'</b></div>');
    const o={layer,scene,back,front,hero:layer.querySelector('.su-person'),unit:layer.querySelector('.su-unit'),
      title:layer.querySelector('.su-title'),inert:game.inert,gentle:!!data.reduced,frame:0,
      elapsed:0,last:null,next:0,hit:false};
    if(onSkip){
      const button=document.createElement('button');
      button.type='button';button.className='su-skip';button.textContent='Skip »';
      o.skip=()=>{if(active===o){stop();onSkip()}};
      button.addEventListener('click',o.skip);layer.append(button);
    }
    o.tick=now=>{
      if(o!==active||document.hidden)return;
      if(o.last!==null)o.elapsed+=Math.max(0,now-o.last)*.001;
      o.last=now;
      render(o);
      if(!o.hit&&o.elapsed>=IMPACT){
        o.hit=true;
        onImpact?.();
        if(active!==o)return;
      }
      if(o.elapsed>=END){
        clean(o);onFinish?.();return;
      }
      o.frame=requestAnimationFrame(o.tick);
    };
    for(const event of ['click','pointerdown','pointermove','pointerup','pointercancel']){
      layer.addEventListener(event,interrupt);
    }
    active=o;
    SnowMusic.feature(id);
    audio.stopVoice();
    document.addEventListener('keydown',blockKey,true);
    document.addEventListener('visibilitychange',visibility);
    game.inert=true;
    world.append(layer);
    visibility();
    return true;
  }
  return {play,stop};
})();
