'use strict';
/* ================= UTILITAS UMUM ================= */
const crypto = require('crypto');

const sleep = ms => new Promise(r => setTimeout(r, ms));

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

/* ============ NORMALISASI NOMOR WHATSAPP ============
 * Dipakai bersama oleh .addpremium, .wame, dan perintah lain yang menerima
 * nomor ketikan manusia. Masalah nyata yang diperbaiki:
 *   "081234567890"  -> dulu dipakai apa adanya -> link/ID TIDAK VALID
 *   "+62 812-3456-7890" -> tanda baca ikut tersimpan
 * Semua bentuk sekarang diseragamkan jadi: 6281234567890@s.whatsapp.net
 * ================================================== */
function rapikanNomor(masukan) {
  let t = String(masukan || '').trim();
  if (!t) return '';
  // sudah berupa JID lengkap
  if (/@(s\.whatsapp\.net|g\.us|lid)$/.test(t)) return t;
  // buang semua bukan angka (spasi, +, -, titik, kurung)
  let n = t.replace(/\D/g, '');
  if (!n) return '';
  if (n.startsWith('0')) n = '62' + n.slice(1);        // 08xxx -> 628xxx
  else if (n.startsWith('8')) n = '62' + n;            // 8xxx  -> 628xxx
  else if (n.startsWith('620')) n = '62' + n.slice(3); // 6208xxx
  if (!/^62\d{7,15}$/.test(n)) return '';              // tolak yang tidak masuk akal
  return n + '@s.whatsapp.net';
}

/** versi tampilan: 6281234567890 (tanpa @s.whatsapp.net) */
function nomorTampil(masukan) {
  return String(rapikanNomor(masukan) || '').split('@')[0];
}

function randomInt(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }

function runtime(seconds) {
  seconds = Math.floor(seconds);
  const d = Math.floor(seconds / 86400), h = Math.floor(seconds % 86400 / 3600),
        m = Math.floor(seconds % 3600 / 60), s = seconds % 60;
  return `${d}d ${h}h ${m}m ${s}s`;
}

function clockString(ms) {
  const d = isNaN(ms) ? '--' : Math.floor(ms / 86400000);
  const h = isNaN(ms) ? '--' : Math.floor(ms % 86400000 / 3600000);
  const m = isNaN(ms) ? '--' : Math.floor(ms % 3600000 / 60000);
  const s = isNaN(ms) ? '--' : Math.floor(ms % 60000 / 1000);
  return `${d} Hari ${h} Jam ${m} Menit ${d} Detik`.replace(' Hari 0 Jam 0 Menit', '');
}

/** parse "30s 10m 2h 1d" -> ms */
function parseDur(str) {
  const m = String(str).trim().match(/^(\d+)\s*(s|d|h|m|detik|menit|jam|hari)?$/i);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  const u = (m[2] || 'm').toLowerCase();
  const mult = { s: 1e3, detik: 1e3, m: 6e4, menit: 6e4, h: 36e5, jam: 36e5, d: 864e5, hari: 864e5 }[u];
  return n * mult;
}

function formatDur(ms) {
  if (ms <= 0) return 'sekarang';
  const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5),
        m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
  return [d && `${d} hari`, h && `${h} jam`, m && `${m} menit`, s && `${s} detik`].filter(Boolean).join(' ');
}

function formatSize(bytes) {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  let i = 0;
  while (bytes >= 1024 && i < units.length - 1) { bytes /= 1024; i++; }
  return `${bytes.toFixed(i ? 2 : 0)} ${units[i]}`;
}

/** normalisasi jawaban kuis */
function norm(s) {
  return String(s || '').toLowerCase().replace(/[^a-z0-9\u00C0-\u024F]/g, '');
}

function similar(a, b) {
  a = norm(a); b = norm(b);
  if (a === b) return 1;
  if (!a.length || !b.length) return 0;
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return 1 - dp[a.length][b.length] / Math.max(a.length, b.length);
}

function escapeRegExp(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function jidNormalized(jid) {
  if (!jid) return '';
  return String(jid).split(':')[0].split('@')[0] + (String(jid).includes('@') ? '@' + String(jid).split('@')[1] : '');
}

function toUserJid(num) {
  num = String(num).replace(/[^0-9]/g, '');
  if (num.startsWith('0')) num = '62' + num.slice(1);
  return num + '@s.whatsapp.net';
}

function numberFromJid(jid) { return String(jid || '').split('@')[0].split(':')[0]; }

function isOwner(jid, cfg) {
  return numberFromJid(jid) === cfg.ownerNumber;
}

function uid() { return crypto.randomBytes(8).toString('hex'); }

function timeNow(tz = 'Asia/Jakarta') {
  return new Date().toLocaleString('id-ID', { timeZone: tz, dateStyle: 'full', timeStyle: 'long' });
}

function tanggal(tz = 'Asia/Jakarta') {
  return new Date().toLocaleDateString('id-ID', { timeZone: tz, weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function jam(tz = 'Asia/Jakarta') {
  return new Date().toLocaleTimeString('id-ID', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function bytesFmt(n) { return formatSize(n); }

/** angka dengan pemisah ribuan */
function num(n) { return Number(n || 0).toLocaleString('id-ID'); }

/* ============ BERSIHKAN ID ACAK (LID) DARI TEKS ============
 * WhatsApp mengirim LID: angka acak panjang seperti 198743215674839201@lid.
 * ID ini BOCOR ke teks yang dilihat user lewat 202 tempat yang memakai
 * pola `${jid.split('@')[0]}` — hasilnya user melihat "nomor" acak yang
 * sama sekali bukan nomor telepon.
 *
 * Fungsi ini membuang tampilan LID dan menggantinya dengan sebutan yang
 * jujur, sehingga tidak ada lagi nomor palsu di menu/fitur mana pun.
 * ========================================================== */
function bersihkanLid(teks) {
  if (typeof teks !== 'string') return teks;
  let t = teks
    // @198743215674839201@lid -> @pengguna
    .replace(/@?\d{12,}@lid/g, '@pengguna')
    // ID grup panjang
    .replace(/\d{15,}@g\.us/g, 'grup');

  /* LID juga sering tercetak TANPA penanda @lid, mis.
   * "@198743215674839201" karena kode memakai .split('@')[0].
   * Nomor telepon Indonesia diawali 62 (10-15 digit) -> JANGAN disentuh.
   * Angka panjang tanpa awalan 62 = ID internal -> sembunyikan. */
  t = t.replace(/@(\d{9,})(?!\d)/g, (utuh, angka) => {
    if (angka.startsWith('62') && angka.length <= 15) return utuh; // nomor asli
    if (angka.startsWith('0') && angka.length <= 14) return utuh;  // 08xxx
    return '@pengguna';
  });
  return t;
}

/* Ambil bagian yang aman ditampilkan.
 * LID = penanda @lid. Nomor telepon Indonesia diawali 62 dan panjangnya
 * 10-15 digit. Jangan menebak dari panjang saja: nomor asli harus tetap
 * tampil utuh, hanya LID yang diganti. */
function idTampil(jid) {
  const t = String(jid || '').split(':')[0];
  if (/@lid$/.test(t)) return 'pengguna';
  const nomor = t.split('@')[0];
  if (!/^\d+$/.test(nomor)) return nomor;
  if (nomor.startsWith('62') && nomor.length <= 15) return nomor; // nomor asli
  return 'pengguna'; // selain itu: ID internal
}

module.exports = {
  rapikanNomor,
  bersihkanLid,
  idTampil,
  nomorTampil,
  sleep, pick, randomInt, runtime, clockString, parseDur, formatDur, formatSize,
  norm, similar, escapeRegExp, jidNormalized, toUserJid, numberFromJid, isOwner,
  uid, timeNow, tanggal, jam, bytesFmt, num
};

/* ================= LEBAR BARIS PANEL (anti tampilan hancur) =================
 * Emoji & simbol seperti ▫️ ▪️ 🧩 1️⃣ punya lebar render berbeda dari jumlah
 * karakter. strlen() salah -> kotak WA meledak/berantakan. Fungsi di bawah
 * menghitung lebar TAMPILAN sesungguhnya (perkiraan konservatif untuk WA).
 */
const RE_ZWJ = /\u200d/g;
const RE_VS16 = /\ufe0f/g;
function lebarTampil(s) {
  let w = 0;
  const arr = Array.from(String(s));
  for (let i = 0; i < arr.length; i++) {
    const ch = arr[i];
    const cp = ch.codePointAt(0);
    if (cp === 0x200d || cp === 0xfe0f) continue;             // ZWJ & variation selector
    if (cp === 0x20e3) { w += 1; continue; }                  // keycap: digit(+1) -> total 2, non-digit -> 2
    // ▫️▪️ (25aa/25ab) = 1 kolom di WA
    if (cp === 0x25aa || cp === 0x25ab) { w += 1; continue; }
    // 〔 〕 「 」 dan panah dekoratif = 1 kolom
    if ((cp >= 0x3008 && cp <= 0x3011) || (cp >= 0x3014 && cp <= 0x301b) ||
        (cp >= 0x27e8 && cp <= 0x27e9) || cp === 0x27f6 || cp === 0x27f5 ||
        cp === 0x2039 || cp === 0x203a || cp === 0x27a1 || cp === 0x2b05 ||
        cp === 0x2b06 || cp === 0x2b07 || cp === 0x2190 || cp === 0x2191 ||
        cp === 0x2192 || cp === 0x2193) { w += 1; continue; }
    if ((cp >= 0x1100 && cp <= 0x115f) || (cp >= 0x2e80 && cp <= 0xa4cf) ||
        (cp >= 0xac00 && cp <= 0xd7a3) || (cp >= 0xf900 && cp <= 0xfaff) ||
        (cp >= 0xfe30 && cp <= 0xfe4f) || (cp >= 0xff00 && cp <= 0xff60) ||
        (cp >= 0x1f000 && cp <= 0x1faff) || (cp >= 0x2600 && cp <= 0x27bf) ||
        (cp >= 0x2b00 && cp <= 0x2bff)) w += 2;
    else if (cp >= 0x0300 && cp <= 0x036f) continue;          // combining
    else w += 1;
  }
  return w;
}
function padTampil(s, lebar, isi = ' ') {
  const kurang = lebar - lebarTampil(s);
  return kurang > 0 ? s + isi.repeat(kurang) : s;
}
/** Potong teks agar lebarnya <= lebar (tidak memotong emoji sembarangan) */
function potongTampil(s, lebar) {
  let out = '', w = 0;
  for (const ch of String(s)) {
    const lw = lebarTampil(ch);
    if (w + lw > lebar) break;
    out += ch; w += lw;
  }
  return out;
}
module.exports.lebarTampil = lebarTampil;
module.exports.padTampil = padTampil;
module.exports.potongTampil = potongTampil;
