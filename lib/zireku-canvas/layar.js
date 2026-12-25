'use strict';
/* ============================================================================
 *  layar.js — modul EYANVERS (pelengkap zireku-canvas, bukan dari Zireku)
 *
 *  Zireku punya 11 modul "satu layar" (IQC, IQS, Info Grup, Info Saluran,
 *  Info Kontak, Testi, QRIS, StokAkun, ClubQuote, SetupGaming, TikTok).
 *  Yang TIDAK ada di Zireku dan ditambahkan di sini:
 *    - renderChatHP      : layar thread chat WhatsApp (banyak bubble, pribadi/grup)
 *    - renderTransfer    : layar bukti transfer bank
 *    - renderKatalogAkun : gambar daftar akun (diisi ke slot gambar StokAkun)
 *    - renderLayarPanggilan : layar panggilan masuk
 *    - renderLayarSpek   : wallpaper layar berisi spesifikasi (diisi ke SetupGaming)
 *    - renderFrameVideo  : gambar pengganti video untuk mockup TikTok
 *
 *  Semua digambar dengan @napi-rs/canvas (Skia) — emoji berwarna ikut tampil.
 * ========================================================================== */
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');
const fs = require('node:fs');
const path = require('node:path');
const { registerFonts, ROOT_DIR, queueRender } = require('./common.js');

const FT = '"SF Pro Text Regular", "Noto Color Emoji", sans-serif';
const FTM = '"SF Pro Text Medium", "Noto Color Emoji", sans-serif';
const FD = '"SF Pro Display Bold", "Noto Color Emoji", sans-serif';
const FDS = '"SF Pro Display Semibold", "Noto Color Emoji", sans-serif';


function avatarDefault() {
  const kandidat = [
    path.join(ROOT_DIR, 'assets', 'avatar-saluran.jpg'),
    path.join(ROOT_DIR, 'assets', 'avatar-saluran2.jpg')
  ];
  for (const p of kandidat) if (fs.existsSync(p)) return p;
  return null;
}

function acak(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function wrapLines(ctx, teks, maxW) {
  const out = [];
  for (const para of String(teks == null ? '' : teks).split(/\r?\n/)) {
    const kata = para.split(/\s+/).filter(Boolean);
    if (!kata.length) { out.push(''); continue; }
    let baris = '';
    for (const k of kata) {
      const c = baris ? baris + ' ' + k : k;
      if (ctx.measureText(c).width <= maxW) { baris = c; continue; }
      if (baris) { out.push(baris); baris = ''; }
      if (ctx.measureText(k).width <= maxW) { baris = k; continue; }
      // kata sangat panjang: potong per huruf
      let buf = '';
      for (const ch of k) {
        if (ctx.measureText(buf + ch).width > maxW && buf) { out.push(buf); buf = ch; }
        else buf += ch;
      }
      baris = buf;
    }
    if (baris) out.push(baris);
  }
  return out;
}

function jamWIB() {
  try {
    return new Date().toLocaleTimeString('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).replace(':', '.');
  } catch (_) {
    const d = new Date();
    return String(d.getHours()).padStart(2, '0') + '.' + String(d.getMinutes()).padStart(2, '0');
  }
}

function ikonSinyal(ctx, x, y, warna = '#ffffff', skala = 1) {
  ctx.save();
  ctx.fillStyle = warna;
  for (let i = 0; i < 4; i++) {
    const h = (7 + i * 4) * skala;
    ctx.beginPath();
    ctx.roundRect(x + i * 8 * skala, y - h + 8 * skala, 6 * skala, h, 2 * skala);
    ctx.fill();
  }
  ctx.restore();
}

function ikonWifi(ctx, cx, cy, warna = '#ffffff', skala = 1) {
  ctx.save();
  ctx.strokeStyle = warna;
  ctx.lineWidth = 2.6 * skala;
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const r = (9 + i * 7) * skala;
    ctx.beginPath();
    ctx.arc(cx, cy + 8 * skala, r, Math.PI * 1.25, Math.PI * 1.75);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(cx, cy + 8 * skala, 3.5 * skala, 0, Math.PI * 2);
  ctx.fillStyle = warna;
  ctx.fill();
  ctx.restore();
}

function ikonBaterai(ctx, x, y, warna = '#ffffff', skala = 1, isi = 0.72) {
  ctx.save();
  ctx.strokeStyle = warna;
  ctx.lineWidth = 2.2 * skala;
  ctx.beginPath();
  ctx.roundRect(x, y, 36 * skala, 17 * skala, 4.5 * skala);
  ctx.stroke();
  ctx.fillStyle = warna;
  ctx.beginPath();
  ctx.roundRect(x + 3 * skala, y + 3 * skala, Math.max(3, 30 * skala * isi), 11 * skala, 2.4 * skala);
  ctx.fill();
  ctx.fillStyle = warna;
  ctx.beginPath();
  ctx.roundRect(x + 38 * skala, y + 5 * skala, 3 * skala, 7 * skala, 1.5 * skala);
  ctx.fill();
  ctx.restore();
}

function statusBarLayar(ctx, W, jam, warna, skala = 1) {
  ctx.save();
  ctx.fillStyle = warna;
  ctx.font = `600 ${28 * skala}px ${FDS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(jam, 34 * skala, 44 * skala);
  ikonSinyal(ctx, W - 150 * skala, 52 * skala, warna, skala * 0.9);
  ikonWifi(ctx, W - 86 * skala, 39 * skala, warna, skala * 0.85);
  ikonBaterai(ctx, W - 66 * skala, 35 * skala, warna, skala * 0.95);
  ctx.restore();
}

function chevron(ctx, x, y, skala, warna) {
  ctx.save();
  ctx.strokeStyle = warna;
  ctx.lineWidth = 5 * skala;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 12 * skala, y - 14 * skala);
  ctx.lineTo(x, y);
  ctx.lineTo(x + 12 * skala, y + 14 * skala);
  ctx.stroke();
  ctx.restore();
}

function ikonTelepon(ctx, cx, cy, skala, warna, miring = false) {
  ctx.save();
  ctx.translate(cx, cy);
  if (miring) ctx.rotate((135 * Math.PI) / 180);
  ctx.scale(skala, skala);
  ctx.fillStyle = warna;
  ctx.beginPath();
  // gagang telepon sederhana
  ctx.moveTo(-11, -14);
  ctx.quadraticCurveTo(-16, -6, -8, 4);
  ctx.quadraticCurveTo(2, 14, 12, 12);
  ctx.quadraticCurveTo(17, 10, 14, 4);
  ctx.lineTo(9, 3);
  ctx.quadraticCurveTo(6, 2, 3, 5);
  ctx.quadraticCurveTo(-2, 2, -5, -3);
  ctx.quadraticCurveTo(-2, -6, -3, -9);
  ctx.lineTo(-5, -13);
  ctx.quadraticCurveTo(-8, -17, -11, -14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function ikonVideo(ctx, cx, cy, skala, warna) {
  ctx.save();
  ctx.strokeStyle = warna;
  ctx.lineWidth = 3.4 * skala;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.roundRect(cx - 17 * skala, cy - 11 * skala, 24 * skala, 22 * skala, 5 * skala);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx + 8 * skala, cy - 2 * skala);
  ctx.lineTo(cx + 19 * skala, cy - 10 * skala);
  ctx.lineTo(cx + 19 * skala, cy + 10 * skala);
  ctx.lineTo(cx + 8 * skala, cy + 2 * skala);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function ikonCentang(ctx, x, y, skala, warna) {
  ctx.save();
  ctx.strokeStyle = warna;
  ctx.lineWidth = 2.4 * skala;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let i = 0; i < 2; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 7 * skala, y);
    ctx.lineTo(x + (4 + i * 7) * skala, y + 5 * skala);
    ctx.lineTo(x + (11 + i * 7) * skala, y - 5 * skala);
    ctx.stroke();
  }
  ctx.restore();
}

function ikonMic(ctx, cx, cy, skala, warna) {
  ctx.save();
  ctx.fillStyle = warna;
  ctx.beginPath();
  ctx.roundRect(cx - 5.5 * skala, cy - 15 * skala, 11 * skala, 19 * skala, 5.5 * skala);
  ctx.fill();
  ctx.strokeStyle = warna;
  ctx.lineWidth = 2.6 * skala;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(cx, cy - 5 * skala, 10 * skala, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx, cy + 5 * skala);
  ctx.lineTo(cx, cy + 11 * skala);
  ctx.stroke();
  ctx.restore();
}

/* ==========================================================================
 * 1) LAYAR THREAD CHAT WHATSAPP (pribadi / grup) — 720x1280
 * ========================================================================== */
async function renderChatHP(options = {}) {
  registerFonts();
  const {
    judul = 'Chat',
    sub = 'online',
    pesan = [],
    jam = '',
    grup = false,
    avatar = null,
    /* banner = gambar karakter anime (file asli di assets/), digambar
       full-width di bawah header chat. Bukan gambar hasil AI/pencarian. */
    banner = null,
    bannerList = null,
    bannerTinggi = 236,
    bannerJudul = '',
    bannerSub = ''
  } = options;

  return queueRender(async () => {
    const W = 720, H = 1280;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    // --- latar WA dark + doodle halus
    ctx.fillStyle = '#0b141a';
    ctx.fillRect(0, 0, W, H);
    const rnd = acak(20261214);
    ctx.save();
    for (let i = 0; i < 90; i++) {
      const x = rnd() * W, y = rnd() * H, r = 6 + rnd() * 26;
      ctx.strokeStyle = `rgba(255,255,255,${0.018 + rnd() * 0.022})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      if (i % 3 === 0) ctx.arc(x, y, r, 0, Math.PI * 2);
      else if (i % 3 === 1) ctx.roundRect(x - r, y - r * 0.6, r * 2, r * 1.2, 6);
      else { ctx.moveTo(x, y); ctx.lineTo(x + r * 1.6, y - r); ctx.lineTo(x + r * 3, y); ctx.closePath(); }
      ctx.stroke();
    }
    ctx.restore();

    // --- status bar
    statusBarLayar(ctx, W, jam || jamWIB(), '#ffffff', 1);

    // --- header
    ctx.fillStyle = '#1f2c34';
    ctx.fillRect(0, 74, W, 100);
    chevron(ctx, 26, 124, 1.25, '#e9edef');
    // avatar
    const cx0 = 100, cy0 = 124, r0 = 31;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx0, cy0, r0, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#3b5a4f';
    ctx.fill();
    ctx.clip();
    try {
      const pAv = avatar || avatarDefault();
      if (pAv) {
        const img = await loadImage(pAv);
        ctx.drawImage(img, cx0 - r0, cy0 - r0, r0 * 2, r0 * 2);
      }
    } catch (_) {}
    ctx.restore();

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#e9edef';
    ctx.font = `600 30px ${FDS}`;
    let jt = String(judul);
    while (ctx.measureText(jt).width > 330 && jt.length > 3) jt = jt.slice(0, -2);
    if (jt !== String(judul)) jt = jt.trimEnd() + '…';
    ctx.fillText(jt, 146, 119);
    ctx.fillStyle = '#8696a0';
    ctx.font = `21px ${FT}`;
    ctx.fillText(String(sub), 146, 152);
    ikonVideo(ctx, 600, 124, 1.0, '#e9edef');
    ikonTelepon(ctx, 668, 124, 1.0, '#e9edef');

    const daftarBanner = (Array.isArray(bannerList) && bannerList.length ? bannerList : (banner ? [banner] : [])).slice(0, 3);

    // --- banner karakter anime (opsional) ---
    // Satu gambar = banner penuh. Tiga gambar = tiga panel (triptych) supaya
    // tiga karakter anime kelihatan sekaligus, bukan wajah yang terpotong.
    if (daftarBanner.length) {
      const bw = W, bh = bannerTinggi, by = 194;
      const n = daftarBanner.length;
      const lebarSlot = bw / n;
      let adaGambar = false;
      for (let i = 0; i < n; i++) {
        try {
          const item = daftarBanner[i];
          const src = typeof item === 'string' ? { file: item } : item;
          const img = await loadImage(src.file);
          const zoom = Number(src.zoom) > 0 ? Number(src.zoom) : 1;
          const skala = Math.max(lebarSlot / img.width, bh / img.height) * zoom;
          const sw = Math.min(img.width, lebarSlot / skala), sh = Math.min(img.height, bh / skala);
          const fx = Array.isArray(src.fokus) ? src.fokus[0] : 0.5;
          const fy = Array.isArray(src.fokus) ? src.fokus[1] : 0.3;
          const sx = Math.min(Math.max(0, img.width * fx - sw / 2), img.width - sw);
          const sy = Math.min(Math.max(0, img.height * fy - sh / 2), img.height - sh);
          ctx.save();
          ctx.beginPath();
          ctx.rect(i * lebarSlot, by, lebarSlot + 1, bh);
          ctx.clip();
          ctx.drawImage(img, sx, sy, sw, sh, i * lebarSlot, by, lebarSlot, bh);
          ctx.restore();
          adaGambar = true;
        } catch (_) { /* satu panel gagal -> panel lain tetap tampil */ }
      }
      if (adaGambar) {
        // pemisah antar panel + gelap di kiri (teks) + pudar ke bawah
        ctx.fillStyle = 'rgba(11,20,26,0.85)';
        for (let i = 1; i < n; i++) ctx.fillRect(i * lebarSlot - 1.5, by, 3, bh);
        const gk = ctx.createLinearGradient(0, by, 520, by);
        gk.addColorStop(0, 'rgba(8,12,18,0.88)');
        gk.addColorStop(0.55, 'rgba(8,12,18,0.46)');
        gk.addColorStop(1, 'rgba(8,12,18,0)');
        ctx.fillStyle = gk;
        ctx.fillRect(0, by, bw, bh);
        const gbw = ctx.createLinearGradient(0, by + bh - 76, 0, by + bh);
        gbw.addColorStop(0, 'rgba(11,20,26,0)');
        gbw.addColorStop(1, 'rgba(11,20,26,0.96)');
        ctx.fillStyle = gbw;
        ctx.fillRect(0, by + bh - 76, bw, 76);
        // teks banner
        if (bannerJudul) {
          ctx.textBaseline = 'alphabetic';
          ctx.textAlign = 'left';
          ctx.save();
          ctx.font = `700 38px ${FD}`;
          ctx.shadowColor = 'rgba(0,0,0,0.7)';
          ctx.shadowBlur = 16;
          ctx.fillStyle = '#ffffff';
          ctx.fillText(String(bannerJudul).slice(0, 18), 28, by + bh - 56);
          if (bannerSub) {
            ctx.font = `22px ${FT}`;
            ctx.fillStyle = 'rgba(233,237,239,0.94)';
            ctx.fillText(String(bannerSub).slice(0, 46), 30, by + bh - 24);
          }
          ctx.restore();
        }
        ctx.fillStyle = '#a78bfa';
        ctx.fillRect(0, by + bh, W, 3);
      }
    }

    // --- bubble pesan
    const areaAtas = 194 + (daftarBanner.length ? bannerTinggi + 18 : 0);
    const areaBawah = 1162;
    const maxW = grup ? 486 : 470;
    const fs1 = 27;
    const lh = 35;

    const daftar = (Array.isArray(pesan) ? pesan : []).map(p => ({
      nama: p.nama || '',
      teks: String(p.teks == null ? '' : p.teks),
      jam: p.jam || '',
      dariSaya: !!p.dariSaya
    }));

    // ukur semua dulu
    const blok = [];
    for (const p of daftar) {
      ctx.font = `${fs1}px ${FT}`;
      const baris = wrapLines(ctx, p.teks, maxW - 34);
      let wMax = 0;
      for (const b of baris) wMax = Math.max(wMax, ctx.measureText(b).width);
      ctx.font = `19px ${FT}`;
      const jamW = p.jam ? ctx.measureText(p.jam).width + (p.dariSaya ? 26 : 4) : 0;
      ctx.font = `600 22px ${FTM}`;
      const namaW = p.nama && !p.dariSaya ? ctx.measureText(p.nama).width : 0;
      const lebar = Math.min(maxW, Math.max(120, Math.max(wMax, namaW, jamW) + 34));
      const tinggi = 12 + (namaW ? 26 : 0) + baris.length * lh + 24;
      blok.push({ ...p, baris, lebar, tinggi });
    }

    // buang bubble paling lama jika kepanjangan (tetap tampil bagian terbaru)
    let total = blok.reduce((a, b) => a + b.tinggi + 10, -10);
    let mulai = 0;
    while (total > areaBawah - areaAtas && mulai < blok.length - 1) {
      total -= blok[mulai].tinggi + 10;
      mulai++;
    }
    const tampil = blok.slice(mulai);

    const warnaNama = ['#53bdeb', '#ff8a80', '#ffd54f', '#b39ddb', '#a5d6a7', '#ffab91'];
    // WhatsApp asli menempelkan pesan ke BAWAH (atas kolom ketik), bukan tengah
    let y = Math.max(areaAtas, areaBawah - total);
    let idxNama = 0;
    for (const b of tampil) {
      const x = b.dariSaya ? W - 20 - b.lebar : 20;
      ctx.save();
      // bubble + ekor
      ctx.fillStyle = b.dariSaya ? '#005c4b' : '#202c33';
      ctx.beginPath();
      ctx.roundRect(x, y, b.lebar, b.tinggi, 18);
      ctx.fill();
      ctx.beginPath();
      if (b.dariSaya) {
        ctx.moveTo(x + b.lebar - 14, y + 0.5);
        ctx.lineTo(x + b.lebar + 9, y - 2);
        ctx.lineTo(x + b.lebar - 4, y + 18);
      } else {
        ctx.moveTo(x + 14, y + 0.5);
        ctx.lineTo(x - 9, y - 2);
        ctx.lineTo(x + 4, y + 18);
      }
      ctx.closePath();
      ctx.fill();

      let ty = y + 12;
      if (b.nama && !b.dariSaya) {
        ctx.font = `600 22px ${FTM}`;
        ctx.fillStyle = warnaNama[idxNama++ % warnaNama.length];
        ctx.fillText(b.nama.slice(0, 24), x + 17, ty + 18);
        ty += 26;
      }
      ctx.font = `${fs1}px ${FT}`;
      ctx.fillStyle = '#e9edef';
      ctx.textBaseline = 'alphabetic';
      b.baris.forEach((ln, i) => {
        ctx.fillText(ln, x + 17, ty + (i + 1) * lh - 8);
      });
      const bawahTeks = ty + b.baris.length * lh;
      if (b.jam) {
        ctx.font = `19px ${FT}`;
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        const jw = ctx.measureText(b.jam).width;
        if (b.dariSaya) {
          ctx.textAlign = 'right';
          ctx.fillText(b.jam, x + b.lebar - 16, y + b.tinggi - 10);
          ctx.textAlign = 'left';
          ikonCentang(ctx, x + b.lebar - 16 - jw - 24, y + b.tinggi - 15, 0.85, '#53bdeb');
        } else {
          ctx.textAlign = 'right';
          ctx.fillText(b.jam, x + b.lebar - 16, y + b.tinggi - 10);
          ctx.textAlign = 'left';
        }
      }
      ctx.restore();
      y += b.tinggi + 10;
    }

    // --- bar bawah: kolom ketik
    ctx.fillStyle = '#0b141a';
    ctx.fillRect(0, 1162, W, H - 1162);
    ctx.fillStyle = '#1f2c34';
    ctx.beginPath();
    ctx.roundRect(20, 1182, 588, 60, 30);
    ctx.fill();
    ctx.font = `24px ${FT}`;
    ctx.fillStyle = '#8696a0';
    ctx.textBaseline = 'middle';
    ctx.fillText('Ketik pesan', 78, 1213);
    // smile
    ctx.strokeStyle = '#8696a0';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(50, 1212, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(50, 1212, 7, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
    // tombol mic
    ctx.fillStyle = '#00a884';
    ctx.beginPath();
    ctx.arc(660, 1212, 34, 0, Math.PI * 2);
    ctx.fill();
    ikonMic(ctx, 660, 1212, 1.0, '#ffffff');
    // home indicator
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.roundRect(W / 2 - 100, 1262, 200, 6, 3);
    ctx.fill();
    ctx.textBaseline = 'alphabetic';

    return canvas.toBuffer('image/png');
  });
}

/* ==========================================================================
 * 2) LAYAR BUKTI TRANSFER — 720x1280
 * ========================================================================== */
async function renderTransfer(options = {}) {
  registerFonts();
  const {
    bank = 'BANK',
    nominal = 50000,
    penerima = 'Penerima',
    pengirim = 'Pengirim',
    waktu = '',
    acuan = '',
    jam = '',
    status = 'Berhasil'
  } = options;

  return queueRender(async () => {
    const W = 720, H = 1280;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#eef1f5';
    ctx.fillRect(0, 0, W, H);

    // header bank
    const g = ctx.createLinearGradient(0, 0, W, 330);
    g.addColorStop(0, '#134a86');
    g.addColorStop(1, '#2f7cd6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, 318);
    statusBarLayar(ctx, W, jam || jamWIB(), '#ffffff', 1);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 40px ${FD}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(bank).toUpperCase().slice(0, 22), 44, 214);
    ctx.font = `24px ${FT}`;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.fillText('Bukti Transfer', 44, 252);

    // kartu
    ctx.save();
    ctx.shadowColor = 'rgba(15,40,80,0.18)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(36, 288, W - 72, 840, 28);
    ctx.fill();
    ctx.restore();

    const cx = W / 2;
    // centang hijau
    ctx.fillStyle = '#1faa59';
    ctx.beginPath();
    ctx.arc(cx, 400, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 26, 402);
    ctx.lineTo(cx - 6, 422);
    ctx.lineTo(cx + 28, 380);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#13233a';
    ctx.font = `700 40px ${FD}`;
    ctx.fillText('Transfer ' + String(status), cx, 520);
    ctx.fillStyle = '#6b7c8c';
    ctx.font = `23px ${FT}`;
    ctx.fillText('Dana sudah masuk ke rekening tujuan', cx, 560);

    const rp = 'Rp ' + Number(nominal || 0).toLocaleString('id-ID');
    ctx.fillStyle = '#0f1f33';
    ctx.font = `700 62px ${FD}`;
    let ukuranRp = 62;
    while (ctx.measureText(rp).width > W - 160 && ukuranRp > 34) {
      ukuranRp -= 4;
      ctx.font = `700 ${ukuranRp}px ${FD}`;
    }
    ctx.fillText(rp, cx, 668);

    // garis
    ctx.strokeStyle = '#e3e9ef';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.moveTo(70, 716);
    ctx.lineTo(W - 70, 716);
    ctx.stroke();
    ctx.setLineDash([]);

    const baris = [
      ['Pengirim', String(pengirim).slice(0, 26)],
      ['Penerima', String(penerima).slice(0, 26)],
      ['Bank Tujuan', String(bank).toUpperCase()],
      ['Waktu', waktu || (jam || jamWIB()) + ' WIB'],
      ['ID Transaksi', acuan || ('TRX' + Date.now().toString().slice(-10))]
    ];
    let yy = 764;
    for (const [k, v] of baris) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#7d8c9b';
      ctx.font = `21px ${FT}`;
      ctx.fillText(k, 66, yy);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#182a3e';
      ctx.font = `600 24px ${FTM}`;
      let vt = v;
      while (ctx.measureText(vt).width > 360 && vt.length > 4) vt = vt.slice(0, -2);
      if (vt !== v) vt = vt.trimEnd() + '…';
      ctx.fillText(vt, W - 66, yy);
      yy += 56;
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#1faa59';
    ctx.font = `600 24px ${FTM}`;
    ctx.fillText(`● ${status}`, cx, 1064);

    ctx.fillStyle = '#93a3b1';
    ctx.font = `19px ${FT}`;
    ctx.fillText('Gambar contoh (hiburan) — bukan bukti transfer sungguhan', cx, 1206);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect(cx - 100, 1262, 200, 6, 3);
    ctx.fill();
    ctx.textAlign = 'left';

    return canvas.toBuffer('image/png');
  });
}

/* ==========================================================================
 * 3) KATALOG AKUN (gambar untuk slot StokAkun 2:1 -> 1056x528)
 * ========================================================================== */
async function renderKatalogAkun(options = {}) {
  registerFonts();
  const { judul = 'STOK AKUN', items = [], jam = '' } = options;

  return queueRender(async () => {
    const W = 1056, H = 528;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0a1526');
    g.addColorStop(1, '#122443');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // bingkai tipis + aksen
    ctx.strokeStyle = '#25497b';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, W - 16, H - 16);
    ctx.fillStyle = '#3fc1ff';
    ctx.fillRect(8, 8, 10, H - 16);

    ctx.fillStyle = '#ffffff';
    ctx.font = `700 40px ${FD}`;
    ctx.textAlign = 'left';
    ctx.fillText(String(judul).toUpperCase().slice(0, 24), 44, 66);

    if (jam) {
      ctx.textAlign = 'right';
      ctx.fillStyle = '#7fd7ff';
      ctx.font = `600 26px ${FTM}`;
      ctx.fillText(jam, W - 44, 64);
      ctx.textAlign = 'left';
    }

    const list = (Array.isArray(items) ? items : []).slice(0, 9);
    const cols = list.length > 4 ? 3 : (list.length > 1 ? 2 : 1);
    const rows = Math.max(1, Math.ceil(list.length / cols));
    const padX = 44;
    const areaW = W - padX * 2;
    const gap = 18;
    const cellW = (areaW - gap * (cols - 1)) / cols;
    const cellH = Math.min(122, (H - 110 - gap * (rows - 1)) / rows);
    const startY = 96;

    list.forEach((it, i) => {
      const cx0 = padX + (i % cols) * (cellW + gap);
      const cy0 = startY + Math.floor(i / cols) * (cellH + gap);
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      ctx.beginPath();
      ctx.roundRect(cx0, cy0, cellW, cellH, 16);
      ctx.fill();
      ctx.strokeStyle = 'rgba(127,215,255,0.28)';
      ctx.lineWidth = 2;
      ctx.stroke();

      /* FIX: label "STOK n"/"HABIS" di kanan-atas dulu ditimpa nama panjang.
         Ukur lebar labelnya, sisihkan ruangnya dari maxW nama. */
      let lebarStok = 0;
      if (it.stok != null) {
        ctx.font = `600 20px ${FTM}`;
        lebarStok = ctx.measureText(Number(it.stok) > 0 ? 'STOK ' + it.stok : 'HABIS').width + 16;
      }
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 26px ${FTM}`;
      let nm = String(it.nama || '-');
      const maxNm = cellW - 34 - lebarStok;
      if (ctx.measureText(nm).width > maxNm) {
        // potong sampai muat TERMASUK lebar elipsis
        while (nm.length > 3 && ctx.measureText(nm.trimEnd() + '…').width > maxNm) nm = nm.slice(0, -1);
        nm = nm.trimEnd() + '…';
      }
      ctx.fillText(nm, cx0 + 18, cy0 + 42);

      ctx.fillStyle = '#7fd7ff';
      ctx.font = `700 30px ${FD}`;
      ctx.fillText(String(it.harga || '-'), cx0 + 18, cy0 + 86);

      if (it.stok != null) {
        const stok = Number(it.stok) || 0;
        const warna = stok > 0 ? '#25d366' : '#ff5d5d';
        ctx.fillStyle = warna;
        ctx.font = `600 20px ${FTM}`;
        ctx.textAlign = 'right';
        ctx.fillText(stok > 0 ? 'STOK ' + stok : 'HABIS', cx0 + cellW - 18, cy0 + 42);
        ctx.textAlign = 'left';
      }
    });

    if (!list.length) {
      ctx.fillStyle = '#7f95ad';
      ctx.font = `26px ${FT}`;
      ctx.fillText('Belum ada item', padX, 190);
    }

    return canvas.toBuffer('image/png');
  });
}

/* ==========================================================================
 * 4) LAYAR PANGGILAN MASUK — 720x1280
 * ========================================================================== */
async function renderLayarPanggilan(options = {}) {
  registerFonts();
  const { nama = 'Eyan', jam = '', avatar = null, jenis = 'Panggilan WhatsApp' } = options;

  return queueRender(async () => {
    const W = 720, H = 1280;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    // latar: avatar diblur besar (ala layar panggilan WA) atau gradient gelap
    ctx.fillStyle = '#07130f';
    ctx.fillRect(0, 0, W, H);
    try {
      const pAv = avatar || avatarDefault();
      if (pAv) {
        const img = await loadImage(pAv);
        /* FIX: blur langsung pada avatar kecil yang di-stretch 1.5W bikin
           kotak-kotak (artefak sampling Skia). Render dulu ke kanvas
           offscreen berukuran penuh, baru blur kanvas itu. */
        const off = createCanvas(W, H);
        const octx = off.getContext('2d');
        const skala = Math.max(W / img.width, H / img.height) * 1.15;
        const dw = img.width * skala, dh = img.height * skala;
        octx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
        ctx.save();
        ctx.filter = 'blur(42px) saturate(1.15)';
        ctx.drawImage(off, 0, 0);
        ctx.restore();
        ctx.fillStyle = 'rgba(4,14,11,0.62)';
        ctx.fillRect(0, 0, W, H);
      }
    } catch (_) {}
    // vignette
    const vg = ctx.createRadialGradient(W / 2, H * 0.42, 140, W / 2, H * 0.42, H * 0.72);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    statusBarLayar(ctx, W, jam || jamWIB(), '#ffffff', 1);

    const cx = W / 2;
    // avatar
    const r = 128, cy = 420;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    try {
      const pAv = avatar || avatarDefault();
      if (pAv) {
        const img = await loadImage(pAv);
        ctx.drawImage(img, cx - r, cy - r, r * 2, r * 2);
      } else {
        ctx.fillStyle = '#1f5f4c';
        ctx.fill();
      }
    } catch (_) {}
    ctx.restore();

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 52px ${FD}`;
    let nm = String(nama).trim() || 'Tanpa nama';
    while (ctx.measureText(nm).width > W - 140 && nm.length > 3) nm = nm.slice(0, -2);
    ctx.fillText(nm, cx, 640);

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = `600 27px ${FTM}`;
    ctx.fillText(jenis, cx, 688);   // FIX: dulu jenis + '…' (elipsis literal)
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.font = `23px ${FT}`;
    ctx.fillText('Panggilan suara masuk', cx, 728);

    // tombol tolak & terima
    const yBtn = 1030;
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.arc(cx - 140, yBtn, 56, 0, Math.PI * 2);
    ctx.fill();
    ikonTelepon(ctx, cx - 140, yBtn, 1.5, '#ffffff', true);

    ctx.fillStyle = '#25d366';
    ctx.beginPath();
    ctx.arc(cx + 140, yBtn, 56, 0, Math.PI * 2);
    ctx.fill();
    ikonTelepon(ctx, cx + 140, yBtn, 1.5, '#ffffff', false);

    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.font = `21px ${FT}`;
    ctx.fillText('Tolak', cx - 140, yBtn + 92);
    ctx.fillText('Terima', cx + 140, yBtn + 92);

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.roundRect(cx - 100, 1262, 200, 6, 3);
    ctx.fill();
    ctx.textAlign = 'left';

    return canvas.toBuffer('image/png');
  });
}

/* ==========================================================================
 * 5) LAYAR SPESIFIKASI (wallpaper monitor untuk SetupGaming) — 1280x720
 * ========================================================================== */
async function renderLayarSpek(options = {}) {
  registerFonts();
  const { judul = 'SETUP GAMING', sub = '', spek = [] } = options;

  return queueRender(async () => {
    const W = 1280, H = 720;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0a1322');
    g.addColorStop(1, '#16284a');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // grid halus
    ctx.strokeStyle = 'rgba(120,190,255,0.07)';
    ctx.lineWidth = 1.5;
    for (let x = 0; x < W; x += 56) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 56) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // aksen
    ctx.fillStyle = '#3fc1ff';
    ctx.fillRect(64, 76, 10, 96);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 60px ${FD}`;
    ctx.fillText(String(judul).toUpperCase().slice(0, 22), 96, 132);
    if (sub) {
      ctx.fillStyle = '#7fd7ff';
      ctx.font = `600 27px ${FTM}`;
      ctx.fillText(String(sub).slice(0, 46), 96, 172);
    }

    const list = (Array.isArray(spek) ? spek : []).slice(0, 8);
    const duaKolom = list.length > 4;
    const kolom = duaKolom ? 2 : 1;
    const perKolom = Math.ceil(list.length / kolom);
    const startY = 236;

    list.forEach((it, i) => {
      const [label, nilai] = Array.isArray(it) ? it : ['Spek', String(it)];
      const k = Math.floor(i / perKolom);
      const b = i % perKolom;
      const x = 96 + k * 580;
      const y = startY + b * 104;
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.roundRect(x - 22, y - 34, 540, 86, 14);
      ctx.fill();
      ctx.fillStyle = '#7f9fbf';
      ctx.font = `600 21px ${FTM}`;
      ctx.fillText(String(label).toUpperCase().slice(0, 24), x, y - 6);
      ctx.fillStyle = '#ffffff';
      ctx.font = `600 32px ${FTM}`;
      let v = String(nilai);
      while (ctx.measureText(v).width > 500 && v.length > 3) v = v.slice(0, -2);
      if (v !== String(nilai)) v = v.trimEnd() + '…';
      ctx.fillText(v, x, y + 34);
    });

    // garis bawah
    ctx.fillStyle = 'rgba(63,193,255,0.55)';
    ctx.fillRect(64, H - 56, W - 128, 4);

    return canvas.toBuffer('image/jpeg', 92);
  });
}

/* ==========================================================================
 * 6) FRAME VIDEO PENGGANTI (untuk mockup TikTok tanpa video) — 720x1280
 * ========================================================================== */
async function renderFrameVideo(options = {}) {
  registerFonts();
  const { teks = '', nama = '', gambar = null } = options;

  return queueRender(async () => {
    const W = 720, H = 1280;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');

    let img = null;
    try {
      if (gambar) {
        img = await loadImage(gambar);
      } else {
        const kandidat = [
          path.join(ROOT_DIR, 'assets', 'anime-src', 'gojo.jpg'),
          path.join(ROOT_DIR, 'assets', 'anime-src', 'naruto.jpg'),
          path.join(ROOT_DIR, 'assets', 'banners', 'game.jpg')
        ];
        for (const p of kandidat) if (fs.existsSync(p)) { img = await loadImage(p); break; }
      }
    } catch (_) {}

    if (img) {
      const rasio = Math.max(W / img.width, H / img.height);
      const sw = W / rasio, sh = H / rasio;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#241b45');
      g.addColorStop(1, '#0d0a1c');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // gradasi gelap bawah agar teks terbaca
    const bg = ctx.createLinearGradient(0, H * 0.55, 0, H);
    bg.addColorStop(0, 'rgba(0,0,0,0)');
    bg.addColorStop(1, 'rgba(0,0,0,0.72)');
    ctx.fillStyle = bg;
    ctx.fillRect(0, H * 0.55, W, H * 0.45);

    if (teks) {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `700 46px ${FD}`;
      ctx.shadowColor = 'rgba(0,0,0,0.75)';
      ctx.shadowBlur = 14;
      ctx.shadowOffsetY = 3;
      const baris = wrapLines(ctx, teks, W - 120);
      const mulaiY = H * 0.46 - (baris.length - 1) * 28;
      baris.slice(0, 4).forEach((b, i) => ctx.fillText(b, W / 2, mulaiY + i * 58));
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
    }

    return canvas.toBuffer('image/png');
  });
}

/* ==========================================================================
 * 7) BUBBLE STIKER TRANSPARAN (.qc) — untuk dijadikan stiker WhatsApp
 *
 *  Keluhan asli: ".qc kok kayak gambar bukan pesan". Karena stiker WA tidak
 *  bisa berupa screenshot penuh (512x512, transparan), yang paling "pesan"
 *  adalah gelembung chat iOS mengambang: bubble #2b2d2c membulat, teks putih
 *  auto-shrink, jam di kanan bawah, ekor kecil di kiri bawah, bayangan halus.
 *  Background TRANSPARAN -> tampil sebagai stiker pesan asli.
 * ========================================================================== */
async function renderBubbleSticker(options = {}) {
  registerFonts();
  /* Bubble WA asli (stiker transparan 512x512):
     - { gaya: 'keluar' } (default) : bubble HIJAU #005c4b + ekor kanan + centang biru ✓✓
     - { gaya: 'masuk' }            : bubble abu #202c33 + ekor kiri (tanpa centang)
     - { kutip: {...} }             : blok quote di atas teks (nama + potongan pesan)
     - { nama }                     : nama pengirim berwarna (untuk chat grup)          */
  const {
    text = '', time = '', nama = '', gaya = 'keluar', kutip = null,
    maksLebar = 448, maksTinggi = 448
  } = options;

  return queueRender(async () => {
    const S = 512;
    const canvas = createCanvas(S, S);
    const ctx = canvas.getContext('2d');

    const teks = String(text == null ? '' : text).trim();
    if (!teks) throw new Error('Teks quote kosong.');
    const keluar = String(gaya).toLowerCase() !== 'masuk';
    const jam = (String(time || '').trim() || jamWIB()).replace(':', '.');
    const WPUTIH = '#e9edef';
    const padX = 26, padY = 18;
    const innerMaxW = maksLebar - padX * 2;
    const CHEK_W = 26;          // ruang centang biru di samping jam

    // ---------- blok quote (opsional) ----------
    // lebar baris quote selalu <= innerMaxW - 14 (indent bar + padding)
    const kutipAda = !!(kutip && (kutip.nama || kutip.teks));
    let qNama = '', qTeks = '', qLines = [], qLineH = 0, qNamaH = 0, qH = 0;
    if (kutipAda) {
      qNama = String(kutip.nama || '').trim().slice(0, 28);
      qTeks = String(kutip.teks || '').trim().slice(0, 220);
    }

    // ---------- cari ukuran huruf terbesar yang muat ----------
    let fontSize = 46, lines = [], lineH = 0, timeSize = 26, timeH = 0;
    let bw = 0, bh = 0, inlineTime = false;
    const qFont = (fs) => Math.max(18, Math.round(fs * 0.62));
    for (; fontSize >= 16; fontSize -= 2) {
      ctx.font = `600 ${fontSize}px ${FTM}`;
      lineH = Math.round(fontSize * 1.26);
      timeSize = Math.max(15, Math.round(fontSize * 0.56));
      timeH = Math.round(timeSize * 1.3);

      if (kutipAda) {
        const qfs = qFont(fontSize);
        qLineH = Math.round(qfs * 1.3);
        ctx.font = `500 ${qfs}px ${FT}`;
        qLines = qTeks ? wrapLines(ctx, qTeks, innerMaxW - 46) : [];
        qNamaH = qNama ? Math.round(qfs * 1.35) : 0;
        qH = 10 + qNamaH + qLines.length * qLineH + 10;
      } else { qH = 0; }

      /* FIX: font quote (kecil) masih aktif di sini -> teks utama terukur
         terlalu kecil lalu meluber keluar bubble. Set ulang font utama. */
      ctx.font = `600 ${fontSize}px ${FTM}`;
      lines = wrapLines(ctx, teks, innerMaxW);
      ctx.font = `500 ${timeSize}px ${FT}`;
      const tw = ctx.measureText(jam).width + (keluar ? CHEK_W : 0);
      const last = lines[lines.length - 1] || '';
      ctx.font = `600 ${fontSize}px ${FTM}`;
      const lastW = ctx.measureText(last).width;
      // jam inline hanya bila TIDAK ada blok kutipan (kalau ada, jam selalu di baris bawah)
      inlineTime = !kutipAda && lines.length === 1 && (lastW + tw + 28 <= innerMaxW);
      const contentH = (inlineTime ? lineH : lines.length * lineH + timeH);
      let maxLineW = 0;
      for (const b of lines) maxLineW = Math.max(maxLineW, ctx.measureText(b).width);
      const minW = inlineTime ? 120 : 150;
      bw = Math.ceil(Math.max(inlineTime ? lastW + tw + 64 : Math.max(maxLineW + 2 * padX, tw + 2 * padX + 10), minW));
      // blok quote: lebar ikut isi quote (min 150)
      if (kutipAda) {
        const fs2 = qFont(fontSize);
        ctx.font = `600 ${fs2}px ${FTM}`;
        let mw = qNama ? ctx.measureText(qNama).width : 0;
        ctx.font = `500 ${fs2}px ${FT}`;
        for (const b of qLines) mw = Math.max(mw, ctx.measureText(b).width);
        bw = Math.max(bw, Math.min(innerMaxW, Math.ceil(mw) + 46 + 2 * padX));
      }
      bw = Math.min(maksLebar, bw);
      bh = qH + contentH + 2 * padY + (inlineTime ? 0 : 4);
      if (bh <= maksTinggi - (qH ? 0 : 0)) break;
    }
    // quote bisa terlalu tinggi -> potong baris2 terakhir
    if (kutipAda) {
      while (bh > maksTinggi && qLines.length > 1) { qLines.pop(); qH -= qLineH; bh -= qLineH; }
    }

    const bx = Math.round((S - (bw + (keluar ? 0 : 0))) / 2);
    const by = Math.round((S - bh) / 2);

    // ---------- bentuk bubble + ekor ----------
    const warna = keluar ? '#005c4b' : '#202c33';
    const gradAtas = keluar ? '#04614e' : '#26343c';
    const gradBawah = keluar ? '#005c4b' : '#1f2a31';
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 5;
    ctx.fillStyle = warna;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 26);
    ctx.fill();
    if (keluar) {
      // ekor KANAN-bawah (bubble keluar, seperti WA) — lebih gemuk & melengkung
      ctx.beginPath();
      ctx.moveTo(bx + bw - 30, by + bh - 14);
      ctx.quadraticCurveTo(bx + bw - 4, by + bh - 2, bx + bw + 18, by + bh + 16);
      ctx.quadraticCurveTo(bx + bw - 6, by + bh + 12, bx + bw - 24, by + bh - 1);
      ctx.closePath();
      ctx.fill();
    } else {
      // ekor KIRI-bawah (bubble masuk)
      ctx.beginPath();
      ctx.moveTo(bx + 30, by + bh - 14);
      ctx.quadraticCurveTo(bx + 4, by + bh - 2, bx - 18, by + bh + 16);
      ctx.quadraticCurveTo(bx + 6, by + bh + 12, bx + 24, by + bh - 1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // gradien halus (khas WA iOS)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 26);
    ctx.clip();
    const g = ctx.createLinearGradient(0, by, 0, by + bh);
    g.addColorStop(0, gradAtas);
    g.addColorStop(1, gradBawah);
    ctx.fillStyle = g;
    ctx.fillRect(bx, by, bw, bh);
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    let cy = by + padY;

    // ---------- nama pengirim (opsional) ----------
    if (nama) {
      const nm = String(nama).trim().slice(0, 22);
      ctx.font = `600 ${Math.max(17, Math.round(fontSize * 0.5))}px ${FTM}`;
      ctx.fillStyle = '#53bdeb';   // biru nama pengirim di WA
      ctx.fillText(nm, bx + padX, cy + Math.round(fontSize * 0.45));
      cy += Math.round(fontSize * 0.62);
    }

    // ---------- blok quote ----------
    if (kutipAda) {
      const qfs = qFont(fontSize);
      // latar lebih gelap + batang aksen kiri
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bx + padX, cy, bw - 2 * padX, qH, 10);   // ikut lebar bubble
      ctx.fillStyle = keluar ? 'rgba(0,0,0,0.28)' : 'rgba(0,0,0,0.32)';
      ctx.fill();
      ctx.restore();
      // batang aksen
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bx + padX, cy + 6, 5, qH - 12, 3);
      ctx.fillStyle = keluar ? '#25d366' : '#53bdeb';
      ctx.fill();
      ctx.restore();
      let qy = cy + 10;
      const qx = bx + padX + 20;
      if (qNama) {
        ctx.font = `600 ${qfs}px ${FTM}`;
        ctx.fillStyle = keluar ? '#7ee3a0' : '#53bdeb';
        ctx.fillText(qNama, qx, qy + Math.round(qfs * 0.9));
        qy += qNamaH;
      }
      ctx.font = `500 ${qfs}px ${FT}`;
      ctx.fillStyle = 'rgba(233,237,239,0.82)';
      for (const b of qLines) {
        ctx.fillText(b, qx, qy + Math.round(qfs * 0.9));
        qy += qLineH;
      }
      cy += qH + 6;
    }

    // ---------- teks utama ----------
    ctx.fillStyle = WPUTIH;
    ctx.font = `600 ${fontSize}px ${FTM}`;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], bx + padX, cy + Math.round(fontSize * 0.86));
      cy += lineH;
    }

    // ---------- jam + centang biru ✓✓ ----------
    ctx.font = `500 ${timeSize}px ${FT}`;
    ctx.fillStyle = 'rgba(233,237,239,0.60)';
    if (inlineTime) {
      ctx.textAlign = 'right';
      const xJam = bx + bw - padX - (keluar ? CHEK_W : 0);
      const yJam = by + padY + Math.round(fontSize * 0.86);
      ctx.fillText(jam, xJam, yJam);
      if (keluar) gambarCentang(ctx, xJam + 5, yJam - timeSize * 0.78, timeSize);
      ctx.textAlign = 'left';
    } else {
      ctx.textAlign = 'right';
      const xJam = bx + bw - padX - (keluar ? CHEK_W : 0);
      const yJam = cy + Math.round(timeSize * 0.62);
      ctx.fillText(jam, xJam, yJam);
      if (keluar) gambarCentang(ctx, xJam + 5, yJam - timeSize * 0.78, timeSize);
      ctx.textAlign = 'left';
    }

    return canvas.toBuffer('image/png');
  });
}

/* centang biru WA (✓✓) digambar sebagai dua polyline */
function gambarCentang(ctx, x, y, size) {
  ctx.save();
  ctx.strokeStyle = '#53bdeb';
  ctx.lineWidth = Math.max(1.6, size * 0.11);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const s = size * 0.42;
  for (let i = 0; i < 2; i++) {
    const ox = x + i * s * 0.78;
    ctx.beginPath();
    ctx.moveTo(ox, y + s * 0.55);
    ctx.lineTo(ox + s * 0.38, y + s * 0.95);
    ctx.lineTo(ox + s * 0.95, y + s * 0.08);
    ctx.stroke();
  }
  ctx.restore();
}

module.exports = {
  renderChatHP,
  renderTransfer,
  renderKatalogAkun,
  renderLayarPanggilan,
  renderLayarSpek,
  renderFrameVideo,
  renderBubbleSticker
};
