'use strict';
/**
 * PAPAN CATUR BERGAMBAR (bukan huruf lagi).
 *
 * renderBoard() lama menghasilkan "RNBQKBNR" — tidak terbaca & jelek.
 * Fungsi ini membuat GAMBAR PNG papan catur memakai librsvg (sharp):
 *   - kotak terang/gelap, koordinat a-h / 1-8
 *   - bidak memakai simbol Unicode catur asli (♔♕♖♗♘♙ / ♚♛♜♝♞♟)
 *   - sorotan langkah terakhir (hijau) & raja yang diskak (merah)
 */
const fs = require('fs');
const path = require('path');

const BIDAK = {
  wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
  bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
};

function svgPapan(boardArr, { flip = false, langkah = null, skak = null, judul = '' } = {}) {
  const SEL = 76;              // ukuran satu kotak
  const PAD = 34;              // margin untuk koordinat
  const W = SEL * 8 + PAD * 2;
  const H = SEL * 8 + PAD * 2 + (judul ? 46 : 0);
  const TERANG = '#eadfc8', GELAP = '#8b6b45';
  const SOROT = '#8fd18f';     // langkah terakhir
  const SKAK = '#d9534f';      // raja diskak

  let g = '';
  // latar + judul
  g += `<rect x="0" y="0" width="${W}" height="${H}" rx="20" fill="#1b1b2e"/>`;
  if (judul) {
    g += `<text x="${W / 2}" y="32" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="21" font-weight="bold" fill="#e8e8ff">${esc(judul)}</text>`;
  }
  const oy = judul ? 46 : 0;

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      // boardArr[0] = a8 (kiri-atas). Tanpa flip: baris r -> layar dari atas.
      const idx = r * 8 + f;
      const dr = flip ? 7 - r : r;
      const df = flip ? 7 - f : f;
      const x = PAD + df * SEL;
      const y = PAD + oy + dr * SEL;
      const terang = (r + f) % 2 === 0;
      let warna = terang ? TERANG : GELAP;
      if (langkah && (idx === langkah.dari || idx === langkah.ke)) warna = SOROT;
      if (skak === idx) warna = SKAK;
      g += `<rect x="${x}" y="${y}" width="${SEL}" height="${SEL}" fill="${warna}"/>`;
      // bidak
      const p = boardArr[idx];
      if (p) g += gambarBidak(p, x, y, SEL);
    }
  }
  // koordinat
  for (let i = 0; i < 8; i++) {
    const kolom = flip ? String.fromCharCode(104 - i) : String.fromCharCode(97 + i);
    const baris = flip ? String(i + 1) : String(8 - i);
    g += `<text x="${PAD + i * SEL + SEL / 2}" y="${PAD + oy + SEL * 8 + 24}" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="16" fill="#9a9ac4">${kolom}</text>`;
    g += `<text x="${PAD - 14}" y="${PAD + oy + i * SEL + SEL / 2 + 6}" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-size="16" fill="#9a9ac4">${baris}</text>`;
  }
  // bingkai
  g += `<rect x="${PAD - 2}" y="${PAD + oy - 2}" width="${SEL * 8 + 4}" height="${SEL * 8 + 4}" fill="none" stroke="#6c6c9c" stroke-width="2" rx="6"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${g}</svg>`;
}

/**
 * BIDAK DIGAMBAR SEBAGAI BENTUK SVG — font di server tidak punya glif catur (♔♕…),
 * sehingga <text> tampil kosong. Bentuk di bawah selalu tampil di mana pun.
 * Semua koordinat 0..100 lalu diskalakan ke sel.
 */
function gambarBidak(p, x, y, S) {
  const putih = p[0] === 'w';
  const jenis = p[1];
  const isi = putih ? '#f8f8ff' : '#1a1a2e';
  const tepi = putih ? '#2b2b40' : '#e8e8ff';
  // path ditulis pada kanvas 0..100; posisi & ukuran diterapkan lewat <g transform>
  const k = S / 100;
  const st = `fill="${isi}" stroke="${tepi}" stroke-width="${2.4 / k}" stroke-linejoin="round" stroke-linecap="round"`;

  const bentuk = {
    P: `<path d="M 50 18 C 58 18 62 26 58 32 C 63 35 64 40 60 43 L 64 60 C 66 66 64 72 58 74 L 42 74 C 36 72 34 66 36 60 L 40 43 C 36 40 37 35 42 32 C 38 26 42 18 50 18 Z" ${st}/><rect x="32" y="74" width="36" height="9" rx="4" ${st}/>`,
    R: `<path d="M 34 22 L 34 34 L 40 34 L 40 28 L 47 28 L 47 34 L 53 34 L 53 28 L 60 28 L 60 34 L 66 34 L 66 22 L 60 22 L 60 28 L 53 28 L 53 22 Z" ${st}/><path d="M 40 34 L 42 52 L 58 52 L 60 34 Z" ${st}/><path d="M 36 52 L 64 52 L 64 62 L 36 62 Z" ${st}/><path d="M 32 62 L 68 62 L 60 72 L 40 72 Z" ${st}/><rect x="28" y="72" width="44" height="10" rx="4" ${st}/>`,
    N: `<path d="M 38 20 C 34 26 36 32 32 38 C 28 44 30 52 38 56 L 36 62 L 64 62 L 62 46 C 60 36 52 30 50 24 C 47 22 42 19 38 20 Z" ${st}/><circle cx="52" cy="30" r="2.5" fill="${tepi}"/><path d="M 36 62 L 64 62 L 60 72 L 40 72 Z" ${st}/><rect x="28" y="72" width="44" height="10" rx="4" ${st}/>`,
    B: `<circle cx="50" cy="24" r="7" ${st}/><path d="M 50 30 C 58 36 64 46 60 56 L 40 56 C 36 46 42 36 50 30 Z" ${st}/><path d="M 50 34 L 50 50" stroke="${tepi}" stroke-width="${1.6 / k}"/><path d="M 36 56 L 64 56 L 62 68 L 38 68 Z" ${st}/><rect x="28" y="72" width="44" height="10" rx="4" ${st}/>`,
    Q: `<circle cx="28" cy="28" r="5" ${st}/><circle cx="72" cy="28" r="5" ${st}/><circle cx="36" cy="20" r="5" ${st}/><circle cx="64" cy="20" r="5" ${st}/><circle cx="50" cy="17" r="5.5" ${st}/><path d="M 28 32 L 36 56 L 64 56 L 72 32 C 64 40 56 40 50 34 C 44 40 36 40 28 32 Z" ${st}/><path d="M 36 56 L 64 56 L 62 68 L 38 68 Z" ${st}/><rect x="28" y="72" width="44" height="10" rx="4" ${st}/>`,
    K: `<path d="M 46 12 L 54 12 L 54 20 L 62 20 L 62 28 L 54 28 L 54 34 L 62 44 C 66 52 62 58 56 60 L 44 60 C 38 58 34 52 38 44 L 46 34 L 46 28 L 38 28 L 38 20 L 46 20 Z" ${st}/><path d="M 40 60 L 60 60 L 62 70 L 38 70 Z" ${st}/><rect x="28" y="72" width="44" height="10" rx="4" ${st}/>`
  };
  const isiBidak = bentuk[jenis] || '';
  if (!isiBidak) return '';
  return `<g transform="translate(${x},${y}) scale(${k})">${isiBidak}</g>`;
}

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** render ke PNG buffer memakai ImageMagick (sama seperti kartu menu) */
async function papanPng(boardArr, opsi = {}) {
  const { execFile } = require('child_process');
  const os = require('os');
  const svg = svgPapan(boardArr, opsi);
  const dasar = path.join(os.tmpdir(), 'catur-' + Date.now() + '-' + Math.floor(Math.random() * 1e6));
  const fSvg = dasar + '.svg';
  const fPng = dasar + '.png';
  try {
    fs.writeFileSync(fSvg, svg);
    await new Promise((resolve, reject) => {
      execFile('convert', ['-background', 'none', fSvg, fPng], { timeout: 20000 }, (e) => e ? reject(e) : resolve());
    });
    const buf = fs.readFileSync(fPng);
    return buf.length > 1500 ? buf : null;
  } catch (e) {
    console.warn('[CATUR] render gagal:', e.message.slice(0, 80));
    return null;
  } finally {
    try { fs.unlinkSync(fSvg); } catch (_) {}
    try { fs.unlinkSync(fPng); } catch (_) {}
  }
}

module.exports = { papanPng, svgPapan, BIDAK };
