// 抹茶烤箱抽獎：畫面流程
const $ = id => document.getElementById(id);
const TIERS = {
  5: { name: '頭獎', amt: 50000, count: 1, color: '#ff7ab8', stars: 5, film: '極道浪漫片・牡丹 × 蓮' },
  4: { name: '二獎', amt: 30000, count: 2, color: '#ffc93c', stars: 4, film: '大正時代劇・蓮' },
  3: { name: '三獎', amt: 10000, count: 3, color: '#b07cff', stars: 3, film: '賽博科幻片・真央' },
  2: { name: '四獎', amt: 5000, count: 10, color: '#ff8fc4', stars: 2, film: '夜櫻愛情片・蓮' },
  1: { name: '五獎', amt: 2000, count: 34, color: '#ff4d6d', stars: 1, film: '港片黑幫・牡丹' },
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
    return `<div class="prow${l ? '' : ' out'}"><span class="dot" style="${dot}"></span><b>${T.name}</b><span class="amt">${fmt(T.amt)} 翅</span><span class="left">剩 ${l} / ${T.count}</span></div>`;
  }).join('');
}

/* ---------- 跑馬燈 ---------- */
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let lastTicker = '';
function renderTicker(){
  const left = state.left;
  const items = [];
  if (!state.open && state.notice) items.push(`<span>⏰ <em>${esc(state.notice)}</em></span>`);
  state.wins.forEach(w => items.push(`<span>★ 恭喜 <em>${esc(w.id)}</em> 烤出 <em class="w${w.tier}">${TIERS[w.tier].name} ${fmt(TIERS[w.tier].amt)} 翅</em>！</span>`));
  const total = Object.values(left).reduce((a, b) => a + b, 0);
  if (!total) items.push('<span>50 份獎品全部出爐了，謝謝大家！還沒抽到的可以登記候補</span>');
  else {
    if (left[5] > 0) items.push(`<span>頭獎 <em class="w5">50,000 翅</em> 還在烤箱裡，誰會把它烤出來？</span>`);
    if (left[4] > 0) items.push(`<span>二獎 <em class="w4">30,000 翅</em> 還沒出爐</span>`);
    items.push(`<span>烤箱裡還剩 <em>${total}</em> 份獎品</span>`);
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
  if (!state.open){ go.disabled = true; go.textContent = '尚未開放'; $('hint').textContent = state.notice || '還沒開放抽獎喔'; return; }
  if (state.lockDevice && !TEST && ls.get('raffleMine2', null)){ go.disabled = true; go.textContent = '這台裝置抽過了'; $('hint').textContent = '每台裝置只能抽一次。按下面「再看一次我的獎卡」可以重新截圖。'; return; }
  if (!total){ go.textContent = '登記候補'; $('hint').textContent = '50 份獎品都出爐了。輸入鴨答 ID 可以登記候補，有人沒通過驗證時，抹茶會從候補名單重抽，抽中會另外通知。'; go.disabled = !input.value.trim(); return; }
  go.textContent = '開始烘烤！'; $('hint').textContent = '每個鴨答 ID 只能抽一次。抽到的畫面請截圖保存。';
  go.disabled = !input.value.trim();
}
input.addEventListener('input', syncGo);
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
    toast(r.reason === 'soldout' ? WHY.wait : (WHY[r.reason] || WHY.error));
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

const WHY = {
  used: '這個鴨答 ID 已經抽過了喔',
  device: '這台裝置已經抽過了，每台裝置只能抽一次',
  closed: '還沒開放抽獎喔',
  soldout: '50 份獎品剛好全部出爐了！已經幫你登記候補，有人沒通過驗證時會從候補名單重抽',
  wait: '已經幫你登記候補了！有人沒通過驗證時會從候補名單重抽，抽中會另外通知',
  busy: '排隊的人有點多，請再按一次',
  badid: 'ID 好像怪怪的，再檢查一下',
  net: '連線出了點問題，請再試一次',
  error: '烤箱卡住了，請再試一次',
};
function cancelDraw(res){
  RSND.abort();
  oven.classList.remove('cook', 'shake');
  setGlow('#fff2c9', 0);
  flip(() => document.body.classList.remove('drawing'));
  $('tapme').style.display = '';
  toast(WHY[res.reason] || WHY.error);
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
  $('rName').textContent = T.name;
  $('rFilm').textContent = T.film;
  $('rStars').textContent = '★'.repeat(T.stars);
  $('rAmt').innerHTML = `${fmt(T.amt)}<small>翅</small>`;
  $('rNo').textContent = 'No.' + res.no;
  $('rWho').textContent = '鴨答 ID：' + id;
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
  const m = ls.get('raffleMine2', null); if (!m) return;
  document.body.classList.add('drawing');
  root.setProperty('--tierC', TIERS[m.tier].color);
  document.body.classList.toggle('rainbow', m.tier === 5);
  oven.classList.add('burst');
  showCard(m.id, { tier: m.tier, no: m.no });
});
