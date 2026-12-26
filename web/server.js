/* ============ EYANVERS — Web Setup Dashboard ============
   Web SETUP/ADMIN saja: isi nomor bot, simpan .env, buat kode pairing.
   (Game & fitur tetap lewat pesan interaktif WhatsApp — bukan web.)
========================================================== */
'use strict';
/* UA global (jalur yang dipakai Railway: npm run hosting) */
try { require('../lib/ua').pasang(); } catch (_) {}
const http = require('http');
const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');
let pairState = { phase: 'idle', code: '', number: '', since: 0 };
let pairEpoch = 0;

const ROOT = path.join(__dirname, '..');
const ENV = path.join(ROOT, '.env');
const PORT = process.env.WEB_PORT || 8080;
let botChild = null;
let botLog = [];
const DASH_USER = process.env.DASHBOARD_USER || '';
const DASH_PASS = process.env.DASHBOARD_PASS || '';
const AUTH_AKTIF = !!(DASH_USER && DASH_PASS);

function bertoken(req) {
  if (!AUTH_AKTIF) return true;
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Basic ')) {
    const [u2, p2] = Buffer.from(auth.slice(6), 'base64').toString().split(':');
    if (u2 === DASH_USER && p2 === DASH_PASS) return true;
  }
  const t = new URL(req.url, 'http://x').searchParams.get('token');
  return t === DASH_PASS;
}
function sessionsDirSafe(env) {
  /* simpan session di /tmp bila di hosting (filesystem (semi)read-only) */
  if (env.SESSION_DIR && env.SESSION_DIR.trim()) return env.SESSION_DIR.trim();
  return process.platform === 'linux' && process.env.NODE_ENV === 'production' ? '/tmp/eyanvers-sessions' : './sessions';
}

/* ---------- util .env ---------- */
function parseEnv() {
  const out = {};
  for (const line of fs.readFileSync(ENV, 'utf8').split('\n')) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) out[m[1]] = m[2];
  }
  return out;
}
function saveEnv(updates) {
  let s = fs.readFileSync(ENV, 'utf8');
  for (const [k, v] of Object.entries(updates)) {
    if (v === undefined || v === null) continue;
    const re = new RegExp('^' + k + '=.*$', 'm');
    if (re.test(s)) s = s.replace(re, k + '=' + String(v).replace(/\n/g, ''));
    else s += '\n' + k + '=' + String(v).replace(/\n/g, '');
  }
  fs.writeFileSync(ENV, s);
}
function json(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(obj));
}

/* ---------- status ---------- */
function getStatus() {
  const env = parseEnv();
  let total = 0, kategori = 0;
  try {
    const reg = require(path.join(ROOT, 'commands'));
    const uniq = new Set([...reg.values()].map(c => c.name));
    total = uniq.size;
    const cats = new Set([...reg.values()].map(c => c.category));
    kategori = cats.size;
  } catch (e) { /* saat web berdiri sendiri */ }
  return {
    botName: env.BOT_NAME || 'EYANVERS',
    ownerName: env.OWNER_NAME || 'Eyan',
    totalPerintah: total,
    kategori,
    sessionAda: fs.existsSync(path.join(ROOT, env.SESSION_DIR || 'sessions')),
    botBerjalan: !!(botChild && botChild.exitCode === null),
    versi: 'Desember 2026',
    siap: !!(env.PAIRING_NUMBER || env.OWNER_NUMBER)
  };
}

/* ---------- halaman ---------- */
function html(cfg, st) {
  cfg = cfg || {}; st = st || {};
  const val = k => String(cfg[k] || '').replace(/"/g, '&quot;');
  const sel = (k, v) => String(cfg[k] || '') === v ? ' selected' : '';
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>EYANVERS — Setup Dashboard</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; font-family:'Segoe UI',system-ui,sans-serif; }
  body { background:linear-gradient(135deg,#0f2027,#203a43,#2c5364); min-height:100vh; color:#eaf6ff; padding:24px; }
  .wrap { max-width:920px; margin:0 auto; }
  header { text-align:center; padding:26px 0 18px; }
  header h1 { font-size:30px; letter-spacing:4px; background:linear-gradient(90deg,#ffd700,#ff9d6c,#ff6bcb,#8be9fd); -webkit-background-clip:text; background-clip:text; color:transparent; }
  header p { color:#9fd8ff; margin-top:6px; }
  .pill { display:inline-block; padding:5px 14px; border-radius:999px; font-size:12px; margin:10px 4px 0; background:rgba(255,255,255,.08); border:1px solid rgba(255,255,255,.15); }
  .pill.ok { background:rgba(46,213,115,.18); border-color:#2ed573; color:#7dffa8; }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:18px; margin-top:18px; }
  .card { background:rgba(255,255,255,.06); border:1px solid rgba(255,255,255,.12); border-radius:18px; padding:20px; backdrop-filter:blur(6px); }
  .card h2 { font-size:15px; letter-spacing:1.5px; text-transform:uppercase; color:#ffd166; margin-bottom:14px; }
  label { display:block; font-size:12px; color:#a8d8ff; margin:10px 0 4px; }
  input, select { width:100%; padding:10px 12px; border-radius:10px; border:1px solid rgba(255,255,255,.18); background:rgba(0,0,0,.28); color:#fff; font-size:14px; outline:none; }
  input:focus { border-color:#ffd166; }
  .row2 { display:grid; grid-template-columns:1fr 1fr; gap:10px; }
  button { cursor:pointer; border:0; border-radius:12px; padding:12px 18px; font-size:14px; font-weight:700; margin-top:14px; width:100%; }
  .btn-gold { background:linear-gradient(90deg,#f6d365,#fda085); color:#4a2c00; }
  .btn-blue { background:linear-gradient(90deg,#4facfe,#00f2fe); color:#05304a; }
  .btn-pink { background:linear-gradient(90deg,#fa709a,#fee140); color:#5c0033; }
  .stat { display:flex; justify-content:space-between; padding:9px 0; border-bottom:1px dashed rgba(255,255,255,.12); font-size:14px; }
  .stat b { color:#ffd166; }
  .kode { text-align:center; font-size:34px; letter-spacing:8px; font-weight:800; color:#7dffa8; background:rgba(46,213,115,.12); border:1px dashed #2ed573; border-radius:14px; padding:18px; margin-top:12px; display:none; }
  .note { font-size:12px; color:#8fc3e8; line-height:1.7; margin-top:10px; }
  .toast { position:fixed; right:18px; bottom:18px; background:#2ed573; color:#06301c; padding:13px 20px; border-radius:12px; font-weight:700; display:none; box-shadow:0 10px 30px rgba(0,0,0,.35); }
  footer { text-align:center; color:#7fb2d6; font-size:12px; margin:26px 0 10px; }
  @media (max-width:720px){ .grid{grid-template-columns:1fr} }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>✨ EYANVERS ✨</h1>
    <p>Setup Dashboard — isi nomor bot & pengaturan, sisanya otomatis!</p>
    <span class="pill ok" id="pillStatus">${st.siap ? '● Siap Dipakai' : '● Perlu Setup'}</span>
    <span class="pill" id="pillCmd">${st.totalPerintah || 0} perintah</span>
    <span class="pill" id="pillKat">${st.kategori || 0} kategori</span>
  </header>

  <div class="grid">
    <div class="card">
      <h2>📱 Setup Bot</h2>
      <div class="row2">
        <div><label>Nomor Bot (WhatsApp)</label><input id="PAIRING_NUMBER" placeholder="628xxxxxxxxxx" value="${val('PAIRING_NUMBER')}"></div>
        <div><label>Nama Bot</label><input id="BOT_NAME" placeholder="EYANVERS" value="${val('BOT_NAME')}"></div>
      </div>
      <div class="row2">
        <div><label>Nama Owner</label><input id="OWNER_NAME" placeholder="Eyan" value="${val('OWNER_NAME')}"></div>
        <div><label>Nomor Owner</label><input id="OWNER_NUMBER" placeholder="628xxxxxxxxxx" value="${val('OWNER_NUMBER')}"></div>
      </div>
      <div class="row2">
        <div><label>Prefix Perintah</label><input id="PREFIX" placeholder=". ! # /" value="${val('PREFIX')}"></div>
        <div><label>Mode</label>
          <select id="PUBLIC_MODE"><option value="true"${sel('PUBLIC_MODE','true')}>🌐 PUBLIC (semua orang)</option><option value="false"${sel('PUBLIC_MODE','false')}>🔒 SELF (owner saja)</option></select>
        </div>
      </div>
      <button class="btn-gold" onclick="simpan()">💾 Simpan Pengaturan</button>
    </div>

    <div class="card">
      <h2>📊 Status Bot</h2>
      <div class="stat"><span>🧩 Total Perintah</span><b id="stCmd">${st.totalPerintah || 0}</b></div>
      <div class="stat"><span>📂 Kategori</span><b id="stKat">${st.kategori || 0}</b></div>
      <div class="stat"><span>🔐 Session Login</span><b id="stSess">${st.sessionAda ? '✅ Ada' : '⬜ Belum'}</b></div>
      <div class="stat"><span>▶️ Proses Bot</span><b id="stProc">${st.botBerjalan ? '✅ Berjalan' : '⬜ Stop'}</b></div>
      <div class="stat"><span>📅 Versi Build</span><b id="stVer">${st.versi || 'Desember 2026'}</b></div>
      <h2 style="margin-top:18px">💳 Nomor Donasi</h2>
      <div class="row2">
        <div><label>DANA</label><input id="DANA_NUMBER" placeholder="08xxxxxxxxxx" value="${val('DANA_NUMBER')}"></div>
        <div><label>GoPay</label><input id="GOPAY_NUMBER" placeholder="08xxxxxxxxxx" value="${val('GOPAY_NUMBER')}"></div>
      </div>
    </div>

    <div class="card">
      <h2>🔗 Pairing WhatsApp</h2>
      <label>Nomor WhatsApp yang akan jadi bot</label>
      <input id="pairNum" placeholder="628xxxxxxxxxx" value="${val('PAIRING_NUMBER')}">
      <button class="btn-blue" onclick="pair()">⚡ Buat Kode Pairing</button>
      <div class="kode" id="kodeBox"></div>
      <div class="note">
        <b>⚠️ PENTING — kode hanya berlaku ±2 MENIT!</b><br>
        1️⃣ Klik <b>Buat Kode Pairing</b> (kode lama otomatis mati)<br>
        2️⃣ SEGERA di WhatsApp: <b>Perangkat Tertaut &gt; Tautkan Perangkat</b><br>
        3️⃣ Masukkan kode di HP dengan nomor yang <b>SAMA PERSIS</b><br>
        4️⃣ Jangan tutup halaman ini sampai status ✅
      </div>
      <div class="note" id="pairStatus" style="display:none; margin-top:10px; font-size:14px;"></div>
      <button class="btn-pink" style="background:linear-gradient(90deg,#ff7675,#fd79a8)" onclick="resetSess()">🗑️ Reset Session (jika gagal terus)</button>
    </div>

    <div class="card">
      <h2>🔑 API Keys (opsional)</h2>
      <label>Gemini / Google AI Studio</label><input id="GEMINI_API_KEY" type="password" placeholder="AIza...">
      <label>Groq</label><input id="GROQ_API_KEY" type="password" placeholder="gsk_...">
      <label>OpenRouter</label><input id="OPENROUTER_API_KEY" type="password" placeholder="sk-or-...">
      <label>Arena AI (ARENA_API_KEY)</label><input id="ARENA_API_KEY" type="password" placeholder="sk-arena-...">
      <label>Extra API</label><input id="EXTRA_API_KEY" type="password" placeholder="opsional">
      <button class="btn-pink" onclick="simpan()">🔑 Simpan API Keys</button>
      <div class="note">API key tersimpan aman di file <b>.env</b> server — tidak ditampilkan kembali.</div>
    </div>
  </div>

  <footer>EYANVERS Setup Dashboard • dibuat dengan ❤️ oleh Eyan • game & fitur tetap lewat chat WhatsApp</footer>
</div>
<div class="toast" id="toast"></div>
<script>
const $ = id => document.getElementById(id);
function toast(t, ok) { const el = $('toast'); el.textContent = t; el.style.background = ok === false ? '#ff6b6b' : '#2ed573'; el.style.display = 'block'; setTimeout(() => el.style.display = 'none', 2600); }
async function muat() {
  try {
    const [cfg, st] = await Promise.all([fetch('/api/config').then(r => r.json()), fetch('/api/status').then(r => r.json())]);
    for (const k of ['BOT_NAME','OWNER_NAME','OWNER_NUMBER','PREFIX','PAIRING_NUMBER','DANA_NUMBER','GOPAY_NUMBER','PUBLIC_MODE']) if (cfg[k] !== undefined) $(k).value = cfg[k];
    $('pillStatus').textContent = st.siap ? '● Siap Dipakai' : '● Perlu Setup';
    $('pillCmd').textContent = st.totalPerintah + ' perintah';
    $('pillKat').textContent = st.kategori + ' kategori';
    $('stCmd').textContent = st.totalPerintah;
    $('stKat').textContent = st.kategori;
    $('stSess').textContent = st.sessionAda ? '✅ Ada' : '⬜ Belum';
    $('stProc').textContent = st.botBerjalan ? '✅ Berjalan' : '⬜ Stop';
    $('stVer').textContent = st.versi;
    if (cfg.PAIRING_NUMBER) $('pairNum').value = cfg.PAIRING_NUMBER;
  } catch (e) { /* data awal sudah tampil dari server */ }
}
async function simpan() {
  const body = {};
  for (const k of ['BOT_NAME','OWNER_NAME','OWNER_NUMBER','PREFIX','PAIRING_NUMBER','DANA_NUMBER','GOPAY_NUMBER','GEMINI_API_KEY','GROQ_API_KEY','OPENROUTER_API_KEY','ARENA_API_KEY','EXTRA_API_KEY','PUBLIC_MODE']) {
    const v = $(k).value.trim(); if (v) body[k] = v;
  }
  const r = await fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  toast(r.ok ? '✅ Pengaturan tersimpan!' : 'Gagal menyimpan', r.ok);
  muat();
}
let pantauTimer = null;
function mulaiPantau() {
  if (pantauTimer) clearInterval(pantauTimer);
  pantauTimer = setInterval(async () => {
    try {
      const st = await fetch('/api/pair/status').then(r => r.json());
      if (st.linked) {
        clearInterval(pantauTimer);
        $('pairStatus').innerHTML = '🎉 <b>BERHASIL DITAUTKAN!</b> Bot EYANVERS aktif!';
        $('kodeBox').style.display = 'none';
        toast('🎉 Bot berhasil ditautkan!');
        muat();
      } else {
        $('pairStatus').innerHTML = st.phase === 'proses-berhenti' ? '⚠️ Proses bot berhenti — klik <b>Buat Kode Pairing</b> lagi' : '⏳ Menunggu penautan di HP... masukkan kode SEKARANG (berlaku ±2 menit)';
      }
    } catch (e) {}
  }, 3000);
}
async function pair() {
  const number = $('pairNum').value.trim();
  if (!number) return toast('Isi nomor bot dulu!', false);
  $('kodeBox').style.display = 'none';
  $('pairStatus').style.display = 'block';
  $('pairStatus').innerHTML = '⏳ Sedang membuat kode... jangan klik tombol lain.';
  toast('⏳ Membuat kode pairing...');
  const r = await fetch('/api/pair', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ number }) });
  const d = await r.json();
  if (d.code) {
    $('kodeBox').textContent = d.code;
    $('kodeBox').style.display = 'block';
    toast('✅ Kode siap! Masukkan SEGERA di WhatsApp');
    mulaiPantau();
  } else {
    $('pairStatus').innerHTML = '⚠️ ' + (d.message || 'Gagal membuat kode');
    toast(d.message || 'Gagal', false);
  }
}
async function resetSess() {
  if (!confirm('Hapus session login lama? Gunakan hanya jika pairing gagal terus.')) return;
  await fetch('/api/reset-session', { method: 'POST' });
  toast('🗑️ Session direset! Buat kode pairing baru.');
  muat();
}
muat();
</script>
</body>
</html>`;
}

/* ---------- server ---------- */
const server = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x');

  /* ---- HTML MINI: halaman yang dibuat bot (tombol open_webview) ----
     Publik (tanpa Basic Auth) karena dibuka dari WhatsApp pengguna.
     Isinya dibuat bot sendiri dari data internal, token acak 16 hex,
     dan hanya hidup 2 jam — jadi tidak membuka data dashboard. */
  /* /media/<file> — wallpaper live (mp4/webp/gif) untuk kartu menu.
     Mendukung Range supaya video bisa di-loop tanpa unduh penuh. */
  if ((req.method === 'GET' || req.method === 'HEAD') && u.pathname.startsWith('/media/')) {
    const path = require('path'), fsmod = require('fs');
    const nama = path.basename(decodeURIComponent(u.pathname.slice('/media/'.length)));
    const berkas = path.join(__dirname, '..', 'tmp', 'media', nama);
    if (!nama || !fsmod.existsSync(berkas)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Media tidak ditemukan.');
    }
    const jenis = { '.mp4': 'video/mp4', '.webm': 'video/webm', '.webp': 'image/webp',
      '.gif': 'image/gif', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png' }[path.extname(nama).toLowerCase()] || 'application/octet-stream';
    const ukuran = fsmod.statSync(berkas).size;
    const rentang = req.headers.range;
    if (rentang) {
      const m = /bytes=(\d*)-(\d*)/.exec(rentang) || [];
      const mulai = Number(m[1] || 0);
      const akhir = m[2] ? Number(m[2]) : ukuran - 1;
      res.writeHead(206, {
        'Content-Type': jenis, 'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${mulai}-${akhir}/${ukuran}`,
        'Content-Length': akhir - mulai + 1,
        'Cache-Control': 'public, max-age=300',
      });
      return fsmod.createReadStream(berkas, { start: mulai, end: akhir }).pipe(res);
    }
    res.writeHead(200, {
      'Content-Type': jenis, 'Content-Length': ukuran,
      'Accept-Ranges': 'bytes', 'Cache-Control': 'public, max-age=300',
    });
    return req.method === 'HEAD' ? res.end() : fsmod.createReadStream(berkas).pipe(res);
  }

  if ((req.method === 'GET' || req.method === 'HEAD') && u.pathname.startsWith('/mini/')) {
    const token = u.pathname.slice('/mini/'.length);
    let html = null;
    try { html = require('../lib/htmlmini').sajikan(token); } catch (_) { html = null; }
    const badan = html || '<!doctype html><meta charset="utf-8"><p style="font-family:system-ui;padding:16px">Halaman mini tidak ditemukan atau sudah kedaluwarsa. Minta lagi dari bot.</p>';
    res.writeHead(html ? 200 : 410, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(badan), 'Cache-Control': 'no-store' });
    return req.method === 'HEAD' ? res.end() : res.end(badan);
  }

  if (!bertoken(req)) {
    res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="EYANVERS"' });
    return res.end('Akses ditolak — isi username/password dashboard.');
  }
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,HEAD,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (u.pathname === '/favicon.ico') {
    res.writeHead(204);
    return res.end();
  }
  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    return res.end();
  }
  if ((req.method === 'GET' || req.method === 'HEAD') && (u.pathname === '/' || u.pathname === '/index.html')) {
    const body = html(parseEnv(), getStatus());
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': Buffer.byteLength(body) });
    return req.method === 'HEAD' ? res.end() : res.end(body);
  }
  if (req.method === 'GET' && u.pathname === '/api/config') {
    const env = parseEnv();
    const safe = {};
    for (const k of ['BOT_NAME', 'OWNER_NAME', 'OWNER_NUMBER', 'PREFIX', 'PAIRING_NUMBER', 'DANA_NUMBER', 'GOPAY_NUMBER', 'PUBLIC_MODE']) safe[k] = env[k] || '';
    return json(res, 200, safe);
  }
  if (req.method === 'GET' && u.pathname === '/api/status') {
    return json(res, 200, getStatus());
  }
  if (req.method === 'POST' && u.pathname === '/api/save') {
    let body = '';
    req.on('data', d => body += d);
    req.on('end', () => {
      try {
        const data = JSON.parse(body || '{}');
        const boleh = ['BOT_NAME', 'OWNER_NAME', 'OWNER_NUMBER', 'PREFIX', 'PAIRING_NUMBER', 'DANA_NUMBER', 'GOPAY_NUMBER', 'GEMINI_API_KEY', 'GROQ_API_KEY', 'OPENROUTER_API_KEY', 'ARENA_API_KEY', 'EXTRA_API_KEY', 'PUBLIC_MODE'];
        const upd = {};
        for (const k of boleh) if (typeof data[k] === 'string' && data[k].trim()) upd[k] = data[k].trim();
        saveEnv(upd);
        return json(res, 200, { ok: true, saved: Object.keys(upd) });
      } catch (e) { return json(res, 400, { ok: false, error: e.message }); }
    });
    return;
  }
  if (req.method === 'POST' && u.pathname === '/api/pair') {
    let body = '';
    req.on('data', d => body += d);
    req.on('end', async () => {
      try {
        const { number } = JSON.parse(body || '{}');
        const num = String(number || '').replace(/[^0-9]/g, '');
        if (num.length < 8) return json(res, 400, { ok: false, message: 'Nomor tidak valid' });
        saveEnv({ PAIRING_NUMBER: num });

        const epoch = ++pairEpoch;

        /* 1) matikan SEMUA proses lama — TUNGGU benar-benar selesai (anti race!) */
        if (botChild && botChild.exitCode === null) {
          const keluar = new Promise(r => botChild.once('exit', r));
          try { botChild.kill('SIGKILL'); } catch (_) {}
          await Promise.race([keluar, new Promise(r => setTimeout(r, 2000))]);
        }
        await new Promise(r => {
          try { execFile('pkill', ['-9', '-f', 'pair\\.js'], () => r()); } catch (_) { r(); }
        });
        await new Promise(r => setTimeout(r, 500));
        if (pairEpoch !== epoch) return json(res, 200, { ok: true, code: pairState.code || '', message: 'Digantikan permintaan kode yang lebih baru' });

        /* 2) spawn proses pairing BARU */
        botLog = [];
        pairState = { phase: 'menunggu-kode', code: '', number: num, since: Date.now() };
        botChild = spawn('node', ['pair.js'], { cwd: ROOT, env: { ...process.env, PAIRING_NUMBER: num } });
        const catat = d => { botLog.push(d.toString()); if (botLog.length > 300) botLog.shift(); };
        botChild.stdout.on('data', catat);
        botChild.stderr.on('data', catat);
        botChild.once('exit', () => {
          if (!/\[CONNECTED\]/.test(botLog.join('')) && pairState.phase !== 'tertautan') pairState.phase = 'proses-berhenti';
        });

        let terkirim = false;
        const kirim = obj => { if (!terkirim) { terkirim = true; json(res, 200, obj); } };
        const mulai = Date.now();
        const cek = setInterval(() => {
          if (pairEpoch !== epoch) { clearInterval(cek); return kirim({ ok: true, code: pairState.code || '', message: 'Digantikan permintaan kode yang lebih baru' }); }
          const gabung = botLog.join('');
          if (!pairState.code) {
            const m = gabung.match(/KODE PAIRING WHATSAPP[\s\S]{0,400}?([A-Z0-9]{4}-[A-Z0-9]{4})/) || gabung.match(/([A-Z0-9]{4}-[A-Z0-9]{4})/);
            if (m) { pairState.code = m[1]; pairState.phase = 'menunggu-tautan'; }
          }
          if (/\[CONNECTED\]/.test(gabung)) {
            clearInterval(cek);
            pairState.phase = 'tertautan';
            return kirim({ ok: true, code: pairState.code, linked: true });
          }
          if (pairState.code && Date.now() - mulai > 6000) {
            clearInterval(cek);
            return kirim({ ok: true, code: pairState.code });
          }
          const mati = botChild && botChild.exitCode !== null;
          if (Date.now() - mulai > 60000 || (mati && !pairState.code)) {
            clearInterval(cek);
            pairState.phase = 'gagal';
            const err = (gabung.match(/\[PAIRING\] Gagal[^\n]*/) || gabung.match(/Error[^\n]{0,90}/) || [''])[0];
            return kirim({ ok: true, code: '', message: err ? ('Gagal: ' + err.replace(/\x1b\[[0-9;]*m/g, '')) : (mati ? 'Proses bot berhenti mendadak — cek koneksi internet server lalu coba lagi' : 'Kode belum muncul — tunggu 1 menit lalu coba lagi') });
          }
        }, 700);
      } catch (e) { return json(res, 400, { ok: false, error: e.message }); }
    });
    return;
  }
  if (req.method === 'GET' && u.pathname === '/api/pair/status') {
    let linked = pairState.phase === 'tertautan';
    try {
      const env = parseEnv();
      const credsPath = path.join(ROOT, sessionsDirSafe(env), 'creds.json');
      if (fs.existsSync(credsPath)) {
        const creds = JSON.parse(fs.readFileSync(credsPath, 'utf8'));
        if (creds.registered) linked = true;
      }
    } catch (_) {}
    return json(res, 200, { phase: pairState.phase, code: pairState.code, number: pairState.number, linked, botBerjalan: !!(botChild && botChild.exitCode === null) });
  }
  if (req.method === 'POST' && u.pathname === '/api/reset-session') {
    if (botChild && botChild.exitCode === null) { try { botChild.kill('SIGKILL'); } catch (_) {} }
    try { execFile('pkill', ['-9', '-f', 'pair\\.js']); } catch (_) {}
    try {
      const env = parseEnv();
      fs.rmSync(path.join(ROOT, sessionsDirSafe(env)), { recursive: true, force: true });
    } catch (_) {}
    pairState = { phase: 'idle', code: '', number: '', since: 0 };
    return json(res, 200, { ok: true, message: 'Session direset! Silakan buat kode pairing baru.' });
  }
  json(res, 404, { ok: false });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log('✨ EYANVERS Setup Dashboard → http://0.0.0.0:' + PORT);
  /* ---- AUTO-START BOT: jika session sudah ada & mode start-bot ---- */
  if (process.env.BOT_AUTOSTART === '1') {
    try {
      const env = parseEnv();
      const credsPath = path.join(ROOT, sessionsDirSafe(env), 'creds.json');
      if (fs.existsSync(credsPath)) {
        console.log('🤖 Session ditemukan — menjalankan bot EYANVERS...');
        botChild = spawn('node', ['index.js'], { cwd: ROOT, env: process.env });
        botChild.stdout.on('data', d => { const t = d.toString(); process.stdout.write(t); botLog.push(t); if (botLog.length > 300) botLog.shift(); });
        botChild.stderr.on('data', d => { const t = d.toString(); process.stderr.write(t); botLog.push(t); if (botLog.length > 300) botLog.shift(); });
        pairState = { phase: 'tertautan', code: '', number: '', since: Date.now() };
      } else {
        console.log('ℹ️  Belum ada session — buka dashboard untuk pairing.');
      }
    } catch (e) { console.error('autostart gagal:', e.message); }
  }
});
