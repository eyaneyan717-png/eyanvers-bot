'use strict';
/* ============================================================================
 * TETRIS — HTML MINI, mengikuti aturan resmi Tetris Guideline
 *
 * Owner: *"yang lain html mini juga masih nggak sesuai."* Versi lama memakai
 * potongan acak (bisa 5× S beruntun), putar gagal di tepi papan, tanpa hold,
 * tanpa lock delay, dan hard drop tidak dihitung.
 *
 * Sekarang (semua dari `lib/tetris-inti.js`, satu sumber dengan uji Node):
 *   • papan 10×20, 7 tetromino, **7-bag randomizer**
 *   • antrean **3 potongan** + **hold** (sekali per potongan)
 *   • putar dengan **wall kick**, **ghost piece**, **lock delay 500 ms**
 *   • **soft drop +1/sel**, **hard drop +2/sel**
 *   • skor baris 100/300/500/800 × level, level naik tiap 10 baris
 *   • game over saat blok baru tidak bisa masuk
 * ========================================================================== */
const { bingkai } = require('./arcade-html');
const sfx = require('./sfx-html');
const inti = require('./tetris-inti');

const KOLOM = 10, BARIS = 20;
const BENTUK = {
  I: [[1, 1, 1, 1]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1]],
  S: [[0, 1, 1], [1, 1, 0]],
  Z: [[1, 1, 0], [0, 1, 1]],
  J: [[1, 0, 0], [1, 1, 1]],
  L: [[0, 0, 1], [1, 1, 1]],
};
const WARNA = { I: '#31c7ef', O: '#f7d038', T: '#a949d8', S: '#42d67a', Z: '#ef4b5a', J: '#4b7bef', L: '#ef9a3f' };
const KONF = { KOLOM, BARIS, BENTUK };
const F = inti.pabrikTetris(KONF);

/* fungsi lama tetap diekspor (dipakai uji/halaman lain) */
const putar = F.putar;
const sah = F.sah;
const hapusBaris = F.hapusBaris;
const skorBaris = F.skorBaris;

function halamanTetris({ nama = 'kamu' } = {}) {
  const badan = `
  <div class="hud">
    <div class="kartu-stat"><span>Skor</span><b id="skor">0</b></div>
    <div class="kartu-stat"><span>Baris</span><b id="baris">0</b></div>
    <div class="kartu-stat"><span>Level</span><b id="level">1</b></div>
  </div>
  <div class="arena">
    <div class="papan" id="papan"></div>
    <div class="samping">
      <div class="mini-label">Berikutnya</div>
      <div class="mini" id="mini0"></div>
      <div class="mini" id="mini1"></div>
      <div class="mini" id="mini2"></div>
      <div class="mini-label" style="margin-top:10px">Simpan (hold)</div>
      <div class="mini" id="miniSimpan"></div>
    </div>
  </div>
  <div class="bar">
    <button id="kiri" aria-label="geser kiri">◀</button>
    <button id="putar" aria-label="putar">⟳</button>
    <button id="kanan" aria-label="geser kanan">▶</button>
    <button class="utama" id="jatuh" aria-label="jatuhkan">⤓</button>
  </div>
  <div class="bar-kecil tiga">
    <button id="lunak">Turun pelan</button>
    <button id="tahan">Hold</button>
    <button id="jeda">Jeda</button>
  </div>
  <div class="bar-kecil">
    <button id="baru">Game baru</button>
    ${sfx.TOMBOL}
  </div>
  <div class="status" id="status">Geser ◀ ▶ · putar ⟳ · jatuh cepat ⤓ · turun pelan untuk poin tambahan.</div>`;

  const css = `
  .arena{display:flex;gap:10px;margin-top:12px;align-items:flex-start}
  .papan{position:relative;flex:1 1 auto;aspect-ratio:1/2;display:grid;
    grid-template-columns:repeat(${KOLOM},1fr);grid-template-rows:repeat(${BARIS},1fr);
    background:#eef1f5;border-radius:12px;overflow:hidden;
    box-shadow:0 1px 2px rgba(20,22,26,.08)}
  .kotak{position:relative;border:1px solid rgba(20,22,26,.045)}
  .kotak.isi{background:var(--w);box-shadow:inset 0 0 0 1px rgba(255,255,255,.5),inset 0 -2px 0 rgba(0,0,0,.16)}
  .kotak.bayang{background:rgba(20,22,26,.08)}
  .kotak.bayang::after{content:"";position:absolute;inset:18%;border:1px dashed rgba(20,22,26,.3);border-radius:2px}
  .samping{width:74px;flex:0 0 auto}
  .mini-label{font-size:9px;letter-spacing:.1em;text-transform:uppercase;color:#71809b;margin-bottom:4px}
  .mini{display:grid;gap:1px;background:#eef1f5;border-radius:8px;padding:4px;margin-bottom:6px;
    border:1px solid var(--garis);min-height:38px;grid-auto-flow:row}
  .mini div{background:#e3e7ee;border-radius:2px;aspect-ratio:1/1}
  .mini div.isi{background:var(--w)}`;

  const skrip = `
/* ===== inti Tetris Guideline (satu sumber: lib/tetris-inti.js) ===== */
var buatTetris = ${inti.KODE};
var T = buatTetris(${JSON.stringify(KONF)});

var buatSfx = ${sfx.KODE};
var SFX = buatSfx({ kunci: 'tetrisSfx' });
(function(){
  'use strict';
  SFX.pasangKontrol();
  var levelLama = 1;
  var KOLOM = T.KOLOM, BARIS = T.BARIS, BENTUK = T.BENTUK;
  var WARNA = ${JSON.stringify(WARNA)};
  var elPapan = document.getElementById('papan');
  var elSkor = document.getElementById('skor'), elBaris = document.getElementById('baris'), elLevel = document.getElementById('level');
  var elStatus = document.getElementById('status');
  var elMini = [document.getElementById('mini0'), document.getElementById('mini1'), document.getElementById('mini2')];
  var elSimpan = document.getElementById('miniSimpan');
  var kotakPeta = [];
  var S = null, raf = null, akhir = 0;

  function bangunGrid(){
    elPapan.innerHTML = ''; kotakPeta = [];
    for (var i = 0; i < KOLOM * BARIS; i++){
      var d = document.createElement('div');
      d.className = 'kotak';
      elPapan.appendChild(d);
      kotakPeta.push(d);
    }
  }

  function baru(){
    SFX.bangun();
    S = T.baru();
    levelLama = 1;
    elSkor.textContent = '0'; elBaris.textContent = '0'; elLevel.textContent = '1';
    elStatus.innerHTML = 'Main! ◀ ▶ geser · ⟳ putar · ⤓ jatuh cepat · 📦 hold.';
    bangunGrid();
    gambarMini();
    gambar();
    akhir = 0;
    if (raf) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(ulang);
  }

  function gambarPotongan(el, jenis, kosong){
    el.innerHTML = '';
    if (!jenis){
      el.style.gridTemplateColumns = 'repeat(4,1fr)';
      for (var i = 0; i < 4; i++){ var d = document.createElement('div'); el.appendChild(d); }
      return;
    }
    var b = BENTUK[jenis];
    el.style.gridTemplateColumns = 'repeat(' + Math.max(b[0].length, 2) + ',1fr)';
    for (var y = 0; y < b.length; y++) for (var x = 0; x < b[0].length; x++){
      var c = document.createElement('div');
      if (b[y][x] && !kosong){ c.className = 'isi'; c.style.setProperty('--w', WARNA[jenis]); }
      el.appendChild(c);
    }
  }

  function gambarMini(){
    for (var i = 0; i < 3; i++) gambarPotongan(elMini[i], S.antre[i], false);
    gambarPotongan(elSimpan, S.simpan, false);
    /* potongan aktif (hold) sekaligus jadi penanda */
  }

  function gambar(){
    for (var i = 0; i < kotakPeta.length; i++){
      kotakPeta[i].className = 'kotak';
      kotakPeta[i].style.removeProperty('--w');
    }
    for (var y = 0; y < BARIS; y++) for (var x = 0; x < KOLOM; x++){
      var jenis = S.papan[y][x];
      if (!jenis) continue;
      var k = kotakPeta[y * KOLOM + x];
      k.className = 'kotak isi';
      k.style.setProperty('--w', WARNA[jenis] || '#7b8aa8');
    }
    if (S.selesai || !S.bentuk) return;
    /* bayangan */
    var bay = T.bayangan(S);
    for (var yy = 0; yy < S.bentuk.length; yy++) for (var xx = 0; xx < S.bentuk[0].length; xx++){
      if (!S.bentuk[yy][xx]) continue;
      var by = bay + yy, bx = S.x + xx;
      if (by >= 0 && by < BARIS && bx >= 0 && bx < KOLOM) kotakPeta[by * KOLOM + bx].className = 'kotak bayang';
    }
    /* potongan aktif */
    for (var y2 = 0; y2 < S.bentuk.length; y2++) for (var x2 = 0; x2 < S.bentuk[0].length; x2++){
      if (!S.bentuk[y2][x2]) continue;
      var py = S.y + y2, px = S.x + x2;
      if (py >= 0 && py < BARIS && px >= 0 && px < KOLOM){
        var kk = kotakPeta[py * KOLOM + px];
        kk.className = 'kotak isi';
        kk.style.setProperty('--w', WARNA[S.jenis]);
      }
    }
  }

  function perbarui(){
    elSkor.textContent = String(S.skor);
    elBaris.textContent = String(S.baris);
    elLevel.textContent = String(S.level);
  }

  function gameOver(){
    SFX.kalah();
    elStatus.innerHTML = '💀 <b>Game over.</b> Skor <b>' + S.skor + '</b> · ' + S.baris +
      ' baris · level ' + S.level + '. Ketuk <b>Game baru</b>.';
  }

  function ulang(waktu){
    var ms = 16;
    if (akhir && waktu) ms = Math.min(120, Math.max(8, waktu - akhir));
    akhir = waktu || (akhir + 16);
    if (S && !S.selesai && !S.jeda){
      var h = T.tick(S, ms);
      if (h && h.kunci){
        perbarui();
        gambarMini();
        if (S.selesai){ gameOver(); }
        else if (h.baris > 0){
          if (h.baris >= 4) SFX.rayakan(); else SFX.poin();
          elStatus.innerHTML = '✨ ' + h.baris + ' baris hilang!';
        }
        if (S.level > levelLama){ levelLama = S.level; SFX.level(); }
      }
    }
    gambar();
    raf = requestAnimationFrame(ulang);
  }

  /* ------------------------------ tombol ------------------------------- */
  function geser(dx){ if (S && T.gerak(S, dx)){ SFX.klik(); gambar(); } }
  function putarP(){ if (S && T.putarPotongan(S)){ SFX.klik(); gambar(); } }
  function lunak(){ if (S && T.jatuhLunak(S)){ perbarui(); gambar(); } }
  function cepat(){
    if (!S || S.selesai || S.jeda) return;
    var jauh = T.jatuhCepat(S);
    SFX.tembak();
    perbarui(); gambarMini(); gambar();
    if (S.selesai) gameOver();
    else if (jauh >= 0) elStatus.innerHTML = '⤓ jatuh ' + jauh + ' sel (+' + (jauh * 2) + ' poin)';
  }
  function simpanPotongan(){
    if (!S) return;
    if (T.tahan(S)){ SFX.poin(); perbarui(); gambarMini(); gambar(); elStatus.innerHTML = 'Potongan disimpan (sekali per jatuh).'; }
    else elStatus.innerHTML = '📦 hold sudah dipakai — tunggu potongan berikutnya.';
  }

  var peta = {
    kiri: function(){ geser(-1); }, kanan: function(){ geser(1); },
    putar: putarP, jatuh: cepat, lunak: lunak, tahan: simpanPotongan,
    baru: baru,
    jeda: function(){
      if (!S) return;
      S.jeda = !S.jeda;
      elStatus.innerHTML = S.jeda ? '⏸ Jeda — ketuk Jeda untuk lanjut.' : '▶ Lanjut!';
    },
  };
  for (var id in peta){ (function(k){ var el = document.getElementById(k); if (el) el.onclick = peta[k]; })(id); }

  /* sentuh: geser di papan untuk menggeser potongan, geser jauh ke bawah = jatuh */
  var sentuhX = null, sentuhY = null, sudahGeser = 0, sudahJatuh = false;
  elPapan.addEventListener('pointerdown', function(e){
    sentuhX = e.clientX; sentuhY = e.clientY; sudahGeser = 0; sudahJatuh = false;
  });
  elPapan.addEventListener('pointermove', function(e){
    if (sentuhX === null) return;
    var lebar = elPapan.getBoundingClientRect().width / KOLOM;
    var mau = Math.round((e.clientX - sentuhX) / lebar);
    while (sudahGeser < mau){ geser(1); sudahGeser++; }
    while (sudahGeser > mau){ geser(-1); sudahGeser--; }
    if (!sudahJatuh && e.clientY - sentuhY > elPapan.getBoundingClientRect().height * 0.3){
      cepat(); sudahJatuh = true;
    }
  });
  elPapan.addEventListener('pointerup', function(){ sentuhX = null; });

  document.addEventListener('keydown', function(e){
    if (!S) return;
    if (e.key === 'ArrowLeft'){ e.preventDefault(); geser(-1); }
    else if (e.key === 'ArrowRight'){ e.preventDefault(); geser(1); }
    else if (e.key === 'ArrowUp' || e.key === 'x'){ e.preventDefault(); putarP(); }
    else if (e.key === 'ArrowDown'){ e.preventDefault(); lunak(); }
    else if (e.key === ' '){ e.preventDefault(); cepat(); }
    else if (e.key === 'c' || e.key === 'Shift'){ e.preventDefault(); simpanPotongan(); }
    else if (e.key === 'p'){ e.preventDefault(); peta.jeda(); }
  });

  baru();
})();`;

  return bingkai({
    judul: 'TETRIS • mini app',
    sub: '7-bag · hold · ghost · wall kick · skor resmi Tetris',
    logo: '🧩',
    cara: [
      'Ketuk ◀ ▶ untuk menggeser, ⟳ untuk memutar (ada <b>wall kick</b> di tepi papan).',
      '⇩ <b>Turun</b> = soft drop (+1 poin/sel). ⤓ <b>Jatuh</b> = hard drop (+2 poin/sel).',
      '📦 <b>Hold</b> menyimpan potongan — hanya sekali sampai potongan berikutnya mendarat.',
      'Potongan muncul dengan <b>7-bag</b>: tiap 7 potongan berisi I O T S Z J L sekali.',
      'Skor baris: 1=100 · 2=300 · 3=500 · 4=800 (× level). Level naik tiap 10 baris.',
      'Kotak putus-putus tipis = <b>bayangan</b> tempat potongan akan mendarat.',
    ],
    css, badan, skrip,
    footer: `${nama} · <span id="ft">papan 10×20 · aturan Tetris Guideline</span>`,
  });
}

module.exports = { halamanTetris, putar, sah, hapusBaris, skorBaris, KOLOM, BARIS, BENTUK, WARNA, KONF, F };
