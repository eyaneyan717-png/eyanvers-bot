'use strict';
/* ============================================================================
 * HTML PREMIUM — sistem desain TERANG untuk semua halaman HTML mini bot.
 *
 * Owner: *"Html ditulis ulang, jangan kayak AI slop — anti slop, hasil lebih
 * bagus, cerah, tata letak jelas."*
 *
 * Jadi arah desainnya diganti total:
 *
 *   SEBELUM (dibuang)                       SEKARANG
 *   ─────────────────────────────────       ──────────────────────────────────
 *   latar hitam + mesh gradient + aurora    kertas terang rata (#f7f6f3)
 *   grain overlay + vignette + glow         tanpa tekstur palsu, tanpa glow
 *   kaca gelap + gradient emas champagne    permukaan putih, garis 1px, bayangan tipis
 *   label HURUF BESAR bertebaran            kalimat biasa, hierarki lewat ukuran
 *   emoji di setiap tombol                  teks jelas; ikon hanya bila berfungsi
 *   6 chip mengambang tak berkelompok       menu berkelompok: tab + aksi cepat
 *
 * Prinsip yang dipegang:
 *   • satu warna aksen saja (oranye) untuk aksi utama; sisanya tinta netral
 *   • skala jarak 4/8/12/16/24 & radius 10/14/18 konsisten
 *   • kontras teks minimal 4.5:1 (tinta #14161a di atas kertas #f7f6f3)
 *   • angka pakai tabular-nums supaya skor tidak "goyang"
 *   • animasi seperlunya, hormati `prefers-reduced-motion`
 *
 * Dipakai: lib/arcade-html.js (ular, ludo, tetris, dino, biliar, monopoli),
 * lib/catur-html.js, lib/htmlmini.js. 100% mandiri — tanpa font/gambar/CDN.
 * ========================================================================== */

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* dulu dipakai untuk grain overlay; sekarang sengaja kosong (tanpa tekstur). */
const GRAIN = '';

const TOKENS = `
 :root{
   /* permukaan */
   --kertas:#f7f6f3; --kartu:#ffffff; --kartu2:#fbfaf7;
   --garis:#e7e4dc; --garis2:#d6d1c6;
   /* tinta */
   --tinta:#14161a; --teks:#14161a; --tinta2:#414852;
   --redup:#5b6371; --samar:#7d8695;
   /* aksen tunggal */
   --aksen:#d9541f; --aksenTua:#b84315; --aksenLembut:#fdeee7;
   --hijau:#177245; --hijauLembut:#e7f4ec;
   --merah:#b3261e; --merahLembut:#fdecea;
   --biru:#1c5fd4; --biruLembut:#eaf1fd;
   /* bentuk */
   --r-kartu:18px; --r-isi:14px; --r-kecil:10px; --r-pil:999px;
   --bayang:0 1px 2px rgba(20,22,26,.06), 0 8px 24px -18px rgba(20,22,26,.35);
   --bayang-tekan:0 1px 1px rgba(20,22,26,.10);
   --font:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
   --mono:ui-monospace,SFMono-Regular,"SF Mono",Menlo,Consolas,monospace;
 }
 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
 html{-webkit-text-size-adjust:100%}
 body{margin:0;min-height:100vh;background:var(--kertas);color:var(--tinta);
   font:15px/1.55 var(--font);-webkit-font-smoothing:antialiased;overflow-x:hidden}
 ::selection{background:var(--aksenLembut)}

 /* ---------- kerangka ---------- */
 .bungkus{max-width:560px;margin:0 auto;
   padding:calc(16px + env(safe-area-inset-top)) 16px calc(32px + env(safe-area-inset-bottom))}

 header{display:flex;align-items:center;gap:12px;padding:0 0 14px;
   border-bottom:1px solid var(--garis)}
 .logo{flex:0 0 auto;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;
   font-size:20px;line-height:1;background:var(--aksenLembut);border:1px solid #f3d3c4}
 header .teks{min-width:0}
 h1{margin:0;font-size:19px;line-height:1.25;font-weight:700;letter-spacing:-.2px}
 .sub{margin:2px 0 0;font-size:12.5px;line-height:1.4;color:var(--redup)}

 /* ---------- kartu ---------- */
 .kartu{margin-top:14px;padding:14px;border-radius:var(--r-kartu);
   background:var(--kartu);border:1px solid var(--garis);box-shadow:var(--bayang)}
 .kartu.tanpa-garis{border-color:transparent;box-shadow:none;background:transparent;padding:0}

 /* ---------- tombol ---------- */
 button{flex:1 1 auto;min-width:84px;min-height:46px;padding:11px 14px;border-radius:var(--r-isi);
   border:1px solid var(--garis2);background:var(--kartu);color:var(--tinta);
   font:inherit;font-size:14px;font-weight:650;letter-spacing:0;
   cursor:pointer;box-shadow:var(--bayang-tekan);
   transition:background .12s ease,border-color .12s ease,transform .08s ease}
 button:hover{background:var(--kartu2);border-color:var(--garis2)}
 button:active{transform:translateY(1px);background:#f2f0ea}
 button:focus-visible{outline:2px solid var(--aksen);outline-offset:2px}
 button.utama{background:var(--aksen);border-color:var(--aksenTua);color:#fff;
   font-weight:700;box-shadow:0 1px 1px rgba(120,40,0,.25)}
 button.utama:hover{background:#c74b1b;border-color:#a33c12}
 button.utama:active{background:var(--aksenTua)}
 button:disabled{opacity:.5;cursor:not-allowed;background:#f1efea;color:var(--samar)}
 .bar{display:flex;gap:9px;margin-top:12px;flex-wrap:wrap}

 /* ---------- status ---------- */
 .status{margin-top:12px;padding:11px 13px;border-radius:var(--r-isi);font-size:13.5px;line-height:1.5;
   background:var(--kartu);border:1px solid var(--garis);border-left:3px solid var(--aksen);
   color:var(--tinta2)}
 .status b{color:var(--tinta);font-weight:700}

 /* ---------- info ringkas ---------- */
 .info{display:flex;gap:7px;flex-wrap:wrap;margin-top:11px}
 .info > span{display:inline-flex;align-items:baseline;gap:6px;padding:5px 10px;border-radius:var(--r-pil);
   background:var(--kartu2);border:1px solid var(--garis);font-size:12px;color:var(--redup)}
 .info b{color:var(--tinta);font-variant-numeric:tabular-nums;font-family:var(--mono);font-size:12.5px}
 .kaki{margin-top:18px;text-align:center;font-size:11.5px;line-height:1.6;color:var(--samar)}

 /* ---------- papan skor (HUD) ---------- */
 .hud{display:grid;grid-template-columns:repeat(auto-fit,minmax(86px,1fr));gap:8px;margin-top:14px}
 .kartu-stat{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border-radius:var(--r-isi);
   background:var(--kartu);border:1px solid var(--garis);box-shadow:var(--bayang-tekan)}
 .kartu-stat span{font-size:11.5px;color:var(--redup);font-weight:600}
 .kartu-stat b{font-size:17px;line-height:1.15;font-weight:700;letter-spacing:-.02em;
   font-variant-numeric:tabular-nums}

 /* ---------- baris aksi kecil (aksi sekunder) ---------- */
 .bar-kecil{display:flex;gap:9px;margin-top:10px;flex-wrap:wrap}
 .bar-kecil button{flex:1 1 0;min-width:0;font-size:13px;padding:11px 8px;min-height:44px;font-weight:600;
   color:var(--tinta2);background:var(--kartu)}

 /* ---------- teks bantu ---------- */
 h3{margin:16px 0 8px;font-size:13px;font-weight:700;color:var(--tinta)}
 h3:first-child{margin-top:0}
 ol,ul{margin:0;padding-left:20px;color:var(--tinta2);font-size:13.5px;line-height:1.65}
 li{margin-bottom:7px}
 li::marker{color:var(--aksen)}
 b,strong{font-weight:700;color:var(--tinta)}
 code,kbd{font-family:var(--mono);font-size:12.2px;padding:1px 5px;border-radius:6px;
   background:var(--kartu2);border:1px solid var(--garis);color:var(--tinta)}
 a{color:var(--aksen);text-underline-offset:2px}

 .garis{height:1px;margin:14px 0;border:0;background:var(--garis)}
 .sorot{color:var(--aksen);font-weight:700}

 /* ---------- penggeser (range) ---------- */
 input[type=range]{-webkit-appearance:none;appearance:none;width:100%;height:28px;background:transparent}
 input[type=range]::-webkit-slider-runnable-track{height:6px;border-radius:var(--r-pil);
   background:var(--garis2)}
 input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:22px;height:22px;border-radius:50%;
   margin-top:-8px;background:#fff;border:2px solid var(--aksen);box-shadow:0 1px 3px rgba(20,22,26,.25)}
 input[type=range]::-moz-range-track{height:6px;border-radius:var(--r-pil);background:var(--garis2)}
 input[type=range]::-moz-range-thumb{width:20px;height:20px;border:2px solid var(--aksen);
   border-radius:50%;background:#fff}

 /* ---------- tabel ---------- */
 table{width:100%;border-collapse:collapse;font-size:13px}
 th,td{padding:9px 10px;text-align:left;border-bottom:1px solid var(--garis)}
 th{font-size:11.5px;color:var(--redup);font-weight:700}
 td b{font-family:var(--mono);font-variant-numeric:tabular-nums}

 @media (prefers-reduced-motion:reduce){
   *,*::before,*::after{animation-duration:.001ms !important;animation-iteration-count:1 !important;
     transition-duration:.001ms !important}
 }
 @media (min-width:560px){ body{font-size:15.5px} .bungkus{padding-top:24px} }
`;

/** Kerangka halaman. */
function bingkai(o = {}) {
  const {
    judul = 'Mini App', sub = '', logo = '◆', css = '', badan = '', skrip = '',
    kaki = '', aksen = '', kelas = '', skripAwal = '',
  } = o;
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#f7f6f3">
<meta name="color-scheme" content="light">
<meta name="referrer" content="no-referrer">
<title>${esc(judul)}</title>
<style>${TOKENS}${aksen ? `\n:root{--aksen:${aksen};}` : ''}\n${css || ''}</style>
</head>
<body>
<div class="bungkus${kelas ? ' ' + kelas : ''}">
 <header>
   <div class="logo" aria-hidden="true">${logo}</div>
   <div class="teks">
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
