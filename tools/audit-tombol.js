'use strict';
/* ============================================================================
 * AUDIT TOMBOL (BUG HUNTER — LAPISAN TOMBOL)
 *
 * Menjawab satu pertanyaan: "kalau user menekan tombol X, apakah bot benar-
 * benar menjalankan sesuatu?" Untuk SETIAP id tombol yang dikirim bot.
 *
 * Lapisan:
 *   A. STATIS  — semua id tombol yang tertulis di commands/ + lib/ + index.js
 *   B. JALAN   — perintah yang benar-benar mengirim tombol dijalankan dengan
 *                socket tiruan, id yang terkirim ikut diperiksa (menangkap id
 *                yang dibangun dinamis, mis. `.menu game 2`)
 *   C. RUTE    — setiap id dilewatkan lib/tombol-router.js (kode yang SAMA
 *                dengan index.js), lalu diperiksa:
 *                  HIDUP   : perintahnya terdaftar
 *                  ANGKA   : masuk jalur balas angka (bukan tombol rusak)
 *                  MATI    : tidak ada perintah -> tombol tidak bereaksi
 *   D. EKSEKUSI— perintah hasil tap dijalankan dengan konteks m LENGKAP;
 *                kalau error, tombol dianggap RUSAK (bukan cuma "tidak ada")
 *
 * Jalankan:
 *   node tools/audit-tombol.js            # audit penuh
 *   node tools/audit-tombol.js --diam     # ringkas saja
 *   node tools/audit-tombol.js --json     # keluaran mesin
 * Keluar dengan kode 1 kalau masih ada tombol MATI/RUSAK (bisa dipakai CI).
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
process.env.AUDIT_MODE = '1';      /* jangan biarkan .restart mematikan proses audit */
try { require('./stub-spotify').pasang({ tier: 'business' }); } catch (_) {}
/* jaringan & AI dipalsukan: audit tombol tidak boleh menunggu provider AI
   (dulu pemindaian mati di tengah jalan saat perintah AI kena 429). */
global.fetch = async () => { throw new Error('offline (audit tombol)'); };
try {
  const aiPath = require.resolve('../lib/ai');
  require.cache[aiPath] = {
    id: aiPath, filename: aiPath, loaded: true,
    exports: new Proxy({}, { get: () => async () => 'contoh jawaban uji' }),
  };
} catch (_) {}
process.on('uncaughtException', (e) => process.stderr.write('[AUDIT] uncaught: ' + (e && e.message) + '\n'));
process.on('unhandledRejection', (e) => process.stderr.write('[AUDIT] rejection: ' + (e && e.message) + '\n'));

const fs = require('fs');
const path = require('path');
const registry = require('../commands');
const cfg = require('../config');
const router = require('../lib/tombol-router');

const DIAM = process.argv.includes('--diam');
const JSONOUT = process.argv.includes('--json');
const PREFIX = cfg.prefix || ['.'];
const JID = '628111111111@s.whatsapp.net';
const CHAT = '1203630@g.us';

/* perintah yang memang mengirim tombol (diambil dari kode, bukan ditebak) */
const POLA_TOMBOL = /nativeFlow|buttonParamsJson|kirimTombol|sendInteractive|kirimKartu|kirimSebagaiPoll|kirimKontrol|tombolNative/;

/* ---------------------------------------------------------------- A. STATIS */
function sumberFile() {
  const out = [];
  for (const d of ['commands', 'lib']) {
    for (const f of fs.readdirSync(d)) if (f.endsWith('.js')) out.push(path.join(d, f));
  }
  out.push('index.js');
  return out.filter((f) => fs.existsSync(f));
}

/** ambil kandidat id tombol dari satu berkas */
function idStatis(file) {
  const s = fs.readFileSync(file, 'utf8');
  if (!/\bid:|rowId|buttonParamsJson/.test(s)) return [];
  const hasil = [];
  const push = (id, ket) => {
    const v = String(id).trim();
    if (!v || v.length > 80) return;
    const berprefix = PREFIX.some((p) => p && v.startsWith(p));
    const kataTunggal = /^[a-z0-9_]+$/i.test(v);
    if (!berprefix && !kataTunggal && !/^hal:/.test(v)) return;
    hasil.push({ id: v, berkas: file, ket, berprefix, kataTunggal });
  };
  /* bersihkan sisa ekspresi: placeholder dibuang, spasi dirapatkan */
  const rapikan = (v) => String(v)
    .replace(/\$\{[^}]*\}/g, ' ')
    .replace(/\.replace\([^)]*\)/g, ' ')
    .replace(/\s+/g, ' ').trim();

  /* ambil EKSPRESI PERTAMA setelah id: (literal / template / var + literal) */
  const EKSPRESI = /^\s*(`[^`]*`|'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|[\w.[\]]+\s*\+\s*'(?:[^'\\]|\\.)*'|'(?:[^'\\]|\\.)*'\s*\+\s*[\w.[\]]+)/;

  for (const m of s.matchAll(/\b(?:id|rowId|buttonId)\s*:\s*/g)) {
    const sisa = s.slice(m.index + m[0].length);
    const e = sisa.match(EKSPRESI);
    if (!e) continue;
    let expr = e[1].trim();
    const baris = s.slice(0, m.index).split('\n').length;
    if (expr.startsWith('`')) push(rapikan(expr.slice(1, -1)), 'template');
    else if (/^['"]/.test(expr)) push(expr.slice(1, -1), 'literal');
    else {
      /* var + 'literal' (mis. pfx[0] + 'menu') */
      const lit = expr.match(/['"]([^'"]*)['"]/);
      if (lit) push(PREFIX[0] + lit[1], 'prefix+literal');
    }
    void baris;
  }
  return hasil;
}

/* ------------------------------------------------------------- B. RUNTIME */
const { rekamSocket } = require('./periksa-ui');

/* socket tiruan LENGKAP: tanpa groupMetadata dkk, tombol grup terlihat
   "rusak" padahal cuma stub-nya yang kurang (pelajaran dari audit pertama). */
function sockUji() {
  const s = rekamSocket();
  const peserta = [
    { id: JID, admin: 'admin', phoneNumber: JID },
    { id: '628999@s.whatsapp.net', admin: null },
  ];
  s.groupMetadata = async () => ({ id: CHAT, subject: 'Grup Uji', participants: peserta });
  s.groupParticipantsUpdate = async () => [{ status: '200' }];
  s.groupSettingUpdate = async () => true;
  s.groupUpdateSubject = async () => true;
  s.groupUpdateDescription = async () => true;
  s.groupInviteCode = async () => 'KODEUJI';
  s.groupRevokeInvite = async () => 'KODEBARU';
  s.profilePictureUrl = async () => 'https://mmg.whatsapp.net/pp.jpg';
  s.sendPresenceUpdate = async () => true;
  s.readMessages = async () => true;
  s.presenceSubscribe = async () => true;
  s.updateProfileStatus = async () => true;
  s.fetchStatus = async () => [{ id: JID, status: { setAt: new Date(), status: 'aktif' } }];
  s.onWhatsApp = async (n) => [{ exists: true, jid: String(n) + '@s.whatsapp.net' }];
  s.getBusinessProfile = async () => null;
  s.rejectCall = async () => true;
  s.updateMediaMessage = async () => true;
  return s;
}

function konteks(extra = {}) {
  return {
    chat: CHAT, sender: JID, pushName: 'Audit', isGroup: true,
    command: '', args: [], arg: '', text: '', type: 'extendedTextMessage',
    content: {}, mentions: [], mentionedJid: [], quoted: null, isOwner: true,
    key: { id: 'AUDIT', remoteJid: CHAT, participant: JID, fromMe: false },
    reply: async () => ({ key: { id: 'x' } }), react: async () => {},
    download: async () => null, raw: { key: { id: 'x' } }, ...extra,
  };
}

function tombolDariIsi(isi) {
  const out = [];
  const add = (id, label, jenis) => { if (id) out.push({ id: String(id), label: String(label || ''), jenis }); };
  const j = (raw) => { try { return JSON.parse(raw || '{}'); } catch (_) { return {}; } };
  const telusuri = (im) => {
    if (!im) return;
    for (const b of im.nativeFlowMessage?.buttons || []) {
      const p = j(b.buttonParamsJson);
      add(p.id || p.selectedId, p.display_text || p.text || b.name, b.name);
      /* single_select: id di sections[].rows[].id */
      for (const sec of p.sections || []) for (const row of sec.rows || []) add(row.id, row.title, 'select-row');
    }
    for (const c of im.carouselMessage?.cards || []) telusuri(c);
    if (im.interactiveMessage) telusuri(im.interactiveMessage);
  };
  telusuri(isi.interactiveMessage);
  if (isi.carousel) for (const c of isi.carousel.cards || []) telusuri(c);
  for (const b of isi.buttons || []) {
    if (typeof b === 'object') add(b.buttonId || b.id, b.buttonText?.displayText || b.text, b.type || 'buttons');
  }
  for (const t of isi.templateButtons || []) {
    const p = j(t.buttonParamsJson);
    add(p.id || p.buttonId, p.text || p.displayText, 'template');
  }
  for (const s of (isi.listMessage?.sections || isi.sections || [])) {
    for (const r of s.rows || []) add(r.rowId, r.title, 'list');
  }
  for (const o of isi.poll?.options || []) add(o.optionName, o.optionName, 'poll');
  return out;
}

async function idRuntime() {
  const filesTombol = new Set();
  for (const f of fs.readdirSync('commands')) {
    if (!f.endsWith('.js')) continue;
    if (POLA_TOMBOL.test(fs.readFileSync(path.join('commands', f), 'utf8'))) filesTombol.add(f);
  }
  /* nama perintah yang berada di berkas-berkas itu */
  const calon = new Set();
  for (const f of filesTombol) {
    const s = fs.readFileSync(path.join('commands', f), 'utf8');
    for (const m of s.matchAll(/\bname:\s*'([^']+)'/g)) calon.add(m[1]);
  }
  const hasil = [];
  for (const nm of [...calon].sort()) {
    const cmd = registry.get(nm);
    if (!cmd || typeof cmd.run !== 'function') continue;
    process.stderr.write('[AUDIT] jalan ' + nm + '\n');
    for (const argUji of ['', '1', 'bantuan']) {
      const sock = rekamSocket();
      const args = argUji ? [argUji] : [];
      const m = konteks({ command: nm, args, arg: argUji, text: argUji });
      try {
        await Promise.race([
          cmd.run({
            sock, m, args, arg: argUji, text: argUji, registry, cfg,
            db: require('../lib/database'), games: require('../lib/games'),
            tools: require('../lib/tools'), ai: require('../lib/ai'),
          }),
          new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 3000)),
        ]);
      } catch (_) { /* error di sini bukan urusan audit tombol */ }
      for (const r of sock.rekam) {
        for (const t of tombolDariIsi(r.isi || r.pesan || {})) hasil.push({ ...t, asal: nm });
      }
    }
  }
  return hasil;
}

/* --------------------------------------------------------- D. EKSEKUSI TAP */
async function cobaTap(id, perintah, args) {
  const cmd = registry.get(perintah);
  if (!cmd || typeof cmd.run !== 'function') return { ok: false, alasan: 'perintah tak ada' };
  const sock = sockUji();
  const m = konteks({ command: perintah, args, arg: args.join(' ') });
  try {
    await Promise.race([
      cmd.run({
        sock, m, args, arg: args.join(' '), text: args.join(' '), registry, cfg,
        db: require('../lib/database'), games: require('../lib/games'),
        tools: require('../lib/tools'), ai: require('../lib/ai'),
      }),
      new Promise((_, rej) => setTimeout(() => rej(new Error('timeout 8s')), 8000)),
    ]);
    const balasan = sock.rekam.length;
    return { ok: true, balasan };
  } catch (e) {
    return { ok: false, alasan: String((e && e.message) || e).slice(0, 90) };
  }
}

/* ------------------------------------------------------------------ JALAN */
(async () => {
  /* jaring pengaman: sebagian perintah (mis. .restart) memanggil process.exit.
     Selama audit, exit diubah jadi error supaya pemindaian tidak mati separuh. */
  const exitAsli = process.exit.bind(process);
  process.exit = (kode) => { throw new Error('process.exit(' + kode + ') dipanggil perintah'); };
  const statis = sumberFile().flatMap(idStatis);
  /* buang yang jelas bukan id perintah: kosong, url, angka desimal panjang */
  const bersih = statis.filter((x) => x.id
    && !/^https?:/i.test(x.id)
    && x.id.length <= 60
    && !/^\.+$/.test(x.id)                       // "." / ".." sisa template
    && !/^hal:[\s:]*$/.test(x.id)                  // artefak template navigasi halaman
    && !/^hal:\s*:/.test(x.id)
    && !/\s\.$/.test(x.id.replace(/\.$/, ''))    // ex: ".ut pow ."
  );

  const runtime = await idRuntime();

  /* gabungkan & klasifikasi */
  const peta = new Map();
  const ujiRute = (id) => {
    const mUji = {};
    return { hasil: router.tempelkanKeM({ jenis: 'tombol', id }, mUji, { registry, prefix: PREFIX }), mUji };
  };
  for (const x of bersih) {
    const r = router.rute(x.id);
    const kunci = x.id;
    if (!peta.has(kunci)) peta.set(kunci, { id: kunci, sumber: new Set(), ket: new Set(), rute: r });
    peta.get(kunci).sumber.add('statis:' + x.berkas);
    peta.get(kunci).ket.add(x.ket);
  }
  for (const x of runtime) {
    const r = router.rute(x.id);
    if (!peta.has(x.id)) peta.set(x.id, { id: x.id, sumber: new Set(), ket: new Set(), rute: r });
    peta.get(x.id).sumber.add('runtime:' + x.asal);
    peta.get(x.id).label = peta.get(x.id).label || x.label;
    peta.get(x.id).jenis = peta.get(x.id).jenis || x.jenis;
  }

  const mati = [];
  const rusak = [];
  const ragu = [];
  const angka = [];
  const hidup = [];
  for (const v of peta.values()) {
    const { hasil: tempel } = ujiRute(v.id);
    const r = v.rute;
    if (tempel.jenis === 'angka') { angka.push(v); continue; }
    if (!r || r.jenis === 'kosong') { mati.push({ ...v, sebab: 'id kosong' }); continue; }
    if (tempel.jenis === 'mati') {
      const info = statis.find((x) => x.id === v.id);
      if (info && info.kataTunggal && !info.berprefix) { ragu.push({ ...v, sebab: 'kata tunggal tanpa prefix' }); continue; }
      mati.push({ ...v, sebab: `perintah "${r.perintah || r.teks}" tidak terdaftar` });
      continue;
    }
    const cmd = registry.get(r.perintah);
    if (!cmd) { mati.push({ ...v, sebab: `perintah "${r.perintah}" tidak terdaftar` }); continue; }
    /* uji eksekusi satu kali per (perintah+args) */
    const kunciUji = r.perintah + ' ' + r.args.join(' ');
    if (!global.__sudahUji) global.__sudahUji = new Map();
    let hasil = global.__sudahUji.get(kunciUji);
    if (!hasil) {
      hasil = await cobaTap(v.id, r.perintah, r.args);
      global.__sudahUji.set(kunciUji, hasil);
    }
    if (!hasil.ok) rusak.push({ ...v, sebab: hasil.alasan });
    else hidup.push({ ...v, balasan: hasil.balasan });
  }

  /* ---------------- LAPISAN "TANPA POLL" (permintaan pemilik bot) -------------
     Tombol TIDAK boleh dikirim sebagai poll. Berkas jalur UI diperiksa: kalau
     ada sisa poll-tombol / kirimSebagaiPoll / kirimKontrol / pesan `poll:`,
     itu pelanggaran dan ikut menggagalkan audit. */
  const JALUR_UI = ['lib/panel.js', 'lib/chess.js', 'lib/boardgames.js',
    'index.js', 'commands/maker.js', 'commands/menu.js'];
  const pelanggaranPoll = [];
  for (const f of JALUR_UI) {
    if (!fs.existsSync(f)) continue;
    const isi = fs.readFileSync(f, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    if (/poll-tombol|kirimSebagaiPoll|kirimKontrol|kirimTombolPoll/.test(isi)) {
      pelanggaranPoll.push(f + ': masih memakai modul poll untuk tombol');
    }
    /* pesan poll dibolehkan HANYA untuk fitur .poll asli (voting grup),
       yang ditandai `poll-asli` di kode. */
    const barisKode = isi.split('\n');
    for (let i = 0; i < barisKode.length; i++) {
      /* hanya pesan poll sungguhan: objeknya memuat `values` di baris yang
         sama (kunci perintah `poll: {` di registry bukan pesan poll). */
      if (!/poll\s*:\s*\{[^}]*values/.test(barisKode[i])) continue;
      const konteks = barisKode.slice(Math.max(0, i - 3), i + 1).join(' ');
      if (/poll-asli/.test(konteks)) continue;
      pelanggaranPoll.push(f + ':' + (i + 1) + ': masih mengirim pesan poll untuk tombol');
    }
  }
  if (fs.existsSync('lib/poll-tombol.js')) pelanggaranPoll.push('lib/poll-tombol.js masih ada');

  const ringkas = {
    idDiperiksa: peta.size,
    hidup: hidup.length, angka: angka.length, mati: mati.length, rusak: rusak.length,
    ragu: ragu.length,
    pelanggaranPoll: pelanggaranPoll.length,
  };

  if (JSONOUT) {
    console.log(JSON.stringify({
      ringkas,
      mati: mati.map((x) => ({ id: x.id, sebab: x.sebab, sumber: [...x.sumber].slice(0, 3) })),
      rusak: rusak.map((x) => ({ id: x.id, sebab: x.sebab, sumber: [...x.sumber].slice(0, 3) })),
      angka: angka.map((x) => x.id),
      ragu: ragu.map((x) => ({ id: x.id, sumber: [...x.sumber].slice(0, 2) })),
      pelanggaranPoll,
    }, null, 1));
  } else {
    const gas = (t) => console.log(t);
    gas('=========================================================');
    gas(' AUDIT TOMBOL — apakah setiap tombol benar-benar bereaksi?');
    gas('=========================================================');
    gas(` id diperiksa : ${ringkas.idDiperiksa}  (statis ${bersih.length} + runtime ${runtime.length})`);
    gas(` ✅ hidup      : ${ringkas.hidup}`);
    gas(` 🔢 jalur angka: ${ringkas.angka}`);
    gas(` ❌ mati       : ${ringkas.mati}`);
    gas(` 💥 rusak      : ${ringkas.rusak}`);
    gas(` ❔ perlu dicek : ${ringkas.ragu} (kata tunggal tanpa prefix — belum tentu tombol)`);
    gas(` 🚫 pelanggaran poll: ${ringkas.pelanggaranPoll} (target: 0 — tombol bukan poll)`);
    for (const pl of pelanggaranPoll) gas(`    🚫 ${pl}`);
    if (mati.length) {
      gas('\n--- MATI: tap tidak menjalankan apa pun ---');
      for (const x of mati) gas(` ❌ "${x.id}"  → ${x.sebab}\n     dari: ${[...x.sumber].slice(0, 2).join(', ')}`);
    }
    if (rusak.length) {
      gas('\n--- RUSAK: perintah jalan tapi error ---');
      for (const x of rusak) gas(` 💥 "${x.id}"  → ${x.sebab}\n     dari: ${[...x.sumber].slice(0, 2).join(', ')}`);
    }
    if (!DIAM && ragu.length) {
      gas('\n--- PERLU DICEK (kata tunggal; kalau ini id tombol, prefix otomatis ditambahkan) ---');
      for (const x of ragu.slice(0, 40)) gas(` ❔ "${x.id}"  dari: ${[...x.sumber].slice(0, 2).join(', ')}`);
      if (ragu.length > 40) gas(` … dan ${ragu.length - 40} lainnya`);
    }
    if (!DIAM && angka.length) {
      gas('\n--- jalur angka (bukan tombol rusak) ---');
      gas(' ' + angka.map((x) => x.id).join(', ').slice(0, 400));
    }
  }
  process.exit = exitAsli;
  exitAsli(mati.length + rusak.length + pelanggaranPoll.length ? 1 : 0);
})();
