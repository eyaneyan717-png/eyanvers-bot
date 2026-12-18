'use strict';
/* ============================================================================
 * lib/kartu-gambar.js — gambar tiap kartu UNO + montase tangan pemain
 *
 * Gambar kartu dibuat oleh `scripts/buat-kartu.js` (digambar dari kode, bukan
 * hasil AI) dan disimpan di:
 *   assets/kartu/classic/      (54 kartu, 220x330)
 *   assets/kartu/flip-terang/  (54 kartu)
 *   assets/kartu/flip-gelap/   (54 kartu, warna pink/teal/oranye/ungu)
 *   assets/kartu/nomercy/      (69 kartu: +2/+4/+6/+10, buang semua, roulette…)
 *
 * Fungsi utama `montage()` menempelkan kartu jadi SATU gambar (pakai `sharp`
 * yang sudah jadi dependensi bot), supaya tangan pemain bisa dikirim sebagai
 * gambar di DM — bukan cuma daftar teks.
 *
 * Semua fungsi aman: kalau `sharp`/aset tidak ada, hasilnya `null` dan bot
 * kembali memakai teks biasa (tidak pernah melempar error).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

let sharp = null;
try { sharp = require('sharp'); } catch (_) {}

const DIR = path.join(__dirname, '..', 'assets', 'kartu');

/** folder gambar sesuai varian (FLIP punya dua sisi) */
function folder(mode = 'classic', sisi) {
  if (mode === 'flip') return sisi === 'gelap' ? 'flip-gelap' : 'flip-terang';
  if (mode === 'nomercy') return 'nomercy';
  return 'classic';
}

/** path gambar satu kartu */
function berkas(kode, opsi = {}) {
  const dir = opsi.dir || path.join(DIR, folder(opsi.mode, opsi.sisi));
  return path.join(dir, String(kode) + '.png');
}

const cache = new Map();

/** buffer PNG satu kartu (di-cache); null kalau tidak ada */
function baca(kode, opsi = {}) {
  const f = berkas(kode, opsi);
  if (cache.has(f)) return cache.get(f);
  try {
    const buf = fs.readFileSync(f);
    cache.set(f, buf);
    return buf;
  } catch (_) {
    cache.set(f, null);
    /* FLIP: kalau sisi seberang belum punya gambar, pakai sisi yang ada
       supaya tangan tidak bolong-bolong (desain tetap kartu yang sama). */
    if (!opsi.dir && folder(opsi.mode, opsi.sisi) === 'flip-gelap') {
      try {
        const buf2 = fs.readFileSync(berkas(kode, { mode: opsi.mode, sisi: 'terang' }));
        cache.set(f, buf2);
        return buf2;
      } catch (_) {}
    }
    return null;
  }
}

/** apakah gambar kartu tersedia */
function ada(kode, opsi = {}) {
  return !!baca(kode, opsi);
}

/** daftar kode yang gambarnya tidak tersedia (untuk audit) */
function hilang(daftar, opsi = {}) {
  return (daftar || []).filter(k => !ada(k, opsi));
}

/**
 * Tempel beberapa kartu jadi satu gambar.
 * @param {string[]} daftar kode kartu
 * @param {object} opsi {mode, sisi, kolom, skala, latar, dir}
 * @returns {Promise<Buffer|null>}
 */
async function montage(daftar, opsi = {}) {
  if (!sharp) return null;
  const kode = (daftar || []).filter(Boolean);
  if (!kode.length) return null;
  const kolom = Math.max(1, Math.min(8, opsi.kolom || 5));
  const skala = opsi.skala || 0.55;
  const lebar = Math.round(220 * skala);
  const tinggi = Math.round(330 * skala);
  const jarak = opsi.jarak || 10;
  const latar = opsi.latar || { r: 18, g: 18, b: 26, alpha: 1 };

  const potongan = [];
  for (let i = 0; i < kode.length; i++) {
    const buf = baca(kode[i], opsi);
    if (!buf) continue;
    let kecil;
    try { kecil = await sharp(buf).resize(lebar, tinggi, { fit: 'fill' }).png().toBuffer(); } catch (_) { continue; }
    potongan.push({
      input: kecil,
      left: jarak + (i % kolom) * (lebar + jarak),
      top: jarak + Math.floor(i / kolom) * (tinggi + jarak)
    });
  }
  if (!potongan.length) return null;

  const baris = Math.ceil(potongan.length / kolom);
  const kanvas = {
    width: jarak + kolom * (lebar + jarak),
    height: jarak + baris * (tinggi + jarak),
    channels: 4,
    background: latar
  };
  try {
    return await sharp({ create: kanvas }).composite(potongan).png({ compressionLevel: 9 }).toBuffer();
  } catch (_) {
    return null;
  }
}

/** ringkas: berapa kartu yang punya gambar, dari total */
function cakupan(daftar, opsi = {}) {
  const total = (daftar || []).length;
  const punya = total - hilang(daftar, opsi).length;
  return { punya, total, persen: total ? Math.round((punya / total) * 100) : 0 };
}

module.exports = { DIR, folder, berkas, baca, ada, hilang, montage, cakupan, adaSharp: !!sharp };
