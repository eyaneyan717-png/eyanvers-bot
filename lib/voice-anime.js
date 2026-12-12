'use strict';
/**
 * SUARA ANIME ASLI — pengganti sistem kloning.
 *
 * Alih-alih meniru suara (kloning), bot memutar REKAMAN ASLI karakter dari anime.
 * Sumber: klip publik (myinstants.com) + klip yang kamu kirim sendiri.
 *
 * Cara kerja:
 *   .rp rem halo  ->  AI menulis dialog  ->  bot menyisipkan klip suara Rem ASLI
 *                     di antara potongan kalimat, sehingga VN berisi suara Rem sungguhan.
 *
 * Struktur folder:
 *   voices/anime/<karakter>.mp3   = satu klip utama (diputar utuh)
 *   voices/anime/<karakter>/*.mp3 = banyak klip (dipilih bergiliran per kalimat)
 *
 * Prioritas suara (voice-neural):
 *   1. anime-asli   -> rekaman asli dipadukan dengan TTS pengisi
 *   2. cache        -> TTS yang sudah disimpan
 *   3. edge-neural  -> cadangan
 */
const fs = require('fs');
const path = require('path');

const DIR_ANIME = path.join(__dirname, '..', 'voices', 'anime');
const EXT = ['.mp3', '.ogg', '.m4a', '.wav', '.opus'];

function siapkan() {
  try { fs.mkdirSync(DIR_ANIME, { recursive: true }); } catch (_) {}
}

function bersih(nama) {
  return String(nama || '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** daftar klip untuk satu karakter (bisa 1 file atau folder berisi banyak) */
function klipUntuk(karakter) {
  const k = bersih(karakter);
  if (!k) return [];
  const hasil = [];
  // 1) file tunggal voices/anime/<karakter>.<ext>
  for (const ext of EXT) {
    const f = path.join(DIR_ANIME, k + ext);
    try { if (fs.existsSync(f) && fs.statSync(f).size > 2000) hasil.push(f); } catch (_) {}
  }
  // 2) folder voices/anime/<karakter>/ berisi banyak klip
  const dir = path.join(DIR_ANIME, k);
  try {
    if (fs.existsSync(dir) && fs.statSync(dir).isDirectory()) {
      for (const f of fs.readdirSync(dir)) {
        if (EXT.includes(path.extname(f).toLowerCase())) {
          const full = path.join(dir, f);
          try { if (fs.statSync(full).size > 2000) hasil.push(full); } catch (_) {}
        }
      }
    }
  } catch (_) {}
  return hasil;
}

/** apakah karakter punya suara anime asli */
function ada(karakter) {
  return klipUntuk(karakter).length > 0;
}

/** ambil satu klip, bergiliran berdasarkan indeks */
function ambilKlip(karakter, indeks = 0) {
  const k = klipUntuk(karakter);
  if (!k.length) return null;
  return k[Math.abs(indeks) % k.length];
}

/** daftar semua karakter yang punya suara anime asli */
function daftar() {
  siapkan();
  const set = new Set();
  try {
    for (const f of fs.readdirSync(DIR_ANIME)) {
      const full = path.join(DIR_ANIME, f);
      const st = fs.statSync(full);
      if (st.isDirectory()) {
        const isi = fs.readdirSync(full).filter(x => EXT.includes(path.extname(x).toLowerCase()));
        if (isi.length) set.add(f);
      } else if (EXT.includes(path.extname(f).toLowerCase()) && st.size > 2000) {
        set.add(f.replace(/\.[^.]+$/, ''));
      }
    }
  } catch (_) {}
  return [...set].sort();
}

/** simpan klip baru dari upload user (video/audio sudah diekstrak ke mp3) */
function simpanKlip(karakter, buffer) {
  siapkan();
  const k = bersih(karakter);
  if (!k) return null;
  const dir = path.join(DIR_ANIME, k);
  try {
    fs.mkdirSync(dir, { recursive: true });
    const nama = `klip-${Date.now()}.mp3`;
    fs.writeFileSync(path.join(dir, nama), buffer);
    return path.join(dir, nama);
  } catch (_) {
    // fallback: timpa file utama
    try {
      const f = path.join(DIR_ANIME, k + '.mp3');
      fs.writeFileSync(f, buffer);
      return f;
    } catch (_) { return null; }
  }
}

function hapusKlip(karakter) {
  const k = bersih(karakter);
  let n = 0;
  for (const ext of EXT) {
    try {
      const f = path.join(DIR_ANIME, k + ext);
      if (fs.existsSync(f)) { fs.unlinkSync(f); n++; }
    } catch (_) {}
  }
  try {
    const dir = path.join(DIR_ANIME, k);
    if (fs.existsSync(dir)) {
      for (const f of fs.readdirSync(dir)) { fs.unlinkSync(path.join(dir, f)); n++; }
      fs.rmdirSync(dir);
    }
  } catch (_) {}
  return n;
}

module.exports = { DIR_ANIME, ada, ambilKlip, klipUntuk, daftar, simpanKlip, hapusKlip, siapkan, bersih };
