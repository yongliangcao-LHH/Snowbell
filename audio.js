// Snowbell Valley — local dialogue, sound effects and a generative instrumental score.
(() => {
  'use strict';

  // tools/render_voice.py renders this indexed dialogue into local wave files.
  const lines = {
    "princess": [
      "Let's find the lost notes!",
      "Tap a glowing star.",
      "Tap my hand.",
      "Wipe the window.",
      "Find the star!",
      "Follow the tracks.",
      "Find two differences.",
      "One more to find!",
      "Look at the hat.",
      "Look at the snow.",
      "Start with one dot.",
      "Count the dots.",
      "Which one fits?",
      "Count the empty spaces.",
      "Let's call our friend!",
      "Tap the other side.",
      "Which basket has more?",
      "Let's count the berries.",
      "Feed the deer two berries.",
      "One more berry!",
      "How many are left?",
      "Tap to count.",
      "What's missing?",
      "One of each.",
      "Freeze the matching wheel.",
      "Follow the rope.",
      "Light the star!",
      "My first note!",
      "We did it!",
      "You found it!",
      "Let's try again.",
      "Watch me.",
      "Ice arrow!",
      "Ice lock!",
      "Choose a path.",
      "Let's play again!",
      "One.",
      "Two.",
      "Three.",
      "Four.",
      "Five.",
      "Six.",
      "Tap the snowflake.",
      "Let's cross the bridge!",
      "Which one is different?",
      "Tap the glowing bell.",
      "Listen!",
      "Which one matches?",
      "Let's go!",
      "I'm Princess Elsa!",
      "My notes flew away!",
      "Tap the path.",
      "Which two fit?",
      "How many in all?",
      "Seven.",
      "Eight.",
      "Nine.",
      "Ten.",
      "Let's make a blizzard!",
      "Find the pairs.",
      "Let's play my song!",
      "More snow!",
      "Touch the two stars.",
      "Guard the crystal!",
      "Choose a tower.",
      "Tap a glowing spot.",
      "Tap the little clouds!",
      "Tap a tower to make it stronger.",
      "Freeze the clouds!",
      "Here they come!",
      "Get ready!",
      "Great job!",
      "You saved the crystal!",
      "Let's try that wave again.",
      "All clear!",
      "Pick a trail.",
      "Build another tower.",
      "The stars are back!",
      "Ready for more?",
      "Tap to build.",
      "Protect both paths!",
      "Let's help our friends!",
      "What comes next?",
      "Find the matching mitten.",
      "Lead me to the bell.",
      "Watch the lights.",
      "Now it's your turn!",
      "Build an ice bridge.",
      "Make both sides match.",
      "Turn the fish around.",
      "Share the berries fairly.",
      "Guide the little duck.",
      "Turn the mirrors.",
      "Light up the bell!",
      "Fill the empty spots.",
      "Tap the next step.",
      "Look for the same shape.",
      "Find the missing number.",
      "Tap the bigger number.",
      "Tap the smaller number.",
      "Let's play with numbers!",
      "Zero.",
      "Another note!",
      "Let's practice!",
      "Plus.",
      "Minus.",
      "Equals.",
      "Start with two dots.",
      "Start with three dots.",
      "Start with four dots.",
      "Start with five dots.",
      "Start with six dots.",
      "Start with seven dots.",
      "Choose your hero.",
      "Follow the pipe.",
      "Which symbol is connected?",
      "Finish the three learning worlds first.",
      "Move to dodge!",
      "Choose a power.",
      "A friend is here!",
      "Watch out for fire!",
      "Here comes the dragon!",
      "We saved the valley!",
      "Try a new path.",
      "Collect the stars!",
      "More ice arrows!",
      "Freeze them all!",
      "Tap a power to hear it.",
      "Tap clouds to earn coins!",
      "A new tower costs five coins.",
      "Eight coins for level two.",
      "Twelve coins for level three.",
      "This tower is at max level!",
      "We need more coins.",
      "Your friend can help once per stage!",
      "Wait for more clouds!",
      "Your friend needs to rest.",
      "Save your friend's magic for a big crowd!",
      "Frost burst!",
      "Both battles are open!",
      "Explore the island!",
      "Follow the map!",
      "The dragon lives in the castle!",
      "Ready for the dragon?",
      "Join us!",
      "Level up!",
      "Each power takes fifteen seconds to recharge.",
      "The Star Witch is coming!",
      "Tap the stars to break her spell!",
      "Tap the witch!",
      "You broke the spell!",
      "Ice Volley!",
      "Deep Frost!",
      "Pick a hero for a special move!",
      "A little boss is coming!",
      "Look out for the red lines!",
      "The dragon is back!",
      "Count the stars.",
      "Count the moons.",
      "Count the bells.",
      "Find the odd one out.",
      "Which number is missing?",
      "How many more do we need?",
      "Which group has fewer?",
      "Which group has more?",
      "How many are hiding?",
      "Which piece is missing?",
      "What comes before?",
      "Match the color and the shape.",
      "Which way to the bell?",
      "Which two make this number?",
      "Remember the missing picture.",
      "What came first?",
      "What came last?",
      "Build the same length.",
      "Which pattern matches?",
      "Find the mirror image.",
      "Which way will it turn?",
      "How many in each bowl?",
      "Follow the arrows.",
      "Which shape comes next?",
      "Which path reaches the star?",
      "Listen and find the picture.",
      "A star.",
      "A moon.",
      "A bell.",
      "A snowflake.",
      "Look at the colors.",
      "Look at one row at a time.",
      "Try counting from the left.",
      "Watch again.",
      "You can do it!",
      "Try these together.",
      "Let's practice some more!",
      "Find the same number.",
      "Find the missing sound."
    ],
    "asuka": [
      "I'm Asuka. Let's build a bridge!",
      "I can lift it!",
      "Show me where.",
      "One more space.",
      "We did it together!",
      "Let's put it here!",
      "I'm on my way!",
      "Leave it to me!",
      "Let's guard the crystal!",
      "I'm Asuka. Let's go!",
      "More rockets!",
      "Bigger blasts!",
      "Unit zero two, fire!",
      "Rocket Rain!",
      "Big Boom!"
    ],
    "ana": [
      "I'm Ana. Let's go!",
      "I'll heal the crystal!",
      "More petals!",
      "Heal faster!",
      "Rose storm!",
      "Rose Ring!",
      "Heart Song!"
    ],
    "saber": [
      "I'm Saber. Follow me!",
      "Shields up!",
      "More swords!",
      "A magic shield!",
      "Sunburst!",
      "Blade Dance!",
      "Sun Shield!"
    ],
    "lan": [
      "I'm Lan. Let's go!",
      "Moon blades!",
      "More moon blades!",
      "Wider sweeps!",
      "Moon dance!",
      "Twin Moons!",
      "Blue Tide!",
      "Moonlight!",
      "Full Moon!"
    ]
  };

  const clips = new Map();
  function key(text) {
    return text.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  const base = document.currentScript?.src || document.baseURI;
  for (const [role, words] of Object.entries(lines)) {
    // Keep the pilot's original filenames for installations with older saves.
    const prefix = role === 'asuka' ? 'nova' : role;
    words.forEach((text, i) => {
      const id = String(i + 1).padStart(2, '0');
      clips.set(key(text), new URL('voice/' + prefix + '-' + id + '.wav', base).href);
    });
  }

  // Shared lines follow the selected hero. Introductions and companion
  // cameos always use their own recording, independent of the leader.
  const shared = new Set(lines.princess.map(key));
  shared.delete(key("I'm Princess Elsa!"));
  shared.delete(key("Let's make a blizzard!"));
  shared.delete(key('More ice arrows!'));
  shared.delete(key('Freeze them all!'));
  shared.delete(key('Frost burst!'));
  shared.delete(key('Ice Volley!'));
  shared.delete(key('Deep Frost!'));
  shared.delete(key('Choose your hero.'));
  function track(text,speaker){
    const k=key(text),url=clips.get(k);
    if(!url||!shared.has(k))return url;
    const role=window.Team?.valid(speaker)?speaker:window.Team?.leader?.()||'elsa';
    return role==='elsa'?url:url.replace('/princess-', '/'+role+'-common-');
  }

  const volume = {music: 0.7, voice: 1, sfx: 0.78};
  let scoreLevel=1, scoreGain;
  let ctx, score, room, backing, music, effects, duck, fanfare, waves, air;
  let speaking = null, voicePlayer, nextBar = 0, bar = 0, entranceEnd = 0;
  let battleMode = false, marchBar = 0;
  let dragonPhase = 0, dragonBar = 0;
  const dbFloor = 0.00001;
  const frequency = midi => 440 * 2 ** ((midi - 69) / 12);
  const quiet = () => {};

  function channel(output, level = 1) {
    const bus = ctx.createGain();
    bus.gain.value = level;
    bus.connect(output);
    return bus;
  }

  function ease(bus, value, seconds = 0.02) {
    bus.gain.setTargetAtTime(value, ctx.currentTime, seconds);
  }

  function mix() {
    SnowMusic.mix(volume.music,!!speaking);
    if (!ctx) return;
    ease(music, volume.music);
    ease(effects, volume.sfx);
    ease(duck, speaking ? 0.25 : 1, speaking ? 0.024 : 0.18);
  }

  function setVolumes(values = {}) {
    for (const key of Object.keys(volume)) {
      if (Number.isFinite(values[key])) {
        volume[key] = Math.max(0, Math.min(1, values[key]));
      }
    }
    if (!volume.voice) stopVoice();
    else if (speaking?.audio) speaking.audio.volume = volume.voice;
    mix();
  }

  // Voice uses ordinary HTMLAudioElements. Fetching or routing file: audio
  // through a MediaElementAudioSourceNode can silence it under CORS.
  function stopVoice() {
    const previous = speaking;
    if (!previous) return;
    speaking = null;
    if (previous.audio) {
      previous.audio.onended = previous.audio.onerror = null;
      previous.audio.pause();
    }
    if (previous.tts) window.speechSynthesis?.cancel();
    mix();
  }

  function say(value,speaker) {
    stopVoice();
    const text = String(value || '').trim();
    if (!text || volume.voice === 0 || document.hidden) return;
    const rate = 1;
    const item = speaking = {};
    mix();
    function done() {
      if (speaking === item) {
        speaking = null;
        mix();
      }
    }
    function fallback() {
      if (speaking !== item || item.tts) return;
      if (document.hidden || !window.speechSynthesis || !window.SpeechSynthesisUtterance) {
        done();
        return;
      }
      try {
        const api = window.speechSynthesis;
        const u = item.tts = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US';
        const local = api.getVoices().find(v => v.localService && /^en(-|_)/i.test(v.lang));
        if (local) u.voice = local;
        u.volume = volume.voice;
        u.rate = 0.88 * rate;
        u.pitch = 1.06 * rate;
        u.onend = u.onerror = done;
        api.speak(u);
      } catch { done(); }
    }
    const url = track(text,speaker);
    if (!url) return fallback();
    try {
      // Reuse one decoder even if several number buttons are pressed in a row.
      if (!voicePlayer) voicePlayer = new Audio();
      const a = item.audio = voicePlayer;
      a.src = url;
      a.volume = volume.voice;
      a.preservesPitch = rate === 1;
      a.defaultPlaybackRate = a.playbackRate = rate;
      a.onended = done;
      a.onerror = fallback;
      a.play().catch(fallback);
    } catch { fallback(); }
  }

  function unlock() {
    if (document.hidden) return;
    SnowMusic.unlock(value=>{
      if(scoreLevel===value)return;
      scoreLevel=value;
      if(scoreGain)ease(scoreGain,value,.21);
    });
    if (!ctx) {
      const Engine = window.AudioContext || window.webkitAudioContext;
      if (!Engine) return;
      try { ctx = new Engine({latencyHint: 'interactive'}); } catch { return; }
      const ceiling = ctx.createDynamicsCompressor();
      ceiling.threshold.value = -13;
      ceiling.knee.value = 6;
      ceiling.ratio.value = 5;
      ceiling.attack.value = 0.003;
      ceiling.release.value = 0.14;
      ceiling.connect(ctx.destination);
      effects = channel(ceiling, volume.sfx);
      music = channel(ceiling, volume.music);
      duck = channel(music, speaking ? 0.25 : 1);
      scoreGain = channel(duck,scoreLevel);
      backing = channel(scoreGain);
      fanfare = channel(scoreGain);
      room = channel(backing);
      score = channel(room);

      // A short, dark reflection behind the acoustic instruments.
      const echo = ctx.createDelay(1);
      echo.delayTime.value = 0.254;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 2000;
      room.connect(echo).connect(filter);
      filter.connect(channel(backing, 0.17));
      filter.connect(channel(echo, 0.19));

      const wave = overtones => ctx.createPeriodicWave(
        new Float32Array(overtones.length), Float32Array.from(overtones)
      );
      waves = {
        harp: wave([0, 1, 0.35, 0.15, 0.075, 0.05, 0.02]),
        wood: wave([0, 1, 0.08, 0.48, 0.09, 0.12, 0.025]),
        reed: wave([0, 1, 0.29, 0.16, 0.055]),
        horn: wave([0, 1, 0.68, 0.39, 0.16, 0.065, 0.032]),
        strings: wave([0, 1, 0.51, 0.2, 0.18, 0.09, 0.07, 0.045, 0.029, 0.017]),
        flute: wave([0, 1, 0.055, 0.09])
      };
      air = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = air.getChannelData(0);
      for (let i = 0; i < data.length; ++i) data[i] = Math.random() * 2 - 1;
      nextBar = ctx.currentTime + 0.04;
      setInterval(schedule, 110);
      schedule();
    }
    if (ctx.state !== 'running') ctx.resume().catch(quiet);
  }

  // The release reaches silence before stopping, including for short taps.
  function envelope(node, bus, time, life, gain, attack, sustain, pan) {
    const env = ctx.createGain();
    const end = time + life;
    const level = env.gain;
    level.setValueAtTime(0, time);
    level.linearRampToValueAtTime(gain, time + Math.min(attack, life * 0.42));
    if (sustain) level.linearRampToValueAtTime(gain * 0.78, time + life * sustain);
    level.exponentialRampToValueAtTime(dbFloor, end);
    node.connect(env);
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      env.connect(panner).connect(bus);
    } else {
      env.connect(bus);
    }
  }

  function tone(bus, t, hz, life, gain, kind = 'sine', pan = 0, dest = 0) {
    const o = ctx.createOscillator();
    if (waves[kind]) o.setPeriodicWave(waves[kind]);
    else o.type = kind;
    o.frequency.setValueAtTime(hz, t);
    if (dest) o.frequency.exponentialRampToValueAtTime(dest, t + life * 0.84);
    const wind = kind === 'flute' || kind === 'reed' || kind === 'strings';
    const brass = kind === 'horn';
    envelope(o, bus, t, life, gain, wind ? 0.09 : brass ? 0.018 : 0.006,
             wind ? 0.61 : brass ? 0.55 : 0, pan);
    o.start(t);
    o.stop(t + life + 0.01);
  }

  function bell(bus, t, note, life, gain, pan = 0) {
    const hz = frequency(note);
    tone(bus, t, hz, life, gain, 'sine', pan);
    tone(bus, t, hz * 2.73, life * 0.43, gain * 0.115, 'sine', pan);
    tone(bus, t, hz * 4.01, life * 0.24, gain * 0.04, 'sine', pan);
  }

  function puff(bus, t, life, hz, dest, gain, attack = 0.012) {
    const src = ctx.createBufferSource();
    src.buffer = air;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.4;
    filter.frequency.setValueAtTime(hz, t);
    filter.frequency.exponentialRampToValueAtTime(dest, t + life);
    src.connect(filter);
    envelope(filter, bus, t, life, gain, attack, 0, 0);
    src.start(t);
    src.stop(t + life);
  }

  // "Footprints at Dusk" in 6/8. Each bar holds four harmony notes, followed
  // by a melody on the eighth-note grid. Zeros leave room for the player.
  const song = [
    [[50,57,62,66], [78,0,76,74,0,69]],
    [[47,54,62,69], [71,0,0,74,0,78]],
    [[43,55,59,66], [79,0,78,0,74]],
    [[45,52,61,69], [76,0,0,0,0,73]],
    [[42,54,57,64], [69,0,73,76,0,78]],
    [[47,54,62,66], [74,0,0,71]],
    [[40,52,59,67], [67,0,71,74,0,76]],
    [[45,57,61,64], [73]],
    [[43,55,62,71], [74,0,79,0,78,76]],
    [[50,57,62,66], [78,0,0,0,81]],
    [[40,55,59,64], [83,0,79,76,0,74]],
    [[45,52,61,69], [73,0,0,0,0,76]],
    [[47,54,62,69], [78,0,81,0,78]],
    [[42,54,61,69], [76,0,0,73]],
    [[43,55,59,62], [71,0,74,79,0,78]],
    [[45,52,61,69], [76,0,0,0,0,69]],
    [[43,55,59,66], [71,0,0,0,74]],
    [[42,54,57,62], [69,0,0,0,78]],
    [[40,52,59,67], [76,0,0,74,0,71]],
    [[47,54,62,66], [74]],
    [[43,55,59,66], [67,0,71,74,0,79]],
    [[45,57,61,64], [81,0,0,76,0,73]],
    [[50,57,62,66], [74,0,0,0,0,81]],
    [[50,57,64,66], []]
  ];
  const pulse = 0.356;
  const measure = pulse * 6;

  function playBar(t, index) {
    const pos = index % song.length;
    const [chord, melody] = song[pos];
    const variation = Math.floor(index / song.length) % 2;
    const breathe = pos % 8 === 7;
    const flute = (pos >= 8 && pos < 16) !== !!variation;
    tone(score, t, frequency(chord[0]), measure * 0.94, 0.050, 'reed', -0.12);
    tone(score, t, frequency(chord[2]), measure, 0.021, 'flute', 0.2);
    const arpeggio = variation ? [1, 3, 2, 1, 2, 3] : [1, 2, 3, 2, 1, 3];
    arpeggio.forEach((n, i) => {
      if ((breathe && i > 1) || (i === 4 && pos % 2 === 0)) return;
      const intensity = [0.065, 0.041, 0.046, 0.055, 0.035, 0.03][i];
      tone(score, t + i * pulse, frequency(chord[n]), 1.65, intensity, 'harp', i % 2 ? -0.31 : 0.29);
    });
    melody.forEach((note, i) => {
      if (!note) return;
      const time = t + i * pulse + 0.012;
      if (flute) {
        const next = melody.findIndex((v, j) => v && j > i);
        const duration = Math.min(3.4, (next < 0 ? 6 : next) - i + 0.23) * pulse;
        tone(score, time, frequency(note - 12), duration, 0.061, 'flute', -0.12);
        if (i === 0) bell(score, time, note, 2.2, 0.032, 0.31);
      } else {
        bell(score, time, note, 2.35, i % 3 === 0 ? 0.073 : 0.053, 0.14);
      }
    });
  }

  // "A Parade of Little Clouds" in 4/4. Playful mallet phrases alternate
  // with a lower reed response above plucked offbeats and a hand drum.
  const march = [
    [[43,50,59,62], [71,0,67,74,0,71,76,74]],
    [[45,52,60,67], [72,0,69,0,71,72]],
    [[48,55,59,64], [76,0,72,79,0,76,74,72]],
    [[50,57,62,66], [69,0,0,74,0,0,0,78]],
    [[40,47,55,62], [79,0,76,71,0,74,0,76]],
    [[47,54,59,62], [78,0,74,0,71,0,69,71]],
    [[48,55,60,64], [72,0,0,67,69,0,72]],
    [[50,57,60,66], [74,0,78,0,74]],
    [[47,54,62,69], [0,74,71,69,0,66,0,69]],
    [[40,47,55,62], [71,0,67,0,64,0,0,67]],
    [[45,52,60,67], [69,72,0,76,0,72,71,69]],
    [[50,57,62,66], [66,0,69,0,74,0,0,78]],
    [[43,50,59,62], [79,0,74,71,0,74,0,67]],
    [[48,55,64,69], [69,0,72,76,0,79,0,76]],
    [[50,57,62,66], [78,0,74,0,69,72,0,74]],
    [[43,50,59,62], [71,0,0,67]]
  ];
  const skip = 0.263;
  function playMarch(t, index) {
    const pos = index % march.length;
    const [chord, melody] = march[pos];
    const change = Math.floor(index / march.length) % 2;
    const reply = (pos >= 8 && pos < 12) !== !!change;
    const at = i => t + i * skip + (i % 2 ? 0.018 : 0);
    const ending = pos % 8 === 7;
    for (let i = 0; i < (ending ? 6 : 8); i++) {
      if (i % 2) {
        tone(score, at(i), frequency(chord[2]), 0.83, 0.045, 'harp', -0.32);
        tone(score, at(i), frequency(chord[3]), 0.69, 0.043, 'harp', 0.27);
        puff(score, at(i), 0.15, 5000, 2500, i % 4 === 1 ? 0.049 : 0.032);
      } else {
        const down = i % 4 === 0;
        const bass = down ? chord[0] : i === 6 && !change ? chord[0] + 12 : chord[1];
        tone(score, at(i), frequency(bass), 1.82, down ? 0.097 : 0.077, 'wood', -0.08);
        if (down) tone(score, at(i), 143, 0.44, 0.092, 'sine', 0, 63);
        else puff(score, at(i), 0.31, 1960, 740, 0.102);
      }
    }
    melody.forEach((note, i) => {
      if (!note) return;
      const long = !melody[i + 1];
      if (reply && long) {
        tone(score, at(i), frequency(note), 0.52, 0.058, 'reed', 0.08);
        tone(score, at(i), frequency(note - 12), 1.52, 0.052, 'harp', -0.13);
      } else {
        tone(score, at(i), frequency(note), long ? 1.98 : 1.23, 0.09, 'wood', 0.09);
        bell(score, at(i), note + 12, long ? 1.43 : 0.89, 0.029, -0.12);
      }
    });
  }

  // "A Star in Her Hat" — a music-box waltz that answers the witch's spell.
  const starWaltz = [
    [[45,52,60,64], [76,74,72,71,69,0]],
    [[41,48,57,60], [72,0,69,0,65,69]],
    [[38,45,53,60], [74,72,69,65,69,72]],
    [[40,47,56,62], [71,0,0,0,68,0]],
    [[45,52,60,64], [69,72,76,81,79,76]],
    [[43,50,59,62], [74,0,71,0,67,71]],
    [[41,48,57,64], [72,76,77,0,76,72]],
    [[40,47,56,62], [71,0,68,0,0,0]],
    [[48,55,64,67], [79,0,76,72,67,71]],
    [[47,55,62,67], [74,0,79,0,83,0]],
    [[45,52,60,67], [81,79,76,72,69,72]],
    [[38,45,53,60], [77,0,74,0,0,0]],
    [[41,48,57,60], [69,72,77,81,77,72]],
    [[43,50,59,65], [71,74,79,77,74,71]],
    [[40,47,56,62], [76,0,74,71,68,71]],
    [[45,52,60,64], [69,0,0,0,0,0]]
  ];
  const waltzStep = 0.215;
  function playWaltz(t, index) {
    const [chord, tune] = starWaltz[index % starWaltz.length];
    const at = i => t + i * waltzStep;
    const answer = (Math.floor(index / 4) % 2) === 1;
    tone(score, t, frequency(chord[0]), 1.1, 0.078, 'strings', -0.22);
    tone(score, t, 155, 0.45, 0.091, 'sine', 0, 63);
    for (const i of [2, 4]) {
      const pan = i === 2 ? -0.28 : 0.28;
      tone(score, at(i), frequency(chord[1]), 0.69, 0.054, 'wood', pan);
      tone(score, at(i), frequency(chord[2]), 0.74, 0.044, 'harp', -pan);
      tone(score, at(i) + 0.022, frequency(chord[3]), 0.81, 0.043, 'harp', -pan);
    }
    tune.forEach((note, i)=>{
      if (!note) return;
      const length = tune[i+1] ? 0.43 : 0.84;
      tone(score, at(i), frequency(note), length, 0.061, answer ? 'flute' : 'wood', 0.12);
      bell(score, at(i), note + 12, length + 0.22, answer ? 0.021 : 0.046, -0.09);
    });
    if (index % 4 === 3) {
      chord.forEach((note,i)=>bell(score, at(4+i/2), note + 12, 0.86, 0.046, -0.45+i*0.3));
    }
  }

  // "Across the Cloud Sea" in 12/8. Galloping low strings, wind calls and
  // bell echoes. Let the tune breathe while the player steers and dodges.
  const flight = [
    [[38,45,53,60], [69,0,72,74,0,0,0,0,69,65]],
    [[41,48,57,60], [67,0,69,72,0,0,77,0,0,76]],
    [[36,43,52,60], [72,0,0,67,0,64,67,0,0,0,69,72]],
    [[43,50,55,59], [71,0,0,69,0,0,67]],
    [[38,45,53,57], [69,0,72,74,0,0,77,0,0,76,0,74]],
    [[46,53,58,62], [70,0,0,65,0,0,74,0,0,72]],
    [[43,50,58,62], [67,0,70,74,0,77,79,0,0,77,0,74]],
    [[45,52,57,61], [76,0,0,73,0,0,69]],
    [[41,48,57,60], [77,0,0,76,0,72,69,0,0,0,0,65]],
    [[36,43,52,55], [67,0,0,72,0,0,0,0,67,76]],
    [[43,50,55,59], [74,0,0,71,0,0,79,0,0,78,0,74]],
    [[38,45,53,57], [77,0,76,74,0,0,69]],
    [[46,53,58,62], [65,0,0,70,0,72,74,0,0,77]],
    [[48,55,60,64], [76,0,72,67,0,0,72,0,74,76]],
    [[45,52,57,61], [81,0,0,76,0,0,73,0,69,76]],
    [[38,45,53,57], [74,0,0,0,0,0,62]]
  ];

  // "The Dragon Wakes" opens with two wingbeats and a horn call. The
  // following answer brightens from D minor to F major, without a roar.
  const wings = [
    [[38,45,50,57], [50,0,0,0,0,57,62,0,0,65,0,69]],
    [[43,50,55,59], [67,0,0,71,0,74,79,0,0,0,0,74]]
  ];
  const dragonDance = [
    [[38,45,53,57], [74,0,0,69,0,77,76,0,72,74]],
    [[46,53,58,62], [65,0,70,74,0,0,77,0,0,70]],
    [[48,55,60,64], [67,0,0,72,0,76,79,0,0,76,0,72]],
    [[41,48,57,60], [81,0,0,0,0,77,72]],
    [[43,50,58,62], [70,0,74,79,0,0,74,0,0,77]],
    [[38,45,53,57], [76,0,74,69,0,0,0,0,65,62]],
    [[40,47,55,59], [67,0,64,71,0,0,74,0,76,79]],
    [[45,52,57,61], [76,0,0,73,0,0,69,0,0,0,0,64]],
    [[46,53,58,62], [65,0,0,70,0,77,74,0,0,72,0,70]],
    [[48,55,60,64], [67,0,72,76,0,0,0,0,74,79]],
    [[43,50,55,59], [74,0,71,67,0,0,71,0,0,74,0,79]],
    [[38,45,53,57], [77,0,0,76,0,69,74]]
  ];
  function dragonPulse(phase) {
    return phase === 2 ? 0.164 : 0.194;
  }

  function playDragon(t, index, phase) {
    const boss = phase === 2;
    const arrival = boss && index < wings.length;
    const piece = arrival ? wings : boss ? dragonDance : flight;
    const offset = index - (boss && !arrival ? wings.length : 0);
    const [chord, melody] = piece[offset % piece.length];
    const step = dragonPulse(phase);
    const at = i => t + i * step;
    const bright = Math.floor(offset / piece.length) % 2 === 1;
    const answer = (offset % 8 >= 4) !== bright;
    const end = !arrival && offset % 4 === 3;
    const call = arrival || (boss ? !answer : answer);

    // Bowed fifths and a lightly detuned second desk of strings.
    for (const n of [0, 2]) {
      const hz = frequency(chord[n]);
      tone(score, t, hz, step * 13.2, n ? 0.027 : 0.054, 'strings', -0.21);
      tone(score, t + 0.02, hz * 1.004, step * 13.1, n ? 0.019 : 0.028, 'flute', 0.18);
    }
    if (arrival) {
      for (const i of [0, 6]) {
        puff(score, at(i), 0.93, 1700, 175, 0.18, 0.27);
        tone(score, at(i), 132, 0.94, 0.151, 'sine', 0, 53);
        tone(score, at(i), frequency(chord[1]), 0.88, 0.067, 'horn');
      }
    }
    const pattern = bright ? [0,2,1,3,2,1,0,1,2,3,1,2] : [0,1,2,3,1,2,0,2,1,3,2,1];
    for (let i = 0; i < (end ? 9 : 12); i++) {
      const first = i % 3 === 0;
      if (!arrival && (boss || first || i % 3 === 2)) {
        const hz = frequency(chord[pattern[i]]);
        tone(score, at(i), hz, first ? 1.08 : 0.81, first ? 0.067 : 0.047,
             boss && first ? 'wood' : 'harp', i % 2 ? 0.26 : -0.25);
      }
      if (i % 6 === 0 || (boss && (i === 5 || i === 11))) {
        tone(score, at(i), i % 6 ? 180 : 119, 0.48, i % 6 ? 0.063 : 0.122, 'sine', 0, 64);
      } else if (first) {
        puff(score, at(i), 0.44, 2400, 580, boss ? 0.125 : 0.081);
      }
    }
    melody.forEach((note, i) => {
      if (!note) return;
      const next = melody.findIndex((n, j) => n && j > i);
      const beats = (next < 0 ? 12 : next) - i;
      const len = Math.min(beats * 1.23, 5.4) * step;
      const kind = call ? 'horn' : 'flute';
      tone(score, at(i), frequency(note), len, call ? 0.068 : 0.059, kind, 0.09);
      if (beats >= 3) {
        tone(score, at(i) + 0.03, frequency(note - 12), len, 0.041, 'reed', -0.19);
        if (!arrival) bell(score, at(i) + 0.015, note + 12, 1.35, 0.024, 0.19);
      }
    });
  }

  function dragon(phase = 0, theme) {
    const value = phase === 1 || phase === 2 ? phase : 0;
    if(value)SnowMusic.theme(theme||(value===2?'dragon':Team.leader()));
    if (dragonPhase === value) return;
    dragonPhase = value;
    if (value) battleMode = false;
    dragonBar = 0;
    changeScore();
  }

  function battle(enabled) {
    const mode = enabled === 'witch' ? 'witch' : !!enabled;
    if (battleMode === mode) return;
    if(mode)SnowMusic.theme(mode==='witch'?null:Team.leader());
    battleMode = mode;
    if (battleMode) {
      dragonPhase = 0;
      marchBar = 0;
    }
    changeScore();
  }

  function changeScore() {
    if (!ctx) return;
    // Notes are scheduled a bar ahead. Fade the old channel including its
    // queued notes, then give the new piece its own downbeat and channel.
    ease(score, 0, 0.035);
    score = channel(room, 0);
    ease(score, 1, 0.052);
    nextBar = ctx.currentTime + 0.05;
    schedule();
  }

  function schedule() {
    if (document.hidden || ctx.state === 'closed') return;
    const now = ctx.currentTime;
    if (nextBar < now - 0.03) nextBar = now + 0.025;
    if (nextBar <= now + 0.24) {
      if (dragonPhase) {
        if (volume.music > 0) playDragon(nextBar, dragonBar++, dragonPhase);
        nextBar += dragonPulse(dragonPhase) * 12;
      } else if (battleMode === 'witch') {
        if (volume.music > 0) playWaltz(nextBar, marchBar++);
        nextBar += waltzStep * 6;
      } else if (battleMode) {
        if (volume.music > 0) playMarch(nextBar, marchBar++);
        nextBar += skip * 8;
      } else {
        if (volume.music > 0) playBar(nextBar, bar++);
        nextBar += measure;
      }
    }
  }

  // "The Snow Workshop" — an independent 4-second call and response.
  function entrance() {
    if (SnowMusic.selected() || document.hidden || !ctx || !volume.music) return;
    const t = ctx.currentTime + 0.025;
    if (t < entranceEnd) return;
    const beat = 0.212;
    entranceEnd = t + 19 * beat;
    ease(backing, 0.09, 0.055);
    backing.gain.setTargetAtTime(1, t + 17.5 * beat, 0.24);
    const at = i => t + i * beat;
    [[0,62,1], [1,69,1], [2,74,1.8], [4.5,71,1], [5.5,74,1], [6.5,79,1.6],
     [9,76,1], [10,73,1], [11,69,1.5], [13,71,0.8], [14,73,0.8], [15,74,3.4]]
      .forEach(([i, note, len]) => {
        tone(fanfare, at(i), frequency(note), len * beat, 0.114, 'horn', 0.12);
        bell(fanfare, at(i), note + 12, len * beat * 2.6, 0.043, -0.17);
      });
    [[0,38], [3,45], [4,43], [7,50], [8,45], [10,45], [12,45], [15,38]]
      .forEach(([i, note]) => {
        tone(fanfare, at(i), frequency(note), 0.46, 0.101, 'horn', -0.07);
        tone(fanfare, at(i), 155, 0.37, 0.19, 'sine', 0, 54);
      });
    [2, 6, 8.5, 10.5, 13, 14, 14.5].forEach(i => puff(fanfare, at(i), 0.23, 2800, 650, 0.16));
    [62, 66, 69, 74].forEach((note, i) =>
      tone(fanfare, at(15), frequency(note), 0.91, 0.056, 'reed', i * 0.14 - 0.24));
  }

  function chime(i) {
    if (document.hidden || !ctx || !volume.sfx || !Number.isInteger(i) || i < 0 || i > 3) return;
    const note = [62, 66, 69, 74][i];
    const t = ctx.currentTime + 0.006;
    bell(effects, t, note, 1.91, 0.174, (i - 1.5) * 0.1);
    tone(effects, t, frequency(note), 0.55, 0.043, 'flute');
  }

  const last = new Map();
  function sfx(name) {
    if (document.hidden || !ctx || !volume.sfx) return;
    const t = ctx.currentTime + 0.008;
    if (t - (last.get(name) ?? -1) < (name === 'bolt' ? 0.108 : 0.054)) return;
    last.set(name, t);
    function glints(notes, step, life, strength, start = 0) {
      notes.forEach((n, i) => bell(effects, t + start + i * step, n, life,
        strength * (1 - i / (notes.length * 2)), i % 2 ? 0.13 : -0.12));
    }
    switch (name) {
      case 'roar':
        puff(effects,t,1.37,790,92,.17,.13);
        tone(effects,t,113,1.62,.21,'horn',0,47);
        tone(effects,t+.21,156,1.18,.13,'reed',-.12,71);
        glints([60,55,48],.13,.68,.07,.42);
        break;
      case 'bolt':
        tone(effects, t, 875, 0.16, 0.054, 'sine', 0, 299);
        break;
      case 'build':
        tone(effects, t, 200, 0.43, 0.16, 'wood', 0, 130);
        tone(effects, t + 0.09, 294, 0.35, 0.14, 'wood');
        glints([71, 74], 0.083, 0.85, 0.106, 0.17);
        break;
      case 'upgrade':
        glints([67, 71, 74, 79, 86], 0.074, 1.32, 0.158);
        tone(effects, t + 0.28, 392, 0.45, 0.073, 'horn');
        break;
      case 'heart':
        tone(effects, t, 162, 0.38, 0.14, 'sine', 0, 95);
        tone(effects, t + 0.17, 148, 0.54, 0.12, 'sine', 0, 86);
        tone(effects, t + 0.013, 493, 0.75, 0.071, 'wood', 0, 338);
        break;
      case 'shatter':
        puff(effects,t,.49,4200,660,.15,.1);
        tone(effects,t,206,.42,.12,'horn',0,86);
        glints([91,86,81,79,86,91,98],.052,1.17,.132);
        puff(effects,t+.13,1.05,260,1850,.12,.23);
        break;
      case 'detonate':
        tone(effects,t,173,1.49,.2,'horn',0,39);
        puff(effects,t,1.72,1820,92,.23,.12);
        puff(effects,t+.32,1.94,465,101,.13,.23);
        break;
      case 'save':
        glints([74, 79, 83, 81, 86], 0.107, 1.62, 0.154);
        [55, 62, 71, 79].forEach((note, i) =>
          tone(effects, t + 0.43, frequency(note), 0.86, 0.058, 'reed', i * 0.14 - 0.22));
        break;
      case 'tap':
        tone(effects, t, 620, 0.158, 0.152, 'wood', 0, 850);
        tone(effects, t + 0.009, 1080, 0.094, 0.054);
        break;
      case 'pop':
        tone(effects, t, 270, 0.26, 0.161, 'sine', 0, 1070);
        break;
      case 'good':
        glints([74, 81, 86], 0.085, 0.99, 0.128);
        break;
      case 'oops':
        tone(effects, t, 415, 0.35, 0.121, 'wood', 0, 365);
        tone(effects, t + 0.128, 315, 0.46, 0.107, 'wood', 0, 290);
        break;
      case 'cast':
        puff(effects, t, 0.76, 430, 3700, 0.19, 0.19);
        tone(effects, t, 288, 0.49, 0.062, 'sine', 0, 1680);
        glints([74, 78, 81, 86, 90], 0.063, 1.36, 0.112, 0.085);
        break;
      case 'freeze':
        puff(effects, t, 0.79, 3800, 715, 0.173, 0.11);
        glints([95, 90, 88, 83, 78, 71], 0.048, 0.97, 0.075);
        tone(effects, t + 0.21, 155, 0.71, 0.118, 'wood', 0, 142);
        break;
      case 'win':
        glints([69, 74, 78, 81, 83, 86], 0.125, 1.9, 0.159);
        [50, 62, 66, 69].forEach((n, i) =>
          tone(effects, t + 0.625, frequency(n), 1.13, 0.063, 'reed', i * 0.11 - 0.17));
        break;
      case 'note':
        bell(effects, t, 74, 2.8, 0.154);
        tone(effects, t, frequency(62), 1.15, 0.053, 'flute');
        break;
      case 'step':
        puff(effects, t, 0.27, 1350, 340, 0.185);
        tone(effects, t, 192, 0.26, 0.092, 'sine', 0, 100);
        break;
      case 'summon':
        tone(effects, t, 100, 0.87, 0.117, 'horn', 0, 285);
        puff(effects, t, 0.8, 500, 1300, 0.19, 0.21);
        glints([69, 76, 81], 0.106, 0.75, 0.117, 0.28);
        break;
      case 'bridge':
        [0, 1, 2].forEach(i => {
          tone(effects, t + 0.115 * i, 205 + 37 * i, 0.455, 0.169, 'wood', -0.29 + 0.29 * i);
          puff(effects, t + 0.115 * i, 0.18, 1350, 700, 0.19);
        });
        break;
      case 'sparkle':
        glints([86, 93, 90, 95], 0.076, 1.42, 0.09);
        break;
    }
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (ctx) ctx.suspend().catch(quiet);
      if (speaking?.tts) stopVoice();
      else speaking?.audio?.pause();
    } else {
      if (ctx) ctx.resume().catch(quiet);
      const item = speaking;
      if (item?.audio && !item.tts) {
        item.audio.play().catch(() => { if (item === speaking) stopVoice(); });
      }
    }
  });

  window.SnowAudio = {unlock, say, stopVoice, sfx, entrance, setVolumes, battle, dragon, chime};
})();
