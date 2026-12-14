'use strict';
/**
 * TEKS GRAFIS & EFEK GAMBAR ala Zireku.
 * Semua digambar lokal: sharp/SVG untuk teks, ImageMagick untuk filter foto.
 * Tidak ada API pihak ketiga -> fitur tetap jalan walau offline.
 *
 * [TUGAS 24 — TULIS ULANG BESAR]
 * Temuan: (1) filter="url(#bl)" dipakai tanpa <defs> -> glow/neon MATI;
 * (2) semua gaya jatuh ke teks putih datar; (3) brat hurufnya kecil di tengah;
 * (4) textLength TIDAK didukung librsvg -> pengukuran lebar teks harus lewat
 *     sharp .trim() lalu ukuran font dihitung dari lebar asli.
 * Sekarang: font tebal sungguhan (Liberation/Nimbus/URW/C059), glow pakai
 * feGaussianBlur+feMerge, 3D = lapisan ekstrusi bertumpuk, drip darah,
 * hujan matrix, logo pornhub, slice/glitch ber-clipPath, dll.
 * Semua gaya mengacu pada textpro.me; brat mengacu pada generator brat asli
 * (Charli XCX): #8ACE00, huruf kecil tebal sempit, MEMENUHI bingkai, blur halus.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileP = promisify(execFile);
const sharp = require('sharp');

/* =====================================================================
 * FONT
 *  - FN : Nimbus Sans Narrow Bold  (~ Arial Narrow Bold — dipakai Brat)
 *  - FL : Liberation Sans Bold      (~ Arial/Helvetica Bold)
 *  - FG : URW Gothic Bold           (geometris, utk Naruto/dll)
 *  - FSER: C059 Bold                (serif klasik)
 *  - FM : DejaVu Sans Mono Bold     (matrix / kode)
 * ===================================================================== */
const FN = "'Nimbus Sans Narrow', 'Liberation Sans', 'DejaVu Sans', sans-serif";
const FL = "'Liberation Sans', 'DejaVu Sans', sans-serif";
const FG = "'URW Gothic', 'Liberation Sans', sans-serif";
const FSER = "'C059', 'P052', 'DejaVu Serif', serif";
const FM = "'DejaVu Sans Mono', monospace";
/* kompat lama (dipakai kartuCatatan dll) */
const F = 'DejaVu Sans, Liberation Sans, Noto Sans, Arial, Helvetica, sans-serif';
const FB = 'DejaVu Sans, Liberation Sans, sans-serif';

/* cek apakah font Nimbus Sans Narrow tersedia (Brat = Arial Narrow Bold).
   Di server deploy hanya ada dejavu/liberation/noto -> Brat memakai Liberation
   dengan kompresi horizontal 0.84 supaya bentuknya tetap sempit seperti aslinya. */
let _adaNarrow = null;
function adaNarrow() {
  if (_adaNarrow !== null) return _adaNarrow;
  try {
    const { execFileSync } = require('child_process');
    const out = execFileSync('fc-list', [':family=Nimbus Sans Narrow'], { encoding: 'utf8', timeout: 4000 });
    _adaNarrow = !!(out && out.trim());
  } catch (_) { _adaNarrow = false; }
  return _adaNarrow;
}

/* cek sekali apakah sistem punya font (dipakai untuk peringatan jujur) */
let _adaFont = null;
function adaFont() {
  if (_adaFont !== null) return _adaFont;
  try {
    const { execFileSync } = require('child_process');
    const out = execFileSync('sh', ['-c', 'fc-list 2>/dev/null | head -1 || true'], { encoding: 'utf8', timeout: 4000 });
    _adaFont = !!(out && out.trim());
  } catch (_) {
    try {
      _adaFont = ['/usr/share/fonts', '/usr/local/share/fonts', '/root/.fonts']
        .some(d => { try { return fs.readdirSync(d).length > 0; } catch (_) { return false; } });
    } catch (_) { _adaFont = false; }
  }
  return _adaFont;
}

function esc(t) {
  return String(t == null ? '' : t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
}
function tmp(ext) { return path.join(os.tmpdir(), 'tg-' + Date.now() + '-' + Math.floor(Math.random() * 1e6) + '.' + ext); }

/** bungkus teks (perkiraan berbasis karakter — untuk kartu) */
function bungkus(teks, maxPx, ps) {
  const maks = Math.max(6, Math.floor(maxPx / ((ps || 30) * 0.55)));
  const kata = String(teks || '').replace(/\s+/g, ' ').trim().split(' ');
  const out = []; let kini = '';
  for (const k of kata) {
    const c = kini ? kini + ' ' + k : k;
    if (c.length > maks && kini) { out.push(kini); kini = k; } else kini = c;
  }
  if (kini) out.push(kini);
  return out.length ? out : [''];
}

async function render(svg, W, H) {
  return sharp(Buffer.from(svg), { density: 96 })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** SVG -> PNG ukuran asli (pengganti `convert` yang merusak gradien SVG) */
async function svgKePng(svg) {
  return sharp(Buffer.from(String(svg))).png({ compressionLevel: 9 }).toBuffer();
}

/* =====================================================================
 * PENGUKUR LEBAR TEKS (sharp .trim)
 * librsvg TIDAK mendukung textLength, jadi ukuran font dihitung dari lebar
 * piksel asli: render teks putih di kanvas hitam, trim -> width/height.
 * ===================================================================== */
const _ukurCache = new Map();
async function ukurTeks(teks, font = FL, size = 100) {
  const kunci = font + '|' + size + '|' + teks;
  if (_ukurCache.has(kunci)) return _ukurCache.get(kunci);
  const t = String(teks == null ? '' : teks);
  const W = Math.max(80, Math.ceil(size * (t.length * 0.95 + 2)));
  const H = Math.ceil(size * 1.7);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#000000"/><text x="12" y="${Math.round(size * 1.2)}" font-family="${font}" font-weight="bold" font-size="${size}" fill="#ffffff">${esc(t)}</text></svg>`;
  let r = { w: 0, h: 0 };
  try {
    const hasil = await sharp(Buffer.from(svg)).trim({ threshold: 10 }).toBuffer({ resolveWithObject: true });
    r = { w: hasil.info.width, h: hasil.info.height };
  } catch (_) { r = { w: Math.ceil(t.length * size * 0.5), h: Math.round(size * 0.72) }; }
  _ukurCache.set(kunci, r);
  return r;
}


/** semua cara memecah daftar kata menjadi n baris (urutan dipertahankan) */
function potongan(kata, n) {
  const out = [];
  const rek = (mulai, sisa, kini) => {
    if (sisa === 0) { if (mulai === kata.length) out.push(kini.slice()); return; }
    for (let akhir = mulai + 1; akhir <= kata.length - sisa + 1; akhir++) {
      kini.push(kata.slice(mulai, akhir).join(' '));
      rek(akhir, sisa - 1, kini);
      kini.pop();
    }
  };
  rek(0, n, []);
  return out;
}
function bagiBaris(kata, n) {
  if (n <= 1) return [kata.join(' ')];
  const total = kata.join(' ').length;
  const target = total / n;
  let out = [], kini = [], len = 0;
  for (let i = 0; i < kata.length; i++) {
    const sisaBarisSetelah = n - out.length - 1;
    const sisaKata = kata.length - i - 1;
    const tambah = len + (kini.length ? 1 : 0) + kata[i].length;
    const pindah = kini.length > 0 && (tambah > target + 2 || sisaKata <= sisaBarisSetelah);
    if (pindah) { out.push(kini.join(' ')); kini = [kata[i]]; len = kata[i].length; }
    else { kini.push(kata[i]); len = tambah; }
  }
  if (kini.length) out.push(kini.join(' '));
  while (out.length < n) {
    let idx = 0; for (let i = 1; i < out.length; i++) if (out[i].length > out[idx].length) idx = i;
    const w = out[idx].split(' ');
    if (w.length < 2) break;
    const mid = Math.ceil(w.length / 2);
    out.splice(idx, 1, w.slice(0, mid).join(' '), w.slice(mid).join(' '));
  }
  while (out.length > n) { const a = out.pop(), b = out.pop(); out.push(b + ' ' + a); }
  return out;
}

/**
 * tataLetak — cari jumlah baris + ukuran font MAKSIMUM supaya blok teks
 * memenuhi kotak maxW x maxH (dipakai Brat & semua gaya teks).
 */
async function tataLetak(teks, opsi = {}) {
  const { font = FL, maxW = 500, maxH = 220, maxBaris = 2, lhF = 0.94, capF = 0.74, kompres = 1 } = opsi;
  const kata = String(teks == null ? '' : teks).replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (!kata.length) return { baris: ['eyanvers'], fs: Math.min(64, maxH / capF), lebar: [0] };
  /* Coba SEMUA jumlah baris dan titik potong (bila kata sedikit), ukur lebar
     asli tiap baris, pilih yang ukuran fontnya paling besar; bila selisihnya
     tipis (<10%) pilih baris lebih sedikit supaya kata tetap utuh. */
  const nKata = kata.length;
  const kandidat = [];
  for (let n = 1; n <= Math.min(maxBaris, nKata); n++) {
    let semua;
    if (n === 1) semua = [[kata.join(' ')]];
    else if (nKata <= 8) semua = potongan(kata, n);
    else { const b = bagiBaris(kata, n); semua = (b && b.length === n) ? [b] : []; }
    for (const baris of semua) {
      let wMaks = 0; const lebar100 = [];
      for (const b of baris) { const u = await ukurTeks(b, font, 100); const w = u.w * kompres; lebar100.push(w); if (w > wMaks) wMaks = w; }
      if (!wMaks) continue;
      const fsW = (maxW * 100) / wMaks;
      const fsH = maxH / ((n - 1) * lhF + capF);
      const fs = Math.min(fsW, fsH);
      kandidat.push({ baris, fs, lebar: lebar100.map(w => (w * fs) / 100), n, wMaks });
    }
  }
  if (!kandidat.length) return { baris: [kata.join(' ')], fs: Math.min(48, maxH / capF), lebar: [0] };
  kandidat.sort((x, y) => (y.fs - x.fs) || (x.n - y.n));
  const fsMaks = kandidat[0].fs;
  const telak = kandidat.find(k => k.fs >= fsMaks * 0.9) || kandidat[0];
  return { baris: telak.baris, fs: telak.fs, lebar: telak.lebar };

}

function tulisBaris(baris, font, fs, lh, x, y1, atribut = '', k = 1) {
  const atr = typeof atribut === 'function' ? atribut : () => atribut;
  return baris.map((b, i) => {
    const y = (y1 + i * lh).toFixed(1);
    if (k !== 1) {
      return `<g transform="translate(${Number(x).toFixed(1)} ${y}) scale(${k} 1)"><text x="0" y="0" text-anchor="middle" font-family="${font}" font-weight="bold" font-size="${fs.toFixed(1)}" ${atr(i)}>${esc(b)}</text></g>`;
    }
    return `<text x="${Number(x).toFixed(1)}" y="${y}" text-anchor="middle" font-family="${font}" font-weight="bold" font-size="${fs.toFixed(1)}" ${atr(i)}>${esc(b)}</text>`;
  }).join('');
}

function posisi(TL, pusatY, lhF = 0.94, capF = 0.74) {
  const lh = TL.fs * lhF;
  const y1 = pusatY - ((TL.baris.length - 1) * lh) / 2 + TL.fs * (capF / 2);
  return { lh, y1, yBawah: y1 + (TL.baris.length - 1) * lh };
}

/* pengacak deterministik agar hasil stabil untuk teks yang sama */
function pengacak(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (1664525 * s + 1013904223) >>> 0; return s / 4294967296; };
}

/* =====================================================================
 * BAGIAN 1 — BRAT
 * Permintaan owner: latar PUTIH (#ffffff) dengan teks hitam — bukan hijau
 * #8ACE00 seperti generator aslinya. Varian hijau tetap ada di .bratgreen.
 * Huruf kecil tebal sempit, teks MEMENUHI bingkai, blur halus ~2px.
 * ===================================================================== */
const BRAT_VARIAN = {
  /* permintaan owner: .brat utama = PUTIH (bukan hijau #8ACE00) */
  brat:       { bg: '#ffffff', fg: '#111111', blur: 1.8 },
  brat2:      { bg: '#ffffff', fg: '#111111', blur: 0.9, font: FL },
  brat3:      { bg: '#ffffff', fg: '#111111', blur: 2.6 },
  bratv4:     { bg: '#ffffff', fg: '#111111', blur: 3.8 },
  bratblack:  { bg: '#000000', fg: '#ffffff', blur: 1.8 },
  bratwhite:  { bg: '#ffffff', fg: '#111111', blur: 1.8 },
  bratgreen:  { bg: '#8ace00', fg: '#0a2f00', blur: 1.8 },
  bratpink:   { bg: '#ff4d9d', fg: '#ffffff', blur: 1.8 },
  bratanime:  { bg: '#ffffff', fg: '#111111', blur: 1.6, hias: 'anime' },
  bratgojo:   { bg: '#0b1b3a', fg: '#c9ecff', blur: 1.4, hias: 'gojo', nyala: '#5fd0ff' },
  bratgojo2:  { bg: '#12172c', fg: '#ffffff', blur: 1.4, hias: 'gojo', nyala: '#a78bfa' },
  bratgojov:  { bg: '#1a1030', fg: '#e4ccff', blur: 1.6, hias: 'gojo', nyala: '#c084fc' },
  bratgura:   { bg: '#2a6f97', fg: '#ffffff', blur: 1.6, hias: 'gura' },
  bratvermail: { bg: '#ffffff', fg: '#111111', blur: 1.8, watermark: 'vermail' },
  /* FIX: alias nama warna (bratkunyit/bratcherry/bratcoklat/bratvintage) dulu
     dipetakan ke brat2/brat3/bratv4 yang SEMUANYA hijau -> user heran "kok
     semua ijo". Sekarang tiap nama punya warna betulan. */
  bratkunyit: { bg: '#f5b700', fg: '#1a1200', blur: 1.8 },
  bratcherry: { bg: '#e0143c', fg: '#ffffff', blur: 1.8 },
  bratcoklat: { bg: '#6b4226', fg: '#fff4e6', blur: 1.8 },
  bratvintage:{ bg: '#e9dcc3', fg: '#4a3b2a', blur: 2.2 }
};

function dekorasiBrat(V, S) {
  let d = '';
  if (V.hias === 'anime') {
    const R = pengacak(77);
    for (let i = 0; i < 14; i++) {
      const x = 20 + R() * (S - 40), y = 20 + R() * (S - 40), s = 6 + R() * 14;
      const w = ['#ff5fa2', '#ffffff', '#b07bff', '#ffd166'][i % 4];
      d += `<path d="M ${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z" fill="${w}" opacity="0.8"/>`;
    }
  }
  if (V.hias === 'gojo') {
    d += `<defs>
      <radialGradient id="bgr" cx="0.5" cy="0.45" r="0.75"><stop offset="0" stop-color="${V.nyala}" stop-opacity="0.35"/><stop offset="1" stop-color="${V.nyala}" stop-opacity="0"/></radialGradient>
      <filter id="bgl" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="7" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>`;
    d += `<rect width="${S}" height="${S}" fill="url(#bgr)"/>`;
    d += `<g filter="url(#bgl)" fill="none" stroke="${V.nyala}" opacity="0.5">` +
      `<circle cx="${S / 2}" cy="${S / 2}" r="218" stroke-width="5" stroke-dasharray="3 15" stroke-linecap="round"/>` +
      `<circle cx="${S / 2}" cy="${S / 2}" r="176" stroke-width="3"/></g>`;
    d += `<circle cx="${S / 2}" cy="${S / 2}" r="176" fill="none" stroke="${V.nyala}" stroke-width="2" opacity="0.35"/>`;
  }
  if (V.hias === 'gura') {
    d += `<defs><linearGradient id="bwv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f8fbd"/><stop offset="1" stop-color="#1d5375"/></linearGradient></defs>`;
    d += `<path d="M 0 ${S - 96} Q 64 ${S - 132} 128 ${S - 96} T 256 ${S - 96} T 384 ${S - 96} T 512 ${S - 96} V ${S} H 0 Z" fill="url(#bwv)" opacity="0.85"/>`;
    d += `<path d="M 0 ${S - 58} Q 64 ${S - 92} 128 ${S - 58} T 256 ${S - 58} T 384 ${S - 58} T 512 ${S - 58} V ${S} H 0 Z" fill="#17435f" opacity="0.9"/>`;
    const R = pengacak(31);
    for (let i = 0; i < 9; i++) {
      const x = 30 + R() * (S - 60), y = 40 + R() * (S - 170), r = 5 + R() * 13;
      d += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(0)}" fill="none" stroke="#d7f0ff" stroke-width="2.5" opacity="0.5"/>`;
    }
  }
  if (V.watermark) {
    d += `<text x="${S - 22}" y="${S - 16}" text-anchor="end" font-family="${FL}" font-weight="bold" font-size="17" fill="${V.fg}" opacity="0.55">${esc(V.watermark)}</text>`;
  }
  return d;
}

async function brat(teks, varian = 'brat') {
  const V = BRAT_VARIAN[varian] || BRAT_VARIAN.brat;
  const S = 512;
  let font, kompres = 1;
  if (V.font) { font = V.font; }
  else if (adaNarrow()) { font = FN; }
  else { font = FL; kompres = 0.84; }   // cadangan: Liberation dipadatkan ala Arial Narrow
  const bersih = String(teks == null ? '' : teks).replace(/\s+/g, ' ').trim().toLowerCase().slice(0, 90);
  const TL = await tataLetak(bersih, { font, maxW: S - 104, maxH: S - 132, maxBaris: 4, kompres });
  const P = posisi(TL, S / 2);
  const atr = `fill="${V.fg}"`;
  let g = `<rect width="${S}" height="${S}" fill="${V.bg}"/>`;
  g += dekorasiBrat(V, S);
  if (V.nyala) {
    g += `<g filter="url(#bgl)" opacity="0.85">${tulisBaris(TL.baris, font, TL.fs, P.lh, S / 2, P.y1, `fill="${V.nyala}"`, kompres)}</g>`;
  }
  g += tulisBaris(TL.baris, font, TL.fs, P.lh, S / 2, P.y1, atr, kompres);
  let buf = await render(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">${g}</svg>`, S, S);
  if (V.blur) buf = await sharp(buf).blur(V.blur).png({ compressionLevel: 9, palette: true, colours: 256 }).toBuffer();
  return buf;
}

/* =====================================================================
 * BAGIAN 2 — TEKS GRAFIS 24 GAYA (mengacu textpro.me)
 * ===================================================================== */
const GAYA_TEKS = {
  neon:      { bg: '#05010f', c1: '#00f0ff', c2: '#ff00d4' },
  '3d':      { bg: '#101820', c1: '#ffd166', c2: '#8a5a00' },
  logo:      { bg: '#ffffff', c1: '#111111', c2: '#666666' },
  gradient:  { bg: '#0a0a1a', c1: '#ff6ec7', c2: '#38bdf8' },
  shadow:    { bg: '#f3f3f3', c1: '#111111', c2: '#111111' },
  small:     { bg: '#ffffff', c1: '#222222', c2: '#777777' },
  upside:    { bg: '#0b0b0b', c1: '#facc15', c2: '#f472b6' },
  mirror:    { bg: '#04121a', c1: '#67e8f9', c2: '#a78bfa' },
  glow:      { bg: '#000000', c1: '#7cf7c4', c2: '#22d3ee' },
  blood:     { bg: '#170003', c1: '#ff1f3d', c2: '#7a0010' },
  matrix:    { bg: '#000900', c1: '#00ff41', c2: '#00a028' },
  magma:     { bg: '#0d0300', c1: '#ffb020', c2: '#ff3d00' },
  marvel:    { bg: '#14060a', c1: '#ff2b3d', c2: '#ffd166' },
  avenger:   { bg: '#050a18', c1: '#ffffff', c2: '#ffd166' },
  naruto:    { bg: '#1b0e02', c1: '#ff8a00', c2: '#ffd166' },
  blackpink: { bg: '#1a0410', c1: '#ff5fa2', c2: '#ffd166' },
  joker:     { bg: '#08140a', c1: '#7bff6b', c2: '#1f7a2e' },
  transformer: { bg: '#05070d', c1: '#4ea8ff', c2: '#ff4d4d' },
  multicolor: { bg: '#0a0a12', c1: '#ff5c7a', c2: '#5cc8ff' },
  slice:     { bg: '#101014', c1: '#ffffff', c2: '#ffd166' },
  papercut:  { bg: '#f3efe6', c1: '#1a1a1a', c2: '#6b6357' },
  breakwall: { bg: '#1a1a1a', c1: '#f5f5f5', c2: '#9a9a9a' },
  pornhub:   { bg: '#000000', c1: '#ffffff', c2: '#ff9900' },
  glitch:    { bg: '#06010a', c1: '#00fff2', c2: '#ff0055' }
};

/* --- potongan SVG yang sering dipakai --- */
const defGlow = (id, sd) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${sd}"/></filter>`;
const defNyala = (id, sdKecil, sdBesar) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur in="SourceGraphic" stdDeviation="${sdBesar}" result="b2"/><feGaussianBlur in="SourceGraphic" stdDeviation="${sdKecil}" result="b1"/><feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
const defBayang = (id, dx, dy, sd, warna, pekat = 1) => `<filter id="${id}" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="${dx}" dy="${dy}" stdDeviation="${sd}" flood-color="${warna}" flood-opacity="${pekat}"/></filter>`;
const bintang4 = (x, y, s, warna, op = 1) => `<path d="M ${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z" fill="${warna}" opacity="${op}"/>`;
const hati = (x, y, s, warna, op = 1) => `<path transform="translate(${x} ${y}) scale(${s / 24})" d="M 0 8 C -2 -4 -22 -6 -22 8 C -22 20 -6 24 0 32 C 6 24 22 20 22 8 C 22 -6 2 -4 0 8 Z" fill="${warna}" opacity="${op}"/>`;
/* interpolasi warna hex */
function campur(a, b, t) {
  const pa = a.replace('#', ''), pb = b.replace('#', '');
  const ka = [0, 2, 4].map(i => parseInt(pa.slice(i, i + 2), 16));
  const kb = [0, 2, 4].map(i => parseInt(pb.slice(i, i + 2), 16));
  return '#' + ka.map((v, i) => Math.round(v + (kb[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

const GAYA_RENDER = {

  /* 1) NEON — pipa kaca menyala di dinding gelap (textpro Neon Light) */
  neon: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 130, maxH: 240, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const warna = ['#19e3ff', '#ff2bd6'];
    let brick = '';
    for (let r = 0; r < 12; r++) {
      for (let c = 0; c < 9; c++) {
        const off = (r % 2) * 55;
        brick += `<rect x="${c * 110 + off - 60}" y="${r * 44}" width="106" height="40" fill="none" stroke="#9fd8ff" stroke-width="1" opacity="0.06"/>`;
      }
    }
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    const perBaris = (buat) => TL.baris.map((b, i) =>
      `<text x="${W / 2}" y="${(P.y1 + i * P.lh).toFixed(1)}" text-anchor="middle" font-family="${FL}" font-weight="bold" font-size="${fs.toFixed(1)}" ${buat(warna[i % 2])}>${esc(b)}</text>`).join('');
    const sw = Math.max(3.5, fs * 0.05);
    return `<defs>${defNyala('ng', fs * 0.045, fs * 0.16)}${defGlow('nb', fs * 0.22)}
      <radialGradient id="nv" cx="0.5" cy="0.5" r="0.78"><stop offset="0" stop-color="#0d1a2e"/><stop offset="1" stop-color="#02030a"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#nv)"/>${brick}
      <ellipse cx="${W / 2}" cy="${H / 2}" rx="${W * 0.42}" ry="${H * 0.34}" fill="#0f2c4a" opacity="0.6" filter="url(#nb)"/>
      <g filter="url(#ng)">${perBaris(c => `fill="none" stroke="${c}" stroke-width="${(sw * 1.2).toFixed(1)}" stroke-linejoin="round"`)}</g>
      ${perBaris(c => `fill="none" stroke="${c}" stroke-width="${sw.toFixed(1)}" stroke-linejoin="round" stroke-linecap="round"`)}
      ${perBaris(() => `fill="none" stroke="#f2ffff" stroke-width="${(sw * 0.28).toFixed(1)}" opacity="0.9" stroke-linecap="round"`)}
      ${isi('fill="none" stroke="#19e3ff" stroke-width="0.5" opacity="0.35"')}`;
  },

  /* 2) 3D — ekstrusi bertumpuk + topi emas (textpro 3D Text) */
  '3d': async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 210, maxH: 230, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const n = Math.max(9, Math.round(fs * 0.1));
    const dx = 1.5, dy = 1.5;
    const ox = -(n * dx) / 2, oy = -(n * dy) / 2;
    let lapis = '';
    for (let i = n; i >= 1; i--) {
      const c = campur('#3d2700', '#d99a12', 1 - i / n);
      lapis += tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + ox + i * dx, P.y1 + oy + i * dy, `fill="${c}"`);
    }
    return `<defs>
      <radialGradient id="b3" cx="0.5" cy="0.42" r="0.8"><stop offset="0" stop-color="#20304a"/><stop offset="1" stop-color="#05070d"/></radialGradient>
      <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c2"/><stop offset="0.45" stop-color="#ffd23f"/><stop offset="1" stop-color="#d98b00"/></linearGradient>
      ${defGlow('b3g', fs * 0.2)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#b3)"/>
    <ellipse cx="${W / 2}" cy="${H / 2}" rx="${W * 0.34}" ry="${H * 0.3}" fill="#b46b00" opacity="0.35" filter="url(#b3g)"/>
    ${lapis}
    ${tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + ox + n * dx, P.y1 + oy + n * dy, 'fill="url(#g3)" stroke="#4a3000" stroke-width="' + (fs * 0.022).toFixed(1) + '" stroke-linejoin="round"')}
    ${tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + ox + n * dx, P.y1 + oy + n * dy, 'fill="none" stroke="#fffbe0" stroke-width="' + (fs * 0.008).toFixed(1) + '" opacity="0.7"')}`;
  },

  /* 3) LOGO — wordmark krom mengkilap + pantulan (badge mobil) */
  logo: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 170, maxH: 190, maxBaris: 2 });
    const TX = (teks || '').toUpperCase();
    const TL2 = await tataLetak(TX, { font: FL, maxW: W - 170, maxH: 190, maxBaris: 2 });
    const P = posisi(TL2, H / 2 - 26);
    const fs = TL2.fs;
    const yb = P.yBawah + fs * 0.24;
    const isi = (atr) => tulisBaris(TL2.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <linearGradient id="lgBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9dde3"/></linearGradient>
      <linearGradient id="lgM" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fafafa"/><stop offset="0.34" stop-color="#c9cdd4"/>
        <stop offset="0.5" stop-color="#3f434c"/><stop offset="0.62" stop-color="#9aa0aa"/><stop offset="1" stop-color="#f0f1f3"/>
      </linearGradient>
      <linearGradient id="lgFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="0.75" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
      <mask id="mFade"><rect x="0" y="${yb.toFixed(1)}" width="${W}" height="${(fs * 1.5).toFixed(1)}" fill="url(#lgFade)"/></mask>
      ${defBayang('lgSh', 0, fs * 0.03, fs * 0.04, '#000000', 0.35)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#lgBg)"/>
    <g filter="url(#lgSh)">${isi('fill="url(#lgM)" stroke="#22252b" stroke-width="' + (fs * 0.018).toFixed(1) + '" stroke-linejoin="round"')}</g>
    <g mask="url(#mFade)" transform="translate(0 ${(2 * yb).toFixed(1)}) scale(1 -1)">${isi('fill="url(#lgM)"')}</g>
    <line x1="${W / 2 - 150}" y1="${yb.toFixed(1)}" x2="${W / 2 + 150}" y2="${yb.toFixed(1)}" stroke="#9aa0aa" stroke-width="1.5" opacity="0.5"/>`;
  },

  /* 4) GRADIENT — teks gradien ungu-biru dengan nyala (textpro gradient neon) */
  gradient: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 140, maxH: 230, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <linearGradient id="gGr" x1="0" y1="0" x2="1" y2="0.12"><stop offset="0" stop-color="#ff6ec7"/><stop offset="0.5" stop-color="#b16cff"/><stop offset="1" stop-color="#38bdf8"/></linearGradient>
      ${defGlow('gGw', Math.max(9, fs * 0.18))}
      <radialGradient id="gBg2" cx="0.5" cy="0.48" r="0.8"><stop offset="0" stop-color="#221437"/><stop offset="1" stop-color="#06040f"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#gBg2)"/>
    <g filter="url(#gGw)" opacity="0.7">${isi('fill="#a855f7"')}</g>
    <g filter="url(#gGw)" opacity="0.45">${isi('fill="#38bdf8"')}</g>
    ${isi('fill="url(#gGr)"')}
    ${isi('fill="none" stroke="#ffffff" stroke-width="' + (fs * 0.012).toFixed(1) + '" opacity="0.3"')}`;
  },

  /* 5) SHADOW — teks hitam dengan bayangan panjang diagonal */
  shadow: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 260, maxH: 210, maxBaris: 2 });
    const P = posisi(TL, H / 2 - 10);
    const fs = TL.fs;
    const n = Math.round(Math.min(34, Math.max(16, fs * 0.28)));
    let lapis = '';
    for (let i = n; i >= 1; i--) {
      const op = (0.05 + 0.3 * (i / n)).toFixed(2);
      lapis += tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + i * 1.7, P.y1 + i * 1.7, `fill="#000000" opacity="${op}"`);
    }
    return `<defs><linearGradient id="shBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfbfa"/><stop offset="1" stop-color="#e5e5e2"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#shBg)"/>
    ${lapis}
    ${tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, 'fill="#101010"')}`;
  },

  /* 6) SMALL — teks kecil minimalis berjarak huruf (kartu bersih) */
  small: async (teks, W, H) => {
    const t = String(teks || '').trim();
    const fs = 26;
    const baris = bungkus(t, W - 300, fs * 1.9).slice(0, 3);
    const lh = 44;
    const y1 = H / 2 - ((baris.length - 1) * lh) / 2 + 8;
    let isi = '';
    baris.forEach((b, i) => {
      isi += `<text x="${W / 2}" y="${y1 + i * lh}" text-anchor="middle" font-family="${FL}" font-weight="bold" font-size="${fs}" letter-spacing="4" fill="#334155">${esc(b)}</text>`;
    });
    const atas = y1 - 46, bawah = y1 + (baris.length - 1) * lh + 30;
    return `<rect width="${W}" height="${H}" fill="#ffffff"/>
    <circle cx="${W / 2}" cy="${atas - 26}" r="4.5" fill="#ef4444"/>
    <line x1="${W / 2 - 150}" y1="${atas}" x2="${W / 2 + 150}" y2="${atas}" stroke="#cbd5e1" stroke-width="1.6"/>
    ${isi}
    <line x1="${W / 2 - 150}" y1="${bawah}" x2="${W / 2 + 150}" y2="${bawah}" stroke="#cbd5e1" stroke-width="1.6"/>`;
  },

  /* 7) UPSIDE — teks terbalik vertikal (gaya refleksi) */
  upside: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 160, maxH: 220, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const isi = tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, 'fill="url(#upG)" stroke="#000000" stroke-width="' + (fs * 0.03).toFixed(1) + '" stroke-linejoin="round"');
    return `<defs>
      <radialGradient id="upBg" cx="0.5" cy="0.5" r="0.8"><stop offset="0" stop-color="#1c1c1c"/><stop offset="1" stop-color="#070707"/></radialGradient>
      <linearGradient id="upG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fde047"/><stop offset="0.55" stop-color="#fb923c"/><stop offset="1" stop-color="#f472b6"/></linearGradient>
      ${defNyala('upN', fs * 0.03, fs * 0.12)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#upBg)"/>
    <g transform="translate(${W / 2} ${H / 2}) scale(1 -1) translate(${-W / 2} ${-H / 2})">
      <g filter="url(#upN)" opacity="0.5">${tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, 'fill="#f472b6"')}</g>
      ${isi}
    </g>`;
  },

  /* 8) MIRROR — teks + pantulan cermin memudar */
  mirror: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 160, maxH: 165, maxBaris: 2 });
    const P = posisi(TL, 178);
    const fs = TL.fs;
    const yb = P.yBawah + fs * 0.24;
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <linearGradient id="mBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#062033"/><stop offset="0.62" stop-color="#031420"/><stop offset="1" stop-color="#01080e"/></linearGradient>
      <linearGradient id="mT" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#67e8f9"/><stop offset="1" stop-color="#a78bfa"/></linearGradient>
      <linearGradient id="mFade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.55"/><stop offset="0.8" stop-color="#ffffff" stop-opacity="0"/></linearGradient>
      <mask id="mM"><rect x="0" y="${yb.toFixed(1)}" width="${W}" height="${(fs * 1.4).toFixed(1)}" fill="url(#mFade)"/></mask>
      ${defNyala('mN', fs * 0.03, fs * 0.12)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#mBg)"/>
    <rect x="0" y="${yb.toFixed(1)}" width="${W}" height="${(H - yb).toFixed(1)}" fill="#04202f" opacity="0.6"/>
    <g mask="url(#mM)" transform="translate(0 ${(2 * yb).toFixed(1)}) scale(1 -1)" opacity="0.8">${isi('fill="url(#mT)"')}</g>
    <g filter="url(#mN)" opacity="0.5">${isi('fill="#22d3ee"')}</g>
    ${isi('fill="url(#mT)"')}
    <line x1="30" y1="${yb.toFixed(1)}" x2="${W - 30}" y2="${yb.toFixed(1)}" stroke="#67e8f9" stroke-width="2" opacity="0.4"/>`;
  },

  /* 9) GLOW — teks mint menyala dengan lingkaran cahaya besar */
  glow: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 170, maxH: 225, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      ${defNyala('gN', fs * 0.045, fs * 0.2)}
      ${defGlow('gB', fs * 0.3)}
    </defs>
    <rect width="${W}" height="${H}" fill="#000000"/>
    <ellipse cx="${W / 2}" cy="${H / 2}" rx="${W * 0.3}" ry="${H * 0.28}" fill="#0d4a41" opacity="0.9" filter="url(#gB)"/>
    <g filter="url(#gN)">
      ${isi('fill="#8affdd"')}
    </g>
    ${isi('fill="#f2fff9"')}`;
  },

  /* 10) BLOOD — teks darah menetes (textpro Blood/ Horror) */
  blood: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 190, maxH: 195, maxBaris: 2 });
    const P = posisi(TL, H / 2 - 14);
    const fs = TL.fs;
    const R = pengacak(913 + String(teks).length);
    let tetes = '';
    TL.baris.forEach((b, i) => {
      const lebar = TL.lebar[i] || fs * b.length * 0.6;
      const x0 = W / 2 - lebar / 2;
      const yb = P.y1 + i * P.lh - fs * 0.06;
      const nT = Math.max(3, Math.round(lebar / (fs * 0.6)));
      for (let k = 0; k < nT; k++) {
        if (R() < 0.28) continue;
        const x = x0 + ((k + 0.25 + R() * 0.5) / nT) * lebar;
        const w = 5 + R() * 5;
        const len = 16 + R() * 52;
        tetes += `<rect x="${(x - w / 2).toFixed(1)}" y="${(yb - 16).toFixed(1)}" width="${w.toFixed(1)}" height="${(len + 16).toFixed(1)}" rx="${(w / 2).toFixed(1)}" fill="#c40016"/>`;
        tetes += `<circle cx="${x.toFixed(1)}" cy="${(yb + len).toFixed(1)}" r="${(w * 0.95).toFixed(1)}" fill="#d40018"/>`;
        if (R() < 0.4) tetes += `<ellipse cx="${(x + (R() - 0.5) * 14).toFixed(1)}" cy="${(yb + len + 22 + R() * 26).toFixed(1)}" rx="${(w * 0.55).toFixed(1)}" ry="${(w * 0.85).toFixed(1)}" fill="#a80013"/>`;
      }
    });
    let percik = '';
    for (let i = 0; i < 22; i++) {
      percik += `<circle cx="${(R() * W).toFixed(0)}" cy="${(R() * H).toFixed(0)}" r="${(1.5 + R() * 4).toFixed(1)}" fill="#8f0011" opacity="${(0.3 + R() * 0.5).toFixed(2)}"/>`;
    }
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <radialGradient id="blBg" cx="0.5" cy="0.45" r="0.8"><stop offset="0" stop-color="#4a000c"/><stop offset="1" stop-color="#100002"/></radialGradient>
      ${defNyala('blN', fs * 0.03, fs * 0.12)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#blBg)"/>
    ${percik}
    ${tetes}
    <g filter="url(#blN)" opacity="0.55">${isi('fill="#8a0012"')}</g>
    ${isi('fill="#c40016" stroke="#4d0009" stroke-width="' + (fs * 0.03).toFixed(1) + '" stroke-linejoin="round"')}
    ${tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, 'fill="none" stroke="#ff5a6e" stroke-width="' + (fs * 0.01).toFixed(1) + '" opacity="0.5"')}`;
  },

  /* 11) MATRIX — hujan karakter hijau + teks utama menyala */
  matrix: async (teks, W, H) => {
    const glif = '01' + 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン';
    const R = pengacak(4242 + String(teks).length);
    const kolW = 30, bh = 24;
    let kolom = '';
    const nK = Math.ceil(W / kolW);
    for (let c = 0; c < nK; c++) {
      const x = c * kolW + 20;
      const mulai = Math.floor(R() * 10) * bh - bh * 2;
      const panjang = 4 + Math.floor(R() * 15);
      let tsp = '';
      for (let j = 0; j < panjang; j++) {
        const ch = glif[Math.floor(R() * glif.length)];
        const ujung = j === panjang - 1;
        tsp += `<tspan x="${x}" dy="${j === 0 ? 0 : bh}" fill="${ujung ? '#d9ffe2' : '#00ff41'}" opacity="${ujung ? 0.95 : (0.1 + 0.42 * (j / panjang)).toFixed(2)}">${ch}</tspan>`;
      }
      kolom += `<text y="${mulai}" font-family="${FM}" font-weight="bold" font-size="20">${tsp}</text>`;
    }
    const TL = await tataLetak(teks, { font: FL, maxW: W - 170, maxH: 210, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const lebarBlok = Math.max(...TL.baris.map((b, i) => TL.lebar[i] || b.length * fs * 0.6));
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <linearGradient id="mxT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaffef"/><stop offset="0.5" stop-color="#7dffa0"/><stop offset="1" stop-color="#00e03a"/></linearGradient>
      ${defNyala('mxN', fs * 0.04, fs * 0.16)}
    </defs>
    <rect width="${W}" height="${H}" fill="#000600"/>
    ${kolom}
    <rect x="${(W / 2 - lebarBlok / 2 - 34).toFixed(1)}" y="${(P.y1 - fs * 0.86).toFixed(1)}" width="${(lebarBlok + 68).toFixed(1)}" height="${((TL.baris.length - 1) * P.lh + fs * 1.06).toFixed(1)}" rx="16" fill="#000000" opacity="0.62"/>
    <g filter="url(#mxN)" opacity="0.85">${isi('fill="#00ff41"')}</g>
    ${isi('fill="url(#mxT)" stroke="#00310d" stroke-width="' + (fs * 0.018).toFixed(1) + '"')}`;
  },

  /* 12) MAGMA — teks lava dengan bara beterbangan */
  magma: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 170, maxH: 220, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const R = pengacak(555 + String(teks).length);
    let bara = '';
    for (let i = 0; i < 46; i++) {
      const x = R() * W, y = R() * H, r = 1.5 + R() * 4.5;
      const c = ['#ffb020', '#ffd166', '#ff5a00'][i % 3];
      bara += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${r.toFixed(1)}" fill="${c}" opacity="${(0.3 + R() * 0.6).toFixed(2)}"/>`;
    }
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <radialGradient id="mgBg" cx="0.5" cy="0.55" r="0.8"><stop offset="0" stop-color="#3a1000"/><stop offset="1" stop-color="#0a0200"/></radialGradient>
      <linearGradient id="mgT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6a8"/><stop offset="0.45" stop-color="#ffb020"/><stop offset="1" stop-color="#ff3d00"/></linearGradient>
      ${defGlow('mgG', fs * 0.24)}${defNyala('mgN', fs * 0.035, fs * 0.14)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#mgBg)"/>
    <ellipse cx="${W / 2}" cy="${H / 2 + 20}" rx="${W * 0.36}" ry="${H * 0.26}" fill="#ff5a00" opacity="0.45" filter="url(#mgG)"/>
    ${bara}
    <g filter="url(#mgN)">${isi('fill="#ff7a00"')}</g>
    ${isi('fill="url(#mgT)" stroke="#4a1200" stroke-width="' + (fs * 0.022).toFixed(1) + '" stroke-linejoin="round"')}
    ${isi('fill="none" stroke="#fff3c4" stroke-width="' + (fs * 0.008).toFixed(1) + '" opacity="0.5"')}`;
  },

  /* 13) MARVEL — teks putih tebal di panel merah komik (gaya Marvel Studios) */
  marvel: async (teks, W, H) => {
    const TX = String(teks || '').toUpperCase();
    const TL = await tataLetak(TX, { font: FL, maxW: W - 190, maxH: 210, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const R = pengacak(77);
    let sinar = '';
    for (let i = 0; i < 18; i++) {
      const a1 = (i / 18) * Math.PI * 2, a2 = a1 + Math.PI / 18;
      const r = W;
      sinar += `<polygon points="${W / 2},${H / 2} ${(W / 2 + r * Math.cos(a1)).toFixed(0)},${(H / 2 + r * Math.sin(a1)).toFixed(0)} ${(W / 2 + r * Math.cos(a2)).toFixed(0)},${(H / 2 + r * Math.sin(a2)).toFixed(0)}" fill="#ffffff" opacity="${i % 2 ? 0.05 : 0.02}"/>`;
    }
    let titik = '';
    for (let gy = 0; gy < 5; gy++) for (let gx = 0; gx < 10; gx++) {
      titik += `<circle cx="${40 + gx * 22}" cy="${H - 130 + gy * 22 + (gx % 2) * 6}" r="${5 - gy * 0.6}" fill="#6d0000" opacity="0.5"/>`;
    }
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <radialGradient id="mvBg" cx="0.5" cy="0.46" r="0.85"><stop offset="0" stop-color="#d81f1f"/><stop offset="0.65" stop-color="#a30f0f"/><stop offset="1" stop-color="#5e0505"/></radialGradient>
      ${defBayang('mvSh', 0, fs * 0.05, fs * 0.05, '#3d0000', 0.8)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#mvBg)"/>
    ${sinar}
    ${titik}
    <rect x="70" y="${P.y1 - fs * 1.02}" width="${W - 140}" height="5" fill="#ffffff" opacity="0.85"/>
    <rect x="70" y="${P.yBawah + fs * 0.34}" width="${W - 140}" height="5" fill="#ffffff" opacity="0.85"/>
    <g filter="url(#mvSh)">${isi('fill="#ffffff" stroke="#6d0000" stroke-width="' + (fs * 0.018).toFixed(1) + '" letter-spacing="' + (fs * 0.05).toFixed(1) + '"')}</g>`;
  },

  /* 14) AVENGER — teks 3D emas-merah dengan cincin perisai (3D Avengers) */
  avenger: async (teks, W, H) => {
    const TX = String(teks || '').toUpperCase();
    const TL = await tataLetak(TX, { font: FL, maxW: W - 260, maxH: 195, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const n = Math.max(9, Math.round(fs * 0.1));
    const dx = 1.5, dy = 1.5, ox = -(n * dx) / 2, oy = -(n * dy) / 2;
    let lapis = '';
    for (let i = n; i >= 1; i--) {
      lapis += tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + ox + i * dx, P.y1 + oy + i * dy, `fill="${campur('#3a0505', '#b91c1c', 1 - i / n)}"`);
    }
    const cx = W / 2, cy = H / 2;
    return `<defs>
      <radialGradient id="avBg" cx="0.5" cy="0.45" r="0.85"><stop offset="0" stop-color="#12264d"/><stop offset="1" stop-color="#02040c"/></radialGradient>
      <linearGradient id="avT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c9"/><stop offset="0.5" stop-color="#ffd166"/><stop offset="1" stop-color="#ff9d00"/></linearGradient>
      ${defGlow('avG', 10)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#avBg)"/>
    <g filter="url(#avG)" opacity="0.85">
      <circle cx="${cx}" cy="${cy}" r="178" fill="none" stroke="#ffd166" stroke-width="11"/>
      <circle cx="${cx}" cy="${cy}" r="158" fill="none" stroke="#e23636" stroke-width="5"/>
    </g>
    <circle cx="${cx}" cy="${cy}" r="178" fill="none" stroke="#ffe9a8" stroke-width="7"/>
    <circle cx="${cx}" cy="${cy}" r="158" fill="none" stroke="#ff6b6b" stroke-width="3"/>
    <polygon points="${cx},${cy - 208} ${cx + 14},${cy - 178} ${cx - 14},${cy - 178}" fill="#ffd166"/>
    ${lapis}
    ${tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + ox + n * dx, P.y1 + oy + n * dy, 'fill="url(#avT)" stroke="#3a0606" stroke-width="' + (fs * 0.024).toFixed(1) + '" stroke-linejoin="round"')}
    ${tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + ox + n * dx, P.y1 + oy + n * dy, 'fill="none" stroke="#fffbe0" stroke-width="' + (fs * 0.008).toFixed(1) + '" opacity="0.65"')}`;
  },

  /* 15) NARUTO — teks oranye bergaris putih + spiral uzumaki (logo Naruto) */
  naruto: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FG, maxW: W - 210, maxH: 210, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    let spiral = '';
    for (let a = 0; a <= Math.PI * 7; a += 0.22) {
      const r = 10 + a * 24;
      const x = W / 2 + r * Math.cos(a), y = H / 2 + r * Math.sin(a) * 0.82;
      spiral += (spiral ? ' L ' : 'M ') + x.toFixed(0) + ' ' + y.toFixed(0);
    }
    const isi = (atr) => tulisBaris(TL.baris, FG, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <radialGradient id="nrBg" cx="0.5" cy="0.5" r="0.85"><stop offset="0" stop-color="#41160a"/><stop offset="1" stop-color="#120401"/></radialGradient>
      <linearGradient id="nrT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset="0.45" stop-color="#ffb020"/><stop offset="1" stop-color="#ff7a00"/></linearGradient>
      ${defGlow('nrG', fs * 0.2)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#nrBg)"/>
    <path d="${spiral}" fill="none" stroke="#ff8a00" stroke-width="16" opacity="0.14" stroke-linecap="round"/>
    <ellipse cx="${W / 2}" cy="${H / 2}" rx="${W * 0.3}" ry="${H * 0.26}" fill="#ff6a00" opacity="0.3" filter="url(#nrG)"/>
    <g paint-order="stroke">
      ${isi('fill="url(#nrT)" stroke="#6b2400" stroke-width="' + (fs * 0.17).toFixed(1) + '" stroke-linejoin="round"')}
      ${isi('fill="url(#nrT)" stroke="#ffffff" stroke-width="' + (fs * 0.07).toFixed(1) + '" stroke-linejoin="round"')}
    </g>`;
  },

  /* 16) BLACKPINK — teks pink menyala + mahkota kecil + garis detak */
  blackpink: async (teks, W, H) => {
    const TX = String(teks || '').toUpperCase();
    const TL = await tataLetak(TX, { font: FL, maxW: W - 180, maxH: 200, maxBaris: 2 });
    const P = posisi(TL, H / 2 + 14);
    const fs = TL.fs;
    const R = pengacak(1212 + TX.length);
    let hias = '';
    for (let i = 0; i < 12; i++) {
      const x = 24 + R() * (W - 48), y = 24 + R() * (H - 48), s = 6 + R() * 9;
      if (i % 3 === 0) hias += hati(x, y, s * 1.4, '#ff2d95', 0.65);
      else hias += bintang4(x, y, s, i % 2 ? '#ff7ab8' : '#ffffff', 0.6);
    }
    const yD = P.yBawah + fs * 0.42;
    const detak = `M 40 ${yD} H ${W / 2 - 90} l 16 -26 l 14 52 l 16 -38 l 12 12 H ${W - 40}`;
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    /* mahkota di atas baris pertama */
    const cx = W / 2, ty = P.y1 - fs * 0.78, cw = Math.min(fs * 1.1, 120);
    const mahkota = `<g transform="translate(${cx} ${ty})"><path d="M ${-cw / 2} 18 L ${-cw / 2 - 8} -18 L ${-cw / 4} 2 L 0 -26 L ${cw / 4} 2 L ${cw / 2 + 8} -18 L ${cw / 2} 18 Z" fill="#ffd166" stroke="#ff9d00" stroke-width="3" stroke-linejoin="round"/><circle cx="${-cw / 2 - 8}" cy="-20" r="5" fill="#ffd166"/><circle cx="0" cy="-28" r="5" fill="#ffd166"/><circle cx="${cw / 2 + 8}" cy="-20" r="5" fill="#ffd166"/></g>`;
    return `<defs>
      <radialGradient id="bpBg" cx="0.5" cy="0.46" r="0.85"><stop offset="0" stop-color="#2a0618"/><stop offset="1" stop-color="#08010a"/></radialGradient>
      <linearGradient id="bpT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb3d4"/><stop offset="0.55" stop-color="#ff2d95"/><stop offset="1" stop-color="#c4006b"/></linearGradient>
      ${defGlow('bpG', fs * 0.22)}${defNyala('bpN', fs * 0.035, fs * 0.13)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bpBg)"/>
    ${hias}
    <path d="${detak}" fill="none" stroke="#ff2d95" stroke-width="3" opacity="0.4" stroke-linejoin="round"/>
    <ellipse cx="${W / 2}" cy="${H / 2}" rx="${W * 0.33}" ry="${H * 0.24}" fill="#ff2d95" opacity="0.35" filter="url(#bpG)"/>
    ${mahkota}
    <g filter="url(#bpN)">${isi('fill="#ff2d95"')}</g>
    ${isi('fill="url(#bpT)" stroke="#ffe1ef" stroke-width="' + (fs * 0.02).toFixed(1) + '" stroke-linejoin="round"')}`;
  },

  /* 17) JOKER — teks hijau miring penuh coretan (graffiti toxic) */
  joker: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 230, maxH: 205, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const R = pengacak(8080 + String(teks).length);
    let coret = '';
    for (let i = 0; i < 11; i++) {
      const x = W / 2 + (R() - 0.5) * W * 0.6, y = H / 2 + (R() - 0.5) * 170;
      const p = 40 + R() * 130, m = (R() - 0.5) * 50;
      coret += `<line x1="${(x - p / 2).toFixed(0)}" y1="${(y + m).toFixed(0)}" x2="${(x + p / 2).toFixed(0)}" y2="${(y - m).toFixed(0)}" stroke="#03170a" stroke-width="${(2 + R() * 4).toFixed(1)}" opacity="0.75"/>`;
    }
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <radialGradient id="jkBg" cx="0.5" cy="0.5" r="0.85"><stop offset="0" stop-color="#0e2c16"/><stop offset="1" stop-color="#020603"/></radialGradient>
      <linearGradient id="jkT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8ff8a"/><stop offset="0.5" stop-color="#4ade4a"/><stop offset="1" stop-color="#0f7a1f"/></linearGradient>
      ${defGlow('jkG', fs * 0.24)}${defNyala('jkN', fs * 0.03, fs * 0.12)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#jkBg)"/>
    <ellipse cx="${W * 0.35}" cy="${H * 0.35}" rx="${W * 0.25}" ry="${H * 0.2}" fill="#1e4a14" opacity="0.6" filter="url(#jkG)"/>
    <ellipse cx="${W * 0.68}" cy="${H * 0.68}" rx="${W * 0.25}" ry="${H * 0.2}" fill="#173d10" opacity="0.6" filter="url(#jkG)"/>
    <g transform="translate(${W / 2} ${H / 2}) skewX(-8) translate(${-W / 2} ${-H / 2})">
      <g filter="url(#jkN)" opacity="0.6">${isi('fill="#3fae2f"')}</g>
      ${isi('fill="url(#jkT)" stroke="#04270a" stroke-width="' + (fs * 0.035).toFixed(1) + '" stroke-linejoin="round"')}
      <g transform="translate(${W / 2} ${H / 2}) skewX(8) translate(${-W / 2} ${-H / 2})">${coret}</g>
    </g>`;
  },

  /* 18) TRANSFORMER — logam biru 3D + bingkai HUD (gaya robot) */
  transformer: async (teks, W, H) => {
    const TX = String(teks || '').toUpperCase();
    const TL = await tataLetak(TX, { font: FL, maxW: W - 230, maxH: 190, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const n = Math.max(10, Math.round(fs * 0.11));
    const dx = 1.5, dy = 1.5, ox = -(n * dx) / 2, oy = -(n * dy) / 2;
    let lapis = '';
    for (let i = n; i >= 1; i--) lapis += tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + ox + i * dx, P.y1 + oy + i * dy, `fill="${campur('#081a30', '#2f6fc4', 1 - i / n)}"`);
    const lebar = Math.max(...TL.baris.map((b, i) => TL.lebar[i] || b.length * fs * 0.62));
    const kiri = W / 2 - lebar / 2 - 40, kanan = W / 2 + lebar / 2 + 40;
    const atas = P.y1 - fs * 0.95, bawah = P.yBawah + fs * 0.32;
    const sudut = (x, y, sx, sy) => `<path d="M ${x + sx * 26} ${y} H ${x} V ${y + sy * 26}" fill="none" stroke="#4ea8ff" stroke-width="5"/><rect x="${x - 4}" y="${y - 4}" width="12" height="12" fill="#ff4d4d"/>`;
    let grid = '';
    for (let x = 40; x < W; x += 60) grid += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#4ea8ff" stroke-width="1" opacity="0.07"/>`;
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <linearGradient id="trBg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0c1626"/><stop offset="1" stop-color="#03060c"/></linearGradient>
      <linearGradient id="trT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0f7ff"/><stop offset="0.48" stop-color="#9cc8ff"/><stop offset="1" stop-color="#3f8de0"/></linearGradient>
      ${defGlow('trG', fs * 0.18)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#trBg)"/>${grid}
    <polygon points="0,0 ${W * 0.32},0 0,${H * 0.5}" fill="#4ea8ff" opacity="0.06"/>
    <polygon points="${W},${H} ${W * 0.68},${H} ${W},${H * 0.5}" fill="#ff4d4d" opacity="0.05"/>
    <g filter="url(#trG)" opacity="0.5">${isi('fill="#2f6fc4"')}</g>
    ${lapis}
    ${tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + ox + n * dx, P.y1 + oy + n * dy, 'fill="url(#trT)" stroke="#0b1b33" stroke-width="' + (fs * 0.022).toFixed(1) + '" stroke-linejoin="round"')}
    ${sudut(kiri, atas, 1, 1)}${sudut(kanan, atas, -1, 1)}${sudut(kiri, bawah, 1, -1)}${sudut(kanan, bawah, -1, -1)}`;
  },

  /* 19) MULTICOLOR — tiap huruf beda warna + garis putih (stiker pelangi) */
  multicolor: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 160, maxH: 225, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const pal = ['#ff3b5c', '#ff8a00', '#ffe600', '#35d07f', '#38bdf8', '#a78bfa', '#ff5fd2'];
    let idx = 0;
    let isi = '';
    TL.baris.forEach((b, i) => {
      let tsp = '';
      for (const ch of b) {
        if (ch === ' ') { tsp += ' '; idx++; continue; }
        tsp += `<tspan fill="${pal[idx % pal.length]}">${esc(ch)}</tspan>`; idx++;
      }
      isi += `<text x="${W / 2}" y="${(P.y1 + i * P.lh).toFixed(1)}" text-anchor="middle" font-family="${FL}" font-weight="bold" font-size="${fs.toFixed(1)}" stroke="#ffffff" stroke-width="${(fs * 0.1).toFixed(1)}" paint-order="stroke" stroke-linejoin="round" fill="#111">${tsp}</text>`;
    });
    return `<defs>
      <radialGradient id="mcBg" cx="0.5" cy="0.45" r="0.85"><stop offset="0" stop-color="#1c1c2e"/><stop offset="1" stop-color="#08080f"/></radialGradient>
      ${defBayang('mcS', 0, fs * 0.05, fs * 0.04, '#000000', 0.9)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#mcBg)"/>
    <g filter="url(#mcS)">${isi}</g>`;
  },

  /* 20) SLICE — teks dipotong pita diagonal bergeser (glitch slice) */
  slice: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 180, maxH: 220, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const R = pengacak(313 + String(teks).length);
    const atas = P.y1 - fs * 0.92, tinggiBlok = (TL.baris.length - 1) * P.lh + fs * 1.16;
    const isi = (atr, dx = 0) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + dx, P.y1, atr);
    let pita = '', defs = '';
    for (let i = 0; i < 3; i++) {
      const r0 = 0.14 + i * 0.28 + R() * 0.08;
      const y0 = atas + r0 * tinggiBlok, hh = tinggiBlok * (0.08 + R() * 0.07);
      const miring = (R() - 0.5) * 26;
      defs += `<clipPath id="sl${i}"><polygon points="0,${(y0 + miring).toFixed(1)} ${W},${(y0 - miring).toFixed(1)} ${W},${(y0 + hh - miring).toFixed(1)} 0,${(y0 + hh + miring).toFixed(1)}"/></clipPath>`;
      const geser = (i % 2 ? 1 : -1) * (fs * (0.12 + R() * 0.12));
      const warna = ['#00fff2', '#ff0055', '#ffffff'][i];
      pita += `<g clip-path="url(#sl${i})">${isi(`fill="${warna}"`, geser)}</g>`;
    }
    return `<defs>
      <radialGradient id="scBg" cx="0.5" cy="0.5" r="0.85"><stop offset="0" stop-color="#1b1b22"/><stop offset="1" stop-color="#0a0a0e"/></radialGradient>
      ${defs}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#scBg)"/>
    ${isi('fill="#00fff2" opacity="0.8"', -fs * 0.045)}
    ${isi('fill="#ff0055" opacity="0.8"', fs * 0.045)}
    ${isi('fill="#ffffff"')}
    ${pita}`;
  },

  /* 21) PAPERCUT — teks potongan kertas berlapis dengan bayangan */
  papercut: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 250, maxH: 190, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    const lapis = (w, h, rot, fill, id) =>
      `<g transform="rotate(${rot} ${W / 2} ${H / 2})" filter="url(#pcS${id})"><rect x="${(W - w) / 2}" y="${(H - h) / 2}" width="${w}" height="${h}" rx="18" fill="${fill}"/></g>`;
    let lubang = '';
    const R = pengacak(262 + String(teks).length);
    for (let i = 0; i < 7; i++) {
      const s = 9 + R() * 12;
      const x = W / 2 + (i - 3) * 92 + (R() - 0.5) * 20;
      lubang += `<polygon points="${x},${H / 2 - 104} ${x + s},${H / 2 - 104 + s * 1.4} ${x - s},${H / 2 - 104 + s * 1.4}" fill="#e7dfd0"/>`;
    }
    return `<defs>
      ${defBayang('pcS1', 0, 8, 10, '#000000', 0.3)}${defBayang('pcS2', 0, 7, 8, '#000000', 0.28)}${defBayang('pcS3', 0, 6, 7, '#000000', 0.25)}
    </defs>
    <rect width="${W}" height="${H}" fill="#e7dfd0"/>
    ${lapis(W - 190, H - 180, -3.4, '#c7bda6', '1')}
    ${lapis(W - 160, H - 150, 2.0, '#f7f2e6', '2')}
    ${lapis(W - 132, H - 122, 0, '#fffdf7', '3')}
    <rect x="${(W - (W - 132)) / 2 + 16}" y="${(H - (H - 122)) / 2 + 16}" width="${W - 164}" height="${H - 154}" rx="10" fill="none" stroke="#c3b9a2" stroke-width="2" stroke-dasharray="7 7"/>
    ${lubang}
    ${isi('fill="#20242c"')}
    ${isi('fill="none" stroke="#ffffff" stroke-width="1" opacity="0.6" transform="translate(0 2)"')}`;
  },

  /* 22) BREAKWALL — teks menembus dinding beton yang retak */
  breakwall: async (teks, W, H) => {
    const TX = String(teks || '').toUpperCase();
    const TL = await tataLetak(TX, { font: FL, maxW: W - 220, maxH: 200, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const R = pengacak(999 + TX.length);
    const cx = W / 2, cy = H / 2;
    let bata = '';
    for (let r = 0; r < 11; r++) {
      bata += `<line x1="0" y1="${r * 46}" x2="${W}" y2="${r * 46}" stroke="#000000" stroke-width="2.5" opacity="0.35"/>`;
      for (let c = 0; c < 8; c++) {
        const x = c * 104 + (r % 2) * 52;
        bata += `<line x1="${x}" y1="${r * 46}" x2="${x}" y2="${r * 46 + 46}" stroke="#000000" stroke-width="2.5" opacity="0.3"/>`;
      }
    }
    let retak = '';
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 + R() * 0.4;
      let x = cx, y = cy, d = `M ${x.toFixed(0)} ${y.toFixed(0)}`;
      const seg = 4 + Math.floor(R() * 3);
      for (let s = 0; s < seg; s++) {
        const lang = (70 + R() * 90) * (s + 1) * 0.55;
        const ja = a + (R() - 0.5) * 0.7;
        x = cx + Math.cos(ja) * lang; y = (cy + Math.sin(ja) * lang * 0.72);
        d += ` L ${x.toFixed(0)} ${y.toFixed(0)}`;
      }
      retak += `<path d="${d}" fill="none" stroke="#0a0a0c" stroke-width="${(3 + R() * 4).toFixed(1)}" opacity="0.9" stroke-linejoin="round"/>`;
      retak += `<path d="${d}" fill="none" stroke="#6b7280" stroke-width="1.2" opacity="0.5" transform="translate(1.5 1.5)"/>`;
    }
    let serpih = '';
    for (let i = 0; i < 8; i++) {
      const a = R() * Math.PI * 2, rr = 150 + R() * 120;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.7, s = 8 + R() * 16;
      serpih += `<polygon points="${x.toFixed(0)},${(y - s).toFixed(0)} ${(x + s).toFixed(0)},${(y + s * 0.5).toFixed(0)} ${(x - s * 0.8).toFixed(0)},${(y + s * 0.7).toFixed(0)}" fill="#23252b" stroke="#000000" stroke-width="2"/>`;
    }
    const isi = (atr) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2, P.y1, atr);
    return `<defs>
      <linearGradient id="bwBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#33363d"/><stop offset="1" stop-color="#191b20"/></linearGradient>
      ${defBayang('bwS', 4, 6, 4, '#000000', 0.85)}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#bwBg)"/>${bata}
    <ellipse cx="${cx}" cy="${cy}" rx="210" ry="150" fill="#000000" opacity="0.4"/>
    ${retak}${serpih}
    <g filter="url(#bwS)" transform="rotate(-2 ${cx} ${cy})">
      ${isi('fill="#f3f4f6" stroke="#0a0a0c" stroke-width="' + (fs * 0.055).toFixed(1) + '" paint-order="stroke" stroke-linejoin="round"')}
    </g>`;
  },

  /* 23) PORNHUB — wordmark putih + kotak oranye (gaya logo) */
  pornhub: async (teks, W, H) => {
    const kata = String(teks || '').trim().split(/\s+/).filter(Boolean);
    let kiri = '', kanan = '';
    if (kata.length >= 2) { kanan = kata[kata.length - 1]; kiri = kata.slice(0, -1).join(' '); }
    else {
      const t = kata[0] || 'eyanvers';
      if (t.length <= 3) { kiri = t; kanan = ''; }
      else { const cut = Math.max(1, Math.round(t.length * 0.55)); kiri = t.slice(0, cut); kanan = t.slice(cut); }
    }
    const uKiri = kiri ? await ukurTeks(kiri, FL, 100) : { w: 0, h: 74 };
    const uKanan = kanan ? await ukurTeks(kanan, FL, 100) : { w: 0, h: 74 };
    const hK = Math.max(74, uKanan.h, uKiri.h);
    const pad = 16;
    const celah = kanan && kiri ? 26 : 0;
    const total = uKiri.w + celah + (kanan ? uKanan.w + pad * 2 : 0);
    const fs = ((W - 160) / Math.max(1, total)) * 100;
    const skala = fs / 100;
    const wKiri = uKiri.w * skala, wKanan = uKanan.w * skala;
    const bx = wKanan + pad * 2 * skala;
    const totalW = wKiri + celah * skala + bx;
    const x0 = (W - totalW) / 2;
    const yb = H / 2 + (hK * skala) / 2;
    const boxH = hK * skala + fs * 0.34;
    const boxY = H / 2 - boxH / 2;
    let g = `<rect width="${W}" height="${H}" fill="#000000"/>`;
    if (kiri) g += `<text x="${x0.toFixed(1)}" y="${yb.toFixed(1)}" font-family="${FL}" font-weight="bold" font-size="${fs.toFixed(1)}" fill="#ffffff" letter-spacing="-1">${esc(kiri)}</text>`;
    if (kanan) {
      g += `<rect x="${(x0 + wKiri + celah * skala).toFixed(1)}" y="${boxY.toFixed(1)}" width="${bx.toFixed(1)}" height="${boxH.toFixed(1)}" rx="${(fs * 0.14).toFixed(1)}" fill="#ff8c00"/>`;
      g += `<text x="${(x0 + wKiri + celah * skala + bx / 2).toFixed(1)}" y="${yb.toFixed(1)}" text-anchor="middle" font-family="${FL}" font-weight="bold" font-size="${fs.toFixed(1)}" fill="#000000" letter-spacing="-1">${esc(kanan)}</text>`;
    }
    return g;
  },

  /* 24) GLITCH — pemisahan warna RGB + pita bergeser + scanline */
  glitch: async (teks, W, H) => {
    const TL = await tataLetak(teks, { font: FL, maxW: W - 180, maxH: 220, maxBaris: 2 });
    const P = posisi(TL, H / 2);
    const fs = TL.fs;
    const R = pengacak(616 + String(teks).length);
    const atas = P.y1 - fs * 0.92, tinggi = (TL.baris.length - 1) * P.lh + fs * 1.16;
    const isi = (atr, dx = 0, dy = 0) => tulisBaris(TL.baris, FL, fs, P.lh, W / 2 + dx, P.y1 + dy, atr);
    const geser = fs * 0.055;
    let pita = '', defs = '', noise = '';
    for (let i = 0; i < 4; i++) {
      const y0 = atas + (0.08 + R() * 0.8) * tinggi, hh = 8 + R() * 22;
      const dx = (R() < 0.5 ? -1 : 1) * (10 + R() * 36);
      defs += `<clipPath id="gl${i}"><rect x="0" y="${y0.toFixed(1)}" width="${W}" height="${hh.toFixed(1)}"/></clipPath>`;
      pita += `<g clip-path="url(#gl${i})"><rect x="0" y="${y0.toFixed(1)}" width="${W}" height="${hh.toFixed(1)}" fill="#0a0410" opacity="0.5"/>${isi('fill="#00fff2" opacity="0.9"', dx - geser)}${isi('fill="#ff0055" opacity="0.9"', dx + geser)}${isi('fill="#ffffff"', dx)}</g>`;
    }
    for (let i = 0; i < 9; i++) {
      const y = R() * H, hh = 1 + R() * 2.5, x = R() * W * 0.5, ww = W * (0.2 + R() * 0.6);
      noise += `<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${ww.toFixed(0)}" height="${hh.toFixed(1)}" fill="#ffffff" opacity="${(0.04 + R() * 0.08).toFixed(2)}"/>`;
    }
    return `<defs>
      <radialGradient id="glBg" cx="0.5" cy="0.5" r="0.85"><stop offset="0" stop-color="#150a22"/><stop offset="1" stop-color="#05010a"/></radialGradient>
      ${defs}
    </defs>
    <rect width="${W}" height="${H}" fill="url(#glBg)"/>
    ${isi('fill="#00fff2" opacity="0.85"', -geser)}
    ${isi('fill="#ff0055" opacity="0.85"', geser)}
    ${isi('fill="#ffffff"')}
    ${pita}${noise}`;
  }
};

async function teksGrafis(teks, gaya = 'neon') {
  const W = 720, H = 480;
  let t = String(teks == null ? '' : teks).replace(/\s+/g, ' ').trim();
  if (!t) t = 'eyanvers';
  const fn = GAYA_RENDER[gaya] || GAYA_RENDER.neon;
  const isi = await fn(t.slice(0, 120), W, H);
  const svg = /^<svg/.test(isi.trim()) ? isi : `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${isi}</svg>`;
  return render(svg, W, H);
}

/* =====================================================================
 * 3) FILTER TEKS (flip/flop/halah/hilih/huluh/heleh/holoh)
 * ===================================================================== */
function filterTeks(teks, jenis) {
  const t = String(teks || '');
  switch (jenis) {
    case 'flip':  return t.split('').reverse().join('');
    case 'flop':  return t.split('').reverse().join('');
    case 'halah': return t.replace(/[aiueo]/g, 'a');
    case 'hilih': return t.replace(/[aiueo]/g, 'i');
    case 'huluh': return t.replace(/[aiueo]/g, 'u');
    case 'heleh': return t.replace(/[aiueo]/g, 'e');
    case 'holoh': return t.replace(/[aiueo]/g, 'o');
    default: return t;
  }
}

/* =====================================================================
 * 4) EFEK GAMBAR 31 FILTER (ImageMagick)
 * ===================================================================== */
const EFEK_GAMBAR = {
  alien:      ['-modulate', '100,160,80', '-fill', '#7f00ff', '-colorize', '35'],
  blackpen:   ['-colorspace', 'Gray', '-threshold', '55%', '-negate'],
  blisa:      ['-modulate', '105,140,95', '-blur', '0x1.5'],
  bmilk:      ['-modulate', '112,70,105', '-brightness-contrast', '8x-5'],
  bmolly:     ['-modulate', '100,145,110', '-modulate', '100,145,110'],
  brick:      ['-colorspace', 'Gray', '-edge', '1', '-negate', '-modulate', '100,0,100'],
  bunny:      ['-modulate', '108,120,100', '-blur', '0x0.8'],
  caricature: ['-liquid-rescale', '90%x90%', '-liquid-rescale', '111%x111%'],
  clown:      ['-modulate', '100,190,100', '-fill', 'red', '-colorize', '18'],
  dupl:       ['-sepia-tone', '75%', '-modulate', '100,130,100'],
  eva:        ['-gamma', '1.4', '-modulate', '100,130,105'],
  fireline:   ['-modulate', '100,170,120', '-fill', '#ff4400', '-colorize', '25'],
  glitch:     ['-separate', '+channel', '-negate', '-combine'],
  gtas:       ['-modulate', '105,150,105', '-paint', '2'],
  hell:       ['-modulate', '100,180,85', '-fill', '#3d0000', '-colorize', '32'],
  ink:        ['-colorspace', 'Gray', '-negate', '-threshold', '65%', '-negate'],
  latte:      ['-sepia-tone', '55%', '-modulate', '100,80,100'],
  letter:     ['-colorspace', 'Gray', '-lat', '10x10+5%', '-negate'],
  messi:      ['-modulate', '100,120,100', '-fill', '#002b5e', '-colorize', '22'],
  pencan:     ['-colorspace', 'Gray', '-sketch', '0x1+0+0', '-negate'],
  pencil:     ['-colorspace', 'Gray', '-sketch', '0x2+120+0'],
  puzzle:     ['-colorspace', 'Gray', '-edge', '2', '-negate'],
  ronaldo:    ['-modulate', '100,120,100', '-fill', '#7a0000', '-colorize', '18'],
  roses:      ['-modulate', '100,140,110', '-fill', '#ff5c8a', '-colorize', '18'],
  scrable:    ['-colorspace', 'Gray', '-threshold', '45%', '-negate'],
  sepia:      ['-sepia-tone', '80%'],
  sketch:     ['-colorspace', 'Gray', '-sketch', '0x1.5+100+0'],
  solorize:   ['-solarize', '55%'],
  splash:     ['-colorspace', 'Gray', '-fill', '#1e90ff', '-colorize', '45'],
  staco:      ['-colorspace', 'Gray', '-contrast-stretch', '8%x8%', '-fill', '#b07a3a', '-colorize', '28'],
  warhol:     ['-modulate', '100,200,100', '-fill', '#ffff00', '-colorize', '30']
};

/* PADANAN SHARP — dipakai bila ImageMagick TIDAK terpasang di server. */
const SHARP_PADAN = {
  alien: s => s.modulate({ saturation: 1.6, brightness: 1.0 }).tint({ r: 127, g: 0, b: 255 }),
  blackpen: s => s.grayscale().threshold(140).negate(),
  blisa: s => s.modulate({ saturation: 1.4 }).blur(1.5),
  bmilk: s => s.modulate({ saturation: 0.7, brightness: 1.12 }),
  bmolly: s => s.modulate({ saturation: 1.45, hue: 350 }),
  brick: s => s.grayscale().convolve({ width: 3, height: 3, kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1] }).negate(),
  bunny: s => s.modulate({ saturation: 1.2 }).blur(0.8),
  caricature: s => s.rotate(2, { background: '#0000' }),
  clown: s => s.modulate({ saturation: 1.9 }).tint({ r: 255, g: 0, b: 0 }),
  dupl: s => s.tint({ r: 190, g: 150, b: 110 }).modulate({ saturation: 1.3 }),
  eva: s => s.gamma(1.4).modulate({ saturation: 1.3 }),
  fireline: s => s.modulate({ saturation: 1.7 }).tint({ r: 255, g: 68, b: 0 }),
  glitch: s => s.rotate(1).modulate({ hue: 300 }),
  gtas: s => s.modulate({ saturation: 1.5 }).blur(0.6),
  hell: s => s.modulate({ saturation: 1.8, brightness: 0.85 }).tint({ r: 61, g: 0, b: 0 }),
  ink: s => s.grayscale().threshold(165).negate(),
  latte: s => s.tint({ r: 200, g: 170, b: 130 }),
  letter: s => s.grayscale().normalise().negate(),
  messi: s => s.modulate({ saturation: 1.2 }).tint({ r: 0, g: 43, b: 94 }),
  pencan: s => s.grayscale().convolve({ width: 3, height: 3, kernel: [-1, -1, -1, -1, 9, -1, -1, -1, -1] }),
  pencil: s => s.grayscale().blur(1).normalise(),
  puzzle: s => s.grayscale().convolve({ width: 3, height: 3, kernel: [-1, -1, -1, -1, 8, -1, -1, -1, -1] }),
  ronaldo: s => s.modulate({ saturation: 1.2 }).tint({ r: 122, g: 0, b: 0 }),
  roses: s => s.modulate({ saturation: 1.4 }).tint({ r: 255, g: 92, b: 138 }),
  scrable: s => s.grayscale().threshold(115).negate(),
  sepia: s => s.tint({ r: 200, g: 160, b: 110 }),
  sketch: s => s.grayscale().blur(1.2).normalise(),
  solorize: s => s.grayscale().negate(),
  splash: s => s.grayscale().tint({ r: 30, g: 144, b: 255 }),
  staco: s => s.grayscale().normalise().tint({ r: 176, g: 122, b: 58 }),
  warhol: s => s.modulate({ saturation: 2 }).tint({ r: 255, g: 255, b: 0 })
};

let ADA_MAGICK = null;
function adaMagick() {
  if (ADA_MAGICK !== null) return ADA_MAGICK;
  try { require('child_process').execFileSync('convert', ['-version'], { timeout: 5000, stdio: 'pipe' }); ADA_MAGICK = true; }
  catch (_) { try { require('child_process').execFileSync('magick', ['-version'], { timeout: 5000, stdio: 'pipe' }); ADA_MAGICK = true; } catch (e) { ADA_MAGICK = false; } }
  return ADA_MAGICK;
}

async function efekGambar(buf, jenis) {
  const e = EFEK_GAMBAR[jenis];
  if (!e) throw new Error('efek tidak dikenal: ' + jenis);
  const inp = tmp('img'), out = tmp('png');
  try {
    if (adaMagick()) {
      fs.writeFileSync(inp, buf);
      try {
        await execFileP('convert', [inp, '-resize', '800x800>', '-auto-orient'].concat(e).concat([out]), { timeout: 90000 });
        const hasil = fs.readFileSync(out);
        if (hasil.length) return hasil;
      } catch (err) {
        if (!SHARP_PADAN[jenis]) throw err;
      }
    }
    const sharpMod = (() => { try { return require('sharp'); } catch (_) { return null; } })();
    if (!sharpMod) throw new Error('ImageMagick & sharp sama-sama tidak tersedia');
    let s = sharpMod(buf).rotate().resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true });
    s = (SHARP_PADAN[jenis] || (x => x))(s);
    return await s.png().toBuffer();
  } finally {
    try { fs.unlinkSync(inp); } catch (_) {}
    try { fs.unlinkSync(out); } catch (_) {}
  }
}

/* =====================================================================
 * 5) KARTU TEXT (untuk .nulis, .menfess, .kodepos, dll) — kertas catatan
 * ===================================================================== */
async function kartuCatatan({ judul = '', teks = '', kaki = '', tema = 'kertas' }) {
  const W = 720;
  const ps = 30;
  const baris = bungkus(teks, W - 120, ps);
  const H = Math.max(420, 150 + baris.length * 44 + 60);
  const pasangan = tema === 'gelap'
    ? { bg: '#0b141a', panel: '#202c33', teks: '#e9edef', garis: '#2a3942' }
    : { bg: '#e8e2d4', panel: '#fffdf7', teks: '#1f2933', garis: '#d6cdb8' };
  let g = `<rect width="${W}" height="${H}" fill="${pasangan.bg}"/>`;
  g += `<rect x="30" y="30" width="${W - 60}" height="${H - 60}" rx="14" fill="${pasangan.panel}"/>`;
  for (let i = 0; i < Math.ceil((H - 120) / 44); i++) {
    g += `<line x1="56" y1="${112 + i * 44}" x2="${W - 56}" y2="${112 + i * 44}" stroke="${pasangan.garis}" stroke-width="1.4"/>`;
  }
  if (judul) g += `<text x="56" y="86" font-family="${FB}" font-weight="bold" font-size="30" fill="${pasangan.teks}">${esc(judul)}</text>`;
  baris.forEach((b, i) => {
    g += `<text x="56" y="${132 + i * 44}" font-family="${F}" font-size="${ps}" fill="${pasangan.teks}">${esc(b)}</text>`;
  });
  if (kaki) g += `<text x="${W - 56}" y="${H - 56}" text-anchor="end" font-family="${F}" font-size="18" fill="${pasangan.garis}">${esc(kaki)}</text>`;
  return render(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${g}</svg>`, W, H);
}

module.exports = {
  brat, BRAT_VARIAN,
  teksGrafis, GAYA_TEKS,
  filterTeks,
  efekGambar, EFEK_GAMBAR,
  kartuCatatan, bungkus, esc, render, adaFont,
  svgKePng, ukurTeks, tataLetak
};
module.exports.adaFont = adaFont;
