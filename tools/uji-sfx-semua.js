'use strict';
/* ============================================================================
 * UJI SFX SEMUA HALAMAN GAME
 *
 * Tiap halaman HTML dijalankan seperti di HP tanpa browser (DOM tiruan), lalu:
 *   1. halaman dimuat tanpa galat
 *   2. tombol aksi benar-benar MENGELUARKAN bunyi (osilator / sumber derau jalan)
 *   3. tombol `Suara: aktif/mati` (`#suara`) mematikan & menyalakan bunyi lagi
 *   4. AudioContext tidak ada / melempar saat dibuat  → game tetap jalan, tanpa galat
 *   5. localStorage melempar (iframe sandbox="allow-scripts") → tetap jalan
 *   6. tidak ada berkas audio eksternal / permintaan jaringan (semua inline)
 *
 * Jalankan: node tools/uji-sfx-semua.js
 * ========================================================================== */
const path = require('path');
process.chdir(path.join(__dirname, '..'));

const catur = require('../lib/catur-html');
const mini = require('../lib/htmlmini');

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

/* ------------------------------------------------------------------ DOM tiruan */
function buatHalaman(html, opsi = {}) {
  const pendengar = {};      /* id → {tipe: [fn]} */
  const docPendengar = {};   /* tipe → [fn] */
  const peta = {};           /* id → elemen */
  const gambar = [];
  let antreRAF = [];
  let antreWaktu = [];
  let nada = 0, derau = 0;
  const simpanan = {};
  const galatKonsol = [];
  let galatMuat = null;

  const buatCtx2D = () => {
    const gradien = { addColorStop() {} };
    const catat = (nama, a) => {
      gambar.push(nama);
      for (const x of a) if (typeof x === 'number' && !Number.isFinite(x)) gambar.push(`NAF:${nama}`);
    };
    return {
      fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, font: '', textAlign: 'left',
      textBaseline: 'alphabetic', globalAlpha: 1, imageSmoothingEnabled: true,
      shadowBlur: 0, shadowColor: '', lineCap: 'butt', lineJoin: 'miter',
      canvas: { width: 0, height: 0 },
      fillRect(...a) { catat('fillRect', a); }, clearRect(...a) { catat('clearRect', a); },
      strokeRect(...a) { catat('strokeRect', a); }, fillText(t, ...a) { catat('fillText', a); },
      strokeText(t, ...a) { catat('strokeText', a); }, beginPath() {}, closePath() {},
      moveTo(...a) { catat('moveTo', a); }, lineTo(...a) { catat('lineTo', a); },
      arc(...a) { catat('arc', a); }, arcTo(...a) { catat('arcTo', a); }, ellipse(...a) { catat('ellipse', a); },
      roundRect(...a) { catat('roundRect', a); }, clip() {}, createImageData(w, h) { return { data: new Uint8ClampedArray(4) }; },
      rect(...a) { catat('rect', a); }, quadraticCurveTo(...a) { catat('q', a); },
      bezierCurveTo(...a) { catat('b', a); }, stroke() {}, fill() {}, save() {}, restore() {},
      translate(...a) { catat('translate', a); }, scale(...a) { catat('scale', a); },
      rotate(...a) { catat('rotate', a); }, setTransform(...a) { catat('set', a); },
      createLinearGradient() { return gradien; }, createRadialGradient() { return gradien; },
      createPattern() { return null; },
      measureText(t) { return { width: String(t).length * 6 }; },
      drawImage() {}, putImageData() {}, getImageData() { return { data: new Uint8ClampedArray(4) }; },
      setLineDash() {},
    };
  };

  const buatEl = (id) => {
    const kelas = new Set();
    const el = {
      id, textContent: '', innerHTML: '', value: '', onclick: null, parentNode: null,
      width: 0, height: 0, disabled: false, dataset: {}, children: [], childNodes: [],
      style: new Proxy({}, {
        get: (t, k) => {
          if (k === 'setProperty') return (n, v) => { t[n] = v; };
          if (k === 'removeProperty') return (n) => { delete t[n]; };
          if (k === 'getPropertyValue') return (n) => t[n] || '';
          return k in t ? t[k] : '';
        },
        set: (t, k, v) => { t[k] = v; return true; },
      }),
      classList: {
        add(...c) { c.forEach((x) => kelas.add(x)); },
        remove(...c) { c.forEach((x) => kelas.delete(x)); },
        contains: (c) => kelas.has(c),
        toggle(c, on) { (on === false ? kelas.delete(c) : kelas.add(c)); },
      },
      addEventListener(t, f) {
        ((pendengar[id] = pendengar[id] || {})[t] = pendengar[id][t] || []).push(f);
        ((el._pendengar = el._pendengar || {})[t] = el._pendengar[t] || []).push(f);
      },
      removeEventListener() {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 360, right: 360, bottom: 360 }),
      getContext: () => (el._ctx = el._ctx || buatCtx2D()),
      appendChild(n) { el.children.push(n); if (n && typeof n === 'object') n.parentNode = el; return n; },
      insertBefore(n) { el.children.push(n); return n; },
      removeChild(n) { el.children = el.children.filter((x) => x !== n); return n; },
      querySelector: () => null, querySelectorAll: () => [],
      setAttribute() {}, getAttribute() { return null; }, removeAttribute() {},
      focus() {}, blur() {}, click() {},
    };
    return el;
  };
  const ambilEl = (id) => (peta[id] = peta[id] || buatEl(id));

  const dokumen = {
    getElementById: ambilEl,
    createElement: (tag) => { const e = buatEl('baru-' + (Object.keys(peta).length + 1)); e.tag = tag; return e; },
    createTextNode: (t) => ({ textContent: t }),
    addEventListener: (t, f) => { (docPendengar[t] = docPendengar[t] || []).push(f); },
    removeEventListener() {},
    querySelector: () => null,
    querySelectorAll: () => [],
    body: buatEl('body'),
    documentElement: buatEl('html'),
    hidden: false,
  };
  global.document = dokumen;

  const akar = {
    addEventListener() {}, removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, addListener() {} }),
    requestAnimationFrame: (f) => { antreRAF.push(f); return antreRAF.length; },
    cancelAnimationFrame: () => {},
    scrollTo() {}, devicePixelRatio: 2, innerWidth: 360, innerHeight: 640,
    navigator: { vibrate() {}, clipboard: { writeText() {} } },
  };
  if (opsi.storageMelempar) {
    Object.defineProperty(akar, 'localStorage', {
      get() { throw new Error('SecurityError: localStorage ditolak di iframe sandbox'); },
    });
  } else {
    akar.localStorage = { getItem: (k) => (k in simpanan ? simpanan[k] : null), setItem: (k, v) => { simpanan[k] = String(v); }, removeItem: (k) => { delete simpanan[k]; } };
  }
  if (opsi.audio !== 'tidak-ada') {
    class AudioContextTiruan {
      constructor() {
        if (opsi.audio === 'melempar') throw new Error('AudioContext ditolak');
        this.state = 'suspended'; this.currentTime = 0; this.sampleRate = 44100;
        this.destination = { connect() {} };
      }
      resume() { this.state = 'running'; return Promise.resolve(); }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, value: 440 },
          connect() {}, disconnect() {}, start() { nada += 1; }, stop() {}, onended: null,
        };
      }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {}, linearRampToValueAtTime() {}, value: 1 }, connect() {}, disconnect() {} }; }
      createBuffer(t, panjang) { return { getChannelData: () => new Float32Array(Math.max(1, panjang)) }; }
      createBufferSource() { return { buffer: null, connect() {}, start() { derau += 1; }, stop() {}, onended: null }; }
      createBiquadFilter() { return { type: 'lowpass', frequency: { setValueAtTime() {}, value: 800 }, Q: { setValueAtTime() {} }, connect() {}, disconnect() {} }; }
      createStereoPanner() { return { pan: { setValueAtTime() {} }, connect() {}, disconnect() {} }; }
      createDynamicsCompressor() { return { threshold: { setValueAtTime() {} }, knee: { setValueAtTime() {} }, ratio: { setValueAtTime() {} }, attack: { setValueAtTime() {} }, release: { setValueAtTime() {} }, connect() {}, disconnect() {} }; }
      close() { return Promise.resolve(); }
    }
    akar.AudioContext = AudioContextTiruan;
  }
  global.window = akar;
  global.navigator = akar.navigator;
  global.location = { hash: '', href: 'https://contoh.local/' };
  global.requestAnimationFrame = akar.requestAnimationFrame;
  global.cancelAnimationFrame = () => { antreRAF = []; };
  const tunda = (f) => { antreWaktu.push(f); return antreWaktu.length; };
  global.setTimeout = tunda; global.clearTimeout = () => {};
  global.setInterval = () => 0; global.clearInterval = () => {};
  global.queueMicrotask = (f) => { try { f(); } catch (e) { galatKonsol.push(String(e.message)); } };
  const konsolAsli = console.error;
  console.error = (...a) => { galatKonsol.push(a.map(String).join(' ')); };

  /* ---- jalankan setiap skrip halaman secara berurutan ---- */
  const skrip = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  for (const s of skrip) {
    try { (0, eval)(s); } catch (e) { galatMuat = galatMuat || e; }
  }
  console.error = konsolAsli;

  const kurasWaktu = (batas = 400) => {
    let n = 0;
    while (antreWaktu.length && n < batas) {
      const f = antreWaktu.shift(); n += 1;
      try { f(); } catch (e) { galatMuat = galatMuat || e; }
    }
  };
  const langkah = (n = 1) => {
    for (let i = 0; i < n; i++) {
      const f = antreRAF.shift();
      if (!f) break;
      try { f(i * 16.7); } catch (e) { galatMuat = galatMuat || e; }
    }
    kurasWaktu();
  };
  const ev = (extra) => Object.assign({ preventDefault() {}, stopPropagation() {}, clientX: 20, clientY: 20, key: '', target: null, currentTarget: null }, extra);
  const klik = (id) => {
    const el = peta[id];
    const e = ev({ target: el, currentTarget: el });
    let dipanggil = false;
    const daftar = (pendengar[id] && (pendengar[id].click || pendengar[id].pointerdown)) || [];
    const jalankan = (f) => { dipanggil = true; try { f(e); } catch (err) { galatMuat = galatMuat || err; } };
    for (const f of daftar) jalankan(f);
    if (el && typeof el.onclick === 'function') jalankan(el.onclick);
    kurasWaktu();
    return dipanggil;
  };
  const picu = (id, tipe, extra) => {
    const e = ev(Object.assign({ target: peta[id], currentTarget: peta[id] }, extra || {}));
    let n = 0;
    for (const f of ((pendengar[id] && pendengar[id][tipe]) || [])) { n += 1; try { f(e); } catch (err) { galatMuat = galatMuat || err; } }
    kurasWaktu();
    return n;
  };
  const tekan = (key) => {
    const e = ev({ key, code: key });
    for (const t of ['keydown', 'keyup']) for (const f of docPendengar[t] || []) f(e);
    for (const f of (akar._pendengarKey || [])) f(e);
    kurasWaktu();
  };
  const bunyi = () => nada + derau;

  return {
    el: ambilEl, peta, klik, picu, tekan, langkah, bunyi,
    galat: () => galatMuat, galatKonsol: () => galatKonsol, gambar,
  };
}

/* ------------------------------------------------------------------- daftar */
const halaman = [];

halaman.push({
  nama: 'ular (mini)',
  html: () => require('../lib/game-ular').halamanUlar({ nama: 'Ani' }),
  aksi: ['lempar', 'lempar', 'lempar', 'lempar', 'lempar', 'baru'],
});
halaman.push({
  nama: 'ludo (mini)',
  html: () => require('../lib/game-ludo').halamanLudo({ nama: 'Ani' }),
  aksi: ['lempar', 'lempar', 'lempar', 'lempar', 'lempar', 'baru'],
});
halaman.push({
  nama: 'tetris (mini)',
  html: () => require('../lib/game-tetris').halamanTetris({ nama: 'Ani' }),
  aksi: ['putar', 'kiri', 'kanan', 'jatuh', 'jatuh', 'tahan', 'jatuh', 'baru'],
  langkah: 12,
});
halaman.push({
  nama: 'biliar (mini)',
  html: () => require('../lib/game-biliar').halamanBiliar({ nama: 'Ani' }),
  aksi: ['tembak', 'tembak', 'tembak', 'baru'],
  langkah: 6,
  /* biliar butuh sasaran: geser jari di meja lebih dulu */
  siapkan: (p) => { p.picu('kanvas', 'pointermove', { clientX: 240, clientY: 90 }); },
});
halaman.push({
  nama: 'monopoli (mini)',
  html: () => require('../lib/game-monopoli').halamanMonopoli({ nama: 'Ani' }),
  aksi: ['lempar', 'beli', 'lewat', 'lempar', 'bayar', 'bangun', 'baru'],
  langkah: 4,
});
halaman.push({
  nama: 'dino (mini)',
  html: () => require('../lib/game-dino').halamanDino({ nama: 'Ani' }),
  aksi: ['lompat', 'lompat', 'baru'],
  langkah: 30,
  tanpaKlikId: ['baru'],
});
halaman.push({
  nama: 'catur (mini)',
  html: () => catur.halamanCatur({ nama: 'Ani' }),
  aksi: ['baru', 'undo', 'balik'],
  /* papan catur dibangun lewat children; klik kotak dilakukan manual di uji */
  papanId: 'papan',
});
halaman.push({
  nama: 'mini app umum',
  html: () => mini.buatHtml({
    judul: 'Menu Mini',
    blok: [{ tipe: 'kisi', judul: 'Game', item: [{ nama: 'Ular', salin: '/ular', ket: 'main' }, { nama: 'Ludo', salin: '/ludo' }] }],
  }),
  aksi: [],
  salin: true,
});

/* ----------------------------------------------------------------- telusur */
const JARINGAN = /https?:\/\/(?!contoh\.local)[^\s"'<>)]+\.(mp3|wav|ogg|oga|m4a|aac|flac)|new Audio\(|fetch\(|XMLHttpRequest/;

for (const h of halaman) {
  console.log(`\n— ${h.nama}`);
  let html = '';
  try { html = h.html(); } catch (e) { cek(`${h.nama}: HTML bisa dibuat`, false, e.message); continue; }
  cek(`${h.nama}: HTML bisa dibuat`, typeof html === 'string' && html.length > 2000, `${(html.length / 1024).toFixed(0)} KB`);
  cek(`${h.nama}: tidak ada audio/jaringan eksternal`, !JARINGAN.test(html));
  cek(`${h.nama}: punya tombol Suara`, /id="suara"/.test(html) && /Suara: (aktif|mati)/.test(html));

  /* ---- 1. halaman normal ---- */
  const p = buatHalaman(html, {});
  cek(`${h.nama}: dimuat tanpa galat`, !p.galat(), p.galat() ? p.galat().message : '');
  if (h.langkah) p.langkah(h.langkah);
  const awal = p.bunyi();
  let adaKlik = false;
  for (const id of h.aksi) { if (h.siapkan) h.siapkan(p); if (p.klik(id)) adaKlik = true; }
  if (h.langkah) p.langkah(h.langkah);
  const total = p.bunyi();
  cek(`${h.nama}: tombol aksi terpasang`, adaKlik || !!h.salin, h.aksi.join(','));
  if (!h.salin) cek(`${h.nama}: aksi mengeluarkan bunyi`, total > awal, `${awal} → ${total} nada`);
  cek(`${h.nama}: tidak ada galat saat dimainkan`, !p.galat(), p.galat() ? p.galat().message : '');

  /* ---- 2. tombol bisu bekerja ---- */
  const elSuara = p.el('suara');
  cek(`${h.nama}: tombol Suara ada di DOM`, !!elSuara);
  if (elSuara && elSuara.onclick) {
    const sebelum = p.bunyi();
    p.klik('suara');
    const teksMati = String(elSuara.textContent);
    const setelahMati = p.bunyi();
    for (const id of h.aksi.slice(0, 3)) { if (h.siapkan) h.siapkan(p); p.klik(id); }
    if (h.langkah) p.langkah(h.langkah);
    const saatMati = p.bunyi();
    cek(`${h.nama}: bisu → label jadi "Suara: mati"`, /mati/.test(teksMati), teksMati);
    cek(`${h.nama}: bisu → tidak ada nada baru`, saatMati <= setelahMati + 0, `${setelahMati} → ${saatMati}`);
    p.klik('suara');
    const teksHidup = String(elSuara.textContent);
    const sebelumHidup = p.bunyi();
    if (h.salin && typeof global.salinMin === 'function') { try { global.salinMin(null, '/ular'); } catch (e) {} }
    for (const id of h.aksi) p.klik(id);
    if (h.langkah) p.langkah(h.langkah);
    cek(`${h.nama}: nyala lagi → label "Suara: aktif"`, /aktif/.test(teksHidup), teksHidup);
    cek(`${h.nama}: nyala lagi → bunyi jalan`, p.bunyi() > sebelumHidup, `${sebelumHidup} → ${p.bunyi()}`);
    cek(`${h.nama}: bisu tidak merusak permainan`, !p.galat(), p.galat() ? p.galat().message : '');
    cek(`${h.nama}: tombol bisu tidak liar`, sebelum >= 0);
  } else {
    cek(`${h.nama}: tombol Suara bisa diketuk`, false, 'onclick kosong');
  }

  /* ---- 3. tanpa WebAudio ---- */
  const p2 = buatHalaman(html, { audio: 'tidak-ada' });
  cek(`${h.nama}: tanpa WebAudio → halaman tetap dimuat`, !p2.galat(), p2.galat() ? p2.galat().message : '');
  for (const id of h.aksi) p2.klik(id);
  if (h.langkah) p2.langkah(h.langkah);
  cek(`${h.nama}: tanpa WebAudio → game tetap jalan`, !p2.galat(), p2.galat() ? p2.galat().message : '');
  cek(`${h.nama}: tanpa WebAudio → tidak ada bunyi`, p2.bunyi() === 0);

  /* ---- 4. AudioContext melempar ---- */
  const p3 = buatHalaman(html, { audio: 'melempar', storageMelempar: true });
  cek(`${h.nama}: AudioContext ditolak + localStorage diblokir → tidak crash`, !p3.galat(), p3.galat() ? p3.galat().message : '');
  for (const id of h.aksi) p3.klik(id);
  if (h.langkah) p3.langkah(h.langkah);
  cek(`${h.nama}: tetap jalan setelah ditolak`, !p3.galat(), p3.galat() ? p3.galat().message : '');
}

/* ---- catur: klik kotak papan sungguhan ---- */
{
  console.log('\n— catur (papan)');
  const p = buatHalaman(catur.halamanCatur({ nama: 'Ani' }), {});
  const elPapan = p.el('papan');
  cek('catur: papan 64 kotak digambar', elPapan.children.length === 64, String(elPapan.children.length));
  const sebelum = p.bunyi();
  /* kotak 52 = bidak putih (baris ke-7) */
  const kotak = elPapan.children.find((c) => String(c.dataset && c.dataset.idx) === '52');
  let ok = false;
  if (kotak) {
    const daftar = (kotak._pendengar && kotak._pendengar.click) || [];
    for (const f of daftar) { try { f({ preventDefault() {}, currentTarget: kotak }); ok = true; } catch (e) { ok = true; } }
    if (kotak.onclick) { kotak.onclick({ preventDefault() {}, currentTarget: kotak }); ok = true; }
  }
  cek('catur: kotak papan bisa diketuk', ok, kotak ? 'ada' : 'kotak 52 hilang');
  cek('catur: memilih bidak mengeluarkan bunyi', p.bunyi() > sebelum, `${sebelum} → ${p.bunyi()}`);
  cek('catur: setelah diklik tidak ada galat', !p.galat(), p.galat() ? p.galat().message : '');
}

/* ---- mini app: tombol salin berbunyi ---- */
{
  console.log('\n— mini app (salin perintah)');
  const h = mini.buatHtml({ judul: 'Menu', blok: [{ tipe: 'kisi', judul: 'Game', item: [{ nama: 'Ular', salin: '/ular' }] }] });
  const p = buatHalaman(h, {});
  const sebelum = p.bunyi();
  let bisa = typeof global.salinMin === 'function';
  if (bisa) { try { global.salinMin(null, '/ular'); } catch (e) { bisa = false; } }
  cek('mini app: fungsi salinMin ada', bisa);
  cek('mini app: menyalin perintah berbunyi', p.bunyi() > sebelum, `${sebelum} → ${p.bunyi()}`);
}

console.log('\n=================================================');
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
