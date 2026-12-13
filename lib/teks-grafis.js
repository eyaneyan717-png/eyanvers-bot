'use strict';
/**
 * TEKS GRAFIS & EFEK GAMBAR ala Zireku.
 * Semua digambar lokal: sharp/SVG untuk teks, ImageMagick untuk filter foto.
 * Tidak ada API pihak ketiga -> fitur tetap jalan walau offline.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileP = promisify(execFile);
const sharp = require('sharp');

/* =====================================================================
 * FONT UNTUK STIKER TEKS
 * Dulu font ditulis langsung sebagai 'DejaVu Sans'. Di server yang tidak
 * punya DejaVu, librsvg jatuh ke font apa pun yang ada — kalau TIDAK ADA
 * sama sekali, huruf tidak tergambar dan stiker terlihat rusak.
 *
 * Sekarang: daftar font berlapis + pendeteksian sekali di awal. Bila tidak
 * ada satu pun font ditemukan, perintah memberi tahu pengguna dengan jujur
 * (bukan diam-diam menghasilkan stiker kosong).
 * ===================================================================== */
const F = 'DejaVu Sans, Liberation Sans, Noto Sans, Arial, Helvetica, sans-serif';
const FB = 'DejaVu Sans Bold, Liberation Sans Bold, Noto Sans Bold, Arial Bold, sans-serif';

/* cek sekali apakah sistem punya font (dipakai untuk peringatan jujur) */
let _adaFont = null;
function adaFont() {
  if (_adaFont !== null) return _adaFont;
  try {
    const { execFileSync } = require('child_process');
    const out = execFileSync('sh', ['-c', 'fc-list 2>/dev/null | head -1 || true'], { encoding: 'utf8', timeout: 4000 });
    _adaFont = !!(out && out.trim());
  } catch (_) {
    // fc-list tidak ada: coba cek folder font yang umum
    try {
      const fs = require('fs');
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

/** bungkus teks */
function bungkus(teks, maxPx, ps) {
  const maks = Math.max(6, Math.floor(maxPx / (ps * 0.55)));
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
    .png({ compressionLevel: 9, palette: true, colours: 256 })
    .toBuffer();
}

/* =====================================================================
 * 1) BRAT — teks putih di latar warna, gaya apa adanya (ala Charli XCX)
 * ===================================================================== */
const BRAT_VARIAN = {
  brat:       { bg: '#8ace00', fg: '#111111', font: FB, blur: 1.6 },
  brat2:      { bg: '#8ace00', fg: '#111111', font: F,  blur: 0.8 },
  brat3:      { bg: '#8ace00', fg: '#111111', font: FB, blur: 2.4 },
  bratblack:  { bg: '#000000', fg: '#ffffff', font: FB, blur: 1.4 },
  bratwhite:  { bg: '#ffffff', fg: '#111111', font: FB, blur: 1.4 },
  bratgreen:  { bg: '#8ace00', fg: '#0a2f00', font: FB, blur: 1.4 },
  bratpink:   { bg: '#ff4d9d', fg: '#ffffff', font: FB, blur: 1.4 },
  bratanime:  { bg: '#8ace00', fg: '#111111', font: FB, blur: 1.2, hias: 'anime' },
  bratgojo:   { bg: '#0b1b3a', fg: '#9fd8ff', font: FB, blur: 1.2, hias: 'gojo' },
  bratgojo2:  { bg: '#12172c', fg: '#ffffff', font: FB, blur: 1.0, hias: 'gojo' },
  bratgojov:  { bg: '#1a1030', fg: '#c9a7ff', font: FB, blur: 1.6, hias: 'gojo' },
  bratgura:   { bg: '#2a6f97', fg: '#ffffff', font: FB, blur: 1.4, hias: 'anime' },
  bratv4:     { bg: '#8ace00', fg: '#111111', font: FB, blur: 3.0 },
  bratvermail: { bg: '#8ace00', fg: '#111111', font: FB, blur: 1.2, watermark: 'v' }
};

async function brat(teks, varian = 'brat') {
  const V = BRAT_VARIAN[varian] || BRAT_VARIAN.brat;
  const S = 512;
  const ps = 64;
  const baris = bungkus(teks, S - 80, ps);
  const lh = Math.round(ps * 1.18);
  let y0 = S / 2 - (baris.length * lh) / 2 + ps * 0.72;
  let g = `<rect width="${S}" height="${S}" fill="${V.bg}"/>`;
  if (V.hias === 'anime') {
    for (let i = 0; i < 5; i++) g += `<circle cx="${(i * 131) % S}" cy="${(i * 197) % S}" r="${40 + i * 12}" fill="#7a00ff" opacity="0.10"/>`;
  }
  if (V.hias === 'gojo') {
    g += `<circle cx="256" cy="256" r="210" fill="none" stroke="${V.fg}" stroke-width="3" opacity="0.25"/>`;
    g += `<circle cx="256" cy="256" r="150" fill="none" stroke="${V.fg}" stroke-width="2" opacity="0.18"/>`;
  }
  baris.forEach((b, i) => {
    g += `<text x="${S / 2}" y="${y0 + i * lh}" text-anchor="middle" font-family="${V.font}" font-size="${ps}" fill="${V.fg}">${esc(b)}</text>`;
  });
  if (V.watermark) g += `<text x="${S - 24}" y="${S - 18}" text-anchor="end" font-family="${F}" font-size="16" fill="${V.fg}" opacity="0.5">vermail</text>`;
  let buf = await render(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}">${g}</svg>`, S, S);
  if (V.blur) buf = await sharp(buf).blur(V.blur).png({ compressionLevel: 9, palette: true, colours: 256 }).toBuffer();
  return buf;
}

/* =====================================================================
 * 2) TEKS GRAFIS 17 GAYA (neon, glow, blood, matrix, marvel, dll)
 * ===================================================================== */
const GAYA_TEKS = {
  neon:      { bg: '#05010f', c1: '#00f0ff', c2: '#ff00d4', glow: 3 },
  /* tambahan REQ-83: gaya katalog Zireku (3d, logo, gradient, shadow, small, upside, mirror) */
  '3d':      { bg: '#101820', c1: '#ffd166', c2: '#8a5a00', glow: 2, tebal: true },
  logo:      { bg: '#ffffff', c1: '#111111', c2: '#666666', glow: 0, tebal: true },
  gradient:  { bg: '#0a0a1a', c1: '#ff6ec7', c2: '#38bdf8', glow: 2 },
  shadow:    { bg: '#f3f3f3', c1: '#111111', c2: '#111111', glow: 0, tebal: true },
  small:     { bg: '#ffffff', c1: '#222222', c2: '#777777', glow: 0, kecil: true },
  upside:    { bg: '#0b0b0b', c1: '#facc15', c2: '#f472b6', glow: 1, balik: true },
  mirror:    { bg: '#04121a', c1: '#67e8f9', c2: '#a78bfa', glow: 2, cermin: true },
  glow:      { bg: '#000000', c1: '#7cf7c4', c2: '#22d3ee', glow: 2 },
  blood:     { bg: '#170003', c1: '#ff1f3d', c2: '#7a0010', glow: 1, drip: true },
  matrix:    { bg: '#000900', c1: '#00ff41', c2: '#00a028', glow: 1, kode: true },
  magma:     { bg: '#0d0300', c1: '#ffb020', c2: '#ff3d00', glow: 2 },
  marvel:    { bg: '#14060a', c1: '#ff2b3d', c2: '#ffd166', glow: 1, hero: true },
  avenger:   { bg: '#050a18', c1: '#ffffff', c2: '#ffd166', glow: 1, hero: true },
  naruto:    { bg: '#1b0e02', c1: '#ff8a00', c2: '#ffd166', glow: 2 },
  blackpink: { bg: '#1a0410', c1: '#ff5fa2', c2: '#ffd166', glow: 2 },
  joker:     { bg: '#08140a', c1: '#7bff6b', c2: '#1f7a2e', glow: 2 },
  transformer:{ bg: '#05070d', c1: '#4ea8ff', c2: '#ff4d4d', glow: 1, hero: true },
  multicolor:{ bg: '#0a0a12', c1: '#ff5c7a', c2: '#5cc8ff', glow: 2, pelangi: true },
  slice:     { bg: '#101014', c1: '#ffffff', c2: '#ffd166', glow: 0, slice: true },
  papercut:  { bg: '#f3efe6', c1: '#1a1a1a', c2: '#6b6357', glow: 0, kertas: true },
  breakwall: { bg: '#1a1a1a', c1: '#f5f5f5', c2: '#9a9a9a', glow: 0, retak: true },
  pornhub:   { bg: '#000000', c1: '#ffffff', c2: '#ff9900', glow: 0, kotak: true },
  glitch:    { bg: '#06010a', c1: '#00fff2', c2: '#ff0055', glow: 0, glitch: true }
};

async function teksGrafis(teks, gaya = 'neon') {
  const G = GAYA_TEKS[gaya] || GAYA_TEKS.neon;
  const W = 720, H = 480;
  const ps = String(teks).length > 24 ? 46 : String(teks).length > 14 ? 58 : 72;
  const baris = bungkus(teks, W - 90, ps).slice(0, 3);
  const lh = Math.round(ps * 1.2);
  let y0 = H / 2 - (baris.length * lh) / 2 + ps * 0.72;

  let g = `<defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${G.c1}"/><stop offset="1" stop-color="${G.c2}"/></linearGradient></defs>`;
  g += `<rect width="${W}" height="${H}" fill="${G.bg}"/>`;

  if (G.kode) {
    const hrf = '01アイウエオカキクケコサシスセソタチツテトナニヌネノ';
    for (let i = 0; i < 70; i++) {
      const x = (i * 53) % W, y2 = (i * 97) % H;
      g += `<text x="${x}" y="${y2}" font-family="${F}" font-size="14" fill="${G.c1}" opacity="0.25">${hrf[Math.floor(Math.random() * hrf.length)]}</text>`;
    }
  }
  if (G.hero) {
    g += `<circle cx="${W / 2}" cy="${H / 2}" r="180" fill="none" stroke="${G.c2}" stroke-width="3" opacity="0.25"/>`;
  }
  if (G.retak) {
    for (let i = 0; i < 6; i++) {
      const x = 40 + i * 110;
      g += `<path d="M ${x} 0 L ${x + 18} ${H / 2} L ${x - 10} ${H}" stroke="#3a3a3a" stroke-width="2" fill="none"/>`;
    }
  }
  if (G.kertas) {
    for (let i = 0; i < 5; i++) g += `<rect x="${30 + i * 10}" y="${30 + i * 10}" width="${W - 60 - i * 20}" height="${H - 60 - i * 20}" fill="none" stroke="#d9d2c4" stroke-width="2"/>`;
  }

  const isiTeks = (warna, dx = 0, dy = 0, opasitas = 1) => baris.map((b, i) =>
    `<text x="${W / 2 + dx}" y="${y0 + i * lh + dy}" text-anchor="middle" font-family="${FB}" font-size="${ps}" fill="${warna}" opacity="${opasitas}">${esc(b)}</text>`
  ).join('');

  if (G.pelangi) {
    baris.forEach((b, i) => {
      g += `<text x="${W / 2}" y="${y0 + i * lh}" text-anchor="middle" font-family="${FB}" font-size="${ps}" fill="url(#tg)" stroke="${G.c1}" stroke-width="1.2">${esc(b)}</text>`;
    });
  } else if (G.glitch) {
    g += isiTeks(G.c1, -4, 0, 0.75) + isiTeks(G.c2, 4, 0, 0.75) + isiTeks('#ffffff');
  } else if (G.kotak) {
    const kotakW = Math.min(W - 100, Math.max(...baris.map(b => b.length)) * ps * 0.56 + 40);
    g += `<rect x="${(W - kotakW) / 2}" y="${y0 - ps}" width="${kotakW}" height="${baris.length * lh + ps * 0.4}" rx="6" fill="#ff9900"/>`;
    g += isiTeks('#000000');
  } else if (G.glow) {
    for (let s = G.glow; s >= 1; s--) g += isiTeks(G.c1, 0, 0, 0.16);
    g += `<text x="${W / 2}" y="${y0}" text-anchor="middle" font-family="${FB}" font-size="${ps}" fill="${G.c1}" filter="url(#bl)">${esc(baris[0] || '')}</text>`;
    baris.slice(1).forEach((b, i) => {
      g += `<text x="${W / 2}" y="${y0 + (i + 1) * lh}" text-anchor="middle" font-family="${FB}" font-size="${ps}" fill="#ffffff">${esc(b)}</text>`;
    });
    if (baris.length === 1) {
      g = g.replace(`<text x="${W / 2}" y="${y0}" text-anchor="middle" font-family="${FB}" font-size="${ps}" fill="${G.c1}" filter="url(#bl)">${esc(baris[0])}</text>`,
        `<text x="${W / 2}" y="${y0}" text-anchor="middle" font-family="${FB}" font-size="${ps}" fill="${G.c1}">${esc(baris[0])}</text>`);
    }
  } else {
    g += isiTeks('#ffffff');
  }
  if (G.drip) {
    for (let i = 0; i < 5; i++) {
      const x = W / 2 - 120 + i * 60;
      g += `<rect x="${x}" y="${y0 - 10}" width="7" height="${28 + (i * 13) % 45}" rx="3" fill="#8a0012"/>`;
    }
  }
  return render(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${g}</svg>`, W, H);
}

/* =====================================================================
 * 3) FILTER TEKS (flip/flop/halah/hilih/huluh/heleh/holoh)
 * ===================================================================== */
function filterTeks(teks, jenis) {
  const t = String(teks || '');
  switch (jenis) {
    case 'flip':  return t.split('').reverse().join('') === t ? t.split('').join('') : t.split('').reverse().join('');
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
  letter:     ['-colorspace', 'Gray', '-lat', '10x10+5%', '-negate'],  // FIX: -lat wajib berargumen; versi lama error di ImageMagick 7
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

/* PADANAN SHARP — dipakai bila ImageMagick TIDAK terpasang di server.
   Sebelumnya semua 31 efek ini mati total tanpa 'convert'. Sekarang tetap
   keluar gambar (walau hasilnya lebih sederhana), jadi menu tidak bohong. */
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
        if (!SHARP_PADAN[jenis]) throw err;   // tidak ada cadangan -> laporkan jujur
      }
    }
    // cadangan: sharp (tanpa ImageMagick)
    const sharp = (() => { try { return require('sharp'); } catch (_) { return null; } })();
    if (!sharp) throw new Error('ImageMagick & sharp sama-sama tidak tersedia');
    let s = sharp(buf).rotate().resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true });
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
  if (judul) g += `<text x="56" y="86" font-family="${FB}" font-size="30" fill="${pasangan.teks}">${esc(judul)}</text>`;
  baris.forEach((b, i) => {
    g += `<text x="56" y="${132 + i * 44}" font-family="${F}" font-size="${ps}" fill="${pasangan.teks}">${esc(b)}</text>`;
  });
  if (kaki) g += `<text x="${W - 56}" y="${H - 56}" text-anchor="end" font-family="${F}" font-size="18" fill="${pasangan.garis}">${esc(kaki)}</text>`;
  return render(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${g}</svg>`, W, H);
}

module.exports.adaFont = adaFont;
module.exports = {
  brat, BRAT_VARIAN,
  teksGrafis, GAYA_TEKS,
  filterTeks,
  efekGambar, EFEK_GAMBAR,
  kartuCatatan, bungkus, esc, render, adaFont
};
