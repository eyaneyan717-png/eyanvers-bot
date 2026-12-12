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
  const S = 44, OX = (W - 13 * S) / 2, OY = 150;
  let g = '';

  // ===== PAPAN LUDO AL CROSS: markas 4 sudut + jalur cincin =====
  // warna zona tiap sisi (sesuai WARNA_PEMAIN)
  const ZONA = [WARNA_PEMAIN[0], WARNA_PEMAIN[1], WARNA_PEMAIN[2], WARNA_PEMAIN[3]];
  // 4 markas sudut 2x2 kotak sel
  const markas = [
    { x: OX, y: OY },                              // kiri atas  - pemain 0 (merah)
    { x: OX + 9 * S, y: OY },                      // kanan atas - pemain 1 (kuning)
    { x: OX + 9 * S, y: OY + 9 * S },              // kanan bawah- pemain 2 (hijau)
    { x: OX, y: OY + 9 * S }                       // kiri bawah - pemain 3 (biru)
  ];
  markas.forEach((mk, i) => {
    g += `<rect x="${mk.x}" y="${mk.y}" width="${3 * S}" height="${3 * S}" rx="16" fill="${ZONA[i]}" opacity="0.22" stroke="${ZONA[i]}" stroke-width="2.5"/>`;
    // 4 lingkaran tempat pion di markas
    for (let k = 0; k < 4; k++) {
      const px = mk.x + S * (0.8 + (k % 2) * 1.4);
      const py = mk.y + S * (0.8 + Math.floor(k / 2) * 1.4);
      g += `<circle cx="${px}" cy="${py}" r="16" fill="#141428" stroke="${ZONA[i]}" stroke-width="2.5"/>`;
    }
  });

  // jalur cincin: 52 sel mengelilingi papan (grid 13x13, lintasan tengah)
  // urutan posisi sel cincin standar ludo (koordinat kolom,baris 0-12)
  const RING = [];
  // sisi atas kiri->kanan (baris 6), sisi kanan atas->bawah (kolom 8), dst (bentuk cincin)
  const r6 = 6;
  for (let c = 0; c <= 5; c++) RING.push([c, r6]);          // 0-5 atas kiri
  for (let r2 = 5; r2 >= 0; r2--) RING.push([6, r2]);       // 6-11 naik kiri-atas
  for (let c = 7; c <= 12; c++) RING.push([c, 0]);          // 12-18 atas kanan
  for (let r2 = 1; r2 <= 5; r2++) RING.push([12, r2]);      // 19-23 turun kanan atas
  for (let c = 12; c >= 7; c--) RING.push([c, 6]);          // 24-29 kanan
  for (let r2 = 7; r2 <= 12; r2++) RING.push([6, r2]);      // 30-35 turun tengah kanan
  for (let c = 5; c >= 0; c--) RING.push([c, 12]);          // 36-41 bawah
  for (let r2 = 12; r2 >= 7; r2--) RING.push([0, r2]);      // 42-47 naik kiri bawah
  // sisanya penuhi 52
  while (RING.length < 52) RING.push([RING[RING.length - 1][0] + 1, 6]);

  // kotak tengah (rumah / finish)
  g += `<rect x="${OX + 6 * S}" y="${OY + 6 * S}" width="${S}" height="${S}" rx="10" fill="#2a2a58" stroke="#fd79a8" stroke-width="2"/>`;
  g += `<text x="${OX + 6 * S + S / 2}" y="${OY + 6 * S + S / 2 + 5}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="16" fill="#fd79a8">🏁</text>`.replace('🏁', 'FIN');

  RING.forEach(([c, r], i) => {
    const warnaZona = ZONA[Math.floor(i / 13) % 4];
    const isKotak = i % 13 === 0;
    g += `<rect x="${OX + c * S + 2}" y="${OY + r * S + 2}" width="${S - 4}" height="${S - 4}" rx="8" fill="${isKotak ? warnaZona : '#2d2d5e'}" opacity="${isKotak ? 0.85 : 1}" stroke="#ffffff14"/>`;
    g += `<text x="${OX + c * S + 5}" y="${OY + r * S + 13}" font-family="DejaVu Sans, sans-serif" font-size="9" fill="${isKotak ? '#141428' : '#6c6c99'}">${i + 1}</text>`;
    const isi = (f.cells && f.cells[i]) || '';
    if (isi) {
      const idxs = String(isi).split(',').map(x => parseInt(x, 10)).filter(n => !isNaN(n));
      idxs.forEach((pi, j) => {
        g += lingkaran(OX + c * S + S / 2 + (j - (idxs.length - 1) / 2) * 15, OY + r * S + S / 2, 10, WARNA_PEMAIN[pi % 4]);
      });
    }
  });

  let y = OY + 13 * S + 18;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${y + 60 + f.players.length * 52}">
    ${kepala('LUDO EYANVERS', f.note || 'ludo roll • ludo move <1-4> • ludo pow', y + 60 + f.players.length * 52)}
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
  // ===== GAMBAR ULAR & TANGGA di papan (bukan grid kosong) =====
  const pusat = (n) => {
    const r = Math.floor((n - 1) / 10), c = (n - 1) % 10;
    const idxC = r % 2 === 0 ? c : 9 - c; // posisi kolom zigzag
    return { x: OX + idxC * S + (S - 2) / 2, y: OY + (9 - r) * S + (S - 2) / 2 };
  };
  const SNAKES2 = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };
  const LADDERS2 = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };
  for (const [dari, ke] of Object.entries(LADDERS2)) {
    const a = pusat(+dari), b = pusat(+ke);
    // tangga: dua garis sejajar + anak tangga
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len * 5, ny = dx / len * 5;
    g += `<line x1="${a.x + nx}" y1="${a.y + ny}" x2="${b.x + nx}" y2="${b.y + ny}" stroke="#ffd93d" stroke-width="3.5" stroke-linecap="round"/>`;
    g += `<line x1="${a.x - nx}" y1="${a.y - ny}" x2="${b.x - nx}" y2="${b.y - ny}" stroke="#ffd93d" stroke-width="3.5" stroke-linecap="round"/>`;
    const anak = Math.max(2, Math.floor(len / 22));
    for (let k = 1; k < anak; k++) {
      const t = k / anak;
      g += `<line x1="${a.x + dx * t + nx}" y1="${a.y + dy * t + ny}" x2="${a.x + dx * t - nx}" y2="${a.y + dy * t - ny}" stroke="#ffd93d" stroke-width="2.5" stroke-linecap="round"/>`;
    }
    g += `<circle cx="${a.x}" cy="${a.y}" r="4" fill="#ffd93d"/>`;
  }
  for (const [dari, ke] of Object.entries(SNAKES2)) {
    const a = pusat(+dari), b = pusat(+ke);
    // ular: path bergelombang + kepala
    const mx = (a.x + b.x) / 2 + (((+dari) % 2) ? 26 : -26);
    const my = (a.y + b.y) / 2;
    g += `<path d="M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}" fill="none" stroke="#ff6b81" stroke-width="5" stroke-linecap="round" opacity="0.85"/>`;
    g += `<circle cx="${a.x}" cy="${a.y}" r="7" fill="#ff6b81"/>`;
    g += `<circle cx="${a.x + 2}" cy="${a.y - 2}" r="2" fill="#141428"/>`;
    g += `<circle cx="${a.x - 3}" cy="${a.y - 2}" r="2" fill="#141428"/>`;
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
