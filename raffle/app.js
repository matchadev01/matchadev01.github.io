// 抹茶烤箱抽獎：畫面流程
const $ = id => document.getElementById(id);
const TIERS = {
  5: { name: '頭獎', amt: 50000, count: 1, color: '#ff7ab8', stars: 5 },
  4: { name: '二獎', amt: 30000, count: 1, color: '#ffc93c', stars: 4 },
  3: { name: '三獎', amt: 10000, count: 3, color: '#b07cff', stars: 3 },
  2: { name: '四獎', amt: 5000, count: 10, color: '#ff8fc4', stars: 2 },
  1: { name: '五獎', amt: 2000, count: 35, color: '#ff4d6d', stars: 1 },
};
// 烤箱光一路升級的顏色（五獎紅、四獎粉、三獎紫、二獎金、頭獎彩虹）
const GLOW = { 1: '#ff5c7a', 2: '#ff9ad0', 3: '#b98bff', 4: '#ffd34d', 5: '#ff7ab8' };
const fmt = n => n.toLocaleString('en-US');
const wait = ms => new Promise(r => setTimeout(r, ms));
const root = document.documentElement.style;

/* ---------- 後台（小樣先用假的） ---------- */
// 正式版會換成呼叫 Google 試算表後台：送出 ID，回傳 {no, tier} 或已抽過、已抽完
let forceTier = 0;
const Mock = {
  left(){ try { return JSON.parse(localStorage.getItem('raffleMockLeft')) || null; } catch { return null; } },
  async draw(id){
    await wait(300);
    let left = this.left() || { 5: 1, 4: 1, 3: 3, 2: 10, 1: 35 };
    let tier = forceTier;
    if (!tier){
      const pool = []; for (const t in left) for (let i = 0; i < left[t]; i++) pool.push(+t);
      if (!pool.length){ left = { 5: 1, 4: 1, 3: 3, 2: 10, 1: 35 }; for (const t in left) for (let i = 0; i < left[t]; i++) pool.push(+t); }
      tier = pool[Math.floor(Math.random() * pool.length)];
    }
    if (left[tier] > 0) left[tier]--;
    try { localStorage.setItem('raffleMockLeft', JSON.stringify(left)); } catch {}
    return { ok: true, tier, no: String(1000 + Math.floor(Math.random() * 9000)), left };
  },
};

function renderList(left){
  left = left || Mock.left() || {};
  $('plist').innerHTML = [5, 4, 3, 2, 1].map(t => {
    const T = TIERS[t], l = left[t] ?? T.count;
    const dot = t === 5 ? 'background:conic-gradient(#ff5fa2,#ffd84d,#7dffb0,#5ee0ff,#b98bff,#ff5fa2)' : `background:${T.color}`;
    return `<div class="prow"><span class="dot" style="${dot}"></span><b>${T.name}</b><span class="amt">${fmt(T.amt)} 翅</span><span class="left">剩 ${l} / ${T.count}</span></div>`;
  }).join('');
}
renderList();


/* ---------- 跑馬燈 ---------- */
// 正式版從後台抓最近的大獎名單；小樣先記在 localStorage
const BIG = 3; // 三獎以上算大獎
function mask(id){ const a = [...id]; if (a.length <= 2) return a[0] + '*'; if (a.length <= 4) return a[0] + '*'.repeat(a.length - 2) + a[a.length - 1]; return a.slice(0, 2).join('') + '*'.repeat(Math.min(4, a.length - 3)) + a[a.length - 1]; }
function winners(){ try { return JSON.parse(localStorage.getItem('raffleMockWins')) || []; } catch { return []; } }
function addWinner(id, tier){ const w = winners(); w.unshift({ id: mask(id), tier, at: Date.now() }); try { localStorage.setItem('raffleMockWins', JSON.stringify(w.slice(0, 20))); } catch {} }
function renderTicker(left){
  left = left || Mock.left() || { 5: 1, 4: 1, 3: 3, 2: 10, 1: 35 };
  const items = winners().map(w => `<span>★ 恭喜 <em>${w.id}</em> 烤出 <em class="w${w.tier}">${TIERS[w.tier].name} ${fmt(TIERS[w.tier].amt)} 翅</em>！</span>`);
  const total = Object.values(left).reduce((a, b) => a + b, 0);
  if (left[5] > 0) items.push(`<span>頭獎 <em class="w5">50,000 翅</em> 還在烤箱裡，誰會把它烤出來？</span>`);
  if (left[4] > 0) items.push(`<span>二獎 <em class="w4">30,000 翅</em> 還沒出爐</span>`);
  items.push(`<span>烤箱裡還剩 <em>${total}</em> 份獎品</span>`);
  const run = $('run');
  run.innerHTML = items.join('');
  run.style.setProperty('--dur', Math.max(14, items.length * 7) + 's');
  run.style.animation = 'none'; void run.offsetWidth; run.style.animation = '';
}
renderTicker();

/* ---------- 特效層（three.js 背景載入） ---------- */
let vfx = null;
const vfxReady = import('./vfx.js').then(m => { if (m.init($('fx'))) vfx = m; }).catch(e => console.warn('vfx 載入失敗', e));

/* ---------- 輸入 ---------- */
const input = $('cid'), go = $('go');
input.addEventListener('input', () => { go.disabled = !input.value.trim(); });
input.addEventListener('keydown', e => { if (e.key === 'Enter' && !go.disabled) go.click(); });
$('oven').addEventListener('click', () => { if (!document.body.classList.contains('drawing')) { RSND.tap(); input.focus(); } });
document.querySelectorAll('#tbtns button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('#tbtns button').forEach(x => x.classList.remove('on'));
  b.classList.add('on'); forceTier = +b.dataset.t;
  if (!input.value.trim()) { input.value = '測試用ID'; go.disabled = false; }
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
  RSND.ignite();
  flip(() => document.body.classList.add('drawing'));
  $('tapme').style.display = 'none';
  oven.classList.add('cook');
  RSND.timer(true);
  setGlow('#fff2c9', 0.35);

  const res = await Mock.draw(id);
  const n = res.tier, T = TIERS[n];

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

function showCard(id, res){
  const n = res.tier, T = TIERS[n];
  const rv = $('reveal');
  rv.className = 'reveal t' + n;
  $('rName').textContent = T.name;
  $('rStars').textContent = '★'.repeat(T.stars);
  $('rAmt').innerHTML = `${fmt(T.amt)}<small>翅</small>`;
  $('rNo').textContent = 'No.' + res.no;
  $('rWho').textContent = '鴨答 ID：' + id;
  const card = $('card'); card.style.animation = 'none'; void card.offsetWidth; card.style.animation = '';
  const after = rv.querySelector('.after'); after.style.animation = 'none'; void after.offsetWidth; after.style.animation = '';
  document.body.classList.add('revealed');
  if (vfx) vfx.play(n);
  setTimeout(() => { RSND.swoosh(); }, 750);
  setTimeout(() => RSND.reveal(n), 1150);
  confetti(n);
  renderList(res.left);
  if (n >= BIG) addWinner(id, n);
  setTimeout(() => { renderTicker(res.left); if (n >= BIG) $('ticker').classList.add('hot'); }, 1500);
  $('ticker').classList.remove('hot');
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

$('again').addEventListener('click', () => {
  if (vfx) vfx.stop();
  RSND.abort();
  $('confetti').innerHTML = '';
  document.body.classList.remove('revealed', 'rainbow');
  flip(() => document.body.classList.remove('drawing'));
  oven.classList.remove('burst', 'shake', 'cook');
  setGlow('#fff2c9', 0);
  $('tapme').style.display = '';
});
