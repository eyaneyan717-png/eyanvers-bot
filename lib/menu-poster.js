'use strict';
/* ============================================================================
 * MENU POSTER — tampilan menu utama yang baru (rombak total).
 *
 * Kenapa diganti: versi "screenshot chat WhatsApp" terasa aneh — setiap bubble
 * membawa jam yang sama, area atas kosong, dan hanya 7 dari 20 kategori yang
 * tampil. Versi poster ini:
 *
 *   1. BANNER karakter anime DIGAMBAR DENGAN KANVAS (lib/zireku-canvas/
 *      karakter-anime.js) — bukan foto, bukan AI-image, bukan hasil pencarian
 *      gambar. Nol file aset, tetap tajam di ukuran apa pun.
 *   2. JUDUL besar bergradasi + chip info (owner, mode, prefix, runtime, ping).
 *   3. SEMUA kategori tampil dalam grid 2 kolom bernomor (bukan cuma 7),
 *      jumlah perintah di kanan dibaca dari registry.
 *   4. Footer instruksi: balas angka, .menu <kategori>, .menulist.
 *
 * Tinggi kanvas mengikuti jumlah kategori (tidak ada ruang kosong menganga).
 * ========================================================================== */
const path = require('node:path');
const { createCanvas, GlobalFonts } = require('@napi-rs/canvas');
const { registerFonts, ROOT_DIR, queueRender } = require('./zireku-canvas/common.js');
const { gambarKarakterAnime } = require('./zireku-canvas/karakter-anime.js');

const FD = '"SF Pro Display Bold", "Noto Color Emoji", sans-serif';
const FDS = '"SF Pro Display Semibold", "Noto Color Emoji", sans-serif';
const FTM = '"SF Pro Text Medium", "Noto Color Emoji", sans-serif';
const FT = '"SF Pro Text Regular", "Noto Color Emoji", sans-serif';

const AKSEN = '#a78bfa';
const AKSEN_TERANG = '#c4b5fd';
const SIAN = '#67e8f9';
const TEKS = '#f5f3ff';
const TEKS_REDUP = '#9d94bd';

const W = 720;
const PAD = 40;
const KOLOM_GAP = 16;
const SEL_H = 58;
const SEL_GAP = 12;
const BANNER_H = 392;

/* Label pendek supaya nama kategori TIDAK terpotong "..." di grid.
   Isinya tetap nama yang mudah dikenali, bukan singkatan misterius. */
const LABEL_PENDEK = {
  'MENU UTAMA': 'MENU UTAMA',
  'AI & KECERDASAN': 'AI',
  'GAME CENTER': 'GAME',
  'STICKER LAB': 'STIKER',
  'DOWNLOADER': 'DOWNLOAD',
  'MAKER & TOOLS': 'TOOLS',
  'GRUP MANAGER': 'GRUP',
  'EKONOMI & TRADING': 'EKONOMI',
  'RPG & PETUALANGAN': 'RPG',
  'POKEMON': 'POKEMON',
  'ISLAMI & DOA': 'ISLAMI',
  'ANIME & WEEB': 'ANIME',
  'FUN & HIBURAN': 'HIBURAN',
  'USER & PROFIL': 'USER',
  'TOKO & MARKETPLACE': 'TOKO',
  'OWNER MENU': 'OWNER',
  'INFO & SERVER': 'INFO',
  'CEK & STALKER': 'CEK',
  'VOICE CHANGER': 'VOICE',
  'FITUR SPESIAL': 'SPESIAL'
};
const labelKategori = (judul) => LABEL_PENDEK[String(judul || '').toUpperCase()] || String(judul || '');

function acak(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function potong(ctx, teks, maks) {
  let t = String(teks || '');
  if (ctx.measureText(t).width <= maks) return t;
  while (t.length > 2 && ctx.measureText(t + '…').width > maks) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

/** latar: gradasi malam + glow + grid diagonal + partikel */
function latar(ctx, H) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0d0a1c');
  g.addColorStop(0.55, '#151029');
  g.addColorStop(1, '#0a0816');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // glow ungu di belakang karakter
  const gu = ctx.createRadialGradient(560, 150, 20, 560, 150, 380);
  gu.addColorStop(0, 'rgba(140,104,255,0.34)');
  gu.addColorStop(0.6, 'rgba(109,75,224,0.10)');
  gu.addColorStop(1, 'rgba(109,75,224,0)');
  ctx.fillStyle = gu;
  ctx.fillRect(0, 0, W, H);

  // glow sian di kiri bawah
  const gc = ctx.createRadialGradient(60, H - 120, 10, 60, H - 120, 320);
  gc.addColorStop(0, 'rgba(103,232,249,0.14)');
  gc.addColorStop(1, 'rgba(103,232,249,0)');
  ctx.fillStyle = gc;
  ctx.fillRect(0, 0, W, H);

  // grid diagonal halus
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = 'rgba(167,139,250,0.07)';
  ctx.lineWidth = 1;
  for (let x = -H; x < W + H; x += 46) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x - H, H);
    ctx.stroke();
  }
  ctx.restore();

  // partikel
  const rnd = acak(20261210);
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W, y = rnd() * H, r = 1 + rnd() * 2.6;
    ctx.fillStyle = `rgba(${i % 2 ? '167,139,250' : '103,232,249'},${0.10 + rnd() * 0.34})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function chip(ctx, x, y, teks, opsi = {}) {
  const fs = opsi.fs || 19;
  ctx.font = `500 ${fs}px ${FTM}`;
  const w = ctx.measureText(teks).width + 30;
  const h = fs + 20;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = opsi.isi || 'rgba(167,139,250,0.13)';
  ctx.fill();
  ctx.strokeStyle = opsi.garis || 'rgba(167,139,250,0.34)';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = opsi.warna || TEKS;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(teks, x + 15, y + h / 2 + 1);
  ctx.textBaseline = 'alphabetic';
  return w;
}

/** kartu satu kategori di grid */
function selKategori(ctx, x, y, w, opt) {
  const { no, emoji, judul, jumlah } = opt;
  const h = SEL_H;
  // badan
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, 'rgba(255,255,255,0.055)');
  g.addColorStop(1, 'rgba(167,139,250,0.075)');
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 15);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(167,139,250,0.22)';
  ctx.lineWidth = 1.3;
  ctx.stroke();
  // batang aksen kiri
  ctx.beginPath();
  ctx.roundRect(x + 1.5, y + 13, 4, h - 26, 2);
  ctx.fillStyle = no % 2 ? AKSEN : SIAN;
  ctx.fill();

  // nomor
  ctx.font = `700 20px ${FDS}`;
  ctx.fillStyle = 'rgba(196,181,253,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText(String(no).padStart(2, '0'), x + 19, y + h / 2 + 7);

  // emoji
  ctx.font = `24px ${FT}`;
  ctx.fillStyle = TEKS;
  ctx.fillText(emoji || '📁', x + 58, y + h / 2 + 8);

  // nama kategori (label pendek -> tidak perlu elipsis)
  ctx.font = `600 21px ${FDS}`;
  ctx.fillStyle = TEKS;
  const lebarNama = w - 92 - 62;
  ctx.fillText(potong(ctx, labelKategori(judul).toUpperCase(), lebarNama), x + 92, y + h / 2 + 8);

  // jumlah
  ctx.font = `700 22px ${FDS}`;
  ctx.fillStyle = AKSEN_TERANG;
  ctx.textAlign = 'right';
  ctx.fillText(String(jumlah == null ? 0 : jumlah), x + w - 17, y + h / 2 + 8);
  ctx.textAlign = 'left';
}

function teksBanner(ctx, opt) {
  const { nama = 'BOT', total = 0, kategori = [], owner = '-', mode = 'SELF', prefix = '.', runtime = '-', ping = '-', jam = '', hari = '' } = opt;
  let y = 62;
  // eyebrow
  ctx.font = `700 17px ${FDS}`;
  const eyebrow = 'W H A T S A P P   B O T   •   M E N U   U T A M A';
  ctx.fillStyle = AKSEN_TERANG;
  ctx.fillText(eyebrow, PAD, y);
  // garis kecil di kiri eyebrow
  ctx.fillStyle = SIAN;
  ctx.beginPath();
  ctx.roundRect(PAD, y - 13, 26, 3, 1.5);
  ctx.fill();
  y += 62;

  // judul besar bergradasi
  const gj = ctx.createLinearGradient(PAD, y - 46, PAD + 330, y + 8);
  gj.addColorStop(0, '#ffffff');
  gj.addColorStop(0.55, AKSEN_TERANG);
  gj.addColorStop(1, SIAN);
  ctx.font = `700 56px ${FD}`;
  let judul = String(nama).toUpperCase();
  while (ctx.measureText(judul).width > 300 && judul.length > 3) judul = judul.slice(0, -1);
  ctx.save();
  ctx.shadowColor = 'rgba(167,139,250,0.55)';
  ctx.shadowBlur = 26;
  ctx.fillStyle = gj;
  ctx.fillText(judul, PAD, y);
  ctx.restore();
  y += 34;

  // subjudul
  ctx.font = `400 21px ${FT}`;
  ctx.fillStyle = TEKS_REDUP;
  ctx.fillText(`${total} fitur · ${kategori.length} kategori · siap dipakai`, PAD, y);
  y += 34;

  // chip baris 1
  let cx = PAD;
  cx += chip(ctx, cx, y, `👑 ${owner}`) + 10;
  cx += chip(ctx, cx, y, `🌐 ${String(mode).toUpperCase()}`) + 10;
  chip(ctx, cx, y, `⚡ Prefix ${prefix}`, { warna: SIAN });
  y += 48;

  // chip baris 2 (info server)
  cx = PAD;
  cx += chip(ctx, cx, y, `⏱ ${runtime}`, { fs: 17, isi: 'rgba(255,255,255,0.05)', garis: 'rgba(255,255,255,0.12)', warna: TEKS_REDUP }) + 8;
  cx += chip(ctx, cx, y, `📡 ${ping}`, { fs: 17, isi: 'rgba(255,255,255,0.05)', garis: 'rgba(255,255,255,0.12)', warna: TEKS_REDUP }) + 8;
  if (jam) chip(ctx, cx, y, `🕐 ${jam}`, { fs: 17, isi: 'rgba(255,255,255,0.05)', garis: 'rgba(255,255,255,0.12)', warna: TEKS_REDUP });

  // catatan kecil di kiri bawah banner (mengisi ruang supaya tidak menganga)
  y += 54;
  ctx.fillStyle = SIAN;
  ctx.beginPath();
  ctx.roundRect(PAD, y - 12, 3, 30, 1.5);
  ctx.fill();
  ctx.font = `400 17px ${FT}`;
  ctx.fillStyle = TEKS_REDUP;
  ctx.fillText('Ketuk poll, balas angka, atau ketik menu + kategori.', PAD + 14, y + 8);
}

async function renderMenuPoster(opt = {}) {
  registerFonts();
  const kategori = (Array.isArray(opt.kategori) ? opt.kategori : []).filter(k => k && (k.jumlah == null || k.jumlah > 0));
  const baris = Math.max(1, Math.ceil(kategori.length / 2));
  const tinggiGrid = baris * SEL_H + (baris - 1) * SEL_GAP;
  const H = BANNER_H + 52 + 34 + tinggiGrid + 116;

  return queueRender(async () => {
    const cv = createCanvas(W, H);
    const ctx = cv.getContext('2d');
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    latar(ctx, H);

    /* ---------------- banner: karakter anime + judul ---------------- */
    gambarKarakterAnime(ctx, { x: 300, y: 4, w: 430, h: 430 });
    // gradasi agar bagian kiri karakter menyatu dengan latar
    const gkiri = ctx.createLinearGradient(0, 0, 486, 0);
    gkiri.addColorStop(0, 'rgba(13,10,28,0.92)');
    gkiri.addColorStop(0.62, 'rgba(13,10,28,0.72)');
    gkiri.addColorStop(1, 'rgba(13,10,28,0)');
    ctx.fillStyle = gkiri;
    ctx.fillRect(0, 0, 486, BANNER_H);
    // sambungan halus banner -> area grid
    const gbwh = ctx.createLinearGradient(0, BANNER_H - 90, 0, BANNER_H);
    gbwh.addColorStop(0, 'rgba(13,10,28,0)');
    gbwh.addColorStop(1, 'rgba(10,8,22,0.95)');
    ctx.fillStyle = gbwh;
    ctx.fillRect(0, BANNER_H - 90, W, 90);
    teksBanner(ctx, { ...opt, kategori });

    // garis pemisah bergradasi
    const gp = ctx.createLinearGradient(PAD, 0, W - PAD, 0);
    gp.addColorStop(0, 'rgba(167,139,250,0)');
    gp.addColorStop(0.5, 'rgba(167,139,250,0.55)');
    gp.addColorStop(1, 'rgba(103,232,249,0)');
    ctx.fillStyle = gp;
    ctx.fillRect(PAD, BANNER_H, W - PAD * 2, 2);

    /* ---------------- judul daftar kategori ---------------- */
    let y = BANNER_H + 46;
    ctx.font = `700 19px ${FDS}`;
    ctx.fillStyle = TEKS;
    ctx.fillText('DAFTAR KATEGORI', PAD, y);
    ctx.font = `400 17px ${FT}`;
    ctx.fillStyle = TEKS_REDUP;
    ctx.textAlign = 'right';
    ctx.fillText(`balas angka 1–${kategori.length}`, W - PAD, y);
    ctx.textAlign = 'left';
    y += 30;

    /* ---------------- grid kategori ---------------- */
    const lebarKol = (W - PAD * 2 - KOLOM_GAP) / 2;
    kategori.forEach((k, i) => {
      const kol = i % 2;
      const brs = Math.floor(i / 2);
      const x = PAD + kol * (lebarKol + KOLOM_GAP);
      const yk = y + brs * (SEL_H + SEL_GAP);
      selKategori(ctx, x, yk, lebarKol, {
        no: i + 1, emoji: k.emoji, judul: k.judul || k.cat, jumlah: k.jumlah
      });
    });
    y += tinggiGrid + 30;

    /* ---------------- footer ---------------- */
    ctx.beginPath();
    ctx.roundRect(PAD, y, W - PAD * 2, 68, 16);
    ctx.fillStyle = 'rgba(103,232,249,0.07)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(103,232,249,0.24)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    const p = String(opt.prefix || '.')[0] || '.';
    ctx.font = `500 18px ${FTM}`;
    ctx.fillStyle = '#d7f7fd';
    ctx.fillText(`› Balas angka 1–${kategori.length}   › ${p}menu <kategori>   › ${p}menulist semua`, PAD + 20, y + 30);
    ctx.font = `400 16px ${FT}`;
    ctx.fillStyle = TEKS_REDUP;
    ctx.fillText(`Menu ${String(opt.nama || 'BOT').toUpperCase()} dibuat ulang · angka fitur dibaca dari registry`, PAD + 20, y + 54);

    // aksen bawah
    const gb = ctx.createLinearGradient(0, 0, W, 0);
    gb.addColorStop(0, AKSEN);
    gb.addColorStop(0.5, SIAN);
    gb.addColorStop(1, AKSEN);
    ctx.fillStyle = gb;
    ctx.fillRect(0, H - 6, W, 6);

    return cv.encode('png');
  });
}

module.exports = { renderMenuPoster, W, SEL_H, SEL_GAP, BANNER_H };
