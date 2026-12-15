'use strict';
/* ============================================================================
 * KARTU PROFIL OWNER (gambar "OWNER CARD")
 *
 * Kenapa ada: perintah `.owner` dulu hanya mengirim vCard polos — tidak ada
 * profil, tidak ada info, tidak ada yang bisa dilihat. Sekarang `.owner`
 * mengirim KARTU GAMBAR profil owner (PNG, digambar langsung dengan
 * @napi-rs/canvas) berisi nama, nomor, peran, motto, statistik bot, kontak &
 * tautan, plus badge — lalu caption teks panjang + vCard + tombol aksi.
 *
 * Catatan teknis:
 *   - Font dari assets/zireku/font (Inter & Poppins, lisensi OFL) didaftarkan
 *     ke GlobalFonts supaya hasil render sama di server mana pun.
 *   - Emoji TIDAK dipakai di dalam gambar: server sering tidak punya font
 *     emoji berwarna, jadi emoji berubah jadi kotak/kotak putih. Semua ikon
 *     digambar sebagai bentuk vektor (lingkaran, garis, tanda centang).
 *   - Semua teks dipotong (POTONG) supaya tidak menabrak tepi kartu.
 * ========================================================================== */
const path = require('path');
const fs = require('fs');
const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas');

const FONT_DIR = path.join(__dirname, '..', 'assets', 'zireku', 'font');
let fontSiap = false;
function daftarFont() {
  if (fontSiap) return;
  fontSiap = true;
  const peta = [
    ['Inter-Regular.ttf', 'Inter'],
    ['Inter-Medium.ttf', 'Inter'],
    ['Inter-SemiBold.ttf', 'Inter Semi'],
    ['InterDisplay-Bold.ttf', 'Inter Bold'],
    ['InterDisplay-SemiBold.ttf', 'Inter Semi'],
    ['Poppins-Bold.ttf', 'Poppins'],
    ['Anton-Regular.ttf', 'Anton']
  ];
  for (const [file, alias] of peta) {
    const p = path.join(FONT_DIR, file);
    try {
      if (fs.existsSync(p)) {
        GlobalFonts.registerFromPath(p, alias);
        GlobalFonts.registerFromPath(p);
      }
    } catch (_) {}
  }
}

const esc = s => String(s == null ? '' : s);
const POTONG = (s, n) => {
  s = String(s == null ? '' : s);
  return s.length > n ? s.slice(0, Math.max(1, n - 1)) + '…' : s;
};
const rupiah = n => Number(n || 0).toLocaleString('id-ID');

/* ---------------- helper gambar ---------------- */
function bulat(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function gradLin(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  return g;
}

function glow(ctx, x, y, r, warna, alfa) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, warna);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save();
  ctx.globalAlpha = alfa;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Teks rata tengah dengan jarak baris opsional */
function teksTengah(ctx, isi, x, y, font, warna, maxLebar) {
  ctx.font = font;
  ctx.fillStyle = warna;
  ctx.textAlign = 'center';
  ctx.fillText(POTONG(isi, maxLebar || 60), x, y);
  ctx.textAlign = 'left';
}

/** Ikon centang vektor (badge verified) */
function centang(ctx, cx, cy, r) {
  ctx.save();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(3, r * 0.22);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy + r * 0.02);
  ctx.lineTo(cx - r * 0.08, cy + r * 0.36);
  ctx.lineTo(cx + r * 0.46, cy - r * 0.32);
  ctx.stroke();
  ctx.restore();
}

/** Titik-titik halus sebagai tekstur latar */
function tekstur(ctx, W, H) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let x = 24; x < W; x += 36) {
    for (let y = 24; y < H; y += 36) {
      ctx.beginPath();
      ctx.arc(x, y, 1.15, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

const W = 1080;
const H_MIN = 1380;   // tinggi minimum kartu; sisanya menyesuaikan jumlah baris info
const PAD = 72;

/**
 * Gambar kartu profil owner.
 * @param {object} d
 * @param {string} d.nama        nama owner
 * @param {string} d.nomor       nomor WA owner (62…)
 * @param {string} d.peran       mis. "OWNER & DEVELOPER"
 * @param {string} d.motto       kalimat singkat
 * @param {Buffer} [d.foto]      foto profil (JPEG/PNG) — opsional
 * @param {Array}  [d.stats]     [{ label, nilai }] maks 3
 * @param {Array}  [d.info]      [{ label, nilai }] maks 6
 * @param {Array}  [d.badge]     deretan badge teks
 * @param {string} [d.kaki]      teks footer kiri
 * @param {string} [d.kananKaki] teks footer kanan
 * @returns {Promise<Buffer>} PNG
 */
async function buatKartuOwner(d = {}) {
  daftarFont();
  const nama = esc(d.nama || 'Owner');
  const nomor = String(d.nomor || '').replace(/[^0-9]/g, '');
  const peran = esc(d.peran || 'OWNER & DEVELOPER');
  const motto = esc(d.motto || 'Terima kasih sudah memakai bot ini.');
  const stats = (d.stats || []).slice(0, 3);
  const info = (d.info || []).slice(0, 6);
  const badge = (d.badge || []).slice(0, 4);

  /* tinggi kartu menyesuaikan jumlah baris info supaya tidak ada lubang kosong
     besar saat kontak/tautan yang diisi sedikit */
  const H = Math.max(H_MIN, 960 + info.length * 72 + 30 + 42 + 150);

  const c = createCanvas(W, H);
  const ctx = c.getContext('2d');

  /* ---- latar ---- */
  ctx.fillStyle = gradLin(ctx, 0, 0, W, H, [
    [0, '#070a16'], [0.45, '#0d1330'], [1, '#190e2b']
  ]);
  ctx.fillRect(0, 0, W, H);
  glow(ctx, 900, 90, 620, '#ff3d7f', 0.42);
  glow(ctx, 120, H - 300, 640, '#3d6bff', 0.38);
  glow(ctx, 540, 640, 720, '#7b3dff', 0.16);
  tekstur(ctx, W, H);

  /* ---- bar atas: wordmark + label kartu ---- */
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(PAD + 9, 96, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.font = '700 30px Poppins';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(POTONG(String(d.botName || 'EYANVERS').toUpperCase(), 16), PAD + 32, 107);

  const labelKartu = 'OWNER CARD';
  ctx.font = '700 22px Inter Semi';
  const lebarLabel = ctx.measureText(labelKartu).width;
  const pilW = lebarLabel + 46;
  bulat(ctx, W - PAD - pilW, 74, pilW, 44, 22);
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.textAlign = 'center';
  ctx.fillText(labelKartu, W - PAD - pilW / 2, 103);
  ctx.textAlign = 'left';

  /* ---- avatar ---- */
  const cx = W / 2;
  const cy = 320;
  const r = 118;
  /* cincin gradient */
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r + 7, 0, Math.PI * 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = gradLin(ctx, cx - r, cy - r, cx + r, cy + r, [
    [0, '#ff4d8d'], [0.5, '#a06bff'], [1, '#4d9dff']
  ]);
  ctx.stroke();
  ctx.restore();

  /* isi avatar: foto kalau ada, kalau tidak monogram */
  let fotoImg = null;
  if (d.foto) {
    try { fotoImg = await loadImage(d.foto); } catch (_) { fotoImg = null; }
  }
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (fotoImg) {
    const s = Math.max((r * 2) / fotoImg.width, (r * 2) / fotoImg.height);
    const w2 = fotoImg.width * s;
    const h2 = fotoImg.height * s;
    ctx.drawImage(fotoImg, cx - w2 / 2, cy - h2 / 2, w2, h2);
  } else {
    ctx.fillStyle = gradLin(ctx, cx - r, cy - r, cx + r, cy + r, [
      [0, '#2a2f66'], [1, '#161a38']
    ]);
    ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
    ctx.font = '700 108px Poppins';
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(POTONG(nama.trim()[0] || 'E', 1).toUpperCase(), cx, cy + 4);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
  }
  ctx.restore();

  /* badge verified di pojok avatar */
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx + 86, cy + 84, 34, 0, Math.PI * 2);
  ctx.fillStyle = gradLin(ctx, cx + 52, cy + 50, cx + 120, cy + 118, [
    [0, '#39d0ff'], [1, '#2f6bff']
  ]);
  ctx.fill();
  ctx.strokeStyle = 'rgba(7,10,22,0.9)';
  ctx.lineWidth = 5;
  ctx.stroke();
  centang(ctx, cx + 86, cy + 84, 34);
  ctx.restore();

  /* ---- nama, nomor, peran ---- */
  teksTengah(ctx, nama.toUpperCase(), cx, 512, '700 76px Poppins', '#ffffff', 18);
  teksTengah(ctx, '@' + nomor, cx, 562, '500 32px Inter', '#93a4ff', 22);

  /* pil peran */
  ctx.font = '700 26px Poppins';
  const peranW = Math.min(W - PAD * 2, ctx.measureText(peran).width + 72);
  const peranY = 602;
  bulat(ctx, cx - peranW / 2, peranY, peranW, 58, 29);
  ctx.fillStyle = gradLin(ctx, cx - peranW / 2, peranY, cx + peranW / 2, peranY + 58, [
    [0, '#ff4d8d'], [0.55, '#b06bff'], [1, '#4d9dff']
  ]);
  ctx.fill();
  ctx.fillStyle = '#0b0a18';
  ctx.textAlign = 'center';
  ctx.fillText(POTONG(peran, 34), cx, peranY + 40);
  ctx.textAlign = 'left';

  /* motto */
  teksTengah(ctx, '"' + POTONG(motto, 62) + '"', cx, 712, '400 28px Inter', 'rgba(226,232,255,0.86)', 84);

  /* ---- kotak statistik ---- */
  if (stats.length) {
    const gap = 22;
    const semuaW = W - PAD * 2;
    const bw = (semuaW - gap * (stats.length - 1)) / stats.length;
    const by = 760;
    const bh = 148;
    stats.forEach((s, i) => {
      const x = PAD + i * (bw + gap);
      bulat(ctx, x, by, bw, bh, 26);
      ctx.fillStyle = 'rgba(255,255,255,0.055)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.10)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = 'center';
      const nilaiStat = POTONG(s.nilai == null ? '-' : s.nilai, 14);
      let ukuran = 46;
      ctx.font = `600 ${ukuran}px Inter Bold`;
      while (ctx.measureText(nilaiStat).width > bw - 44 && ukuran > 24) {
        ukuran -= 2;
        ctx.font = `600 ${ukuran}px Inter Bold`;
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillText(nilaiStat, x + bw / 2, by + 74);
      ctx.font = '500 22px Inter';
      ctx.fillStyle = '#8b98c9';
      ctx.fillText(POTONG(String(s.label || '').toUpperCase(), 18), x + bw / 2, by + 116);
      ctx.textAlign = 'left';
    });
  }

  /* ---- daftar info ---- */
  let y = 960;
  ctx.font = '700 22px Inter Semi';
  ctx.fillStyle = '#7f8ec4';
  ctx.fillText('KONTAK & TAUTAN', PAD, y);
  /* garis gradient tipis di kanan judul */
  ctx.fillStyle = gradLin(ctx, PAD + 220, y, W - PAD, y, [
    [0, 'rgba(255,255,255,0.22)'], [1, 'rgba(255,255,255,0)']
  ]);
  ctx.fillRect(PAD + 220, y - 8, W - PAD * 2 - 220, 2);

  y += 18;
  const barisH = 72;
  info.forEach((row, i) => {
    const ry = y + i * barisH;
    if (i % 2 === 0) {
      bulat(ctx, PAD - 18, ry + 4, W - PAD * 2 + 36, barisH - 8, 18);
      ctx.fillStyle = 'rgba(255,255,255,0.035)';
      ctx.fill();
    }
    ctx.font = '500 24px Inter';
    ctx.fillStyle = '#8794c4';
    ctx.textAlign = 'left';
    ctx.fillText(POTONG(String(row.label || '').toUpperCase(), 22), PAD + 6, ry + 45);
    const nilai = String(row.nilai == null ? '-' : row.nilai);
    ctx.font = nilai.length > 26 ? '600 24px Inter Bold' : '600 30px Inter Bold';
    ctx.fillStyle = '#eef2ff';
    ctx.textAlign = 'right';
    ctx.fillText(POTONG(nilai, 40), W - PAD - 6, ry + 45);
    ctx.textAlign = 'left';
  });

  /* ---- badge ---- */
  let by2 = y + info.length * barisH + 30;
  let bx = PAD;
  ctx.font = '700 21px Inter Semi';
  for (const b of badge) {
    const t = POTONG(String(b).toUpperCase(), 20);
    const wB = ctx.measureText(t).width + 40;
    if (bx + wB > W - PAD) break;
    bulat(ctx, bx, by2, wB, 42, 21);
    ctx.strokeStyle = 'rgba(147,164,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(147,164,255,0.14)';
    ctx.fill();
    ctx.fillStyle = '#c9d4ff';
    ctx.fillText(t, bx + 20, by2 + 28);
    bx += wB + 14;
  }

  /* ---- footer ---- */
  ctx.fillStyle = gradLin(ctx, PAD, H - 96, W - PAD, H - 96, [
    [0, 'rgba(255,77,141,0.85)'], [0.5, 'rgba(176,107,255,0.85)'], [1, 'rgba(77,157,255,0.85)']
  ]);
  ctx.fillRect(PAD, H - 98, W - PAD * 2, 3);
  ctx.font = '500 23px Inter';
  ctx.fillStyle = 'rgba(200,209,240,0.9)';
  ctx.fillText(POTONG(esc(d.kaki || ''), 44), PAD, H - 58);
  ctx.textAlign = 'right';
  ctx.fillText(POTONG(esc(d.kananKaki || ''), 26), W - PAD, H - 58);
  ctx.textAlign = 'left';

  /* garis aksen paling bawah */
  ctx.fillStyle = gradLin(ctx, 0, 0, W, 0, [
    [0, '#ff4d8d'], [0.5, '#b06bff'], [1, '#4d9dff']
  ]);
  ctx.fillRect(0, H - 8, W, 8);

  const png = c.toBuffer('image/png');
  /* PNG 1080x1620 bisa >1 MB. WhatsApp toh mengompres; kita kirim JPEG mutu 90
     supaya ringan (±250 KB) dan cepat sampai. d.format='png' untuk PNG mentah. */
  if (String(d.format || 'jpeg').toLowerCase() === 'png') return png;
  try {
    const sharp = require('sharp');
    return await sharp(png).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer();
  } catch (_) {
    return png;
  }
}

/** Unduh foto profil (Buffer) dari URL — dipakai `.owner` untuk avatar nyata. */
async function ambilFoto(url, timeoutMs = 8000) {
  if (!url) return null;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), timeoutMs);
    const res = await fetch(url, { signal: ctl.signal });
    clearTimeout(t);
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length > 200 ? buf : null;
  } catch (_) {
    return null;
  }
}

module.exports = { buatKartuOwner, ambilFoto, rupiah, POTONG };
