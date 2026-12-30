'use strict';
/* ============================================================================
 * SFX HTML — satu mesin suara WebAudio untuk SEMUA game HTML mini bot.
 *
 * Owner: *"Semua game di tulis pake sfx juga."*
 *
 * Kenapa satu modul:
 *   • tidak ada berkas audio / jaringan — semua nada dibuat WebAudio
 *     (oscillator + noise buffer), jadi tetap bunyi walau offline
 *   • logika sama di semua halaman → tidak ada 6 salinan kode yang beda bug
 *   • SELALU dibungkus try/catch: kalau browser menolak AudioContext (mode
 *     hemat data / autoplay policy), game tetap jalan tanpa suara
 *
 * Cara pakai di halaman:
 *
 *   var buatSfx = <KODE>;              // ditanam lewat inti.KODE / sfx.KODE
 *   var SFX = buatSfx();               // di dalam IIFE halaman
 *   SFX.dadu();                        // bunyi sesuai kejadian game
 *   SFX.pasangKontrol();               // tombol #suara + tombol M (bisu)
 *
 * Daftar bunyi (semua pendek, tidak menusuk telinga):
 *   klik()   – sentuhan tombol biasa
 *   dadu()   – kocok dadu
 *   angkat() – hasil bagus (naik tangga, makan lawan, beli)
 *   turun()  – hasil jelek (kena ular, kena denda, kalah giliran)
 *   poin()   – skor bertambah / kepingan berbalik
 *   tembak() – bola dipukul / kartu dibanting (ada hentakan)
 *   kalah()  – game over: derau + nada jatuh
 *   menang() – fanfar 3 nada
 *   level()  – naik level / babak baru
 *   rayakan()– kombinasi kemenangan besar (tetris 4 baris, biliar habis)
 *
 * Uji: tools/uji-sfx-semua.js (memastikan tiap halaman benar-benar
 * membunyikan sesuatu, tombol bisu bekerja, dan tidak crash tanpa WebAudio).
 * ========================================================================== */

function pabrikSfx(opsi) {
  var KUNCI = (opsi && opsi.kunci) || 'sfxHidup';
  var akun = null, hidup = true, jumlah = 0, siap = false, terakhir = 0;

  /* ------------- penyimpanan aman (localStorage bisa melempar) ------------- */
  function baca() {
    try { var v = window.localStorage.getItem(KUNCI); return v == null ? null : v; }
    catch (_) { return null; }
  }
  function tulis(v) {
    try { window.localStorage.setItem(KUNCI, String(v)); } catch (_) {}
  }

  function bangun() {
    if (akun) {
      if (akun.state === 'suspended' && akun.resume) { try { akun.resume(); } catch (_) {} }
      return akun;
    }
    var A = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
    if (!A) return null;
    try { akun = new A(); } catch (_) { akun = null; }
    if (akun && akun.resume) { try { akun.resume(); } catch (_) {} }
    siap = !!akun;
    return akun;
  }

  /* ---------------------------------- nada ---------------------------------- */
  function nada(freq, durasi, jenis, volume, freqAkhir) {
    if (!hidup) return false;
    var a = akun || bangun();
    if (!a) return false;
    try {
      var t = a.currentTime, os = a.createOscillator(), g = a.createGain();
      os.type = jenis || 'square';
      os.frequency.setValueAtTime(freq, t);
      if (freqAkhir) os.frequency.exponentialRampToValueAtTime(Math.max(40, freqAkhir), t + durasi);
      g.gain.setValueAtTime(Math.max(0.0001, volume == null ? 0.12 : volume), t);
      g.gain.exponentialRampToValueAtTime(0.0008, t + durasi);
      os.connect(g); g.connect(a.destination);
      os.start(); os.stop(t + durasi + 0.02);
      jumlah += 1; terakhir = Date.now();
      return true;
    } catch (_) { return false; }
  }

  /* --------------------------------- derau ---------------------------------- */
  function derau(durasi, volume, bentuk) {
    if (!hidup) return false;
    var a = akun || bangun();
    if (!a) return false;
    if (Date.now() - terakhir < 18) return false;       /* jangan menumpuk */
    try {
      var panjang = Math.max(1, Math.floor(a.sampleRate * (durasi || 0.18)));
      var buf = a.createBuffer(1, panjang, a.sampleRate);
      var data = buf.getChannelData(0);
      for (var i = 0; i < panjang; i++) {
        var amp = 1 - i / panjang;
        data[i] = (Math.random() * 2 - 1) * amp * amp;
        if (bentuk === 'tepuk') data[i] *= (i % 97 === 0 ? 1 : 0.35);
      }
      var src = a.createBufferSource(), g = a.createGain();
      src.buffer = buf;
      g.gain.setValueAtTime(Math.max(0.0001, volume == null ? 0.18 : volume), a.currentTime);
      src.connect(g); g.connect(a.destination);
      src.start();
      jumlah += 1; terakhir = Date.now();
      return true;
    } catch (_) { return false; }
  }

  function jeda(ms, fn) {
    try { setTimeout(fn, ms); } catch (_) { fn(); }
  }

  /* -------------------------------- bunyi jadi ------------------------------ */
  var bunyi = {
    klik: function () { return nada(520, 0.05, 'triangle', 0.06, 480); },
    dadu: function () {
      var ok = derau(0.09, 0.10, 'tepuk');
      jeda(70, function () { derau(0.07, 0.08, 'tepuk'); });
      jeda(140, function () { nada(340, 0.06, 'square', 0.07, 300); });
      return ok;
    },
    angkat: function () { return nada(520, 0.09, 'square', 0.11, 880); },
    turun: function () { return nada(420, 0.12, 'square', 0.11, 220); },
    poin: function () {
      nada(1046, 0.06, 'square', 0.09, 1046);
      jeda(70, function () { nada(1396, 0.07, 'square', 0.08, 1396); });
      return true;
    },
    tembak: function () {
      derau(0.12, 0.16);
      return nada(180, 0.14, 'sawtooth', 0.12, 70);
    },
    kalah: function () {
      derau(0.26, 0.20);
      return nada(240, 0.3, 'sawtooth', 0.14, 55);
    },
    menang: function () {
      var t = [[523, 0], [659, 110], [784, 220], [1046, 340]];
      for (var i = 0; i < t.length; i++) {
        (function (f, d) { jeda(d, function () { nada(f, 0.16, 'triangle', 0.13, f * 1.01); }); })(t[i][0], t[i][1]);
      }
      return true;
    },
    level: function () {
      nada(392, 0.09, 'square', 0.10, 523);
      jeda(90, function () { nada(523, 0.10, 'square', 0.10, 659); });
      return true;
    },
    rayakan: function () {
      bunyi.menang();
      jeda(120, function () { derau(0.3, 0.12); });
      return true;
    },
  };

  /* ------------------------------- kendali UI ------------------------------- */
  function perbaruiTombol(el) {
    if (!el) return;
    el.textContent = hidup ? 'Suara: aktif' : 'Suara: mati';
    if (el.setAttribute) el.setAttribute('aria-pressed', hidup ? 'true' : 'false');
  }

  function pasangTombol(el) {
    if (!el) return;
    perbaruiTombol(el);
    el.onclick = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      hidup = !hidup;
      tulis(hidup ? '1' : '0');
      perbaruiTombol(el);
      if (hidup) { bangun(); bunyi.poin(); }
    };
  }

  /** Pasang tombol #suara (kalau ada) + tombol M untuk bisu. */
  function pasangKontrol() {
    var el = null;
    try { el = document.getElementById('suara'); } catch (_) {}
    var awal = baca();
    if (awal === '0') hidup = false;
    pasangTombol(el);
    try {
      document.addEventListener('keydown', function (e) {
        if (!e) return;
        var k = e.key;
        if (k === 'm' || k === 'M') {
          hidup = !hidup;
          tulis(hidup ? '1' : '0');
          perbaruiTombol(el);
          if (hidup) { bangun(); bunyi.poin(); }
        }
      });
    } catch (_) {}
    return el;
  }

  var sfx = {
    bangun: bangun,
    nada: nada,
    derau: derau,
    pasangTombol: pasangTombol,
    pasangKontrol: pasangKontrol,
    /* nama-nama di atas */
    klik: bunyi.klik, dadu: bunyi.dadu, angkat: bunyi.angkat, turun: bunyi.turun,
    poin: bunyi.poin, tembak: bunyi.tembak, kalah: bunyi.kalah, menang: bunyi.menang,
    level: bunyi.level, rayakan: bunyi.rayakan,
    /* status untuk uji & UI */
    jumlah: function () { return jumlah; },
    get hidup() { return hidup; },
    set hidup(v) { hidup = !!v; tulis(hidup ? '1' : '0'); },
    get siap() { return siap; },
  };
  return sfx;
}

/** Tombol bisu standar (dipakai semua halaman). */
const TOMBOL = '<button id="suara" aria-pressed="true">Suara: aktif</button>';

/* Satu baris sisipan untuk halaman: hindari salah ketik nama kunci penyimpanan
 * (dulu tiap halaman menyalin 2 baris sendiri-sendiri dan sempat ada yang lupa
 * memanggil pasangKontrol). */
function skrip(kunci) {
  return `var buatSfx = ${pabrikSfx.toString()};
var SFX = buatSfx({ kunci: '${String(kunci || 'sfxHidup')}' });
SFX.pasangKontrol();`;
}

module.exports = {
  pabrikSfx,
  KODE: pabrikSfx.toString(),   /* ditanam ke <script> halaman */
  TOMBOL,
  skrip,
};
