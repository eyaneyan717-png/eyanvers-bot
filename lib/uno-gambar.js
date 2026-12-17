'use strict';
/* ============================================================================
 * lib/uno-gambar.js — gambar varian UNO (klasik / FLIP / NO MERCY)
 *
 * Gambar diambil dari foto/artikel publik permainan aslinya (bukan hasil
 * generasi AI) lalu disimpan di `assets/games/`:
 *   uno-klasik.jpg   -> foto kartu UNO klasik (merah/kuning/hijau/biru + wild +4)
 *   uno-flip.jpg     -> poster resmi UNO FLIP! (sisi terang vs sisi gelap)
 *   uno-nomercy.jpg  -> foto kartu UNO Show 'em No Mercy (+2/+4/wild reverse +4/+6/+10)
 * Sumber lengkap: assets/games/SUMBER-GAMBAR.md
 *
 * Dipakai untuk:
 *   - banner saat lobby/permainan dibuat (`uno start`, `uno start flip`, …)
 *   - perintah `uno varian` (lihat ketiga varian sekaligus)
 * Gambar TIDAK wajib: kalau file hilang, bot tetap jalan (kembali ke teks).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'assets', 'games');

const GAMBAR = {
  classic: 'uno-klasik.jpg',
  flip: 'uno-flip.jpg',
  nomercy: 'uno-nomercy.jpg'
};

const JUDUL = {
  classic: 'UNO KLASIK',
  flip: 'UNO FLIP!',
  nomercy: "UNO SHOW 'EM NO MERCY"
};

const RINGKAS = {
  classic:
    '🃏 *108 kartu* — cocokkan warna atau angka.\n' +
    '• *+2 / skip / balik* = lawan kena\n' +
    '• *wild +4* hanya kalau tak punya kartu sewarna\n' +
    '• sisa 1 kartu wajib bilang *UNO*',
  flip:
    '🔄 *112 kartu dua sisi* — kartu *flip* membalik SEMUA kartu di meja & tangan.\n' +
    '• Sisi *terang*: draw one, wild draw 2\n' +
    '• Sisi *gelap* (pink/teal/oranye/ungu): draw five, skip semua, wild draw color\n' +
    '• wild draw 2 / draw color hanya tanpa kartu sewarna',
  nomercy:
    '😈 *168 kartu* — paling brutal.\n' +
    '• *+2 +4 +6 +10* bisa ditumpuk (nilai harus ≥ terakhir)\n' +
    '• *roulette warna, buang semua, skip semua*\n' +
    '• kartu *7* tukar tangan, *0* serahkan tangan\n' +
    '• tangan *25 kartu = gugur*'
};

const CARA = {
  classic: 'uno start',
  flip: 'uno start flip',
  nomercy: 'uno start nomercy'
};

const cache = new Map();

/** path file gambar untuk satu varian (null kalau varian tak dikenal) */
function berkas(mode, dir = DIR) {
  const nama = GAMBAR[mode];
  return nama ? path.join(dir, nama) : null;
}

/** buffer gambar (di-cache); null kalau file tidak ada */
function baca(mode, dir = DIR) {
  const f = berkas(mode, dir);
  if (!f) return null;
  const kunci = f;
  if (cache.has(kunci)) return cache.get(kunci);
  try {
    const buf = fs.readFileSync(f);
    cache.set(kunci, buf);
    return buf;
  } catch (_) {
    return null;
  }
}

/** caption siap kirim untuk satu varian */
function caption(mode, ekstra = '') {
  if (!JUDUL[mode]) return ekstra || '';
  const p = '.';
  return (
    `🎴 *${JUDUL[mode]}*\n` +
    `${'━'.repeat(18)}\n` +
    `${RINGKAS[mode]}\n\n` +
    `▶️ Mulai: *${p}${CARA[mode]}*\n` +
    `🤖 Lawan bot: *${p}${CARA[mode]} bot*` +
    (ekstra ? `\n\n${ekstra}` : '')
  );
}

/**
 * Kirim gambar varian ke sebuah chat.
 * @returns {Promise<boolean>} true kalau gambar terkirim
 */
async function kirim(sock, jid, mode, opsi = {}) {
  const buf = baca(mode, opsi.dir);
  if (!buf || !sock || typeof sock.sendMessage !== 'function' || !jid) return false;
  try {
    await sock.sendMessage(jid, {
      image: buf,
      caption: opsi.caption || caption(mode, opsi.ekstra)
    }, opsi.quoted ? { quoted: opsi.quoted } : undefined);
    return true;
  } catch (_) {
    return false;
  }
}

/** daftar ketiga varian + status gambarnya (untuk audit / perintah `uno varian`) */
function semua(dir = DIR) {
  return ['classic', 'flip', 'nomercy'].map(mode => ({
    mode,
    judul: JUDUL[mode],
    berkas: GAMBAR[mode],
    path: berkas(mode, dir),
    ada: !!baca(mode, dir)
  }));
}

module.exports = { GAMBAR, JUDUL, RINGKAS, CARA, DIR, berkas, baca, caption, kirim, semua };
