'use strict';
/* ============================================================================
 * HTML PREMIUM — satu sistem desain untuk SEMUA halaman HTML mini bot.
 *
 * Owner: *"Bagusin lah html mini, masa ampas, kali dong pilih yang premium."*
 *
 * Jadi tampilan lama (biru-ungu polos, kartu datar, tombol kotak) diganti satu
 * sistem desain yang dipakai bersama oleh:
 *   • lib/arcade-html.js  → ular, ludo, tetris, dino, biliar, monopoli, arena
 *   • lib/catur-html.js   →  papan catur mini app
 *   • lib/htmlmini.js     →  semua halaman "mini app" fitur bot
 *
 * Arah desain (obsidian + champagne):
 *   • latar obsidian berlapis (mesh gradient + grain) dengan aurora lambat
 *   • permukaan kaca gelap, hairline 1px, inner highlight, bayangan dalam
 *   • aksen emas champagne untuk aksi utama, bukan biru generik
 *   • tipografi rapat & tegas, angka tabular, label kecil huruf besar
 *   • semua animasi menghormati `prefers-reduced-motion`
 *
 * 100% mandiri: tanpa font/gambar/CDN eksternal — tetap tampil di jaringan
 * tertutup maupun di preview dalam aplikasi.
 * ========================================================================== */

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* Grain halus (SVG inline, bukan file) — bikin permukaan terasa "bahan",
   bukan kotak warna datar. */
const GRAIN = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='140' height='140' filter='url(%23n)' opacity='.42'/></svg>";

const TOKENS = `
 :root{
   --tinta:#04060c; --tinta2:#080d18; --tinta3:#0d1524;
   --kaca:rgba(255,255,255,.045); --kaca2:rgba(255,255,255,.075);
   --garis:rgba(255,255,255,.09); --garis2:rgba(255,255,255,.16);
   --teks:#f2f1ec; --redup:#a7b0c4; --samar:#6f7a91;
   --emas:#e6c681; --emas2:#b98d3f; --emasTeks:#1c1405;
   --hijau:#5fdc9a; --merah:#ff7a7a; --biru:#7fb6ff;
   --r-kartu:22px; --r-isi:16px; --r-pil:999px;
   --bayang:0 26px 60px -28px rgba(0,0,0,.92), 0 2px 8px rgba(0,0,0,.4);
   --cahaya:inset 0 1px 0 rgba(255,255,255,.13), inset 0 -1px 0 rgba(0,0,0,.35);
   --font:"SF Pro Display",-apple-system,BlinkMacSystemFont,"Segoe UI Variable","Segoe UI",Roboto,"Helvetica Neue",sans-serif;
   --mono:ui-monospace,"SF Mono","JetBrains Mono","Roboto Mono",Menlo,Consolas,monospace;
 }
 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
 html{-webkit-text-size-adjust:100%}
 body{margin:0;min-height:100vh;background:var(--tinta);color:var(--teks);
   font:15px/1.5 var(--font);font-kerning:normal;-webkit-font-smoothing:antialiased;
   text-rendering:optimizeLegibility;overflow-x:hidden}
 ::selection{background:rgba(230,198,129,.3)}

 /* ---------- latar berlapis: mesh + aurora + grain + vignette ---------- */
 .latar,.bintang{z-index:0}
 .latar{position:fixed;inset:-25%;pointer-events:none;
   background:
     radial-gradient(48% 42% at 18% 12%,rgba(122,92,255,.30),transparent 70%),
     radial-gradient(44% 40% at 86% 24%,rgba(0,180,220,.22),transparent 72%),
     radial-gradient(52% 46% at 50% 96%,rgba(230,198,129,.16),transparent 74%),
     linear-gradient(165deg,#04060c 0%,#080d18 48%,#0a0a14 100%);
   filter:saturate(1.05);
   animation:aurora 34s cubic-bezier(.4,0,.2,1) infinite alternate}
 @keyframes aurora{from{transform:translate3d(-1.5%,-1.5%,0) scale(1.03)}
   to{transform:translate3d(2%,1.5%,0) scale(1.09)}}
 /* partikel debu emas, sangat halus */
 .bintang{position:fixed;inset:0;pointer-events:none;opacity:.5;
   background-image:
     radial-gradient(1.4px 1.4px at 16% 22%,#fff,transparent),
     radial-gradient(1.2px 1.2px at 72% 14%,#ffe9b8,transparent),
     radial-gradient(1.6px 1.6px at 44% 66%,#fff,transparent),
     radial-gradient(1.2px 1.2px at 88% 58%,#ffe9b8,transparent),
     radial-gradient(1.3px 1.3px at 9% 78%,#fff,transparent),
     radial-gradient(1.1px 1.1px at 61% 88%,#fff,transparent);
   animation:kelip 6s ease-in-out infinite alternate}
 @keyframes kelip{from{opacity:.22}to{opacity:.66}}
 body::after{content:"";position:fixed;inset:0;z-index:0;pointer-events:none;
   background-image:url("${GRAIN}");opacity:.055;mix-blend-mode:overlay}
 body::before{content:"";position:fixed;inset:0;z-index:0;pointer-events:none;
   box-shadow:inset 0 0 180px 40px rgba(0,0,0,.75)}

 /* ---------- kerangka ---------- */
 .bungkus{position:relative;z-index:1;max-width:520px;margin:0 auto;
   padding:calc(14px + env(safe-area-inset-top)) 14px calc(28px + env(safe-area-inset-bottom));
   animation:masuk .5s cubic-bezier(.2,.8,.2,1) both}
 @keyframes masuk{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}

 header{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:var(--r-isi);
   background:linear-gradient(180deg,var(--kaca2),var(--kaca));
   border:1px solid var(--garis);box-shadow:var(--cahaya),0 14px 34px -22px #000;
   backdrop-filter:blur(14px) saturate(1.2);-webkit-backdrop-filter:blur(14px) saturate(1.2)}
 .logo{position:relative;flex:0 0 auto;width:42px;height:42px;border-radius:14px;display:grid;place-items:center;
   font-size:20px;line-height:1;
   background:radial-gradient(120% 120% at 30% 15%,#2a2237,#0e1220 70%);
   border:1px solid rgba(230,198,129,.55);
   box-shadow:0 0 0 1px rgba(0,0,0,.6), 0 8px 22px -10px rgba(230,198,129,.55),
              inset 0 1px 0 rgba(255,255,255,.16)}
 .logo::after{content:"";position:absolute;inset:-6px;border-radius:18px;pointer-events:none;
   background:conic-gradient(from 0deg,rgba(230,198,129,.55),transparent 28%,transparent 72%,rgba(230,198,129,.45));
   -webkit-mask:radial-gradient(circle,transparent 62%,#000 63%);mask:radial-gradient(circle,transparent 62%,#000 63%);
   opacity:.75;animation:putar 14s linear infinite}
 @keyframes putar{to{transform:rotate(360deg)}}
 h1{margin:0;font-size:16.5px;line-height:1.2;font-weight:750;letter-spacing:-.15px}
 .sub{margin:3px 0 0;font-size:11px;line-height:1.3;color:var(--redup);
   text-transform:uppercase;letter-spacing:.1em;font-weight:600}

 /* ---------- permukaan kaca ---------- */
 .kartu{position:relative;margin-top:12px;padding:14px;border-radius:var(--r-kartu);
   background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.022));
   border:1px solid var(--garis);box-shadow:var(--cahaya),var(--bayang);
   backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px)}
 .kartu::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;
   background:radial-gradient(120% 80% at 50% -20%,rgba(230,198,129,.13),transparent 60%)}

 /* ---------- tombol ---------- */
 .bar{display:flex;gap:9px;margin-top:12px;flex-wrap:wrap}
 button{flex:1 1 auto;min-width:84px;min-height:46px;padding:12px 14px;border-radius:14px;
   border:1px solid var(--garis2);background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.028));
   color:var(--teks);font:inherit;font-size:13.5px;font-weight:700;letter-spacing:.1px;
   cursor:pointer;box-shadow:var(--cahaya),0 10px 24px -18px #000;
   transition:transform .12s ease,box-shadow .18s ease,filter .18s ease}
 button:hover{filter:brightness(1.08)}
 button:active{transform:translateY(1px) scale(.985)}
 button:focus-visible{outline:2px solid var(--emas);outline-offset:3px}
 button.utama{color:var(--emasTeks);border-color:rgba(255,236,190,.75);
   background:linear-gradient(180deg,#f6e0aa,#e6c681 55%,#c39b4d);
   box-shadow:0 14px 30px -14px rgba(230,198,129,.65),inset 0 1px 0 rgba(255,255,255,.6)}
 button.utama:hover{filter:brightness(1.04) saturate(1.05)}
 button:disabled{opacity:.42;cursor:not-allowed;filter:grayscale(.3)}

 /* ---------- status & chip ---------- */
 .status{display:flex;align-items:center;gap:9px;margin-top:12px;padding:12px 14px;min-height:48px;
   border-radius:var(--r-isi);font-size:13.5px;line-height:1.45;
   background:linear-gradient(180deg,rgba(255,255,255,.055),rgba(255,255,255,.02));
   border:1px solid var(--garis);box-shadow:inset 0 1px 0 rgba(255,255,255,.08)}
 .status::before{content:"";flex:0 0 auto;width:7px;height:7px;border-radius:50%;
   background:var(--hijau);box-shadow:0 0 10px 2px rgba(95,220,154,.55);
   animation:denyut 2.4s ease-in-out infinite}
 @keyframes denyut{0%,100%{opacity:1}50%{opacity:.35}}
 .info{display:flex;gap:7px;flex-wrap:wrap;margin-top:11px;font-size:11.5px;color:var(--redup)}
 .info span{display:inline-flex;align-items:center;gap:5px;padding:5px 11px;border-radius:var(--r-pil);
   background:rgba(255,255,255,.045);border:1px solid var(--garis);
   text-transform:uppercase;letter-spacing:.06em;font-weight:650}
 .info b{color:var(--teks);font-variant-numeric:tabular-nums;font-family:var(--mono);font-size:12px}
 .kaki{margin-top:16px;text-align:center;font-size:11px;line-height:1.7;color:var(--samar);letter-spacing:.02em}

 /* ---------- teks bantu ---------- */
 h3{margin:16px 0 8px;font-size:11px;font-weight:800;letter-spacing:.14em;
   text-transform:uppercase;color:var(--samar)}
 ol,ul{margin:0;padding-left:18px;color:#cdd5e6;font-size:13.2px;line-height:1.72}
 li{margin-bottom:6px}
 li::marker{color:var(--emas)}
 b,strong{font-weight:750}
 code,kbd{font-family:var(--mono);font-size:12.2px;padding:1px 6px;border-radius:6px;
   background:rgba(255,255,255,.07);border:1px solid var(--garis)}
 a{color:var(--emas)}

 /* ---------- pemisah & sorotan ---------- */
 .garis{height:1px;margin:14px 0;border:0;
   background:linear-gradient(90deg,transparent,var(--garis2),transparent)}
 .sorot{color:var(--emas);font-weight:750}

 /* ---------- form / geser ---------- */
 input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:26px;background:transparent}
 input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:999px;
   background:linear-gradient(90deg,var(--emas2),var(--emas));border:1px solid rgba(0,0,0,.4)}
 input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;
   margin-top:-9px;background:radial-gradient(circle at 35% 30%,#fff,#e6c681 60%,#a97f34);
   border:1px solid rgba(0,0,0,.45);box-shadow:0 4px 12px -2px rgba(0,0,0,.7)}
 input[type=range]::-moz-range-track{height:6px;border-radius:999px;background:var(--emas2)}
 input[type=range]::-moz-range-thumb{width:20px;height:20px;border:0;border-radius:50%;background:var(--emas)}

 /* ---------- tabel data ---------- */
 table{width:100%;border-collapse:collapse;font-size:13px}
 th,td{padding:9px 10px;text-align:left;border-bottom:1px solid var(--garis)}
 th{font-size:10.5px;letter-spacing:.1em;text-transform:uppercase;color:var(--samar);font-weight:800}
 td b{font-family:var(--mono);font-variant-numeric:tabular-nums}

 /* ---------- animasi masuk berurutan ---------- */
 .kartu,.status,.bar,.info{animation:masuk .5s cubic-bezier(.2,.8,.2,1) both}
 .kartu{animation-delay:.04s}.status{animation-delay:.12s}.bar{animation-delay:.18s}.info{animation-delay:.08s}

 @media (prefers-reduced-motion:reduce){
   *,*::before,*::after{animation-duration:.001ms !important;animation-iteration-count:1 !important;
     transition-duration:.001ms !important}
 }
 @media (min-width:560px){ body{font-size:15.5px} .bungkus{padding-top:22px} }
`;

/** Kerangka halaman premium. */
function bingkai(o = {}) {
  const {
    judul = 'Mini App', sub = '', logo = '✦', css = '', badan = '', skrip = '',
    kaki = '', aksen = '', kelas = '', skripAwal = '',
  } = o;
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#04060c">
<meta name="color-scheme" content="dark">
<meta name="referrer" content="no-referrer">
<title>${esc(judul)}</title>
<style>${TOKENS}${aksen ? `\n:root{--emas:${aksen};}` : ''}\n${css || ''}</style>
</head>
<body>
<div class="latar"></div><div class="bintang"></div>
<div class="bungkus${kelas ? ' ' + kelas : ''}">
 <header>
   <div class="logo" aria-hidden="true">${logo}</div>
   <div>
     <h1>${judul}</h1>
     ${sub ? `<p class="sub">${sub}</p>` : ''}
   </div>
 </header>
 ${badan || ''}
 ${kaki ? `<div class="kaki">${kaki}</div>` : ''}
</div>
<script>${skripAwal}
${skrip || ''}
</script>
</body>
</html>`;
}

module.exports = { bingkai, esc, TOKENS, GRAIN };
