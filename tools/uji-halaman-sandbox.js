'use strict';
/* ============================================================================
 * UJI "SANDBOX" SEMUA HALAMAN HTML MINI
 *
 * Meniru PERSIS preview di WhatsApp/Arena: iframe `sandbox="allow-scripts"`
 * (origin opaque) + kanvas 2D sungguhan (@napi-rs/canvas). Di kondisi itu:
 *   • `window.localStorage` MELEMPAR SecurityError saat disentuh
 *   • tidak ada jaringan, tidak ada aset luar
 *
 * Yang diperiksa tiap halaman:
 *   1. muat tanpa error
 *   2. benar-benar MENGGAMBAR (jumlah fillRect/fill/arc > 0) → tidak layar kosong
 *   3. tidak ada koordinat NaN
 *   4. 120 frame animasi tanpa error
 *   5. menu/tab (Papan · Statistik · Cara · Ulang · Getar · Salin) ada & jelas
 *
 * Jalankan: node tools/uji-halaman-sandbox.js
 * ========================================================================== */
const path = require('path');
const { createCanvas } = require('@napi-rs/canvas');
process.chdir(path.join(__dirname, '..'));

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

function jalankan(html, opsi = {}) {
  const kanvas = createCanvas(opsi.w || 900, opsi.h || 700);
  const ctxAsli = kanvas.getContext('2d');
  const hitung = { gambar: 0, nan: 0, teks: 0 };
  /* bungkus semua metode gambar supaya bisa dihitung & divalidasi */
  const ctx = new Proxy(ctxAsli, {
    get(t, k) {
      const v = t[k];
      if (typeof v === 'function') {
        return (...a) => {
          if (/^(fill|stroke|fillRect|strokeRect|fillText|strokeText|drawImage|arc|ellipse|rect|lineTo|moveTo|setTransform|translate|scale)$/.test(k)) {
            for (const x of a) if (typeof x === 'number' && !Number.isFinite(x)) hitung.nan += 1;
          }
          if (k === 'fillRect' || k === 'fill' || k === 'arc' || k === 'fillText' || k === 'stroke') hitung.gambar += 1;
          if (k === 'fillText') hitung.teks += 1;
          return v.apply(t, a);
        };
      }
      return v;
    },
    set(t, k, v) { t[k] = v; return true; },
  });

  const pendengar = {}; const docPendengar = {}; let antre = [];
  const peta = {};
  const buatEl = (id) => ({
    id, textContent: '', innerHTML: '', value: '55', width: 900, height: 700, onclick: null,
    style: new Proxy({}, {
      get: (t, k) => (k === 'setProperty' ? (n, v) => { t[n] = v; }
        : k === 'removeProperty' ? (n) => { delete t[n]; }
          : k === 'getPropertyValue' ? (n) => t[n] || ''
            : (k in t ? t[k] : '')),
      set: (t, k, v) => { t[k] = v; return true; },
    }),
    dataset: {},
    classList: { _s: new Set(), add(c) { this._s.add(c); }, remove(c) { this._s.delete(c); }, contains(c) { return this._s.has(c); }, toggle(c, on) { on === false ? this._s.delete(c) : this._s.add(c); } },
    addEventListener: (t, f) => { (pendengar[id] = pendengar[id] || {})[t] = f; },
    removeEventListener() {}, getContext: () => ctx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 340, height: 300 }),
    setAttribute() {}, getAttribute: () => null, appendChild: (n) => n, insertBefore: (n) => n, removeChild: (n) => n,
    querySelector: () => null, querySelectorAll: () => [], focus() {}, blur() {}, click() {},
    children: [], childNodes: [], parentNode: null,
  });

  global.document = {
    getElementById: (id) => (peta[id] = peta[id] || buatEl(id)),
    createElement: () => buatEl('x'),
    addEventListener: (t, f) => { docPendengar[t] = f; },
    querySelector: () => null, querySelectorAll: () => [], body: buatEl('body'), hidden: false,
  };
  const akar = {
    devicePixelRatio: 2,
    addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: (f) => { antre.push(f); return antre.length; },
    scrollTo() {}, localStorage: undefined,
  };
  Object.defineProperty(akar, 'localStorage', {
    get() { throw new Error('SecurityError (iframe sandbox): localStorage tidak boleh diakses'); },
  });
  global.window = akar;
  global.requestAnimationFrame = akar.requestAnimationFrame;
  global.cancelAnimationFrame = () => { antre = []; };
  global.setTimeout = (f) => { try { f(); } catch (e) { throw e; } return 0; };
  global.clearTimeout = () => {};
  global.setInterval = () => 0;
  global.clearInterval = () => {};
  global.navigator = { vibrate() {} };
  global.location = { hash: '' };
  global.performance = { now: () => Date.now() };

  const skrip = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  let galat = null;
  try { (0, eval)(skrip); } catch (e) { galat = e; }
  let galatFrame = null;
  for (let i = 0; i < 120; i++) {
    const f = antre.shift();
    if (!f) break;
    try { f(i * 16.7); } catch (e) { galatFrame = `frame ${i}: ${e.message}`; break; }
  }
  /* halaman non-kanvas membangun DOM — hitung elemen yang benar-benar terisi */
  const domTerisi = Object.values(peta).filter((el) => {
    const isi = String(el.innerHTML || '') + String(el.textContent || '');
    return isi.trim().length > 0 || (el.childNodes && el.childNodes.length > 0);
  }).length;
  return { galat, galatFrame, hitung, domTerisi, sisa: antre.length };
}

const halaman = [
  ['ular', () => require('../lib/game-ular').halamanUlar({ nama: 'Ani' })],
  ['ludo', () => require('../lib/game-ludo').halamanLudo({ nama: 'Ani' })],
  ['tetris', () => require('../lib/game-tetris').halamanTetris({ nama: 'Ani' })],
  ['dino', () => require('../lib/game-dino').halamanDino({ nama: 'Ani' })],
  ['biliar', () => require('../lib/game-biliar').halamanBiliar({ nama: 'Ani' })],
  ['monopoli', () => require('../lib/game-monopoli').halamanMonopoli({ nama: 'Ani' })],
];

console.log('\n=== MUAT DI IFRAME SANDBOX (localStorage melempar) ===');
for (const [nama, buat] of halaman) {
  let html = '';
  try { html = buat(); } catch (e) { cek(`${nama}: halaman terbentuk`, false, e.message); continue; }
  const r = jalankan(html);
  cek(`${nama}: muat tanpa error`, !r.galat, r.galat && r.galat.message);
  cek(`${nama}: 120 frame tanpa error`, !r.galatFrame, r.galatFrame || '');
  const pakaiKanvas = /<canvas/i.test(html);
  cek(`${nama}: benar-benar tampil (${pakaiKanvas ? 'kanvas tergambar' : 'papan DOM terisi'})`,
    pakaiKanvas ? r.hitung.gambar > 0 : r.domTerisi > 0,
    pakaiKanvas ? `${r.hitung.gambar} gambar · ${r.hitung.nan} NaN` : `${r.domTerisi} elemen terisi`);
  cek(`${nama}: tidak ada koordinat NaN`, r.hitung.nan === 0, String(r.hitung.nan));
}

console.log('\n=== MENU/TAB HALAMAN (kejelasan) ===');
for (const [nama, buat] of halaman) {
  const html = buat();
  const tab = (html.match(/class="airi-chip[^"]*"[^>]*>([^<]+)</g) || []).map((x) => x.replace(/.*>/, '').trim());
  cek(`${nama}: menu Papan/Statistik/Cara main tampil`, /airi-nav/.test(html)
    && /Papan/.test(html) && /Statistik/.test(html) && /Cara main/.test(html), tab.join(' · '));
  cek(`${nama}: aksi cepat (Ulang/Getar/Salin) dipisah rapi`, /airi-tombol/.test(html)
    && /Ulang/.test(html) && /Getar/.test(html) && /Salin/.test(html), tab.slice(3).join(' · '));
  cek(`${nama}: tema terang (color-scheme light + kertas)`,
    /color-scheme" content="light"/.test(html) && /--kertas:#f7f6f3/.test(html), '');
}

console.log('\n=================================================');
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
