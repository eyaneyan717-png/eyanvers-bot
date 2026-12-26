'use strict';
/* ============================================================================
 * BILIAR (8-BALL MINI) — HTML MINI, dimainkan di dalam chat.
 *
 * Diminta owner: *"tambahkan game biliard"*. Versi lama di repo tidak punya
 * meja sama sekali, jadi ini penulisan baru:
 *   • meja + 4 lubang sudut + 2 lubang tengah,
 *   • kamu (bola padat 1–2) lawan bot (bola strip 9–10), plus bola 8 hitam
 *     yang harus dimasukkan TERAKHIR,
 *   • ketuk meja untuk membidik, atur kekuatan, lalu tembak,
 *   • fisika: gesekan, pantulan bantalan, tumbukan bola-bola elastis,
 *   • masuk bola sendiri = lanjut; tidak masuk = giliran bot,
 *   • bola putih masuk lubang = foul, bola putih dikembalikan.
 *
 * Semua gambar digambar Canvas 2D — tanpa aset gambar, jadi tetap jalan
 * walau halaman dibuka tanpa internet.
 * ========================================================================== */
const { bingkai } = require('./arcade-html');

/* Kanvas 360×210. Bingkai kayu di luar, felt di dalam (x0..x0+pw).
   Fisika memakai batas FELT, bukan batas kanvas — dulu bantalan menempel di
   tepi kanvas sehingga lubang tampak menggantung di luar meja. */
const MEJA = { w: 360, h: 210, x0: 20, y0: 20, pw: 320, ph: 170, r: 7.6 };
const LUBANG = [
  { x: 26, y: 26 }, { x: 180, y: 22 }, { x: 334, y: 26 },
  { x: 26, y: 184 }, { x: 180, y: 188 }, { x: 334, y: 184 },
];
const GESEKAN = 0.988;
const PANTUL = 0.92;

/** Bola masuk lubang? (jarak pusat bola ke pusat lubang) */
function diLubang(bola, jariLubang = 11) {
  return LUBANG.some((l) => Math.hypot(bola.x - l.x, bola.y - l.y) <= jariLubang);
}

/** Pantulan bantalan: balikkan kecepatan + taruh di dalam batas FELT. */
function pantul(bola, meja = MEJA) {
  const r = bola.r;
  const x0 = meja.x0 || 0, y0 = meja.y0 || 0;
  const x1 = x0 + (meja.pw || meja.w), y1 = y0 + (meja.ph || meja.h);
  let kena = false;
  if (bola.x - r < x0) { bola.x = x0 + r; bola.vx = Math.abs(bola.vx) * PANTUL; kena = true; }
  if (bola.x + r > x1) { bola.x = x1 - r; bola.vx = -Math.abs(bola.vx) * PANTUL; kena = true; }
  if (bola.y - r < y0) { bola.y = y0 + r; bola.vy = Math.abs(bola.vy) * PANTUL; kena = true; }
  if (bola.y + r > y1) { bola.y = y1 - r; bola.vy = -Math.abs(bola.vy) * PANTUL; kena = true; }
  return kena;
}

/** Tumbukan dua bola (elastis, massa sama) — mengubah vx/vy keduanya. */
function tabrakanBola(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const jarak = Math.hypot(dx, dy);
  const min = a.r + b.r;
  if (jarak === 0 || jarak >= min) return false;
  const nx = dx / jarak, ny = dy / jarak;
  /* pisahkan supaya tidak tumpang tindih */
  const dorong = (min - jarak) / 2 + 0.01;
  a.x -= nx * dorong; a.y -= ny * dorong;
  b.x += nx * dorong; b.y += ny * dorong;
  /* tukar komponen kecepatan sepanjang garis tumbukan */
  const va = a.vx * nx + a.vy * ny;
  const vb = b.vx * nx + b.vy * ny;
  if (va - vb <= 0) return false;
  const selisih = va - vb;
  a.vx -= selisih * nx; a.vy -= selisih * ny;
  b.vx += selisih * nx; b.vy += selisih * ny;
  return true;
}

/** Gesekan per langkah; true kalau bola sudah berhenti. */
function gesek(bola, faktor = GESEKAN) {
  bola.vx *= faktor; bola.vy *= faktor;
  if (Math.hypot(bola.vx, bola.vy) < 0.05) { bola.vx = 0; bola.vy = 0; return true; }
  return false;
}

/** Arah dari bola putih ke titik ketuk — satuannya vektor. */
function arahTembak(dari, ke) {
  const dx = ke.x - dari.x, dy = ke.y - dari.y;
  const l = Math.hypot(dx, dy) || 1;
  return { x: dx / l, y: dy / l };
}

/** Susun bola awal: putih di kiri, kelompok di kanan. */
function bolaAwal() {
  const r = MEJA.r, cy = MEJA.y0 + MEJA.ph / 2;
  const kiri = MEJA.x0 + MEJA.pw * 0.26;
  const kanan = MEJA.x0 + MEJA.pw * 0.72;
  return [
    { id: 'putih', x: kiri, y: cy, r, vx: 0, vy: 0, warna: '#f7f7f2', jenis: 'putih' },
    { id: 1, x: kanan, y: cy - 20, r, vx: 0, vy: 0, warna: '#ffd166', jenis: 'kamu' },
    { id: 2, x: kanan, y: cy + 20, r, vx: 0, vy: 0, warna: '#4cc9f0', jenis: 'kamu' },
    { id: 9, x: kanan + 22, y: cy - 46, r, vx: 0, vy: 0, warna: '#f4a261', jenis: 'bot' },
    { id: 10, x: kanan + 22, y: cy + 46, r, vx: 0, vy: 0, warna: '#a06cd5', jenis: 'bot' },
    { id: 8, x: kanan + 22, y: cy, r, vx: 0, vy: 0, warna: '#1b1b1b', jenis: 'delapan' },
  ];
}

function halamanBiliar({ nama = 'kamu' } = {}) {
  const badan = `
  <div class="info">
    <span>🎱 bola kamu <b id="sisaKamu">2</b></span>
    <span>🎯 bola bot <b id="sisaBot">2</b></span>
    <span>💥 kekuatan <b id="kekuatan">55%</b></span>
  </div>
  <div class="meja">
    <canvas id="kanvas" width="${MEJA.w}" height="${MEJA.h}"></canvas>
    <div class="petunjuk" id="petunjuk">Ketuk meja untuk membidik, lalu tekan TEMBAK</div>
  </div>
  <label class="geser">Kekuatan
    <input id="tenaga" type="range" min="20" max="100" value="55">
  </label>
  <div class="bar">
    <button class="utama" id="tembak">🎯 TEMBAK</button>
    <button id="baru">🔄 Game baru</button>
  </div>
  <div class="status" id="status">Bidik dengan mengetuk meja, lalu <b>TEMBAK</b>. Masukkan bola 8 terakhir!</div>`;

  const css = `
  .meja{position:relative;margin-top:12px;border-radius:14px;overflow:hidden;background:#0a3d2a;
    box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
  canvas{display:block;width:100%;height:auto;touch-action:manipulation}
  .petunjuk{position:absolute;left:0;right:0;bottom:0;text-align:center;font-size:10.5px;color:#bfe8d4;
    padding:4px;background:linear-gradient(to top,rgba(6,26,18,.9),transparent)}
  .geser{display:flex;align-items:center;gap:10px;margin-top:12px;font-size:12.5px;color:var(--redup)}
  .geser input{flex:1;accent-color:#39d98a}`;

  const skrip = `
/*LOGIKA-MULAI*/
var Biliar = (function(){
  var MEJA = ${JSON.stringify(MEJA)};
  var LUBANG = ${JSON.stringify(LUBANG)};
  var GESEKAN = ${GESEKAN}, PANTUL = ${PANTUL};
  function diLubang(bola, jariLubang){
    jariLubang = jariLubang || 11;
    for (var i = 0; i < LUBANG.length; i++){
      var l = LUBANG[i];
      if (Math.sqrt(Math.pow(bola.x - l.x, 2) + Math.pow(bola.y - l.y, 2)) <= jariLubang) return true;
    }
    return false;
  }
  function pantul(bola, meja){
    meja = meja || MEJA;
    var r = bola.r, kena = false;
    var x0 = meja.x0 || 0, y0 = meja.y0 || 0;
    var x1 = x0 + (meja.pw || meja.w), y1 = y0 + (meja.ph || meja.h);
    if (bola.x - r < x0){ bola.x = x0 + r; bola.vx = Math.abs(bola.vx) * PANTUL; kena = true; }
    if (bola.x + r > x1){ bola.x = x1 - r; bola.vx = -Math.abs(bola.vx) * PANTUL; kena = true; }
    if (bola.y - r < y0){ bola.y = y0 + r; bola.vy = Math.abs(bola.vy) * PANTUL; kena = true; }
    if (bola.y + r > y1){ bola.y = y1 - r; bola.vy = -Math.abs(bola.vy) * PANTUL; kena = true; }
    return kena;
  }
  function tabrakanBola(a, b){
    var dx = b.x - a.x, dy = b.y - a.y;
    var jarak = Math.sqrt(dx*dx + dy*dy), min = a.r + b.r;
    if (jarak === 0 || jarak >= min) return false;
    var nx = dx / jarak, ny = dy / jarak;
    var dorong = (min - jarak) / 2 + 0.01;
    a.x -= nx * dorong; a.y -= ny * dorong;
    b.x += nx * dorong; b.y += ny * dorong;
    var va = a.vx * nx + a.vy * ny, vb = b.vx * nx + b.vy * ny;
    if (va - vb <= 0) return false;
    var selisih = va - vb;
    a.vx -= selisih * nx; a.vy -= selisih * ny;
    b.vx += selisih * nx; b.vy += selisih * ny;
    return true;
  }
  function gesek(bola, faktor){
    faktor = faktor || GESEKAN;
    bola.vx *= faktor; bola.vy *= faktor;
    if (Math.sqrt(bola.vx*bola.vx + bola.vy*bola.vy) < 0.05){ bola.vx = 0; bola.vy = 0; return true; }
    return false;
  }
  function arahTembak(dari, ke){
    var dx = ke.x - dari.x, dy = ke.y - dari.y;
    var l = Math.sqrt(dx*dx + dy*dy) || 1;
    return { x: dx / l, y: dy / l };
  }
  return { MEJA: MEJA, LUBANG: LUBANG, diLubang: diLubang, pantul: pantul,
    tabrakanBola: tabrakanBola, gesek: gesek, arahTembak: arahTembak };
})();
/*LOGIKA-SELESAI*/
(function(){
  'use strict';
  var KANVAS = document.getElementById('kanvas');
  var ctx = KANVAS.getContext('2d');
  var elStatus = document.getElementById('status');
  var elPetunjuk = document.getElementById('petunjuk');
  var elKekuatan = document.getElementById('kekuatan');
  var elTenaga = document.getElementById('tenaga');
  var elSisaKamu = document.getElementById('sisaKamu');
  var elSisaBot = document.getElementById('sisaBot');
  var MEJA = Biliar.MEJA;
  var S = null, raf = null, sasaran = null;

  function bolaAwal(){
    var r = MEJA.r, cy = MEJA.y0 + MEJA.ph / 2;
    var kiri = MEJA.x0 + MEJA.pw * 0.26, kanan = MEJA.x0 + MEJA.pw * 0.72;
    return [
      { id: 'putih', x: kiri, y: cy, r: r, vx: 0, vy: 0, warna: '#f7f7f2', jenis: 'putih' },
      { id: 1, x: kanan, y: cy - 20, r: r, vx: 0, vy: 0, warna: '#ffd166', jenis: 'kamu' },
      { id: 2, x: kanan, y: cy + 20, r: r, vx: 0, vy: 0, warna: '#4cc9f0', jenis: 'kamu' },
      { id: 9, x: kanan + 22, y: cy - 46, r: r, vx: 0, vy: 0, warna: '#f4a261', jenis: 'bot' },
      { id: 10, x: kanan + 22, y: cy + 46, r: r, vx: 0, vy: 0, warna: '#a06cd5', jenis: 'bot' },
      { id: 8, x: kanan + 22, y: cy, r: r, vx: 0, vy: 0, warna: '#1b1b1b', jenis: 'delapan' }
    ];
  }

  function baru(){
    S = { bola: bolaAwal(), giliran: 0, jalan: false, selesai: false, masuk: 0 };
    sasaran = { x: 160, y: MEJA.h / 2 };
    elStatus.innerHTML = 'Bidik dengan mengetuk meja, lalu <b>TEMBAK</b>. Bola 8 dimasukkan terakhir.';
    if (elPetunjuk) elPetunjuk.style.display = 'block';
    hitungSisa();
    gambar();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(ulang);
  }

  function hitungSisa(){
    if (!S) return;
    var kamu = 0, bot = 0;
    for (var i = 0; i < S.bola.length; i++){
      if (S.bola[i].jenis === 'kamu') kamu++;
      if (S.bola[i].jenis === 'bot') bot++;
    }
    if (elSisaKamu) elSisaKamu.textContent = String(kamu);
    if (elSisaBot) elSisaBot.textContent = String(bot);
    return { kamu: kamu, bot: bot };
  }

  /* ---------- gambar meja (versi baru: ada kayu, bantalan, bayangan) ---------- */
  function bulat(x, y, w, h, r){
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function isiGrad(x0, y0, x1, y1, kaki){          /* gradien linear, aman */
    try { var g = ctx.createLinearGradient(x0, y0, x1, y1); kaki(g); return g; } catch (_) { return kaki(null) || '#123'; }
  }
  function isiRad(x, y, r0, r1, kaki){
    try { var g = ctx.createRadialGradient(x, y, r0, x, y, r1); kaki(g); return g; } catch (_) { return kaki(null) || '#123'; }
  }

  function meja(){
    /* kayu bingkai */
    ctx.fillStyle = isiGrad(0, 0, MEJA.w, MEJA.h, function(g){
      if (!g) return '#5c1d18';
      g.addColorStop(0, '#a4342c'); g.addColorStop(.45, '#7d2620');
      g.addColorStop(1, '#4c1512'); return null;
    });
    bulat(0, 0, MEJA.w, MEJA.h, 16); ctx.fill();
    /* urat kayu halus */
    ctx.save();
    bulat(1, 1, MEJA.w - 2, MEJA.h - 2, 15); ctx.clip();
    for (var gg = 0; gg < 9; gg++){
      ctx.strokeStyle = gg % 2 ? 'rgba(255,190,170,.05)' : 'rgba(0,0,0,.12)';
      ctx.lineWidth = gg % 2 ? 1 : 2;
      ctx.beginPath();
      ctx.moveTo(0, 6 + gg * 24);
      ctx.bezierCurveTo(MEJA.w * .3, 2 + gg * 24, MEJA.w * .7, 14 + gg * 24, MEJA.w, 8 + gg * 24);
      ctx.stroke();
    }
    ctx.restore();
    /* kilau tipis di tepi + bayangan tepi luar */
    ctx.strokeStyle = 'rgba(255,200,180,.22)'; ctx.lineWidth = 1.4;
    bulat(3, 3, MEJA.w - 6, MEJA.h - 6, 13); ctx.stroke();
    ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 2;
    bulat(1, 1, MEJA.w - 2, MEJA.h - 2, 15); ctx.stroke();

    /* felt */
    var x0 = MEJA.x0, y0 = MEJA.y0, w = MEJA.pw, h = MEJA.ph;
    ctx.fillStyle = isiGrad(0, y0, 0, y0 + h, function(g){
      if (!g) return '#1b6f8d';
      g.addColorStop(0, '#2a90b3'); g.addColorStop(.55, '#1d7695'); g.addColorStop(1, '#125771'); return null;
    });
    bulat(x0, y0, w, h, 9); ctx.fill();
    /* cahaya lembut di tengah felt */
    ctx.fillStyle = isiRad(x0 + w / 2, y0 + h / 2, 10, w * 0.62, function(g){
      if (!g) return 'rgba(255,255,255,0)';
      g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); return null;
    });
    bulat(x0, y0, w, h, 9); ctx.fill();
    /* bayangan dalam (bantalan terasa tebal) */
    ctx.strokeStyle = 'rgba(0,0,0,.42)'; ctx.lineWidth = 5;
    bulat(x0 + 2.5, y0 + 2.5, w - 5, h - 5, 8); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.10)'; ctx.lineWidth = 1;
    bulat(x0 + 6, y0 + 6, w - 12, h - 12, 6); ctx.stroke();

    /* titik jangkar (head spot) + garis D */
    var cx = x0 + w * 0.26, cy = y0 + h / 2;
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath(); ctx.arc(cx, cy, 2, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, h * 0.17, -Math.PI / 2, Math.PI / 2); ctx.stroke();

    /* berlian penanda di bantalan */
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    for (var d = 1; d <= 3; d++){
      var fx = x0 + (w * d) / 4;
      ctx.beginPath(); ctx.arc(fx, y0 - 10, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(fx, y0 + h + 10, 2, 0, Math.PI * 2); ctx.fill();
    }
    for (var e = 1; e <= 2; e++){
      var fy = y0 + (h * e) / 3;
      ctx.beginPath(); ctx.arc(x0 - 10, fy, 2, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(x0 + w + 10, fy, 2, 0, Math.PI * 2); ctx.fill();
    }

    /* lubang: gelap dengan bibir mengilap */
    for (var i = 0; i < Biliar.LUBANG.length; i++){
      var l = Biliar.LUBANG[i];
      ctx.fillStyle = isiRad(l.x, l.y, 1, 11, function(g){
        if (!g) return '#04120b';
        g.addColorStop(0, '#000'); g.addColorStop(.75, '#04150d'); g.addColorStop(1, '#0a2a1a'); return null;
      });
      ctx.beginPath(); ctx.arc(l.x, l.y, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(4,20,12,.9)'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(l.x, l.y, 11.4, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.lineWidth = 1.1;
      ctx.beginPath(); ctx.arc(l.x, l.y, 9.4, Math.PI * 1.08, Math.PI * 1.72); ctx.stroke();
    }
  }

  function bolaSatu(b){
    var r = b.r;
    /* bayangan di felt */
    ctx.fillStyle = 'rgba(0,0,0,.30)';
    ctx.beginPath(); ctx.ellipse(b.x + 1.6, b.y + 2.6, r * 0.98, r * 0.62, 0, 0, Math.PI * 2); ctx.fill();

    /* badan */
    if (b.jenis === 'bot'){                       /* bola strip: putih + pita warna */
      ctx.fillStyle = '#f6f4ee';
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.save();
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = b.warna; ctx.fillRect(b.x - r, b.y - r * 0.62, r * 2, r * 1.24);
      ctx.restore();
    } else {
      ctx.fillStyle = isiRad(b.x - r * 0.34, b.y - r * 0.42, r * 0.12, r,
        function(g){
          if (!g) return b.warna;
          g.addColorStop(0, '#ffffff'); g.addColorStop(.28, b.warna);
          g.addColorStop(1, b.warna); return null;
        });
      ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
      /* pinggir gelap supaya bulat terasa */
      ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 0.9;
      ctx.beginPath(); ctx.arc(b.x, b.y, r - 0.4, 0, Math.PI * 2); ctx.stroke();
    }

    /* nomor */
    if (b.id !== 'putih'){
      ctx.fillStyle = '#fbfbf7';
      ctx.beginPath(); ctx.arc(b.x, b.y, r * 0.46, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#1b1b1b';
      ctx.font = 'bold ' + Math.max(5, Math.round(r * 0.72)) + 'px system-ui,sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(b.id), b.x, b.y + 0.4);
    }

    /* kilau atas */
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    ctx.beginPath(); ctx.ellipse(b.x - r * 0.33, b.y - r * 0.42, r * 0.3, r * 0.19, -0.5, 0, Math.PI * 2); ctx.fill();
  }

  function stik(putih, arah, tenaga){
    var p = 0.35 + tenaga * 0.65;
    var ujung = { x: putih.x - arah.x * (putih.r + 3), y: putih.y - arah.y * (putih.r + 3) };
    var panjang = 54 + p * 22;
    var ekor = { x: putih.x - arah.x * (putih.r + 3 + panjang), y: putih.y - arah.y * (putih.r + 3 + panjang) };
    var nx = -arah.y, ny = arah.x;                 /* sumbu tegak lurus */
    var w1 = 2.6, w2 = 1.6;
    ctx.fillStyle = isiGrad(ujung.x, ujung.y, ekor.x, ekor.y, function(g){
      if (!g) return '#e2c191';
      g.addColorStop(0, '#fdf0d6'); g.addColorStop(.30, '#e6c793');
      g.addColorStop(.72, '#b9884e'); g.addColorStop(1, '#6d4420'); return null;
    });
    ctx.beginPath();
    ctx.moveTo(ujung.x + nx * w1, ujung.y + ny * w1);
    ctx.lineTo(ekor.x + nx * w2, ekor.y + ny * w2);
    ctx.lineTo(ekor.x - nx * w2, ekor.y - ny * w2);
    ctx.lineTo(ujung.x - nx * w1, ujung.y - ny * w1);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(40,22,10,.55)'; ctx.lineWidth = 0.8; ctx.stroke();
    /* ujung biru (tip) + pembalut gagang */
    ctx.fillStyle = '#2f6fb5';
    ctx.beginPath(); ctx.arc(ujung.x, ujung.y, 2.2, 0, Math.PI * 2); ctx.fill();
    var gagang = { x: putih.x - arah.x * (putih.r + 3 + panjang * 0.42), y: putih.y - arah.y * (putih.r + 3 + panjang * 0.42) };
    ctx.strokeStyle = 'rgba(30,18,10,.85)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(gagang.x + nx * 1.5, gagang.y + ny * 1.5);
    ctx.lineTo(ekor.x + nx * 1.3, ekor.y + ny * 1.3); ctx.stroke();
  }

  function gambar(){
    ctx.clearRect(0, 0, MEJA.w, MEJA.h);
    meja();
    if (!S) return;

    var putih = null, i;
    for (i = 0; i < S.bola.length; i++) if (S.bola[i].jenis === 'putih') putih = S.bola[i];

    /* garis bidik + bayangan bola putih di ujung + stik */
    if (!S.jalan && !S.selesai && S.giliran === 0 && putih && sasaran){
      var a = Biliar.arahTembak(putih, sasaran);
      var jauh = 150;
      /* cari bola pertama yang kena garis bidik */
      for (var t = 6; t < jauh; t += 1){
        var px = putih.x + a.x * t, py = putih.y + a.y * t;
        var kena = false;
        for (i = 0; i < S.bola.length; i++){
          var o = S.bola[i];
          if (o === putih) continue;
          if (Math.sqrt(Math.pow(px - o.x, 2) + Math.pow(py - o.y, 2)) < o.r + putih.r){
            jauh = Math.max(6, t - 1); kena = true; break;
          }
        }
        if (kena) break;
        if (px < MEJA.x0 || px > MEJA.x0 + MEJA.pw || py < MEJA.y0 || py > MEJA.y0 + MEJA.ph){ jauh = t; break; }
      }
      ctx.strokeStyle = 'rgba(255,255,255,.42)'; ctx.lineWidth = 1.2;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(putih.x, putih.y);
      ctx.lineTo(putih.x + a.x * jauh, putih.y + a.y * jauh); ctx.stroke();
      ctx.setLineDash([]);
      /* bola hantu di ujung */
      ctx.strokeStyle = 'rgba(255,255,255,.30)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(putih.x + a.x * jauh, putih.y + a.y * jauh, putih.r, 0, Math.PI * 2); ctx.stroke();
      var kekuatan = 0.55;
      try { kekuatan = (parseFloat(elTenaga && elTenaga.value) || 55) / 100; } catch (_) {}
      stik(putih, a, kekuatan);
    }

    for (i = 0; i < S.bola.length; i++) bolaSatu(S.bola[i]);
  }

  function adaGerak(){
    for (var i = 0; i < S.bola.length; i++){
      if (Math.abs(S.bola[i].vx) > 0.01 || Math.abs(S.bola[i].vy) > 0.01) return true;
    }
    return false;
  }

  function fisika(){
    var i, j, b;
    for (i = 0; i < S.bola.length; i++){
      b = S.bola[i];
      b.x += b.vx; b.y += b.vy;
      Biliar.pantul(b, MEJA);
      Biliar.gesek(b);
    }
    for (i = 0; i < S.bola.length; i++){
      for (j = i + 1; j < S.bola.length; j++) Biliar.tabrakanBola(S.bola[i], S.bola[j]);
    }
    /* masuk lubang */
    for (i = S.bola.length - 1; i >= 0; i--){
      var bola = S.bola[i];
      if (!Biliar.diLubang(bola, 10)) continue;
      S.bola.splice(i, 1);
      S.masuk++;
      if (bola.jenis === 'putih'){
        S.bola.push({ id: 'putih', x: 80, y: MEJA.h/2, r: 7.2, vx: 0, vy: 0, warna: '#f7f7f2', jenis: 'putih' });
        catat('⚠️ Bola putih masuk lubang — foul, bola dikembalikan.');
      } else if (bola.jenis === 'delapan'){
        var sisa = hitungSisa();
        if (S.giliran === 0 && sisa.kamu === 0) return selesai(0);
        if (S.giliran === 1 && sisa.bot === 0) return selesai(1);
        return selesai(S.giliran === 0 ? 1 : 0);
      } else {
        catat((bola.jenis === 'kamu' ? '🟡 Kamu' : '🟠 Bot') + ' memasukkan bola ' + bola.id + '.');
      }
    }
    hitungSisa();
  }

  function catat(teks){ elStatus.innerHTML = teks; }

  function selesai(pemenang){
    S.selesai = true; S.jalan = false;
    elStatus.innerHTML = pemenang === 0 ? '🏆 <b>Kamu menang!</b> Ketuk Game baru.'
      : '🤖 <b>Bot menang.</b> Ketuk Game baru untuk coba lagi.';
  }

  function ulang(){
    if (S && !S.selesai){
      for (var s = 0; s < 3; s++) fisika();
      if (S.jalan && !adaGerak()){
        S.jalan = false;
        var sisa = hitungSisa();
        if (S.giliran === 0 && S.masuk > 0){
          S.masuk = 0;
          elStatus.innerHTML = '🎯 Bola masuk! Giliranmu lagi.';
        } else if (S.giliran === 0){
          S.masuk = 0;
          giliranBot();
        } else {
          S.giliran = 0; S.masuk = 0;
          elStatus.innerHTML = '🎯 Giliranmu — bidik lalu TEMBAK.';
        }
      }
    }
    gambar();
    raf = requestAnimationFrame(ulang);
  }

  function tembak(arah, tenaga){
    var putih = null;
    for (var i = 0; i < S.bola.length; i++) if (S.bola[i].jenis === 'putih') putih = S.bola[i];
    if (!putih) return;
    var k = Math.max(0.2, Math.min(1, tenaga));
    putih.vx = arah.x * (4 + k * 9);
    putih.vy = arah.y * (4 + k * 9);
    S.jalan = true;
  }

  function giliranBot(){
    if (!S || S.selesai) return;
    S.giliran = 1;
    elStatus.innerHTML = '🤖 Bot membidik…';
    setTimeout(function(){
      var bola = S.bola;
      var putih = null, target = null, jarakMin = 1e9;
      for (var i = 0; i < bola.length; i++) if (bola[i].jenis === 'putih') putih = bola[i];
      for (var j = 0; j < bola.length; j++){
        if (bola[j].jenis !== 'bot') continue;
        var d = Math.sqrt(Math.pow(bola[j].x - putih.x, 2) + Math.pow(bola[j].y - putih.y, 2));
        if (d < jarakMin){ jarakMin = d; target = bola[j]; }
      }
      if (!putih || !target){ selesai(0); return; }
      /* bidik sedikit di belakang arah lubang terdekat dari target */
      var lubang = Biliar.LUBANG[0], jm = 1e9;
      for (var l = 0; l < Biliar.LUBANG.length; l++){
        var dl = Math.sqrt(Math.pow(Biliar.LUBANG[l].x - target.x, 2) + Math.pow(Biliar.LUBANG[l].y - target.y, 2));
        if (dl < jm){ jm = dl; lubang = Biliar.LUBANG[l]; }
      }
      var arah = Biliar.arahTembak(putih, { x: target.x - (lubang.x - target.x) * 0.18,
        y: target.y - (lubang.y - target.y) * 0.18 });
      /* sedikit meleset supaya tidak mustahil */
      var acak = (Math.random() - 0.5) * 0.10;
      var ca = Math.cos(acak), sa = Math.sin(acak);
      tembak({ x: arah.x * ca - arah.y * sa, y: arah.x * sa + arah.y * ca }, 0.45 + Math.random() * 0.35);
    }, 700);
  }

  function putihSekarang(){
    if (!S) return null;
    for (var i = 0; i < S.bola.length; i++) if (S.bola[i].jenis === 'putih') return S.bola[i];
    return null;
  }
  function bidik(px, py){
    sasaran = { x: px, y: py };
    if (elPetunjuk) elPetunjuk.style.display = 'none';
    gambar();
  }
  function tembakSekarang(){
    var putih = putihSekarang();
    if (!putih || !sasaran || !S || S.jalan || S.selesai || S.giliran !== 0) return;
    tembak(Biliar.arahTembak(putih, sasaran), Number(elTenaga.value) / 100);
  }

  if (window.__drag){
    /* geser di meja: titik awal = arah bidik, tarikan = kekuatan, lepas = tembak */
    window.__drag(KANVAS, {
      onMulai: function(p){
        if (!S || S.jalan || S.selesai || S.giliran !== 0) return;
        bidik(p.x, p.y);
      },
      onGeser: function(p){
        if (!S || S.jalan || S.selesai || S.giliran !== 0) return;
        var putih = putihSekarang();
        bidik(p.x, p.y);
        if (putih){
          var j = Math.sqrt(Math.pow(p.x - putih.x, 2) + Math.pow(p.y - putih.y, 2));
          if (j > 22){
            elTenaga.value = String(Math.round(Math.max(18, Math.min(100, (j / (MEJA.w * 0.5)) * 100))));
            if (elKekuatan) elKekuatan.textContent = elTenaga.value + '%';
          }
        }
        if (elStatus) elStatus.innerHTML = 'Menarik bidikan… lepas untuk menembak.';
      },
      onSelesai: function(p){
        if (!S || S.jalan || S.selesai || S.giliran !== 0) return;
        var putih = putihSekarang();
        if (!putih || !sasaran) return;
        var j = Math.sqrt(Math.pow(p.x - putih.x, 2) + Math.pow(p.y - putih.y, 2));
        if (j < 22){                       /* ketukan pendek = bidik saja */
          if (elStatus) elStatus.innerHTML = 'Bidikan siap — geser untuk menembak atau tekan TEMBAK.';
          return;
        }
        tembakSekarang();
      },
    });
  } else {
    KANVAS.onclick = function(ev){
      if (!S || S.jalan || S.selesai || S.giliran !== 0) return;
      var r = KANVAS.getBoundingClientRect();
      var skala = MEJA.w / r.width;
      bidik((ev.clientX - r.left) * skala, (ev.clientY - r.top) * skala);
      elStatus.innerHTML = 'Bidikan siap — atur kekuatan lalu tekan TEMBAK.';
    };
  }

  elTenaga.oninput = function(){
    if (elKekuatan) elKekuatan.textContent = elTenaga.value + '%';
  };

  document.getElementById('tembak').onclick = tembakSekarang;

  document.getElementById('baru').onclick = baru;
  baru();
})();`;

  return bingkai({
    judul: 'BILIAR • mini app',
    sub: 'Bola padat (1–2) vs bola strip bot (9–10) · bola 8 terakhir',
    logo: '🎱',
    cara: [
      'Ketuk meja untuk membidik, <b>geser</b> untuk mengatur kekuatan, lepas untuk menembak.',
      'Kamu memegang bola padat 1–2, bot memegang bola strip 9–10.',
      'Bola 8 baru boleh dimasukkan paling akhir — masukkan lebih awal berarti kalah.',
      'Bola putih masuk lubang = bola dikembalikan, giliran pindah ke bot.',
      'Chip <b>Statistik</b> menampilkan sisa bola; chip <b>Ulangi</b> memulai meja baru.',
    ],
    css, badan, skrip,
    footer: `${nama} · fisika pantulan & tumbukan, tanpa aset gambar`,
  });
}

module.exports = {
  halamanBiliar, MEJA, LUBANG, GESEKAN, PANTUL,
  diLubang, pantul, tabrakanBola, gesek, arahTembak, bolaAwal,
};
