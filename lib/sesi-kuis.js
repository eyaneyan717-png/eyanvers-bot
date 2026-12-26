'use strict';
/* ============================================================================
 * SESI KUIS BERSAMA — dipakai semua game Zireku (brankas, cryptarithm, goa, jkt,
 * tebakberita, …) SEKALIGUS oleh perintah *skip / *clue.
 *
 * Dulu tiap modul punya Map sendiri, sehingga ".quizskip" tidak tahu soal mana
 * yang sedang berjalan. Sekarang satu tempat, jadi skip/clue benar-benar
 * berfungsi untuk game apa pun yang aktif di chat itu.
 * ========================================================================== */
const SESI = new Map();
const TTL = 10 * 60 * 1000;

function simpan(chat, data) {
  SESI.set(String(chat), { ...data, t: Date.now() });
  return SESI.get(String(chat));
}

function ambil(chat) {
  const s = SESI.get(String(chat));
  if (!s) return null;
  if (Date.now() - s.t > TTL) { SESI.delete(String(chat)); return null; }
  return s;
}

function hapus(chat) { return SESI.delete(String(chat)); }

/** Untuk .quizskip / .wordskip / … */
function lewati(chat) {
  const s = ambil(chat);
  if (!s) return { ada: false };
  hapus(chat);
  return { ada: true, jenis: s.jenis, jawab: s.jawab, soal: s.soal };
}

/** Untuk .quizclue / .wordclue / … */
function petunjuk(chat) {
  const s = ambil(chat);
  if (!s) return { ada: false };
  if (!s.jawab) return { ada: true, jenis: s.jenis, teks: 'Soal ini tidak punya jawaban teks (game aksi).' };
  const jawab = String(s.jawab);
  const buka = Math.max(1, Math.ceil(jawab.length / 3));
  const sensor = jawab.slice(0, buka) + '*'.repeat(Math.max(0, jawab.length - buka));
  return { ada: true, jenis: s.jenis, soal: s.soal, teks: `Petunjuk: *${sensor}* (${jawab.length} karakter)` };
}

module.exports = { simpan, ambil, hapus, lewati, petunjuk, SESI };
