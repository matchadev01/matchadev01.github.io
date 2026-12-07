// 抹茶扭蛋機 音樂與音效
// 音效檔取自 Capsule Club UI（MIT，https://github.com/finktheartist/capsule-club-ui）
// 背景音樂是 Web Audio 即時合成的原創旋律
(function(){
  const LS = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const SS = (k, v) => { try { localStorage.setItem(k, v); } catch {} };

  const FILES = ['hover-1','hover-2','hover-3','crank-1','crank-2','crank-3','crank-4',
    'dispense-1','dispense-2','dispense-3','pop-1','pop-2','pop-3','pop-4','pop-5',
    'rattle','wobble-1','wobble-2','bounce','swoosh','snap','poof','reset','twang'];

  let ctx = null, master, musicBus, sfxBus, musicDuck;
  const bufs = {};
  const raw = {};
  let musicOn = LS('gachaMusic') !== '0';
  let sfxOn = LS('gachaSfx') !== '0';
  let unlocked = false;
  let armedBurst = 0;
  let lastHover = 0;

  // 先把檔案抓下來，解鎖後再解碼
  FILES.forEach(n => {
    raw[n] = fetch(`./sfx/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null);
  });

  function build(){
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 1 : 0;
    musicDuck = ctx.createGain(); musicDuck.gain.value = 0.26;
    musicBus.connect(musicDuck).connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0;
    sfxBus.connect(master);
    FILES.forEach(n => raw[n].then(ab => ab && ctx.decodeAudioData(ab).then(b => { bufs[n] = b; }).catch(() => {})));
    return true;
  }

  function unlock(){
    // iPhone 靜音鍵開著時也能出聲
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    if (!ctx && !build()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!unlocked){ unlocked = true; startMusic(); }
  }
  ['pointerdown','keydown','touchstart'].forEach(ev => addEventListener(ev, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else if (unlocked) ctx.resume();
  });

  function play(name, { gain = 1, rate = 1, delay = 0 } = {}){
    if (!ctx || !sfxOn) return;
    const b = bufs[name]; if (!b) return;
    const s = ctx.createBufferSource(); s.buffer = b;
    s.playbackRate.value = rate * (0.97 + Math.random() * 0.06);
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(g).connect(sfxBus);
    s.start(ctx.currentTime + delay);
  }
  const pick = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- 合成樂器 ---------- */
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(bus, t, midi, dur, { type = 'triangle', gain = 0.2, attack = 0.005, release = 0.12, cutoff = 0, detune = 0 } = {}){
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(midi); o.detune.value = detune;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setTargetAtTime(gain * 0.55, t + attack, dur * 0.5);
    g.gain.setTargetAtTime(0, t + dur, release / 3);
    let node = o;
    if (cutoff){ const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.7; o.connect(f); node = f; }
    node.connect(g).connect(bus);
    o.start(t); o.stop(t + dur + release + 0.05);
  }
  function bell(bus, t, midi, gain = 0.12, len = 0.9){
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = mtof(midi);
    const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = mtof(midi) * 3.01;
    const g = ctx.createGain(), g2 = ctx.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    g2.gain.setValueAtTime(gain * 0.25, t); g2.gain.exponentialRampToValueAtTime(0.0005, t + len * 0.4);
    o.connect(g).connect(bus); o2.connect(g2).connect(bus);
    o.start(t); o2.start(t); o.stop(t + len + 0.05); o2.stop(t + len + 0.05);
  }
  let noiseBuf = null;
  function tick(bus, t, gain = 0.03, hp = 7000, len = 0.04){
    if (!noiseBuf){
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    s.connect(f).connect(g).connect(bus); s.start(t); s.stop(t + len + 0.02);
  }
  function thump(bus, t, gain = 0.22){
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.18);
    o.connect(g).connect(bus); o.start(t); o.stop(t + 0.2);
  }

  /* ---------- 背景音樂：8 小節循環，C 大調，116 BPM ---------- */
  const BPM = 116, STEP = 60 / BPM / 2; // 八分音符
  const CHORDS = [[60,64,67],[57,60,64],[53,57,60],[55,59,62],[60,64,67],[57,60,64],[50,53,57],[55,59,62]];
  const ROOTS = [48,45,41,43,48,45,38,43];
  // [步, 音高, 長度(步)]
  const MEL = [
    [0,76,1],[2,79,1],[4,84,2],[6,79,1],[7,76,1],
    [8,81,2],[11,79,1],[12,76,2],[14,72,2],
    [16,77,1],[18,81,1],[20,84,2],[22,81,1],[23,77,1],
    [24,79,3],[28,74,1],[29,76,1],[30,77,1],[31,74,1],
    [32,76,1],[34,79,1],[36,84,2],[38,86,1],[39,88,1],
    [40,88,2],[42,86,1],[43,84,1],[44,81,2],[46,84,2],
    [48,86,2],[50,84,1],[51,81,1],[52,77,2],[54,81,2],
    [56,79,1],[58,83,1],[60,86,3],
  ];
  const melAt = {}; MEL.forEach(m => { melAt[m[0]] = m; });
  let step = 0, loop = 0, nextT = 0, timer = null;

  function schedStep(s, t){
    const bar = Math.floor(s / 8), inBar = s % 8;
    const root = ROOTS[bar], ch = CHORDS[bar];
    // 低音：碰─恰
    if (inBar === 0 || inBar === 4) tone(musicBus, t, root, STEP * 1.6, { type: 'triangle', gain: 0.34, release: 0.08 });
    if (inBar === 2 || inBar === 6) tone(musicBus, t, root + 7, STEP * 1.2, { type: 'triangle', gain: 0.24, release: 0.06 });
    // 和弦：反拍短撥
    if (inBar % 2 === 1) ch.forEach(n => tone(musicBus, t, n + 12, STEP * 0.5, { type: 'square', gain: 0.022, cutoff: 1800, release: 0.05 }));
    // 鼓
    if (inBar === 0 || inBar === 4) thump(musicBus, t, 0.2);
    tick(musicBus, t, inBar % 2 ? 0.028 : 0.014);
    if (inBar === 2 || inBar === 6) tick(musicBus, t, 0.05, 2500, 0.09);
    // 旋律：第一輪方波，第二輪音樂盒
    const m = melAt[s];
    if (m){
      const dur = m[2] * STEP * 0.92;
      if (loop % 2 === 0){
        tone(musicBus, t, m[1], dur, { type: 'square', gain: 0.05, cutoff: 2600, release: 0.08 });
        tone(musicBus, t, m[1], dur, { type: 'triangle', gain: 0.07, release: 0.08, detune: 6 });
      } else {
        bell(musicBus, t, m[1] + 12, 0.09, Math.max(0.5, dur * 2));
        tone(musicBus, t, m[1], dur, { type: 'triangle', gain: 0.05, release: 0.1 });
      }
    }
  }
  function startMusic(){
    if (!ctx || timer) return;
    nextT = ctx.currentTime + 0.1;
    timer = setInterval(() => {
      while (nextT < ctx.currentTime + 0.15){
        schedStep(step, nextT);
        nextT += STEP; step++;
        if (step >= 64){ step = 0; loop++; }
      }
    }, 30);
  }

  function duck(to, sec = 0.4){
    if (!ctx) return;
    const t = ctx.currentTime;
    musicDuck.gain.cancelScheduledValues(t);
    musicDuck.gain.setValueAtTime(musicDuck.gain.value, t);
    musicDuck.gain.linearRampToValueAtTime(to, t + sec);
  }

  /* ---------- 抽中音樂：星數越高越長越華麗 ---------- */
  const J = 0.125; // 每步秒數
  const P_SHORT = { notes: [[0,72,1],[1,76,1],[2,79,4]], chords: [[2,[60,64,67],4,48]], cym: [] };
  const P1 = { notes: [[0,67,1],[1,67,1],[2,67,1],[3,72,3]], chords: [[3,[60,64,67],3,48]], cym: [] };
  const P2 = { notes: [[6,76,1],[7,79,1],[8,84,6]], chords: [[8,[64,67,72],6,48]], cym: [8] };
  const P3 = { notes: [[14,69,1],[15,69,1],[16,69,1],[17,74,2],[19,78,1],[20,81,1],[21,86,9]],
               chords: [[17,[62,66,69],2,50],[21,[66,69,74],9,50]], cym: [21] };
  const SONG = {
    1: [P_SHORT],
    2: [P1],
    3: [P1, P2],
    4: [P1, P2],
    5: [P1, P2, P3],
  };
  function lead(t, m, dur, g){
    tone(sfxBus, t, m, dur, { type: 'square', gain: g * 0.55, cutoff: 3200, release: 0.12 });
    tone(sfxBus, t, m, dur, { type: 'triangle', gain: g, release: 0.12, detune: 5 });
    tone(sfxBus, t, m + 12, dur, { type: 'sine', gain: g * 0.35, release: 0.1 });
  }
  function cymbal(t, len = 1.2, gain = 0.09){ tick(sfxBus, t, gain, 5000, len); tick(sfxBus, t, gain * 0.6, 9000, len * 0.7); }
  function jingle(n){
    if (!ctx || !sfxOn) return 0;
    let t0 = ctx.currentTime + 0.04;
    // 4★5★ 先來一段小鼓滾奏
    if (n >= 4){
      const k = n === 5 ? 14 : 10;
      for (let i = 0; i < k; i++) tick(sfxBus, t0 + i * 0.045, 0.03 + 0.07 * i / k, 1800, 0.05);
      t0 += k * 0.045 + 0.02;
    }
    const vol = 0.11 + n * 0.012;
    let last = 0;
    SONG[n].forEach(ph => {
      ph.notes.forEach(([st, m, len]) => { lead(t0 + st * J, m, len * J * 0.95, vol); last = Math.max(last, st + len); });
      ph.chords.forEach(([st, ch, len, bass]) => {
        ch.forEach(m => tone(sfxBus, t0 + st * J, m, len * J, { type: 'triangle', gain: 0.06, attack: 0.01, release: 0.25 }));
        tone(sfxBus, t0 + st * J, bass, len * J, { type: 'triangle', gain: 0.26, release: 0.2 });
        thump(sfxBus, t0 + st * J, 0.3);
      });
      if (n >= 3) ph.cym.forEach(st => cymbal(t0 + st * J, n === 5 ? 1.6 : 1.1));
    });
    const end = t0 + last * J;
    // 收尾閃閃聲
    const spark = n === 5 ? 12 : n === 4 ? 6 : n === 3 ? 4 : 0;
    for (let i = 0; i < spark; i++) bell(sfxBus, end - 0.4 + i * 0.06, (n === 5 ? 98 : 96) + [0, 4, 7][i % 3], 0.045, 0.45);
    return end - ctx.currentTime + 0.3;
  }

  window.GSND = {
    hover(n){
      if (!n) return;
      const now = performance.now(); if (now - lastHover < 60) return; lastHover = now;
      play(pick(['hover-1','hover-2','hover-3']), { gain: 0.45, rate: 0.9 + n * 0.06 });
    },
    press(n){
      unlock();
      duck(0.08, 0.3);
      play(pick(['crank-1','crank-2','crank-3','crank-4']), { gain: 0.9 });
      play(pick(['crank-1','crank-2','crank-3','crank-4']), { gain: 0.7, delay: 0.09 });
      play('rattle', { gain: 0.75, delay: 0.05 });
    },
    dispense(){ play(pick(['dispense-1','dispense-2','dispense-3']), { gain: 0.95 }); },
    land(){ play('bounce', { gain: 0.9 }); },
    swoosh(n){ play('swoosh', { gain: 0.8, rate: 0.9 + n * 0.04 }); },
    open(n){ armedBurst = n; play(pick(['wobble-1','wobble-2']), { gain: 0.8 }); play(pick(['wobble-1','wobble-2']), { gain: 0.6, delay: 0.16 }); },
    flash(){
      if (!armedBurst) return;
      const n = armedBurst; armedBurst = 0;
      play('snap', { gain: 0.9 });
      play('poof', { gain: 0.8, rate: 1.05 - n * 0.04 });
      if (n >= 4) play('twang', { gain: 0.5, rate: n === 5 ? 1.2 : 1 });
    },
    reveal(n){
      unlock();
      play('pop-' + n, { gain: 0.8 });
      duck(0.05, 0.15);
      const len = jingle(n) || 1;
      setTimeout(() => duck(0.26, 0.8), len * 1000);
    },
    back(){ play('reset', { gain: 0.8 }); },
    get musicOn(){ return musicOn; },
    get sfxOn(){ return sfxOn; },
    setMusic(v){
      musicOn = v; SS('gachaMusic', v ? '1' : '0');
      unlock();
      if (ctx){ const t = ctx.currentTime; musicBus.gain.cancelScheduledValues(t); musicBus.gain.setTargetAtTime(v ? 1 : 0, t, 0.08); }
    },
    setSfx(v){
      sfxOn = v; SS('gachaSfx', v ? '1' : '0');
      unlock();
      if (ctx) sfxBus.gain.value = v ? 1 : 0;
    },
  };
})();
