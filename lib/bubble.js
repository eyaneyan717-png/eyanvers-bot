'use strict';
/* =====================================================================
 * BUBBLE — gelembung "sedang mengetik…" sebelum bot mengirim pesan.
 *
 * Kenapa file ini ada: setiap kali bot mau mengirim pesan, di chat harus
 * muncul bubble "mengetik…" DULU (persis seperti orang mengetik), baru
 * pesannya masuk — bukan muncul mendadak. Ini yang diminta pengguna
 * ("tambahkan bubble chat saat bot mau ngirim pesan"), BUKAN .qc.
 *
 * Cara kerja: pasang(sock) membungkus sock.sendMessage. Sebelum pesan
 * dikirim, bot mengirim presence 'composing' ke chat tujuan lalu menunggu
 * sejenak (JEDA_MS), baru pesan dikirim. Setelah TAHAN_MS tanpa pesan
 * baru, presence 'paused' dikirim otomatis (bubble hilang).
 *
 * Aturan hemat:
 *  - Pesan beruntun ke chat yang sama (< JENDELA_MS) TIDAK menunggu jeda
 *    lagi — cukup memakai bubble yang sedang tampil.
 *  - Aksi kontrol (hapus / react / edit) tidak memicu bubble.
 *  - status@broadcast & saluran (@newsletter) dilewati.
 *  - Sakelar: settings.typingBubble — default AKTIF; dimatikan lewat
 *    .bubblechat off (khusus owner).
 * ===================================================================== */

const db = require('./database');

const JEDA_MS = 450;        // lama bubble mengetik tampil sebelum pesan terkirim
const JENDELA_MS = 2500;    // pesan beruntun memakai bubble yang sama
const TAHAN_MS = 3000;      // 'paused' otomatis setelah ini

const jejak = new Map();        // chat -> waktu composing terakhir
const timerPaused = new Map();  // chat -> timer 'paused'

function tidur(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

/** Sakelar global: aktif kecuali settings.typingBubble === false. */
function aktif() {
  try { return db.settings().typingBubble !== false; } catch (_) { return true; }
}

/** Chat yang pantas diberi bubble (bukan status / saluran). */
function perluBubble(jid) {
  if (typeof jid !== 'string' || !jid) return false;
  if (jid === 'status@broadcast') return false;
  if (jid.endsWith('@newsletter')) return false;
  return true;
}

/** Aksi kontrol (hapus/react/edit) bukan "pesan baru" — tanpa bubble. */
function aksiKontrol(content) {
  return !!(content && typeof content === 'object' && (content.delete || content.react || content.edit));
}

/** Jadwalkan 'paused' otomatis; timer lama dibatalkan bila ada composing baru. */
function jadwalkanPaused(sock, jid, tahanMs) {
  const lama = timerPaused.get(jid);
  if (lama) clearTimeout(lama);
  const t = setTimeout(() => {
    timerPaused.delete(jid);
    jejak.delete(jid);
    try {
      const p = sock.sendPresenceUpdate('paused', jid);
      if (p && p.catch) p.catch(() => {});
    } catch (_) {}
  }, tahanMs);
  if (t.unref) t.unref();
  timerPaused.set(jid, t);
}

/**
 * Tampilkan bubble "mengetik…" untuk satu pengiriman.
 * @returns {Promise<boolean>} true bila bubble benar-benar ditampilkan.
 */
async function bubbleUntuk(sock, jid, content, atur = {}) {
  if (!sock || typeof sock.sendPresenceUpdate !== 'function') return false;
  if (!perluBubble(jid) || aksiKontrol(content)) return false;
  const jedaMs = Number.isFinite(atur.jedaMs) ? atur.jedaMs : JEDA_MS;
  const jendelaMs = Number.isFinite(atur.jendelaMs) ? atur.jendelaMs : JENDELA_MS;
  const tahanMs = Number.isFinite(atur.tahanMs) ? atur.tahanMs : TAHAN_MS;

  const segar = Date.now() - (jejak.get(jid) || 0) < jendelaMs;
  try {
    await sock.sendPresenceUpdate('composing', jid);
  } catch (_) {
    return false;                                  // presence gagal -> pesan tetap dikirim
  }
  jejak.set(jid, Date.now());
  jadwalkanPaused(sock, jid, tahanMs);
  if (!segar) await tidur(jedaMs);                 // kasih waktu bubble terlihat dulu
  return true;
}

/** Bungkus sock.sendMessage: bubble dulu, baru pesan terkirim. */
function pasang(sock, opsi = {}) {
  if (!sock || sock.__eyBubble) return sock;
  sock.__eyBubble = true;
  const asli = sock.sendMessage;
  if (typeof asli !== 'function') return sock;
  const atur = {
    jedaMs: Number.isFinite(opsi.jedaMs) ? opsi.jedaMs : JEDA_MS,
    jendelaMs: Number.isFinite(opsi.jendelaMs) ? opsi.jendelaMs : JENDELA_MS,
    tahanMs: Number.isFinite(opsi.tahanMs) ? opsi.tahanMs : TAHAN_MS
  };
  sock.sendMessage = async function (jid, content, opts) {
    try {
      if (aktif()) await bubbleUntuk(this, jid, content, atur);
    } catch (_) {}
    return asli.call(this, jid, content, opts);
  };
  return sock;
}

/** Hentikan semua timer & lupakan jejak (dipakai audit / shutdown). */
function bersihkan() {
  for (const t of timerPaused.values()) clearTimeout(t);
  timerPaused.clear();
  jejak.clear();
}

module.exports = { pasang, bubbleUntuk, aktif, perluBubble, aksiKontrol, bersihkan, JEDA_MS, JENDELA_MS, TAHAN_MS, jejak };
