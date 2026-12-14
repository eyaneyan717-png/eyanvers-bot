'use strict';
/* =====================================================================
 * PESAN-BOT — melacak pesan yang DIKIRIM BOT sendiri (kunci + teksnya).
 *
 * Dipakai fitur KHUSUS OWNER:
 *   .hapusbot  -> hapus pesan bot (yang dibalas ATAU yang terakhir di chat)
 *   .editbot   -> edit teks pesan bot (yang dibalas ATAU yang terakhir)
 *
 * Tanpa pelacak ini, hapus/edit hanya bisa lewat "reply" ke pesan bot.
 * Dengan pelacak ini owner cukup ketik .hapusbot / .editbot <teks>.
 *
 * Cara pasang: require('./lib/pesan-bot').pasang(sock) sekali setelah
 * makeWASocket — sendMessage dibungkus, hasilnya (key) dicatat per chat.
 * ===================================================================== */

const MAKS_PER_CHAT = 30;              // simpan 30 pesan bot terakhir per chat
const simpanan = new Map();            // chat -> [{ key, teks, waktu }]

/** Bungkus sock.sendMessage supaya setiap pesan keluar bot tercatat. */
function pasang(sock) {
  if (!sock || sock.__eyLacakPesan) return sock;
  sock.__eyLacakPesan = true;
  const asli = sock.sendMessage;
  if (typeof asli !== 'function') return sock;
  sock.sendMessage = async function (jid, content, opts) {
    const hasil = await asli.call(this, jid, content, opts);
    try { catat(jid, hasil, content); } catch (_) {}
    return hasil;
  };
  return sock;
}

/** Catat satu pesan keluar (dipanggil otomatis oleh pasang, bisa juga manual). */
function catat(jid, hasil, content) {
  const key = hasil && hasil.key;
  if (!key || !key.id) return;
  if (!content || typeof content !== 'object') return;
  /* jangan catat aksi kontrol (hapus/react/edit) — hanya pesan baru */
  if (content.delete || content.react || content.edit) return;
  const teks = String(content.text || content.caption || '').trim();
  const daftar = simpanan.get(jid) || [];
  daftar.push({ key: { remoteJid: key.remoteJid || jid, fromMe: true, id: key.id }, teks, waktu: Date.now() });
  while (daftar.length > MAKS_PER_CHAT) daftar.shift();
  simpanan.set(jid, daftar);
}

/** Pesan bot terakhir di sebuah chat (atau null). */
function terakhir(chat) {
  const d = simpanan.get(chat) || [];
  return d.length ? d[d.length - 1] : null;
}

/** Cari catatan berdasarkan id pesan. */
function cari(chat, id) {
  const d = simpanan.get(chat) || [];
  for (let i = d.length - 1; i >= 0; i--) if (d[i].key && d[i].key.id === id) return d[i];
  return null;
}

/** Buang catatan (mis. setelah pesannya dihapus). */
function lupakan(chat, id) {
  const d = simpanan.get(chat) || [];
  simpanan.set(chat, d.filter(x => !(x.key && x.key.id === id)));
}

/** Perbarui teks catatan setelah pesannya diedit (.editbot). */
function perbarui(chat, id, teksBaru) {
  const d = simpanan.get(chat) || [];
  for (let i = d.length - 1; i >= 0; i--) {
    if (d[i].key && d[i].key.id === id) { d[i].teks = String(teksBaru || ''); return true; }
  }
  return false;
}

function bersihkan() { simpanan.clear(); }

module.exports = { pasang, catat, terakhir, cari, lupakan, perbarui, bersihkan, simpanan };
