'use strict';
/* ============================================================================
 * DINO RUNNER — HTML MINI, tiruan game offline Chrome (T-Rex Runner)
 *
 * Owner: *"Dino nggak bisa dimainkan — tulis ulang sesuai referensinya."*
 * Versi lama cuma bisa lompat, tanpa tunduk, tanpa burung, tanpa siang-malam,
 * dan panduan menunya menyebut fitur yang tidak ada. Sekarang:
 *
 *   • LOMPAT (tombol / ketuk kanvas / spasi / ↑) + TUNDUK (tombol / ↓)
 *   • kaktus kecil & besar (gerombol 1–3) + burung pterodaktil setelah 450
 *   • kecepatan 6 → 13 px/frame, skor 0,025/frame, kilat tiap 100 poin
 *   • siang ⇄ malam tiap 700 poin
 *   • tabrakan = game over, rekor disimpan
 *
 * Logika = `lib/dino-inti.js` (pabrikDino) yang sama dengan uji Node.
 * Semua gambar digambar Canvas 2D dari piksel — tanpa aset luar.
 * ========================================================================== */
const { bingkai } = require('./arcade-html');
const inti = require('./dino-inti');

const LEBAR = 600, TINGGI = 150, TANAH = 128;
const KONF = { LEBAR, TINGGI, TANAH };
const F = inti.pabrikDino(KONF);

/* ---- sprite T-Rex (piksel) — '#' badan, 'o' mata putih ---- */
const SPRITE_LARI = [
  '..............######..',
  '.............########.',
  '.............###o####.',
  '.............########.',
  '.............#########',
  '.............####.....',
  '.............######...',
  '#............#####....',
  '##..........#######...',
  '###........########...',
  '####......#########...',
  '#####....##########...',
  '.#################....',
  '..##############......',
  '...############.......',
  '....##########........',
  '.....########.........',
  '.....###..###.........',
  '.....###..###.........',
  '.....###..###.........',
  '.....###..####........',
  '.....###...###........',
  '.....###...###........',
  '.....###...###........',
];
const SPRITE_LARI2 = SPRITE_LARI.slice(0, 17).concat([
  '.....###..###.........',
  '.....###..###.........',
  '.....###..###.........',
  '.....####.###.........',
  '......###..###........',
  '......###..###........',
  '......###..###........',
]);
const SPRITE_TUNDUK = [
  '....................######.',
  '...................########',
  '...................###o####',
  '...................########',
  '...................######..',
  '########################...',
  '#######################....',
  '.#####################.....',
  '..##################.......',
  '...#####...#####...........',
  '...####....#####...........',
  '...####.....####...........',
];

function halamanDino({ nama = 'kamu' } = {}) {
  const badan = `
  <div class="info">
    <span>⭐ skor <b id="skor">0</b></span>
    <span>🏆 rekor <b id="rekor">0</b></span>
    <span>⚡ kecepatan <b id="kec">6.0</b></span>
    <span>🌗 <b id="waktu">siang</b></span>
  </div>
  <div class="layar">
    <canvas id="kanvas" width="${LEBAR}" height="${TINGGI}"></canvas>
    <div class="petunjuk" id="petunjuk">Ketuk layar = LOMPAT · tekan TUNDUK untuk melewati burung</div>
  </div>
  <div class="dua">
    <button class="utama" id="lompat">⬆️ LOMPAT</button>
    <button id="tunduk">⬇️ TUNDUK</button>
  </div>
  <div class="bar">
    <button id="baru">🔄 Game baru</button>
  </div>
  <div class="status" id="status">Ketuk <b>LOMPAT</b> saat kaktus mendekat. Burung muncul setelah skor 450 — <b>TUNDUK</b> untuk lewat di bawahnya.</div>`;

  const css = `
  .layar{position:relative;margin-top:12px;border-radius:16px;overflow:hidden;background:#f7f7f7;
    box-shadow:0 18px 46px rgba(0,0,0,.6),0 0 0 1px rgba(230,198,129,.22)}
  .layar.malam{background:#1b1b1b}
  canvas{display:block;width:100%;height:auto;touch-action:none}
  .petunjuk{position:absolute;inset:auto 0 0 0;text-align:center;font-size:10.5px;color:#6b7280;
    padding:5px;background:linear-gradient(to top,rgba(247,247,247,.94),transparent);pointer-events:none}
  .layar.malam .petunjuk{color:#c9c9c9;background:linear-gradient(to top,rgba(27,27,27,.94),transparent)}
  .dua{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
  #lompat,#tunduk{font-size:15px;padding:16px 8px;touch-action:none;user-select:none;-webkit-user-select:none}
  #tunduk{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.16)}`;

  const skrip = `
/* ===== inti Dino Runner (satu sumber: lib/dino-inti.js) ===== */
var buatDino = ${inti.KODE};
var D = buatDino(${JSON.stringify(KONF)});
/* sprite piksel */
var SPRITE_LARI = ${JSON.stringify(SPRITE_LARI)};
var SPRITE_LARI2 = ${JSON.stringify(SPRITE_LARI2)};
var SPRITE_TUNDUK = ${JSON.stringify(SPRITE_TUNDUK)};

(function(){
  'use strict';
  var K = document.getElementById('kanvas');
  var ctx = K.getContext('2d');
  var elSkor = document.getElementById('skor');
  var elRekor = document.getElementById('rekor');
  var elKec = document.getElementById('kec');
  var elWaktu = document.getElementById('waktu');
  var elStatus = document.getElementById('status');
  var elPetunjuk = document.getElementById('petunjuk');
  var elLayar = K.parentNode;

  var LEBAR = D.LEBAR, TINGGI = D.TINGGI;
  var S = null, raf = null, rekorAwal = 0;

  var TINTA_TERANG = '#535353', TINTA_MALAM = '#f7f7f7';
  var KERTAS_TERANG = '#f7f7f7', KERTAS_MALAM = '#1b1b1b';
  var REDUP_TERANG = '#c9c9c9', REDUP_MALAM = '#4a4a4a';

  function tinta(){ return S && S.malam ? TINTA_MALAM : TINTA_TERANG; }
  function kertas(){ return S && S.malam ? KERTAS_MALAM : KERTAS_TERANG; }
  function redup(){ return S && S.malam ? REDUP_MALAM : REDUP_TERANG; }

  function baru(){
    var rekor = Number((window.localStorage && window.localStorage.getItem('dinoRekor')) || 0) || 0;
    rekorAwal = rekor;
    S = D.baru();
    S.rekor = rekor;
    if (elLayar && elLayar.classList) elLayar.classList.remove('malam');
    elRekor.textContent = String(rekor);
    elSkor.textContent = '0';
    elKec.textContent = D.LAJU_AWAL.toFixed(1);
    elWaktu.textContent = 'siang';
    elStatus.innerHTML = 'Ketuk <b>LOMPAT</b> saat kaktus mendekat. <b>TUNDUK</b> kalau ada burung.';
    if (elPetunjuk) elPetunjuk.style.display = 'block';
    gambar();
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(ulang);
  }

  /* ------------------------------- gambar ------------------------------- */
  function px(x, y, w, h, warna){
    ctx.fillStyle = warna || tinta();
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function sprite(peta, x, y, skala, warna){
    var w = warna || tinta();
    for (var r = 0; r < peta.length; r++){
      var baris = peta[r];
      for (var c = 0; c < baris.length; c++){
        var ch = baris.charAt(c);
        if (ch === '#') px(x + c * skala, y + r * skala, skala, skala, w);
        else if (ch === 'o') px(x + c * skala, y + r * skala, skala, skala, kertas());
      }
    }
  }

  function gambarDino(){
    var d = S.dino;
    var skala = 2;
    if (d.menunduk && d.diTanah){
      sprite(SPRITE_TUNDUK, d.x, D.TANAH - SPRITE_TUNDUK.length * skala, skala);
      return;
    }
    var peta = SPRITE_LARI;
    if (d.diTanah){
      /* animasi kaki saat berlari: dua pose bergantian */
      peta = (Math.floor(d.kaki / 6) % 2 === 0) ? SPRITE_LARI : SPRITE_LARI2;
    }
    sprite(peta, d.x, D.TANAH - SPRITE_LARI.length * skala, skala);
  }

  function gambarKaktus(o){
    var w = tinta();
    var buah = o.jumlah || 1;
    var satu = (o.w / buah);
    for (var i = 0; i < buah; i++){
      var x = o.x + i * satu + satu * 0.34;
      var tebal = Math.max(7, satu * 0.34);
      var tinggi = o.h;
      if (o.jenis === 'kaktusBesar'){
        /* batang besar + dua lengan */
        px(x, o.y, tebal, tinggi, w);
        px(x - tebal * 0.7, o.y + tinggi * 0.30, tebal * 0.7, tebal * 0.42, w);
        px(x - tebal * 0.7, o.y + tinggi * 0.16, tebal * 0.34, tinggi * 0.24, w);
        px(x + tebal, o.y + tinggi * 0.42, tebal * 0.7, tebal * 0.42, w);
        px(x + tebal * 1.36, o.y + tinggi * 0.24, tebal * 0.34, tinggi * 0.24, w);
      } else {
        px(x, o.y, tebal, tinggi, w);
        px(x - tebal * 0.6, o.y + tinggi * 0.38, tebal * 0.6, tebal * 0.36, w);
        px(x - tebal * 0.6, o.y + tinggi * 0.22, tebal * 0.3, tinggi * 0.2, w);
        px(x + tebal, o.y + tinggi * 0.5, tebal * 0.6, tebal * 0.36, w);
      }
    }
  }

  function gambarBurung(o){
    var w = tinta();
    var kepak = Math.floor(o.frame / 6) % 2 === 0;
    /* badan */
    px(o.x + 12, o.y + 12, 22, 8, w);
    px(o.x + 30, o.y + 9, 11, 7, w);       /* kepala */
    px(o.x + 39, o.y + 12, 5, 3, w);       /* paruh */
    if (kepak){
      px(o.x + 6, o.y + 2, 14, 8, w);      /* sayap naik */
      px(o.x + 16, o.y + 8, 12, 4, w);
    } else {
      px(o.x + 8, o.y + 18, 16, 8, w);     /* sayap turun */
      px(o.x + 18, o.y + 16, 10, 4, w);
    }
    px(o.x + 14, o.y + 20, 3, 6, w);       /* kaki */
    px(o.x + 24, o.y + 20, 3, 6, w);
  }

  function gambarAwan(a){
    var w = redup();
    var x = a.x, y = a.y;
    px(x, y + 5, 26, 5, w); px(x + 6, y + 1, 14, 4, w); px(x + 14, y - 2, 10, 4, w);
  }

  function gambarTanah(){
    var w = tinta();
    px(0, D.TANAH + 2, LEBAR, 2, w);
    /* kerikil & gundukan berjalan mengikuti jarak */
    var geser = Math.floor(S.jarak) % 40;
    for (var x = -40; x < LEBAR + 40; x += 20){
      var kx = x - geser;
      var tinggi = ((Math.floor((x + Math.floor(S.jarak / 40) * 20) / 20) % 5) + 5) % 5;
      if (tinggi === 0) px(kx, D.TANAH + 5, 6, 2, w);
      else if (tinggi === 1) px(kx + 4, D.TANAH + 7, 9, 2, w);
      else if (tinggi === 2) px(kx + 2, D.TANAH + 10, 4, 2, w);
      else if (tinggi === 3) px(kx + 10, D.TANAH + 6, 3, 2, w);
      else px(kx + 7, D.TANAH + 12, 7, 2, w);
    }
  }

  function gambarSkor(){
    var skor = Math.floor(S.skor);
    var rekor = Math.max(S.rekor, skor);
    var tampil = String(skor).padStart(5, '0');
    /* tanda 100 poin: angka berkedip */
    var kedip = S.kilat > 0 && Math.floor(S.kilat / 7) % 2 === 0;
    ctx.fillStyle = tinta();
    ctx.font = 'bold 13px ui-monospace,SFMono-Regular,Menlo,monospace';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'right';
    ctx.fillText('HI ' + String(rekor).padStart(5, '0'), LEBAR - 96, 12);
    if (!kedip) ctx.fillText(tampil, LEBAR - 16, 12);
  }

  function gambar(){
    if (!S) return;
    ctx.fillStyle = kertas();
    ctx.fillRect(0, 0, LEBAR, TINGGI);

    for (var i = 0; i < S.awan.length; i++) gambarAwan(S.awan[i]);
    gambarTanah();
    for (var k = 0; k < S.rintangan.length; k++){
      var o = S.rintangan[k];
      if (o.jenis === 'burung') gambarBurung(o);
      else gambarKaktus(o);
    }
    gambarDino();
    gambarSkor();

    if (S.selesai){
      ctx.fillStyle = tinta();
      ctx.textAlign = 'center';
      ctx.font = 'bold 16px ui-monospace,SFMono-Regular,Menlo,monospace';
      ctx.fillText('G A M E   O V E R', LEBAR / 2, TINGGI / 2 - 26);
      ctx.font = 'bold 12px ui-monospace,SFMono-Regular,Menlo,monospace';
      ctx.fillText('skor ' + S.skor + ' · ketuk LOMPAT untuk main lagi', LEBAR / 2, TINGGI / 2 + 2);
      ctx.strokeStyle = tinta(); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(LEBAR / 2, TINGGI / 2 + 42, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(LEBAR / 2 - 4, TINGGI / 2 + 34); ctx.lineTo(LEBAR / 2 - 4, TINGGI / 2 + 50); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(LEBAR / 2 - 4, TINGGI / 2 + 34); ctx.lineTo(LEBAR / 2 + 5, TINGGI / 2 + 42); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(LEBAR / 2 - 4, TINGGI / 2 + 50); ctx.lineTo(LEBAR / 2 + 5, TINGGI / 2 + 42); ctx.stroke();
    }
  }

  /* -------------------------------- alur -------------------------------- */
  function ulang(){
    if (S && !S.selesai){
      var h = D.langkah(S, 1);
      elSkor.textContent = String(S.skor);
      elKec.textContent = S.laju.toFixed(1);
      if (h.kejadian) for (var i = 0; i < h.kejadian.length; i++){
        var e = h.kejadian[i];
        if (e.jenis === 'malam'){
          elWaktu.textContent = e.malam ? 'malam' : 'siang';
          if (elLayar && elLayar.classList) elLayar.classList[e.malam ? 'add' : 'remove']('malam');
        }
        if (e.jenis === 'selesai'){
          S.selesai = true;
          if (S.skor > S.rekor) S.rekor = S.skor;
          try { window.localStorage.setItem('dinoRekor', String(S.rekor)); } catch (_) {}
          elRekor.textContent = String(S.rekor);
          var pecah = S.skor > rekorAwal && S.skor > 0;
          elStatus.innerHTML = '💥 <b>Tabrakan!</b> Skor <b>' + S.skor + '</b>' +
            (pecah ? ' — <b>rekor baru!</b>' : ' (rekor ' + S.rekor + ')') +
            '. Ketuk <b>LOMPAT</b> atau <b>Game baru</b>.';
          if (elPetunjuk) elPetunjuk.style.display = 'block';
        }
      }
    }
    gambar();
    raf = requestAnimationFrame(ulang);
  }

  /* ------------------------------ kontrol ------------------------------- */
  function lompat(){
    if (!S) return;
    if (S.selesai){ baru(); return; }
    if (D.lompat(S) && elPetunjuk) elPetunjuk.style.display = 'none';
  }
  function tunduk(aktif){
    if (!S || S.selesai) return;
    D.tunduk(S, aktif);
  }

  var btnLompat = document.getElementById('lompat');
  var btnTunduk = document.getElementById('tunduk');

  btnLompat.addEventListener('pointerdown', function(e){ e.preventDefault(); lompat(); });
  btnLompat.addEventListener('click', function(e){ e.preventDefault(); });

  function tundukMulai(e){ e.preventDefault(); tunduk(true); }
  function tundukSelesai(e){ e.preventDefault(); tunduk(false); }
  btnTunduk.addEventListener('pointerdown', tundukMulai);
  btnTunduk.addEventListener('pointerup', tundukSelesai);
  btnTunduk.addEventListener('pointercancel', tundukSelesai);
  btnTunduk.addEventListener('pointerleave', tundukSelesai);

  var mulaiY = null;
  K.addEventListener('pointerdown', function(e){
    mulaiY = e.clientY;
    if (S && S.selesai){ baru(); return; }
    lompat();
  });
  K.addEventListener('pointermove', function(e){
    if (mulaiY === null) return;
    if (e.clientY - mulaiY > 24) tunduk(true);      /* geser ke bawah = tunduk */
  });
  K.addEventListener('pointerup', function(){
    mulaiY = null;
    tunduk(false);
  });

  document.addEventListener('keydown', function(e){
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter'){ e.preventDefault(); lompat(); }
    if (e.key === 'ArrowDown'){ e.preventDefault(); tunduk(true); }
  });
  document.addEventListener('keyup', function(e){
    if (e.key === 'ArrowDown') tunduk(false);
  });

  document.getElementById('baru').onclick = baru;
  baru();
})();`;

  return bingkai({
    judul: 'DINO RUNNER • mini app',
    sub: 'Lompat & tunduk · kaktus + burung · siang-malam · rekor tersimpan',
    logo: '🦖',
    cara: [
      'Ketuk <b>LOMPAT</b> (atau layar / spasi / ↑) untuk melompati <b>kaktus</b>.',
      'Tekan <b>TUNDUK</b> (atau ↓) untuk melewati <b>burung</b> yang terbang rendah.',
      'Burung baru muncul setelah skor <b>450</b>. Makin lama, lari makin cepat (6 → 13).',
      'Tiap 100 poin skor berkedip; tiap 700 poin warna berubah <b>siang ⇄ malam</b>.',
      'Tabrakan = game over. Rekor tertinggi disimpan di HP-mu.',
    ],
    css, badan, skrip,
    footer: `${nama} · kanvas 600×150, tanpa aset gambar`,
  });
}

module.exports = { halamanDino, LEBAR, TINGGI, TANAH, KONF, F };
