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
/* SVG di server tidak punya font emoji -> emoji jadi bola putih. Buang. */
const tanpaEmoji = (s) => String(s || '')
  .replace(/[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}\u{2B00}-\u{2BFF}]/gu, '')
  .replace(/\s{2,}/g, ' ').trim();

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
  <rect x="0" y="0" width="${W}" height="6" fill="#a29bfe"/>
  <rect x="${PAD}" y="26" width="${W - PAD * 2}" height="96" rx="20" fill="#262650" stroke="#ffffff18"/>
  <text x="${PAD + 24}" y="70" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="30" font-weight="bold" fill="#fd79a8">${esc(judul)}</text>
  ${sub ? `<text x="${PAD + 24}" y="102" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="17" fill="#9a9ac4">${esc(sub)}</text>` : ''}`;
}

/** Kartu kecil (baris) */
function kartuBaris(y, isi, kanan = '') {
  return `
  <rect x="${PAD}" y="${y}" width="${W - PAD * 2}" height="58" rx="15" fill="#262650" stroke="#ffffff12"/>
  <text x="${PAD + 22}" y="${y + 37}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="22" fill="#eef0ff">${esc(isi)}</text>
  ${kanan ? `<text x="${W - PAD - 22}" y="${y + 37}" text-anchor="end" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="20" fill="#8a8ab5">${esc(kanan)}</text>` : ''}`;
}

/** Render SVG string -> PNG buffer (null jika gagal)
 *  TUGAS 24: sharp (librsvg) DIPAKAI DULU — convert MSVG mengabaikan gradien
 *  & rgba() sehingga kartu bisa gelap/hitam. convert jadi cadangan saja. */
function svgKePng(svg, tinggi) {
  return new Promise(async res => {
    try {
      const sh = require('sharp');
      const bufS = await sh(Buffer.from(svg), { density: 120 }).png({ compressionLevel: 9 }).toBuffer();
      if (bufS && bufS.length > 1000) return res(bufS);
    } catch (_) { /* lanjut ke ImageMagick */ }
    if (!(await cekMagick())) return res(null);
    const tmpIn = path.join(os.tmpdir(), 'kartu-' + Date.now() + '-' + Math.random().toString(36).slice(2) + '.svg');
    const tmpOut = tmpIn.replace('.svg', '.png');
    try {
      fs.writeFileSync(tmpIn, svg);
      await new Promise((ok, no) => execFile('convert', [
        '-density', '120', '-background', 'none', tmpIn,
        '-resize', W + 'x',
        '-depth', '8', '-strip', '-define', 'png:compression-level=9',
        tmpOut
      ], { timeout: 20000 }, e => (e ? no(e) : ok())));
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
    <rect x="${PAD}" y="${yStatus}" width="${W - PAD * 2}" height="54" rx="14" fill="#262650" stroke="#ffffff12"/>
    <text x="${W / 2}" y="${yStatus + 35}" text-anchor="middle" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="20" fill="#eef0ff">${esc(giliran)}</text>
  </svg>`;
  return svgKePng(svg);
}

/** ================= KARTU LUDO =================
 * f: { ring: [{c: colorEmoji, n: posIndex}], players: [{emoji,name,kotak}] , note, turn }
 */
/* Papan Ludo asli: grid 15x15. Urutan cincin disusun agar cocok dengan mesin
 * (globalPos = (start + rel) % 52 dengan start 0/13/26/39 untuk 4 warna). */
const LUDO_RING = [
  [8, 0], [8, 1], [8, 2], [8, 3], [8, 4], [8, 5],
  [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6], [14, 7],
  [14, 8], [13, 8], [12, 8], [11, 8], [10, 8], [9, 8],
  [8, 9], [8, 10], [8, 11], [8, 12], [8, 13], [8, 14], [7, 14],
  [6, 14], [6, 13], [6, 12], [6, 11], [6, 10], [6, 9],
  [5, 8], [4, 8], [3, 8], [2, 8], [1, 8], [0, 8], [0, 7],
  [0, 6], [1, 6], [2, 6], [3, 6], [4, 6], [5, 6],
  [6, 5], [6, 4], [6, 3], [6, 2], [6, 1], [6, 0], [7, 0]
];
/* kolom rumah tiap warna (relatif 52,53,54 -> menuju tengah di 55) */
const LUDO_HOME2 = [
  [[7, 1], [7, 2], [7, 3]],       // merah  : masuk dari (7,0) turun
  [[13, 7], [12, 7], [11, 7]],    // kuning : masuk dari (14,7) ke kiri
  [[7, 13], [7, 12], [7, 11]],    // hijau  : masuk dari (7,14) ke atas
  [[1, 7], [2, 7], [3, 7]]        // biru   : masuk dari (0,7) ke kanan
];
/* pojok markas 6x6 tiap warna (bersebelahan dengan kotak startnya) */
const LUDO_BASE2 = [{ x: 9, y: 0 }, { x: 9, y: 9 }, { x: 0, y: 9 }, { x: 0, y: 0 }];
const LUDO_SAFE2 = new Set([0, 8, 13, 21, 26, 34, 39, 47]);

async function kartuLudo(f) {
  const S = 44, OX = (W - 15 * S) / 2, OY = 148;
  const ZONA = WARNA_PEMAIN;
  const cx = c => OX + c * S;
  const cy = r => OY + r * S;
  const tengah = (c, r) => ({ x: cx(c) + S / 2, y: cy(r) + S / 2 });
  let g = '';

  /* ---- papan dasar ---- */
  g += `<rect x="${OX - 10}" y="${OY - 10}" width="${15 * S + 20}" height="${15 * S + 20}" rx="22" fill="#191930" stroke="#2a2a52"/>`;

  /* ---- markas 4 sudut ---- */
  LUDO_BASE2.forEach((b, i) => {
    const x = cx(b.x), y = cy(b.y), sisi = 6 * S;
    g += `<rect x="${x}" y="${y}" width="${sisi}" height="${sisi}" rx="18" fill="${ZONA[i]}" opacity="0.20" stroke="${ZONA[i]}" stroke-width="2.5"/>`;
    g += `<rect x="${x + S * 0.9}" y="${y + S * 0.9}" width="${sisi - S * 1.8}" height="${sisi - S * 1.8}" rx="14" fill="#1b1b34" stroke="${ZONA[i]}" stroke-width="1.5" opacity="0.9"/>`;
    for (let k = 0; k < 4; k++) {
      const px = x + S * (1.65 + (k % 2) * 2.7);
      const py = y + S * (1.65 + Math.floor(k / 2) * 2.7);
      g += `<circle cx="${px}" cy="${py}" r="${S * 0.40}" fill="#141428" stroke="${ZONA[i]}" stroke-width="2.2"/>`;
    }
  });

  /* ---- jalur cincin 52 kotak ---- */
  LUDO_RING.forEach(([c, r], i) => {
    const pemilikStart = [0, 13, 26, 39].indexOf(i);
    const aman = LUDO_SAFE2.has(i);
    let isi = '#2c2c55', garis = '#ffffff12', teks = '';
    if (pemilikStart >= 0) { isi = ZONA[pemilikStart]; garis = '#ffffff80'; teks = '▶'; }
    else if (aman) { isi = '#3a3a6b'; garis = '#ffd93d70'; teks = '★'; }
    g += `<rect x="${cx(c) + 1.5}" y="${cy(r) + 1.5}" width="${S - 3}" height="${S - 3}" rx="9" fill="${isi}" stroke="${garis}"/>`;
    if (teks) {
      g += `<text x="${cx(c) + S / 2}" y="${cy(r) + S / 2 + 6}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="${pemilikStart >= 0 ? 15 : 17}" fill="${pemilikStart >= 0 ? '#141428' : '#ffd93d99'}">${teks}</text>`;
    }
  });

  /* ---- kolom rumah menuju tengah ---- */
  LUDO_HOME2.forEach((jalur, i) => jalur.forEach(([c, r]) => {
    g += `<rect x="${cx(c) + 3}" y="${cy(r) + 3}" width="${S - 6}" height="${S - 6}" rx="8" fill="${ZONA[i]}" opacity="0.55"/>`;
  }));

  /* ---- tengah: 4 segitiga warna ---- */
  const mx = cx(6), my = cy(6), ss = 3 * S;
  const pCX = mx + ss / 2, pCY = my + ss / 2;
  const segitiga = [
    `${pCX},${my} ${mx + ss},${my} ${pCX},${pCY}`,             // atas  (merah)
    `${mx + ss},${my} ${mx + ss},${my + ss} ${pCX},${pCY}`,     // kanan (kuning)
    `${mx},${my + ss} ${mx + ss},${my + ss} ${pCX},${pCY}`,     // bawah (hijau)
    `${mx},${my} ${mx},${my + ss} ${pCX},${pCY}`                // kiri  (biru)
  ];
  segitiga.forEach((pts, i) => { g += `<polygon points="${pts}" fill="${ZONA[i]}" opacity="0.85" stroke="#191930" stroke-width="2"/>`; });
  g += `<text x="${pCX}" y="${pCY + 24}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#ffffffcc">HOME</text>`;

  /* ---- pion: markas / cincin / rumah ---- */
  const PAWNS = f.pawns;   // opsional: [[pos,...],[pos,...]] per pemain
  if (Array.isArray(PAWNS)) {
    PAWNS.forEach((daftar, pi) => {
      const warna = ZONA[pi % 4];
      const b = LUDO_BASE2[pi % 4];
      let slotBase = 0;
      const tumpuk = {};
      daftar.forEach(pos => {
        if (pos === 'base') {
          const px = cx(b.x) + S * (1.65 + (slotBase % 2) * 2.7);
          const py = cy(b.y) + S * (1.65 + Math.floor(slotBase / 2) * 2.7);
          slotBase++;
          g += `<circle cx="${px}" cy="${py}" r="${S * 0.34}" fill="${warna}" stroke="#ffffff" stroke-width="2.4"/>`;
          return;
        }
        if (typeof pos === 'number' && pos >= 55) {
          /* sudah sampai rumah: taruh di segitiga warnanya masing-masing */
          const FIN = [[7.5, 6.55], [8.45, 7.5], [7.5, 8.45], [6.55, 7.5]][pi % 4];
          const n = tumpuk['fin' + pi] = (tumpuk['fin' + pi] || 0);
          tumpuk['fin' + pi] = n + 1;
          g += `<circle cx="${cx(0) + FIN[0] * S + (n - 0.5) * 10}" cy="${cy(0) + FIN[1] * S}" r="${S * 0.26}" fill="${warna}" stroke="#ffffff" stroke-width="2"/>`;
          return;
        }
        let sel;
        if (typeof pos === 'number' && pos < 52) sel = LUDO_RING[pos % 52];
        else sel = LUDO_HOME2[pi % 4][Math.min(2, pos - 52)];
        const kunci = sel.join(',');
        const n = tumpuk[kunci] = (tumpuk[kunci] || 0);
        tumpuk[kunci]++;
        const t = tengah(sel[0], sel[1]);
        const off = (n - 0.5) * 11;
        g += `<circle cx="${t.x + off}" cy="${t.y}" r="${S * 0.30}" fill="${warna}" stroke="#ffffff" stroke-width="2.2" opacity="0.97"/>`;
      });
    });
  }

  /* ---- pintasan: cells (format lama) tetap didukung ---- */
  else if (f.cells) {
    Object.entries(f.cells).forEach(([idx, isi]) => {
      const sel = LUDO_RING[(+idx) % 52];
      if (!sel) return;
      const idxs = String(isi).split(',').map(x => parseInt(x, 10)).filter(n => !isNaN(n));
      idxs.forEach((pi, j) => {
        const t = tengah(sel[0], sel[1]);
        g += `<circle cx="${t.x + (j - (idxs.length - 1) / 2) * 13}" cy="${t.y}" r="${S * 0.32}" fill="${ZONA[pi % 4]}" stroke="#ffffff" stroke-width="2.2"/>`;
      });
    });
  }

  const y = OY + 15 * S + 26;
  const tinggi = y + 40 + (f.players || []).length * 52;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${tinggi}">
    ${kepala('LUDO EYANVERS', f.note || 'ludo roll • ludo move <1-4> • ludo pow', tinggi)}
    ${g}
    ${(f.players || []).map((p, i) => `
      <rect x="${PAD}" y="${y + i * 52}" width="${W - PAD * 2}" height="44" rx="12" fill="#2a2a58" stroke="#ffffff12"/>
      ${lingkaran(PAD + 26, y + i * 52 + 22, 10, ZONA[i % 4])}
      <text x="${PAD + 48}" y="${y + i * 52 + 29}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="19" fill="#eef0ff">${esc(POTONG(p.name, 18))} — ${esc(p.kotak ?? ('kotak ' + p.pos))}</text>`).join('')}
  </svg>`;
  return svgKePng(svg);
}

/** ================= KARTU ULAR TANGGA =================
 * f: { cells: [100], players: [...] }
 */
async function kartuUlar(f) {
  const S = 62, OX = (W - S * 10) / 2, OY = 152;
  const SNAKES2 = { 16: 6, 47: 26, 49: 11, 56: 53, 62: 19, 64: 60, 87: 24, 93: 73, 95: 75, 98: 78 };
  const LADDERS2 = { 1: 38, 4: 14, 9: 31, 21: 42, 28: 84, 36: 44, 51: 67, 71: 91, 80: 100 };
  let g = '', angka = '', pion = '';        // angka & pion digambar SETELAH ular/tangga

  const pusat = (n) => {
    const r = Math.floor((n - 1) / 10), c = (n - 1) % 10;
    const idxC = r % 2 === 0 ? c : 9 - c;
    return { x: OX + idxC * S + (S - 2) / 2, y: OY + (9 - r) * S + (S - 2) / 2, c: idxC, baris: 9 - r };
  };

  for (let r = 9; r >= 0; r--) {
    for (let c = 0; c < 10; c++) {
      const n = r % 2 === 0 ? r * 10 + c + 1 : r * 10 + (10 - c);
      const idx = (9 - r) * 10 + c;
      const ganjil = (r + c) % 2 === 0;
      const kepalaUlar = SNAKES2[n], kakiTangga = LADDERS2[n];
      let isi = ganjil ? '#2d2d5e' : '#26264f';
      if (kepalaUlar) isi = '#5c2233';
      else if (kakiTangga) isi = '#4a4420';
      else if (n === 100) isi = '#1e5c3a';
      g += `<rect x="${OX + c * S}" y="${OY + (9 - r) * S}" width="${S - 2}" height="${S - 2}" rx="10" fill="${isi}" stroke="#ffffff12"/>`;
      angka += `<text x="${OX + c * S + 6}" y="${OY + (9 - r) * S + 15}" font-family="DejaVu Sans, sans-serif" font-size="11" font-weight="bold" fill="${kepalaUlar || kakiTangga || n === 100 ? '#ffec99' : '#9a9ac9'}">${n}</text>`;
      const isinya = (f.cells && f.cells[idx]) || '';
      if (isinya) {
        const idxs = String(isinya).split(',').map(x => parseInt(x, 10)).filter(x => !isNaN(x));
        idxs.forEach((pi, j) => {
          pion += lingkaran(OX + c * S + (S - 2) / 2 + (j - (idxs.length - 1) / 2) * 17, OY + (9 - r) * S + S / 2 + 6, 11, WARNA_PEMAIN[pi % 4]);
        });
      }
    }
  }

  /* ===== ULAR & TANGGA ===== */
  for (const [dari, ke] of Object.entries(LADDERS2)) {
    const a = pusat(+dari), b = pusat(+ke);
    const dx = b.x - a.x, dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len * 6, ny = dx / len * 6;
    g += `<line x1="${a.x + nx}" y1="${a.y + ny}" x2="${b.x + nx}" y2="${b.y + ny}" stroke="#ffe066" stroke-width="4" stroke-linecap="round" opacity="0.95"/>`;
    g += `<line x1="${a.x - nx}" y1="${a.y - ny}" x2="${b.x - nx}" y2="${b.y - ny}" stroke="#ffe066" stroke-width="4" stroke-linecap="round" opacity="0.95"/>`;
    const anak = Math.max(2, Math.floor(len / 24));
    for (let k = 1; k < anak; k++) {
      const t = k / anak;
      g += `<line x1="${a.x + dx * t + nx}" y1="${a.y + dy * t + ny}" x2="${a.x + dx * t - nx}" y2="${a.y + dy * t - ny}" stroke="#ffe066" stroke-width="2.5" stroke-linecap="round" opacity="0.8"/>`;
    }
  }
  for (const [dari, ke] of Object.entries(SNAKES2)) {
    const a = pusat(+dari), b = pusat(+ke);
    const mx = (a.x + b.x) / 2 + (((+dari) % 2) ? 30 : -30);
    const my = (a.y + b.y) / 2;
    g += `<path d="M ${a.x} ${a.y} Q ${mx} ${my} ${b.x} ${b.y}" fill="none" stroke="#ff6b81" stroke-width="6" stroke-linecap="round" opacity="0.75"/>`;
    g += `<circle cx="${a.x}" cy="${a.y}" r="8" fill="#ff6b81" stroke="#ffffff90" stroke-width="1.5"/>`;
    g += `<circle cx="${a.x + 3}" cy="${a.y - 2}" r="2" fill="#141428"/>`;
    g += `<circle cx="${a.x - 3}" cy="${a.y - 2}" r="2" fill="#141428"/>`;
  }

  g += angka + pion;

  const y = OY + 10 * S + 14;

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


/** ================= KARTU TANGAN UNO (kartu terbaca) =================
 * f = { judul, sub, kartu: [{ kode, main?, nomor? }], kaki }
 * Kode mesin (R5, YS, W4, RD10) diterjemahkan jadi simbol kartu sungguhan.
 */
const UNO_FACE = { R: '#d7263d', G: '#3a9d3a', B: '#1f6fd0', Y: '#f2b233', T: '#0f9b8e', O: '#e0672a', U: '#7d3c98', P: '#c2185b', W: '#141414' };
const UNO_NAMA_WARNA = { R: 'merah', G: 'hijau', B: 'biru', Y: 'kuning', T: 'teal', O: 'oranye', U: 'ungu', P: 'pink', W: 'bebas' };
/* kartu angka 2/5/6 tampil sebagai ANGKA; kartu serang selalu berawalan D */
/* JANGAN taruh '4' di sini — kartu angka 4 akan ikut tercetak "+4".
   Wild +4 punya cabang sendiri (label lewat `liar`). */
const UNO_SIMBOL = { S: 'SKIP', R: 'REV', K: 'SKIP ALL', F: 'FLIP', D2: '+2', D4: '+4', D5: '+5', D6: '+6', D10: '+10' };
const UNO_NAMA = { S: 'skip', R: 'balik', K: 'skip semua', F: 'flip', D2: '+2', D5: '+5', D6: 'duel +6', D10: 'duel +10' };

function uraiKartu(kode) {
  const s = String(kode || '');
  const warna = s[0] || 'W';
  const nilai = s.slice(1);
  const liar = warna === 'W';
  return { warna, nilai, liar, warnaCss: UNO_FACE[warna] || UNO_FACE.W };
}

/* ---- simbol kartu digambar sebagai VEKTOR, bukan huruf aneh ----
 * DejaVu tidak punya glyph ⊘/⇄ yang bagus dan di WA bisa jadi kotak.
 */
function svgSimbol(jenis, cx, cy, r, warna) {
  const t = Math.max(3, Math.round(r * 0.20));
  if (jenis === 'skip') {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${warna}" stroke-width="${t}"/>` +
      `<line x1="${cx - r * 0.72}" y1="${cy + r * 0.72}" x2="${cx + r * 0.72}" y2="${cy - r * 0.72}" stroke="${warna}" stroke-width="${t}" stroke-linecap="round"/>`;
  }
  if (jenis === 'rev') {
    // dua panah melengkung berlawanan (simbol reverse UNO)
    const aw = r * 0.62, ah = r * 0.22;
    const panah = (arah) => `
      <path d="M ${cx - r} ${cy - ah * arah} L ${cx + r * 0.55} ${cy - ah * arah} " fill="none" stroke="${warna}" stroke-width="${t}" stroke-linecap="round"/>
      <polygon points="${cx + r * 0.95},${cy - ah * arah} ${cx + r * 0.42},${cy - ah * arah - aw * 0.62} ${cx + r * 0.42},${cy - ah * arah + aw * 0.62}" fill="${warna}"/>`;
    return panah(1) + `<g transform="rotate(180 ${cx} ${cy})">${panah(1)}</g>`;
  }
  if (jenis === 'flip') {
    const r2 = r * 0.72;
    return `<rect x="${cx - r2}" y="${cy - r2}" width="${r2 * 2}" height="${r2 * 2}" rx="${r2 * 0.25}" fill="none" stroke="${warna}" stroke-width="${t}"/>` +
      `<path d="M ${cx - r2 * 0.45} ${cy + r2 * 0.35} L ${cx - r2 * 0.45} ${cy - r2 * 0.35} L ${cx + r2 * 0.2} ${cy}" fill="none" stroke="${warna}" stroke-width="${t}" stroke-linejoin="round"/>` +
      `<path d="M ${cx + r2 * 0.45} ${cy - r2 * 0.35} L ${cx + r2 * 0.45} ${cy + r2 * 0.35} L ${cx - r2 * 0.2} ${cy}" fill="none" stroke="${warna}" stroke-width="${t}" stroke-linejoin="round"/>`;
  }
  return '';
}

/* ---- empat belah ketupat warna (kartu WILD asli) ---- */
function svgBelahKetupat(cx, cy, s, opacity = 1) {
  const ukuran = s * 0.62, jarak = s * 0.60;
  const pos = [
    { dx: 0, dy: -jarak, w: '#d7263d' },   // merah atas
    { dx: jarak, dy: 0, w: '#1f6fd0' },    // biru kanan
    { dx: -jarak, dy: 0, w: '#f2b233' },   // kuning kiri
    { dx: 0, dy: jarak, w: '#3a9d3a' }     // hijau bawah
  ];
  return pos.map(q => `<rect x="${cx + q.dx - ukuran / 2}" y="${cy + q.dy - ukuran / 2}" width="${ukuran}" height="${ukuran}" rx="${ukuran * 0.18}" fill="${q.w}" opacity="${opacity}" transform="rotate(45 ${cx + q.dx} ${cy + q.dy})"/>`).join('');
}

/* ================= KARTU UNO (gaya kartu asli) =================
 * kartuUno({ judul, sub, kartu: [{ kode, nomor, main, bisa }], kaki })
 */
async function kartuUno(f) {
  const kartu = (f.kartu || []).slice(0, 10);
  const perBaris = 5, cw = 124, chh = 182, gapX = 12, gapY = 40, PAD2 = 26, PADX = 24;
  const baris = Math.max(1, Math.ceil(kartu.length / perBaris));
  const bawahKartu = 170 + baris * (chh + gapY);   // y setelah baris terakhir
  const H = bawahKartu + (f.kaki ? 96 : 74);
  const W = 720;
  let g = '';

  const kartuSatu = (x, y, kode, opsi = {}) => {
    const { warna, nilai, liar, warnaCss } = uraiKartu(kode);
    const nomor = opsi.nomor;
    const bisa = opsi.main !== false && opsi.bisa !== false;
    let r = '';
    // bayangan bawah kartu
    r += `<rect x="${x + 2}" y="${y + 5}" width="${cw}" height="${chh}" rx="16" fill="#000000" opacity="0.35"/>`;
    // bingkai "BISA DIMAINKAN"
    if (bisa) r += `<rect x="${x - 5}" y="${y - 5}" width="${cw + 10}" height="${chh + 10}" rx="20" fill="none" stroke="#53bdeb" stroke-width="4"/>`;
    // dasar putih (bingkai kartu asli)
    r += `<rect x="${x}" y="${y}" width="${cw}" height="${chh}" rx="16" fill="#ffffff"/>`;
    // muka kartu
    r += `<rect x="${x + 6}" y="${y + 6}" width="${cw - 12}" height="${chh - 12}" rx="11" fill="${warnaCss}"/>`;

    const tengahX = x + cw / 2, tengahY = y + chh / 2;

    if (liar) {
      /* WILD: hitam + 4 belah ketupat + tulisan */
      const label = nilai === '4' ? '+4' : nilai === 'F' ? 'FLIP' : nilai === 'D6' ? '+6' : nilai === 'D10' ? '+10' : 'WILD';
      const punyaKartuKecil = nilai === '4';
      // belah ketupat di atas, tulisan di bawah (seperti kartu WILD asli)
      r += svgBelahKetupat(tengahX, tengahY - chh * (punyaKartuKecil ? 0.23 : 0.11), cw * (punyaKartuKecil ? 0.40 : 0.50));
      if (punyaKartuKecil) {
        /* +4: empat kartu kecil berjajar + angka +4 */
        const kw = 24, kh = 32, total = 4 * kw + 3 * 5;
        ['#d7263d', '#f2b233', '#3a9d3a', '#1f6fd0'].forEach((wc, i) => {
          r += `<rect x="${tengahX - total / 2 + i * (kw + 5)}" y="${tengahY + chh * 0.04}" width="${kw}" height="${kh}" rx="4" fill="${wc}" stroke="#ffffff" stroke-width="2"/>`;
        });
        r += `<text x="${tengahX}" y="${tengahY + chh * 0.33}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="27" fill="#ffffff">+4</text>`;
      } else {
        r += `<text x="${tengahX}" y="${tengahY + chh * 0.27}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${label.length > 4 ? 19 : 26}" fill="#ffffff" letter-spacing="1">${label}</text>`;
      }
      // sudut: tanpa angka, cukup belah ketupat kecil
      r += `<rect x="${x + 14}" y="${y + 14}" width="12" height="12" rx="2" fill="#d7263d" transform="rotate(45 ${x + 20} ${y + 20})"/>`;
      r += `<rect x="${x + cw - 26}" y="${y + chh - 26}" width="12" height="12" rx="2" fill="#1f6fd0" transform="rotate(45 ${x + cw - 20} ${y + chh - 20})"/>`;
    } else {
      /* kartu berwarna: oval putih miring + simbol besar + simbol kecil di sudut */
      r += `<ellipse cx="${tengahX}" cy="${tengahY}" rx="${cw * 0.38}" ry="${chh * 0.29}" fill="#ffffff" transform="rotate(-20 ${tengahX} ${tengahY})"/>`;
      const jenis = nilai === 'S' ? 'skip' : nilai === 'R' ? 'rev' : nilai === 'F' ? 'flip' : nilai === 'K' ? 'skip' : null;
      const teks = nilai === '' ? '0' : (UNO_SIMBOL[nilai] || nilai);
      if (jenis) {
        const rad = Math.min(cw, chh) * 0.20;
        if (nilai === 'K') {
          /* skip semua: dua lingkar coret berdampingan */
          r += svgSimbol('skip', tengahX - rad * 0.95, tengahY, rad * 0.85, warnaCss);
          r += svgSimbol('skip', tengahX + rad * 0.95, tengahY, rad * 0.85, warnaCss);
        } else {
          r += svgSimbol(jenis, tengahX, tengahY, rad, warnaCss);
        }
      } else {
        const besar = teks.length >= 3 ? 40 : teks.length === 2 ? 54 : 66;
        r += `<text x="${tengahX}" y="${tengahY + besar * 0.34}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${besar}" fill="${warnaCss}">${esc(teks)}</text>`;
      }
      // sudut kiri-atas (tegak) dan kanan-bawah (dibalik)
      const teksKecil = jenis ? '' : teks;
      if (teksKecil) {
        const fk = teksKecil.length >= 3 ? 13 : teksKecil.length === 2 ? 16 : 21;
        r += `<text x="${x + 19}" y="${y + 31}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${fk}" fill="#ffffff">${esc(teksKecil)}</text>`;
        r += `<text x="${x + cw - 19}" y="${y + chh - 22}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="${fk}" fill="#ffffff" transform="rotate(180 ${x + cw - 19} ${y + chh - 22})">${esc(teksKecil)}</text>`;
      } else if (jenis) {
        r += `<g transform="translate(${x + 24} ${y + 26}) scale(0.34) translate(${-tengahX} ${-tengahY})">${svgSimbol(jenis, tengahX, tengahY, Math.min(cw, chh) * 0.20, '#ffffff')}</g>`;
        r += `<g transform="translate(${x + cw - 24} ${y + chh - 26}) scale(0.34) translate(${-tengahX} ${-tengahY})">${svgSimbol(jenis, tengahX, tengahY, Math.min(cw, chh) * 0.20, '#ffffff')}</g>`;
      }
    }

    // nomor perintah (yang diketik pemain: uno play <nomor>) di atas kartu
    if (nomor) {
      r += `<circle cx="${x + cw / 2}" cy="${y - 21}" r="15" fill="${bisa ? '#53bdeb' : '#2a3942'}" stroke="#0b141a" stroke-width="2"/>`;
      r += `<text x="${x + cw / 2}" y="${y - 14}" text-anchor="middle" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="18" fill="${bisa ? '#06202b' : '#e9edef'}">${nomor}</text>`;
    }
    return r;
  };

  kartu.forEach((item, i) => {
    const kode = typeof item === 'string' ? item : item.kode;
    const b = Math.floor(i / perBaris), k = i % perBaris;
    const x = PADX + k * (cw + gapX), y = 170 + b * (chh + gapY);
    g += kartuSatu(x, y, kode, { nomor: item.nomor, main: item.main, bisa: item.bisa });
  });

  const judul = tanpaEmoji(f.judul || 'TANGAN UNO');
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">`;
  svg += `<rect width="${W}" height="${H}" fill="#0b141a"/>`;
  svg += `<text x="${PAD2}" y="58" font-family="DejaVu Sans, sans-serif" font-weight="bold" font-size="38" fill="#e9edef">${esc(judul)}</text>`;
  if (f.sub) svg += `<text x="${PAD2}" y="94" font-family="DejaVu Sans, sans-serif" font-size="20" fill="#8696a0">${esc(tanpaEmoji(f.sub))}</text>`;
  svg += `<line x1="${PAD2}" y1="126" x2="${W - PAD2}" y2="126" stroke="#2a3942" stroke-width="2"/>`;
  svg += g;
  const yKaki = bawahKartu + 30;
  svg += `<line x1="${PAD2}" y1="${yKaki - 26}" x2="${W - PAD2}" y2="${yKaki - 26}" stroke="#2a3942" stroke-width="2"/>`;
  svg += `<text x="${PAD2}" y="${yKaki - 2}" font-family="DejaVu Sans, sans-serif" font-size="16" fill="#9fe8c0">bingkai biru + nomor biru = bisa dimainkan sekarang</text>`;
  if (f.kaki) svg += `<text x="${PAD2}" y="${yKaki + 26}" font-family="DejaVu Sans, sans-serif" font-size="17" fill="#e9edff">${esc(tanpaEmoji(f.kaki))}</text>`;
  svg += `</svg>`;
  return svgKePng(svg);
}

function kartuDaftar(f) {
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


/** ================= KARTU MENU UTAMA (gaya kartu profil bot) =================
 * f: { banner?:Buffer, nama, sapaan, owner, group, ping, uptime, totalFitur,
 *      runtime, cuaca, jam, hari, tanggal, kaki }
 */
async function kartuMenu(f) {
  /* ===== DESAIN: palet ANTI-HIJAU (permintaan owner) =====
   *  Dulu seluruh kartu memakai aksen hijau emerald #00e58f + kotak hijau
   *  gelap #0d2b21 -> terlihat "ijo-ijo". Sekarang diganti MAGENTA/VIOLET:
   *  - latar hitam arang #0b0f14, kartu abu-navy #141b24
   *  - aksen magenta #ff3d81, kotak aksen ungu gelap #2a1030
   *  - label KAPITAL kecil abu, nilai bold putih
   *  - titik di judul, garis pemisah, kotak jam: SEMUA magenta (tidak ada hijau)
   */
  const C = {
    bg: '#0b0f14', kartu: '#141b24', border: '#2b2338',
    aksen: '#ff3d81', aksenD: '#2a1030',
    teks: '#eef2f7', redup: '#6d5c7d', redup2: '#a08bb0', emas: '#ffd76e'
  };
  const F = 'DejaVu Sans, sans-serif';
  const BW = 900, BH = f.banner ? 300 : 0;   // 900px LEBAR: di WA tampil penuh, bukan strip tipis
  const PAD = 28, GAP = 16;
  let y = BH + 26;

  let head = '';
  if (f.banner) {
    head += `<image x="0" y="0" width="${BW}" height="${BH}" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${f.banner.toString('base64')}"/>`;
    head += Array.from({ length: 12 }, (_, i) =>
      `<rect x="0" y="${BH - 180 + i * 15}" width="${BW}" height="16" fill="${C.bg}" opacity="${(0.04 + i * 0.08).toFixed(2)}"/>`).join('');
    y = BH + 14;
  }

  // ===== HEADER: LOGO vektor + NAMA BOT + titik aksen =====
  // (dulu cuma teks biasa tanpa lambang -> terasa polos; sekarang ada mark bot)
  const nama = String(f.nama || 'EYANVERS').toUpperCase();
  const LY = y + 2, LR = 24;                       // posisi & radius logo
  head += `<g>
    <circle cx="${PAD + LR}" cy="${LY + LR}" r="${LR}" fill="${C.aksenD}" stroke="${C.aksen}" stroke-width="2"/>
    <path d="M ${PAD + LR - 10} ${LY + LR + 9} L ${PAD + LR - 10} ${LY + LR - 9} L ${PAD + LR + 9} ${LY + LR - 2} Z" fill="${C.aksen}"/>
    <circle cx="${PAD + LR + 13}" cy="${LY + LR - 13}" r="3.2" fill="${C.aksen}"/>
  </g>`;
  const TX = PAD + LR * 2 + 16;
  head += `<text x="${TX}" y="${LY + 32}" font-family="${F}" font-size="32" font-weight="bold" fill="${C.teks}">${esc(POTONG(nama, 20))}</text>`;
  const lebarNama = esc(POTONG(nama, 20)).length * 20.8;
  head += `<circle cx="${TX + lebarNama + 5}" cy="${LY + 26}" r="5" fill="${C.aksen}"/>`;
  y = LY + LR * 2 + 14;

  if (f.sapaan) {
    head += `<text x="${PAD}" y="${y}" font-family="${F}" font-size="17" fill="${C.redup2}">${esc(POTONG(f.sapaan, 58))}</text>`;
    y += 32;
  }
  y += 6;

  // grid statistik: label KAPITAL kecil + nilai bold
  const sel = (x, yy, w, h, label, val, warna) => `
    <rect x="${x}" y="${yy}" width="${w}" height="${h}" rx="13" fill="${C.kartu}" stroke="${C.border}" stroke-width="1.2"/>
    <text x="${x + 15}" y="${yy + 24}" font-family="${F}" font-size="11.5" font-weight="bold" letter-spacing="1.6" fill="${C.redup}">${esc(String(label).toUpperCase())}</text>
    <text x="${x + 15}" y="${yy + 51}" font-family="${F}" font-size="${String(val).length > 16 ? 15 : 19}" font-weight="bold" fill="${warna}">${esc(POTONG(String(val), 26))}</text>`;

  /* ===== BARIS 1: 3 KOLOM LEBAR (STATUS / TOTAL FITUR / PING) ===== */
  const CH = 72;
  const G3 = 14, CW = (BW - PAD * 2 - G3 * 2) / 3;
  let g = '';
  const trio = [
    ['Status', f.owner || '-', C.aksen],
    ['Total Fitur', String(f.totalFitur || '-'), C.teks],
    ['Ping', String(f.ping || '-'), C.aksen]
  ];
  trio.forEach(([lb, vl, wr], i) => { g += sel(PAD + i * (CW + G3), y, CW, CH, lb, vl, wr); });
  y += CH + 14;

  /* ===== BARIS 2: STRIP KONEKSI HORIZONTAL (MODE · RUNTIME · UPTIME) =====
     dulu 3 baris x 2 kolom = menumpuk ke bawah (kartu jadi sempit & panjang) */
  const strip = [['Mode', f.group || '-'], ['Runtime', String(f.runtime || '-')], ['Uptime', String(f.uptime || '-')]];
  g += `<rect x="${PAD}" y="${y}" width="${BW - PAD * 2}" height="56" rx="14" fill="${C.kartu}" stroke="${C.border}" stroke-width="1.2"/>`;
  const seg = (BW - PAD * 2) / strip.length;
  strip.forEach(([lb, vl], i) => {
    const sx = PAD + seg * i + 18;
    if (i) g += `<line x1="${PAD + seg * i}" y1="${y + 14}" x2="${PAD + seg * i}" y2="${y + 42}" stroke="${C.border}" stroke-width="1"/>`;
    g += `<text x="${sx}" y="${y + 22}" font-family="${F}" font-size="10.5" font-weight="bold" letter-spacing="1.5" fill="${C.redup}">${esc(lb.toUpperCase())}</text>
      <text x="${sx}" y="${y + 43}" font-family="${F}" font-size="17" font-weight="bold" fill="${C.teks}">${esc(POTONG(String(vl), 18))}</text>`;
  });
  y += 56 + 14;

  if (f.cuaca) {
    g += `<rect x="${PAD}" y="${y}" width="${BW - PAD * 2}" height="52" rx="13" fill="${C.kartu}" stroke="${C.border}" stroke-width="1.2"/>
      <text x="${PAD + 16}" y="${y + 21}" font-family="${F}" font-size="11.5" font-weight="bold" letter-spacing="1.6" fill="${C.redup}">CUACA</text>
      <text x="${PAD + 16}" y="${y + 41}" font-family="${F}" font-size="16" fill="${C.teks}">${esc(POTONG(f.cuaca, 46))}</text>`;
    y += 64;
  }

  // kotak jam (aksen)
  g += `<rect x="${PAD}" y="${y}" width="${BW - PAD * 2}" height="62" rx="14" fill="${C.aksenD}" stroke="${C.aksen}" stroke-width="1.4"/>
    <circle cx="${PAD + 26}" cy="${y + 31}" r="9" fill="none" stroke="${C.aksen}" stroke-width="2"/>
    <path d="M ${PAD + 26} ${y + 26} L ${PAD + 26} ${y + 31} L ${PAD + 30} ${y + 34}" stroke="${C.aksen}" stroke-width="2" stroke-linecap="round" fill="none"/>
    <text x="${PAD + 46}" y="${y + 41}" font-family="DejaVu Sans Mono, monospace" font-size="27" font-weight="bold" fill="${C.aksen}">${esc(f.jam || '--:--:--')}</text>
    <text x="${BW - PAD - 16}" y="${y + 37}" text-anchor="end" font-family="${F}" font-size="14" fill="${C.redup2}">${esc(f.hari || '')}, ${esc(f.tanggal || '')}</text>`;
  y += 62 + 16;

  if (f.tips) {
    g += `<rect x="${PAD}" y="${y}" width="${BW - PAD * 2}" height="44" rx="13" fill="${C.aksenD}" stroke="${C.aksen}40" stroke-width="1.2"/>
      <circle cx="${PAD + 16}" cy="${y + 22}" r="7" fill="none" stroke="${C.aksen}" stroke-width="1.6"/>
      <text x="${PAD + 16}" y="${y + 26}" text-anchor="middle" font-family="${F}" font-size="10" font-weight="bold" fill="${C.aksen}">!</text>
      <text x="${PAD + 32}" y="${y + 28}" font-family="${F}" font-size="14" fill="#ffb3cf">${esc(POTONG(f.tips, 52))}</text>`;
    y += 56;
  }

  /* footer instruksi panjang dihapus — tombol BUKA MENU ada di panel */
  y += 4;

  if (f.kaki) {
    g += `<text x="${BW / 2}" y="${y + 6}" text-anchor="middle" font-family="${F}" font-size="12.5" fill="${C.redup}">${esc(POTONG(f.kaki, 54))}</text>`;
    y += 30;
  }
  y += 16;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${BW}" height="${y}">
    <rect x="0" y="0" width="${BW}" height="${y}" fill="${C.bg}"/>
    ${head}${g}
  </svg>`;

  const { execFile } = require('child_process');
  const os = require('os');
  const dasar = path.join(os.tmpdir(), 'kartumenu-' + Date.now() + '-' + Math.floor(Math.random() * 1e6));
  const fSvg = dasar + '.svg', fPng = dasar + '.png';
  try {
    fs.writeFileSync(fSvg, svg);
    // -quality untuk PNG mengatur kompresi+filter; 88 = ukuran wajar tanpa pecah
    await new Promise((res, rej) => execFile('convert', ['-background', 'none', '-quality', '88', fSvg, fPng], { timeout: 30000 }, e => e ? rej(e) : res()));
    const buf = fs.readFileSync(fPng);
    return buf.length > 2000 ? buf : null;
  } catch (e) {
    console.warn('[KARTU] menu gagal:', e.message.slice(0, 70));
    return null;
  } finally {
    try { fs.unlinkSync(fSvg); } catch (_) {}
    try { fs.unlinkSync(fPng); } catch (_) {}
  }
}

function barisBerwarna(t, y) {
  let x = 0;
  const charW = 13.2; // monospace 22px
  let out = '';
  for (const ch of String(t)) {
    const warna = (typeof WARNA_SIMBOL !== 'undefined' && WARNA_SIMBOL[ch]) || '#e6e6ff';
    out += `<tspan x="${x}" y="${y}" fill="${warna}">${esc(ch)}</tspan>`;
    x += charW;
  }
  return out;
}

async function kartuArcade(f) {
  const BW = 720;
  let y = 26;
  let g = '';

  // header: judul + subtitle
  g += `<text x="${PAD}" y="${y + 26}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="30" font-weight="bold" fill="#ffffff">${esc(f.judul || 'ARCADE')}</text>`;
  if (f.subtitle) {
    g += `<text x="${PAD}" y="${y + 52}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="16" fill="#a29bfe">${esc(POTONG(f.subtitle, 40))}</text>`;
  }
  y += 78;

  // strip nilai (maks 3)
  const nilai = (f.nilai || []).slice(0, 3);
  if (nilai.length) {
    const w = (BW - PAD * 2 - 12 * (nilai.length - 1)) / nilai.length;
    nilai.forEach((n, i) => {
      const x = PAD + i * (w + 12);
      g += `<rect x="${x}" y="${y}" width="${w}" height="62" rx="14" fill="#262650" stroke="#ffffff14"/>
        <text x="${x + 14}" y="${y + 24}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="12" fill="#8f8fbd">${esc(String(n.label))}</text>
        <text x="${x + 14}" y="${y + 50}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="24" font-weight="bold" fill="${n.warna || '#eef0ff'}">${esc(POTONG(String(n.value), 10))}</text>`;
    });
    y += 78;
  }

  // area papan: kotak besar berisi seni ASCII area
  const baris = String(f.area || '').split('\n').slice(0, 10);
  const hArea = Math.max(120, 46 + baris.length * 30);
  g += `<rect x="${PAD}" y="${y}" width="${BW - PAD * 2}" height="${hArea}" rx="18" fill="#0b0b1a" stroke="#ffffff14"/>`;
  baris.forEach((b, i) => {
    const isi = POTONG(b, 30);
    const lebar = isi.length * 13.2;
    const mulaiX = Math.max(PAD + 10, (BW - lebar) / 2);
    g += `<text x="${mulaiX}" y="${y + 42 + i * 30}" font-family="DejaVu Sans Mono, monospace" font-size="22">${barisBerwarna(isi, y + 42 + i * 30)}</text>`;
  });
  y += hArea + 16;

  // bar ULTIMATE
  if (typeof f.ulti === 'number') {
    const wBar = BW - PAD * 2;
    const isi = Math.max(0, Math.min(100, f.ulti)) / 100 * (wBar - 4);
    g += `<text x="${PAD}" y="${y + 16}" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="13" fill="#8f8fbd">ULTIMATE ${Math.round(f.ulti)}%</text>`;
    g += `<rect x="${PAD}" y="${y + 24}" width="${wBar}" height="16" rx="8" fill="#232348"/>`;
    g += `<rect x="${PAD + 2}" y="${y + 26}" width="${isi}" height="12" rx="6" fill="#a29bfe"/>`;
    y += 56;
  }

  // kaki
  if (f.kaki) {
    g += `<text x="${BW / 2}" y="${y + 20}" text-anchor="middle" font-family="DejaVu Sans, Noto Color Emoji, sans-serif" font-size="15" fill="#7a7aa8">${esc(POTONG(f.kaki, 62))}</text>`;
    y += 34;
  }
  y += 18;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${BW}" height="${y}">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0f0f22"/><stop offset="55%" stop-color="#15152f"/><stop offset="100%" stop-color="#1d1430"/>
      </linearGradient>
      <linearGradient id="neon" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="#fd79a8"/><stop offset="55%" stop-color="#a29bfe"/><stop offset="100%" stop-color="#74b9ff"/>
      </linearGradient>
      <linearGradient id="card" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2a2a58"/><stop offset="100%" stop-color="#232348"/>
      </linearGradient>
    </defs>
    <rect x="0" y="0" width="${BW}" height="${y}" fill="#151530"/>
    <rect x="0" y="0" width="${BW}" height="5" fill="#a29bfe"/>
    ${g}
  </svg>`;
  return svgKePng(svg, y);
}


/* ================= KARTU MENU PRO (ala bot kualitas tinggi) =================
 * Komposisi: banner anime BESAR (proporsional, bukan foto kecil), panel judul
 * dengan logo + garis emerald, SEBARAN 3 kartu angka, baris ganda info,
 * kotak jam, dan grid 2 kolom untuk 13 kategori bernomor.
 * Tujuan: satu pesan visual yang rapi — bukan 3 gambar kecil beruntun.
 */
/* Uptime yang enak dibaca: buang satuan nol di depan ('0d 0h 0m 1s' -> '1s'). */
function uptimeRingkas(t) {
  let s = String(t || '').trim();
  if (!s) return '-';
  s = s.replace(/\b0+\s*([dhms])\b/gi, '').replace(/\s{2,}/g, ' ').trim();
  return s || '-';
}

async function kartuMenuPro(f) {
  f = Object.assign({}, f, { uptime: uptimeRingkas(f.uptime) });
  // palet ANTI-HIJAU (sama dengan kartuMenu): aksen magenta, bukan emerald
  const C = {
    bg: '#0b0f14', kartu: '#141b24', border: '#2b2338',
    aksen: '#ff3d81', aksenD: '#2a1030',
    teks: '#eef2f7', redup: '#6d5c7d', redup2: '#a08bb0', emas: '#ffd76e'
  };
  const F = 'DejaVu Sans, sans-serif';
  const W = 900, PAD = 30;
  let y = 0, g = '';

  // ---------- 1. BANNER BESAR 16:9 (lebar penuh, tajam) ----------
  const BH = f.banner ? 420 : 0;
  if (f.banner) {
    // banner diperkecil dulu (560px) supaya PNG tetap ringan dikirim ke WA,
    // lalu diperbesar di kartu — perbedaan tajamnya nyaris tidak terlihat.
    let bnr = f.banner;
    try {
      const os2 = require('os'), pt = require('path');
      const bin = pt.join(os2.tmpdir(), 'bpro-' + Date.now() + '.jpg');
      require('child_process').execFileSync('convert', ['-', '-resize', '560x', '-quality', '72', '-strip', bin], { input: f.banner, timeout: 20000 });
      bnr = fs.readFileSync(bin);
      try { fs.unlinkSync(bin); } catch (_) {}
    } catch (_) {}
    g += `<image x="0" y="0" width="${W}" height="${BH}" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${bnr.toString('base64')}"/>`;
    /* FIX DUA KALI:
       1) gradasi 22 balok 11px -> muncul GARIS melintang di PNG.
       2) diganti <linearGradient> SVG -> ImageMagick (renderer MSVG) TIDAK
          mengenal url(#id) -> areanya jadi HITAM SOLID.
       Solusi final: fade bawah dikerjakan oleh sharp (librsvg-nya mendukung
       gradasi penuh) sebelum gambar ditempel ke SVG. Halus, tanpa garis. */
    try {
      const sharpM = require('sharp');
      const fade = Buffer.from(
        `<svg width="${W}" height="${BH}" xmlns="http://www.w3.org/2000/svg">
          <defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0.58" stop-color="${C.bg}" stop-opacity="0"/>
            <stop offset="0.9" stop-color="${C.bg}" stop-opacity="0.80"/>
            <stop offset="1" stop-color="${C.bg}" stop-opacity="1"/>
          </linearGradient></defs>
          <rect width="${W}" height="${BH}" fill="url(#f)"/></svg>`);
      bnr = await sharpM(bnr).resize(W, BH, { fit: 'cover' }).composite([{ input: fade, top: 0, left: 0 }]).jpeg({ quality: 82 }).toBuffer();
    } catch (eFade) { /* kalau sharp tidak ada, pakai banner apa adanya (tetap rapi) */ }
    // garis emerald pemisah
    g += `<rect x="0" y="${BH}" width="${W}" height="4" fill="${C.aksen}"/>`;
    y = BH + 4;
  }

  /* ---------- 2. PANEL JUDUL (ROMPAK TOTAL) ----------
     Masalah lama:
       • Badge "PUBLIC • -" di kanan MENABRAK teks sapaan yang panjang
         -> teks terpotong di tengah ("balas angkanya untuk me...")
       • Nama bot muncul dua kali (judul + di dalam badge)
     Sekarang:
       • Nama besar = JUDUL KATEGORI (mis. "MENU UTAMA"), sebab banner sudah
         tidak memuat teks apa pun -> TIDAK ADA JUDUL DOBEL
       • Nama bot kecil di baris kedua, badge status jauh di kanan
       • Lebar sapaan dibatasi supaya tidak pernah menabrak badge
     ================================================================= */
  const PY = y;
  const LR = 27, LX = PAD, LY = y + 26;
  g += `<circle cx="${LX + LR}" cy="${LY + LR}" r="${LR}" fill="${C.aksenD}" stroke="${C.aksen}" stroke-width="2.5"/>`;
  g += `<path d="M ${LX + LR - 11} ${LY + LR + 10} L ${LX + LR - 11} ${LY + LR - 10} L ${LX + LR + 10} ${LY + LR - 2} Z" fill="${C.aksen}"/>`;
  g += `<circle cx="${LX + LR + 14}" cy="${LY + LR - 14}" r="3.6" fill="${C.aksen}"/>`;
  const TX = LX + LR * 2 + 18;

  // badge status di kanan (dihitung DULU supaya sapaan tahu batasnya)
  const badgeTeks = String(f.group || 'PUBLIC').toUpperCase();
  const BW = Math.max(112, badgeTeks.length * 8.6 + 34);
  const BX = W - PAD - BW;
  const batasKananTeks = BX - 24;            // teks tidak boleh melewati ini

  // BARIS 1: judul besar = nama kategori
  const judul = String(f.judul || f.nama || 'EYANVERS').toUpperCase();
  let fs1 = 30;
  const maksW = batasKananTeks - TX;
  while (fs1 > 17 && judul.length * fs1 * 0.58 > maksW) fs1 -= 1;   // perkecil sampai pas
  g += `<text x="${TX}" y="${LY + 26}" font-family="${F}" font-size="${fs1}" font-weight="bold" fill="${C.teks}">${esc(judul)}</text>`;

  // BARIS 2: nama bot + sapaan, dipotong sesuai sisa lebar
  const sisa = batasKananTeks - TX;
  const maksHuruf = Math.max(18, Math.floor(sisa / 7.6));
  const baris2 = String(f.nama || 'EYANVERS') + (f.sapaan ? '  ·  ' + f.sapaan : '');
  g += `<text x="${TX}" y="${LY + 52}" font-family="${F}" font-size="14" fill="${C.redup2}">${esc(POTONG(baris2, maksHuruf))}</text>`;

  // badge status
  g += `<rect x="${BX}" y="${LY + 12}" width="${BW}" height="32" rx="16" fill="${C.aksenD}" stroke="${C.aksen}50" stroke-width="1.2"/>`;
  g += `<circle cx="${BX + 17}" cy="${LY + 28}" r="4.2" fill="${C.aksen}"/>`;
  g += `<text x="${BX + 29}" y="${LY + 33}" font-family="${F}" font-size="12.5" font-weight="bold" fill="#ffb3cf">${esc(badgeTeks)}</text>`;
  y = PY + LR * 2 + 62;

  // garis
  g += `<line x1="${PAD}" y1="${y}" x2="${W - PAD}" y2="${y}" stroke="${C.border}" stroke-width="1.2"/>`;
  y += 22;

  // ---------- 3. TIGA KARTU ANGKA ----------
  const CH = 88, G3 = 14, CW = (W - PAD * 2 - G3 * 2) / 3;
  /* FIX LABEL: 'RUNTIME' dan 'UPTIME' isinya sama (runtime bot) -> dobel.
     Sekarang: Total Fitur · Uptime · Kecepatan.
     letter-spacing dikecilkan supaya 'TOTAL FITUR' tidak renggang berlebihan. */
  /* Kolom kedua: UPTIME, atau SALURAN bila ada linknya & uptime belum berarti.
     Kotak berisi "-" atau "1s" saja terasa kosong/tidak berguna. */
  const upt = String(f.uptime || '-');
  const saluran = String(f.saluran || '').trim();
  const kolom2 = (upt === '-' || /^\d+\s*s$/.test(upt)) && saluran
    ? ['SALURAN', 'Aktif', C.aksen]
    : ['UPTIME', upt, C.teks];
  const trio = [
    ['TOTAL FITUR', String(f.totalFitur || '-'), C.teks],
    kolom2,
    ['KECEPATAN', String(f.ping || '-'), C.aksen]
  ];
  trio.forEach(([lb, vl, wr], i) => {
    const x = PAD + i * (CW + G3);
    g += `<rect x="${x}" y="${y}" width="${CW}" height="${CH}" rx="16" fill="${C.kartu}" stroke="${C.border}" stroke-width="1.3"/>`;
    g += `<rect x="${x + 16}" y="${y + 16}" width="4" height="${CH - 32}" rx="2" fill="${C.aksen}"/>`;
    g += `<text x="${x + 32}" y="${y + 30}" font-family="${F}" font-size="11" font-weight="bold" letter-spacing="0.8" fill="${C.redup}">${lb}</text>`;
    g += `<text x="${x + 32}" y="${y + 62}" font-family="${F}" font-size="${String(vl).length > 13 ? 19 : 25}" font-weight="bold" fill="${wr}">${esc(POTONG(String(vl), 16))}</text>`;
  });
  y += CH + 16;

  // ---------- 4. BARIS GANDA INFO (owner / mode / cuaca) ----------
  const info = [f.owner, f.cuaca].filter(Boolean).join('   •   ');
  if (info) {
    /* FIX LABEL: dulu labelnya SELALU "OWNER · CUACA" walau cuaca kosong,
       sehingga tampak seperti data yang gagal dimuat. Sekarang labelnya
       menyesuaikan isi yang benar-benar ada. */
    const labelInfo = [f.owner ? 'OWNER' : '', f.cuaca ? 'CUACA' : ''].filter(Boolean).join(' · ') || 'INFO';
    g += `<rect x="${PAD}" y="${y}" width="${W - PAD * 2}" height="52" rx="14" fill="${C.kartu}" stroke="${C.border}" stroke-width="1.2"/>`;
    g += `<text x="${PAD + 18}" y="${y + 22}" font-family="${F}" font-size="10.5" font-weight="bold" letter-spacing="1.6" fill="${C.redup}">${labelInfo}</text>`;
    g += `<text x="${PAD + 18}" y="${y + 42}" font-family="${F}" font-size="15" fill="${C.teks}">${esc(POTONG(info, 74))}</text>`;
    y += 66;
  }

  /* ---------- 5. KOTAK JAM / TARGET ----------
     FIX: dulu kalau f.jam kosong, yang tergambar teks fallback '--:--:--'
     memakai font MONO hasil konversi ImageMagick yang tampil sebagai deretan
     kotak '▞▞▞' (font tidak tersedia). Sekarang: pakai f.jam bila ada,
     kalau tidak pakai f.target (sudah berupa teks siap pakai), dan ikon jam
     hanya digambar bila memang ada isinya. */
  const isiJam = String(f.jam || f.target || '').trim();
  if (isiJam) {
    const pakaiMono = !!f.jam;   // target (mis. "00.06.49") lebih aman pakai font biasa
    g += `<rect x="${PAD}" y="${y}" width="${W - PAD * 2}" height="68" rx="15" fill="${C.aksenD}" stroke="${C.aksen}" stroke-width="1.5"/>`;
    g += `<circle cx="${PAD + 30}" cy="${y + 34}" r="10" fill="none" stroke="${C.aksen}" stroke-width="2.2"/>`;
    g += `<path d="M ${PAD + 30} ${y + 28} L ${PAD + 30} ${y + 34} L ${PAD + 35} ${y + 38}" stroke="${C.aksen}" stroke-width="2.2" stroke-linecap="round" fill="none"/>`;
    const fsJ = pakaiMono ? 30 : (isiJam.length > 34 ? 17 : isiJam.length > 26 ? 20 : 24);
    g += `<text x="${PAD + 52}" y="${y + 43}" font-family="${pakaiMono ? 'DejaVu Sans Mono, monospace' : F}" font-size="${fsJ}" font-weight="bold" fill="${C.aksen}">${esc(POTONG(isiJam, 46))}</text>`;
    g += `<text x="${W - PAD - 18}" y="${y + 41}" text-anchor="end" font-family="${F}" font-size="14.5" fill="${C.redup2}">${esc(f.hari || '')}${f.hari && f.tanggal ? ', ' : ''}${esc(f.tanggal || '')}</text>`;
    y += 68 + 20;
  }

  // ---------- 6. GRID 2 KOLOM: 13 KATEGORI BERNOMOR ----------
  const kat = Array.isArray(f.kategori) ? f.kategori : [];
  if (kat.length) {
    g += `<text x="${PAD}" y="${y}" font-family="${F}" font-size="11.5" font-weight="bold" letter-spacing="2" fill="${C.redup}">${esc(f.labelGrid || 'KATEGORI — BALAS NOMORNYA')}</text>`;
    y += 16;
    const KH = 40, GK = 10, KW = (W - PAD * 2 - GK) / 2;
    kat.forEach((k, i) => {
      const kol = i % 2, bar = Math.floor(i / 2);
      const x = PAD + kol * (KW + GK), yy = y + bar * (KH + GK);
      g += `<rect x="${x}" y="${yy}" width="${KW}" height="${KH}" rx="11" fill="${C.kartu}" stroke="${C.border}" stroke-width="1.1"/>`;
      g += `<rect x="${x}" y="${yy}" width="30" height="${KH}" rx="11" fill="${C.aksenD}"/>`;
      g += `<text x="${x + 15}" y="${yy + 26}" text-anchor="middle" font-family="${F}" font-size="14" font-weight="bold" fill="${C.aksen}">${i + 1}</text>`;
      g += `<text x="${x + 40}" y="${yy + 25}" font-family="${F}" font-size="13.5" font-weight="bold" fill="${C.teks}">${esc(POTONG(k.judul, 24))}</text>`;
      if (k.jumlah != null) g += `<text x="${x + KW - 12}" y="${yy + 25}" text-anchor="end" font-family="${F}" font-size="12.5" fill="${C.redup}">${k.jumlah}</text>`;
    });
    const barisKat = Math.ceil(kat.length / 2);
    y += barisKat * (KH + GK) + 10;
  }

  // footer
  if (f.kaki) {
    g += `<line x1="${PAD}" y1="${y}" x2="${W - PAD}" y2="${y}" stroke="${C.border}" stroke-width="1"/>`;
    y += 24;
    g += `<text x="${W / 2}" y="${y}" text-anchor="middle" font-family="${F}" font-size="12.5" fill="${C.redup}">${esc(POTONG(f.kaki, 60))}</text>`;
    y += 22;
  }
  y += 10;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${y}">
    <rect x="0" y="0" width="${W}" height="${y}" fill="${C.bg}"/>${g}
  </svg>`;

  const { execFile } = require('child_process');
  const os = require('os');
  const dasar = path.join(os.tmpdir(), 'kartupro-' + Date.now() + '-' + Math.floor(Math.random() * 1e6));
  const fSvg = dasar + '.svg', fPng = dasar + '.png';
  try {
    fs.writeFileSync(fSvg, svg);
    /* Kompresi cerdas: desain ini bidang datar -> palet 256 warna memotong
       ukuran sampai ~90% (2,2 MB -> 243 KB) dengan kualitas nyaris sama. */
    const fPng2 = dasar + '-pal.png';
    try {
      await new Promise((res, rej) => execFile('convert',
        ['-background', 'none', fSvg, '-depth', '8', '-colors', '256', '-dither', 'None',
         '-define', 'png:compression-level=9', fPng2], { timeout: 30000 }, e => e ? rej(e) : res()));
      const pal = fs.readFileSync(fPng2);
      if (pal.length > 2000 && pal.length < 700 * 1024) {
        try { fs.unlinkSync(fPng2); } catch (_) {}
        return pal;
      }
      try { fs.unlinkSync(fPng2); } catch (_) {}
    } catch (_) {}
    await new Promise((res, rej) => execFile('convert', ['-background', 'none', '-quality', '82', fSvg, fPng], { timeout: 30000 }, e => e ? rej(e) : res()));
    const buf = fs.readFileSync(fPng);
    return buf.length > 2000 ? buf : null;
  } catch (e) {
    console.warn('[KARTU] pro gagal:', e.message.slice(0, 70));
    return null;
  } finally {
    try { fs.unlinkSync(fSvg); } catch (_) {}
    try { fs.unlinkSync(fPng); } catch (_) {}
  }
}

module.exports = { kartuCatur, kartuLudo, kartuUlar, kartuUno, kartuDaftar, kartuTangan, kartuMenu, kartuMenuPro, kartuArcade, uraiKartu, cekMagick,
  /* diekspor untuk audit visual */ LUDO_RING, LUDO_HOME2, LUDO_BASE2, LUDO_SAFE2 };
