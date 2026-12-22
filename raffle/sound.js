// 抹茶烤箱抽獎 音樂與音效
// 背景音樂、烤箱音效、開獎小曲都是 Web Audio 即時合成的原創聲音
// 部分短音效取自 Capsule Club UI（MIT，https://github.com/finktheartist/capsule-club-ui），放在 /gacha/sfx/
(function(){
  const LS = k => { try { return localStorage.getItem(k); } catch { return null; } };
  const SS = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const FILES = ['pop-1','pop-2','pop-3','pop-4','pop-5','snap','poof','twang','swoosh','bounce','hover-1','hover-2','hover-3'];

  let ctx = null, master, musicBus, musicDuck, sfxBus;
  const bufs = {}, raw = {};
  let musicOn = LS('raffleMusic') !== '0';
  let sfxOn = LS('raffleSfx') !== '0';
  let unlocked = false;

  FILES.forEach(n => { raw[n] = fetch(`../gacha/sfx/${n}.mp3`).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null); });

  function build(){
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3;
    master.connect(comp).connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = musicOn ? 1 : 0;
    musicDuck = ctx.createGain(); musicDuck.gain.value = 0.24;
    musicBus.connect(musicDuck).connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0; sfxBus.connect(master);
    FILES.forEach(n => raw[n].then(ab => ab && ctx.decodeAudioData(ab).then(b => { bufs[n] = b; }).catch(() => {})));
    return true;
  }
  function unlock(){
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {}
    if (!ctx && !build()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (!unlocked){ unlocked = true; startMusic(); }
  }
  ['pointerdown','keydown','touchstart'].forEach(ev => addEventListener(ev, unlock, { passive: true }));
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else if (unlocked) ctx.resume(); });

  function play(name, { gain = 1, rate = 1, delay = 0 } = {}){
    if (!ctx || !sfxOn) return;
    const b = bufs[name]; if (!b) return;
    const s = ctx.createBufferSource(); s.buffer = b; s.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = gain;
    s.connect(g).connect(sfxBus); s.start(ctx.currentTime + delay);
  }

  /* ---------- 合成零件 ---------- */
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  function tone(bus, t, midi, dur, { type = 'triangle', gain = 0.2, attack = 0.005, release = 0.12, cutoff = 0, detune = 0 } = {}){
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = mtof(midi); o.detune.value = detune;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setTargetAtTime(gain * 0.55, t + attack, dur * 0.5);
    g.gain.setTargetAtTime(0, t + dur, release / 3);
    let node = o;
    if (cutoff){ const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; o.connect(f); node = f; }
    node.connect(g).connect(bus); o.start(t); o.stop(t + dur + release + 0.05);
  }
  function bell(bus, t, midi, gain = 0.12, len = 0.9){
    const f = mtof(midi);
    [[1, 1], [3.01, 0.25], [5.4, 0.08]].forEach(([mul, gg], i) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f * mul;
      const g = ctx.createGain(); g.gain.setValueAtTime(gain * gg, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len * (i ? 0.45 : 1));
      o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.05);
    });
  }
  let noiseBuf = null;
  function noise(){
    if (!noiseBuf){
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; return s;
  }
  function tick(bus, t, gain = 0.03, hp = 7000, len = 0.04){
    const s = noise(); const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    s.connect(f).connect(g).connect(bus); s.start(t); s.stop(t + len + 0.02);
  }
  function thump(bus, t, gain = 0.25, from = 140, to = 45){
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + 0.14);
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.22);
    o.connect(g).connect(bus); o.start(t); o.stop(t + 0.25);
  }
  function whoosh(t, len = 0.5, gain = 0.25, f0 = 400, f1 = 3000){
    const s = noise(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + len * 0.6); g.gain.exponentialRampToValueAtTime(0.0005, t + len);
    s.connect(f).connect(g).connect(sfxBus); s.start(t); s.stop(t + len + 0.05);
  }

  /* ---------- 背景音樂：F 大調 104 BPM，烤箱廚房小曲 ---------- */
  const BPM = 104, STEP = 60 / BPM / 2;
  const CHORDS = [[53,57,60],[50,53,57],[46,50,53],[48,52,55],[53,57,60],[50,53,57],[46,50,55],[48,52,55]];
  const ROOTS = [41,38,34,36,41,38,34,36];
  const MEL = [
    [0,72,1],[1,74,1],[2,77,2],[4,76,1],[5,74,1],[6,72,2],
    [8,74,1],[9,77,1],[10,81,3],[13,79,1],[14,77,2],
    [16,74,2],[18,77,1],[19,74,1],[20,70,2],[22,74,2],
    [24,72,1],[25,74,1],[26,76,1],[27,77,1],[28,79,4],
    [32,81,1],[33,79,1],[34,77,2],[36,79,1],[37,81,1],[38,84,2],
    [40,81,2],[42,77,1],[43,79,1],[44,81,2],[46,77,2],
    [48,79,1],[49,77,1],[50,74,2],[52,79,1],[53,77,1],[54,74,2],
    [56,76,1],[57,77,1],[58,79,1],[59,76,1],[60,77,4],
  ];
  const melAt = {}; MEL.forEach(m => { melAt[m[0]] = m; });
  let step = 0, loop = 0, nextT = 0, timer = null;
  function schedStep(s, t){
    const bar = Math.floor(s / 8), inBar = s % 8, root = ROOTS[bar], ch = CHORDS[bar];
    if (inBar === 0 || inBar === 4) tone(musicBus, t, root, STEP * 1.6, { type: 'triangle', gain: 0.32, release: 0.08 });
    if (inBar === 2 || inBar === 6) tone(musicBus, t, root + 7, STEP * 1.1, { type: 'triangle', gain: 0.2, release: 0.06 });
    if (inBar % 2 === 1) ch.forEach(n => tone(musicBus, t, n + 12, STEP * 0.45, { type: 'square', gain: 0.018, cutoff: 1600, release: 0.05 }));
    if (inBar === 0 || inBar === 4) thump(musicBus, t, 0.16);
    if (inBar === 2 || inBar === 6) tick(musicBus, t, 0.045, 2400, 0.08);
    tick(musicBus, t, inBar % 2 ? 0.024 : 0.012);
    const m = melAt[s];
    if (m){
      const dur = m[2] * STEP * 0.92;
      if (loop % 2 === 0){
        bell(musicBus, t, m[1] + 12, 0.08, Math.max(0.5, dur * 2));
        tone(musicBus, t, m[1], dur, { type: 'triangle', gain: 0.06, release: 0.1 });
      } else {
        tone(musicBus, t, m[1], dur, { type: 'square', gain: 0.045, cutoff: 2400, release: 0.08 });
        tone(musicBus, t, m[1], dur, { type: 'triangle', gain: 0.06, release: 0.08, detune: 6 });
      }
    }
  }
  function startMusic(){
    if (!ctx || timer) return;
    nextT = ctx.currentTime + 0.1;
    timer = setInterval(() => {
      while (nextT < ctx.currentTime + 0.15){ schedStep(step, nextT); nextT += STEP; step++; if (step >= 64){ step = 0; loop++; } }
    }, 30);
  }
  function duck(to, sec = 0.4){
    if (!ctx) return;
    const t = ctx.currentTime; musicDuck.gain.cancelScheduledValues(t);
    musicDuck.gain.setValueAtTime(musicDuck.gain.value, t); musicDuck.gain.linearRampToValueAtTime(to, t + sec);
  }

  /* ---------- 烤箱轟轟聲（持續音，可調強度） ---------- */
  let rum = null;
  function rumbleStart(){
    if (!ctx || !sfxOn || rum) return;
    const t = ctx.currentTime;
    const n = noise(); n.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260;
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 52;
    const olp = ctx.createBiquadFilter(); olp.type = 'lowpass'; olp.frequency.value = 180;
    const trem = ctx.createOscillator(); trem.frequency.value = 9;
    const tremG = ctx.createGain(); tremG.gain.value = 0.25;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.4);
    const og = ctx.createGain(); og.gain.value = 0.5;
    trem.connect(tremG).connect(g.gain);
    n.connect(lp).connect(g); o.connect(olp).connect(og).connect(g);
    g.connect(sfxBus);
    n.start(t); o.start(t); trem.start(t);
    rum = { n, o, trem, g, lp, olp };
  }
  function rumbleLevel(x){ // 0..1
    if (!rum) return;
    const t = ctx.currentTime;
    rum.g.gain.setTargetAtTime(0.16 + x * 0.22, t, 0.15);
    rum.lp.frequency.setTargetAtTime(260 + x * 900, t, 0.15);
    rum.o.frequency.setTargetAtTime(52 + x * 30, t, 0.2);
    rum.trem.frequency.setTargetAtTime(9 + x * 14, t, 0.2);
  }
  function rumbleStop(fast){
    if (!rum) return;
    const r = rum; rum = null; const t = ctx.currentTime;
    r.g.gain.cancelScheduledValues(t); r.g.gain.setValueAtTime(r.g.gain.value, t);
    r.g.gain.linearRampToValueAtTime(0.0001, t + (fast ? 0.05 : 0.4));
    setTimeout(() => { try { r.n.stop(); r.o.stop(); r.trem.stop(); } catch {} }, 600);
  }

  /* ---------- 開獎小曲 ---------- */
  const J = 0.125;
  const SONG = {
    1: { notes: [[0,72,1],[1,76,1],[2,79,4]], chords: [[2,[60,64,67],4,48]], cym: [] },
    2: { notes: [[0,67,1],[1,67,1],[2,67,1],[3,72,4]], chords: [[3,[60,64,67],4,48]], cym: [3] },
    3: { notes: [[0,67,1],[1,67,1],[2,67,1],[3,72,3],[6,76,1],[7,79,1],[8,84,6]], chords: [[3,[60,64,67],3,48],[8,[64,67,72],6,48]], cym: [8] },
    4: { notes: [[0,67,1],[1,67,1],[2,67,1],[3,72,3],[6,76,1],[7,79,1],[8,84,6]], chords: [[3,[60,64,67],3,48],[8,[64,67,72],6,48]], cym: [8] },
    5: { notes: [[0,67,1],[1,67,1],[2,67,1],[3,72,3],[6,76,1],[7,79,1],[8,84,5],[14,69,1],[15,69,1],[16,69,1],[17,74,2],[19,78,1],[20,81,1],[21,86,9]],
         chords: [[3,[60,64,67],3,48],[8,[64,67,72],5,48],[17,[62,66,69],2,50],[21,[66,69,74],9,50]], cym: [8,21] },
  };
  function lead(t, m, dur, g){
    tone(sfxBus, t, m, dur, { type: 'square', gain: g * 0.55, cutoff: 3200, release: 0.12 });
    tone(sfxBus, t, m, dur, { type: 'triangle', gain: g, release: 0.12, detune: 5 });
    tone(sfxBus, t, m + 12, dur, { type: 'sine', gain: g * 0.35, release: 0.1 });
  }
  function cymbal(t, len = 1.2, gain = 0.09){ tick(sfxBus, t, gain, 5000, len); tick(sfxBus, t, gain * 0.6, 9000, len * 0.7); }
  function jingle(n){
    if (!ctx || !sfxOn) return 0;
    const t0 = ctx.currentTime + 0.04, vol = 0.11 + n * 0.012, S = SONG[n];
    let last = 0;
    S.notes.forEach(([st, m, len]) => { lead(t0 + st * J, m, len * J * 0.95, vol); last = Math.max(last, st + len); });
    S.chords.forEach(([st, ch, len, bass]) => {
      ch.forEach(m => tone(sfxBus, t0 + st * J, m, len * J, { type: 'triangle', gain: 0.06, attack: 0.01, release: 0.25 }));
      tone(sfxBus, t0 + st * J, bass, len * J, { type: 'triangle', gain: 0.26, release: 0.2 });
      thump(sfxBus, t0 + st * J, 0.3);
    });
    S.cym.forEach(st => cymbal(t0 + st * J, n === 5 ? 1.6 : 1.1));
    const end = t0 + last * J;
    const spark = [0, 3, 4, 6, 8, 14][n];
    for (let i = 0; i < spark; i++) bell(sfxBus, end - 0.4 + i * 0.06, 96 + [0, 4, 7][i % 3] + (n === 5 ? 2 : 0), 0.045, 0.45);
    return end - ctx.currentTime + 0.3;
  }

  /* ---------- 對外介面 ---------- */
  let tickTimer = null;
  window.RSND = {
    unlock,
    ignite(){ // 按下開始：轉旋鈕、點火
      unlock(); duck(0.06, 0.4);
      if (!ctx || !sfxOn) return;
      const t = ctx.currentTime;
      tick(sfxBus, t, 0.25, 1500, 0.05); tick(sfxBus, t + 0.09, 0.2, 2200, 0.04);
      whoosh(t + 0.15, 0.45, 0.22, 300, 1800);
      bell(sfxBus, t + 0.05, 84, 0.12, 0.6);
      rumbleStart();
    },
    timer(on){ // 計時器滴答
      clearInterval(tickTimer); tickTimer = null;
      if (!on || !ctx) return;
      let k = 0;
      tickTimer = setInterval(() => { if (sfxOn) tick(sfxBus, ctx.currentTime, 0.12, 3500, 0.03); k++; }, 210);
    },
    heat(x){ rumbleLevel(x); },
    levelUp(i){ // 光變色：一次比一次高
      if (!ctx || !sfxOn) return;
      const t = ctx.currentTime, base = 72 + i * 3;
      [0, 4, 7, 12].forEach((d, k) => bell(sfxBus, t + k * 0.05, base + d, 0.1, 0.6));
      thump(sfxBus, t, 0.22, 220, 90);
      play('bounce', { gain: 0.6, rate: 0.9 + i * 0.08 });
    },
    whistle(sec = 1){ // 快爆開前的水壺哨音
      if (!ctx || !sfxOn) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(2600, t + sec);
      const v = ctx.createOscillator(); v.frequency.value = 18; const vg = ctx.createGain(); vg.gain.value = 30; v.connect(vg).connect(o.frequency);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.06, t + sec * 0.8); g.gain.linearRampToValueAtTime(0.0001, t + sec);
      o.connect(g).connect(sfxBus); o.start(t); v.start(t); o.stop(t + sec + 0.05); v.stop(t + sec + 0.05);
      whoosh(t, sec, 0.12, 600, 5000);
    },
    burst(n){ // 烤箱門爆開
      RSND.timer(false); rumbleStop(true);
      if (!ctx || !sfxOn) return;
      const t = ctx.currentTime;
      thump(sfxBus, t, 0.5, 180, 40);
      play('snap', { gain: 1 }); play('poof', { gain: 0.9, rate: 0.9 });
      if (n >= 4) play('twang', { gain: 0.6, rate: n === 5 ? 1.25 : 1 });
      cymbal(t + 0.02, 1.4, 0.12);
    },
    reveal(n){ // 卡片出現
      play('pop-' + n, { gain: 0.8 });
      duck(0.04, 0.15);
      const len = jingle(n) || 1;
      setTimeout(() => duck(0.24, 0.8), len * 1000);
    },
    swoosh(){ play('swoosh', { gain: 0.8 }); },
    tap(){ play(['hover-1','hover-2','hover-3'][Math.floor(Math.random() * 3)], { gain: 0.6 }); },
    abort(){ RSND.timer(false); rumbleStop(); duck(0.24, 0.6); },
    get musicOn(){ return musicOn; },
    get sfxOn(){ return sfxOn; },
    setMusic(v){ musicOn = v; SS('raffleMusic', v ? '1' : '0'); unlock(); if (ctx){ const t = ctx.currentTime; musicBus.gain.cancelScheduledValues(t); musicBus.gain.setTargetAtTime(v ? 1 : 0, t, 0.08); } },
    setSfx(v){ sfxOn = v; SS('raffleSfx', v ? '1' : '0'); unlock(); if (ctx) sfxBus.gain.value = v ? 1 : 0; if (!v) rumbleStop(true); },
  };
})();
