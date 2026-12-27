'use strict';
/* Dadu dari chat bisa saja "abc", -5, 1e9, atau kosong. Semua mesin memakai
 * DADU() supaya nilainya selalu 0..6 (0 dipakai uji/lemparan nol). */
function DADU(v, bawaan = 0) {
  const n = Number(v);
  if (!Number.isFinite(n)) return bawaan;
  return Math.max(0, Math.min(6, Math.trunc(n)));
}

/* ============================================================================
 * ARENA — perkakas bersama untuk semua mesin game multiplayer.
 *
 * Pemilik bot: *"Game nya disempurnakan ikutin konsepnya dan rombak semua game
 * multiplayer"*. Konsepnya (yang sudah dipakai lobi `main → masuk → gas →
 * lempar`): bot jadi WASIT, aturan dihitung di server, papan dikirim sebagai
 * kartu HTML, tombol maksimal 3 dan TIDAK memakai poll, dan setiap giliran
 * punya batas waktu yang dilewati otomatis (bukan menggantung selamanya).
 *
 * Berkas ini hanya berisi fungsi kecil yang dipakai semua mesin supaya tidak
 * ada duplikasi: sumber acak (bisa diganti saat uji), dadu, kocok, escape HTML.
 * ========================================================================== */

let sumberAcak = null;          // khusus uji: () => 0..1

function acak() {
  return sumberAcak ? sumberAcak() : Math.random();
}

function dadu(sisi = 6) {
  return 1 + Math.floor(acak() * sisi);
}

function pilih(array) {
  if (!Array.isArray(array) || !array.length) return null;
  return array[Math.floor(acak() * array.length)];
}

/** Fisher–Yates memakai sumber acak yang sama (supaya bisa diuji deterministik) */
function kocok(array) {
  const a = array.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(acak() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function esc(x) {
  return String(x == null ? '' : x)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** "62812...@s.whatsapp.net" -> "62812..." */
function nomor(jid) {
  return String(jid || '').split('@')[0];
}

const WARNA_PEMAIN = ['#2f6fe0', '#e33b3b', '#2f9e58', '#e0a72f'];
const NAMA_WARNA_PEMAIN = ['Biru', 'Merah', 'Hijau', 'Kuning'];

module.exports = {
  DADU,
  acak, dadu, pilih, kocok, esc, nomor,
  WARNA_PEMAIN, NAMA_WARNA_PEMAIN,
  _setAcak(fn) { sumberAcak = fn; },
};
