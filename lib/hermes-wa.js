'use strict';
/* ============================================================================
 * HERMES-WA — pemeriksa tabrakan nomor WhatsApp
 *
 * MASALAHNYA:
 *   Hermes Agent punya kemampuan menjadi bot WhatsApp sendiri (bridge Baileys,
 *   `hermes whatsapp` + `hermes gateway`). Kalau bridge itu dipasang pada NOMOR
 *   YANG SAMA dengan bot ini, kedua program akan berebut identitas yang sama:
 *
 *     • WhatsApp mengirim "Stream Errored (conflict)" → salah satu sesi
 *       ditendang keluar, lalu bot login ulang, lalu Hermes ditendang, berulang.
 *     • Kedua program membalas SETIAP pesan masuk → pengguna menerima dua
 *       jawaban untuk satu pertanyaan.
 *     • Kunci enkripsi (Signal session) dirotasi oleh dua klien sekaligus →
 *       sebagian pesan gagal didekripsi / hilang.
 *
 *   Jadi nomor ini HANYA boleh dipegang satu program. Bisa:
 *     A. bot ini memegang WhatsApp, Hermes jadi otak lewat API  (paling aman,
 *        dan itulah yang sudah terpasang di lib/hermes.js), atau
 *     B. Hermes memegang WhatsApp, bot ini dimatikan (kehilangan 2355 fitur),
 *        atau
 *     C. Hermes memakai NOMOR KEDUA (aman untuk keduanya berjalan bersamaan).
 *
 * Berkas ini mendeteksi keadaan itu secara nyata: membaca nomor yang dipakai bot
 * (sessions/creds.json) dan nomor yang dipakai Hermes
 * (~/.hermes/platforms/whatsapp/session/creds.json).
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const os = require('os');

const AKAR = path.resolve(__dirname, '..');

/** ambil nomor (digit saja) dari sebuah creds.json Baileys */
function nomorDariCreds(berkas) {
  try {
    const j = JSON.parse(fs.readFileSync(berkas, 'utf8'));
    const id = j && j.me && (j.me.id || j.me.jid);
    if (!id) return null;
    return String(id).split('@')[0].split(':')[0].replace(/[^0-9]/g, '') || null;
  } catch (_) { return null; }
}

/** berkas creds milik bot ini (urutan pencarian) */
function kandidatCredsBot() {
  const daftar = [];
  const sesi = process.env.SESSION_DIR;
  if (sesi) daftar.push(path.join(sesi, 'creds.json'), path.join(sesi, 'baileys', 'creds.json'));
  daftar.push(
    path.join(AKAR, 'sessions', 'creds.json'),
    path.join('/data', 'sessions', 'creds.json'),
    path.join(AKAR, 'auth', 'creds.json'),
  );
  return daftar;
}

/** berkas creds milik bridge WhatsApp Hermes */
function kandidatCredsHermes() {
  const rumah = process.env.HERMES_HOME || path.join(os.homedir(), '.hermes');
  return [
    path.join(rumah, 'platforms', 'whatsapp', 'session', 'creds.json'),
    path.join(rumah, 'platforms', 'whatsapp', 'creds.json'),
    path.join(rumah, 'whatsapp', 'session', 'creds.json'),
    path.join(rumah, 'wa_auth', 'creds.json'),
  ];
}

function cariPertama(kandidat, reader) {
  for (const b of kandidat) {
    const n = reader(b);
    if (n) return { nomor: n, berkas: b };
  }
  return { nomor: null, berkas: null };
}

function samarkan(nomor) {
  const s = String(nomor || '');
  if (s.length < 8) return s ? '••••' : '(kosong)';
  return s.slice(0, 4) + '••••' + s.slice(-3);
}

/**
 * Periksa tabrakan nomor.
 * @returns {{keadaan:'konflik'|'aman'|'tidak-diketahui', bot:object, hermes:object, pesan:string, saran:string}}
 */
function periksa() {
  const bot = cariPertama(kandidatCredsBot(), nomorDariCreds);
  const hermes = cariPertama(kandidatCredsHermes(), nomorDariCreds);

  /* nomor boleh diisi manual kalau creds tidak bisa dibaca (mis. beda mesin) */
  if (!bot.nomor && process.env.PAIRING_NUMBER) {
    const n = String(process.env.PAIRING_NUMBER).replace(/[^0-9]/g, '');
    if (n) bot.nomor = n, bot.berkas = '(PAIRING_NUMBER di .env)';
  }
  if (!hermes.nomor && process.env.HERMES_WA_NUMBER) {
    const n = String(process.env.HERMES_WA_NUMBER).replace(/[^0-9]/g, '');
    if (n) hermes.nomor = n, hermes.berkas = '(HERMES_WA_NUMBER di .env)';
  }

  const hasil = { bot: { ...bot, tampil: samarkan(bot.nomor) }, hermes: { ...hermes, tampil: samarkan(hermes.nomor) } };

  if (!bot.nomor || !hermes.nomor) {
    const kurang = [!bot.nomor ? 'nomor bot' : null, !hermes.nomor ? 'nomor Hermes' : null].filter(Boolean);
    return {
      ...hasil, keadaan: 'tidak-diketahui',
      pesan: `Tidak bisa membandingkan: ${kurang.join(' & ')} belum ditemukan.`,
      saran: 'Bridge WhatsApp Hermes sepertinya belum pernah dipasangkan di mesin ini ' +
        '(belum ada ~/.hermes/platforms/whatsapp/session/creds.json). Kalau Hermes ada di ' +
        'mesin/container lain, isi HERMES_WA_NUMBER di .env supaya pemeriksaan ini bisa jalan.',
    };
  }

  if (bot.nomor === hermes.nomor) {
    return {
      ...hasil, keadaan: 'konflik',
      pesan: 'NOMOR SAMA — bridge WhatsApp Hermes memakai nomor yang sama dengan bot ini.',
      saran: 'JANGAN dinyalakan begini. Salah satu akan ditendang terus ("Stream Errored ' +
        '(conflict)") dan pesan bisa dobel/gagal didekripsi. Pilih: (A) biarkan bot ini yang ' +
        'memegang WhatsApp dan Hermes jadi otak lewat API server — sudah terpasang; ' +
        '(B) beri Hermes nomor WhatsApp KEDUA; (C) matikan bot ini kalau Hermes yang mau ' +
        'memegang nomor tersebut.',
    };
  }

  return {
    ...hasil, keadaan: 'aman',
    pesan: 'Nomor BERBEDA — bot ini dan bridge Hermes boleh berjalan bersamaan.',
    saran: 'Tetap pastikan keduanya tidak diarahkan ke grup yang sama kalau tidak mau ' +
      'mendapat dua jawaban untuk satu pesan.',
  };
}

module.exports = { periksa, nomorDariCreds, samarkan, kandidatCredsBot, kandidatCredsHermes };
