'use strict';
/**
 * IOS MOCKUP — mesin gambar ala zireku-canvas, dibangun murni dengan ImageMagick
 * (server ini tidak punya @napi-rs/canvas/sharp, jadi SVG + convert).
 *
 * Ciri bahasa desain yang diikuti:
 *   - status bar iOS (jam kiri, sinyal/wifi/baterai kanan)
 *   - palet WhatsApp dark: latar #0b141a, bubble masuk #202c33, teks #e9edef
 *   - header dengan tombol kembali (chevron) + judul + aksi kanan
 *   - bubble membungkus isi (hugging), waktu di pojok kanan bawah
 *   - tombol aksi berjajar (ikon + label) seperti Info Saluran
 *   - kartu info dengan judul kecil + nilai besar
 */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileP = promisify(execFile);

const C = {
  bg: '#0b141a', bg2: '#111b21', panel: '#202c33', panel2: '#26343c',
  line: '#2a3942', teks: '#e9edef', redup: '#8696a0', redup2: '#aebac1',
  hijau: '#00a884', hijauT: '#005c4b', biru: '#53bdeb', merah: '#f15c6d'
};

const F = 'DejaVu Sans, sans-serif';
const FB = 'DejaVu Sans Bold, sans-serif';
const FM = 'DejaVu Sans Mono, monospace';

function esc(t) { return String(t == null ? '' : t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c])); }

/** bungkus teks berdasarkan lebar px */
function bungkus(teks, maxPx, ps) {
  const perHuruf = ps * 0.54;
  const maks = Math.max(8, Math.floor(maxPx / perHuruf));
  const kata = String(teks).replace(/\s+/g, ' ').trim().split(' ');
  const out = [];
  let kini = '';
  for (const k of kata) {
    const c = kini ? kini + ' ' + k : k;
    if (c.length > maks && kini) { out.push(kini); kini = k; } else kini = c;
  }
  if (kini) out.push(kini);
  return out;
}

/** status bar iOS */
function statusBar(W, jam, pad = 44) {
  /* BUG YANG DIPERBAIKI: dulu bila `jam` kosong dipakai "21:20" HARD-CODE,
     sehingga gambar menampilkan jam palsu yang tidak ada hubungannya dengan
     pesan (keluhan "jam dobel / aneh"). Sekarang bila kosong, jam TIDAK
     digambar sama sekali. */
  return `
    ${jam ? `<text x="${pad}" y="62" font-family="${FB}" font-size="30" fill="${C.teks}">${esc(jam)}</text>` : ''}
    <!-- sinyal -->
    <g transform="translate(${W - 190},40)">
      ${[0, 1, 2, 3].map(i => `<rect x="${i * 13}" y="${20 - i * 5}" width="9" height="${6 + i * 5}" rx="2" fill="${C.teks}"/>`).join('')}
    </g>
    <!-- wifi -->
    <g transform="translate(${W - 132},48)">
      <path d="M 0 14 Q 18 -4 36 14" fill="none" stroke="${C.teks}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M 8 22 Q 18 12 28 22" fill="none" stroke="${C.teks}" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="18" cy="30" r="3.4" fill="${C.teks}"/>
    </g>
    <!-- baterai -->
    <g transform="translate(${W - 86},42)">
      <rect x="0" y="0" width="46" height="24" rx="7" fill="none" stroke="${C.teks}" stroke-width="2.5"/>
      <rect x="4" y="4" width="30" height="16" rx="3" fill="${C.teks}"/>
      <rect x="48" y="8" width="4" height="8" rx="2" fill="${C.teks}"/>
    </g>`;
}

/** header iOS: chevron + judul + aksi kanan */
function header(W, judul, kanan = 'Edit', y = 96) {
  return `
    <path transform="translate(40,${y})" d="M 16 0 L 0 14 L 16 28" fill="none" stroke="${C.hijau}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="${W / 2}" y="${y + 24}" text-anchor="middle" font-family="${FB}" font-size="34" fill="${C.teks}">${esc(judul)}</text>
    ${kanan ? `<text x="${W - 40}" y="${y + 24}" text-anchor="end" font-family="${F}" font-size="30" fill="${C.hijau}">${esc(kanan)}</text>` : ''}`;
}

/** avatar bulat dengan inisial / gambar */
function avatar(cx, cy, r, { nama = '', gambar = null } = {}) {
  const inisial = esc((String(nama).match(/\b\w/g) || ['Z']).slice(0, 2).join('').toUpperCase());
  let g = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${C.panel2}"/>`;
  if (gambar) {
    g += `<image x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" preserveAspectRatio="xMidYMid slice"
      clip-path="url(#av${cx})" href="data:image/jpeg;base64,${gambar.toString('base64')}"/>
      <clipPath id="av${cx}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`;
  } else {
    g += `<text x="${cx}" y="${cy + r * 0.34}" text-anchor="middle" font-family="${FB}" font-size="${Math.round(r * 0.8)}" fill="${C.redup2}">${inisial}</text>`;
  }
  return g;
}

/* ============ 1. BUBBLE CHAT iOS (pengganti .qc) ============ */
async function bubbleChat({ teks, nama, jam, judul = 'Quote', botName }) {
  const W = 720, PAD = 40;
  const ps = 30;
  const baris = bungkus(teks, W - PAD * 2 - 120, ps);
  const lh = Math.round(ps * 1.4);

  /* ==================================================================
   * BUG YANG DIPERBAIKI — "qc aneh":
   * 1) NAMA PENGIRIM TIDAK PERNAH DIGAMBAR di dalam bubble. Parameter
   *    `nama` hanya dipakai sebagai tulisan kecil "oleh Budi" di dasar
   *    gambar — padahal stiker quote WA selalu menampilkan nama di atas
   *    teks. Sekarang nama + avatar inisial digambar di dalam bubble
   *    seperti balon chat asli.
   * 2) JAM DOBEL: status bar atas (14.30) DAN sudut bubble (14.30).
   *    Sekarang jam hanya di sudut bubble (seperti WhatsApp: status bar
   *    tidak menampilkan jam di dalam bubble).
   * 3) BUBBLE DIPAKSA SELEBAR LAYAR sehingga teks pendek terlihat
   *    melompong. Sekarang lebarnya mengikuti kepanjangan teks.
   * ================================================================== */

  // lebar bubble mengikuti isi (min 260, maks selebar layar)
  const teksTerpanjang = baris.reduce((m, b) => Math.max(m, b.length), 0);
  const lebarIsi = Math.max(260, Math.min(W - PAD * 2, Math.round(teksTerpanjang * ps * 0.58) + 150));
  const bH = baris.length * lh + 96;              // + ruang nama dan jam
  const H = Math.max(460, 150 + bH + 110);

  let g = `<rect width="${W}" height="${H}" fill="#0d1a20"/>`;
  for (let i = 0; i < 10; i++) {
    g += `<circle cx="${(i * 137) % W}" cy="${(i * 211) % H}" r="${60 + (i % 3) * 40}" fill="#12262e" opacity="0.35"/>`;
  }
  /* Jam HANYA di dalam bubble. Status bar diberi string kosong supaya jam
     tidak tampil dua kali (keluhan "jam dobel"). */
  g += statusBar(W, '');
  g += header(W, judul, '');

  const bx = PAD, by = 170;
  g += `<rect x="${bx}" y="${by}" width="${lebarIsi}" height="${bH}" rx="22" fill="${C.panel}"/>`;
  // ekor gelembung di kiri-atas
  g += `<path d="M ${bx} ${by + 18} l -12 -8 l 12 -10 z" fill="${C.panel}"/>`;

  /* --- identitas pengirim: avatar bulat + nama --- */
  const AV = 46, avx = bx + 22, avy = by + 18;
  const inisial = esc((String(nama || 'Anon').match(/\b\w/g) || ['A']).slice(0, 2).join('').toUpperCase());
  g += `<circle cx="${avx + AV / 2}" cy="${avy + AV / 2}" r="${AV / 2}" fill="#2f6f5e"/>`;
  g += `<text x="${avx + AV / 2}" y="${avy + AV / 2 + 8}" text-anchor="middle" font-family="${FB}" font-size="20" fill="#eafff7">${inisial}</text>`;
  g += `<text x="${avx + AV + 14}" y="${avy + 22}" font-family="${FB}" font-size="24" fill="#7ee0b8">${esc(String(nama || 'Anon').slice(0, 24))}</text>`;

  /* --- isi pesan --- */
  const mulaiTeks = by + 44 + AV;
  baris.forEach((b, i) => {
    g += `<text x="${bx + 26}" y="${mulaiTeks + i * lh}" font-family="${F}" font-size="${ps}" fill="${C.teks}">${esc(b)}</text>`;
  });

  /* --- jam di sudut kanan bawah (satu-satunya penanda waktu di bubble) --- */
  g += `<text x="${bx + lebarIsi - 20}" y="${by + bH - 18}" text-anchor="end" font-family="${F}" font-size="20" fill="${C.redup}">${esc(jam || '')}</text>`;

  /* --- brand di dasar gambar (bukan nama pengirim lagi) --- */
  g += `<text x="${W / 2}" y="${H - 42}" text-anchor="middle" font-family="${FM}" font-size="20" fill="${C.redup}">${esc((botName || 'EYANVERS').toUpperCase())} · iOS QUOTE</text>`;
  return renderSVG(W, H, g, 'bubble');
}

/* ============ 2. INFO SALURAN / GRUP iOS ============ */
async function infoSaluran({ nama, pengikut, deskripsi, stat1 = ['Akun dijangkau', '0'], stat2 = ['Pengikut bersih', '0'], jam, gambar, tipe = 'Saluran' }) {
  const W = 720, PAD = 40;
  const dBaris = bungkus(deskripsi, W - PAD * 2 - 70, 27);
  const dH = Math.max(130, dBaris.length * 38 + 110);
  const H = 790 + dH + 360;

  let g = `<rect width="${W}" height="${H}" fill="${C.bg}"/>`;
  g += statusBar(W, jam);
  g += header(W, `Info ${tipe}`, 'Edit');

  // avatar besar
  g += avatar(W / 2, 270, 96, { nama, gambar });
  // nama
  g += `<text x="${W / 2}" y="420" text-anchor="middle" font-family="${FB}" font-size="40" fill="${C.teks}">${esc(String(nama).slice(0, 26))}</text>`;
  g += `<text x="${W / 2}" y="462" text-anchor="middle" font-family="${F}" font-size="26" fill="${C.redup}">${esc(pengikut)}</text>`;

  // 3 tombol aksi
  const by = 505, bw = (W - PAD * 2 - 30) / 3;
  const aksi = [['Teruskan', 'share'], ['Bagikan', 'up'], ['Cari', 'cari']];
  aksi.forEach(([label, ikon], i) => {
    const x = PAD + i * (bw + 15);
    g += `<rect x="${x}" y="${by}" width="${bw}" height="120" rx="16" fill="${C.panel}"/>`;
    const cx = x + bw / 2, cy = by + 44;
    const ST = `fill="none" stroke="${C.hijau}" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"`;
    if (ikon === 'share') g += `<path d="M ${cx - 18} ${cy + 18} l 0 -8 c 0 -14 10 -22 26 -22" ${ST}/><path d="M ${cx + 4} ${cy - 22} l 12 10 l -12 10" ${ST}/>`;
    if (ikon === 'up') g += `<path d="M ${cx} ${cy + 6} l 0 -22" ${ST}/><path d="M ${cx - 12} ${cy - 6} l 12 -14 l 12 14" ${ST}/><path d="M ${cx - 18} ${cy + 6} l 0 14 l 36 0 l 0 -14" ${ST}/>`;
    if (ikon === 'cari') g += `<circle cx="${cx - 3}" cy="${cy - 4}" r="14" ${ST}/><path d="M ${cx + 8} ${cy + 7} l 13 13" ${ST}/>`;
    g += `<text x="${cx}" y="${by + 98}" text-anchor="middle" font-family="${F}" font-size="24" fill="${C.teks}">${label}</text>`;
  });

  // kartu deskripsi
  const dy = by + 150;
  g += `<rect x="${PAD}" y="${dy}" width="${W - PAD * 2}" height="${dH}" rx="18" fill="${C.panel}"/>`;
  dBaris.forEach((b, i) => {
    g += `<text x="${PAD + 28}" y="${dy + 50 + i * 38}" font-family="${F}" font-size="27" fill="${C.teks}">${esc(b)}</text>`;
  });
  g += `<text x="${W - PAD - 28}" y="${dy + 54 + dBaris.length * 38}" text-anchor="end" font-family="${F}" font-size="24" fill="${C.hijau}">Lihat selengkapnya</text>`;

  // insight 2 kartu
  const iy = dy + dH + 30;
  g += `<text x="${PAD}" y="${iy + 34}" font-family="${FB}" font-size="28" fill="${C.teks}">Insight</text>`;
  const cw = (W - PAD * 2 - 20) / 2;
  [[stat1], [stat2]].forEach(([s], i) => {
    const x = PAD + i * (cw + 20);
    g += `<rect x="${x}" y="${iy + 50}" width="${cw}" height="110" rx="16" fill="${C.panel}"/>`;
    g += `<text x="${x + 24}" y="${iy + 100}" font-family="${FB}" font-size="30" fill="${C.teks}">${esc(s[1])}</text>`;
    g += `<text x="${x + 24}" y="${iy + 136}" font-family="${F}" font-size="21" fill="${C.redup}">${esc(s[0])}</text>`;
  });

  // daftar baris bawah
  const ly = iy + 190;
  ['Media dan tautan', 'Kelola penyimpanan', 'Berbintang'].forEach((t, i) => {
    const y = ly + i * 78;
    g += `<rect x="${PAD}" y="${y}" width="${W - PAD * 2}" height="70" rx="12" fill="${C.panel}" opacity="0.55"/>`;
    g += `<text x="${PAD + 26}" y="${y + 44}" font-family="${F}" font-size="26" fill="${C.teks}">${t}</text>`;
    g += `<text x="${W - PAD - 26}" y="${y + 44}" text-anchor="end" font-family="${F}" font-size="24" fill="${C.redup}">›</text>`;
  });

  return renderSVG(W, H + 40, g, 'saluran');
}

/* ============ 3. KARTU MENU / PROFIL BERGAYA iOS ============ */
async function kartuIOS({ judul, subjudul, avatarNama, gambar, barisInfo = [], statistik = [], jam, botName }) {
  const W = 720, PAD = 40;
  const infoH = barisInfo.length * 76;
  const statH = statistik.length ? 150 : 0;
  const H = 760 + infoH + statH;

  let g = `<rect width="${W}" height="${H}" fill="${C.bg}"/>`;
  g += statusBar(W, jam);
  g += header(W, judul, '');

  g += avatar(W / 2, 280, 100, { nama: avatarNama, gambar });
  g += `<text x="${W / 2}" y="432" text-anchor="middle" font-family="${FB}" font-size="40" fill="${C.teks}">${esc(String(avatarNama || botName).slice(0, 26))}</text>`;
  if (subjudul) g += `<text x="${W / 2}" y="474" text-anchor="middle" font-family="${F}" font-size="26" fill="${C.redup}">${esc(subjudul)}</text>`;

  let y = 520;
  barisInfo.forEach(([label, nilai]) => {
    g += `<rect x="${PAD}" y="${y}" width="${W - PAD * 2}" height="64" rx="14" fill="${C.panel}"/>`;
    g += `<text x="${PAD + 26}" y="${y + 42}" font-family="${F}" font-size="24" fill="${C.redup}">${esc(label)}</text>`;
    g += `<text x="${W - PAD - 26}" y="${y + 42}" text-anchor="end" font-family="${F}" font-size="26" fill="${C.teks}">${esc(nilai)}</text>`;
    y += 76;
  });

  if (statistik.length) {
    const cw = (W - PAD * 2 - (statistik.length - 1) * 16) / statistik.length;
    statistik.forEach(([l, v], i) => {
      const x = PAD + i * (cw + 16);
      g += `<rect x="${x}" y="${y}" width="${cw}" height="120" rx="16" fill="${C.panel}"/>`;
      g += `<text x="${x + 22}" y="${y + 54}" font-family="${FB}" font-size="34" fill="${C.hijau}">${esc(v)}</text>`;
      g += `<text x="${x + 22}" y="${y + 90}" font-family="${F}" font-size="20" fill="${C.redup}">${esc(l)}</text>`;
    });
    y += 140;
  }

  g += `<text x="${W / 2}" y="${H - 40}" text-anchor="middle" font-family="${FM}" font-size="19" fill="${C.line}">${esc((botName || '').toUpperCase())}</text>`;
  return renderSVG(W, H, g, 'kartu');
}

/* ---------- render SVG -> PNG ---------- */
/* Renderer: sharp (librsvg) — DIDUKUNG penuh untuk <path>, anti-alias bagus.
   ImageMagick internal TIDAK bisa menggambar <path> (semua ikon hilang),
   jadi hanya dipakai sebagai cadangan bila sharp tidak tersedia. */
let sharp = null;
try { sharp = require('sharp'); } catch (_) {}

async function renderSVG(W, H, isi, label = 'ios') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}">${isi}</svg>`;
  if (sharp) {
    try {
      return await sharp(Buffer.from(svg), { density: 96 })
        .png({ compressionLevel: 9, palette: true, colours: 256, effort: 7 })
        .toBuffer();
    } catch (e) { console.warn('[IOS] sharp gagal, pakai ImageMagick:', e.message.slice(0, 60)); }
  }
  const dasar = path.join(os.tmpdir(), `ios-${label}-${Date.now()}-${Math.floor(Math.random() * 1e6)}`);
  const fSvg = dasar + '.svg', fPng = dasar + '.png';
  try {
    fs.writeFileSync(fSvg, svg);
    await execFileP('convert', ['-background', 'none', fSvg, '-depth', '8', '-colors', '256', '-dither', 'None', '-define', 'png:compression-level=9', fPng], { timeout: 30000 });
    return fs.readFileSync(fPng);
  } finally {
    try { fs.unlinkSync(fSvg); } catch (_) {}
    try { fs.unlinkSync(fPng); } catch (_) {}
  }
}

module.exports = { bubbleChat, infoSaluran, kartuIOS, statusBar, header, avatar, C };

/* =====================================================================
 *  ZIREKU-STYLE MAKER SUITE
 *  Sumber niat: zireku-canvas. Gambar dibuat sendiri dengan SVG+ImageMagick.
 * ===================================================================== */

/* ---- 4. QRIS (standar EMVCo ID) ---- */
function crc16(buf) {
  let crc = 0xffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i] << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}
function tlv(id, val) { return id + String(val.length).padStart(2, '0') + val; }

function bangunPayloadQRIS({ merchant = 'MERCHANT', kota = 'JAKARTA', nominal = 0, nmid = 'ID' + Date.now().toString().slice(-13), acuan = '1' }) {
  const bersih = s => String(s).toUpperCase().replace(/[^A-Z0-9 ]/g, '').slice(0, 25);
  let p = tlv('00', '01') + tlv('01', nominal > 0 ? '12' : '11');
  p += tlv('26', tlv('00', 'ID.CO.QRIS.WWW') + tlv('01', nmid) + tlv('02', bersih(merchant)) + tlv('03', 'UMI'));
  p += tlv('52', '5812') + tlv('53', '360');
  if (nominal > 0) p += tlv('54', String(Math.round(nominal)));
  p += tlv('58', 'ID') + tlv('59', bersih(merchant)) + tlv('60', bersih(kota)) + tlv('61', '10110') + tlv('62', tlv('05', acuan) + tlv('07', ''));
  p += '6304';
  return p + crc16(Buffer.from(p, 'utf8'));
}

async function qris({ merchant, kota, nominal, nmid, acuan }) {
  const QRCode = require('qrcode');
  const payload = bangunPayloadQRIS({ merchant, kota, nominal, nmid, acuan });
  const qrBuf = await QRCode.toBuffer(payload, { type: 'png', width: 620, margin: 1, errorCorrectionLevel: 'M', color: { dark: '#101818', light: '#ffffff' } });
  const W = 720, H = 1160;
  const rp = nominal > 0 ? 'Rp ' + Number(nominal).toLocaleString('id-ID') : 'Nominal bebas';
  let g = `<rect width="${W}" height="${H}" rx="0" fill="#f4f6f8"/>`;
  // kartu putih
  g += `<rect x="36" y="36" width="${W - 72}" height="${H - 72}" rx="26" fill="#ffffff"/>`;
  g += `<rect x="36" y="36" width="${W - 72}" height="130" rx="26" fill="#101820"/>`;
  g += `<rect x="36" y="140" width="${W - 72}" height="26" fill="#101820"/>`;
  g += `<text x="66" y="98" font-family="${FB}" font-size="34" fill="#ffffff">QRIS</text>`;
  g += `<text x="66" y="130" font-family="${F}" font-size="20" fill="#8ea6a6">QR Code Standar Pembayaran Nasional</text>`;
  g += `<text x="${W - 70}" y="98" text-anchor="end" font-family="${FB}" font-size="24" fill="#00c78a">GPN</text>`;
  // merchant
  g += `<text x="${W / 2}" y="228" text-anchor="middle" font-family="${FB}" font-size="36" fill="#101820">${esc(merchant)}</text>`;
  g += `<text x="${W / 2}" y="262" text-anchor="middle" font-family="${F}" font-size="22" fill="#6b7c80">${esc(kota)} · NMID ${esc(nmid || '-')}</text>`;
  // QR
  g += `<rect x="86" y="292" width="${W - 172}" height="${W - 172}" rx="18" fill="#ffffff" stroke="#e3e8ea" stroke-width="2"/>`;
  g += `<image x="108" y="314" width="${W - 216}" height="${W - 216}" href="data:image/png;base64,${qrBuf.toString('base64')}"/>`;
  // nominal
  g += `<text x="${W / 2}" y="${W + 168}" text-anchor="middle" font-family="${F}" font-size="22" fill="#6b7c80">Nominal</text>`;
  g += `<text x="${W / 2}" y="${W + 214}" text-anchor="middle" font-family="${FB}" font-size="44" fill="#101820">${esc(rp)}</text>`;
  // kaki
  g += `<rect x="86" y="${W + 246}" width="${W - 172}" height="86" rx="14" fill="#f4f6f8"/>`;
  g += `<text x="${W / 2}" y="${W + 282}" text-anchor="middle" font-family="${F}" font-size="20" fill="#4d5f63">Bayar pakai aplikasi apa pun yang mendukung QRIS</text>`;
  g += `<text x="${W / 2}" y="${W + 312}" text-anchor="middle" font-family="${FM}" font-size="16" fill="#8a9a9e">crc ${payload.slice(-4)} · ${esc((acuan || '1'))}</text>`;
  return renderSVG(W, H, g, 'qris');
}

/* ---- 5. STOK AKUN (katalog produk) ---- */
async function stokAkun({ judul = 'STOK AKUN', items = [], jam, gambar }) {
  const W = 720, PAD = 40;
  const perBaris = Math.min(3, items.length) || 1;
  const kartuW = (W - PAD * 2 - (perBaris - 1) * 16) / perBaris;
  const kartuH = 200;
  const barisN = Math.ceil(items.length / perBaris);
  const H = 400 + barisN * (kartuH + 16) + 90;
  let g = `<rect width="${W}" height="${H}" fill="${C.bg}"/>`;
  g += statusBar(W, jam);
  g += `<text x="${PAD}" y="170" font-family="${FB}" font-size="40" fill="${C.teks}">${esc(judul)}</text>`;
  g += `<text x="${W - PAD}" y="170" text-anchor="end" font-family="${F}" font-size="22" fill="${C.hijau}">${items.length} item</text>`;
  items.forEach((it, i) => {
    const x = PAD + (i % perBaris) * (kartuW + 16);
    const y = 210 + Math.floor(i / perBaris) * (kartuH + 16);
    g += `<rect x="${x}" y="${y}" width="${kartuW}" height="${kartuH}" rx="18" fill="${C.panel}"/>`;
    g += `<rect x="${x}" y="${y}" width="${kartuW}" height="4" rx="2" fill="${C.hijau}"/>`;
    g += `<text x="${x + 20}" y="${y + 52}" font-family="${F}" font-size="22" fill="${C.teks}">${esc(String(it.nama || '-').slice(0, 18))}</text>`;
    g += `<text x="${x + 20}" y="${y + 92}" font-family="${FB}" font-size="26" fill="${C.hijau}">${esc(it.harga || '-')}</text>`;
    const stok = it.stok != null ? Number(it.stok) : 0;
    const warna = stok > 0 ? C.hijau : C.merah;
    g += `<rect x="${x + 20}" y="${y + 118}" width="76" height="30" rx="15" fill="${warna}" opacity="0.16"/>`;
    g += `<text x="${x + 58}" y="${y + 139}" text-anchor="middle" font-family="${FB}" font-size="17" fill="${warna}">${stok > 0 ? 'STOK ' + stok : 'HABIS'}</text>`;
    if (it.ket) g += `<text x="${x + 20}" y="${y + 176}" font-family="${F}" font-size="17" fill="${C.redup}">${esc(String(it.ket).slice(0, 20))}</text>`;
  });
  g += `<text x="${W / 2}" y="${H - 40}" text-anchor="middle" font-family="${FM}" font-size="18" fill="${C.line}">KATALOG • HUBUNGI ADMIN UNTUK ORDER</text>`;
  return renderSVG(W, H, g, 'stok');
}

/* ---- 6. TESTIMONI (chat + rating + terverifikasi) ---- */
async function testi({ items = [], judul = 'TESTIMONI PEMBELI', jam, bintang = 5 }) {
  const W = 720, PAD = 36;
  const kartu = items.map(it => {
    const baris = bungkus(it.isi || '', W - PAD * 2 - 120, 26);
    return { ...it, baris, h: 130 + baris.length * 36 };
  });
  const H = 240 + kartu.reduce((a, k) => a + k.h + 20, 0) + 50;
  let g = `<rect width="${W}" height="${H}" fill="${C.bg}"/>`;
  g += statusBar(W, jam);
  g += `<text x="${PAD}" y="164" font-family="${FB}" font-size="36" fill="${C.teks}">${esc(judul)}</text>`;
  g += `<text x="${PAD}" y="200" font-family="${F}" font-size="22" fill="${C.redup}">${'★'.repeat(bintang)}  ${items.length} ulasan terverifikasi</text>`;
  let y = 230;
  kartu.forEach((k, i) => {
    g += `<rect x="${PAD}" y="${y}" width="${W - PAD * 2}" height="${k.h}" rx="18" fill="${C.panel}"/>`;
    g += avatar(PAD + 52, y + 52, 30, { nama: k.nama || 'Pembeli' });
    g += `<text x="${PAD + 96}" y="${y + 44}" font-family="${FB}" font-size="24" fill="${C.teks}">${esc(String(k.nama || 'Pembeli').slice(0, 20))}</text>`;
    g += `<text x="${PAD + 96}" y="${y + 74}" font-family="${F}" font-size="18" fill="${C.redup}">${esc(k.tanggal || 'baru saja')} · ★ ${esc(k.rating || '5.0')}</text>`;
    // centang terverifikasi
    g += `<g transform="translate(${W - PAD - 46},${y + 30})"><circle cx="0" cy="0" r="15" fill="${C.hijau}"/><path d="M -7 0 l 5 6 l 9 -11" fill="none" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    k.baris.forEach((b, j) => {
      g += `<text x="${PAD + 26}" y="${y + 118 + j * 36}" font-family="${F}" font-size="26" fill="${C.redup2}">${esc(b)}</text>`;
    });
    y += k.h + 20;
  });
  g += `<text x="${W / 2}" y="${H - 34}" text-anchor="middle" font-family="${FM}" font-size="18" fill="${C.line}">TESTIMONI ASLI PEMBELI</text>`;
  return renderSVG(W, H, g, 'testi');
}

/* ---- 7. CLUB QUOTES (kutipan kartu 4:5) ---- */
async function clubQuote({ teks, penulis = 'Anonim', klub = 'CLUB', jam, tema = 'hijau' }) {
  const W = 720, H = 900;
  const ps = teks.length > 150 ? 34 : teks.length > 90 ? 40 : 46;
  const baris = bungkus(teks, W - 140, ps);
  const lh = Math.round(ps * 1.42);
  const mulaiY = H / 2 - (baris.length * lh) / 2;
  const pasangan = {
    hijau: ['#05160f', '#0b3f2e', '#00e58f'],
    biru: ['#04101c', '#0a3050', '#4cc9f0'],
    ungu: ['#120618', '#3a0d52', '#c77dff'],
    emas: ['#150f02', '#3d2c05', '#ffd60a'],
    merah: ['#1a0508', '#4a0d16', '#ff5c7a']
  }[tema] || ['#05160f', '#0b3f2e', '#00e58f'];

  let g = `<defs><linearGradient id="gq" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="${pasangan[0]}"/><stop offset="1" stop-color="${pasangan[1]}"/></linearGradient></defs>`;
  g += `<rect width="${W}" height="${H}" fill="url(#gq)"/>`;
  // pola lingkaran
  for (let i = 0; i < 7; i++) g += `<circle cx="${(i * 191) % W}" cy="${(i * 263) % H}" r="${70 + (i % 3) * 55}" fill="${pasangan[2]}" opacity="0.05"/>`;
  g += statusBar(W, jam, 40);
  // tanda kutip besar
  g += `<text x="70" y="${mulaiY - 50}" font-family="${FB}" font-size="150" fill="${pasangan[2]}" opacity="0.28">&#8220;</text>`;
  baris.forEach((b, i) => {
    g += `<text x="70" y="${mulaiY + i * lh}" font-family="${FB}" font-size="${ps}" fill="#f4fffb">${esc(b)}</text>`;
  });
  g += `<rect x="70" y="${mulaiY + baris.length * lh + 10}" width="72" height="5" rx="2" fill="${pasangan[2]}"/>`;
  g += `<text x="70" y="${mulaiY + baris.length * lh + 66}" font-family="${FB}" font-size="26" fill="${pasangan[2]}">${esc(String(penulis).slice(0, 26))}</text>`;
  g += `<text x="70" y="${mulaiY + baris.length * lh + 98}" font-family="${F}" font-size="19" fill="#a8c8bd">${esc(klub)}</text>`;
  g += `<text x="${W - 40}" y="${H - 36}" text-anchor="end" font-family="${FM}" font-size="17" fill="${pasangan[2]}" opacity="0.7">CLUB QUOTES</text>`;
  return renderSVG(W, H, g, 'club');
}

/* ---- 8. SETUP GAMING (thumbnail 9:16) ---- */
async function setupGaming({ judul = 'SETUP GAMING', sub = 'spesifikasi & gear', spek = [], jam }) {
  const W = 720, H = 1280;
  let g = `<rect width="${W}" height="${H}" fill="#070b12"/>`;
  for (let i = 0; i < 6; i++) g += `<circle cx="${(i * 173) % W}" cy="${(i * 291) % H}" r="${90 + (i % 3) * 60}" fill="${i % 2 ? '#0f2b45' : '#131a33'}" opacity="0.55"/>`;
  g += statusBar(W, jam);
  g += `<text x="40" y="200" font-family="${FB}" font-size="46" fill="#ffffff">${esc(String(judul).slice(0, 20))}</text>`;
  g += `<text x="40" y="240" font-family="${F}" font-size="24" fill="#7fa8c8">${esc(sub)}</text>`;
  g += `<rect x="40" y="270" width="120" height="5" rx="2" fill="#00e58f"/>`;
  let y = 340;
  spek.slice(0, 8).forEach(([label, nilai]) => {
    g += `<rect x="40" y="${y}" width="${W - 80}" height="86" rx="16" fill="#101a29"/>`;
    g += `<rect x="40" y="${y}" width="5" height="86" rx="2" fill="#00e58f"/>`;
    g += `<text x="70" y="${y + 36}" font-family="DejaVu Sans, sans-serif" font-size="19" fill="#7fa8c8">${esc(String(label).toUpperCase())}</text>`;
    g += `<text x="70" y="${y + 66}" font-family="${FB}" font-size="26" fill="#e8f4ff">${esc(String(nilai).slice(0, 34))}</text>`;
    y += 100;
  });
  g += `<text x="${W / 2}" y="${H - 40}" text-anchor="middle" font-family="${FM}" font-size="18" fill="#2b4055">SETUP GAMING • 2026</text>`;
  return renderSVG(W, H, g, 'setup');
}

/* ---- 9. FAKE GC (tangkapan percakapan grup) ---- */
async function fakeGC({ judul = 'Grup', pesan = [], jam, wallpaper = null }) {
  const W = 720, PAD = 30;
  const blok = pesan.map(p => {
    const baris = bungkus(p.teks, W - PAD * 2 - 130, 26);
    return { ...p, baris, h: baris.length * 36 + (p.nama ? 52 : 26) };
  });
  const H = 200 + blok.reduce((a, b) => a + b.h + 14, 0) + 40;
  let g = `<rect width="${W}" height="${H}" fill="${C.bg}"/>`;
  if (wallpaper) g += `<image width="${W}" height="${H}" opacity="0.14" preserveAspectRatio="xMidYMid slice" href="data:image/jpeg;base64,${wallpaper.toString('base64')}"/>`;
  g += statusBar(W, jam);
  // header grup
  g += `<rect x="0" y="86" width="${W}" height="86" fill="${C.bg2}"/>`;
  g += `<g transform="translate(28,112)" fill="none" stroke="${C.teks}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M 14 0 L 0 13 L 14 26"/></g>`;
  g += avatar(96, 129, 26, { nama: judul });
  g += `<text x="140" y="122" font-family="${FB}" font-size="26" fill="${C.teks}">${esc(String(judul).slice(0, 22))}</text>`;
  g += `<text x="140" y="152" font-family="${F}" font-size="19" fill="${C.redup}">${pesan.length} anggota aktif</text>`;
  let y = 200;
  blok.forEach(p => {
    const masuk = !p.dariSaya;
    const bx = masuk ? PAD : W - PAD - (W - PAD * 2 - 130);
    const bw = W - PAD * 2 - 130;
    g += `<rect x="${bx}" y="${y}" width="${bw}" height="${p.h}" rx="16" fill="${masuk ? C.panel : C.hijauT}"/>`;
    if (masuk && p.nama) g += `<text x="${bx + 18}" y="${y + 30}" font-family="${FB}" font-size="20" fill="${C.biru}">${esc(String(p.nama).slice(0, 18))}</text>`;
    p.baris.forEach((b, i) => {
      g += `<text x="${bx + 18}" y="${y + (p.nama ? 62 : 38) + i * 36}" font-family="${F}" font-size="26" fill="${C.teks}">${esc(b)}</text>`;
    });
    g += `<text x="${bx + bw - 14}" y="${y + p.h - 10}" text-anchor="end" font-family="${F}" font-size="18" fill="${C.redup}">${esc(p.jam || '')}${masuk ? '' : ' \u2713\u2713'}</text>`;
    y += p.h + 14;
  });
  return renderSVG(W, H, g, 'fakegc');
}

module.exports.qris = qris;
module.exports.stokAkun = stokAkun;
module.exports.testi = testi;
module.exports.clubQuote = clubQuote;
module.exports.setupGaming = setupGaming;
module.exports.fakeGC = fakeGC;
module.exports.bangunPayloadQRIS = bangunPayloadQRIS;
module.exports.crc16 = crc16;
