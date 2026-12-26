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

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const CSS_DASAR = `
 :root{--teks:#eef3ff;--redup:#9fb0d0;--aksen:#3ba0ff;--aksen2:#7b5cff;
   --kartu:#141d33;--garis:#2b3a5e;--hijau:#39d98a;--merah:#ff6b6b}
 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
 html,body{margin:0;padding:0;min-height:100%;background:#070b16;color:var(--teks);
   font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:hidden}
 .latar{position:fixed;inset:-20%;z-index:0;background:
   radial-gradient(circle at 20% 20%,#1b2a5e 0%,transparent 55%),
   radial-gradient(circle at 80% 30%,#3a1f5c 0%,transparent 50%),
   radial-gradient(circle at 50% 85%,#0f3d43 0%,transparent 55%),
   linear-gradient(160deg,#080d1c,#0d1430 55%,#120f26);
   filter:saturate(1.15);animation:geser 22s ease-in-out infinite alternate}
 @keyframes geser{from{transform:translate3d(-2%,-2%,0) scale(1.02)}
   to{transform:translate3d(2%,2%,0) scale(1.08)}}
 .bintang{position:fixed;inset:0;z-index:0;pointer-events:none;opacity:.55;
   background-image:radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),
   radial-gradient(1.5px 1.5px at 70% 15%,#fff,transparent),
   radial-gradient(1.5px 1.5px at 45% 70%,#fff,transparent),
   radial-gradient(1.5px 1.5px at 85% 60%,#fff,transparent),
   radial-gradient(1.5px 1.5px at 12% 82%,#fff,transparent);
   animation:kelip 4.5s ease-in-out infinite alternate}
 @keyframes kelip{from{opacity:.25}to{opacity:.75}}
 .bungkus{position:relative;z-index:1;max-width:520px;margin:0 auto;padding:14px 12px 26px}
 header{display:flex;align-items:center;gap:10px;margin-bottom:10px}
 .logo{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;font-size:21px;
   background:linear-gradient(135deg,var(--aksen),var(--aksen2));
   box-shadow:0 6px 18px rgba(59,160,255,.35)}
 h1{font-size:16px;margin:0;letter-spacing:.3px}
 .sub{font-size:12px;color:var(--redup);margin:2px 0 0}
 .bar{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
 button{flex:1 1 auto;min-width:76px;padding:12px;border-radius:11px;border:1px solid var(--garis);
   background:var(--kartu);color:var(--teks);font-size:13.5px;font-weight:700;cursor:pointer;
   font-family:inherit}
 button:active{transform:scale(.97)}
 button.utama{background:linear-gradient(135deg,var(--aksen),var(--aksen2));border-color:transparent}
 button:disabled{opacity:.45}
 .status{margin-top:12px;padding:11px 13px;border-radius:11px;background:rgba(20,29,51,.85);
   border:1px solid #23304d;font-size:13.5px;min-height:44px;display:flex;align-items:center;gap:8px}
 .info{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;font-size:12px;color:var(--redup)}
 .info span{background:rgba(20,29,51,.8);border:1px solid #23304d;border-radius:999px;padding:4px 10px}
 .kaki{margin-top:14px;font-size:11.5px;color:#6e7f9f;text-align:center;line-height:1.6}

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
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<title>${esc(o.judul || 'Mini game')}</title>
<style>${CSS_DASAR}
${CSS_KIT}
${o.css || ''}
</style>
</head>
<body>
<div class="latar"></div><div class="bintang"></div>
<div class="bungkus">
  <header>
    <div class="logo">${o.logo || '🎮'}</div>
    <div>
      <h1>${esc(o.judul || 'MINI GAME')}</h1>
      <p class="sub">${o.sub || ''}</p>
    </div>
  </header>
  <div class="airi-tab">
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
  <p class="kaki">Mini app EYANVERS · dimainkan di dalam chat · ${esc(o.footer || 'tanpa internet')}</p>
</div>
<div class="airi-toast"></div>
<script>
${SKRIP_KIT}
${o.skrip || ''}
</script>
</body>
</html>`;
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
