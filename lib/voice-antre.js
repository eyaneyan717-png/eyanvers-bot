'use strict';
/**
 * ANTREAN KLONING SUARA
 *
 * Masalah: kuota GPU HuggingFace gratis hanya ~beberapa kloning per hari.
 * Kalau request ditolak, kloning hilang begitu saja.
 *
 * Solusi: simpan setiap permintaan ke antrean (db.voiceAntre). Setiap kali
 * kuota pulih (24 jam) atau bot restart, antrean diproses otomatis.
 * Hasil disimpan di voices/cache/<karakter>-<hash>.ogg supaya kloning
 * berikutnya tidak perlu GPU lagi — cukup pakai cache.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const db = require('./database');

const DIR_CACHE = path.join(__dirname, '..', 'voices', 'cache');

function siapkanCache() {
  try { fs.mkdirSync(DIR_CACHE, { recursive: true }); } catch (_) {}
}

function kunciCache(karakter, teks) {
  const h = crypto.createHash('sha1').update(String(karakter) + '|' + String(teks)).digest('hex').slice(0, 16);
  return path.join(DIR_CACHE, `${karakter}-${h}.ogg`);
}

/** ambil hasil kloning dari cache bila ada */
function dariCache(karakter, teks) {
  try {
    const f = kunciCache(karakter, teks);
    if (fs.existsSync(f)) {
      const st = fs.statSync(f);
      if (st.size > 1000) return fs.readFileSync(f);
    }
  } catch (_) {}
  return null;
}

function simpanCache(karakter, teks, buffer) {
  try {
    siapkanCache();
    fs.writeFileSync(kunciCache(karakter, teks), buffer);
    return true;
  } catch (_) { return false; }
}

/* ---------------- antrean ---------------- */
function antrean() {
  const d = db.load();
  d.voiceAntre = d.voiceAntre || [];
  return d.voiceAntre;
}

function tambah(karakter, teks, peminta) {
  const d = db.load();
  d.voiceAntre = d.voiceAntre || [];
  // hindari duplikat
  const sudah = d.voiceAntre.find(x => x.karakter === karakter && x.teks === teks);
  if (sudah) return sudah;
  const item = { id: Date.now().toString(36), karakter, teks, peminta, dibuat: Date.now(), percobaan: 0 };
  d.voiceAntre.push(item);
  db.save();
  return item;
}

function daftarAntre() {
  return antrean().map(x => ({ id: x.id, karakter: x.karakter, teks: x.teks.slice(0, 40), percobaan: x.percobaan }));
}

function hapus(id) {
  const d = db.load();
  d.voiceAntre = (d.voiceAntre || []).filter(x => x.id !== id);
  db.save();
}

/**
 * Proses antrean. Dipanggil saat kuota diduga pulih / bot start.
 * onHasil(item, buffer) dipanggil untuk tiap keberhasilan.
 */
async function proses(onHasil, batas = 3) {
  const klon = require('./voice-clone');
  const daftar = antrean();
  const berhasil = [], gagal = [];
  for (const item of daftar) {
    if (berhasil.length >= batas) break;
    if (item.percobaan >= 10) { // sudah terlalu sering gagal
      hapus(item.id);
      gagal.push({ ...item, alasan: 'terlalu banyak percobaan' });
      continue;
    }
    const ada = require('./voice-neural');
    try {
      const h = await klon.cobaKloning(item.teks, item.karakter);
      if (h && h.mp3) {
        // konversi ke ogg lewat voice-neural agar siap kirim
        const hasil = await ada.voiceNote(item.teks, item.karakter);
        simpanCache(item.karakter, item.teks, hasil.buffer);
        hapus(item.id);
        berhasil.push({ item, hasil });
        if (onHasil) { try { await onHasil(item, hasil); } catch (_) {} }
      } else {
        item.percobaan = (item.percobaan || 0) + 1;
        db.save();
        gagal.push({ ...item, alasan: h?.gagal || 'tidak ada hasil' });
        // kalau kuota habis, hentikan putaran ini
        if (/kuota/i.test(h?.gagal || '')) break;
      }
    } catch (e) {
      item.percobaan = (item.percobaan || 0) + 1;
      db.save();
      gagal.push({ ...item, alasan: e.message.slice(0, 60) });
      if (/kuota/i.test(e.message)) break;
    }
  }
  return { berhasil, gagal, sisa: antrean().length };
}

module.exports = { tambah, proses, daftarAntre, hapus, dariCache, simpanCache, siapkanCache, DIR_CACHE };
