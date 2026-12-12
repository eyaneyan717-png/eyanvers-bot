'use strict';
/* ================= PENGATURAN KUSTOMISASI BOT (ref: zxcoderid) =================
 * Header/footer pesan, nama sticker pack & author, link grup/saluran,
 * template welcome, kata kunci auto-respon + media, limit command, statistik grup.
 * Semua tersimpan di database (db.settings()).
 */
const db = require('./database');

function s() { return db.settings(); }

/* ---------- HEADER & FOOTER PESAN ---------- */
function getHeader() { const c = s(); c.branding = c.branding || {}; return c.branding.header || ''; }
function setHeader(txt) { const c = s(); c.branding = c.branding || {}; c.branding.header = String(txt || '').slice(0, 120); db.save(); return c.branding.header; }
function getFooter() { const c = s(); c.branding = c.branding || {}; return c.branding.footer || ''; }
function setFooter(txt) { const c = s(); c.branding = c.branding || {}; c.branding.footer = String(txt || '').slice(0, 120); db.save(); return c.branding.footer; }

/** tempel header/footer ke teks (dipakai command info/menu) */
function hiasPesan(teks) {
  const h = getHeader(), f = getFooter();
  let out = String(teks || '');
  if (h) out = `${h}\n${out}`;
  if (f) out = `${out}\n${f}`;
  return out;
}

/* ---------- NAMA STICKER PACK & AUTHOR ---------- */
function getStickerMeta() {
  const c = s();
  c.stickerMeta = c.stickerMeta || { pack: '', author: '' };
  return c.stickerMeta;
}
function setStickerMeta(pack, author) {
  const c = s();
  c.stickerMeta = c.stickerMeta || {};
  if (pack !== undefined && pack !== null) c.stickerMeta.pack = String(pack).slice(0, 40);
  if (author !== undefined && author !== null) c.stickerMeta.author = String(author).slice(0, 30);
  db.save();
  return c.stickerMeta;
}

/* ---------- LINK GRUP / SALURAN (bisa diubah dari chat) ---------- */
function getLinks() {
  const c = s();
  c.links = c.links || {};
  return c.links;
}
function setLink(jenis, url) {
  const c = s();
  c.links = c.links || {};
  const key = String(jenis || '').toLowerCase();
  if (!['grup', 'saluran', 'website'].includes(key)) return { ok: false, pesan: 'Jenis: grup / saluran / website' };
  if (url && !/^https?:\/\//i.test(url)) return { ok: false, pesan: 'Link harus mulai dengan http(s)://' };
  c.links[key] = String(url || '').slice(0, 200);
  db.save();
  return { ok: true, links: c.links };
}

/* ---------- TEMPLATE WELCOME / GOODBYE ---------- */
const TEMPLATE_WELCOME = {
  1: '🌸 Selamat datang {nama} di {grup}!\nSemoga betah ya~',
  2: '👋 Hai {nama}! Kamu member ke-{jumlah} di {grup}.\nJangan lupa baca peraturan!',
  3: '✨ {nama} baru saja bergabung ke {grup}.\nSapa dia dulu biar akrab!',
  4: '🎉 Welcome {nama}! Bot {bot} siap bantu kamu di {grup}.'
};
function getTemplateWelcome(jenis = 'welcome') {
  const c = s();
  c.templates = c.templates || {};
  return c.templates[jenis] || '';
}
function setTemplateWelcome(jenis, isi) {
  const c = s();
  c.templates = c.templates || {};
  c.templates[jenis] = String(isi || '').slice(0, 500);
  db.save();
  return c.templates[jenis];
}
/** isi placeholder template */
function isiTemplate(tpl, data = {}) {
  return String(tpl || '')
    .replace(/\{nama\}/gi, data.nama || 'Kak')
    .replace(/\{grup\}/gi, data.grup || 'grup ini')
    .replace(/\{jumlah\}/gi, String(data.jumlah ?? ''))
    .replace(/\{bot\}/gi, data.bot || 'BOT')
    .replace(/\{owner\}/gi, data.owner || 'Owner');
}

/* ---------- AUTO-RESPON KATA KUNCI (+ media) ---------- */
function daftarKata() {
  const c = s();
  c.kataKunci = c.kataKunci || {};
  return c.kataKunci;
}
function tambahKata(kata, balasan, media = '') {
  const c = s();
  c.kataKunci = c.kataKunci || {};
  const k = String(kata || '').toLowerCase().trim();
  if (!k) return { ok: false, pesan: 'Kata kunci kosong' };
  if (!balasan && !media) return { ok: false, pesan: 'Butuh balasan atau link gambar' };
  c.kataKunci[k] = { balasan: String(balasan || '').slice(0, 500), media: String(media || '').slice(0, 300), at: Date.now() };
  db.save();
  return { ok: true };
}
function hapusKata(kata) {
  const c = s();
  c.kataKunci = c.kataKunci || {};
  const k = String(kata || '').toLowerCase().trim();
  const ada = k in c.kataKunci;
  delete c.kataKunci[k];
  db.save();
  return ada;
}
/** cek pesan user cocok kata kunci mana */
function cariKata(teks) {
  const t = String(teks || '').toLowerCase();
  if (!t) return null;
  const db2 = daftarKata();
  for (const [k, v] of Object.entries(db2)) {
    if (t === k || t.startsWith(k + ' ') || t.includes(' ' + k + ' ') || t.endsWith(' ' + k)) return { kata: k, ...v };
  }
  return null;
}

/* ---------- LIMIT / MATIKAN COMMAND (Command Manager) ---------- */
function commandNonaktif() {
  const c = s();
  c.cmdOff = c.cmdOff || {};
  return c.cmdOff;
}
function setCommandAktif(nama, aktif) {
  const c = s();
  c.cmdOff = c.cmdOff || {};
  const n = String(nama || '').toLowerCase();
  if (aktif) delete c.cmdOff[n]; else c.cmdOff[n] = true;
  db.save();
  return !c.cmdOff[n];
}
function commandMatikan(nama) { return !!(commandNonaktif()[String(nama || '').toLowerCase()]); }

/* ---------- STATISTIK GRUP / AKTIVITAS ---------- */
function catatAktivitas(chat) {
  const c = s();
  c.aktivitas = c.aktivitas || {};
  const a = c.aktivitas[chat] || { pesan: 0, perintah: 0, member: {}, terakhir: 0, jam: {} };
  const jamNow = String(new Date().getHours()).padStart(2, '0');
  a.jam[jamNow] = (a.jam[jamNow] || 0) + 1;
  a.terakhir = Date.now();
  c.aktivitas[chat] = a;
  db.save();
  return a;
}
function catatPesan(chat, sender) {
  const c = s();
  c.aktivitas = c.aktivitas || {};
  const a = c.aktivitas[chat] || { pesan: 0, perintah: 0, member: {}, terakhir: 0, jam: {} };
  a.pesan++;
  a.member[sender] = (a.member[sender] || 0) + 1;
  a.terakhir = Date.now();
  c.aktivitas[chat] = a;
  db.save();
  return a;
}
function catatPerintah(chat) {
  const c = s();
  c.aktivitas = c.aktivitas || {};
  const a = c.aktivitas[chat] || { pesan: 0, perintah: 0, member: {}, terakhir: 0, jam: {} };
  a.perintah++;
  a.terakhir = Date.now();
  c.aktivitas[chat] = a;
  db.save();
  return a;
}
function statGrup(chat) {
  const c = s();
  return (c.aktivitas || {})[chat] || { pesan: 0, perintah: 0, member: {}, jam: {} };
}

module.exports = {
  getHeader, setHeader, getFooter, setFooter, hiasPesan,
  getStickerMeta, setStickerMeta,
  getLinks, setLink,
  TEMPLATE_WELCOME, getTemplateWelcome, setTemplateWelcome, isiTemplate,
  daftarKata, tambahKata, hapusKata, cariKata,
  commandNonaktif, setCommandAktif, commandMatikan,
  catatAktivitas, catatPesan, catatPerintah, statGrup
};
