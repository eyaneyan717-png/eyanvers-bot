'use strict';
/* ============================================================================
 * AIRICH — kartu balasan gaya "Meta AI" (rich response).
 *
 * Apa itu AIRich?
 *   Format pesan WhatsApp yang dipakai asisten AI resmi: judul, teks kaya,
 *   blok kode, tabel, tip, dan saran tombol — semuanya dalam satu kartu.
 *   Di protokol disebut `botForwardedMessage > richResponseMessage >
 *   unifiedResponse` (lihat dokumen "rich messages" pada Baileys mod).
 *
 * KENYATAAN DI BOT INI
 *   Library yang dipakai bot (@whiskeysockets/baileys 7.2.2) BELUM punya
 *   tipe protobuf itu. Karena itu modul ini punya tiga tingkat, dipilih
 *   otomatis:
 *     1. NATIVE  — kalau suatu saat library diganti ke fork yang mendukung
 *                  (mis. @mikuhost/baileys, arsya-baileys, @vanzxy/baileys),
 *                  kartunya dikirim sebagai AIRich asli.
 *     2. KARTU   — sekarang: interactiveMessage nativeFlow (judul + badan +
 *                  footer + tombol), isi tabel/kode diformat monospace.
 *     3. TEKS    — kalau relayMessage tidak ada: kirim teks biasa.
 *   Semua tingkat mengirim ISI YANG SAMA, jadi tidak ada fitur yang hilang.
 *
 * Pemakaian:
 *   const { AIRich } = require('../lib/airich');
 *   const kartu = new AIRich('Judul').text('isi').table([['A','B'],['1','2']]);
 *   await kartu.kirim(sock, m.chat, { quoted: m.raw });
 * ========================================================================== */
const wa = require('./wa');
const waRich = require('./wa-rich');

const NAMA_BOT = () => process.env.BOT_NAME || 'EYANVERS';

/* ---------------- deteksi dukungan AIRich asli ----------------
 * DULU: menebak dari ADA-TIDAKNYA nama tipe di proto — dan itu bohong, karena
 * protobufjs menyediakan `proto.Message` sebagai fungsi tanpa field juga.
 * SEKARANG: uji encode SUNGGUHAN lewat lib/wa.js (encode → decode → cek isi).
 * Hasilnya di-cache, jadi tidak memperlambat setiap balasan. */
function dukungNative() {
  return wa.dukungRich();
}

/* ---------------- format teks ala AIRich ---------------- */
function ratakanTabel(rows) {
  const isi = (rows || []).map((r) => (Array.isArray(r) ? r : [r]).map((c) => String(c == null ? '' : c)));
  if (!isi.length) return '';
  const kolom = Math.max(...isi.map((r) => r.length));
  const lebar = [];
  for (let i = 0; i < kolom; i++) lebar[i] = Math.max(1, ...isi.map((r) => (r[i] || '').length));
  /* batasi lebar supaya tidak berantakan di HP */
  const maks = kolom > 2 ? 14 : 20;
  const potong = (s) => (s.length > maks ? s.slice(0, maks - 1) + '…' : s);
  const baris = isi.map((r, idx) => {
    const sel = [];
    for (let i = 0; i < kolom; i++) sel.push(potong(r[i] || '').padEnd(lebar[i] > maks ? maks : lebar[i]));
    const t = sel.join(' │ ').trimEnd();
    if (idx === 0) {
      const garis = sel.map((s) => '─'.repeat(s.length)).join('─┼─');
      return t + '\n' + garis;
    }
    return t;
  });
  return '```\n' + baris.join('\n') + '\n```';
}

class AIRich {
  constructor(judul) {
    this.judul = String(judul || '');
    this.badan = [];
    this.kode = [];
    this.tabel = [];
    this.tips = [];     // (bukan `this.tip` — nama itu dipakai method tip())
    this.saran = [];
    this.tombol = [];
    this.kaki = '';
  }

  setJudul(t) { this.judul = String(t || ''); return this; }
  text(t) { if (t) this.badan.push(String(t)); return this; }
  heading(t) { return this.text('*' + String(t || '') + '*'); }
  code(bahasa, isi) { if (isi) this.kode.push({ bahasa: String(bahasa || ''), isi: String(isi) }); return this; }
  table(rows) { if (Array.isArray(rows) && rows.length) this.tabel.push(rows); return this; }
  tip(t) { if (t) this.tips.push(String(t)); return this; }
  suggest(arr) { for (const s of (Array.isArray(arr) ? arr : [arr])) if (s) this.saran.push(String(s)); return this; }
  aksi(id, teks) { if (id && teks) this.tombol.push({ id: String(id), text: String(teks) }); return this; }
  footer(t) { this.kaki = String(t || ''); return this; }

  /** teks penuh (dipakai semua tingkat + fallback) */
  keTeks() {
    const bagian = [];
    if (this.judul) bagian.push('*' + this.judul + '*');
    for (const b of this.badan) bagian.push(b);
    for (const t of this.tabel) bagian.push(ratakanTabel(t));
    for (const k of this.kode) {
      bagian.push('```' + (k.bahasa ? k.bahasa : '') + '\n' + k.isi + '\n```');
    }
    for (const t of this.tips) bagian.push('💡 ' + t);
    if (this.kaki) bagian.push('_' + this.kaki + '_');
    return bagian.filter(Boolean).join('\n\n');
  }

  /** baris tombol native flow: saran teks jadi quick_reply, aksi eksplisit dipertahankan */
  keTombol(prefix = '.') {
    const tombol = [];
    for (const s of this.saran.slice(0, 3)) {
      /* saran gaya Meta AI berupa kalimat; kita kirim sebagai perintah teks */
      tombol.push({
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({ display_text: s.slice(0, 24), id: prefix + 'tanyamenu ' + s }),
      });
    }
    for (const t of this.tombol.slice(0, 3)) {
      tombol.push({
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({ display_text: t.text.slice(0, 24), id: t.id }),
      });
    }
    return tombol.slice(0, 5);
  }

  /** tingkat yang akan dipakai */
  tingkat() {
    const mati = String(process.env.AIRICH || '').toLowerCase() === 'off';
    if (mati) return 'teks';
    /* AIRICH_NATIVE=off → tetap pakai kartu walau fork terpasang (jaga-jaga
       kalau rendering di HP tertentu bermasalah). */
    if (String(process.env.AIRICH_NATIVE || '').toLowerCase() === 'off') return 'kartu';
    if (dukungNative()) return 'native';
    return 'kartu';
  }

  /**
   * Kirim kartu.
   * @returns {Promise<{tingkat:string, key?:any}>}
   */
  async kirim(sock, jid, opsi = {}) {
    const tingkat = opsi.tingkat || this.tingkat();
    const teks = this.keTeks();

    /* ---------- 1. AIRich ASLI (gaya Meta AI) ----------
     * Aktif hanya kalau protobuf library benar-benar mendukung rich response
     * (lib/wa.js sudah membuktikannya dengan encode→decode). Isi yang dikirim
     * SAMA dengan tingkat kartu, jadi tidak ada fitur yang hilang. */
    if (tingkat === 'native') {
      const hasil = await waRich.kirimNative(sock, jid, {
        judul: this.judul,
        teks: this.badan,
        tabel: this.tabel,
        kode: this.kode,
        tip: this.tips,
        kaki: this.kaki,
      }, opsi);
      if (hasil.terkirim) {
        return { tingkat: 'native', key: null, submessages: hasil.submessages, byte: hasil.byte };
      }
      /* gagal → lanjut ke kartu nativeFlow (pengguna tetap dapat isinya) */
    }

    /* ---------- 2. kartu interactiveMessage (nativeFlow) ---------- */
    if (tingkat !== 'teks') {
      try {
        const tombol = this.keTombol(opsi.prefix || '.');
        const konten = {
          viewOnceMessage: {
            message: {
              messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
              interactiveMessage: {
                header: { title: '🤖 ' + NAMA_BOT(), hasMediaAttachment: false },
                body: { text: teks },
                footer: { text: this.kaki || (NAMA_BOT() + ' • rich card') },
                nativeFlowMessage: { buttons: tombol },
              },
            },
          },
        };
        const lib = wa.muat();
        const gen = lib && (lib.generateWAMessageFromContent || (lib.default && lib.default.generateWAMessageFromContent));
        if (typeof gen !== 'function') throw new Error('generateWAMessageFromContent tidak tersedia');
        const pesan = await gen(jid, konten, { userJid: sock.user && sock.user.id });
        if (typeof sock.relayMessage !== 'function') throw new Error('relayMessage tidak tersedia');
        await sock.relayMessage(jid, pesan.message, {
          messageId: pesan.key.id,
          additionalNodes: [{
            tag: 'biz', attrs: {},
            content: [{
              tag: 'interactive', attrs: { type: 'native_flow', v: '1' },
              content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }],
            }],
          }],
        });
        return { tingkat: 'kartu', key: pesan.key };
      } catch (_) { /* jatuh ke teks */ }
    }

    /* ---------- 3. teks biasa ---------- */
    await sock.sendMessage(jid, { text: teks }, opsi.quoted ? { quoted: opsi.quoted } : {});
    return { tingkat: 'teks' };
  }
}

/** pintasan: kirim AIRich satu baris */
async function kirimAIRich(sock, jid, judul, isi, opsi = {}) {
  const kartu = new AIRich(judul);
  if (typeof isi === 'string') kartu.text(isi);
  else if (isi && typeof isi === 'object') {
    if (isi.text) kartu.text(isi.text);
    if (isi.heading) kartu.heading(isi.heading);
    if (isi.table) kartu.table(isi.table);
    if (isi.code) kartu.code(isi.code.bahasa || isi.code.language, isi.code.isi || isi.code.code);
    if (isi.tip) kartu.tip(isi.tip);
    if (isi.suggest) kartu.suggest(isi.suggest);
    if (isi.tombol) for (const t of isi.tombol) kartu.aksi(t.id, t.text);
    if (isi.footer) kartu.footer(isi.footer);
  }
  return kartu.kirim(sock, jid, opsi);
}

/* ============================================================================
 * WALLPAPER LIVE — GIF anime yang dikirim sebagai "latar bergerak" sebelum
 * kartu AIRich / menu utama.
 *
 * Kenyataan teknis: WhatsApp TIDAK bisa menaruh animasi di dalam kartu
 * interactiveMessage (header media hanya gambar/video statis yang di-upload).
 * Jadi "wallpaper live" di chat dilakukan dengan cara yang memang hidup:
 * GIF anime dikirim sebagai VIDEO gifPlayback (loop tanpa suara) tepat sebelum
 * kartunya. Dari sisi pengguna terlihat seperti banner anime bergerak di atas
 * menu.
 *
 * Sumber (diuji 2026-12-10, butuh User-Agent — lihat lib/tools.js):
 *   https://nekos.best/api/v2/<kategori>  → results[0].url  (*.gif, SFW)
 *   kategori: dance, happy, smile, wave, wink, thumbsup, pat, laugh, nod, hug
 * GIF diunduh → dikonversi ke MP4 sekali (ffmpeg-static) → dipakai ulang 20
 * menit. Kalau semua gagal, fungsi ini DIAM dan menu tetap terkirim.
 *
 * Env:
 *   AIRICH_WALLPAPER = off          → matikan (hemat kuota / chat lambat)
 *   AIRICH_WALLPAPER_JEDA = 10      → jeda per chat (menit) supaya tidak spam
 *   AIRICH_WALLPAPER_API = <url>    → ganti sumber (harus balas results[0].url)
 * ========================================================================== */
const os = require('os');
const fs = require('fs');
const path = require('path');

const UA_WP = 'eyanvers-bot/3.0 (+https://github.com/eyaneyan717-png/eyanvers-bot)';
const KATEGORI_GIF = ['dance', 'happy', 'smile', 'wave', 'wink', 'thumbsup', 'pat', 'laugh', 'nod', 'hug'];
const WP_TTL_MS = 20 * 60 * 1000;

let cacheWp = { mp4: null, url: null, sumber: null, waktu: 0 };
let prosesWp = null;
const jedaChat = new Map();   // jid -> timestamp terakhir kirim

function matiWallpaper() {
  if (String(process.env.AIRICH_WALLPAPER || '').toLowerCase() === 'off') return true;
  /* Saat audit/uji jangan panggil internet + ffmpeg: audit harus < 60 detik. */
  if (process.env.AUDIT_MODE === '1') return true;
  return false;
}

function sumberWallpaper() {
  return String(process.env.AIRICH_WALLPAPER_API || 'https://nekos.best/api/v2/').replace(/\/?$/, '/');
}

async function unduhGifAnime() {
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  for (const jenis of KATEGORI_GIF) {
    try {
      const r = await tools.fetchJSON(sumberWallpaper() + jenis, {}, 9000);
      const it = r.json && r.json.results && r.json.results[0];
      if (!it || !it.url) continue;
      const res = await fetch(it.url, { headers: { 'user-agent': UA_WP } });
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 4000) continue;
      return { gif: buf, url: it.url, sumber: 'nekos.best/' + jenis };
    } catch (_) { /* coba kategori berikutnya */ }
  }
  return null;
}

/** GIF → MP4 (gifPlayback butuh video). Null kalau ffmpeg tidak ada/gagal. */
async function gifKeMp4(buf) {
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  if (!tools.ffmpeg) return null;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  const masuk = path.join(os.tmpdir(), 'wp-' + id + '.gif');
  const keluar = path.join(os.tmpdir(), 'wp-' + id + '.mp4');
  try {
    fs.writeFileSync(masuk, buf);
    await tools.ffmpeg([
      '-y', '-i', masuk,
      '-movflags', '+faststart',
      '-pix_fmt', 'yuv420p',
      '-vf', 'scale=trunc(iw/2)*2:trunc(ih/2)*2',
      '-an', keluar,
    ]);
    const out = fs.readFileSync(keluar);
    return out.length > 2000 ? out : null;
  } catch (_) {
    return null;
  } finally {
    for (const f of [masuk, keluar]) { try { fs.unlinkSync(f); } catch (_) {} }
  }
}

/** Ambil (atau pakai ulang) wallpaper live siap kirim. */
async function siapkanWallpaper({ paksa = false } = {}) {
  if (matiWallpaper()) return null;
  if (!paksa && cacheWp.mp4 && Date.now() - cacheWp.waktu < WP_TTL_MS) return cacheWp;
  if (prosesWp) return prosesWp;
  prosesWp = (async () => {
    try {
      const g = await unduhGifAnime();
      if (!g) return cacheWp.mp4 ? cacheWp : null;
      const mp4 = await gifKeMp4(g.gif);
      if (!mp4) return cacheWp.mp4 ? cacheWp : null;
      cacheWp = { mp4, url: g.url, sumber: g.sumber, waktu: Date.now() };
      return cacheWp;
    } finally { prosesWp = null; }
  })();
  return prosesWp;
}

/**
 * Kirim wallpaper live ke chat (tidak pernah melempar error).
 * @returns {Promise<{terkirim:boolean, alasan?:string, sumber?:string}>}
 */
async function kirimWallpaper(sock, jid, opsi = {}) {
  try {
    if (matiWallpaper()) return { terkirim: false, alasan: 'dimatikan' };
    const jeda = Number(process.env.AIRICH_WALLPAPER_JEDA || 10);
    const terakhir = jedaChat.get(jid) || 0;
    if (!opsi.paksa && jeda > 0 && Date.now() - terakhir < jeda * 60000) {
      return { terkirim: false, alasan: 'jeda ' + jeda + ' menit' };
    }
    if (!sock || typeof sock.sendMessage !== 'function') return { terkirim: false, alasan: 'sock tanpa sendMessage' };
    const wp = await siapkanWallpaper();
    if (!wp || !wp.mp4) return { terkirim: false, alasan: 'sumber wallpaper tidak tersedia' };
    await sock.sendMessage(jid, {
      video: wp.mp4,
      mimetype: 'video/mp4',
      gifPlayback: true,
      caption: opsi.caption || '',
    }, opsi.quoted ? { quoted: opsi.quoted } : {});
    jedaChat.set(jid, Date.now());
    return { terkirim: true, sumber: wp.sumber, byte: wp.mp4.length };
  } catch (e) {
    return { terkirim: false, alasan: e && e.message ? e.message.slice(0, 80) : 'gagal' };
  }
}

function infoWallpaper() {
  return {
    mati: matiWallpaper(),
    sumber: cacheWp.sumber,
    url: cacheWp.url,
    byte: cacheWp.mp4 ? cacheWp.mp4.length : 0,
    umurMenit: cacheWp.waktu ? Math.round((Date.now() - cacheWp.waktu) / 60000) : null,
    jedaMenit: Number(process.env.AIRICH_WALLPAPER_JEDA || 10),
  };
}

module.exports = {
  AIRich, kirimAIRich, dukungNative, ratakanTabel,
  kirimWallpaper, siapkanWallpaper, infoWallpaper, matiWallpaper,
  infoWa: () => wa.info(),
};
