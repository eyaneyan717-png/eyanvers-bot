'use strict';
/* ================= KARTU GAMBAR (SVG -> PNG) =================
 * Panel WA jadi gambar cantik: gradient gelap ungu-pink (gaya neon).
 * Fallback otomatis ke teks bila ImageMagick tidak tersedia.
 * CATATAN ATURAN: game tetap dimainkan di chat (balas perintah/angka),
 * gambar hanya VISUAL papannya.
 */
const { execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

let magickAda = null;
function cekMagick() {
  if (magickAda !== null) return Promise.resolve(magickAda);
  return new Promise(res => {
    execFile('convert', ['-version'], { timeout: 5000 }, err => { magickAda = !err; res(magickAda); });
  });
}
const WARNA_PEMAIN = ['#ff6b81', '#ffd93d', '#6bcB77', '#4d96ff'];
/** Lingkaran pemain (emoji tidak dirender librsvg -> pakai bentuk) */
function lingkaran(cx, cy, r, warna) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${warna}" stroke="#ffffff" stroke-width="2.5"/>`;
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const POTONG = (s, n) => { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

const W = 720; // lebar kartu
const PAD = 28;

/** Kepala kartu: gradient + judul + subjudul */
function kepala(judul, sub = '', TINGGI = 400) {
  return `
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#141428"/><stop offset="55%" stop-color="#1b1b3a"/><stop offset="100%" stop-color="#241a3d"/>
    </linearGradient>
    <linearGradient id="neon" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#fd79a8"/><stop offset="55%" stop-color="#a29bfe"/><stop offset="100%" stop-color="#74b9ff"/>
    </linearGradient>
    <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#2a2a58"/><stop offset="100%" stop-color="#232348"/>
    </linearGradient>
    <filter id="glow"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  </defs>
  <rect x="0" y="0" width="${W}" height="${TINGGI}" fill="#141428"/>
  <rect x="0" y="0" width="${W}" height="6" fill="url(#neon)"/>
  <rect x="${PAD}" y="26" width="${W - PAD * 2}" height="96" rx="20" fill="url(#card)" stroke="#ffffff18"/>
  <text x="${PAD + 24}" y="70" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="30" font-weight="bold" fill="#fd79a8">${esc(judul)}</text>
  ${sub ? `<text x="${PAD + 24}" y="102" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="17" fill="#9a9ac4">${esc(sub)}</text>` : ''}`;
}

/** Kartu kecil (baris) */
function kartuBaris(y, isi, kanan = '') {
  return `
  <rect x="${PAD}" y="${y}" width="${W - PAD * 2}" height="58" rx="15" fill="url(#card)" stroke="#ffffff12"/>
  <text x="${PAD + 22}" y="${y + 37}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="22" fill="#eef0ff">${esc(isi)}</text>
  ${kanan ? `<text x="${W - PAD - 22}" y="${y + 37}" text-anchor="end" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="20" fill="#8a8ab5">${esc(kanan)}</text>` : ''}`;
}

/** Render SVG string -> PNG buffer (null jika gagal) */
function svgKePng(svg, tinggi) {
  return new Promise(async res => {
    if (!(await cekMagick())) return res(null);
    const tmpIn = path.join(os.tmpdir(), 'kartu-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.svg');
    const tmpOut = tmpIn.replace('.svg', '.png');
    try {
      fs.writeFileSync(tmpIn, svg);
      await new Promise((ok, no) => execFile('convert', ['-density', '120', '-background', 'none', tmpIn, '-resize', W + 'x', tmpOut], { timeout: 20000 }, e => (e ? no(e) : ok())));
      const buf = fs.readFileSync(tmpOut);
      res(buf.length > 1000 ? buf : null);
    } catch (_) { res(null); }
    finally { try { fs.unlinkSync(tmpIn); } catch (_) {} try { fs.unlinkSync(tmpOut); } catch (_) {} }
  });
}

/** ================= KARTU PAPAN CATUR =================
 * f: { board, turn, names, lastMove, check, done, winner }
 */
async function kartuCatur(f) {
  const S = 64, OX = (W - S * 8) / 2, OY = 150;
  let g = '';
  const FILE = 'abcdefgh';
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const terang = (r + c) % 2 === 0;
      g += `<rect x="${OX + c * S}" y="${OY + r * S}" width="${S}" height="${S}" fill="${terang ? '#e9e3ff' : '#5b4b8a'}"/>`;
      g += `<text x="${OX + c * S + S / 2}" y="${OY + r * S + S / 2 + 9}" text-anchor="middle" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="38" fill="${terang ? '#2d2d5e' : '#ffffff'}">${esc(f.board[r * 8 + c] || '')}</text>`;
    }
  }
  for (let i = 0; i < 8; i++) {
    g += `<text x="${OX + i * S + S / 2}" y="${OY + 8 * S + 24}" text-anchor="middle" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="15" fill="#8a8ab5">${FILE[i]}</text>`;
    g += `<text x="${OX - 18}" y="${OY + i * S + S / 2 + 5}" text-anchor="middle" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="15" fill="#8a8ab5">${8 - i}</text>`;
  }
  const yStatus = OY + 8 * S + 52;
  const giliran = f.done ? `🏆 Pemenang: ${f.winner || '-'}` : `🎯 Giliran: ${String(f.turn || '-').replace(/⚪/g, 'Putih ').replace(/⚫/g, 'Hitam ')}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${yStatus + 80}">
    ${kepala('♟️ CHESS EYANVERS', f.check ? '⚠️ SKAK! ' + (f.lastMove || '') : 'Ketik: chess e2e4', yStatus + 80)}
    ${g}
    <rect x="${PAD}" y="${yStatus}" width="${W - PAD * 2}" height="54" rx="14" fill="url(#card)" stroke="#ffffff12"/>
    <text x="${W / 2}" y="${yStatus + 35}" text-anchor="middle" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="20" fill="#eef0ff">${esc(giliran)}</text>
  </svg>`;
  return svgKePng(svg);
}

/** ================= KARTU LUDO =================
 * f: { ring: [{c: colorEmoji, n: posIndex}], players: [{emoji,name,kotak}] , note, turn }
 */
async function kartuLudo(f) {
  const N = 13, S = 48, OX = (W - N * S) / 2, OY = 156;
  let g = '';
  // jalur ring 52 sel dipotong 4 baris x 13 (bentuk papan sederhana)
  for (let i = 0; i < 52; i++) {
    const r = Math.floor(i / N), c = i % N;
    const warna = ['#2d2d5e', '#34345f'][r % 2];
    g += `<rect x="${OX + c * S}" y="${OY + r * S}" width="${S - 3}" height="${S - 3}" rx="9" fill="${warna}" stroke="#ffffff14"/>`;
    const isi = (f.cells && f.cells[i]) || '';
    if (isi) {
      const idxs = String(isi).split(',').map(x => parseInt(x, 10)).filter(n => !isNaN(n));
      idxs.forEach((pi, j) => {
        g += lingkaran(OX + c * S + (S - 3) / 2 + (j - (idxs.length - 1) / 2) * 16, OY + r * S + S / 2, 11, WARNA_PEMAIN[pi % 4]);
      });
    }
    g += `<text x="${OX + c * S + 6}" y="${OY + r * S + 14}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="10" fill="#6c6c99">${i + 1}</text>`;
  }
  let y = OY + 4 * S + 16;
  
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y + 70 + f.players.length * 52}">
    ${kepala('🎲 LUDO EYANVERS', f.note || 'ludo roll • ludo move <1-4>', y + 70 + f.players.length * 52)}
    ${g}
    ${(f.players || []).map((p, i) => `
      <rect x="${PAD}" y="${y + i * 52}" width="${W - PAD * 2}" height="44" rx="12" fill="#2a2a58" stroke="#ffffff12"/>
      ${lingkaran(PAD + 26, y + i * 52 + 22, 10, WARNA_PEMAIN[i % 4])}
      <text x="${PAD + 48}" y="${y + i * 52 + 29}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="19" fill="#eef0ff">${esc(POTONG(p.name, 18))} — ${esc(p.kotak ?? ('kotak ' + p.pos))}</text>`).join('')}
  </svg>`;
  return svgKePng(svg);
}

/** ================= KARTU ULAR TANGGA =================
 * f: { cells: [100], players: [...] }
 */
async function kartuUlar(f) {
  const S = 62, OX = (W - S * 10) / 2, OY = 152;
  let g = '';
  for (let r = 9; r >= 0; r--) {
    for (let c = 0; c < 10; c++) {
      const n = r % 2 === 0 ? r * 10 + c + 1 : r * 10 + (10 - c);
      const idx = (9 - r) * 10 + c;
      const ganjil = (r + c) % 2 === 0;
      g += `<rect x="${OX + c * S}" y="${OY + (9 - r) * S}" width="${S - 2}" height="${S - 2}" rx="10" fill="${ganjil ? '#2d2d5e' : '#26264f'}" stroke="#ffffff10"/>`;
      g += `<text x="${OX + c * S + 5}" y="${OY + (9 - r) * S + 14}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="10" fill="#6c6c99">${n}</text>`;
      const isi = (f.cells && f.cells[idx]) || '';
      if (isi) {
        // isi = daftar indeks pemain dipisah koma
        const idxs = String(isi).split(',').map(x => parseInt(x, 10)).filter(n => !isNaN(n));
        idxs.forEach((pi, j) => {
          g += lingkaran(OX + c * S + (S - 2) / 2 + (j - (idxs.length - 1) / 2) * 16, OY + (9 - r) * S + S / 2, 11, WARNA_PEMAIN[pi % 4]);
        });
      }
    }
  }
  let y = OY + 10 * S + 14;
  
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y + 60 + f.players.length * 52}">
    ${kepala('🐍🪜 ULAR TANGGA', f.note || 'ut roll • ut pow rocket', y + 60 + f.players.length * 52)}
    ${g}
    ${(f.players || []).map((pl, i) => `
      <rect x="${PAD}" y="${y + i * 52}" width="${W - PAD * 2}" height="44" rx="12" fill="#2a2a58" stroke="#ffffff12"/>
      ${lingkaran(PAD + 26, y + i * 52 + 22, 10, WARNA_PEMAIN[i % 4])}
      <text x="${PAD + 48}" y="${y + i * 52 + 29}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="19" fill="#eef0ff">${esc(POTONG(pl.name, 18))} — ${esc(pl.kotak ?? ('kotak ' + pl.pos))}</text>`).join('')}
  </svg>`;
  return svgKePng(svg);
}

/** ================= KARTU TANGAN (UNO / Blackjack / Hi-Lo) =================
 * f = { judul, sub, kartu: [{teks, warna:'#e74c3c', label, aktif}], kaki }
 * Tampilan ala HTML panel: kartu permainan digambar sebagai kartu visual.
 */
async function kartuTangan(f) {
  const W2 = 720, PAD2 = 26;
  const kartu = f.kartu || [];
  const perBaris = 5;
  const cw = 118, chh = 166, gap = 14;
  const baris = Math.ceil(kartu.length / perBaris);
  const tinggiKartu = baris * (chh + gap);
  const H2 = 150 + tinggiKartu + (f.kaki ? 90 : 30);

  let g = '';
  kartu.forEach((c, i) => {
    const b = Math.floor(i / perBaris), k = i % perBaris;
    const x = PAD2 + k * (cw + gap);
    const y = 150 + b * (chh + gap);
    const aktif = c.aktif !== false;
    g += `<rect x="${x}" y="${y}" width="${cw}" height="${chh}" rx="14" fill="${aktif ? (c.warna || '#3a3a6e') : '#26263f'}" stroke="${aktif ? '#ffffff30' : '#ffffff10'}" stroke-width="2"/>`;
    g += `<rect x="${x}" y="${y}" width="${cw}" height="8" rx="4" fill="${aktif ? '#ffffff40' : '#ffffff10'}"/>`;
    g += `<text x="${x + cw / 2}" y="${y + chh / 2 + 8}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="30" fill="${aktif ? '#ffffff' : '#8a8ab0'}">${esc(String(c.teks || '').slice(0, 4))}</text>`;
    if (c.label) g += `<text x="${x + cw / 2}" y="${y + chh - 16}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" fill="#ffffffb0">${esc(c.label)}</text>`;
    if (c.nomor) g += `<circle cx="${x + cw - 18}" cy="${y + 22}" r="12" fill="#0d0d20"/>` + `<text x="${x + cw - 18}" y="${y + 27}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="14" font-weight="bold" fill="#ffd93d">${esc(String(c.nomor))}</text>`;
  });

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W2}" height="${H2}">
    ${kepala(f.judul || 'KARTU', f.sub || '', H2)}
    ${g}
    ${f.kaki ? `<text x="${PAD2}" y="${H2 - 40}" font-family="DejaVu Sans, sans-serif" font-size="17" fill="#eef0ff">${esc(f.kaki)}</text>` : ''}
  </svg>`;
  return svgKePng(svg);
}

/** ================= KARTU MENU / DAFTAR =================
 * kartuDaftar({ judul, sub, items: [{emoji, teks, kanan}], kaki })
 */
async function kartuDaftar(f) {
  const items = (f.items || []).slice(0, 12);
  let y = 150;
  let g = '';
  for (const it of items) {
    g += kartuBaris(y, `${it.emoji || ''} ${POTONG(it.teks, 40)}`.trim(), it.kanan || '');
    y += 66;
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y + (f.kaki ? 60 : 24)}">
    ${kepala(f.judul || 'EYANVERS', f.sub || '', y + (f.kaki ? 60 : 24))}
    ${g}
    ${f.kaki ? `<text x="${PAD + 6}" y="${y + 36}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="17" fill="#8a8ab5">${esc(POTONG(f.kaki, 70))}</text>` : ''}
  </svg>`;
  return svgKePng(svg);
}

module.exports = { kartuCatur, kartuLudo, kartuUlar, kartuDaftar, kartuTangan, cekMagick };
