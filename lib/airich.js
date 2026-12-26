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
  /* batasi lebar supaya tidak berantakan di HP, tapi jangan sampai judul lagu
     terpotong jadi "Never Gonna G…" (dulu 14 huruf — terlalu pendek) */
  const maks = kolom >= 4 ? 26 : kolom === 3 ? 28 : 34;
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
    /* Gambar yang tampil DI DALAM kartu (inline image, URL publik).
       Dipakai menu untuk menaruh wallpaper di dalam kartu rich. */
    this.gambarKartu = '';
    this.gridKartu = [];        // beberapa gambar sekaligus (GRID_IMAGE)
    this.latexKartu = [];        // rumus (LATEX)
  }

  setJudul(t) { this.judul = String(t || ''); return this; }
  text(t) { if (t) this.badan.push(String(t)); return this; }
  heading(t) { return this.text('*' + String(t || '') + '*'); }
  code(bahasa, isi) { if (isi) this.kode.push({ bahasa: String(bahasa || ''), isi: String(isi) }); return this; }
  table(rows) { if (Array.isArray(rows) && rows.length) this.tabel.push(rows); return this; }
  tip(t) { if (t) this.tips.push(String(t)); return this; }
  suggest(arr) { for (const s of (Array.isArray(arr) ? arr : [arr])) if (s) this.saran.push(String(s)); return this; }
  aksi(id, teks) { if (id && teks) this.tombol.push({ id: String(id), text: String(teks) }); return this; }

  /** tombol BUKA TAUTAN (nativeFlow cta_url) — mis. "Buka di Spotify" */
  aksiUrl(url, teks) {
    if (url && /^https?:\/\//i.test(String(url))) {
      this.tombol.push({ url: String(url), text: String(teks || 'Buka') });
    }
    return this;
  }
  footer(t) { this.kaki = String(t || ''); return this; }

  /** deretan gambar dalam satu kartu (maks 10) — mis. sampul beberapa lagu */
  grid(urls) {
    for (const u of (Array.isArray(urls) ? urls : [urls])) {
      if (u && /^https?:\/\//i.test(String(u)) && this.gridKartu.length < 10) this.gridKartu.push(String(u));
    }
    return this;
  }

  /** blok rumus LaTeX yang dirender WhatsApp */
  latex(teks, ekspresi) {
    if (teks) this.latexKartu.push({ teks: String(teks), ekspresi: String(ekspresi || teks) });
    return this;
  }

  /** taruh GAMBAR di dalam kartu (URL publik) */
  gambar(url) {
    if (url && /^https?:\/\//i.test(String(url))) this.gambarKartu = String(url);
    return this;
  }

  /** teks penuh (dipakai semua tingkat + fallback) */
  keTeks() {
    const bagian = [];
    if (this.judul) bagian.push('*' + this.judul + '*');
    for (const b of this.badan) bagian.push(b);
    for (const t of this.tabel) bagian.push(ratakanTabel(t));
    for (const k of this.kode) {
      bagian.push('```' + (k.bahasa ? k.bahasa : '') + '\n' + k.isi + '\n```');
    }
    for (const l of this.latexKartu) bagian.push('`' + l.teks + '`');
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
      if (t.url) {
        tombol.push({
          name: 'cta_url',
          buttonParamsJson: JSON.stringify({ display_text: t.text.slice(0, 20), url: t.url }),
        });
      } else {
        tombol.push({
          name: 'quick_reply',
          buttonParamsJson: JSON.stringify({ display_text: t.text.slice(0, 24), id: t.id }),
        });
      }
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
    /* Kalau ada VIDEO HEADER (wallpaper live di dalam kartu), jalur native
       tidak dipakai: rich response hanya bisa memuat gambar diam. Kartu
       nativeFlow bisa memuat video di header-nya. */
    if (tingkat === 'native' && !opsi.videoHeader) {
      const hasil = await waRich.kirimNative(sock, jid, {
        judul: this.judul,
        teks: this.badan,
        tabel: this.tabel,
        kode: this.kode,
        tip: this.tips,
        kaki: this.kaki,
        gambar: opsi.gambar || this.gambarKartu,
        grid: this.gridKartu,
        latex: this.latexKartu,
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
        /* HEADER MEDIA (permintaan owner: "wallpaper live dimasukin dalam
         * airich-nya"). Kartu interactiveMessage menerima header berisi media:
         * video (diputar sebagai animasi lewat gifPlayback) atau gambar.
         * Media diunggah dulu dengan prepareWAMessageMedia supaya field
         * videoMessage/imageMessage pada header benar-benar terisi. */
        const JUDUL_HEADER = opsi.judulHeader || ('🤖 ' + NAMA_BOT());
        let header = { title: JUDUL_HEADER, hasMediaAttachment: false };
        const media = opsi.videoHeader || opsi.gambarHeader;
        if (media) {
          try {
            const lib0 = wa.muat();
            const siapkan = lib0 && (lib0.prepareWAMessageMedia || (lib0.default && lib0.default.prepareWAMessageMedia));
            if (typeof siapkan === 'function') {
              const isi = Buffer.isBuffer(media)
                ? (opsi.videoHeader ? { video: media, gifPlayback: true, mimetype: 'video/mp4' } : { image: media })
                : { image: { url: String(media) } };
              const m2 = await siapkan(isi, { upload: sock.waUploadToServer });
              if (m2 && m2.videoMessage) {
                header = { title: JUDUL_HEADER, hasMediaAttachment: true, videoMessage: m2.videoMessage };
              } else if (m2 && m2.imageMessage) {
                header = { title: JUDUL_HEADER, hasMediaAttachment: true, imageMessage: m2.imageMessage };
              }
            }
          } catch (e) {
            console.warn('[AIRICH] header media gagal:', String(e && e.message).slice(0, 60));
          }
        }
        const konten = {
          viewOnceMessage: {
            message: {
              messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
              interactiveMessage: {
                header,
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
        return { tingkat: 'kartu', key: pesan.key, headerMedia: header.hasMediaAttachment };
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
 * WALLPAPER LIVE — video anime pendek sebagai "latar bergerak" sebelum kartu.
 *
 * PERUBAHAN (permintaan owner, putaran 43): dulu sumbernya GIF karakter
 * (nekos.best) yang terasa seperti stiker reaksi, bukan wallpaper. Sekarang
 * yang diutamakan VIDEO ANIME PENDEK (dirapikan otomatis jadi MP4 ≤6 detik,
 * ≤720p, tanpa suara, loop). GIF hanya jadi cadangan terakhir.
 *
 * Rantai sumber (berhenti di yang pertama berhasil):
 *   1. AIRICH_WALLPAPER_VIDEO  → URL/path video pilihan owner (paling diprioritaskan)
 *   2. assets/wallpaper/*      → file .mp4/.webm/.mov milik owner (dipilih acak)
 *   3. Pexels                  → butuh PEXELS_API_KEY (gratis), kata kunci
 *                                AIRICH_WALLPAPER_CARI (default "anime aesthetic")
 *   4. Pixabay                 → butuh PIXABAY_API_KEY (gratis), opsional
 *   5. nekos.best (GIF)        → cadangan terakhir kalau semua di atas gagal
 *
 * Catatan: Wikimedia Commons sempat dicoba sebagai sumber keyless, tapi hasil
 * pencarian "filetype:video anime" kebanyakan rekaman cosplay/ekspo — tidak
 * layak jadi wallpaper, jadi dibuang (bukan karena "mati", tapi tidak relevan).
 *
 * Semua jalur melewati ffmpeg (`normalisasiVideo`) supaya formatnya seragam.
 * Gagal semua? Fungsi ini DIAM dan menu tetap terkirim.
 *
 * Env:
 *   PEXELS_API_KEY=<key>            sumber video utama (gratis di pexels.com/api)
 *   AIRICH_WALLPAPER_CARI=anime aesthetic loop
 *   AIRICH_WALLPAPER_VIDEO=<url|path>  video tetap pilihan owner
 *   AIRICH_WALLPAPER=off            matikan total
 *   AIRICH_WALLPAPER_JEDA=10        jeda per chat (menit)
 *   AIRICH_WALLPAPER_DETIK=6        panjang maksimal video (detik)
 * ========================================================================== */
const os = require('os');
const fs = require('fs');
const path = require('path');

const UA_WP = 'eyanvers-bot/3.0 (+https://github.com/eyaneyan717-png/bot)';
const WP_TTL_MS = 20 * 60 * 1000;
const DIR_WALLPAPER = path.join(__dirname, '..', 'assets', 'wallpaper');

/* `videoUrl` / `gambar` = ALAMAT PUBLIK (https). Ini penting: kartu menu di
   chat dirender WhatsApp, dan data-URI besar (base64 video) sering ditolak/
   dibuang oleh perender-nya sehingga kartu terlihat KOSONG. Dengan URL publik,
   kartu tetap kecil (±7 KB) dan media di-stream langsung dari sumbernya. */
let cacheWp = { mp4: null, url: null, videoUrl: null, gambar: null, sumber: null, waktu: 0 };
let prosesWp = null;
const jedaChat = new Map();   // jid -> timestamp terakhir kirim

function matiWallpaper() {
  if (String(process.env.AIRICH_WALLPAPER || '').toLowerCase() === 'off') return true;
  /* Saat audit/uji jangan panggil internet + ffmpeg: audit harus < 60 detik. */
  if (process.env.AUDIT_MODE === '1') return true;
  return false;
}

function kataKunciWallpaper() {
  return String(process.env.AIRICH_WALLPAPER_CARI || 'anime aesthetic loop').trim();
}

function batasDetik() {
  const n = Number(process.env.AIRICH_WALLPAPER_DETIK || 6);
  return Number.isFinite(n) && n > 0 ? Math.min(30, n) : 6;
}

async function unduhBytes(url, batasMB = 12) {
  const res = await fetch(url, { headers: { 'user-agent': UA_WP } });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  const len = Number(res.headers.get('content-length') || 0);
  if (len && len > batasMB * 1024 * 1024) throw new Error('file terlalu besar (' + Math.round(len / 1048576) + ' MB)');
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 20000) throw new Error('file terlalu kecil');
  if (buf.length > batasMB * 1024 * 1024) throw new Error('file terlalu besar');
  return buf;
}

/* 1) video pilihan owner lewat env (URL http atau path lokal) */
async function dariEnvVideo() {
  const v = String(process.env.AIRICH_WALLPAPER_VIDEO || '').trim();
  if (!v) return null;
  try {
    const buf = /^https?:/i.test(v) ? await unduhBytes(v, 25) : fs.readFileSync(v);
    return { buf, sumber: 'env AIRICH_WALLPAPER_VIDEO', jenis: 'video' };
  } catch (_) { return null; }
}

/* 2) folder assets/wallpaper milik owner */
function dariFolder() {
  try {
    const daftar = fs.readdirSync(DIR_WALLPAPER)
      .filter((f) => /\.(mp4|webm|mov|mkv)$/i.test(f))
      .map((f) => path.join(DIR_WALLPAPER, f));
    if (!daftar.length) return null;
    const pilih = daftar[Math.floor(Math.random() * daftar.length)];
    return { buf: fs.readFileSync(pilih), sumber: 'folder assets/wallpaper/' + path.basename(pilih), jenis: 'video' };
  } catch (_) { return null; }
}

/* 3) Pexels (butuh API key gratis) */
async function dariPexels() {
  const key = String(process.env.PEXELS_API_KEY || '').trim();
  if (!key) return null;
  const dasar = String(process.env.PEXELS_BASE || 'https://api.pexels.com').replace(/\/+$/, '');
  try {
    const url = dasar + '/videos/search?query=' + encodeURIComponent(kataKunciWallpaper()) +
      '&per_page=15&orientation=landscape&size=small';
    const res = await fetch(url, { headers: { authorization: key, 'user-agent': UA_WP } });
    if (!res.ok) return null;
    const j = await res.json();
    const daftar = (j && j.videos) || [];
    if (!daftar.length) return null;
    for (const v of daftar.sort(() => Math.random() - 0.5).slice(0, 5)) {
      const file = (v.video_files || [])
        .filter((f) => /video\/mp4/.test(f.file_type || '') && f.link && (f.height || 0) <= 1080)
        .sort((a, b) => (b.height || 0) - (a.height || 0))[0];
      if (!file) continue;
      try {
        return {
          buf: await unduhBytes(file.link, 20),
          sumber: 'pexels/' + (v.id || 'video'), jenis: 'video',
          videoUrl: file.link,              // mp4 publik → dipakai langsung di kartu
          gambar: v.image || file.link,     // pratinjau publik untuk kartu
        };
      } catch (_) { /* coba video berikutnya */ }
    }
    return null;
  } catch (_) { return null; }
}

/* 4) Pixabay (opsional, key gratis) — cadangan kalau tidak suka hasil Pexels */
async function dariPixabay() {
  const key = String(process.env.PIXABAY_API_KEY || '').trim();
  if (!key) return null;
  const dasar = String(process.env.PIXABAY_BASE || 'https://pixabay.com').replace(/\/+$/, '');
  try {
    const url = dasar + '/api/videos/?key=' + encodeURIComponent(key) +
      '&q=' + encodeURIComponent(kataKunciWallpaper()) + '&per_page=15&video_type=film&safesearch=true';
    const res = await fetch(url, { headers: { 'user-agent': UA_WP } });
    if (!res.ok) return null;
    const j = await res.json();
    const hits = (j && j.hits) || [];
    for (const v of hits.sort(() => Math.random() - 0.5).slice(0, 4)) {
      const link = v.videos && v.videos.medium && v.videos.medium.url;
      if (!link) continue;
      try {
        return {
          buf: await unduhBytes(link, 20),
          sumber: 'pixabay/' + (v.id || 'video'), jenis: 'video',
          gambar: (v.videos && v.videos.medium && v.videos.medium.thumbnail) || null,
        };
      } catch (_) {}
    }
    return null;
  } catch (_) { return null; }
}

/* 5) cadangan terakhir: GIF nekos.best */
async function dariGifAnime() {
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  for (const jenis of ['dance', 'happy', 'smile', 'wave', 'wink', 'thumbsup', 'pat']) {
    try {
      const r = await tools.fetchJSON('https://nekos.best/api/v2/' + jenis, {}, 9000);
      const it = r.json && r.json.results && r.json.results[0];
      if (!it || !it.url) continue;
      const buf = await unduhBytes(it.url, 12);
      return {
        buf, sumber: 'nekos.best/' + jenis, jenis: 'gif',
        videoUrl: it.url,                                  // .gif publik, bisa diputar <video>/<img>
        gambar: (it.anime_name ? null : null) || null,
      };
    } catch (_) {}
  }
  return null;
}

/** Semua video/GIF dirapikan: MP4, ≤720p, ≤N detik, 24fps, tanpa suara. */
async function normalisasiVideo(buf) {
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  if (!tools.ffmpeg) return null;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  const masuk = path.join(os.tmpdir(), 'wp-' + id + '.bin');
  const keluar = path.join(os.tmpdir(), 'wp-' + id + '.mp4');
  try {
    fs.writeFileSync(masuk, buf);
    await tools.ffmpeg([
      '-y', '-i', masuk,
      '-t', String(batasDetik()),
      '-r', '24',
      '-vf', "scale='min(720,iw)':-2:flags=lanczos,fps=24",
      '-an',
      '-movflags', '+faststart',
      '-pix_fmt', 'yuv420p',
      keluar,
    ]);
    const out = fs.readFileSync(keluar);
    return out.length > 4000 ? out : null;
  } catch (_) {
    return null;
  } finally {
    for (const f of [masuk, keluar]) { try { fs.unlinkSync(f); } catch (_) {} }
  }
}

/* Jeda kirim wallpaper per chat (biar tidak spam). Dipakai `.menu` yang
   menaruh wallpaper DI DALAM kartu, jadi perlu penanda sendiri. */
function bolehWallpaper(jid) {
  if (matiWallpaper()) return false;
  const jeda = Number(process.env.AIRICH_WALLPAPER_JEDA || 10);
  if (!(jeda > 0)) return true;
  const terakhir = jedaChat.get(jid) || 0;
  return Date.now() - terakhir >= jeda * 60000;
}

function tandaiWallpaper(jid) { jedaChat.set(jid, Date.now()); }

/** Ambil (atau pakai ulang) wallpaper live siap kirim. */
async function siapkanWallpaper({ paksa = false } = {}) {
  if (matiWallpaper()) return null;
  if (!paksa && cacheWp.mp4 && Date.now() - cacheWp.waktu < WP_TTL_MS) return cacheWp;
  if (prosesWp) return prosesWp;
  prosesWp = (async () => {
    try {
      const kandidat = [];
      for (const fn of [dariEnvVideo, dariFolder, dariPexels, dariPixabay, dariGifAnime]) {
        let k = null;
        try { k = await fn(); } catch (_) { k = null; }
        if (k && k.buf) { kandidat.push(k); break; }
      }
      if (!kandidat.length) return cacheWp.mp4 ? cacheWp : null;
      const mp4 = await normalisasiVideo(kandidat[0].buf);
      if (!mp4) return cacheWp.mp4 ? cacheWp : null;
      cacheWp = {
        mp4, url: kandidat[0].videoUrl || null, videoUrl: kandidat[0].videoUrl || null,
        /* URL gambar publik dari sumbernya (Pexels/Pixabay) — dipakai sebagai
           inline image di dalam kartu rich; tidak perlu hosting sendiri. */
        gambar: kandidat[0].gambar || null,
        sumber: kandidat[0].sumber, waktu: Date.now(), jenis: kandidat[0].jenis,
      };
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
    jenis: cacheWp.jenis || null,
    url: cacheWp.url,
    videoUrl: cacheWp.videoUrl,
    gambar: cacheWp.gambar,
    byte: cacheWp.mp4 ? cacheWp.mp4.length : 0,
    umurMenit: cacheWp.waktu ? Math.round((Date.now() - cacheWp.waktu) / 60000) : null,
    jedaMenit: Number(process.env.AIRICH_WALLPAPER_JEDA || 10),
    cari: kataKunciWallpaper(),
    detik: batasDetik(),
    pexels: !!String(process.env.PEXELS_API_KEY || '').trim(),
    folder: (() => { try { return fs.readdirSync(DIR_WALLPAPER).filter((f) => /\.(mp4|webm|mov|mkv)$/i.test(f)).length; } catch (_) { return 0; } })(),
    envVideo: !!String(process.env.AIRICH_WALLPAPER_VIDEO || '').trim(),
  };
}

module.exports = {
  AIRich, kirimAIRich, dukungNative, ratakanTabel,
  kirimWallpaper, siapkanWallpaper, infoWallpaper, matiWallpaper,
  /* DIPERBAIKI (putaran 47): dua fungsi ini dulu TIDAK diekspor, padahal
     `commands/menu.js` memanggilnya. Akibatnya pemanggilan selalu melempar
     TypeError, tertelan try/catch, dan `wpMenu` selalu null — jadi kartu menu
     tidak pernah mendapat wallpaper sama sekali ("kok nggak ada wallpaper
     live"). Sekarang diekspor + ada uji regresinya. */
  bolehWallpaper, tandaiWallpaper,
  infoWa: () => wa.info(),
};
