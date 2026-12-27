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
 /* ---------- panel data & log (terang) ---------- */
 .papan-wrap{position:relative;margin-top:12px;border-radius:var(--r-isi);overflow:hidden;
   padding:10px;background:var(--kartu2);border:1px solid var(--garis)}
 .log{margin-top:12px;max-height:150px;overflow:auto;font-size:12.5px;line-height:1.6;color:var(--tinta2);
   padding:11px 13px;border-radius:var(--r-isi);background:var(--kartu2);border:1px solid var(--garis)}
 .log div{padding:4px 0;border-bottom:1px solid var(--garis)}
 .log div:last-child{border-bottom:0}
 .petunjuk{margin-top:10px;font-size:12px;color:var(--redup);text-align:center;line-height:1.55}
 .mini-label{font-size:11.5px;color:var(--samar);font-weight:600}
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
    badan: `<div class="airi-menu">
    <div class="airi-tab airi-nav" role="tablist">
      <button class="airi-chip on" data-ke="0" role="tab">Papan</button>
      <button class="airi-chip" data-ke="1" role="tab">Statistik</button>
      <button class="airi-chip" data-ke="2" role="tab">Cara main</button>
    </div>
    <div class="airi-aksi">
      <span class="airi-aksi-cap">Aksi</span>
      <div class="airi-tab airi-tombol">
        <button class="airi-chip" data-aksi="ulang">Ulang</button>
        <button class="airi-chip" data-aksi="getar">Getar: aktif</button>
        <button class="airi-chip" data-aksi="salin">Salin hasil</button>
      </div>
    </div>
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
