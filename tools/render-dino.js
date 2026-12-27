'use strict';
/* ============================================================================
 * RENDER DINO → PNG (alat bantu desain, bukan bagian bot)
 *
 * Menjalankan skrip halaman Dino di Node dengan canvas sungguhan
 * (@napi-rs/canvas) lalu menyimpan beberapa potret layar:
 *   contoh-html/pratinjau-dino-1-siang.png   — beberapa frame awal (siang)
 *   contoh-html/pratinjau-dino-2-lompat.png  — saat melompat (dulu tak terlihat!)
 *   contoh-html/pratinjau-dino-3-malam.png   — mode malam
 *   contoh-html/pratinjau-dino-4-over.png    — setelah tabrakan
 *
 * Jalankan: node tools/render-dino.js
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
process.chdir(path.join(__dirname, '..'));

const html = require('../lib/game-dino').halamanDino({ nama: 'Ani' });
const skrip = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');

const KANVAS = createCanvas(1200, 300);
const ctx = KANVAS.getContext('2d');

/* ------------------------------- DOM tiruan ------------------------------- */
const pendengar = {};
const docPendengar = {};
let antre = [];
const kelas = {};

const buatEl = (id) => {
  const el = {
    id, textContent: '', innerHTML: '', width: 1200, height: 300, onclick: null,
    style: {}, dataset: {},
    classList: {
      add: (c) => { (kelas[id] = kelas[id] || new Set()).add(c); },
      remove: (c) => { if (kelas[id]) kelas[id].delete(c); },
      contains: (c) => !!(kelas[id] && kelas[id].has(c)),
      toggle: (c, on) => { if (on === false) (kelas[id] || new Set()).delete(c); else (kelas[id] = kelas[id] || new Set()).add(c); },
    },
    addEventListener: (t, f) => { (pendengar[id] = pendengar[id] || {})[t] = f; },
    removeEventListener() {},
    getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 600, height: 150 }),
    setAttribute() {}, getAttribute: () => null, appendChild(n) { return n; }, focus() {}, blur() {},
    querySelector: () => null, querySelectorAll: () => [], children: [], childNodes: [],
  };
  return el;
};

const peta = {};
global.document = {
  getElementById: (id) => (peta[id] = peta[id] || buatEl(id)),
  createElement: () => buatEl('x'),
  addEventListener: (t, f) => { docPendengar[t] = f; },
  querySelector: () => null, querySelectorAll: () => [], body: buatEl('body'), hidden: false,
};
global.window = {
  devicePixelRatio: 2,
  localStorage: { getItem: () => null, setItem: () => {} },
  addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
  requestAnimationFrame: (f) => { antre.push(f); return antre.length; },
  AudioContext: undefined,
};
global.requestAnimationFrame = global.window.requestAnimationFrame;
global.cancelAnimationFrame = () => { antre = []; };
global.setTimeout = (f) => { try { f(); } catch (e) { throw e; } return 0; };
global.clearTimeout = () => {};
global.setInterval = () => 0;
global.clearInterval = () => {};
global.navigator = { vibrate() {} };

(0, eval)(skrip);

function frame(n) {
  for (let i = 0; i < n; i++) {
    const f = antre.shift();
    if (!f) break;
    f(i * 16.7);
  }
}

function simpan(nama) {
  const berkas = path.join(process.cwd(), 'contoh-html', 'pratinjau-' + nama);
  fs.writeFileSync(berkas, KANVAS.toBuffer('image/png'));
  return `contoh-html/pratinjau-${nama} (${Math.round(fs.statSync(berkas).size / 1024)} KB)`;
}

const kait = global.window.__dinoUji;
frame(40);
console.log('✅', simpan('dino-1-siang.png'));

/* lompat lalu ambil potret saat badan masih di udara */
kait.lompat();
frame(10);
console.log('✅', simpan('dino-2-lompat.png'));

/* paksa mode malam */
const st = kait.keadaan();
st.skor = 705;
st.jarak = 705 / 0.025;
frame(6);
console.log('✅', simpan('dino-3-malam.png'));

/* kembali siang, biarkan menabrak */
st.skor = 0; st.jarak = 0;
frame(400);
console.log('✅', simpan('dino-4-over.png'));
