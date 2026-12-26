'use strict';
/* ============================================================================
 * DINO RUN — HTML MINI (dihidupkan kembali, bukan dihapus)
 *
 * Game "dino lari" lama hanya teks ("kamu lompat, selamat!"). Sekarang benar-
 * benar ada gameplay: kanvas 320×160 di dalam chat, ketuk untuk lompat, kaktus
 * datang makin cepat, skor bertambah, dan kecepatan naik tiap 100 poin.
 *
 * Semua digambar dengan Canvas 2D + requestAnimationFrame — tidak butuh aset
 * gambar apa pun (dino & kaktus digambar dari kotak), jadi tetap jalan walau
 * halaman dibuka tanpa internet.
 * ========================================================================== */
const { bingkai } = require('./arcade-html');

const TANAH = 132;          // garis tanah (koordinat kanvas)
const GRAVITASI = 0.62;
const LOMPAT = -9.6;

/** Fisika lompatan: kembalikan {y, vy} baru. */
function lompat(y, vy) {
  let ny = y + vy;
  let nvy = vy + GRAVITASI;
  if (ny >= TANAH) { ny = TANAH; nvy = 0; }
  return { y: ny, vy: nvy };
}

/** Tabrakan kotak-kotak (AABB). */
function tabrakan(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Kecepatan naik bertahap: 4 → maksimum 13 px/frame. */
function kecepatan(skor) {
  return Math.min(13, 4 + Math.floor(skor / 100) * 0.9);
}

function halamanDino({ nama = 'kamu' } = {}) {
  const badan = `
  <div class="info">
    <span>⭐ skor <b id="skor">0</b></span>
    <span>🏆 rekor <b id="rekor">0</b></span>
    <span>⚡ kecepatan <b id="kec">4</b></span>
  </div>
  <div class="layar">
    <canvas id="kanvas" width="320" height="160"></canvas>
    <div class="petunjuk" id="petunjuk">Ketuk layar / tombol untuk lompat</div>
  </div>
  <div class="bar">
    <button class="utama" id="lompat">⬆️ LOMPAT</button>
    <button id="baru">🔄 Game baru</button>
  </div>
  <div class="status" id="status">Ketuk <b>LOMPAT</b> (atau layar) saat kaktus mendekat.</div>`;

  const css = `
  .layar{position:relative;margin-top:12px;border-radius:14px;overflow:hidden;background:#0a0f1c;
    box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
  canvas{display:block;width:100%;height:auto;touch-action:manipulation}
  .petunjuk{position:absolute;inset:auto 0 0 0;text-align:center;font-size:10.5px;color:#7d8da8;
    padding:5px;background:linear-gradient(to top,rgba(10,15,28,.9),transparent)}
  #lompat{font-size:15px;padding:16px}`;

  const skrip = `
/*LOGIKA-MULAI*/
var Dino = (function(){
  var TANAH = ${TANAH}, GRAVITASI = ${GRAVITASI}, LOMPAT = ${LOMPAT};
  function lompat(y, vy){
    var ny = y + vy, nvy = vy + GRAVITASI;
    if (ny >= TANAH){ ny = TANAH; nvy = 0; }
    return { y: ny, vy: nvy };
  }
  function tabrakan(a, b){
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }
  function kecepatan(skor){
    var k = 4 + Math.floor(skor / 100) * 0.9;
    return k > 13 ? 13 : k;
  }
  return { TANAH:TANAH, GRAVITASI:GRAVITASI, LOMPAT:LOMPAT,
    lompat:lompat, tabrakan:tabrakan, kecepatan:kecepatan };
})();
/*LOGIKA-SELESAI*/
(function(){
  'use strict';
  var KANVAS = document.getElementById('kanvas');
  var ctx = KANVAS.getContext('2d');
  var elSkor = document.getElementById('skor');
  var elRekor = document.getElementById('rekor');
  var elKec = document.getElementById('kec');
  var elStatus = document.getElementById('status');
  var elPetunjuk = document.getElementById('petunjuk');

  var LEBAR = 320, TINGGI = 160, TANAH = Dino.TANAH;
  var S = null, raf = null;

  function baru(){
    S = {
      dino: { x: 34, y: TANAH, w: 20, h: 24, vy: 0, diTanah: true },
      rintangan: [], skor: 0, selesai: false, bintang: [], t: 0, jarak: 0,
      rekor: Number(window.localStorage && window.localStorage.getItem('dinoRekor') || 0)
    };
    for (var i = 0; i < 26; i++) S.bintang.push({ x: Math.random() * LEBAR, y: Math.random() * 96, r: Math.random() * 1.2 + 0.4 });
    elSkor.textContent = '0';
    elRekor.textContent = String(S.rekor);
    elKec.textContent = '4';
    elStatus.innerHTML = 'Siap! Ketuk <b>LOMPAT</b> saat kaktus mendekat.';
    if (elPetunjuk) elPetunjuk.style.display = 'block';
    if (raf) cancelAnimationFrame(raf);
    gambar();
    raf = requestAnimationFrame(ulang);
  }

  function lompat(){
    if (!S) return;
    if (S.selesai){ return baru(); }
    if (S.dino.diTanah){
      S.dino.vy = Dino.LOMPAT;
      S.dino.diTanah = false;
      if (elPetunjuk) elPetunjuk.style.display = 'none';
    }
  }

  function gambarKotak(x, y, w, h, warna, radius){
    ctx.fillStyle = warna;
    var r = Math.min(radius || 2, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  function gambar(){
    /* langit */
    var g = ctx.createLinearGradient(0, 0, 0, TINGGI);
    g.addColorStop(0, '#0b1226'); g.addColorStop(0.6, '#101a30'); g.addColorStop(1, '#0a0f1c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, LEBAR, TINGGI);
    /* bintang */
    ctx.fillStyle = 'rgba(255,255,255,.55)';
    for (var i = 0; i < S.bintang.length; i++){
      var b = S.bintang[i];
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
    }
    /* tanah */
    ctx.fillStyle = '#1d2740'; ctx.fillRect(0, TANAH + 24, LEBAR, TINGGI - TANAH - 24);
    ctx.strokeStyle = 'rgba(140,170,220,.35)'; ctx.beginPath();
    ctx.moveTo(0, TANAH + 24.5); ctx.lineTo(LEBAR, TANAH + 24.5); ctx.stroke();

    /* rintangan (kaktus) */
    for (var k = 0; k < S.rintangan.length; k++){
      var r = S.rintangan[k];
      gambarKotak(r.x, r.y, r.w, r.h, '#3f7f5a', 3);
      gambarKotak(r.x + r.w * 0.34, r.y + r.h * 0.18, r.w * 0.32, r.h * 0.24, '#57a677', 2);
    }

    /* dino */
    var d = S.dino;
    gambarKotak(d.x, d.y, d.w, d.h, '#eaf2ff', 5);
    ctx.fillStyle = '#0a0f1c'; ctx.fillRect(d.x + d.w - 7, d.y + 6, 3, 3);   /* mata */
    ctx.fillStyle = '#c9d8f0';
    if (d.diTanah){ ctx.fillRect(d.x + 3, d.y + d.h, 4, 4); ctx.fillRect(d.x + 12, d.y + d.h, 4, 4); }
  }

  function ulang(){
    if (!S) return;
    if (!S.selesai){
      S.t++;
      /* fisika dino */
      if (!S.dino.diTanah || S.dino.y < TANAH){
        var f = Dino.lompat(S.dino.y, S.dino.vy);
        S.dino.y = f.y; S.dino.vy = f.vy;
        if (S.dino.y >= TANAH){ S.dino.y = TANAH; S.dino.vy = 0; S.dino.diTanah = true; }
      }
      /* gerak rintangan */
      var kec = Dino.kecepatan(S.skor);
      for (var i = S.rintangan.length - 1; i >= 0; i--){
        S.rintangan[i].x -= kec;
        if (S.rintangan[i].x + S.rintangan[i].w < -4) S.rintangan.splice(i, 1);
      }
      /* munculkan kaktus baru */
      var terakhir = S.rintangan.length ? S.rintangan[S.rintangan.length - 1] : null;
      if (!terakhir || LEBAR - terakhir.x > 96 + Math.random() * 120){
        var tinggi = 18 + Math.floor(Math.random() * 16);
        S.rintangan.push({ x: LEBAR + 6, y: TANAH + 24 - tinggi, w: 12 + Math.floor(Math.random() * 8), h: tinggi });
      }
      /* tabrakan */
      var kotakDino = { x: S.dino.x + 2, y: S.dino.y + 2, w: S.dino.w - 4, h: S.dino.h - 3 };
      for (var j = 0; j < S.rintangan.length; j++){
        var r2 = S.rintangan[j];
        if (Dino.tabrakan(kotakDino, { x: r2.x + 1, y: r2.y + 1, w: r2.w - 2, h: r2.h - 2 })){
          S.selesai = true;
          if (S.skor > S.rekor){
            S.rekor = S.skor;
            try { window.localStorage.setItem('dinoRekor', String(S.rekor)); } catch (_) {}
          }
          elRekor.textContent = String(S.rekor);
          elStatus.innerHTML = '💥 <b>Tabrakan!</b> Skor ' + S.skor + '. Ketuk LOMPAT untuk main lagi.';
          break;
        }
      }
      S.skor = Math.floor(S.t / 6);
      elSkor.textContent = String(S.skor);
      elKec.textContent = String(Math.round(kec * 10) / 10);
    }
    gambar();
    raf = requestAnimationFrame(ulang);
  }

  document.getElementById('lompat').onclick = lompat;
  document.getElementById('baru').onclick = baru;
  KANVAS.onclick = lompat;
  document.addEventListener('keydown', function(e){
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter'){ e.preventDefault(); lompat(); }
  });

  baru();
})();`;

  return bingkai({
    judul: 'DINO RUN • mini app',
    sub: 'Ketuk untuk lompat · makin lama makin cepat',
    logo: '🦖',
    css, badan, skrip,
    footer: `${nama} · kanvas 320×160, tanpa aset gambar`,
  });
}

module.exports = { halamanDino, TANAH, GRAVITASI, LOMPAT, lompat, tabrakan, kecepatan };
