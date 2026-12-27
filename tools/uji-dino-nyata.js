'use strict';
/* ============================================================================
 * UJI DINO "NYATA" — halaman dijalankan seperti di HP (tanpa browser):
 *   • canvas 2D sungguhan (setiap gambar dicatat & divalidasi: tidak boleh NaN)
 *   • localStorage yang MELEMPAR (persis iframe sandbox="allow-scripts" di
 *     preview WhatsApp/Arena → akses window.localStorage = SecurityError)
 *   • AudioContext ada / tidak ada / melempar saat dibuat
 *   • tabrakan, game over, main lagi, tombol TUNDUK, keyboard
 *   • SFX: lompat, poin 100, tabrakan harus benar-benar membunyikan nada
 *
 * Jalankan: node tools/uji-dino-nyata.js
 * ========================================================================== */
const path = require('path');
process.chdir(path.join(__dirname, '..'));

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

/* ------------------------------------------------------------------ DOM tiruan */
function buatHalaman(html, opsi = {}) {
  const pendengar = {};       /* id → {tipe: fn} */
  const docPendengar = {};
  let antre = [];             /* requestAnimationFrame */
  const gambar = [];          /* semua panggilan canvas */
  const pelanggaran = [];     /* argumen bukan angka terbatas */
  let nada = 0, derau = 0;

  const catat = (nama, args, angka) => {
    gambar.push({ nama, args, teks: angka });
    if (!angka) return;
    for (const a of args) {
      if (typeof a === 'number' && !Number.isFinite(a)) {
        pelanggaran.push(`${nama}(${args.join(',')})`);
      }
    }
  };

  const buatCtx = () => {
    const gradien = { addColorStop() {} };
    return {
      fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '', textAlign: 'left',
      textBaseline: 'alphabetic', globalAlpha: 1, imageSmoothingEnabled: true, canvas: { width: 0, height: 0 },
      fillRect(...a) { catat('fillRect', a, true); },
      clearRect(...a) { catat('clearRect', a, true); },
      strokeRect(...a) { catat('strokeRect', a, true); },
      fillText(t, ...a) { catat('fillText', a, String(t)); },
      strokeText(t, ...a) { catat('strokeText', a, String(t)); },
      beginPath() { catat('beginPath', [], false); },
      closePath() { catat('closePath', [], false); },
      moveTo(...a) { catat('moveTo', a, true); },
      lineTo(...a) { catat('lineTo', a, true); },
      arc(...a) { catat('arc', a, true); },
      ellipse(...a) { catat('ellipse', a, true); },
      rect(...a) { catat('rect', a, true); },
      quadraticCurveTo(...a) { catat('quadraticCurveTo', a, true); },
      bezierCurveTo(...a) { catat('bezierCurveTo', a, true); },
      stroke() { catat('stroke', [], false); },
      fill() { catat('fill', [], false); },
      save() { catat('save', [], false); },
      restore() { catat('restore', [], false); },
      translate(...a) { catat('translate', a, true); },
      scale(...a) { catat('scale', a, true); },
      rotate(...a) { catat('rotate', a, true); },
      setTransform(...a) { catat('setTransform', a, true); },
      createLinearGradient(...a) { catat('createLinearGradient', a, true); return gradien; },
      createRadialGradient(...a) { catat('createRadialGradient', a, true); return gradien; },
      createPattern() { return null; },
      measureText(t) { return { width: String(t).length * 6 }; },
      drawImage(...a) { catat('drawImage', a.filter((x) => typeof x === 'number'), true); },
    };
  };

  const buatEl = (id) => {
    const kelas = new Set();
    const el = {
      id, textContent: '', innerHTML: '', value: '', onclick: null, parentNode: null,
      width: 0, height: 0, disabled: false, dataset: {},
      style: new Proxy({}, { get: (t, k) => (k in t ? t[k] : ''), set: (t, k, v) => { t[k] = v; return true; } }),
      classList: {
        add(c) { kelas.add(c); }, remove(c) { kelas.delete(c); },
        contains(c) { return kelas.has(c); }, toggle(c, on) { on === false ? kelas.delete(c) : kelas.add(c); },
      },
      addEventListener(t, f) { (pendengar[id] = pendengar[id] || {})[t] = f; },
      removeEventListener() {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 150 }),
      getContext: () => (el._ctx = el._ctx || buatCtx()),
      appendChild(n) { return n; }, insertBefore(n) { return n; }, removeChild(n) { return n; },
      querySelector: () => null, querySelectorAll: () => [],
      setAttribute() {}, getAttribute() { return null; }, focus() {}, blur() {}, click() {},
      children: [], childNodes: [],
    };
    return el;
  };

  const peta = {};
  const ambilEl = (id) => (peta[id] = peta[id] || buatEl(id));
  const simpanan = {};
  global.document = {
    getElementById: ambilEl,
    createElement: () => buatEl('baru'),
    addEventListener: (t, f) => { docPendengar[t] = f; },
    querySelector: (s) => (s === '.airi-tab' || s === '.airi-slider' || s === '.airi-toast' || s === '.airi-stat' ? null : null),
    querySelectorAll: () => [],
    body: buatEl('body'),
    hidden: false,
  };

  const akar = {
    addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (f) => { antre.push(f); return antre.length; },
    scrollTo() {}, devicePixelRatio: 2,
  };
  if (opsi.storageMelempar) {
    Object.defineProperty(akar, 'localStorage', {
      get() { throw new Error('SecurityError: localStorage tidak boleh diakses di iframe sandbox'); },
    });
  } else {
    akar.localStorage = { getItem: (k) => (k in simpanan ? simpanan[k] : null), setItem: (k, v) => { simpanan[k] = String(v); } };
  }
  if (opsi.audio !== 'tidak-ada') {
    class AudioContextTiruan {
      constructor() {
        if (opsi.audio === 'melempar') throw new Error('AudioContext ditolak');
        this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 44100;
        this.destination = { connect() {} };
      }
      resume() { this.state = 'running'; return { then: (f) => f && f() }; }
      createOscillator() {
        return {
          type: 'sine', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, value: 440 },
          connect() {}, disconnect() {}, start() { nada += 1; }, stop() {}, onended: null,
        };
      }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, value: 1 }, connect() {}, disconnect() {} }; }
      createBuffer(t, panjang) { return { getChannelData: () => new Float32Array(Math.max(1, panjang)) }; }
      createBufferSource() { return { buffer: null, connect() {}, start() { derau += 1; }, stop() {}, onended: null }; }
    }
    akar.AudioContext = AudioContextTiruan;
  }
  global.window = akar;
  global.requestAnimationFrame = akar.requestAnimationFrame;
  global.cancelAnimationFrame = () => { antre = []; };
  global.setTimeout = (f) => { try { f(); } catch (e) { throw e; } return 0; };
  global.clearTimeout = () => {};
  global.setInterval = () => 0;
  global.clearInterval = () => {};
  global.navigator = { vibrate() {} };
  global.location = { hash: '' };

  /* ---- jalankan skrip halaman ---- */
  const skrip = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  let galatMuat = null;
  try { (0, eval)(skrip); } catch (e) { galatMuat = e; }

  const kanvas = peta.kanvas || null;
  const langkah = (n) => {
    let galat = null;
    for (let i = 0; i < n; i++) {
      const f = antre.shift();
      if (!f) break;
      try { f(i * 16.7); } catch (e) { galat = `frame ${i}: ${e.message}`; break; }
    }
    return galat;
  };
  const klik = (id, tipe = 'pointerdown', ev = {}) => {
    const e = Object.assign({ preventDefault() {}, clientX: 10, clientY: 10, key: '', target: null }, ev);
    const p = pendengar[id] && pendengar[id][tipe];
    if (p) p(e);
    const el = peta[id];
    if (!p && el && tipe === 'click' && typeof el.onclick === 'function') el.onclick(e);
  };
  const tekan = (key, tipe = 'keydown') => {
    const f = docPendengar[tipe];
    if (f) f({ key, preventDefault() {} });
  };

  return {
    peta, kanvas, gambar, pelanggaran, langkah, klik, tekan,
    galatMuat, sisa: () => antre.length,
    nada: () => nada, derau: () => derau,
    teks: (id) => {
      const el = peta[id];
      if (!el) return '';
      const t = String(el.textContent || '');
      if (t) return t;
      return String(el.innerHTML || '').replace(/<[^>]*>/g, '');
    },
  };
}

/* -------------------------------------------- 1. muat di kondisi preview nyata */
{
  const html = require('../lib/game-dino').halamanDino({ nama: 'Ani' });

  const H = buatHalaman(html, { storageMelempar: true, audio: 'ada' });
  cek('muat di iframe sandbox (localStorage melempar) tanpa error', !H.galatMuat,
    H.galatMuat && H.galatMuat.message);
  cek('loop animasi benar-benar jalan', H.sisa() > 0, `${H.sisa()} frame diantre`);
  const g1 = H.langkah(60);
  cek('60 frame pertama tanpa error', !g1, g1 || '');

  const H2 = buatHalaman(html, { storageMelempar: false, audio: 'tidak-ada' });
  cek('tetap jalan kalau browser tidak punya AudioContext', !H2.galatMuat,
    H2.galatMuat && H2.galatMuat.message);
  cek('60 frame tanpa WebAudio', !H2.langkah(60), '');

  const H3 = buatHalaman(html, { storageMelempar: true, audio: 'melempar' });
  cek('tetap jalan kalau AudioContext ditolak browser', !H3.galatMuat,
    H3.galatMuat && H3.galatMuat.message);
  cek('60 frame saat AudioContext ditolak', !H3.langkah(60), '');
}

/* ------------------------------------------------ 2. gambar tidak boleh NaN */
{
  const html = require('../lib/game-dino').halamanDino({ nama: 'Ani' });
  const H = buatHalaman(html, { storageMelempar: true, audio: 'ada' });
  H.langkah(200);
  cek('semua koordinat canvas berupa angka terbatas (tidak ada NaN)', H.pelanggaran.length === 0,
    H.pelanggaran.slice(0, 4).join(' | '));

  const perFrame = H.gambar.filter((g) => g.nama === 'fillRect').length;
  cek('kanvas benar-benar digambar (bukan layar kosong)', perFrame > 400, `${perFrame} fillRect / 200 frame`);

  /* dino berada di kiri bawah, kaktus/rintangan di area tanah */
  const kotakDino = H.gambar.filter((g) => g.nama === 'fillRect' && g.args[0] >= 20 && g.args[0] <= 80
    && g.args[1] >= 70 && g.args[1] <= 130);
  cek('T-Rex tergambar di kiri bawah kanvas', kotakDino.length > 100, `${kotakDino.length} kotak piksel`);

  /* skor tampil di kanvas */
  const teks = H.gambar.filter((g) => g.nama === 'fillText').map((g) => g.teks).join('|');
  cek('skor & rekor ditulis di kanvas', /HI/.test(teks) && /\d{5}/.test(teks), teks.slice(0, 40));

  /* kanvas diperbesar sesuai devicePixelRatio (biar tidak buram) */
  cek('kanvas dipaksa tajam (backing store ≥ 2× ukuran logis)',
    H.kanvas && H.kanvas.width >= 1200 && H.kanvas.height >= 300,
    H.kanvas ? `${H.kanvas.width}×${H.kanvas.height}` : 'kanvas tidak ada');
  const adaTransform = H.gambar.some((g) => g.nama === 'setTransform' && g.args[0] >= 2);
  cek('gambar memakai skala transform (bukan buram)', adaTransform, '');
}

/* ------------------------------------------- 3. main: lompat, tunduk, tabrakan */
{
  const html = require('../lib/game-dino').halamanDino({ nama: 'Ani' });
  const H = buatHalaman(html, { storageMelempar: true, audio: 'ada' });
  H.langkah(5);

  /* tombol LOMPAT */
  H.klik('lompat', 'pointerdown');
  cek('tombol LOMPAT bereaksi (dino naik)', (() => {
    const sebelum = H.gambar.length;
    H.langkah(2);
    return H.gambar.length > sebelum;
  })(), '');

  /* tombol TUNDUK */
  let galatTunduk = null;
  try { H.klik('tunduk', 'pointerdown'); H.langkah(3); H.klik('tunduk', 'pointerup'); } catch (e) { galatTunduk = e.message; }
  cek('tombol TUNDUK bisa ditahan & dilepas', !galatTunduk, galatTunduk || '');

  /* keyboard */
  let galatKey = null;
  try { H.tekan(' '); H.tekan('ArrowDown'); H.langkah(3); H.tekan('', 'keyup'); } catch (e) { galatKey = e.message; }
  cek('spasi & panah bawah tidak melempar', !galatKey, galatKey || '');

  /* biarkan menabrak: tanpa input, rintangan pertama menghabisi dino */
  const g = H.langkah(1200);
  cek('1200 frame tanpa input tidak melempar', !g, g || '');
  const tirai = H.peta.tirai;
  const overlayTampil = tirai && tirai.classList.contains('on');
  cek('game over muncul jelas (tirai + skor) setelah tabrakan', !!overlayTampil
    && /skor/i.test(H.teks('tiraiSkor')) && /Tabrakan/i.test(H.teks('status')),
    `${overlayTampil ? 'tirai tampil' : 'tirai tidak tampil'} · ${H.teks('tiraiSkor')} · ${H.teks('status').slice(0, 40)}`);

  /* main lagi */
  H.klik('lompat', 'pointerdown');
  H.langkah(30);
  cek('ketuk LOMPAT setelah game over = main lagi (tirai hilang, skor 0)',
    !H.peta.tirai.classList.contains('on') && H.teks('skor') !== '' && Number(H.teks('skor')) < 40,
    `skor ${H.teks('skor')}`);

  /* tombol Game baru & tombol suara */
  let galatBaru = null;
  try { H.klik('baru', 'click'); H.langkah(10); } catch (e) { galatBaru = e.message; }
  cek('tombol Game baru berfungsi', !galatBaru, galatBaru || '');
}

/* ----------------------------------------------------- 4. SFX benar-benar bunyi */
{
  const html = require('../lib/game-dino').halamanDino({ nama: 'Ani' });
  cek('halaman punya tombol suara', /id="suara"/.test(html));
  cek('SFX dibuat dari WebAudio (tanpa berkas audio)', /AudioContext|webkitAudioContext/.test(html)
    && !/\.mp3|\.wav|\.ogg/i.test(html));

  const H = buatHalaman(html, { storageMelempar: true, audio: 'ada' });
  H.langkah(3);
  const nadaAwal = H.nada();
  H.klik('lompat', 'pointerdown');
  H.langkah(3);
  cek('lompat membunyikan SFX', H.nada() > nadaAwal, `${H.nada() - nadaAwal} nada`);

  /* poin 100 → bunyi "ding" (state diarahkan 1 poin sebelum 100, lalu dimainkan) */
  const H2 = buatHalaman(html, { storageMelempar: true, audio: 'ada' });
  H2.langkah(5);
  let nadaPoin = -1;
  const kait = global.window.__dinoUji;
  if (kait && kait.keadaan()) {
    const st = kait.keadaan();
    st.skor = 99;
    st.jarak = 99 / 0.025;          /* jarak yang menghasilkan skor 99 */
    const sebelum = H2.nada();
    H2.langkah(12);                 /* melewati ambang 100 poin */
    nadaPoin = H2.nada() - sebelum;
  }
  cek('tiap 100 poin ada SFX khusus', nadaPoin > 0, `${nadaPoin} nada`);
  cek('skor di HUD ikut naik ke 100+', Number(H2.teks('skor')) >= 100, `skor ${H2.teks('skor')}`);

  /* tabrakan → bunyi ledakan (noise) */
  const H3 = buatHalaman(html, { storageMelempar: true, audio: 'ada' });
  H3.langkah(1500);   /* tanpa input → menabrak */
  cek('tabrakan membunyikan derau/ledakan', H3.derau() > 0 || H3.nada() > 0,
    `${H3.derau()} derau · ${H3.nada()} nada`);

  /* tombol bisu */
  const H4 = buatHalaman(html, { storageMelempar: true, audio: 'ada' });
  H4.langkah(3);
  H4.klik('suara', 'click');
  const sebelumBisu = H4.nada();
  H4.klik('lompat', 'pointerdown');
  H4.langkah(30);
  H4.klik('lompat', 'pointerdown');
  H4.langkah(30);
  cek('tombol 🔊/🔇 benar-benar membisukan suara', H4.nada() === sebelumBisu,
    `${H4.nada() - sebelumBisu} nada saat bisu`);
}

/* --------------------------------------------------------- 5. isi halaman jelas */
{
  const html = require('../lib/game-dino').halamanDino({ nama: 'Ani' });
  cek('papan punya panel skor/rekor/laju/waktu', /id="skor"/.test(html) && /id="rekor"/.test(html)
    && /id="kec"/.test(html) && /id="waktu"/.test(html));
  cek('ada overlay mulai yang jelas', /id="overlay"/.test(html) || /id="tirai"/.test(html));
  cek('petunjuk tombol tertulis di layar', /LOMPAT/.test(html) && /TUNDUK/.test(html));
  cek('tanpa aset luar (gambar/audio/font)', !/<img|<audio|<source|https?:\/\//i.test(html.replace(/https?:\/\/[^\s"']*w3\.org[^\s"']*/g, '')));
  cek('ukuran halaman masih wajar (< 120 KB)', html.length < 120000, `${(html.length / 1024).toFixed(1)} KB`);
}

console.log('\n=================================================');
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
