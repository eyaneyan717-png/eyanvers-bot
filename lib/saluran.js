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


/* ==================== KIRIM UPDATE KE SALURAN ==================== */

/** auto-post aktif? (env UPDATE_AUTOPOST, bisa ditimpa `.autopost on/off`) */
function autoPost() {
  const dariDb = meta().autoPost;
  if (typeof dariDb === 'boolean') return dariDb;
  return !!(cfg.update && cfg.update.autoPost);
}

/** nyalakan/matikan auto-post (disimpan di database) */
function setAutoPost(on) {
  simpanMeta({ autoPost: !!on });
  return !!on;
}

/** teks postingan update untuk saluran */
function teksPosting(entri) {
  const judul = String(entri.judul || '').replace(/^\d{4}-\d{2}-\d{2}\s*[—-]\s*/, '').trim();
  return (
    `📢 *${String(cfg.botName).toUpperCase()} • INFO UPDATE*\n` +
    `${'━'.repeat(18)}\n\n` +
    `🆕 *${judul}*\n\n` +
    `${wa(entri.isi)}\n\n` +
    (link() ? `🔗 ${link()}` : '')
  );
}

/**
 * Kirim satu entri update ke saluran.
 * @returns {{ok:boolean, jid?:string, error?:string, judul?:string}}
 */
async function kirimUpdate(sock, entri, opsi = {}) {
  const target = opsi.target || jid();
  if (!target) return { ok: false, error: 'JID saluran belum diketahui (set CHANNEL_LINK dulu).' };
  if (!sock || typeof sock.sendMessage !== 'function') return { ok: false, error: 'Soket WhatsApp belum siap.' };
  const teks = teksPosting(entri);
  try {
    await sock.sendMessage(target, { text: teks });
    simpanMeta({
      updateTerakhir: Date.now(),
      updateJudul: entri.judul,
      jumlahPosting: Number((meta().jumlahPosting || 0)) + 1
    });
    return { ok: true, jid: target, judul: entri.judul, teks };
  } catch (e) {
    return {
      ok: false,
      jid: target,
      error: String((e && e.message) || e).slice(0, 140)
    };
  }
}

/** posting entri terbaru (dipakai .postupdate & auto-post) */
async function kirimTerbaru(sock, nomor = 1) {
  const daftar = entriUpdate();
  if (!daftar.length) return { ok: false, error: 'Belum ada catatan update.' };
  const idx = Math.max(0, Math.min(daftar.length - 1, (parseInt(nomor, 10) || 1) - 1));
  return kirimUpdate(sock, daftar[idx]);
}

/* ==================== STATISTIK PENGIKUT ==================== */

const hariIni = (d = new Date()) => new Date(d).toISOString().slice(0, 10);

/** simpan jumlah pengikut hari ini (ambil nilai terbesar hari itu) */
function catatPengikut(jumlah, tanggal = hariIni()) {
  if (!Number.isFinite(Number(jumlah))) return null;
  const n = Math.max(0, Math.round(Number(jumlah)));
  const m = meta();
  const stat = Object.assign({}, m.statistik || {});
  const lama = stat[tanggal];
  stat[tanggal] = Number.isFinite(Number(lama)) ? Math.max(Number(lama), n) : n;
  /* simpan maksimal 90 hari terakhir */
  const kunci = Object.keys(stat).sort();
  while (kunci.length > 90) { delete stat[kunci.shift()]; }
  /* `pengikut` = angka hari ini (nilai terbesar), supaya laporan konsisten */
  simpanMeta({ statistik: stat, pengikut: stat[tanggal], cekPengikut: Date.now() });
  return stat[tanggal];
}

/** ringkasan statistik pengikut: hari ini, kemarin, selisih, grafik 7 hari */
function statistik() {
  const stat = Object.assign({}, (meta().statistik || {}));
  const now = new Date();
  const hari = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now.getTime() - i * 86400000);
    const key = hariIni(d);
    hari.push({ tanggal: key, jumlah: Number.isFinite(Number(stat[key])) ? Number(stat[key]) : null });
  }
  const terisi = hari.filter(h => h.jumlah != null);
  const hariIniNilai = hari[hari.length - 1].jumlah;
  const kemarin = hari[hari.length - 2].jumlah;
  const delta = (Number.isFinite(hariIniNilai) && Number.isFinite(kemarin)) ? hariIniNilai - kemarin : null;
  const semua = Object.entries(stat).sort();
  const puncak = semua.reduce((a, b) => (Number(b[1]) > Number(a[1] || -1) ? b : a), ['', null]);
  const grafik = hari.map(h => ({
    tanggal: h.tanggal,
    jumlah: h.jumlah,
    bar: h.jumlah == null ? '·'
      : '▁▂▃▄▅▆▇█'[Math.min(7, Math.max(0, Math.round(
        (h.jumlah / Math.max(1, ...terisi.map(x => x.jumlah))) * 7)))]
  }));
  return {
    hariIni: hariIniNilai,
    kemarin,
    delta,
    grafik,
    puncak: puncak[1] == null ? null : { tanggal: puncak[0], jumlah: Number(puncak[1]) },
    jumlahCatatan: semua.length,
    pertama: semua.length ? semua[0][0] : null
  };
}

/** teks laporan statistik saluran (untuk .statistiksaluran) */
function teksStatistik() {
  const st = statistik();
  const m = meta();
  const fmt = (n) => (n == null ? '—' : Number(n).toLocaleString('id-ID'));
  const tanda = (n) => (n == null ? '' : n > 0 ? ` (+${n})` : n < 0 ? ` (${n})` : ' (±0)');
  return (
    `📊 *STATISTIK SALURAN ${String(cfg.botName).toUpperCase()}*\n` +
    `${'━'.repeat(18)}\n\n` +
    `🏷️ ${nama()}\n` +
    `📡 ${siap() ? '✅ terpasang' : '⚠️ belum lengkap'}\n\n` +
    `👥 *Pengikut terakhir* : ${fmt(m.pengikut)}\n` +
    `📅 *Hari ini*         : ${fmt(st.hariIni)}${tanda(st.delta)}\n` +
    `📆 *Kemarin*          : ${fmt(st.kemarin)}\n` +
    (st.puncak ? `🏔️ *Tertinggi*        : ${fmt(st.puncak.jumlah)} (${st.puncak.tanggal})\n` : '') +
    (st.jumlahCatatan ? `🗂️ *Tercatat*         : ${st.jumlahCatatan} hari (sejak ${st.pertama})\n` : '') +
    `\n*7 HARI TERAKHIR*\n` +
    st.grafik.map(g => `\`${g.tanggal.slice(5)}\`  ${g.bar}  ${fmt(g.jumlah)}`).join('\n') +
    `\n\n🆕 *Update diposting* : ${fmt(m.jumlahPosting || 0)} kali` +
    (m.updateJudul ? `\n📝 Terakhir: ${String(m.updateJudul).replace(/^\d{4}-\d{2}-\d{2}\s*[—-]\s*/, '')}` : '') +
    `\n\n_Angka dicatat otomatis setiap kali jumlah pengikut dibaca._`
  );
}

module.exports = {
  link, kode, jid, nama, siap, meta, simpanMeta, pengikut,
  fileUpdate, entriUpdate, updateTerbaru, tambahUpdate, teksEntri, teksChangelog, teksSemua,
  autoPost, setAutoPost, teksPosting, kirimUpdate, kirimTerbaru,
  catatPengikut, statistik, teksStatistik, hariIni
};
