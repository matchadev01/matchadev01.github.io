// 抹茶烤箱抽獎：畫面流程
const $ = id => document.getElementById(id);
const tr = I18N.t, tn = n => tr('tier' + n);
const TIERS = {
  5: { amt: 50000, count: 1, color: '#ff7ab8', stars: 5 },
  4: { amt: 30000, count: 2, color: '#ffc93c', stars: 4 },
  3: { amt: 10000, count: 3, color: '#b07cff', stars: 3 },
  2: { amt: 5000, count: 10, color: '#ff8fc4', stars: 2 },
  1: { amt: 2000, count: 34, color: '#ff4d6d', stars: 1 },
};
// 烤箱光一路升級的顏色（五獎紅、四獎粉、三獎紫、二獎金、頭獎彩虹）
const GLOW = { 1: '#ff5c7a', 2: '#ff9ad0', 3: '#b98bff', 4: '#ffd34d', 5: '#ff7ab8' };
const fmt = n => n.toLocaleString('en-US');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = document.documentElement.style;

/* ---------- 後台 ---------- */
// API：Google 試算表 Apps Script 網頁應用程式的網址。空白或網址加 ?test 時用假的後台（可以指定獎項、一直抽）
const API = 'https://script.google.com/macros/s/AKfycbwA5VfTqKGPr0_CX1UGKC23EhrpjjIoV6vPVWU1wuMSxA8wmzl0v8QVGu2Zrv0HsNLc/exec';
const TEST = !API || new URLSearchParams(location.search).has('test');
const FULL = { 5: 1, 4: 2, 3: 3, 2: 10, 1: 34 };
const BIG = 3; // 三獎以上上跑馬燈
function mask(id){ const a = [...id]; if (a.length <= 2) return a[0] + '*'; if (a.length <= 4) return a[0] + '*'.repeat(a.length - 2) + a[a.length - 1]; return a.slice(0, 2).join('') + '*'.repeat(Math.min(4, a.length - 3)) + a[a.length - 1]; }
const ls = { get(k, d){ try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };

let forceTier = 0;
const Mock = {
  async status(){ return { ok: true, open: true, notice: '', left: ls.get('raffleMockLeft', { ...FULL }), wins: ls.get('raffleMockWins', []) }; },
  async find(id){ await wait(300); return id === 'none' ? { ok: false, reason: 'none' } : { ok: true, id, tier: forceTier || 3, no: '4829' }; },
  async draw(id){
    await wait(300);
    let left = ls.get('raffleMockLeft', { ...FULL });
    let tier = forceTier;
    const pool = []; for (const t in left) for (let i = 0; i < left[t]; i++) pool.push(+t);
    if (!pool.length){ left = { ...FULL }; for (const t in left) for (let i = 0; i < left[t]; i++) pool.push(+t); }
    if (!tier) tier = pool[Math.floor(Math.random() * pool.length)];
    if (left[tier] > 0) left[tier]--;
    ls.set('raffleMockLeft', left);
    const wins = ls.get('raffleMockWins', []);
    if (tier >= BIG){ wins.unshift({ id: mask(id), tier }); ls.set('raffleMockWins', wins.slice(0, 20)); }
    return { ok: true, tier, no: String(1000 + Math.floor(Math.random() * 9000)), left, wins: wins.slice(0, 20) };
  },
};
const Live = {
  async get(q){
    const r = await fetch(`${API}?${q}&_=${Date.now()}`, { cache: 'no-store', credentials: 'omit' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  },
  status(){ return this.get('a=status'); },
  find(id){ return this.get('a=find&id=' + encodeURIComponent(id)); },
  draw(id){ return this.get('a=draw&id=' + encodeURIComponent(id) + '&d=' + encodeURIComponent(DEV)); },
};
const Backend = TEST ? Mock : Live;
// 裝置碼：存在這台裝置的瀏覽器裡，後台用來擋同一台裝置換 ID 重抽
const DEV = (() => { let d = ls.get('raffleDev', ''); if (!d){ d = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2)); ls.set('raffleDev', d); } return d; })();
let state = { open: true, lockDevice: false, notice: '', left: { ...FULL }, wins: [] };

function renderList(){
  const left = state.left;
  $('plist').innerHTML = [5, 4, 3, 2, 1].map(t => {
    const T = TIERS[t], l = left[t] ?? T.count;
    const dot = t === 5 ? 'background:conic-gradient(#ff5fa2,#ffd84d,#7dffb0,#5ee0ff,#b98bff,#ff5fa2)' : `background:${T.color}`;
    return `<div class="prow${l ? '' : ' out'}"><span class="dot" style="${dot}"></span><b>${tn(t)}</b><span class="amt">${fmt(T.amt)} ${tr('wing')}</span><span class="left">${tr('left', l, T.count)}</span></div>`;
  }).join('');
}

/* ---------- 跑馬燈 ---------- */
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let lastTicker = '';
function renderTicker(){
  const left = state.left;
  const items = [];
  if (!state.open && state.notice && I18N.lang === 'zh') items.push(`<span>⏰ <em>${esc(state.notice)}</em></span>`);
  state.wins.forEach(w => items.push(`<span>${tr('tkWin', `<em>${esc(w.id)}</em>`, `<em class="w${w.tier}">${tn(w.tier)} ${fmt(TIERS[w.tier].amt)} ${tr('wing')}</em>`)}</span>`));
  const total = Object.values(left).reduce((a, b) => a + b, 0);
  if (!total) items.push(`<span>${tr('tkOut')}</span>`);
  else {
    if (left[5] > 0) items.push(`<span>${tr('tk5', `<em class="w5">50,000 ${tr('wing')}</em>`)}</span>`);
    if (left[4] > 0) items.push(`<span>${tr('tk4', `<em class="w4">30,000 ${tr('wing')}</em>`)}</span>`);
    items.push(`<span>${tr('tkLeft', `<em>${total}</em>`)}</span>`);
  }
  const html = items.join('');
  if (html === lastTicker) return;
  lastTicker = html;
  const run = $('run');
  run.innerHTML = html;
  run.style.setProperty('--dur', Math.max(14, items.length * 7) + 's');
  run.style.animation = 'none'; void run.offsetWidth; run.style.animation = '';
}

function applyState(s){
  if (!s || !s.ok) return;
  ['open', 'lockDevice', 'notice', 'left', 'wins'].forEach(k => { if (s[k] !== undefined) state[k] = s[k]; });
  renderList(); renderTicker(); syncGo();
}
async function refresh(){
  if (document.body.classList.contains('drawing')) return;
  try { applyState(await Backend.status()); } catch (e) { console.warn('讀取後台失敗', e); }
}
renderList(); renderTicker();
refresh();
setInterval(refresh, 20000);

/* ---------- 特效層（three.js 背景載入） ---------- */
let vfx = null, fxT = 0;
const vfxReady = import('./vfx.js').then(m => { if (m.init($('fx'))) vfx = m; }).catch(e => console.warn('vfx 載入失敗', e));

/* ---------- 輸入 ---------- */
const input = $('cid'), go = $('go');
function syncGo(){
  const total = Object.values(state.left).reduce((a, b) => a + b, 0);
  if (!state.open){ go.disabled = true; go.textContent = tr('goClosed'); $('hint').textContent = (I18N.lang === 'zh' && state.notice) || tr('hClosed'); return; }
  if (state.lockDevice && !TEST && ls.get('raffleMine2', null)){ go.disabled = true; go.textContent = tr('goMine'); $('hint').textContent = tr('hMine'); return; }
  if (!total){ go.textContent = tr('goWait'); $('hint').textContent = tr('hWait'); go.disabled = !input.value.trim(); return; }
  go.textContent = tr('go'); $('hint').textContent = tr('hint');
  go.disabled = !input.value.trim();
}
input.addEventListener('input', syncGo);
document.addEventListener('langchange', () => { renderList(); renderTicker(); syncGo(); });
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !go.disabled) go.click(); });
$('oven').addEventListener('click', () => { if (!document.body.classList.contains('drawing')) { RSND.tap(); input.focus(); } });
if (!TEST) $('test').remove(); else $('again').hidden = false;
document.querySelectorAll('#tbtns button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('#tbtns button').forEach(x => x.classList.remove('on'));
  b.classList.add('on'); forceTier = +b.dataset.t;
  if (!input.value.trim()) { input.value = '測試用ID'; syncGo(); }
}));

/* ---------- 抽獎流程 ---------- */
let skipping = false, busy = false;
$('skip').addEventListener('click', () => { skipping = true; });
const step = async ms => { if (!skipping) await wait(ms); };
const oven = $('oven');
function setGlow(color, a){ if (color) root.setProperty('--glow', color); root.setProperty('--glowA', a); }

// 烤箱從原位置滑到畫面中間（或滑回去）
function flip(fn){
  const r0 = oven.getBoundingClientRect();
  fn();
  const r1 = oven.getBoundingClientRect();
  const sx = r0.width / r1.width;
  oven.style.transition = 'none';
  oven.style.transform = `translate(${r0.left - r1.left + (r0.width - r1.width) / 2}px, ${r0.top - r1.top + (r0.height - r1.height) / 2}px) scale(${sx})`;
  void oven.offsetWidth;
  oven.style.transition = 'transform .7s cubic-bezier(.3,1.25,.5,1)';
  oven.style.transform = '';
}
function hop(){ oven.classList.remove('hop'); void oven.offsetWidth; oven.classList.add('hop'); }

go.addEventListener('click', async () => {
  if (busy) return;
  const id = input.value.trim(); if (!id) return;
  busy = true; skipping = false;
  // 抽完了：不跑烤箱，直接登記候補
  if (!Object.values(state.left).reduce((a, b) => a + b, 0)){
    let r; try { r = await Backend.draw(id); } catch (e) { r = { ok: false, reason: 'net' }; }
    busy = false;
    if (r.ok){ location.reload(); return; }
    if (r.reason === 'used'){ findCard(id); return; } // 其實抽過了：直接把獎卡拿出來
    toast(r.reason === 'soldout' ? tr('w_wait') : why(r.reason));
    return;
  }
  RSND.ignite();
  flip(() => document.body.classList.add('drawing'));
  $('tapme').style.display = 'none';
  oven.classList.add('cook');
  RSND.timer(true);
  setGlow('#fff2c9', 0.35);

  let res;
  try { res = await Backend.draw(id); } catch (e) { res = { ok: false, reason: 'net' }; }
  if (!res.ok){ cancelDraw(res); return; }
  const n = res.tier, T = TIERS[n];
  new Image().src = `./cards/t${n}.webp`; // 先載好獎卡圖
  ls.set('raffleMine2', { id, tier: n, no: res.no });

  // 1. 加熱中
  await step(700); setGlow(null, 0.6); RSND.heat(0.2);
  await step(800);
  // 2. 光的顏色一路往上升
  for (let i = 1; i <= n && !skipping; i++){
    document.body.classList.toggle('rainbow', i === 5);
    setGlow(GLOW[i], 0.75 + i * 0.05);
    RSND.levelUp(i); RSND.heat(0.2 + i * 0.15); hop();
    await step(i === n ? 650 : 560);
  }
  document.body.classList.toggle('rainbow', n === 5);
  setGlow(GLOW[n], 1);
  // 3. 搖晃、哨音
  if (!skipping){
    oven.classList.remove('cook'); oven.classList.add('shake');
    RSND.whistle(0.9); RSND.heat(1);
    await step(950);
  }
  // 4. 爆開
  oven.classList.remove('shake', 'cook'); oven.classList.add('burst');
  RSND.burst(n);
  $('flash').classList.remove('on'); void $('flash').offsetWidth; $('flash').classList.add('on');
  root.setProperty('--tierC', T.color);
  await wait(120);
  showCard(id, res);
  busy = false;
});

const why = r => tr('w_' + r) || tr('w_error');
function cancelDraw(res){
  RSND.abort();
  oven.classList.remove('cook', 'shake');
  setGlow('#fff2c9', 0);
  flip(() => document.body.classList.remove('drawing'));
  $('tapme').style.display = '';
  toast(why(res.reason));
  if (res.reason === 'closed' && res.notice !== undefined) state.notice = res.notice;
  if (res.reason === 'closed') state.open = false;
  if (res.left) state.left = res.left;
  busy = false;
  renderList(); renderTicker(); syncGo();
}
let toastT = 0;
function toast(msg){ const t = $('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), msg.length > 30 ? 5500 : 3200); }

function showCard(id, res){
  const n = res.tier, T = TIERS[n];
  const rv = $('reveal');
  rv.className = 'reveal t' + n;
  $('rName').textContent = tn(n);
  $('rFilm').textContent = tr('film' + n);
  $('rStars').textContent = '★'.repeat(T.stars);
  $('rAmt').innerHTML = `${fmt(T.amt)}<small>${tr('wing')}</small>`;
  $('rNo').textContent = 'No.' + res.no;
  $('rWho').textContent = tr('who', id);
  $('formBtn').href = `./claim.html?id=${encodeURIComponent(id)}&no=${encodeURIComponent(res.no)}`;
  const card = $('card'); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
  const after = rv.querySelector('.after'); after.style.animation = 'none'; void after.offsetWidth; after.style.animation = '';
  document.body.classList.add('revealed');
  if (vfx){ const fx = $('fx'); fx.classList.add('on'); const off = () => { clearTimeout(fxT); fx.classList.remove('on'); }; vfx.play(n).then(off); clearTimeout(fxT); fxT = setTimeout(() => { vfx.stop(); off(); }, 8000); }
  setTimeout(() => { RSND.swoosh(); }, 750);
  setTimeout(() => RSND.reveal(n), 1150);
  confetti(n);
  $('ticker').classList.remove('hot');
  if (res.left) setTimeout(() => { applyState({ ok: true, left: res.left, wins: res.wins }); if (n >= BIG) $('ticker').classList.add('hot'); }, 1500);
  $('mine').hidden = false;
}

function confetti(n){
  const box = $('confetti'); box.innerHTML = '';
  const k = [0, 18, 26, 36, 54, 90][n];
  const cols = n === 5 ? ['#ff5fa2', '#ffd84d', '#7dffb0', '#5ee0ff', '#b98bff', '#fff'] : [TIERS[n].color, '#fff', '#9BD14B', '#ffd84d'];
  for (let i = 0; i < k; i++){
    const e = document.createElement('i');
    e.style.left = Math.random() * 100 + 'vw';
    e.style.background = cols[i % cols.length];
    e.style.setProperty('--x', (Math.random() * 120 - 60) + 'px');
    e.style.setProperty('--r', (Math.random() * 900 - 450) + 'deg');
    e.style.animationDuration = (2.2 + Math.random() * 2) + 's';
    e.style.animationDelay = (0.3 + Math.random() * 0.8) + 's';
    box.appendChild(e);
  }
}

function closeCard(){
  if (vfx) vfx.stop();
  $('fx').classList.remove('on');
  RSND.abort();
  $('confetti').innerHTML = '';
  document.body.classList.remove('revealed', 'rainbow');
  flip(() => document.body.classList.remove('drawing'));
  oven.classList.remove('burst', 'shake', 'cook');
  setGlow('#fff2c9', 0);
  $('tapme').style.display = '';
  syncGo();
}
$('again').addEventListener('click', closeCard);
$('close').addEventListener('click', closeCard);

// 再看一次自己的獎卡（截圖不見時用）
const mine = ls.get('raffleMine2', null);
if (mine && !TEST) $('mine').hidden = false;
$('mine').addEventListener('click', () => {
  const m = ls.get('raffleMine2', null) || found; if (m) openCard(m);
});
function openCard(m){
  document.body.classList.add('drawing');
  root.setProperty('--tierC', TIERS[m.tier].color);
  document.body.classList.toggle('rainbow', m.tier === 5);
  oven.classList.add('burst');
  showCard(m.id, { tier: m.tier, no: m.no });
}

// 用鴨答 ID 查獎卡（換瀏覽器、斷線沒看到結果的人用）
let found = null, finding = false;
async function findCard(id){
  if (finding || !id) return;
  finding = true; $('fgo').disabled = true; $('fgo').textContent = tr('fW');
  const msg = $('fmsg'); msg.hidden = true;
  let r; try { r = await Backend.find(id); } catch { r = { ok: false, reason: 'net' }; }
  finding = false; $('fgo').disabled = false; $('fgo').textContent = tr('fB');
  if (r.ok && TIERS[r.tier]){ found = { id: r.id, tier: r.tier, no: r.no }; $('fid').blur(); scrollTo(0, 0); openCard(found); return; }
  msg.textContent = r.reason === 'none' || r.reason === 'waiting' ? tr('f_' + r.reason) : why(r.reason); msg.hidden = false; msg.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
$('find').addEventListener('submit', e => { e.preventDefault(); findCard($('fid').value.trim()); });
