'use strict';
/* ============================================================================
 * TETRIS — HTML MINI (dihidupkan kembali, bukan dihapus)
 *
 * Perintah tetris lama dipensiunkan karena tidak ada tampilan blok sama sekali
 * (hanya teks). Sekarang bloknya benar-benar jatuh di papan 10×20 di dalam
 * chat, dengan tombol ketuk ◀ ▶ ⟳ ⤓ — cocok untuk layar HP.
 *
 * ATURAN: 7 tetromino (I O T S Z J L), putar searah jarum jam, baris penuh
 * hilang, skor resmi Tetris (1=100, 2=300, 3=500, 4=800 × level), kecepatan
 * naik tiap 10 baris.
 * ========================================================================== */
const { bingkai } = require('./arcade-html');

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
const KOLOM = 10, BARIS = 20;

/** Putar matriks 90° searah jarum jam. */
function putar(m) {
  const t = m.length, s = m[0].length;
  const out = Array.from({ length: s }, () => new Array(t).fill(0));
  for (let y = 0; y < t; y++) for (let x = 0; x < s; x++) out[x][t - 1 - y] = m[y][x];
  return out;
}

/** Apakah bentuk boleh diletakkan di papan pada posisi itu? */
function sah(papan, bentuk, px, py) {
  for (let y = 0; y < bentuk.length; y++) {
    for (let x = 0; x < bentuk[0].length; x++) {
      if (!bentuk[y][x]) continue;
      const bx = px + x, by = py + y;
      if (bx < 0 || bx >= KOLOM || by >= BARIS) return false;
      if (by >= 0 && papan[by][bx]) return false;
    }
  }
  return true;
}

/** Buang baris penuh; hasil {papan, baris}. */
function hapusBaris(papan) {
  const sisa = papan.filter((b) => b.some((v) => !v));
  const baris = BARIS - sisa.length;
  while (sisa.length < BARIS) sisa.unshift(new Array(KOLOM).fill(0));
  return { papan: sisa, baris };
}

function skorBaris(n, level) {
  return [0, 100, 300, 500, 800][n] ? [0, 100, 300, 500, 800][n] * level : 0;
}

function halamanTetris({ nama = 'kamu' } = {}) {
  const badan = `
  <div class="info">
    <span>⭐ skor <b id="skor">0</b></span>
    <span>📏 baris <b id="baris">0</b></span>
    <span>⚡ level <b id="level">1</b></span>
  </div>
  <div class="arena">
    <div class="papan" id="papan"></div>
    <div class="samping">
      <div class="mini-label">Berikutnya</div>
      <div class="mini" id="mini"></div>
      <div class="mini-label" style="margin-top:10px">Lepas</div>
      <div class="mini" id="mini2"></div>
    </div>
  </div>
  <div class="bar">
    <button id="kiri">◀</button>
    <button id="putar">⟳</button>
    <button id="kanan">▶</button>
    <button class="utama" id="jatuh">⤓</button>
  </div>
  <div class="bar">
    <button id="baru">🔄 Game baru</button>
    <button id="jeda">⏸ Jeda</button>
  </div>
  <div class="status" id="status">Ketuk ◀ ▶ untuk geser, ⟳ putar, ⤓ jatuhkan.</div>`;

  const css = `
  .arena{display:flex;gap:10px;margin-top:12px;align-items:flex-start}
  .papan{position:relative;flex:1 1 auto;aspect-ratio:1/2;display:grid;
    grid-template-columns:repeat(10,1fr);grid-template-rows:repeat(20,1fr);
    background:#0a0f1c;border-radius:12px;overflow:hidden;
    box-shadow:0 12px 34px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.07)}
  .kotak{position:relative;border:1px solid rgba(255,255,255,.035)}
  .kotak.isi{background:var(--w);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),0 0 6px rgba(255,255,255,.08)}
  .kotak.bayang{background:rgba(255,255,255,.10)}
  .kotak.bayang::after{content:"";position:absolute;inset:18%;border:1px dashed rgba(255,255,255,.35);border-radius:2px}
  .samping{width:78px;flex:0 0 auto}
  .mini-label{font-size:9.5px;letter-spacing:.1em;text-transform:uppercase;color:#71809b;margin-bottom:4px}
  .mini{display:grid;gap:1px;background:#0a0f1c;border-radius:8px;padding:4px;
    border:1px solid rgba(255,255,255,.07);min-height:56px;grid-auto-flow:row}
  .mini div{background:#151d2e;border-radius:2px;aspect-ratio:1/1}
  .mini div.isi{background:var(--w)}`;

  const skrip = `
/*LOGIKA-MULAI*/
var Tetris = (function(){
  var KOLOM = ${KOLOM}, BARIS = ${BARIS};
  var BENTUK = ${JSON.stringify(BENTUK)};
  function putar(m){
    var t = m.length, s = m[0].length, out = [];
    for (var x = 0; x < s; x++){ out.push([]); for (var y = 0; y < t; y++) out[x].push(m[t-1-y][x]); }
    return out;
  }
  function sah(papan, bentuk, px, py){
    for (var y = 0; y < bentuk.length; y++){
      for (var x = 0; x < bentuk[0].length; x++){
        if (!bentuk[y][x]) continue;
        var bx = px + x, by = py + y;
        if (bx < 0 || bx >= KOLOM || by >= BARIS) return false;
        if (by >= 0 && papan[by][bx]) return false;
      }
    }
    return true;
  }
  function hapusBaris(papan){
    var sisa = [];
    for (var y = 0; y < papan.length; y++){
      var penuh = true;
      for (var x = 0; x < KOLOM; x++) if (!papan[y][x]) penuh = false;
      if (!penuh) sisa.push(papan[y]);
    }
    var baris = BARIS - sisa.length;
    while (sisa.length < BARIS){ var b = []; for (var i = 0; i < KOLOM; i++) b.push(0); sisa.unshift(b); }
    return { papan: sisa, baris: baris };
  }
  function skorBaris(n, level){
    var tabel = [0, 100, 300, 500, 800];
    return (tabel[n] || 0) * (level || 1);
  }
  var keranjang = ['I','O','T','S','Z','J','L'];
  function acak(){
    return keranjang[Math.floor(Math.random() * keranjang.length)];
  }
  return { KOLOM:KOLOM, BARIS:BARIS, BENTUK:BENTUK, putar:putar, sah:sah,
    hapusBaris:hapusBaris, skorBaris:skorBaris, acak:acak };
})();
/*LOGIKA-SELESAI*/
(function(){
  'use strict';
  var KOLOM = Tetris.KOLOM, BARIS = Tetris.BARIS, BENTUK = Tetris.BENTUK;
  var WARNA = ${JSON.stringify(WARNA)};
  var elPapan = document.getElementById('papan');
  var elMini = document.getElementById('mini'), elMini2 = document.getElementById('mini2');
  var elSkor = document.getElementById('skor'), elBaris = document.getElementById('baris'), elLevel = document.getElementById('level');
  var elStatus = document.getElementById('status');
  var kotakPeta = [];
  var S = null, timer = null;

  function papanKosong(){
    var p = [];
    for (var y = 0; y < BARIS; y++){ var b = []; for (var x = 0; x < KOLOM; x++) b.push(0); p.push(b); }
    return p;
  }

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
    S = { papan: papanKosong(), jenis: Tetris.acak(), bentuk: null, x: 3, y: 0,
      skor: 0, baris: 0, level: 1, jeda: false, selesai: false, next: Tetris.acak() };
    S.bentuk = BENTUK[S.jenis];
    elSkor.textContent = '0'; elBaris.textContent = '0'; elLevel.textContent = '1';
    elStatus.innerHTML = 'Main! Ketuk ◀ ▶ ⟳ ⤓.';
    bangunGrid();
    gambarMini();
    aturTimer();
    gambar();
  }

  function gambarMini(){
    [[elMini, S.jenis], [elMini2, S.next]].forEach(function(pair){
      var el = pair[0], jenis = pair[1], b = BENTUK[jenis];
      el.innerHTML = '';
      el.style.gridTemplateColumns = 'repeat(' + b[0].length + ',1fr)';
      for (var y = 0; y < b.length; y++) for (var x = 0; x < b[0].length; x++){
        var d = document.createElement('div');
        if (b[y][x]){ d.className = 'isi'; d.style.setProperty('--w', WARNA[jenis]); }
        el.appendChild(d);
      }
    });
  }

  function gambar(){
    for (var i = 0; i < kotakPeta.length; i++){ kotakPeta[i].className = 'kotak'; kotakPeta[i].style.removeProperty('--w'); }
    for (var y = 0; y < BARIS; y++) for (var x = 0; x < KOLOM; x++){
      if (S.papan[y][x]){
        var k = kotakPeta[y * KOLOM + x];
        k.className = 'kotak isi'; k.style.setProperty('--w', WARNA[S.papan[y][x]] || '#7b8aa8');
      }
    }
    if (S.selesai) return;
    /* bayangan posisi jatuh */
    var bayangY = S.y;
    while (Tetris.sah(S.papan, S.bentuk, S.x, bayangY + 1)) bayangY++;
    for (var yy = 0; yy < S.bentuk.length; yy++) for (var xx = 0; xx < S.bentuk[0].length; xx++){
      if (!S.bentuk[yy][xx]) continue;
      var by = bayangY + yy, bx = S.x + xx;
      if (by >= 0 && by < BARIS && bx >= 0 && bx < KOLOM) kotakPeta[by * KOLOM + bx].className = 'kotak bayang';
    }
    for (var y2 = 0; y2 < S.bentuk.length; y2++) for (var x2 = 0; x2 < S.bentuk[0].length; x2++){
      if (!S.bentuk[y2][x2]) continue;
      var py = S.y + y2, px = S.x + x2;
      if (py >= 0 && py < BARIS && px >= 0 && px < KOLOM){
        var kk = kotakPeta[py * KOLOM + px];
        kk.className = 'kotak isi'; kk.style.setProperty('--w', WARNA[S.jenis]);
      }
    }
  }

  function turun(){
    if (!S || S.selesai || S.jeda) return;
    if (Tetris.sah(S.papan, S.bentuk, S.x, S.y + 1)){ S.y++; gambar(); return; }
    /* kunci */
    for (var y = 0; y < S.bentuk.length; y++) for (var x = 0; x < S.bentuk[0].length; x++){
      if (!S.bentuk[y][x]) continue;
      var by = S.y + y, bx = S.x + x;
      if (by >= 0) S.papan[by][bx] = S.jenis;
    }
    var hasil = Tetris.hapusBaris(S.papan);
    S.papan = hasil.papan;
    if (hasil.baris){
      S.baris += hasil.baris;
      S.skor += Tetris.skorBaris(hasil.baris, S.level);
      var levelBaru = 1 + Math.floor(S.baris / 10);
      if (levelBaru !== S.level){ S.level = levelBaru; aturTimer(); }
      elSkor.textContent = String(S.skor);
      elBaris.textContent = String(S.baris);
      elLevel.textContent = String(S.level);
    }
    S.jenis = S.next; S.bentuk = BENTUK[S.jenis];
    S.next = Tetris.acak();
    S.x = Math.floor((KOLOM - S.bentuk[0].length) / 2); S.y = 0;
    gambarMini();
    if (!Tetris.sah(S.papan, S.bentuk, S.x, S.y)){
      S.selesai = true;
      if (timer) clearInterval(timer);
      elStatus.innerHTML = '💀 <b>Game over.</b> Skor ' + S.skor + ' · ' + S.baris + ' baris. Ketuk Game baru.';
    }
    gambar();
  }

  function aturTimer(){
    if (timer) clearInterval(timer);
    var jeda = Math.max(120, 720 - (S.level - 1) * 70);
    timer = setInterval(turun, jeda);
  }

  function geser(dx){
    if (!S || S.selesai || S.jeda) return;
    if (Tetris.sah(S.papan, S.bentuk, S.x + dx, S.y)){ S.x += dx; gambar(); }
  }
  function putar(){
    if (!S || S.selesai || S.jeda) return;
    var b = Tetris.putar(S.bentuk);
    /* tendangan dinding sederhana */
    for (var d = 0; d <= 2; d++){
      var coba = [0, -1, 1, -2, 2][d] || 0;
      if (Tetris.sah(S.papan, b, S.x + coba, S.y)){ S.bentuk = b; S.x += coba; gambar(); return; }
    }
  }
  function jatuh(){
    if (!S || S.selesai || S.jeda) return;
    while (Tetris.sah(S.papan, S.bentuk, S.x, S.y + 1)) S.y++;
    turun();
  }

  document.getElementById('kiri').onclick = function(){ geser(-1); };
  document.getElementById('kanan').onclick = function(){ geser(1); };
  document.getElementById('putar').onclick = putar;
  document.getElementById('jatuh').onclick = jatuh;
  var kanvasTetris = document.getElementById('kanvas');
  if (window.__drag && kanvasTetris){
    var xAwal = 0, yAwal = 0, langkah = 0, sudahJatuh = false;
    window.__drag(kanvasTetris, {
      onMulai: function(p){ xAwal = p.x; yAwal = p.y; langkah = 0; sudahJatuh = false; },
      onGeser: function(p){
        var lebar = kanvasTetris.width / 10;
        var mau = Math.round((p.x - xAwal) / lebar);
        while (langkah < mau){ geser(1); langkah++; }
        while (langkah > mau){ geser(-1); langkah--; }
        if (!sudahJatuh && p.y - yAwal > kanvasTetris.height * 0.28){ jatuh(); sudahJatuh = true; }
      },
      onSelesai: function(p){
        if (!sudahJatuh && Math.abs(p.y - yAwal) > kanvasTetris.height * 0.2) jatuh();
      },
    });
  }

  document.getElementById('baru').onclick = baru;
  document.getElementById('jeda').onclick = function(){
    if (!S || S.selesai) return;
    S.jeda = !S.jeda;
    elStatus.innerHTML = S.jeda ? '⏸ Jeda — ketuk Jeda lagi untuk lanjut.' : '▶ Lanjut.';
  };

  baru();
})();`;

  return bingkai({
    judul: 'TETRIS • mini app',
    sub: 'Papan 10×20 · 7 blok · skor resmi Tetris',
    logo: '🧱',
    cara: [
      'Ketuk tombol untuk menggeser, memutar, dan menjatuhkan blok.',
      'Baris penuh otomatis hilang dan skor bertambah.',
      'Makin tinggi tumpukan, makin sempit ruang — jangan biarkan menyentuh atap.',
      'Chip <b>Ulangi</b> mengosongkan papan dan memulai skor baru.',
    ],
    css, badan, skrip,
    footer: `${nama} · ketuk tombol, tanpa keyboard`,
  });
}

module.exports = { halamanTetris, BENTUK, WARNA, KOLOM, BARIS, putar, sah, hapusBaris, skorBaris };
