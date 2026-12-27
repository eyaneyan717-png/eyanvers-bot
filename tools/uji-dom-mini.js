'use strict';
/* ============================================================================
 * UJI DOM HTML MINI — halaman dijalankan tanpa browser (stub DOM + canvas).
 * Tujuan: menangkap error runtime yang tidak terlihat dari uji teks, mis.
 * variabel salah nama (`LEBAR is not defined`), tombol yang memanggil fungsi
 * tidak ada, atau loop gambar yang melempar.
 *
 * Tiap halaman: (1) harus MUAT tanpa error, (2) semua tombol utama diklik dan
 * tidak boleh melempar, (3) 120 frame animasi berjalan tanpa error.
 *
 * Jalankan: node tools/uji-dom-mini.js
 * ========================================================================== */
const path = require('path');

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

function jalankanHalaman(nama, html, tombol) {
  const skrip = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  const pendengar = {};
  let antre = [];

  const ctx = new Proxy({}, {
    get: (t, k) => {
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (k === 'canvas') return {};
      if (k === 'measureText') return () => ({ width: 10 });
      return () => {};
    },
    set: () => true,
  });

  const buatEl = (id) => {
    const e = {
      id, style: { setProperty() {}, removeProperty() {} }, textContent: '', innerHTML: '', value: '55',
      children: [], className: '', dataset: {}, childNodes: [],
      classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); }, toggle(c) { this._s.has(c) ? this._s.delete(c) : this._s.add(c); } },
      addEventListener: (t, f) => { (pendengar[id] = pendengar[id] || {})[t] = f; },
      removeEventListener: () => {},
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 360, height: 210 }),
      getContext: () => ctx, width: 360, height: 210,
      childNodes: [],
      get firstChild() { return this.childNodes[0] || null; },
      get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; },
      insertBefore(n) { this.childNodes.unshift(n); this.children = this.childNodes; return n; },
      removeChild(n) { const i = this.childNodes.indexOf(n); if (i >= 0) this.childNodes.splice(i, 1); this.children = this.childNodes; return n; },
      appendChild(n) { this.childNodes.push(n); this.children = this.childNodes; return n; },
      querySelector() { return null; },
      querySelectorAll() { return []; }, setAttribute() {}, getAttribute() { return null; },
      focus() {}, blur() {}, onclick: null, parentNode: null,
    };
    e.parentNode = e;
    return e;
  };

  const peta = {};
  const simpanan = {};
  global.document = {
    getElementById: (id) => { if (!peta[id]) peta[id] = buatEl(id); return peta[id]; },
    createElement: () => buatEl('baru'),
    addEventListener: (t, f) => { (pendengar.__doc = pendengar.__doc || {})[t] = f; },
    querySelector: () => buatEl('q'), querySelectorAll: () => [], body: buatEl('body'),
  };
  global.window = {
    localStorage: { getItem: (k) => (k in simpanan ? simpanan[k] : '0'), setItem: (k, v) => { simpanan[k] = String(v); } },
    addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (f) => { antre.push(f); return antre.length; },
  };
  global.requestAnimationFrame = (f) => { antre.push(f); return antre.length; };
  global.cancelAnimationFrame = () => { antre = []; };
  global.setTimeout = (f) => { try { f(); } catch (e) { throw e; } return 0; };
  global.setInterval = () => 0;
  global.clearInterval = () => {};
  global.navigator = { vibrate() {} };

  let galat = null;
  try { (0, eval)(skrip); } catch (e) { galat = e; }
  cek(`${nama}: halaman muat tanpa error`, !galat, galat && galat.message);

  let galatKlik = null;
  for (const id of tombol) {
    const el = peta[id];
    if (!el) { galatKlik = `tombol #${id} tidak ada`; break; }
    try {
      if (el.onclick) el.onclick({ preventDefault() {} });
      const p = pendengar[id];
      if (p && p.pointerdown) p.pointerdown({ preventDefault() {}, clientX: 100, clientY: 100 });
      if (p && p.pointerup) p.pointerup({ preventDefault() {}, clientX: 100, clientY: 100 });
    } catch (e) { galatKlik = `#${id}: ${e.message}`; break; }
  }
  cek(`${nama}: ${tombol.length} tombol utama bisa diklik`, !galatKlik, galatKlik || '');

  let galatFrame = null;
  for (let i = 0; i < 120; i++) {
    const f = antre.shift();
    if (!f) break;
    try { f(i * 16); } catch (e) { galatFrame = `frame ${i}: ${e.message}`; break; }
  }
  cek(`${nama}: 120 frame animasi berjalan`, !galatFrame, galatFrame || '');
  return peta;
}

/* ------------------------------- halaman -------------------------------- */
const daftar = [
  ['ular', () => require('../lib/game-ular').halamanUlar({ nama: 'Ani' }), ['lempar', 'baru']],
  ['ludo', () => require('../lib/game-ludo').halamanLudo({ nama: 'Ani' }), ['lempar', 'baru']],
  ['tetris', () => require('../lib/game-tetris').halamanTetris({ nama: 'Ani' }), ['kiri', 'kanan', 'putar', 'jatuh', 'lunak', 'tahan', 'jeda', 'baru']],
  ['dino', () => require('../lib/game-dino').halamanDino({ nama: 'Ani' }), ['lompat', 'tunduk', 'baru']],
  ['biliar', () => require('../lib/game-biliar').halamanBiliar({ nama: 'Ani' }), ['tembak', 'baru']],
  ['monopoli', () => require('../lib/game-monopoli').halamanMonopoli({ nama: 'Ani' }), ['lempar', 'beli', 'lewat', 'baru']],
];

for (const [nama, buat, tombol] of daftar) {
  try {
    const html = buat();
    if (!html || html.length < 3000) { cek(`${nama}: halaman terbentuk`, false, 'html kosong'); continue; }
    jalankanHalaman(nama, html, tombol);
  } catch (e) {
    cek(`${nama}: halaman terbentuk`, false, e.message);
  }
}

console.log(`\n=================================================`);
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
