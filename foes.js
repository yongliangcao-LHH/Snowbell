// The flying weather sprites and three ice towers of Snowbell Valley.
// Every drawing is self-contained, including its paint servers.
'use strict';
window.FrostArt = (() => {
  const palette = {
    lilac: 'fff3ff e2bfff b382ee 8952ce',
    night: 'bc98ff 884bdd 572bb4 351b79',
    iris: '251444 413582 496aee',
    plum: 'b376f2 673abe 47228c',
    wing: 'ffffff ecfaff ade7ff 699ee8',
    cloud: 'eeffff 9be4ff 61baff 557cde',
    metal: 'a4eaff 5cb3fc 4076de 34479e',
    silver: 'ffffff c9f6ff 98b7e3 6f80c7',
    sun: 'fffac3 ffe768 ffc336 ff871e',
    amber: 'ffcc4f ff8224 d74b29',
    cream: 'ffffff fffbe1 ffdba2',
    gold: 'fff4a9 ffcb43 ff9a24 e16231',
    blue: '82f5ff 36b1ff 3e6dd7 4d41aa',
    ice: 'ffffff b6faff 38d7ff 4675e9',
    teal: 'c3fff4 37ebda 19b3cf 2d79ae',
    mist: 'ffffff acfffd 28c9ea 4484da',
    pink: 'fff1f7 ff92dd ff388e c12c93',
    ruby: 'ff90c5 f54378 b52374',
    button: '25b6d1 22dad7 4cefd9'
  };
  const ink = '#4b237e', navy = '#253677', rust = '#9b4625';
  const url = name => 'url(#faUID-' + name + ')';
  const fill = (color, line, width) =>
    'fill="' + (palette[color] ? url(color) : color) + '"' +
    (line ? ' stroke="' + line + '" stroke-width="' + width + '"' : '');
  const p = (d, color, line, width=3) => '<path d="' + d + '" ' + fill(color,line,width) + '/>';
  const s = (d, line, width=2.5) => p(d,'none',line,width);
  const e = (x,y,rx,ry,color,line,width=3) =>
    '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" ' + fill(color,line,width) + '/>';
  const c = (x,y,r,color,line,width) => e(x,y,r,r,color,line,width);
  const group = (tr,art) => '<g transform="' + tr + '">' + art + '</g>';
  const moving = (name,art) => '<g class="sbfa-' + name + '">' + art + '</g>';
  const pair = art => art + group('translate(100 0) scale(-1 1)',art);
  const burst = (n,cx,cy,art) => Array.from({length:n}, (_,i) =>
    group('rotate(' + (360*i/n) + ' ' + cx + ' ' + cy + ')',art)).join('');
  const shine = (x,y,r,color='#fff') => group('translate(' + x + ' ' + y + ') scale(' + r/10 + ')',
    p('M0-10Q1-1 8 0Q1 1 0 10Q-1 1-8 0Q-1-1 0-10Z',color));
  const glint = (x,y,r) => moving('gleam',shine(x,y,r));
  const shadow = e(50,89,39,7,'#31216f35');

  // Build the paths just once. Instance-specific IDs make repeated inline
  // sprites independent, even after removing one of them mid-wave.
  let serial = 0;
  function template(art) {
    const defs = Object.keys(palette).filter(k => art.includes(url(k))).map(k => {
      const stops = palette[k].split(' ').map((h,i,a) =>
        '<stop offset="' + (i/(a.length-1)).toFixed(3) + '" stop-color="#' + h + '"/>').join('');
      return '<linearGradient id="faUID-' + k + '" x2="0" y2="1">' + stops + '</linearGradient>';
    }).join('');
    const markup = '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" ' +
      'aria-hidden="true" stroke-linejoin="round" stroke-linecap="round"><defs>' +
      defs + '</defs>' + art + '</svg>';
    return () => markup.replaceAll('faUID-', 'fa' + (++serial) + '-');
  }

  // A leftward gaze, blue catchlights and two tiny cheek strokes.
  function eye(x,y,scale=1,light=false) {
    return group('translate(' + x + ' ' + y + ') scale(' + scale + ')',
      e(0,0,6.6,9.3,light?'#c1faff':'#fff','#311e62',1.8) +
      e(-1.4,0,5.4,8,'iris') +
      p('M-6 2Q-1 7 3 3Q1 12-5 6Z',light?'#61f5ff':'#8ca8ff') +
      s('M-7-3Q-5-13 4-8L7-10','#331952',2.4) +
      c(-3.1,-4,2.65,'#fff') + c(1,1,1.35,'#fff'));
  }
  function blush(x,y) {
    return e(x,y,6,3.3,'#ff689e99') +
      s('M'+(x-2)+' '+(y+1)+'l1-2m2 2 1-2','#ffe1eb',1.05);
  }
  const smile = p('M30 63Q35 65 40 62Q39 70 35 70Q31 70 30 63Z','#953460','#521c64',1.8) +
    p('M32 66Q35 64 38 66Q35 72 32 66','#ff9cab');

  const puff = template(shadow + moving('float',
    p('M32 47Q16 23 7 27Q4 30 10 39Q1 37 6 47Q10 54 19 57Z','wing','#65459c') +
    p('M19 43C10 31 24 19 35 26C48 8 71 18 71 35Q88 35 88 52Q98 72 77 75' +
      'Q70 86 52 81Q32 94 23 78Q5 80 9 64Q-1 49 19 43Z','lilac',ink,3.5) +
    p('M10 62Q17 72 26 68Q30 80 43 77Q53 74 54 67Q62 76 74 67L81 68Q76 81 53 79Q34 91 24 76Q9 79 10 62','#7841c959') +
    s('M20 42Q15 29 29 29M34 30Q44 15 58 23M10 53Q12 47 18 47','#fff7ff',3.6) +
    s('M49 34C39 37 39 25 50 26Q61 28 57 38','#a867d2',2.3) +
    s('M49 32Q43 33 45 29','#fff',2) +
    eye(22,54,.87) + eye(48,53,1.08) + blush(14,64) + blush(56,64) + smile +
    moving('wing',p('M63 51C71 45 75 34 89 28Q98 24 96 34Q95 39 90 44' +
      'Q99 42 96 50Q94 56 86 59Q95 62 85 68Q72 73 64 65Q59 60 63 51Z','wing','#61429f',2.9) +
      s('M70 56Q84 50 90 43M73 62Q81 62 86 58','#8e9de8',2.3) +
      s('M69 51Q84 34 90 33','#fff',3.3)) + shine(69,39,6)));

  const dash = template(shadow + moving('zip',
    // A flash-shaped tail and the far wing peek out behind the downy body.
    p('M59 60L83 46L79 56L96 50L76 73L78 64L61 71Z','sun',rust,3.1) +
    p('M28 44C9 26 10 18 14 18Q19 16 34 30Q32 21 39 23L57 44Z','amber',rust) +
    p('M14 49Q11 33 29 27L26 18Q24 12 38 23Q50 10 57 16L47 27C67 29 70 48 73 62' +
      'Q83 80 57 79Q30 91 16 71Q9 64 14 49Z','sun',rust,3.4) +
    p('M16 58Q23 49 36 59Q52 48 70 68Q78 76 57 77Q31 88 17 70Q14 65 16 58Z','cream') +
    s('M20 40Q24 31 34 31M40 26L49 19','#fffad2',3.5) +
    p('M16 50Q8 51 3 57L18 61Q23 54 16 50Z','amber','#a03f2a',2.7) +
    s('M7 57L16 56','#bd4d22',1.6) +
    eye(30,47,1.18) + blush(39,57) +
    p('M32 78Q44 76 44 81Q42 87 38 83Q32 87 32 78ZM47 78Q58 74 59 80Q59 85 53 83Q46 86 47 78Z','amber',rust,2.2) +
    moving('flap',
      p('M47 55Q46 47 61 40Q69 36 84 18Q92 10 92 24Q92 33 84 39Q94 36 92 45' +
        'Q90 51 79 54Q88 58 77 64Q52 75 47 55Z','sun',rust,3) +
      p('M50 56L73 35L68 47L83 41L59 63L64 51Z','#fff8c4') +
      s('M59 45Q81 31 87 21','#fff9d6',2.7)) +
    p('M49 64Q52 56 60 60Q67 54 71 62Q83 60 80 69Q91 72 81 77L63 76Q54 80 50 73Q41 73 49 64Z','cream','#bf6639',2.1) +
    shine(48,34,5)));

  const shell = template(shadow + moving('bounce',
    p('M12 55Q2 43 16 37Q27 21 55 29Q79 27 87 53Q101 66 86 75Q83 90 62 83' +
      'Q46 96 33 83Q15 90 12 76Q-1 69 12 55Z','cloud',navy,3.6) +
    p('M8 68Q16 76 25 71Q28 82 40 80Q51 80 55 73Q68 80 74 69Q85 74 91 66' +
      'Q91 73 83 75Q80 87 61 80Q44 93 34 80Q14 87 13 73Z','#435cbd65') +
    eye(23,60,.84) + eye(48,59,1.01) + blush(15,70) + blush(56,69) +
    s('M30 70Q33 73 36 69Q39 72 42 68','#313366',2.3) +
    // Dome, visor, a central silver ridge and a winged brass ear piece.
    p('M12 44Q10 18 36 14C61 5 84 23 84 46L75 61L67 44Q36 40 12 47Z','metal',navy,3.5) +
    p('M56 15Q80 23 81 46L75 53L66 44Q71 26 56 15Z','#414db6') +
    s('M19 32Q22 22 34 20M55 21Q63 23 65 29','#d0f7ff',3.6) +
    p('M27 43Q27 20 39 12Q44 9 50 13Q39 26 40 43Z','silver',navy,2.6) +
    p('M8 43Q36 33 68 40L71 52Q38 44 9 52Q3 50 8 43Z','metal',navy,3.2) +
    s('M11 45Q31 38 57 41','#bbfaff',2.3) +
    p('M35 33L44 42L35 52L26 42Z','gold','#433574',2.3) +
    p('M35 36L35 44L30 42Z','#fffac1') +
    p('M66 46Q77 44 87 28Q95 14 96 29Q97 36 90 41Q98 41 90 50L76 58Z','wing',navy,2.6) +
    c(73,53,13,'gold',navy,3.1) + c(73,53,8,'metal',navy,2.1) +
    e(71,50,3,2.4,'white') + glint(56,26,7)));

  const boss = template(shadow + moving('float',
    p('M17 50C10 35 28 26 41 32Q57 15 73 34Q89 34 86 49C103 52 98 76 86 75' +
      'Q83 90 66 84Q52 96 37 85C24 94 10 83 14 75Q2 75 4 62Q3 51 17 50Z','night','#38155c',3.7) +
    p('M6 65Q12 74 22 69Q28 81 40 75Q58 86 63 71Q80 78 85 62L95 58Q96 75 84 73' +
      'Q81 88 65 81Q52 93 37 82Q22 91 15 73Q8 73 6 65Z','#4015799e') +
    s('M8 60Q10 53 18 54M21 45Q19 39 26 37M67 38Q81 34 81 46','#cf93ff',3.6) +
    s('M73 52Q64 46 69 42Q75 40 75 45','#cd89f4',2) +
    eye(25,61,.91,true) + eye(53,59,1.06,true) +
    s('M18 49Q22 45 28 49M46 46Q53 40 59 45','#ecd0ff',2.8) +
    blush(16,71) + blush(63,69) +
    p('M33 70Q39 72 44 68Q43 78 38 77Q34 77 33 70Z','#ff91b3','#35165a',2.4) +
    p('M73 57L80 61L89 54L85 67L77 69L80 76L68 67Z','gold','#512074',2.4) +
    moving('regal',group('rotate(-9 46 34)',
      p('M27 35L20 14L36 22L46 6L57 22L74 14L66 37Q44 42 27 35Z','gold','#712f65',3.1) +
      p('M26 21L31 30H38L35 26ZM64 21L63 30H54L58 25Z','#ffec84') +
      p('M27 30Q44 34 67 30L66 37Q44 41 27 37Z','gold','#85345d',2.1) +
      p('M46 15L55 27L46 37L37 27Z','ruby','#823066',2.8) +
      s('M42 27L46 22','#fffde7',2.2) +
      c(20,14,3.9,'gold','#743061',2.4) + c(46,6,3.8,'gold','#743061',2.4) + c(74,14,3.9,'gold','#743061',2.4) +
      shine(62,19,6))) +
    shine(89,64,5) + shine(22,80,4,'#ffd77d')));

  // The final tier grows a broad gilded plinth with two enamelled wings.
  // Keep its widest points low, clear of the bow, flake and orbit above.
  function royalBase(tint,accent) {
    const trim='#582372';
    return e(50,90,44,8,'#31216f49') +
      pair(
        p('M33 78Q13 77 7 66L16 68Q5 60 4 48L18 55L13 30Q21 42 36 49Z','gold',trim,3) +
        p('M29 68L12 55L21 59L18 45L34 59Z',accent) +
        s('M10 56L23 68M19 44L26 56','#fff6b0',2.5)
      ) +
      p('M13 80L26 68H74L87 80V89Q50 103 13 89Z','gold',trim,3) +
      p('M16 82Q50 89 84 82V87Q50 99 16 87Z',tint,trim,2) +
      p('M32 53L68 53Q67 67 80 78Q50 93 20 78Q33 67 32 53Z',tint,trim,3) +
      pair(
        s('M35 62Q33 73 28 80','#ffe96b',4) +
        p('M17 65L32 69L41 82Q23 86 17 65Z','gold',trim,2.6) +
        p('M22 71L31 75L35 80Z','#fff8ac')
      ) +
      p('M18 51H82L78 62Q50 76 22 62Z','gold',trim,3) +
      e(50,51,32,8,accent,trim,2.8) +
      p('M50 60L64 75L50 92L36 75Z','sun',trim,2.6) +
      p('M50 66L58 75L50 85L42 75Z',accent,trim,2.2) +
      p('M50 68V76L44 75Z','#fff') + glint(33,82,5);
  }

  function base(tint,edge,rank) {
    const rim = rank===2 ? 'gold' : 'silver';
    const casework = rank===2 ? '#5b3378' : edge;
    const spires = p('M21 79L5 50L21 60L16 33L39 65L37 82Z',rim,casework,3) +
      p('M8 54L28 75L20 64L18 38L31 68L31 78Z','#fff8ba') +
      p('M12 69L34 74L37 83L21 81Z',rim,casework,2);
    return shadow + e(50,88,36,9,'#38296537') +
      (rank===2 ? pair(spires) : '') +
      p('M16 80L23 70Q50 60 77 70L84 80V88Q52 102 16 88Z',rim,edge,3.1) +
      p('M19 83Q50 91 81 83V87Q50 98 19 87Z',tint) +
      p('M31 54Q34 66 24 78Q50 89 76 78Q66 65 69 54Z',tint,edge,3) +
      pair(s('M35 65L31 78','#e0ffff',3.5) + s('M40 66L39 76',casework,2)) +
      p('M22 51L78 51V60Q50 73 22 60Z',rim,casework,3) +
      e(50,52,28,8,tint,edge,2.5) + e(50,52,21,5,'#43317f88') +
      p('M50 63L61 76L50 89L39 76Z',rim,casework,2.6) +
      p('M50 68L56 76L50 83L44 76Z',rank===2?'pink':tint,edge,1.6) +
      s('M47 75L50 72','#fff',1.8);
  }

  function crossbow(rank) {
    if(rank===3) {
      // Two shorter bolts frame a single bright, oversize ice arrow.
      const volley=pair(
        p('M33 7L42 24L36 22V45H30V22L24 24Z','ice',navy,2.4) +
        p('M33 11V19L28 21Z','#fff') +
        s('M12 46L50 67',navy,5) + s('M12 46L50 67','#c8ffff',2) +
        p('M50 24Q27 22 17 34L10 28L10 47L27 44Q31 36 50 36Z','gold',ink,2.7) +
        p('M19 39Q26 27 46 28L46 32Q29 33 24 41Z','blue',navy,1.6) +
        p('M9 48L4 35L13 25L19 36Z','pink',ink,2.5) +
        s('M10 35L13 31','white',2)
      );
      const greatArrow=
        p('M44 23H56V52L70 61L65 76L50 69L35 76L30 61L44 52Z','gold',ink,3) +
        p('M50 32V66L38 71L35 62L47 54V32Z','blue') +
        p('M50 32L53 54L65 62L62 71L50 66Z','ice') +
        s('M50 41V64','white',3) +
        p('M50-6L69 30L50 23L31 30Z','gold',navy,3.2) +
        p('M50-2L64 25L50 20L36 25Z','ice',navy,1.7) +
        p('M50 2V20L38 23Z','#fff') +
        p('M50 23L61 34L50 45L39 34Z','sun',ink,2.6) +
        p('M50 27L57 34L50 41L43 34Z','ruby',ink,1.8) +
        shine(48,32,4);
      return royalBase('blue','ice') +
        group('rotate(40 50 38)',volley+greatArrow) +
        glint(76,14,8) + glint(20,29,5);
    }
    const bowLine = rank===2 ? '#853673' : '#303081';
    // Shaft, limbs and tail share a local vertical axis, then turn together.
    const limbs = pair(
      s('M9 42L50 62',navy,4) + s('M9 42L50 62','#e0ffff',1.45) +
      p('M50 22Q31 15 20 27L10 23L9 43L26 36Q31 27 50 33Z',
        rank===2?'gold':'blue',bowLine,3.2) +
      p('M12 28L19 31Q27 20 43 23Q30 24 24 33L12 38Z',rank===2?'#fff5b1':'#a6ffff') +
      p('M11 40L5 30L13 22L17 30Z',rank===2?'pink':'ice',navy,2.7) +
      p('M12 25L11 34L7 30Z','#fff')
    );
    const shaft =
      p('M46 17L46 51L36 61L37 74L50 67L63 74L64 61L54 51L54 17Z','ice',navy,3.2) +
      p('M50 21V65L39 70L40 62L48 55V21Z','#b4ffff') +
      s('M50 37V62','#fff',2.7) +
      p('M50-6L67 27L50 21L33 27Z','ice',navy,3.5) +
      p('M50-2L50 18L37 23Z','#f9ffff') +
      p('M50-2L51 18L61 23Z','#58b8ff') +
      c(50,30,7.8,'gold',bowLine,2.8) + c(50,30,3.9,rank===2?'ruby':'#abffff') +
      s('M48 29L50 27','#fff',1.6);
    return base('blue',navy,rank) +
      group('rotate(40 50 38)',limbs+shaft) + glint(73,15,7);
  }

  function iceFlower(rank) {
    const outline = '#145787';
    if(rank===3) {
      const crystal=
        p('M50 3L56 13L54 19L62 15L60 22L53 31H47L40 22L38 15L46 19L44 13Z','mist',navy,2.3) +
        p('M50 6L54 13L50 25L46 13Z','#4dfff1') +
        p('M50 6V20L46 13Z','#fff') +
        s('M40 19L50 26L60 19','#f8ffff',2.6);
      return royalBase('teal','teal') +
        moving('drift',
          burst(6,50,36,p('M50 36L34 20L33 7L44 14Z','sun',ink,2.3)) +
          burst(6,50,36,crystal) +
          p('M50 21L64 28V44L50 51L36 44V28Z','gold',ink,2.8) +
          p('M50 26L59 31V41L50 46L41 41V31Z','teal',outline,2) +
          p('M50 27V36L42 32Z','#cfffff') +
          shine(49,35,8)
        ) + glint(19,21,6) + glint(77,44,6);
    }
    const arm = 'M50 35V6M39 12L50 22L61 12';
    const rays = (tone,w) => burst(6,50,35,s(arm,tone,w));
    return base('teal',outline,rank) +
      moving('drift',
        rays(outline,10.5) + rays(rank===2?'#ffda4b':'#48dbfa',5.6) + rays('#f2ffff',2.7) +
        p('M50 22L62 28V42L50 49L38 42V28Z',rank===2?'gold':'mist',outline,2.7) +
        p('M50 27L57 35L50 44L43 35Z','ice',outline,2) +
        p('M50 29V36H45Z','#fff') + shine(54,28,6));
  }

  function starTower(rank) {
    const outline = '#623378';
    const jewel =
      p('M46 7Q50-1 54 7L62 23L81 26Q89 27 83 33L69 46L72 63Q73 70 66 67L50 59' +
        'L34 67Q27 70 28 63L31 46L17 33Q11 27 19 26L38 23Z','gold',outline,3.5) +
      p('M50 6L50 38L39 25ZM19 29L49 39L33 44ZM31 63L49 40L49 56ZM67 46L69 63L52 40ZM61 26L81 29L52 38Z','#fff093') +
      p('M50 38L32 44L31 63ZM50 38L67 45L81 29Z','#ff9828') +
      s('M42 23L49 9M23 29L37 27','#fffce3',2.8) +
      shine(50,38,10);
    if(rank===3) {
      const ring='M11 42C-7 71 73 52 94 29Q99 21 82 22';
      const satellite=(x,y)=>group('translate('+x+' '+y+') scale(.23) translate(-50 -38)',jewel);
      return royalBase('night','pink') +
        moving('drift',
          c(50,36,32,'gold',outline,3) +
          c(50,36,28,'night',ink,2) +
          s('M25 29Q33 12 46 12','#ffadff',2.6) +
          jewel
        ) +
        s(ring,ink,8) + s(ring,'#ff59ae',5) +
        s('M9 47Q12 66 77 41','#fff5cd',2.1) +
        p('M50 23L61 35L50 47L39 35Z','pink',outline,2.7) +
        shine(48,32,6) +
        satellite(15,17) + satellite(85,54) +
        glint(68,10,7) + glint(27,51,6);
    }
    return base('plum',outline,rank) +
      moving('drift',jewel) +
      s('M20 43C-5 81 89 35 91 27Q94 21 83 22',outline,7.2) +
      s('M20 43C-5 81 89 35 91 27Q94 21 83 22','#ffce53',4.5) +
      s('M18 49Q13 65 63 44','#fff6b4',2) + glint(78,19,8) +
      (rank===2 ? c(17,52,5.8,'pink',outline,2) + shine(16,50,4) +
        shine(18,15,9,'#fff393') + shine(86,42,9,'#fff393') : '');
  }

  const gem = template(shadow + pair(
    p('M41 86Q16 86 7 53L25 62L17 41L43 58Z','wing','#623899',2.8) +
    p('M37 81L13 60L28 67L21 48L40 64Z','#ffb7ed')) +
    p('M18 78Q50 83 82 78L76 89Q50 99 24 89Z','gold',ink,3.2) +
    p('M29 77L50 89L71 77L64 92Q48 97 36 92Z','plum',ink,2.5) +
    moving('drift',
      p('M50 4L78 29L74 59L50 84L26 59L22 29Z','pink','#622779',3.5) +
      p('M50 7L37 34L25 30Z','#ffe7fa') +
      p('M50 7L64 34L76 30Z','#f667b3') +
      p('M37 34L50 7L63 34L50 69Z','#ff93de') +
      p('M26 32L37 34L50 81L28 58Z','#e03e96') +
      p('M63 34L76 32L72 58L50 81Z','#bc278f') +
      p('M38 35H62L50 76Z','#ff4b9b') +
      p('M28 58L45 65L50 81ZM72 58L55 65L50 81Z','#ff86ca') +
      s('M25 30L37 34H63L75 30M37 34L50 8M37 34L50 79L63 34','#fff4f785',1.7) +
      s('M30 26L45 12M30 39L31 47','#fff',3.6) +
      shine(49,38,15) + shine(63,23,4)) +
    pair(p('M45 87Q32 87 26 80L18 65L39 75L50 83Z','gold',ink,2.7)) +
    p('M50 75L59 84L50 94L41 84Z','pink',ink,2.7) +
    shine(48,82,4) + glint(83,22,9) + glint(14,35,7));

  const pad = template(e(50,81,40,10,'#28367d38') +
    c(50,53,43,'blue','#224c84',3.8) +
    c(50,48,43,'mist','#2b659e',3.2) +
    c(50,48,40,'none','#f8ffff',2.5) +
    c(50,48,31,'button','#187ca7',2.5) +
    s('M22 49C24 13 73 11 78 48','#d9ffff8c',3) +
    burst(8,50,48,p('M50 7L54 13L50 18L46 13Z','#f5ffff','#2481b7',1.4)) +
    moving('pulse',s('M50 32V69M32 51H68','#238cb4',14) +
      s('M50 30V66M32 48H68','#fff',11)) +
    glint(65,15,8));

  const flyers = {puff,dash,shell,boss};
  const towers = {};
  for (const [id,draw] of Object.entries({bolt:crossbow,frost:iceFlower,star:starTower})) {
    // Feet stay on the same patch of ground as the tower grows taller.
    towers[id] = [
      template(group('translate(8 15) scale(.84)',draw(1))),
      template(group('translate(3 6) scale(.94)',draw(2))),
      template(draw(3))
    ];
  }

  // Deliberately no JavaScript frame loop. Wings and jewellery animate inside
  // the sprite, leaving the parent free to follow the path or play hit effects.
  if (typeof document !== 'undefined') {
    const style = document.createElement('style');
    style.textContent = [
      '@keyframes sbfa-lift{0%,100%{transform:translateY(2.5px)}50%{transform:translateY(-.5px)}}',
      '@keyframes sbfa-flap{50%{transform:rotate(19deg) scale(.88,.68)}}',
      '@keyframes sbfa-wobble{50%{transform:rotate(5deg)}}',
      '@keyframes sbfa-twinkle{50%{transform:scale(.44) rotate(22deg);opacity:.53}}',
      '@keyframes sbfa-pulse{50%{transform:scale(1.10)}}',
      '.sbfa-float,.sbfa-bounce,.sbfa-zip,.sbfa-drift{animation:sbfa-lift 1.9s ease-in-out infinite}',
      '.sbfa-bounce{animation-duration:1.4s}.sbfa-zip{animation-duration:.82s}',
      '.sbfa-wing,.sbfa-flap,.sbfa-gleam,.sbfa-regal,.sbfa-pulse{transform-box:fill-box;transform-origin:center}',
      '.sbfa-wing,.sbfa-flap{transform-origin:12% 82%;animation:sbfa-flap .64s ease-in-out infinite}',
      '.sbfa-flap{animation-duration:.39s}.sbfa-gleam{animation:sbfa-twinkle 1.65s ease-in-out infinite}',
      '.sbfa-regal{animation:sbfa-wobble 2s ease-in-out infinite}.sbfa-pulse{animation:sbfa-pulse 1.85s ease-in-out infinite}',
      '.reduced svg [class^="sbfa-"]{animation:none!important}',
      '@media(prefers-reduced-motion:reduce){svg [class^="sbfa-"]{animation:none!important}}'
    ].join('');
    document.head.appendChild(style);
  }
  return {
    foe: kind => (flyers[kind] || puff)(),
    tower: (kind,rank=1) => (towers[kind] || towers.bolt)[rank===3 ? 2 : rank===2 ? 1 : 0](),
    gem, pad
  };
})();
