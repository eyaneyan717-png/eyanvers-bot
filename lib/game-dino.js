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

  /* ---------- lukisan gaya Chrome Dino (piksel, tanpa gambar luar) ---------- */
  var TINTA = '#535353', TINTA_MUDA = '#a8a8a8', KERTAS = '#f7f7f7';

  function piksel(x, y, w, h, warna){
    ctx.fillStyle = warna || TINTA;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  /* T-Rex digambar dari kotak-kotak kecil — siluetnya mengikuti dino Chrome. */
  function gambarDino(d){
    var u = 2;                                  /* ukuran satu piksel */
    var x = d.x, y = d.y + d.h - 21 * u;         /* kaki menempel garis tanah */
    var P = function(px, py, pw, ph){ piksel(x + px * u, y + py * u, pw * u, ph * u, TINTA); };
    /* kepala + moncong */
    P(7, 0, 8, 2); P(6, 1, 11, 4); P(7, 5, 12, 3);
    P(15, 0, 3, 2);
    /* rahang bawah */
    P(11, 8, 7, 1);
    /* leher & punggung */
    P(6, 4, 4, 6); P(4, 9, 6, 5);
    /* badan */
    P(2, 11, 9, 6);
    /* ekor bertingkat */
    P(0, 8, 3, 2); P(1, 10, 4, 2);
    /* tangan kecil */
    P(10, 12, 2, 1); P(12, 13, 1, 1);
    /* kaki: bergantian saat berlari */
    if (!d.diTanah){ P(4, 17, 3, 4); P(9, 17, 3, 3); }
    else if (Math.floor((S.t || 0) / 5) % 2 === 0){ P(4, 17, 3, 4); P(9, 17, 2, 2); }
    else { P(4, 17, 2, 2); P(8, 17, 3, 4); }
    /* mata putih */
    piksel(x + 12 * u, y + 2 * u, 2 * u, 2 * u, KERTAS);
  }

  function gambarKaktus(r){
    var x = r.x, tinggi = Math.round(r.h), lebarBatang = 4;
    var y = r.y + r.h - tinggi;                 /* tumbuh dari garis tanah */
    /* batang utama */
    piksel(x + r.w / 2 - lebarBatang, y, lebarBatang, tinggi, TINTA);
    /* cabang kiri */
    piksel(x + r.w / 2 - lebarBatang - 4, y + tinggi * 0.32, 4, 2.5, TINTA);
    piksel(x + r.w / 2 - lebarBatang - 4, y + tinggi * 0.18, 2, tinggi * 0.2, TINTA);
    /* cabang kanan */
    piksel(x + r.w / 2 + 1, y + tinggi * 0.44, 4, 2.5, TINTA);
    piksel(x + r.w / 2 + 4, y + tinggi * 0.26, 2, tinggi * 0.2, TINTA);
  }

  function gambarAwan(ax, ay, skala){
    var u = Math.max(1, Math.round(skala * 2));
    piksel(ax, ay + u, 7 * u, 2 * u, TINTA_MUDA);
    piksel(ax + 2 * u, ay, 4 * u, 2 * u, TINTA_MUDA);
    piksel(ax + 3 * u, ay - u, 2 * u, u, TINTA_MUDA);
  }

  function gambar(){
    /* kertas */
    ctx.fillStyle = KERTAS; ctx.fillRect(0, 0, LEBAR, TINGGI);

    /* awan (mengikuti kecepatan) */
    for (var a = 0; a < S.bintang.length; a += 6){
      var aw = S.bintang[a];
      gambarAwan(aw.x, 18 + (a % 12) * 3, 1);
    }

    /* tanah: garis + kerikil */
    piksel(0, TANAH + 24, LEBAR, 2, TINTA);
    for (var p = 0; p < LEBAR; p += 17){
      var geser = Math.floor((S.jarak || 0) * 1) % 17;
      piksel(p - geser, TANAH + 29, 5, 1, TINTA_MUDA);
      piksel(p - geser + 9, TANAH + 33, 2, 1, TINTA_MUDA);
    }

    /* kaktus */
    for (var k = 0; k < S.rintangan.length; k++) gambarKaktus(S.rintangan[k]);

    /* dino */
    gambarDino(S.dino);

    /* skor gaya Chrome: HI 00000 00000 (pojok kanan atas) */
    ctx.fillStyle = TINTA;
    ctx.font = 'bold 11px ui-monospace,SFMono-Regular,Menlo,monospace';
    ctx.textAlign = 'right'; ctx.textBaseline = 'top';
    var rekor = String(Math.max(Number(S.rekor) || 0, Math.floor(S.skor))).padStart(5, '0');
    var kini = String(Math.floor(S.skor)).padStart(5, '0');
    ctx.fillText('HI ' + rekor + ' ' + kini, LEBAR - 10, 10);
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
    cara: [
      'Ketuk layar (atau tombol <b>Lompat</b>) untuk melompati kaktus.',
      'Makin lama bertahan, makin cepat larinya.',
      'Benturan = permainan selesai, skor tertinggi disimpan di chip <b>Statistik</b>.',
      'Chip <b>Ulangi</b> langsung memulai lari baru.',
    ],
    css, badan, skrip,
    footer: `${nama} · kanvas 320×160, tanpa aset gambar`,
  });
}

module.exports = { halamanDino, TANAH, GRAVITASI, LOMPAT, lompat, tabrakan, kecepatan };
