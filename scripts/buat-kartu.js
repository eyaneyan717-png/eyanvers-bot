'use strict';
/* ============================================================================
 * scripts/buat-kartu.js — MEMBUAT GAMBAR SETIAP KARTU UNO
 *
 * Semua kartu digambar dari KODE (SVG -> PNG, lewat `sharp`), bukan hasil AI:
 * bentuk, warna, dan simbolnya pasti (angka 7 ya 7, kartu +10 ya +10).
 * Hasilnya dipakai bot untuk mengirim TANGAN PEMAIN sebagai gambar di DM.
 *
 * Keluaran: assets/kartu/<grup>/<KODE>.png  (220x330)
 *   classic/       -> 54 kartu (R/Y/G/B: 0-9, S, R, D2 + W, W4)
 *   flip-terang/   -> 54 kartu (1-9, D1, S, R, F + W, W2)
 *   flip-gelap/    -> 54 kartu (warna pink/teal/oranye/ungu, D5, K, WDC)
 *   nomercy/       -> 69 kartu (0-9, S, R, D2, D4, DA, K + W, WR4, WD6, WD10, WCR)
 *
 * Jalankan sekali: node scripts/buat-kartu.js
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const { balikKode } = require('../lib/uno2');   // peta sisi terang <-> gelap (sama dengan mesin)

const KELUARAN = path.join(__dirname, '..', 'assets', 'kartu');
const W = 220;
const H = 330;

const WARNA = {
  merah: '#d32f2f', kuning: '#f5b800', hijau: '#2e7d32', biru: '#1565c0',
  /* sisi gelap FLIP */
  pink: '#e0166f', oranye: '#e2600a', teal: '#0d8f80', ungu: '#6a1b9a'
};
const HURUF = { R: 'merah', Y: 'kuning', G: 'hijau', B: 'biru' };
const HURUF_GELAP = { R: 'pink', Y: 'oranye', G: 'teal', B: 'ungu' };

const timpa = (w) => (w === 'kuning' || w === 'oranye' ? '#3a2a00' : '#ffffff');

/* ---------------- simbol (digambar, bukan font) ---------------- */
function simbol(nilai, warna) {
  const t = (isi, ukuran, y = 0, tebal = 'bold') =>
    `<text x="0" y="${y}" font-family="DejaVu Sans" font-size="${ukuran}" font-weight="${tebal}" ` +
    `fill="${warna}" text-anchor="middle" dominant-baseline="central">${isi}</text>`;

  switch (nilai) {
    case 'S': /* skip / lewati */
      return `<g stroke="${warna}" stroke-width="18" fill="none">
        <circle cx="0" cy="0" r="46"/>
        <line x1="-33" y1="33" x2="33" y2="-33"/>
      </g>`;
    case 'K': /* skip semua */
      return `<g fill="${warna}">${t('SKIP', 30, -46)}${t('SEMUA', 36, 0)}${t('ALL', 20, 44, 'normal')}</g>`;
    case 'R': /* reverse */
      return `<g fill="${warna}">
        <rect x="-38" y="4" width="52" height="14" rx="7"/>
        <path d="M 8 -8 L 40 11 L 8 30 Z"/>
        <rect x="-14" y="-18" width="52" height="14" rx="7"/>
        <path d="M -8 -30 L -40 -11 L -8 8 Z" transform="translate(0,0)"/>
      </g>`;
    case 'F': /* kartu flip */
      return `<g stroke="${warna}" stroke-width="15" fill="none">
        <path d="M 6 -42 A 42 42 0 1 1 -34 22"/>
      </g>
      <path d="M 6 -62 L 26 -38 L -8 -34 Z" fill="${warna}"/>`;
    case 'DA': /* buang semua */
      return `<g fill="${warna}">${t('BUANG', 30, -34)}${t('SEMUA', 40, 12)}</g>`;
    case 'W': case 'W2': case 'W4': case 'WDC': case 'WR4': case 'WD6': case 'WD10': case 'WCR': {
      const blok = `<g>
        <rect x="-34" y="-46" width="46" height="42" rx="8" fill="#e53935"/>
        <rect x="4" y="-46" width="46" height="42" rx="8" fill="#f9a825"/>
        <rect x="-34" y="4" width="46" height="42" rx="8" fill="#1e88e5"/>
        <rect x="4" y="4" width="46" height="42" rx="8" fill="#43a047"/>
      </g>`;
      if (nilai === 'W') return blok;
      if (nilai === 'WCR') {
        return `<g transform="translate(0,-6)">
          <path d="M 0 0 L 0 -48 A 48 48 0 0 1 48 0 Z" fill="#e53935"/>
          <path d="M 0 0 L 48 0 A 48 48 0 0 1 0 48 Z" fill="#f9a825"/>
          <path d="M 0 0 L 0 48 A 48 48 0 0 1 -48 0 Z" fill="#1e88e5"/>
          <path d="M 0 0 L -48 0 A 48 48 0 0 1 0 -48 Z" fill="#43a047"/>
          <circle cx="0" cy="0" r="12" fill="#111"/>
        </g>${t('WARNA', 22, 62)}`;
      }
      const label = { W2: '+2', W4: '+4', WD6: '+6', WD10: '+10', WDC: 'COLOR', WR4: '+4' }[nilai] || '';
      const atas = nilai === 'WR4'
        ? `<g transform="translate(0,-70) scale(0.42)">
             <g fill="#fff"><rect x="-38" y="4" width="52" height="14" rx="7"/>
             <path d="M 8 -8 L 40 11 L 8 30 Z"/>
             <rect x="-14" y="-18" width="52" height="14" rx="7"/>
             <path d="M -8 -30 L -40 -11 L -8 8 Z"/></g></g>`
        : '';
      return `${atas}<g transform="translate(0,-14) scale(0.78)">${blok}</g>${label ? t(label, nilai === 'WD10' ? 46 : 52, 66) : ''}`;
    }
    case 'D1': return `${t('DRAW', 30, -30)}${t('SATU', 44, 26)}`;
    case 'D5': return `${t('DRAW', 30, -30)}${t('LIMA', 44, 26)}`;
    case 'D2': return t('+2', 96);
    case 'D4': return t('+4', 96);
    case 'D6': return t('+6', 96);
    default: return t(nilai, nilai.length > 1 ? 74 : 118);   /* angka 0-9 */
  }
}

/* ---------------- satu kartu ---------------- */
function svgKartu(kode, opsi = {}) {
  const gelap = !!opsi.gelap;
  let warna = '#141414';
  let isi = '#141414';
  let nilai = kode;
  if (/^[RYGB]/.test(kode)) {
    const w = gelap ? HURUF_GELAP[kode[0]] : HURUF[kode[0]];
    warna = WARNA[w];
    isi = warna;
    nilai = kode.slice(1);
  }

  const wild = /^W/.test(kode);
  const teksWarna = '#ffffff';                 // teks di luar elips (pojok)
  const tengah = '#ffffff';                    // elips putih
  const simbolWarna = wild ? '#141414' : warna; // simbol DI DALAM elips

  const LABEL_POJOK = {
    W: 'WILD', W2: '+2', W4: '+4', WDC: 'COLOR', WR4: '+4', WD6: '+6', WD10: '+10', WCR: 'WARNA'
  };
  const labelPojok = wild ? (LABEL_POJOK[nilai] || nilai) : nilai;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" rx="24" fill="${isi}"/>
  <rect x="9" y="9" width="${W - 18}" height="${H - 18}" rx="18" fill="none" stroke="${tengah}" stroke-width="6" opacity="0.95"/>
  <g transform="translate(${W / 2},${H / 2}) rotate(-20)">
    <ellipse rx="76" ry="108" fill="${tengah}"/>
  </g>
  <g transform="translate(${W / 2},${H / 2})">
    ${simbol(nilai, simbolWarna)}
  </g>
  <text x="26" y="44" font-family="DejaVu Sans" font-size="${labelPojok.length > 2 ? 20 : 28}" font-weight="bold" fill="${teksWarna}">${labelPojok}</text>
  <g transform="rotate(180 ${W / 2} ${H / 2})"><text x="26" y="44" font-family="DejaVu Sans" font-size="${labelPojok.length > 2 ? 20 : 28}" font-weight="bold" fill="${teksWarna}">${labelPojok}</text></g>
</svg>`;
}

/* ---------------- daftar kartu per grup ---------------- */
function daftarKartu() {
  const klasik = [];
  for (const h of ['R', 'Y', 'G', 'B']) {
    for (let n = 0; n <= 9; n++) klasik.push(h + n);
    for (const a of ['S', 'R', 'D2']) klasik.push(h + a);
  }
  klasik.push('W', 'W4');

  const flipTerang = [];
  for (const h of ['R', 'Y', 'G', 'B']) {
    for (let n = 1; n <= 9; n++) flipTerang.push(h + n);
    for (const a of ['D1', 'S', 'R', 'F']) flipTerang.push(h + a);
  }
  flipTerang.push('W', 'W2');

  const nomercy = [];
  for (const h of ['R', 'Y', 'G', 'B']) {
    for (let n = 0; n <= 9; n++) nomercy.push(h + n);
    for (const a of ['S', 'R', 'D2', 'D4', 'DA', 'K']) nomercy.push(h + a);
  }
  nomercy.push('W', 'WR4', 'WD6', 'WD10', 'WCR');

  /* sisi gelap = kode hasil balik (RD1 -> RD5, RS -> RK, W2 -> WDC, …),
     persis seperti yang dipakai mesin setelah kartu FLIP dimainkan */
  const flipGelap = flipTerang.map(balikKode);

  return {
    'classic': { daftar: klasik, gelap: false },
    'flip-terang': { daftar: flipTerang, gelap: false },
    'flip-gelap': { daftar: flipGelap, gelap: true },
    'nomercy': { daftar: nomercy, gelap: false }
  };
}

(async () => {
  const semua = daftarKartu();
  let total = 0;
  for (const [grup, info] of Object.entries(semua)) {
    const dir = path.join(KELUARAN, grup);
    fs.mkdirSync(dir, { recursive: true });
    for (const kode of info.daftar) {
      const svg = svgKartu(kode, { gelap: info.gelap });
      const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer();
      fs.writeFileSync(path.join(dir, kode + '.png'), png);
      total++;
    }
    console.log(`✅ ${grup}: ${info.daftar.length} kartu`);
  }
  console.log(`\nTotal ${total} gambar kartu di ${KELUARAN}`);
})();
