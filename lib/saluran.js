'use strict';
/* ============================================================================
 * lib/saluran.js — satu pintu untuk SALURAN (WhatsApp Channel) & INFO UPDATE
 *
 * Kenapa dipisah: link saluran + JID + nama saluran + changelog dipakai banyak
 * tempat (menu, .salurkan, .infosaluran, .postupdate, pesan "diteruskan").
 * Dulu link hanya dari .env dan JID-nya salah pakai link (pesan "diteruskan"
 * jadi tidak menempel ke saluran). Sekarang semuanya lewat sini.
 * ========================================================================== */

const fs = require('fs');
const path = require('path');
const cfg = require('../config');

/** link undangan saluran yang aktif ('' kalau belum diatur) */
function link() {
  return String((cfg.links && cfg.links.channel) || '').trim();
}

/** kode saluran: 0029VbDnk99Au3aVk9sici03 */
function kode() {
  const l = link();
  const dariLink = (l.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/) || [])[1];
  if (dariLink) return dariLink;
  const id = String((cfg.links && cfg.links.channelId) || '');
  return id.includes('@') ? id.split('@')[0] : id;
}

/** JID saluran: 0029VbDnk99Au3aVk9sici03@newsletter */
function jid() {
  const j = String((cfg.links && cfg.links.channelId) || '');
  if (j.includes('@')) return j;
  const k = kode();
  return k ? `${k}@newsletter` : '';
}

/** nama tampil saluran */
function nama() {
  return String((cfg.links && cfg.links.channelName) || `${cfg.botName} • ${cfg.ownerName}`);
}

/** siap dipakai? (link + jid valid) */
function siap() {
  return /^https?:\/\//i.test(link()) && /@newsletter$/.test(jid());
}

/** data tambahan dari database (dibuat, pengikut, dsb) */
function meta() {
  try {
    const db = require('./database');
    const d = db.load();
    return d.saluran || {};
  } catch (_) { return {}; }
}

function simpanMeta(data) {
  try {
    const db = require('./database');
    const d = db.load();
    d.saluran = Object.assign({}, d.saluran || {}, data);
    db.save();
    return d.saluran;
  } catch (_) { return null; }
}

/** jumlah pengikut (kalau socket mendukung) */
async function pengikut(sock) {
  const j = jid();
  if (!sock || !j) return null;
  try {
    if (typeof sock.newsletterSubscribers === 'function') {
      const r = await sock.newsletterSubscribers(j);
      const n = r && (r.subscribers ?? r.count);
      if (Number.isFinite(Number(n))) return Number(n);
    }
  } catch (_) {}
  return null;
}

/* ======================== INFO UPDATE (CHANGELOG) ======================== */

function fileUpdate() {
  return (cfg.update && cfg.update.file) || path.join(__dirname, '..', 'UPDATE-BOT.md');
}

/** baca changelog; kembalikan array entri { judul, isi, tanggal } */
function entriUpdate() {
  let isi = '';
  try { isi = fs.readFileSync(fileUpdate(), 'utf8'); } catch (_) { return []; }
  const bagian = isi.split(/^## /m).slice(1);
  return bagian.map(b => {
    const baris = b.split('\n');
    const judul = (baris.shift() || '').trim();
    const badan = baris.join('\n').trim();
    const tgl = (judul.match(/(\d{4}-\d{2}-\d{2})/) || [])[1]
      || (badan.match(/(\d{4}-\d{2}-\d{2})/) || [])[1] || '';
    return { judul, isi: badan, tanggal: tgl };
  });
}

/** ambil n entri terbaru (entri terbaru selalu di atas file) */
function updateTerbaru(n = 3) {
  return entriUpdate().slice(0, Math.max(1, n));
}

/** tambahkan entri baru di atas (dipakai `.tambahupdate`) */
function tambahUpdate(judul, isi) {
  const f = fileUpdate();
  const sekarang = new Date().toISOString().slice(0, 10);
  let kepala = '# INFO UPDATE BOT\n\n';
  let sisa = '';
  try {
    const lama = fs.readFileSync(f, 'utf8');
    const potong = lama.indexOf('\n## ');
    if (potong >= 0) { kepala = lama.slice(0, potong + 1); sisa = lama.slice(potong + 1); }
    else sisa = '';
  } catch (_) {}
  const entri = `## ${sekarang} — ${judul}\n\n${String(isi).trim()}\n\n`;
  fs.writeFileSync(f, kepala + entri + sisa, 'utf8');
  return { judul, tanggal: sekarang };
}

/** markdown file (**tebal**) -> format WhatsApp (*tebal*) */
function wa(teks) {
  return String(teks || '')
    .replace(/\*\*(.+?)\*\*/g, '*$1*')
    .replace(/`([^`]+)`/g, '$1');
}

/** ringkas 1 entri jadi teks siap kirim */
function teksEntri(e, opsi = {}) {
  const garis = '━'.repeat(18);
  const judul = String(e.judul || '').replace(/^\d{4}-\d{2}-\d{2}\s*[—-]\s*/, '').trim();
  return (
    `🆕 *${judul}*` + (e.tanggal ? ` (${e.tanggal})` : '') + '\n' +
    `${garis}\n` +
    `${wa(e.isi)}\n`
  );
}

/** teks lengkap `.changelog` */
function teksChangelog(jumlah = 3) {
  const daftar = updateTerbaru(jumlah);
  const l = link();
  if (!daftar.length) {
    return (
      `🆕 *INFO UPDATE ${String(cfg.botName).toUpperCase()}*\n\n` +
      `Belum ada catatan update di \`UPDATE-BOT.md\`.\n\n` +
      (l ? `📢 Ikuti saluran resmi untuk kabar terbaru:\n${l}` : '')
    );
  }
  return (
    `🆕 *INFO UPDATE ${String(cfg.botName).toUpperCase()}* — v${cfg.version}\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    daftar.map(e => teksEntri(e)).join('\n') +
    `\n📢 Update lengkap & pengumuman:\n${l || '(link saluran belum diatur)'}\n` +
    `_Ketik *${(cfg.prefix && cfg.prefix[0]) || '.'}infosaluran* untuk kartu saluran._`
  );
}

/** seluruh riwayat update (untuk `.changelog semua`) */
function teksSemua(batas = 3800) {
  const daftar = entriUpdate();
  if (!daftar.length) return `Belum ada catatan update.

Owner: tambah dengan .tambahupdate Judul | isi`;
  const isi = daftar.map(e => teksEntri(e)).join('\n');
  const kepala = `🆕 *SEMUA UPDATE ${String(cfg.botName).toUpperCase()}* (${daftar.length} entri)\n\n`;
  return (kepala + isi).slice(0, batas);
}

module.exports = {
  link, kode, jid, nama, siap, meta, simpanMeta, pengikut,
  fileUpdate, entriUpdate, updateTerbaru, tambahUpdate, teksEntri, teksChangelog, teksSemua
};
