'use strict';
/* ============================================================================
 * DINO RUNNER — HTML MINI, tiruan game offline Chrome (T-Rex Runner)
 *
 * Owner: *"Dino masih error dan menurutku masih kurang jelas… buatkan SFX-nya."*
 *
 * Dua perbaikan besar di versi ini:
 *
 *  1. **BUG NYATA: halaman mati di iframe sandbox.** `window.localStorage`
 *     diakses langsung, padahal di iframe `sandbox="allow-scripts"` (preview
 *     WhatsApp / Arena) akses itu MELEMPAR `SecurityError` → `baru()` gagal →
 *     `requestAnimationFrame` tidak pernah jalan → kanvas kosong. Sekarang semua
 *     akses penyimpanan dibungkus `try/catch` (`simpanan`), jadi game tetap
 *     jalan walau rekor tidak bisa disimpan.
 *
 *  2. **Tampilan & suara.** Kanvas dipaksa tajam (backing store 2–3× sesuai
 *     devicePixelRatio + `setTransform`), langit bergradasi, matahari/bulan,
 *     bukit dua lapis (parallax), awan empuk, tanah bertekstur, debu saat
 *     mendarat, kilatan + getar saat tabrakan, HUD kartu yang jelas, dan
 *     **SFX WebAudio tanpa berkas** (lompat, tiap 100 poin, siang⇄malam,
 *     tabrakan) plus tombol 🔊/🔇.
 *
 * Logika permainan tetap SATU sumber: `lib/dino-inti.js` (`pabrikDino`).
 * Semua gambar digambar Canvas 2D dari piksel — tanpa aset luar, tanpa internet.
 * ========================================================================== */
const { bingkai } = require('./arcade-html');
const inti = require('./dino-inti');

const LEBAR = 600, TINGGI = 150, TANAH = 128;
const KONF = { LEBAR, TINGGI, TANAH };
const F = inti.pabrikDino(KONF);

/* ---- sprite T-Rex (piksel) — '#' badan, 'o' mata ---- */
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
const KAKTUS_KECIL = [
  '..##..',
  '..##..',
  '..##..',
  '#.##..',
  '#.##.#',
  '#.##.#',
  '###..#',
  '..####',
  '..##..',
  '..##..',
  '..##..',
];
const KAKTUS_BESAR = [
  '...##...',
  '...##...',
  '...##...',
  '...##...',
  '#..##...',
  '#..##..#',
  '#..##..#',
  '#..##..#',
  '#####...',
  '...##..#',
  '...#####',
  '...##...',
  '...##...',
  '...##...',
  '...##...',
  '...##...',
  '...##...',
];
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
  <div class="hud" role="group" aria-label="Skor permainan">
    <div class="kartu-stat"><span>Skor</span><b id="skor">0</b></div>
    <div class="kartu-stat"><span>Rekor</span><b id="rekor">0</b></div>
    <div class="kartu-stat"><span>Laju</span><b id="kec">6.0×</b></div>
    <div class="kartu-stat"><span>Waktu</span><b id="waktu">Siang</b></div>
  </div>

  <div class="layar" id="layar">
    <canvas id="kanvas" width="${LEBAR}" height="${TINGGI}" aria-label="Layar permainan Dino"></canvas>
    <div class="tirai" id="tirai">
      <div class="tirai-isi">
        <strong>Game over</strong>
        <span id="tiraiSkor">skor 0</span>
        <button class="utama" id="lagi">Main lagi</button>
      </div>
    </div>
  </div>
  <p class="ketuk" id="petunjuk">Ketuk layar atau tombol <b>Lompat</b> untuk melompati kaktus. Tahan <b>Tunduk</b> untuk lewat di bawah burung.</p>

  <div class="dua">
    <button class="utama" id="lompat">Lompat</button>
    <button id="tunduk">Tunduk</button>
  </div>

  <div class="bar-kecil">
    <button id="baru">Game baru</button>
    <button id="suara" aria-pressed="true">Suara: aktif</button>
  </div>

  <div class="status" id="status">Ketuk <b>Lompat</b> saat kaktus mendekat. Burung muncul setelah skor <b>450</b> — tahan <b>Tunduk</b> supaya bisa lewat di bawahnya.</div>`;

  const css = `
  /* HUD: 4 kartu angka, label kecil di atas, angka besar tabular */
  .hud{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:14px}
  .kartu-stat{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border-radius:var(--r-isi);
    background:var(--kartu);border:1px solid var(--garis);box-shadow:var(--bayang-tekan)}
  .kartu-stat span{font-size:11.5px;color:var(--redup);font-weight:600}
  .kartu-stat b{font-size:17px;line-height:1.15;font-weight:700;letter-spacing:-.02em;
    font-variant-numeric:tabular-nums;font-feature-settings:"tnum"}

  /* layar: kartu putih, kanvas terang, sudut rapi */
  .layar{position:relative;margin-top:12px;border-radius:var(--r-kartu);overflow:hidden;
    background:#fdfdfb;border:1px solid var(--garis);box-shadow:var(--bayang)}
  .layar.malam{background:#101418}
  .layar.shake{animation:goyang .3s ease-in-out}
  @keyframes goyang{0%,100%{transform:none}25%{transform:translate(-3px,1px)}
    60%{transform:translate(3px,-1px)}}
  canvas{display:block;width:100%;height:auto;touch-action:none}

  /* tirai game over: kartu terang di tengah, bukan lapisan gelap penuh */
  .tirai{position:absolute;inset:0;display:none;align-items:center;justify-content:center;
    background:rgba(247,246,243,.82);backdrop-filter:blur(2px);padding:12px}
  .tirai.on{display:flex}
  .tirai-isi{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;
    padding:16px 20px;border-radius:var(--r-isi);background:var(--kartu);
    border:1px solid var(--garis);box-shadow:var(--bayang)}
  .tirai-isi strong{font-size:16px;font-weight:700;letter-spacing:-.01em}
  .tirai-isi span{font-size:12.5px;color:var(--redup);font-variant-numeric:tabular-nums}
  .tirai-isi button{min-width:150px}

  /* keterangan di bawah layar (dulu menumpuk di atas kanvas) */
  .ketuk{margin:9px 2px 0;font-size:12.5px;line-height:1.5;color:var(--redup);text-align:center}
  .ketuk b{color:var(--tinta)}

  /* tombol aksi utama */
  .dua{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:12px}
  #lompat,#tunduk{font-size:16px;font-weight:700;padding:18px 8px;min-height:60px;
    touch-action:none;user-select:none;-webkit-user-select:none}
  .bar-kecil{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
  .bar-kecil button{font-size:13px;padding:11px 8px;min-height:44px;font-weight:600;
    color:var(--tinta2);background:var(--kartu)}
  .bar-kecil button[aria-pressed="false"]{color:var(--samar)}

  @media (max-width:380px){
    .hud{grid-template-columns:repeat(2,1fr)}
    #lompat,#tunduk{font-size:15px;padding:16px 6px}
  }`;

  const skrip = `
/* ===== inti Dino Runner (satu sumber: lib/dino-inti.js) ===== */
var buatDino = ${inti.KODE};
var D = buatDino(${JSON.stringify(KONF)});
var SPRITE_LARI = ${JSON.stringify(SPRITE_LARI)};
var SPRITE_LARI2 = ${JSON.stringify(SPRITE_LARI2)};
var SPRITE_TUNDUK = ${JSON.stringify(SPRITE_TUNDUK)};
var KAKTUS_KECIL = ${JSON.stringify(KAKTUS_KECIL)};
var KAKTUS_BESAR = ${JSON.stringify(KAKTUS_BESAR)};

(function(){
  'use strict';

  /* ---------------------------------------------------------------- elemen */
  var K = document.getElementById('kanvas');
  var ctx = K.getContext('2d');
  var elSkor = document.getElementById('skor');
  var elRekor = document.getElementById('rekor');
  var elKec = document.getElementById('kec');
  var elWaktu = document.getElementById('waktu');
  var elStatus = document.getElementById('status');
  var elPetunjuk = document.getElementById('petunjuk');
  var elLayar = document.getElementById('layar') || K.parentNode;
  var elTirai = document.getElementById('tirai');
  var elTiraiSkor = document.getElementById('tiraiSkor');
  var elKilau = document.getElementById('kilau');
  var elSuara = document.getElementById('suara');

  var LEBAR = D.LEBAR, TINGGI = D.TINGGI, TANAH = D.TANAH;
  var S = null, raf = null, rekorAwal = 0, skala = 2;

  /* ------------------------------------------------------- penyimpanan aman */
  /* iframe sandbox="allow-scripts" TIDAK boleh menyentuh localStorage:
     aksesnya melempar SecurityError. Dulu ini yang membuat halaman mati total. */
  var simpanan = (function(){
    var cadangan = {};
    return {
      baca: function(kunci){
        var v = null;
        try { v = window.localStorage.getItem(kunci); } catch (_) { v = null; }
        if (v == null && Object.prototype.hasOwnProperty.call(cadangan, kunci)) v = cadangan[kunci];
        return v;
      },
      tulis: function(kunci, nilai){
        cadangan[kunci] = String(nilai);
        try { window.localStorage.setItem(kunci, String(nilai)); } catch (_) {}
      }
    };
  })();

  /* ------------------------------------------------------------- SFX WebAudio */
  var SFX = (function(){
    var akun = null, hidup = true, siap = false;

    function bangun(){
      if (akun) { if (akun.state === 'suspended' && akun.resume) { try { akun.resume(); } catch (_) {} } return akun; }
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      try { akun = new A(); } catch (_) { akun = null; }
      if (akun && akun.resume) { try { akun.resume(); } catch (_) {} }
      siap = !!akun;
      return akun;
    }

    function nada(freq, durasi, jenis, volume, freqAkhir){
      if (!hidup) return;
      var a = akun || bangun();
      if (!a) return;
      try {
        var os = a.createOscillator();
        var g = a.createGain();
        var t = a.currentTime;
        os.type = jenis || 'square';
        os.frequency.setValueAtTime(freq, t);
        if (freqAkhir) os.frequency.exponentialRampToValueAtTime(Math.max(40, freqAkhir), t + durasi);
        g.gain.setValueAtTime(volume == null ? 0.16 : volume, t);
        g.gain.exponentialRampToValueAtTime(0.0008, t + durasi);
        os.connect(g); g.connect(a.destination);
        os.start(); os.stop(t + durasi + 0.02);
      } catch (_) {}
    }

    function derau(durasi, volume){
      if (!hidup) return;
      var a = akun || bangun();
      if (!a) return;
      try {
        var panjang = Math.floor(a.sampleRate * durasi);
        var buf = a.createBuffer(1, panjang, a.sampleRate);
        var data = buf.getChannelData(0);
        for (var i = 0; i < panjang; i++){
          data[i] = (Math.random() * 2 - 1) * (1 - i / panjang);
        }
        var src = a.createBufferSource();
        var g = a.createGain();
        src.buffer = buf;
        g.gain.setValueAtTime(volume == null ? 0.22 : volume, a.currentTime);
        src.connect(g); g.connect(a.destination);
        src.start();
      } catch (_) {}
    }

    return {
      bangun: bangun,
      lompat: function(){ nada(430, 0.10, 'square', 0.12, 780); },
      tunduk: function(){ nada(220, 0.05, 'triangle', 0.07, 160); },
      poin: function(){ nada(1050, 0.07, 'square', 0.11, 1050); setTimeout(function(){ nada(1400, 0.08, 'square', 0.09, 1400); }, 90); },
      malam: function(){ nada(300, 0.18, 'sine', 0.10, 190); },
      tabrakan: function(){ derau(0.26, 0.24); nada(240, 0.28, 'sawtooth', 0.16, 55); },
      get hidup(){ return hidup; },
      set hidup(v){ hidup = !!v; },
      get siap(){ return siap; }
    };
  })();

  /* canvas tajam: gambar di resolusi 2–3× lalu diskalakan */
  function pasLayar(){
    var dpr = Number(window.devicePixelRatio) || 1;
    skala = Math.max(2, Math.min(3, dpr));
    K.width = Math.round(LEBAR * skala);
    K.height = Math.round(TINGGI * skala);
    if (ctx.setTransform) ctx.setTransform(skala, 0, 0, skala, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (S) gambar();
  }

  /* ------------------------------------------------------------- palet warna */
  var WARNA = {
    siang: { langitAtas:'#fbfdff', langitBawah:'#e8eef6', tinta:'#4b5563', tintaTebal:'#374151',
      tanah:'#c9d2de', bukit1:'#dfe7f0', bukit2:'#eaf0f6', awan:'#f4f7fb', matahari:'#ffd66b',
      debu:'#cbd5e1' },
    malam: { langitAtas:'#0d1116', langitBawah:'#1a2028', tinta:'#eef2f7', tintaTebal:'#ffffff',
      tanah:'#39434f', bukit1:'#171d25', bukit2:'#131920', awan:'#2a323d', matahari:'#e8eefc',
      debu:'#3a4450' }
  };
  function palet(){ return S && S.malam ? WARNA.malam : WARNA.siang; }

  /* --------------------------------------------------------------- partikel */
  var debu = [];
  function tambahDebu(x, y, jumlah){
    for (var i = 0; i < jumlah; i++){
      debu.push({ x: x, y: y, vx: -1 - Math.random() * 2.4, vy: -Math.random() * 1.6,
        hidup: 18 + Math.random() * 12, umur: 0 });
    }
  }
  function gambarDebu(){
    var p = palet();
    for (var i = debu.length - 1; i >= 0; i--){
      var d = debu[i];
      d.x += d.vx; d.y += d.vy; d.vy += 0.08; d.umur += 1;
      if (d.umur > d.hidup){ debu.splice(i, 1); continue; }
      var s = Math.max(1, 2 * (1 - d.umur / d.hidup));
      ctx.globalAlpha = Math.max(0, 0.6 * (1 - d.umur / d.hidup));
      ctx.fillStyle = p.debu;
      ctx.fillRect(Math.round(d.x), Math.round(d.y), Math.round(s), Math.round(s));
      ctx.globalAlpha = 1;
    }
  }

  /* ------------------------------------------------------------------ gambar */
  function px(x, y, w, h, warna){
    ctx.fillStyle = warna || palet().tinta;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function sprite(peta, x, y, skalaPx, warna){
    var w = warna || palet().tinta;
    for (var r = 0; r < peta.length; r++){
      var baris = peta[r];
      for (var c = 0; c < baris.length; c++){
        var ch = baris.charAt(c);
        if (ch === '#') px(x + c * skalaPx, y + r * skalaPx, skalaPx, skalaPx, w);
        else if (ch === 'o') px(x + c * skalaPx, y + r * skalaPx, skalaPx, skalaPx, palet().langitAtas);
      }
    }
  }

  function langit(){
    var p = palet();
    var g = ctx.createLinearGradient(0, 0, 0, TINGGI);
    g.addColorStop(0, p.langitAtas);
    g.addColorStop(1, p.langitBawah);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, LEBAR, TINGGI);

    /* matahari / bulan bergerak pelan */
    var cx = LEBAR - 92 + Math.sin(S.frame / 900) * 16;
    var cy = 34 + Math.cos(S.frame / 900) * 5;
    var halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26);
    halo.addColorStop(0, p.matahari);
    halo.addColorStop(0.4, p.matahari);
    halo.addColorStop(1, 'rgba(255,214,107,0)');
    ctx.globalAlpha = S.malam ? 0.2 : 0.28;
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, 26, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.matahari;
    ctx.beginPath(); ctx.arc(cx, cy, 10, 0, Math.PI * 2); ctx.fill();
    if (S.malam){
      /* sabit: "gigit" bulan dengan composite supaya tidak ada cakram gelap */
      var simpan = ctx.globalCompositeOperation;
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath(); ctx.arc(cx + 5, cy - 4, 9, 0, Math.PI * 2); ctx.fill();
      ctx.globalCompositeOperation = simpan || 'source-over';
    }
  }

  function bukit(){
    var p = palet();
    var geser = (S.jarak * 0.08) % 240;
    ctx.fillStyle = p.bukit1;
    for (var i = -1; i < 4; i++){
      var bx = i * 240 - geser;
      ctx.beginPath();
      ctx.moveTo(bx, TANAH + 1);
      ctx.quadraticCurveTo(bx + 60, TANAH - 46, bx + 130, TANAH + 1);
      ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(bx + 110, TANAH + 1);
      ctx.quadraticCurveTo(bx + 165, TANAH - 30, bx + 232, TANAH + 1);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = p.bukit2;
    var geser2 = (S.jarak * 0.16) % 180;
    for (var k = -1; k < 5; k++){
      var x = k * 180 - geser2;
      ctx.beginPath();
      ctx.moveTo(x, TANAH + 1);
      ctx.quadraticCurveTo(x + 44, TANAH - 26, x + 92, TANAH + 1);
      ctx.closePath(); ctx.fill();
    }
  }

  function awan(a){
    var p = palet();
    ctx.fillStyle = p.awan;
    ctx.beginPath();
    ctx.arc(a.x, a.y + 7, 8, 0, Math.PI * 2);
    ctx.arc(a.x + 12, a.y + 3, 11, 0, Math.PI * 2);
    ctx.arc(a.x + 26, a.y + 7, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(a.x - 6, a.y + 7, 38, 7);
  }

  function tanah(){
    var p = palet();
    px(0, D.TANAH + 2, LEBAR, 2, p.tanah);
    var geser = Math.floor(S.jarak) % 40;
    for (var x = -40; x < LEBAR + 40; x += 20){
      var kx = x - geser;
      var pola = (((Math.floor((x + Math.floor(S.jarak / 40) * 20) / 20) % 5) + 5) % 5);
      if (pola === 0) px(kx, D.TANAH + 6, 7, 2, p.tanah);
      else if (pola === 1) px(kx + 4, D.TANAH + 9, 10, 2, p.tanah);
      else if (pola === 2) px(kx + 2, D.TANAH + 12, 5, 2, p.tanah);
      else if (pola === 3) px(kx + 10, D.TANAH + 7, 4, 2, p.tanah);
      else px(kx + 7, D.TANAH + 14, 8, 2, p.tanah);
    }
  }

  function gambarDino(){
    var d = S.dino;
    var p = palet();
    var skalaPx = 2;

    /* bayangan di tanah: mengecil saat dino di udara */
    var tinggiDino = SPRITE_LARI.length * skalaPx;          /* 48 px */
    var dasarGambar = d.y + D.DINO_H - tinggiDino;          /* di tanah = TANAH-48 */
    var terbang = Math.max(0, (D.TANAH - D.DINO_H) - d.y);
    var alpha = Math.max(0.05, 0.18 - terbang / 900);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.tintaTebal;
    ctx.beginPath();
    if (ctx.ellipse) ctx.ellipse(d.x + 22, D.TANAH + 3, Math.max(8, 20 - terbang / 12), 3, 0, 0, Math.PI * 2);
    else ctx.arc(d.x + 22, D.TANAH + 3, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    if (d.menunduk && d.diTanah){
      sprite(SPRITE_TUNDUK, d.x, D.TANAH - SPRITE_TUNDUK.length * skalaPx, skalaPx, p.tintaTebal);
      return;
    }
    var peta = SPRITE_LARI;
    if (d.diTanah) peta = (Math.floor(d.kaki / 6) % 2 === 0) ? SPRITE_LARI : SPRITE_LARI2;
    /* BARU: posisi gambar mengikuti fisika (dulu selalu di tanah → lompat tak kelihatan) */
    sprite(peta, d.x, dasarGambar, skalaPx, p.tintaTebal);
  }

  function gambarKaktus(o){
    var p = palet();
    var w = p.tintaTebal;
    var buah = o.jumlah || 1;
    var peta = o.jenis === 'kaktusBesar' ? KAKTUS_BESAR : KAKTUS_KECIL;
    var satu = o.w / buah;
    /* skala bulat supaya tetap tajam (piksel tidak pecah) */
    var skalaPx = Math.max(2, Math.round(Math.min(satu / peta[0].length, o.h / peta.length)));
    var lebarGambar = peta[0].length * skalaPx;
    for (var i = 0; i < buah; i++){
      var x = o.x + i * satu + (satu - lebarGambar) / 2;
      var y = o.y + (o.h - peta.length * skalaPx);      /* rata bawah */
      sprite(peta, x, y, skalaPx, w);
    }
  }

  function gambarBurung(o){
    var p = palet();
    var w = p.tintaTebal;
    var kepak = Math.floor(o.frame / 6) % 2 === 0;
    px(o.x + 13, o.y + 13, 21, 7, w);            /* badan */
    px(o.x + 30, o.y + 10, 11, 7, w);            /* kepala */
    px(o.x + 40, o.y + 13, 5, 3, w);             /* paruh */
    px(o.x + 34, o.y + 12, 3, 3, p.langitAtas);  /* mata */
    if (kepak){
      px(o.x + 8, o.y + 3, 13, 6, w);
      px(o.x + 17, o.y + 8, 12, 4, w);
    } else {
      px(o.x + 9, o.y + 19, 15, 7, w);
      px(o.x + 18, o.y + 17, 10, 4, w);
    }
    px(o.x + 15, o.y + 20, 3, 6, w);             /* kaki */
    px(o.x + 25, o.y + 20, 3, 6, w);
  }

  function skorKanvas(){
    var p = palet();
    var skor = Math.floor(S.skor);
    var rekor = Math.max(S.rekor, skor);
    var kedip = S.kilat > 0 && Math.floor(S.kilat / 7) % 2 === 0;
    ctx.fillStyle = p.tintaTebal;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px ui-monospace,SFMono-Regular,Menlo,monospace';
    ctx.fillText('HI ' + String(rekor).padStart(5, '0'), LEBAR - 96, 12);
    if (!kedip) ctx.fillText(String(skor).padStart(5, '0'), LEBAR - 16, 12);

  }

  function gambar(){
    if (!S) return;
    langit();
    bukit();
    for (var i = 0; i < S.awan.length; i++) awan(S.awan[i]);
    tanah();
    for (var k = 0; k < S.rintangan.length; k++){
      var o = S.rintangan[k];
      if (o.jenis === 'burung') gambarBurung(o);
      else gambarKaktus(o);
    }
    gambarDino();
    gambarDebu();
    skorKanvas();
  }

  /* ------------------------------------------------------------------- HUD */
  function statistik(){
    var kotak = document.querySelectorAll ? document.querySelectorAll('.airi-stat') : [];
    for (var i = 0; i < (kotak ? kotak.length : 0); i++){
      kotak[i].innerHTML = '<div class="baris"><span>Skor</span><b>' + Math.floor(S.skor) + '</b></div>' +
        '<div class="baris"><span>Rekor</span><b>' + Math.max(S.rekor, Math.floor(S.skor)) + '</b></div>' +
        '<div class="baris"><span>Kecepatan</span><b>' + S.laju.toFixed(1) + '×</b></div>' +
        '<div class="baris"><span>Waktu</span><b>' + (S.malam ? 'malam' : 'siang') + '</b></div>' +
        '<div class="baris"><span>Frame</span><b>' + S.frame + '</b></div>';
    }
  }

  function perbaruiHud(){
    elSkor.textContent = String(Math.floor(S.skor));
    elKec.textContent = S.laju.toFixed(1) + '×';
    elWaktu.textContent = S.malam ? 'Malam' : 'Siang';
  }

  /* ------------------------------------------------------------------ alur */
  function baru(){
    rekorAwal = Number(simpanan.baca('dinoRekor')) || 0;
    S = D.baru();
    S.rekor = rekorAwal;
    debu.length = 0;
    if (elLayar) elLayar.classList.remove('malam');
    if (elTirai) elTirai.classList.remove('on');
    if (elKilau) elKilau.classList.remove('on');
    elRekor.textContent = String(rekorAwal);
    elSkor.textContent = '0';
    elKec.textContent = D.LAJU_AWAL.toFixed(1) + '×';
    elWaktu.textContent = 'Siang';
    elStatus.innerHTML = 'Ketuk <b>LOMPAT</b> saat kaktus mendekat. <b>TUNDUK</b> kalau ada burung.';
    if (elPetunjuk) elPetunjuk.style.display = 'block';
    pasLayar();
    gambar();
    if (raf && cancelAnimationFrame) cancelAnimationFrame(raf);
    raf = requestAnimationFrame(ulang);
  }

  function ulang(){
    if (S && !S.selesai){
      var h = D.langkah(S, 1);
      perbaruiHud();
      if (h.kejadian){
        for (var i = 0; i < h.kejadian.length; i++){
          var e = h.kejadian[i];
          if (e.jenis === 'kilat') SFX.poin();
          if (e.jenis === 'malam'){
            elWaktu.textContent = e.malam ? '🌙 malam' : '☀️ siang';
            if (elLayar) elLayar.classList[e.malam ? 'add' : 'remove']('malam');
            SFX.malam();
          }
          if (e.jenis === 'selesai'){
            S.selesai = true;
            if (S.skor > S.rekor) S.rekor = S.skor;
            simpanan.tulis('dinoRekor', S.rekor);
            elRekor.textContent = String(S.rekor);
            tambahDebu(S.dino.x + 18, D.TANAH - 6, 12);
            SFX.tabrakan();
            if (navigator.vibrate) { try { navigator.vibrate(120); } catch (_) {} }
            if (elKilau){
              elKilau.classList.add('on');
              setTimeout(function(){ elKilau.classList.remove('on'); }, 90);
            }
            if (elLayar){
              elLayar.classList.add('shake');
              setTimeout(function(){ elLayar.classList.remove('shake'); }, 380);
            }
            if (elTirai){
              elTirai.classList.add('on');
              if (elTiraiSkor) elTiraiSkor.textContent = 'skor ' + Math.floor(S.skor) + ' · rekor ' + S.rekor;
            }
            var pecah = S.skor > rekorAwal && S.skor > 0;
            elStatus.innerHTML = '💥 <b>Tabrakan!</b> Skor <b>' + Math.floor(S.skor) + '</b>' +
              (pecah ? ' — <b>rekor baru!</b>' : ' (rekor ' + S.rekor + ')') +
              '. Ketuk <b>LOMPAT</b> / <b>Main lagi</b> untuk mengulang.';
            if (elPetunjuk) elPetunjuk.style.display = 'none';
          }
        }
      }
      if (S.frame % 20 === 0) statistik();
    }
    gambar();
    raf = requestAnimationFrame(ulang);
  }

  /* --------------------------------------------------------------- kontrol */
  function bunyikanKonteks(){ SFX.bangun(); }

  function lompat(){
    bunyikanKonteks();
    if (!S) return;
    if (S.selesai){ baru(); return; }
    if (D.lompat(S)){
      SFX.lompat();
      tambahDebu(S.dino.x + 14, D.TANAH - 2, 5);
      if (elPetunjuk) elPetunjuk.style.display = 'none';
    }
  }
  function tunduk(aktif){
    if (!S || S.selesai) return;
    var sebelumnya = S.dino.menunduk;
    D.tunduk(S, aktif);
    if (aktif && !sebelumnya && S.dino.diTanah) SFX.tunduk();
  }

  var btnLompat = document.getElementById('lompat');
  var btnTunduk = document.getElementById('tunduk');

  if (btnLompat){
    btnLompat.addEventListener('pointerdown', function(e){ if (e && e.preventDefault) e.preventDefault(); lompat(); });
    btnLompat.addEventListener('click', function(e){ if (e && e.preventDefault) e.preventDefault(); if (!('onpointerdown' in btnLompat)) lompat(); });
  }
  function tundukMulai(e){ if (e && e.preventDefault) e.preventDefault(); bunyikanKonteks(); tunduk(true); }
  function tundukSelesai(e){ if (e && e.preventDefault) e.preventDefault(); tunduk(false); }
  if (btnTunduk){
    btnTunduk.addEventListener('pointerdown', tundukMulai);
    btnTunduk.addEventListener('pointerup', tundukSelesai);
    btnTunduk.addEventListener('pointercancel', tundukSelesai);
    btnTunduk.addEventListener('pointerleave', tundukSelesai);
  }

  var mulaiY = null;
  if (K){
    K.addEventListener('pointerdown', function(e){
      mulaiY = e && e.clientY != null ? e.clientY : 0;
      if (S && S.selesai){ baru(); return; }
      lompat();
    });
    K.addEventListener('pointermove', function(e){
      if (mulaiY === null || !e) return;
      if (e.clientY - mulaiY > 24) tunduk(true);
    });
    K.addEventListener('pointerup', function(){ mulaiY = null; tunduk(false); });
    K.addEventListener('pointercancel', function(){ mulaiY = null; tunduk(false); });
  }

  document.addEventListener('keydown', function(e){
    if (!e) return;
    var k = e.key;
    if (k === ' ' || k === 'Spacebar' || k === 'ArrowUp' || k === 'Enter'){
      if (e.preventDefault) e.preventDefault();
      lompat();
    } else if (k === 'ArrowDown'){
      if (e.preventDefault) e.preventDefault();
      bunyikanKonteks();
      tunduk(true);
    } else if (k === 'r' || k === 'R'){ baru(); }
    else if (k === 'm' || k === 'M'){ tombolSuara(); }
  });
  document.addEventListener('keyup', function(e){
    if (e && e.key === 'ArrowDown') tunduk(false);
  });

  function tombolSuara(){
    SFX.hidup = !SFX.hidup;
    if (elSuara){
      elSuara.textContent = SFX.hidup ? 'Suara: aktif' : 'Suara: mati';
      elSuara.setAttribute('aria-pressed', SFX.hidup ? 'true' : 'false');
    }
    if (SFX.hidup){ bunyikanKonteks(); SFX.poin(); }
  }

  var btnBaru = document.getElementById('baru');
  if (btnBaru) btnBaru.onclick = function(e){ if (e && e.preventDefault) e.preventDefault(); baru(); };
  var btnLagi = document.getElementById('lagi');
  if (btnLagi) btnLagi.onclick = function(e){ if (e && e.preventDefault) e.preventDefault(); baru(); };
  if (elSuara) elSuara.onclick = function(e){ if (e && e.preventDefault) e.preventDefault(); tombolSuara(); };

  /* kait uji (dipakai tools/uji-dino-nyata.js — tidak mengubah permainan) */
  try {
    window.__dinoUji = {
      keadaan: function(){ return S; },
      sfx: SFX,
      mulai: function(){ baru(); },
      lompat: lompat,
      tunduk: tunduk
    };
  } catch (_) {}

  if (window.addEventListener) window.addEventListener('resize', pasLayar);
  document.addEventListener('visibilitychange', function(){
    if (!document.hidden) gambar();
  });

  baru();
})();`;

  return bingkai({
    judul: 'DINO RUNNER • mini app',
    sub: 'Lompat & tunduk · kaktus + burung · siang-malam · SFX · rekor tersimpan',
    logo: '🦖',
    cara: [
      'Ketuk <b>LOMPAT</b> (atau layar / spasi / ↑) untuk melompati <b>kaktus</b>.',
      'Tahan <b>TUNDUK</b> (atau ↓ / geser ke bawah di layar) untuk melewati <b>burung</b>.',
      'Burung baru muncul setelah skor <b>450</b>. Makin lama lari makin cepat (6 → 13).',
      'Tiap 100 poin ada bunyi <b>ding</b>; tiap 700 poin berubah <b>siang ⇄ malam</b>.',
      'Tabrakan = game over. Rekor disimpan kalau browser mengizinkan penyimpanan.',
      'Tombol <b>🔊 Suara</b> (atau tombol M) untuk membisukan SFX.',
    ],
    css, badan, skrip,
    footer: `${nama} · kanvas 600×150 (tajam 2–3×) · SFX WebAudio, tanpa aset luar`,
  });
}

module.exports = { halamanDino, LEBAR, TINGGI, TANAH, KONF, F };
