/**
 * 色戀營業中 100K 抹茶烤箱抽獎：後台
 * 獨立的 Apps Script 專案，用 SHEET_ID 開試算表；發布成「網頁應用程式」，執行身分選自己，存取權選「所有人」。
 *
 * 試算表會自動建兩個分頁：
 *   抽獎紀錄：每抽一次多一列（時間、鴨答ID、號碼、獎項、翅膀、比對用ID）
 *   設定：B1 打勾才開放抽獎；B2 是還沒開放時顯示在網頁上的公告；B4 打勾後一台裝置只能抽一次
 *   候補名單：50 份抽完後還來抽的人（B1 要保持打勾才會收）。有人沒通過驗證時，執行 redrawOne 從這裡重抽一位
 *   領獎回傳：中獎者從領獎頁送出的資料；截圖存在雲端硬碟「色戀100K領獎截圖」資料夾
 *
 * 正式開始前，把「抽獎紀錄」第 2 列以下的測試資料整列刪掉就能歸零。
 */

const PRIZES = {
  5: { name: '頭獎', amt: 50000, count: 1 },
  4: { name: '二獎', amt: 30000, count: 2 },
  3: { name: '三獎', amt: 10000, count: 3 },
  2: { name: '四獎', amt: 5000, count: 10 },
  1: { name: '五獎', amt: 2000, count: 34 },
};
const SHEET_ID = '1yhTMbuAlNbais6jdCI8TBtaXPQXaSe_YNv_WhFEdhrg';
const LOG = '抽獎紀錄';
const CONF = '設定';
const WAIT = '候補名單';
const CLAIM = '領獎回傳';
const FOLDER = '色戀100K領獎截圖';
const MIN_ROUNDS = 100;
const BIG = 3; // 三獎以上上跑馬燈

function doGet(e) {
  const p = (e && e.parameter) || {};
  let out;
  try {
    out = p.a === 'draw' ? draw_(p.id, p.d) : p.a === 'find' ? find_(p.id) : status_();
  } catch (err) {
    out = { ok: false, reason: 'error', msg: String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  let out;
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    out = body.a === 'claim' ? claim_(body) : { ok: false, reason: 'bad' };
  } catch (err) {
    out = { ok: false, reason: 'error', msg: String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function claimSheet_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let sh = ss.getSheetByName(CLAIM);
  if (!sh) {
    sh = ss.insertSheet(CLAIM);
    sh.appendRow(['時間', '鴨答ID', '號碼', '獎項', '翅膀', '合計回合',
      '角色1', '回合1', '連結1', '角色2', '回合2', '連結2', '角色3', '回合3', '連結3',
      '截圖資料夾', '截圖張數', '審核（自己填）']);
    sh.setFrozenRows(1);
    sh.getRange('B:C').setNumberFormat('@');
  }
  return sh;
}

function txt_(v) { v = String(v); return /^[=+\-@]/.test(v) ? "'" + v : v; }

function claim_(b) {
  const id = String(b.id || '').trim();
  const no = String(b.no || '').trim().replace(/^No\.?/i, '');
  if (!id || !/^\d{4}$/.test(no)) return { ok: false, reason: 'badinput' };
  const chats = (Array.isArray(b.chats) ? b.chats : []).slice(0, 3).map(c => ({
    name: String(c.name || '').trim().slice(0, 60),
    rounds: Math.max(0, Math.floor(Number(c.rounds) || 0)),
    link: String(c.link || '').trim().slice(0, 500),
    images: (Array.isArray(c.images) ? c.images : []).slice(0, 4),
  })).filter(c => c.name || c.rounds || c.link || c.images.length);
  if (!chats.length) return { ok: false, reason: 'nochat' };
  if (chats.some(c => !c.name || !c.rounds || (!c.link && !c.images.length))) return { ok: false, reason: 'incomplete' };
  const total = chats.reduce((a, c) => a + c.rounds, 0);
  if (total < MIN_ROUNDS) return { ok: false, reason: 'rounds', total };

  // 號碼和 ID 要對得上抽獎紀錄
  const { log } = ensure_();
  const key = norm_(id);
  const row = rows_(log).find(r => String(r[5]) === key && String(r[2]) === no);
  if (!row) return { ok: false, reason: 'nomatch' };

  // 存截圖
  let folderUrl = '', count = 0;
  const imgs = [];
  chats.forEach((c, i) => c.images.forEach((d, j) => imgs.push({ d, name: `${no}_${i + 1}-${j + 1}_${c.name}` })));
  if (imgs.length) {
    const it = DriveApp.getFoldersByName(FOLDER);
    const root = it.hasNext() ? it.next() : DriveApp.createFolder(FOLDER);
    const sub = root.createFolder(`${no}_${id}_${Utilities.formatDate(new Date(), 'Asia/Taipei', 'MMdd-HHmm')}`);
    imgs.forEach(({ d, name }) => {
      const m = String(d).match(/^data:(image\/[a-z+]+);base64,(.+)$/);
      if (!m) return;
      const ext = m[1].split('/')[1].replace('jpeg', 'jpg');
      sub.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), m[1], `${name}.${ext}`));
      count++;
    });
    folderUrl = sub.getUrl();
  }

  const sh = claimSheet_();
  const cells = [];
  for (let i = 0; i < 3; i++) {
    const c = chats[i];
    cells.push(c ? txt_(c.name) : '', c ? c.rounds : '', c ? txt_(c.link) : '');
  }
  const safe = /^[=+\-@]/.test(id) ? "'" + id : id;
  sh.appendRow([new Date(), safe, no, row[3], row[4], total, ...cells, folderUrl, count, '']);
  return { ok: true, prize: row[3], amt: row[4], total };
}

function ensure_() {
  const ss = SpreadsheetApp.openById(SHEET_ID);
  let log = ss.getSheetByName(LOG);
  if (!log) {
    log = ss.insertSheet(LOG);
    log.appendRow(['時間', '鴨答ID', '號碼', '獎項', '翅膀', '比對用ID', '裝置碼']);
    log.setFrozenRows(1);
    log.getRange('A:A').setNumberFormat('yyyy/mm/dd hh:mm:ss');
    log.getRange('B:C').setNumberFormat('@');
    log.getRange('F:F').setNumberFormat('@');
  }
  let conf = ss.getSheetByName(CONF);
  if (!conf) {
    conf = ss.insertSheet(CONF);
    conf.getRange('A1:B3').setValues([
      ['開放抽獎', false],
      ['公告', '開放時間稍後公布，敬請期待！'],
      ['說明', 'B1 打勾就開放抽獎，取消打勾就暫停。B2 是還沒開放時網頁上顯示的文字。'],
    ]);
    conf.getRange('B1').insertCheckboxes();
    conf.setColumnWidth(2, 420);
  }
  let wait = ss.getSheetByName(WAIT);
  if (!wait) {
    wait = ss.insertSheet(WAIT);
    wait.appendRow(['時間', '鴨答ID', '比對用ID', '重抽結果']);
    wait.setFrozenRows(1);
    wait.getRange('A:A').setNumberFormat('yyyy/mm/dd hh:mm:ss');
    wait.getRange('B:C').setNumberFormat('@');
  }
  // 舊版試算表補上新欄位
  if (log.getRange('G1').getValue() === '') log.getRange('G1').setValue('裝置碼');
  if (conf.getRange('A4').getValue() === '') {
    conf.getRange('A4').setValue('一台裝置只能抽一次');
    conf.getRange('B4').insertCheckboxes();
    conf.getRange('B3').setValue('B1 打勾就開放抽獎，取消打勾就暫停。B2 是還沒開放時網頁上顯示的文字。B4 打勾後同一台裝置只能抽一次（測試時可以先不勾）。');
  }
  return { log, conf, wait };
}

function rows_(log) {
  const n = log.getLastRow();
  if (n < 2) return [];
  return log.getRange(2, 1, n - 1, 7).getValues().filter(r => r[1] !== '');
}

const NAME2TIER = Object.fromEntries(Object.entries(PRIZES).map(([t, v]) => [v.name, +t]));

function left_(rows) {
  const left = {};
  for (const t in PRIZES) left[t] = PRIZES[t].count;
  rows.forEach(r => { const t = NAME2TIER[r[3]]; if (t) left[t]--; });
  for (const t in left) left[t] = Math.max(0, left[t]);
  return left;
}

function norm_(id) {
  return String(id).trim().replace(/^@/, '').replace(/\s+/g, '').toLowerCase();
}

function mask_(id) {
  const a = Array.from(String(id));
  if (a.length <= 2) return a[0] + '*';
  if (a.length <= 4) return a[0] + '*'.repeat(a.length - 2) + a[a.length - 1];
  return a.slice(0, 2).join('') + '*'.repeat(Math.min(4, a.length - 3)) + a[a.length - 1];
}

function wins_(rows) {
  return rows
    .filter(r => (NAME2TIER[r[3]] || 0) >= BIG)
    .reverse()
    .slice(0, 20)
    .map(r => ({ id: mask_(r[1]), tier: NAME2TIER[r[3]] }));
}

function status_() {
  const { log, conf } = ensure_();
  const rows = rows_(log);
  return {
    ok: true,
    open: conf.getRange('B1').getValue() === true,
    lockDevice: conf.getRange('B4').getValue() === true,
    notice: String(conf.getRange('B2').getValue() || ''),
    left: left_(rows),
    wins: wins_(rows),
    drawn: rows.length,
  };
}

// 查自己的獎卡：只讀不寫。抽過回傳獎項和號碼，在候補名單回傳 waiting，都沒有回傳 none
function find_(rawId) {
  const id = String(rawId || '').trim();
  if (!id || id.length > 40) return { ok: false, reason: 'badid' };
  const { log, wait } = ensure_();
  const key = norm_(id);
  const r = rows_(log).find(x => String(x[5]) === key);
  if (r) return { ok: true, id: String(r[1]).replace(/^@/, ''), tier: NAME2TIER[r[3]], no: String(r[2]) };
  const n = wait.getLastRow();
  const keys = n < 2 ? [] : wait.getRange(2, 3, n - 1, 1).getValues().map(x => String(x[0]));
  return { ok: false, reason: keys.includes(key) ? 'waiting' : 'none' };
}

function draw_(rawId, rawDev) {
  const dev = String(rawDev || '').replace(/[^a-z0-9-]/gi, '').slice(0, 40);
  const id = String(rawId || '').trim();
  if (!id || id.length > 40) return { ok: false, reason: 'badid' };
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return { ok: false, reason: 'busy' };
  try {
    const { log, conf, wait } = ensure_();
    if (conf.getRange('B1').getValue() !== true) {
      return { ok: false, reason: 'closed', notice: String(conf.getRange('B2').getValue() || '') };
    }
    const rows = rows_(log);
    const key = norm_(id);
    if (rows.some(r => String(r[5]) === key)) return { ok: false, reason: 'used' };
    if (conf.getRange('B4').getValue() === true && dev && rows.some(r => String(r[6]) === dev)) return { ok: false, reason: 'device' };

    const left = left_(rows);
    const pool = [];
    for (const t in left) for (let i = 0; i < left[t]; i++) pool.push(+t);
    if (!pool.length) {
      // 抽完了：登記候補（同一個 ID 只登記一次）
      const n = wait.getLastRow();
      const keys = n < 2 ? [] : wait.getRange(2, 3, n - 1, 1).getValues().map(r => String(r[0]));
      if (!keys.includes(key)) {
        const safeW = /^[=+\-@]/.test(id) ? "'" + id : id;
        wait.appendRow([new Date(), safeW, key, '']);
      }
      return { ok: false, reason: 'soldout', waitlisted: true, left };
    }

    const tier = pool[Math.floor(Math.random() * pool.length)];
    const usedNo = new Set(rows.map(r => String(r[2])));
    let no;
    do { no = String(1000 + Math.floor(Math.random() * 9000)); } while (usedNo.has(no));

    const safe = /^[=+\-@]/.test(id) ? "'" + id : id;
    log.appendRow([new Date(), safe, no, PRIZES[tier].name, PRIZES[tier].amt, key, dev]);
    SpreadsheetApp.flush();
    left[tier]--;
    rows.push([null, id, no, PRIZES[tier].name, PRIZES[tier].amt, key, dev]);
    return { ok: true, tier, no, left, wins: wins_(rows) };
  } finally {
    lock.releaseLock();
  }
}

// 在編輯器手動執行一次，會先建好兩個分頁並跳出授權
function setup() {
  ensure_();
}

// 有人沒通過驗證時，在編輯器上方選 redrawOne 再按「執行」：
// 從「候補名單」還沒抽過的人裡隨機抽一位，在 D 欄寫上「重抽抽中」和時間，結果也會顯示在執行記錄
function redrawOne() {
  const { wait } = ensure_();
  const n = wait.getLastRow();
  if (n < 2) { Logger.log('候補名單是空的'); return; }
  const rows = wait.getRange(2, 1, n - 1, 4).getValues();
  const idx = rows.map((r, i) => (r[3] === '' ? i : -1)).filter(i => i >= 0);
  if (!idx.length) { Logger.log('候補名單的人都抽過了'); return; }
  const i = idx[Math.floor(Math.random() * idx.length)];
  const when = Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy/MM/dd HH:mm');
  wait.getRange(i + 2, 4).setValue('重抽抽中 ' + when);
  Logger.log('重抽抽中：' + rows[i][1] + '（候補名單第 ' + (i + 2) + ' 列）');
}
