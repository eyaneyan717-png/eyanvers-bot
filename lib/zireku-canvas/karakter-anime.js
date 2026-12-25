'use strict';
/* ============================================================================
 * KARAKTER ANIME — maskot menu yang DIGAMBAR LANGSUNG dengan kanvas (vektor),
 * bukan foto/AI-image. Semua bentuk ditulis sebagai path supaya:
 *   • tidak butuh file aset (tidak ada gambar yang bisa hilang),
 *   • setiap ukuran tetap tajam (skala bebas),
 *   • bisa diuji tanpa jaringan (audit).
 *
 * Dipakai menu-poster.js sebagai banner menu utama.
 * ========================================================================== */
const { createCanvas } = require('@napi-rs/canvas');

const KULIT = '#ffdfcd';
const KULIT_GELAP = '#f0bda6';
const RAMBUT_1 = '#2e2456';
const RAMBUT_2 = '#171226';
const HOODIE_1 = '#191527';
const HOODIE_2 = '#241d40';
const AKSEN = '#a78bfa';
const AKSEN_TERANG = '#c4b5fd';
const SIAN = '#67e8f9';
const MATA_1 = '#c4b5fd';
const MATA_2 = '#6d4be0';

/** satu mata anime: putih + iris + pupil + 2 kilau + bulu mata */
function mata(ctx, cx, cy, skala = 1, arah = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(skala * arah, skala);
  // putih mata
  const bentuk = () => {
    ctx.beginPath();
    ctx.moveTo(-24, 1);
    ctx.bezierCurveTo(-15, -15, 13, -15, 24, -2);
    ctx.bezierCurveTo(14, 13, -14, 13, -24, 1);
    ctx.closePath();
  };
  bentuk();
  ctx.fillStyle = '#fdfbff';
  ctx.fill();
  // iris (di-clip di dalam putih mata)
  ctx.save();
  bentuk();
  ctx.clip();
  const g = ctx.createLinearGradient(0, -15, 0, 16);
  g.addColorStop(0, MATA_1);
  g.addColorStop(0.55, '#8b6bf0');
  g.addColorStop(1, MATA_2);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 1, 12.5, 15, 0, 0, Math.PI * 2);
  ctx.fill();
  // pupil + kilau
  ctx.fillStyle = '#221040';
  ctx.beginPath();
  ctx.ellipse(0, 2, 6.2, 8.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.97)';
  ctx.beginPath();
  ctx.arc(-4.8, -5, 4.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.arc(4.6, 8.4, 2.6, 0, Math.PI * 2);
  ctx.fill();
  // bayangan atas iris
  const gs = ctx.createLinearGradient(0, -15, 0, 1);
  gs.addColorStop(0, 'rgba(34,16,64,0.6)');
  gs.addColorStop(1, 'rgba(34,16,64,0)');
  ctx.fillStyle = gs;
  ctx.fillRect(-16, -16, 32, 17);
  ctx.restore();
  // bulu mata atas (tebal, khas anime)
  ctx.strokeStyle = '#241a3a';
  ctx.lineCap = 'round';
  ctx.lineWidth = 5.2;
  ctx.beginPath();
  ctx.moveTo(-25, 1);
  ctx.bezierCurveTo(-15, -16, 13, -16, 24, -2);
  ctx.stroke();
  // ujung bulu mata ke luar
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(23, -2.5);
  ctx.lineTo(33, -9);
  ctx.stroke();
  ctx.restore();
}

/** seikat rambut (lock) runcing: dari pangkal (x1,y1) melengkung ke ujung (x2,y2) */
function lock(ctx, x1, y1, x2, y2, lebar, warna) {
  const mx = (x1 + x2) / 2 + lebar * 0.5;
  const my = (y1 + y2) / 2;
  ctx.beginPath();
  ctx.moveTo(x1 - lebar / 2, y1);
  ctx.quadraticCurveTo(mx - lebar * 0.2, my, x2, y2);
  ctx.quadraticCurveTo(mx - lebar * 0.9, my, x1 + lebar / 2, y1);
  ctx.closePath();
  ctx.fillStyle = warna;
  ctx.fill();
}

/**
 * Gambar karakter anime (bahu ke atas) ke dalam kotak x,y,w,h.
 * Skala otomatis; rasio asli 400x400.
 */
function gambarKarakterAnime(ctx, opsi = {}) {
  const { x = 0, y = 0, w = 400, h = 400, kilau = true } = opsi;
  const s = Math.min(w, h) / 400;
  ctx.save();
  ctx.translate(x + (w - 400 * s) / 2, y + (h - 400 * s) / 2);
  ctx.scale(s, s);

  /* ---------- 1. aurora di belakang kepala ---------- */
  const aurora = ctx.createRadialGradient(200, 150, 20, 200, 150, 190);
  aurora.addColorStop(0, 'rgba(167,139,250,0.42)');
  aurora.addColorStop(0.55, 'rgba(109,75,224,0.16)');
  aurora.addColorStop(1, 'rgba(109,75,224,0)');
  ctx.fillStyle = aurora;
  ctx.fillRect(0, 0, 400, 400);

  /* ---------- 2. rambut belakang ---------- */
  const gr = ctx.createLinearGradient(120, 40, 290, 260);
  gr.addColorStop(0, '#3a2d68');
  gr.addColorStop(1, RAMBUT_2);
  ctx.fillStyle = gr;
  ctx.beginPath();
  ctx.moveTo(200, 26);
  ctx.bezierCurveTo(126, 26, 106, 92, 112, 166);
  ctx.bezierCurveTo(116, 212, 104, 250, 88, 274);
  ctx.lineTo(136, 252);
  ctx.bezierCurveTo(144, 288, 172, 300, 200, 300);
  ctx.bezierCurveTo(228, 300, 256, 288, 264, 252);
  ctx.lineTo(312, 274);
  ctx.bezierCurveTo(296, 250, 284, 212, 288, 166);
  ctx.bezierCurveTo(294, 92, 274, 26, 200, 26);
  ctx.closePath();
  ctx.fill();

  /* ---------- 3. badan: hoodie ---------- */
  const gh = ctx.createLinearGradient(90, 250, 320, 400);
  gh.addColorStop(0, HOODIE_2);
  gh.addColorStop(0.55, HOODIE_1);
  gh.addColorStop(1, '#0d0b16');
  ctx.fillStyle = gh;
  ctx.beginPath();
  ctx.moveTo(200, 244);
  ctx.bezierCurveTo(152, 246, 96, 268, 70, 330);
  ctx.lineTo(52, 400);
  ctx.lineTo(348, 400);
  ctx.lineTo(330, 330);
  ctx.bezierCurveTo(304, 268, 248, 246, 200, 244);
  ctx.closePath();
  ctx.fill();
  // garis aksen hoodie
  ctx.strokeStyle = 'rgba(167,139,250,0.55)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(96, 300);
  ctx.bezierCurveTo(130, 330, 150, 360, 160, 400);
  ctx.moveTo(304, 300);
  ctx.bezierCurveTo(270, 330, 250, 360, 240, 400);
  ctx.stroke();
  // kerah
  ctx.fillStyle = 'rgba(12,10,22,0.85)';
  ctx.beginPath();
  ctx.moveTo(200, 246);
  ctx.bezierCurveTo(176, 250, 158, 262, 150, 282);
  ctx.bezierCurveTo(178, 300, 222, 300, 250, 282);
  ctx.bezierCurveTo(242, 262, 224, 250, 200, 246);
  ctx.closePath();
  ctx.fill();
  // tali hoodie
  ctx.strokeStyle = 'rgba(196,181,253,0.8)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(176, 292);
  ctx.lineTo(178, 344);
  ctx.moveTo(224, 292);
  ctx.lineTo(222, 344);
  ctx.stroke();
  ctx.fillStyle = '#c4b5fd';
  ctx.beginPath(); ctx.arc(178, 348, 4.4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(222, 348, 4.4, 0, Math.PI * 2); ctx.fill();

  /* ---------- 4. leher & kepala ---------- */
  ctx.fillStyle = KULIT_GELAP;
  ctx.beginPath();
  ctx.roundRect(182, 214, 36, 42, 12);
  ctx.fill();

  const bentukKepala = () => {
    ctx.beginPath();
    ctx.moveTo(200, 242);                                   // dagu
    ctx.bezierCurveTo(168, 234, 138, 208, 134, 158);         // pipi kiri
    ctx.bezierCurveTo(131, 104, 158, 64, 200, 64);           // tengkorak kiri
    ctx.bezierCurveTo(242, 64, 269, 104, 266, 158);          // tengkorak kanan
    ctx.bezierCurveTo(262, 208, 232, 234, 200, 242);         // pipi kanan
    ctx.closePath();
  };
  const gkulit = ctx.createLinearGradient(140, 80, 260, 230);
  gkulit.addColorStop(0, '#ffe6d6');
  gkulit.addColorStop(1, KULIT);
  bentukKepala();
  ctx.fillStyle = gkulit;
  ctx.fill();

  // telinga
  ctx.fillStyle = KULIT;
  ctx.beginPath(); ctx.ellipse(135, 162, 9, 16, -0.15, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(265, 162, 9, 16, 0.15, 0, Math.PI * 2); ctx.fill();

  /* ---------- 5. mata, alis, hidung, mulut, blush ---------- */
  mata(ctx, 174, 176, 0.96, 1);
  mata(ctx, 226, 176, 0.96, -1);
  // alis
  ctx.strokeStyle = '#3b2d5e';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(158, 152); ctx.quadraticCurveTo(174, 145, 190, 151);
  ctx.moveTo(242, 152); ctx.quadraticCurveTo(226, 145, 210, 151);
  ctx.stroke();
  // hidung
  ctx.strokeStyle = 'rgba(196,140,118,0.9)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(202, 200); ctx.quadraticCurveTo(197, 207, 203, 208);
  ctx.stroke();
  // mulut (senyum kecil)
  ctx.strokeStyle = '#a35a5a';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(193, 223); ctx.quadraticCurveTo(200, 229, 208, 222);
  ctx.stroke();
  // blush
  const blush = (cx) => {
    const gb = ctx.createRadialGradient(cx, 210, 2, cx, 210, 21);
    gb.addColorStop(0, 'rgba(255,138,158,0.42)');
    gb.addColorStop(1, 'rgba(255,138,158,0)');
    ctx.fillStyle = gb;
    ctx.beginPath(); ctx.ellipse(cx, 210, 19, 10, 0, 0, Math.PI * 2); ctx.fill();
  };
  blush(162); blush(238);

  /* ---------- 6. poni & lock depan ---------- */
  const gponi = ctx.createLinearGradient(130, 50, 275, 180);
  gponi.addColorStop(0, '#463775');
  gponi.addColorStop(1, RAMBUT_1);
  ctx.fillStyle = gponi;
  // fringe: sisi luar mengikuti bentuk kepala, sisi dalam berujung tiga
  ctx.beginPath();
  ctx.moveTo(133, 158);
  ctx.bezierCurveTo(127, 94, 156, 48, 200, 48);
  ctx.bezierCurveTo(246, 48, 273, 94, 267, 158);
  ctx.bezierCurveTo(259, 118, 250, 106, 242, 96);    // turun sisi kanan
  ctx.bezierCurveTo(238, 122, 232, 138, 224, 148);   // ujung kanan (landai)
  ctx.bezierCurveTo(217, 134, 209, 128, 200, 124);   // lekuk tengah
  ctx.bezierCurveTo(192, 132, 184, 142, 176, 149);   // ujung tengah
  ctx.bezierCurveTo(169, 136, 160, 124, 152, 108);   // lekuk kiri
  ctx.bezierCurveTo(145, 126, 137, 144, 133, 158);   // ujung kiri
  ctx.closePath();
  ctx.fill();
  // ahoge (cowlick)
  ctx.strokeStyle = RAMBUT_1;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(196, 52);
  ctx.bezierCurveTo(206, 30, 224, 24, 236, 34);
  ctx.stroke();
  // lock tambahan + ujung runcing
  lock(ctx, 138, 140, 122, 236, 28, RAMBUT_1);
  lock(ctx, 262, 140, 278, 232, 28, RAMBUT_1);
  lock(ctx, 196, 58, 176, 116, 24, '#3d3070');
  // kilau rambut
  ctx.strokeStyle = 'rgba(196,181,253,0.75)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(158, 82);
  ctx.bezierCurveTo(178, 66, 210, 62, 234, 70);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(103,232,249,0.55)';
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(140, 96);
  ctx.bezierCurveTo(150, 78, 166, 70, 180, 66);
  ctx.stroke();

  /* ---------- 7. headset (aksen tekno) ---------- */
  ctx.strokeStyle = '#151223';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.arc(200, 152, 80, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(167,139,250,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(200, 152, 80, Math.PI * 1.14, Math.PI * 1.86);
  ctx.stroke();
  const cup = (cx) => {
    ctx.fillStyle = '#1b1730';
    ctx.beginPath(); ctx.roundRect(cx - 15, 132, 30, 52, 14); ctx.fill();
    ctx.strokeStyle = 'rgba(167,139,250,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(cx - 15, 132, 30, 52, 14); ctx.stroke();
    ctx.fillStyle = SIAN;
    ctx.beginPath(); ctx.arc(cx, 144, 4, 0, Math.PI * 2); ctx.fill();
  };
  cup(124); cup(276);

  /* ---------- 8. rim light ---------- */
  if (kilau) {
    const gr2 = ctx.createLinearGradient(118, 60, 158, 240);
    gr2.addColorStop(0, 'rgba(103,232,249,0.85)');
    gr2.addColorStop(1, 'rgba(103,232,249,0)');
    ctx.strokeStyle = gr2;
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(134, 92);
    ctx.bezierCurveTo(124, 130, 126, 176, 138, 210);
    ctx.stroke();
    const gr3 = ctx.createLinearGradient(270, 70, 282, 250);
    gr3.addColorStop(0, 'rgba(167,139,250,0.9)');
    gr3.addColorStop(1, 'rgba(167,139,250,0)');
    ctx.strokeStyle = gr3;
    ctx.beginPath();
    ctx.moveTo(266, 96);
    ctx.bezierCurveTo(276, 140, 274, 186, 262, 216);
    ctx.stroke();
  }

  ctx.restore();
}

/** render karakter ke PNG (untuk pratinjau/audit) */
async function renderKarakter(opt = {}) {
  const W = opt.w || 400, H = opt.h || 400;
  const cv = createCanvas(W, H);
  const ctx = cv.getContext('2d');
  ctx.fillStyle = opt.latar || '#0f0c29';
  ctx.fillRect(0, 0, W, H);
  gambarKarakterAnime(ctx, { x: 0, y: 0, w: W, h: H });
  return cv.encode('png');
}

module.exports = { gambarKarakterAnime, renderKarakter, WARNA: { AKSEN, AKSEN_TERANG, SIAN } };
