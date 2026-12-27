'use strict';
/* ============================================================================
 * ARCADE SHELL — kerangka halaman untuk game HTML mini di dalam WhatsApp.
 *
 * Dipakai oleh game yang dihidupkan kembali setelah dipensiunkan
 * (ular tangga, ludo, tetris, dino) — sama seperti `lib/catur-html.js`
 * untuk catur. Tujuannya satu: owner bilang *"game lama kenapa dihapus,
 * bukan disempurnakan dengan html mini"*, jadi halaman ini yang membuat
 * game-game itu layak dimainkan lagi.
 *
 * Semua halaman 100% mandiri: CSS inline, tanpa font/gambar/CDN eksternal,
 * jadi tetap tampil walau dibuka di jaringan tertutup.
 * ========================================================================== */

const { CSS_KIT, SKRIP_KIT } = require('./arcade-kit');
const premium = require('./html-premium');

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const CSS_DASAR = premium.TOKENS + CSS_KIT + `
 /* ---------- komponen khas halaman game ---------- */
 .airi-tab{display:flex;gap:7px;overflow-x:auto;margin:12px -2px 10px;padding:2px;
   scrollbar-width:none;-webkit-overflow-scrolling:touch}
 .airi-chip{flex:0 0 auto;display:inline-flex;align-items:center;gap:5px;padding:8px 13px;border-radius:999px;
   border:1px solid var(--garis);background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02));
   color:var(--redup);font-size:11.5px;font-weight:750;letter-spacing:.06em;text-transform:uppercase;
   cursor:pointer;white-space:nowrap;transition:.16s;min-height:0;flex:0 0 auto;box-shadow:none}
 .airi-chip.on{color:var(--emasTeks);border-color:rgba(255,236,190,.7);
   background:linear-gradient(180deg,#f6e0aa,#e6c681 60%,#c39b4d);
   box-shadow:0 10px 22px -12px rgba(230,198,129,.7)}
 .airi-chip:active{transform:scale(.97)}
 .papan-wrap{position:relative;margin-top:12px;border-radius:var(--r-kartu);overflow:hidden;
   padding:10px;background:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.02));
   border:1px solid var(--garis);box-shadow:var(--cahaya),var(--bayang)}
 .log{margin-top:11px;max-height:150px;overflow:auto;font-size:12px;line-height:1.7;color:var(--redup);
   padding:11px 13px;border-radius:var(--r-isi);background:rgba(255,255,255,.03);border:1px solid var(--garis)}
 .log div{padding:3px 0;border-bottom:1px dashed rgba(255,255,255,.06)}
 .log div:last-child{border-bottom:0}
 .petunjuk{margin-top:10px;font-size:11.5px;color:var(--samar);text-align:center;line-height:1.6}
 .mini-label{font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--samar);font-weight:800}
`;


/** Daftar aturan → HTML panel "Cara main". */
function caraHtml(cara) {
  const daftar = Array.isArray(cara) && cara.length ? cara : [
    'Ketuk tombol utama untuk mulai.',
    'Semua permainan berjalan di dalam bubble chat.',
  ];
  return '<h3>Cara main</h3><ol>' + daftar.map((c) => `<li>${c}</li>`).join('') + '</ol>';
}

/**
 * Susun halaman game.
 * @param {{judul:string, sub:string, logo:string, css?:string, badan:string, skrip?:string}} o
 */
function bingkai(o = {}) {
  return premium.bingkai({
    judul: esc(o.judul || 'MINI GAME'),
    sub: o.sub || '',
    logo: o.logo || '🎮',
    css: CSS_DASAR + '\n' + (o.css || ''),
    badan: `<div class="airi-tab">
    <button class="airi-chip on" data-ke="0">🎮 Papan</button>
    <button class="airi-chip" data-ke="1">📊 Statistik</button>
    <button class="airi-chip" data-ke="2">📖 Cara</button>
    <button class="airi-chip" data-aksi="ulang">🔄 Ulang</button>
    <button class="airi-chip" data-aksi="getar">🔔 Getar</button>
    <button class="airi-chip" data-aksi="salin">📋 Salin</button>
  </div>
  <div class="airi-slider">
    <div class="airi-slide">${o.badan || ''}</div>
    <div class="airi-slide"><div class="airi-stat"></div>${o.statistik || ''}</div>
    <div class="airi-slide"><div class="airi-cara">${caraHtml(o.cara)}</div></div>
  </div>
  <div class="airi-titik"><i class="on"></i><i></i><i></i></div>
  <div class="airi-toast"></div>`,
    skrip: SKRIP_KIT + '\n' + (o.skrip || ''),
    kaki: `Mini app EYANVERS · dimainkan di dalam chat · ${esc(o.footer || 'tanpa internet')}`,
  });
}


/* ---------------------------------------------------------------------------
 * Papan ular tangga dipakai bersama oleh halaman & uji: nomor kotak 1..100
 * dengan pola boustrophedon (baris bawah 1..10, baris di atasnya 20..11).
 * ------------------------------------------------------------------------- */
function nomorKeBaris(n) {
  const i = n - 1;
  const barisDariBawah = Math.floor(i / 10);
  const kolomKiri = i % 10;
  const kolom = barisDariBawah % 2 === 0 ? kolomKiri : 9 - kolomKiri;
  return { baris: 9 - barisDariBawah, kolom };   // baris grid CSS 0..9
}

module.exports = { bingkai, esc, CSS_DASAR, nomorKeBaris };
