'use strict';
/* ============================================================================
 * HTML MINI — mini web app yang dibuka langsung dari WhatsApp.
 *
 * Ide: WhatsApp punya tombol native flow `open_webview` (in-app webview). Jadi
 * bot bisa membuat halaman HTML kecil dari DATA BOT SENDIRI (menu, hasil
 * pencarian fitur, statistik, kartu profil) lalu mengirim tombol "BUKA".
 * Halamannya dibuka di dalam WhatsApp, tidak perlu keluar aplikasi.
 *
 * Tiga tingkat (dipilih otomatis, sama seperti lib/airich.js):
 *   1. native  — kalau library WhatsApp mendukung HTML app/rich section
 *                (fork tertentu). Belum ada di @whiskeysockets/baileys 7.2.2.
 *   2. webview — sekarang: tombol nativeFlow `open_webview` + URL halaman.
 *   3. teks    — kalau URL publik belum diatur: ringkasan teks + cara set URL.
 *
 * Halaman HTML:
 *   • Ditulis ke disk (tmp/mini/<token>.html) supaya bisa dilayani proses lain
 *     (web/server.js ikut menyajikan /mini/<token>, bukan hanya server bot).
 *   • 100% self-contained: CSS inline, tanpa <link>/<script src> eksternal,
 *     tanpa gambar dari internet — aman dibuka di jaringan apa pun.
 *   • Kedaluwarsa 2 jam, maksimal 200 halaman (auto-bersih).
 *
 * TEMA:
 *   'polos' (bawaan) — kartu gelap/terang bersih.
 *   'anime' — WALLPAPER LIVE ANIME: langit aurora bergerak, bintang berkelip,
 *             bulan bercahaya, kabut warna, dan kelopak sakura jatuh — semuanya
 *             CSS animasi murni (tanpa file gambar, jadi tetap jalan walau
 *             halaman dibuka di jaringan yang memblokir CDN). Bila ada foto
 *             anime dari sumber publik, foto itu dipasang sebagai lapisan
 *             belakang dengan zoom lambat (ken-burns) + blend.
 *
 * Env yang dibaca:
 *   PUBLIC_URL / MINI_BASE_URL / RENDER_EXTERNAL_URL / RAILWAY_PUBLIC_DOMAIN
 *     → alamat publik bot (mis. https://bot.e2b.app)
 *   MINI_PORT   (default 8090)  → port server mini bila dijalankan sendiri
 *   MINI_SERVER = off           → jangan jalankan server mini
 *   MINI_WALLPAPER = off        → jangan ambil foto anime dari internet
 *                                 (animasi CSS tetap jalan)
 * ========================================================================== */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const premium = require('./html-premium');

const DIR = path.join(__dirname, '..', 'tmp', 'mini');
const TTL_MS = 2 * 60 * 60 * 1000;
const MAKS = 200;

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/* ------------------------------- CSS/HTML ------------------------------- */
const CSS = `
:root{--bg:#0b1120;--card:#121a2c;--txt:#e8eefc;--dim:#93a1c4;--aksen:#3ba0ff;--garis:#233049}
@media (prefers-color-scheme:light){:root{--bg:#f5f7fc;--card:#ffffff;--txt:#111a2c;--dim:#5b6a86;--aksen:#0b6cf0;--garis:#dde4f2}}
*{box-sizing:border-box}
body{margin:0;padding:14px;font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;background:var(--bg);color:var(--txt)}
.kepala{display:flex;align-items:center;gap:10px;margin-bottom:12px}
.logo{width:38px;height:38px;border-radius:12px;background:linear-gradient(135deg,#3ba0ff,#7b5cff);display:flex;align-items:center;justify-content:center;font-size:20px}
h1{font-size:17px;margin:0}
.sub{color:var(--dim);font-size:12px}
.kartu{background:var(--card);border:1px solid var(--garis);border-radius:14px;padding:12px;margin-bottom:10px}
.judul-kartu{font-weight:700;font-size:14px;margin-bottom:8px}
.row{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed var(--garis)}
.row:last-child{border-bottom:0}
.row b{font-weight:600}
.dim{color:var(--dim);font-size:12px}
table{width:100%;border-collapse:collapse;font-size:13px}
th,td{text-align:left;padding:6px 4px;border-bottom:1px solid var(--garis)}
th{color:var(--dim);font-weight:600;font-size:12px}
code,pre{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12.5px}
pre{background:rgba(59,160,255,.08);border:1px solid var(--garis);border-radius:10px;padding:10px;overflow:auto}
.btn{display:block;text-align:center;background:var(--aksen);color:#fff;text-decoration:none;padding:11px;border-radius:11px;font-weight:600;margin-top:8px}
.btn2{display:block;text-align:center;background:transparent;color:var(--txt);border:1px solid var(--garis);text-decoration:none;padding:10px;border-radius:11px;margin-top:8px}
.kaki{color:var(--dim);font-size:11px;text-align:center;margin-top:14px}
.hero{background:linear-gradient(135deg,rgba(59,160,255,.22),rgba(123,92,255,.22));border:1px solid var(--garis);border-radius:16px;padding:16px;margin-bottom:10px;text-align:center}
.hero-angka{font-size:34px;font-weight:800;line-height:1.05;letter-spacing:-.5px}
.hero-label{color:var(--dim);font-size:12px;margin-top:2px}
.chip{display:inline-block;background:rgba(255,255,255,.08);border:1px solid var(--garis);color:var(--dim);border-radius:999px;padding:3px 9px;font-size:11px;margin:8px 4px 0}
.kisi{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.ubin{display:flex;flex-direction:column;gap:2px;background:rgba(255,255,255,.05);border:1px solid var(--garis);border-radius:12px;padding:9px;text-decoration:none;color:var(--txt);cursor:pointer}
.ubin:active{transform:scale(.97)}
.ubin-emo{font-size:19px;line-height:1.1}
.ubin b{font-size:12.5px}
.ubin .dim{font-size:10.5px;line-height:1.3;max-height:2.6em;overflow:hidden}
#salin-toast{position:fixed;left:50%;bottom:18px;transform:translate(-50%,20px);background:#12b76a;color:#fff;font:600 12.5px system-ui;padding:9px 14px;border-radius:999px;opacity:0;transition:.25s;z-index:9;pointer-events:none}
#salin-toast.tampil{opacity:1;transform:translate(-50%,0)}
`;

/* ---------------------------------------------------------------------------
 * TEMA ANIME — "wallpaper live" tanpa satu pun file gambar.
 * Semua lapisan memakai posisi fixed di belakang konten (z-index:-1) sehingga
 * kartu bisa memakai backdrop-filter (kaca) di atasnya.
 * ------------------------------------------------------------------------ */
/* ---------- LAPISAN PREMIUM (desain baru) ----------
   Owner: *"Bagusin lah html mini, masa ampas, pilih yang premium."*
   Semua halaman mini (tema polos maupun anime) memakai token & komponen yang
   sama dengan halaman game: obsidian, kaca, aksen emas, tipografi rapat. */
const CSS_PREMIUM = premium.TOKENS + `
 .kepala{display:flex;align-items:center;gap:12px;margin-bottom:14px;padding:10px 12px;
   border-radius:16px;background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.025));
   border:1px solid rgba(255,255,255,.09);box-shadow:inset 0 1px 0 rgba(255,255,255,.13),0 14px 34px -24px #000;
   backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px)}
 .kepala .logo{position:relative;width:42px;height:42px;border-radius:14px;display:grid;place-items:center;
   font-size:20px;background:radial-gradient(120% 120% at 30% 15%,#2a2237,#0e1220 70%);
   border:1px solid rgba(230,198,129,.55);
   box-shadow:0 0 0 1px rgba(0,0,0,.6),0 8px 22px -10px rgba(230,198,129,.5),inset 0 1px 0 rgba(255,255,255,.16)}
 .kepala h1{margin:0;font-size:16.5px;font-weight:750;letter-spacing:-.15px;color:var(--teks)}
 .kepala .sub{margin:3px 0 0;font-size:11px;color:var(--redup);text-transform:uppercase;letter-spacing:.1em;font-weight:600}
 .kartu{position:relative;margin-top:12px;padding:14px;border-radius:20px;
   background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.022));
   border:1px solid var(--garis);box-shadow:inset 0 1px 0 rgba(255,255,255,.13),0 26px 60px -30px rgba(0,0,0,.95)}
 .judul-kartu{font-size:11px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--samar);margin-bottom:10px}
 .hero{position:relative;margin-top:12px;padding:18px 16px;border-radius:22px;overflow:hidden;
   background:linear-gradient(150deg,rgba(230,198,129,.16),rgba(255,255,255,.03) 60%),rgba(10,14,24,.6);
   border:1px solid rgba(230,198,129,.32);box-shadow:0 26px 60px -30px #000,inset 0 1px 0 rgba(255,255,255,.14)}
 .hero-angka{font-size:40px;line-height:1;font-weight:800;letter-spacing:-1.5px;color:var(--teks);
   font-variant-numeric:tabular-nums}
 .hero-label{font-size:11px;text-transform:uppercase;letter-spacing:.14em;color:var(--emas);font-weight:800;margin-top:6px}
 .chip{display:inline-flex;gap:5px;margin:8px 6px 0 0;padding:5px 11px;border-radius:999px;font-size:10.5px;
   text-transform:uppercase;letter-spacing:.06em;font-weight:700;color:var(--redup);
   background:rgba(255,255,255,.05);border:1px solid var(--garis)}
 .kisi{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:9px}
 .ubin{padding:12px;border-radius:16px;cursor:pointer;transition:.16s;
   background:linear-gradient(180deg,rgba(255,255,255,.06),rgba(255,255,255,.02));
   border:1px solid var(--garis);box-shadow:inset 0 1px 0 rgba(255,255,255,.1)}
 .ubin:hover{filter:brightness(1.08);transform:translateY(-1px)}
 .ubin:active{transform:scale(.985)}
 .ubin b{display:block;font-size:13px;margin-top:6px}
 .ubin-emo{font-size:20px;line-height:1;filter:drop-shadow(0 4px 8px rgba(0,0,0,.5))}
 .row{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;
   border-bottom:1px solid rgba(255,255,255,.06)}
 .row:last-child{border-bottom:0}
 .dim{color:var(--samar);font-size:11.5px}
 .btn,.btn2{display:block;text-align:center;padding:13px 16px;border-radius:14px;margin-top:10px;
   font-weight:800;font-size:13.5px;text-decoration:none}
 .btn{color:var(--emasTeks);background:linear-gradient(180deg,#f6e0aa,#e6c681 55%,#c39b4d);
   box-shadow:0 14px 30px -14px rgba(230,198,129,.6)}
 .btn2{color:var(--teks);border:1px solid var(--garis2);
   background:linear-gradient(180deg,rgba(255,255,255,.075),rgba(255,255,255,.028))}
 pre{background:rgba(0,0,0,.4);border:1px solid var(--garis);border-radius:12px;padding:12px;
   overflow:auto;font-family:var(--mono);font-size:12px;color:#dfe6f4}
 table{width:100%;border-collapse:collapse;font-size:12.5px}
 th{font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--samar);font-weight:800;padding:8px 6px;text-align:left}
 td{padding:9px 6px;border-bottom:1px solid rgba(255,255,255,.06)}
 .kaki{margin-top:16px;text-align:center;font-size:11px;color:var(--samar);letter-spacing:.02em}
 @media (prefers-reduced-motion:reduce){*{animation-duration:.001ms !important;transition-duration:.001ms !important}}
`;

const CSS_ANIME = `
body.tema-anime{--bg:#080a1a;--card:rgba(16,18,40,.62);--txt:#eef1ff;--dim:#b7c0e4;--aksen:#ff5fa2;--garis:rgba(255,255,255,.16);background:#080a1a;padding:14px}
.wp-dasar{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none;background:#080a1a}
.wp-langit{position:absolute;inset:-25%;background:linear-gradient(120deg,#160a2b,#2c0f3f 28%,#0b1b3a 58%,#3a0f33 82%,#101033);background-size:320% 320%;animation:wpAurora 26s ease-in-out infinite alternate}
.wp-aurora{position:absolute;inset:-10%;background:radial-gradient(50% 40% at 22% 18%,rgba(123,92,255,.55),transparent 65%),radial-gradient(45% 35% at 78% 26%,rgba(255,95,162,.42),transparent 65%),radial-gradient(55% 45% at 55% 78%,rgba(59,160,255,.35),transparent 70%);filter:blur(14px);animation:wpAurora2 18s ease-in-out infinite alternate}
.wp-bintang{position:absolute;inset:0;background-image:radial-gradient(1.6px 1.6px at 12% 18%,#fff,transparent),radial-gradient(1.4px 1.4px at 32% 8%,#dbe7ff,transparent),radial-gradient(1.8px 1.8px at 58% 22%,#fff,transparent),radial-gradient(1.2px 1.2px at 74% 12%,#ffe9f5,transparent),radial-gradient(1.5px 1.5px at 88% 30%,#fff,transparent),radial-gradient(1.3px 1.3px at 46% 38%,#dbe7ff,transparent),radial-gradient(1.7px 1.7px at 20% 44%,#fff,transparent);animation:wpKelip 5.5s ease-in-out infinite alternate}
.wp-bulan{position:absolute;top:7%;right:11%;width:62px;height:62px;border-radius:50%;background:radial-gradient(circle at 34% 32%,#fffdf2,#ffe1a3 58%,rgba(255,200,120,0) 72%);box-shadow:0 0 60px 12px rgba(255,209,122,.35);animation:wpBulan 9s ease-in-out infinite alternate}
.wp-kabut{position:absolute;left:-25%;right:-25%;bottom:-12%;height:52%;background:radial-gradient(ellipse at 28% 100%,rgba(123,92,255,.42),transparent 62%),radial-gradient(ellipse at 74% 100%,rgba(255,95,162,.32),transparent 62%);filter:blur(10px);animation:wpKabut 17s ease-in-out infinite alternate}
.wp-foto{position:absolute;inset:0;background-size:cover;background-position:center;opacity:.42;mix-blend-mode:screen;animation:wpZoom 46s ease-in-out infinite alternate;filter:saturate(1.15)}
.wp-kelopak span{position:absolute;top:-8vh;left:var(--x);width:var(--s);height:var(--s);background:radial-gradient(circle at 32% 30%,#ffe3f1,#ff6fae 70%);border-radius:62% 38% 58% 42%;opacity:.78;animation:wpJatuh var(--d) linear var(--t) infinite}
.wp-tirai{position:absolute;inset:0;background:linear-gradient(180deg,rgba(6,6,20,.28),rgba(6,6,20,.66))}
body.tema-anime .kartu{backdrop-filter:blur(11px);-webkit-backdrop-filter:blur(11px);box-shadow:0 12px 30px rgba(0,0,0,.38)}
body.tema-anime h1{text-shadow:0 2px 14px rgba(255,95,162,.5)}
body.tema-anime .hero{background:linear-gradient(135deg,rgba(255,95,162,.30),rgba(123,92,255,.30));backdrop-filter:blur(11px);-webkit-backdrop-filter:blur(11px);box-shadow:0 12px 30px rgba(0,0,0,.38)}
body.tema-anime .btn{background:linear-gradient(135deg,#ff5fa2,#7b5cff);box-shadow:0 10px 24px rgba(255,95,162,.32)}
body.tema-anime .ubin{background:rgba(255,255,255,.09);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}
@keyframes wpAurora{0%{background-position:0% 50%}100%{background-position:100% 50%}}
@keyframes wpAurora2{0%{transform:translate3d(-2%,-1%,0) scale(1)}100%{transform:translate3d(3%,2%,0) scale(1.08)}}
@keyframes wpKelip{0%{opacity:.55}100%{opacity:1}}
@keyframes wpBulan{0%{transform:scale(1);box-shadow:0 0 55px 10px rgba(255,209,122,.30)}100%{transform:scale(1.05);box-shadow:0 0 78px 18px rgba(255,209,122,.45)}}
@keyframes wpKabut{0%{transform:translate3d(-3%,0,0)}100%{transform:translate3d(4%,-2%,0)}}
@keyframes wpZoom{0%{transform:scale(1.02)}100%{transform:scale(1.16)}}
@keyframes wpJatuh{0%{transform:translate3d(0,-8vh,0) rotate(0deg)}100%{transform:translate3d(7vw,118vh,0) rotate(420deg)}}
@media (prefers-reduced-motion:reduce){
  .wp-langit,.wp-aurora,.wp-bintang,.wp-bulan,.wp-kabut,.wp-foto,.wp-kelopak span{animation:none!important}
}
`;

/* 12 kelopak sakura: posisi/kecepatan/ukuran variatif tapi deterministik
   (tidak acak, biar audit & preview selalu sama). */
function kelopakSakura(n = 12) {
  let out = '';
  for (let i = 0; i < n; i++) {
    const x = (i * 83 + 7) % 100;
    const d = 9 + ((i * 7) % 11);
    const t = ((i * 13) % 100) / 100 * 9;
    const s = 6 + (i % 4) * 3;
    out += `<span style="--x:${x}%;--d:${d}s;--t:${t.toFixed(2)}s;--s:${s}px"></span>`;
  }
  return out;
}

/** Ambil emoji paling depan dari deskripsi perintah (mis. "🎮 Game Center"). */
function emojiDepan(teks, cadangan = '🎮') {
  const m = String(teks || '').match(/^[\p{Extended_Pictographic}\u{1F000}-\u{1FAFF}\u2600-\u27BF\uFE0F\u200D]+/u);
  return (m && m[0].trim()) || cadangan;
}

/** Bangun HTML utuh (self-contained) dari blok-blok isi. */
function buatHtml({ judul = 'Mini App', sub = '', blok = [], kaki = '', tema = 'polos', wallpaper = null }) {
  const anime = String(tema).toLowerCase() === 'anime';
  const bagian = (blok || []).map((b) => {
    if (b.tipe === 'hero') {
      return `<div class="hero"><div class="hero-angka">${esc(b.angka)}</div>` +
        `<div class="hero-label">${esc(b.label || '')}</div>` +
        ((b.chip || []).map((c) => `<span class="chip">${esc(c)}</span>`).join('')) + '</div>';
    }
    if (b.tipe === 'kisi') {
      return `<div class="kartu"><div class="judul-kartu">${esc(b.judul || 'Pilihan')}</div><div class="kisi">` +
        (b.item || []).map((it) => {
          const isi = `<span class="ubin-emo">${esc(it.emoji || '🎮')}</span>` +
            `<b>${esc(it.nama)}</b><span class="dim">${esc(it.ket || '')}</span>`;
          /* perintah yang bisa diketuk: disalin ke papan klip (tanpa JS eksternal) */
          return it.salin
            ? `<div class="ubin" role="button" tabindex="0" onclick="salinMin(this,'${esc(it.salin)}')">${isi}</div>`
            : `<div class="ubin">${isi}</div>`;
        }).join('') + '</div></div>';
    }
    if (b.tipe === 'tabel') {
      const rows = b.baris || [];
      const head = rows[0] || [];
      const isi = rows.slice(1);
      return `<div class="kartu"><div class="judul-kartu">${esc(b.judul || 'Tabel')}</div>` +
        '<table><thead><tr>' + head.map((h) => `<th>${esc(h)}</th>`).join('') + '</tr></thead><tbody>' +
        isi.map((r) => '<tr>' + r.map((c) => `<td>${esc(c)}</td>`).join('') + '</tr>').join('') +
        '</tbody></table></div>';
    }
    if (b.tipe === 'daftar') {
      return `<div class="kartu"><div class="judul-kartu">${esc(b.judul || 'Daftar')}</div>` +
        (b.item || []).map((it) =>
          `<div class="row"><span><b>${esc(it.nama)}</b><div class="dim">${esc(it.ket || '')}</div></span>` +
          `<span class="dim">${esc(it.nilai || '')}</span></div>`).join('') + '</div>';
    }
    if (b.tipe === 'teks') {
      return `<div class="kartu"><div class="judul-kartu">${esc(b.judul || 'Info')}</div><div>${esc(b.isi || '').replace(/\n/g, '<br>')}</div></div>`;
    }
    if (b.tipe === 'kode') {
      return `<div class="kartu"><div class="judul-kartu">${esc(b.judul || 'Contoh')}</div><pre>${esc(b.isi || '')}</pre></div>`;
    }
    if (b.tipe === 'tombol') {
      return (b.item || []).map((t) =>
        `<a class="${t.utama ? 'btn' : 'btn2'}" href="${esc(t.url)}" target="_blank" rel="noopener">${esc(t.teks)}</a>`).join('');
    }
    return '';
  }).join('\n');

  return `<!doctype html>
<html lang="id"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="${anime ? '#080a1a' : '#04060c'}">
<meta name="color-scheme" content="dark">
<title>${esc(judul)}</title>
<style>${CSS}${anime ? CSS_ANIME : CSS_PREMIUM}</style>
</head><body${anime ? ' class="tema-anime"' : ''}>
${anime
    ? `<div class="wp-dasar" aria-hidden="true">
  <div class="wp-langit"></div>
  <div class="wp-aurora"></div>
  <div class="wp-bintang"></div>
  <div class="wp-bulan"></div>
  ${wallpaper ? `<div class="wp-foto" style="background-image:url('${esc(wallpaper)}')"></div>` : ''}
  <div class="wp-kabut"></div>
  <div class="wp-kelopak">${kelopakSakura(12)}</div>
  <div class="wp-tirai"></div>
</div>`
    : ''}
${anime ? '' : '<div class="latar"></div><div class="bintang"></div>'}
<div class="kepala">
  <div class="logo">${anime ? '🌸' : '🤖'}</div>
  <div><h1>${esc(judul)}</h1><div class="sub">${esc(sub || (process.env.BOT_NAME || 'EYANVERS'))}</div></div>
</div>
${bagian}
<div class="kaki">${esc(kaki || ((process.env.BOT_NAME || 'EYANVERS') + ' • mini app'))}</div>
<div id="salin-toast"></div>
<script>
function salinMin(el,teks){
  var t=document.getElementById('salin-toast');
  try{
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(teks);}
    else{var a=document.createElement('textarea');a.value=teks;document.body.appendChild(a);a.select();document.execCommand('copy');document.body.removeChild(a);}
    if(t){t.textContent='✅ Perintah tersalin: '+teks;t.className='tampil';setTimeout(function(){t.className='';},1800);}
  }catch(e){ if(t){t.textContent=teks;t.className='tampil';setTimeout(function(){t.className='';},1800);} }
  if(el){el.style.borderColor='#12b76a';setTimeout(function(){el.style.borderColor='';},900);}
}
</script>
</body></html>`;
}

/* --------------------------- penyimpanan halaman ------------------------ */
function pastikanDir() {
  try { fs.mkdirSync(DIR, { recursive: true }); } catch (_) {}
}

function bersihkan() {
  try {
    const isi = fs.readdirSync(DIR);
    const sekarang = Date.now();
    for (const f of isi) {
      const p = path.join(DIR, f);
      try {
        const st = fs.statSync(p);
        if (sekarang - st.mtimeMs > TTL_MS) fs.unlinkSync(p);
      } catch (_) {}
    }
    /* kalau masih kebanyakan, buang yang paling tua */
    const sisa = fs.readdirSync(DIR);
    if (sisa.length > MAKS) {
      sisa.sort((a, b) => fs.statSync(path.join(DIR, a)).mtimeMs - fs.statSync(path.join(DIR, b)).mtimeMs);
      for (const f of sisa.slice(0, sisa.length - MAKS)) {
        try { fs.unlinkSync(path.join(DIR, f)); } catch (_) {}
      }
    }
  } catch (_) {}
}

/** Simpan halaman, kembalikan token. */
function simpan(html) {
  pastikanDir();
  bersihkan();
  const token = crypto.randomBytes(8).toString('hex');
  fs.writeFileSync(path.join(DIR, token + '.html'), String(html));
  return token;
}

const TOKEN = /^[a-f0-9]{16}$/;

/** Ambil halaman berdasarkan token (dipakai server bot & web/server.js). */
function sajikan(token) {
  if (!TOKEN.test(String(token || ''))) return null;
  const p = path.join(DIR, token + '.html');
  try {
    const st = fs.statSync(p);
    if (Date.now() - st.mtimeMs > TTL_MS) return null;
    return fs.readFileSync(p, 'utf8');
  } catch (_) { return null; }
}

function jumlahHalaman() {
  try { return fs.readdirSync(DIR).filter((f) => TOKEN.test(f.replace(/\.html$/, ''))).length; } catch (_) { return 0; }
}

/* ---------------------- wallpaper anime (sumber hidup) ------------------ */
/* Diuji 2026-12-10 dengan User-Agent dari lib/tools.js (tanpa UA → 403):
 *   • wallhaven.cc/api/v1/search  → 200, data[].path (anime landscape 1920x1080)
 *   • nekos.best/api/v2/waifu     → 200, results[0].url (ilustrasi karakter)
 * Hasil disimpan 30 menit supaya tidak memanggil API tiap halaman dibuka. */
const WALLPAPER_TTL = 30 * 60 * 1000;
let cacheWallpaper = { url: null, waktu: 0, sumber: null };

async function ambilWallpaper({ paksa = false } = {}) {
  const mati = String(process.env.MINI_WALLPAPER || '').toLowerCase() === 'off';
  if (mati || process.env.AUDIT_MODE === '1') return null;
  if (!paksa && cacheWallpaper.url && Date.now() - cacheWallpaper.waktu < WALLPAPER_TTL) {
    return cacheWallpaper.url;
  }
  let tools = null;
  try { tools = require('./tools'); } catch (_) {}
  const fetchJSON = tools && tools.fetchJSON;
  if (!fetchJSON) return cacheWallpaper.url || null;

  /* 1) wallhaven — pemandangan anime, cocok jadi latar */
  try {
    const r = await fetchJSON(
      'https://wallhaven.cc/api/v1/search?q=anime%20scenery&categories=010&purity=100&sorting=random&atleast=1920x1080',
      {}, 8000);
    const it = r.json && r.json.data && r.json.data[0];
    if (it && it.path) {
      cacheWallpaper = { url: it.path, waktu: Date.now(), sumber: 'wallhaven' };
      return it.path;
    }
  } catch (_) {}

  /* 2) nekos.best — ilustrasi anime */
  try {
    const r = await fetchJSON('https://nekos.best/api/v2/waifu', {}, 8000);
    const it = r.json && r.json.results && r.json.results[0];
    if (it && it.url) {
      cacheWallpaper = { url: it.url, waktu: Date.now(), sumber: 'nekos.best' };
      return it.url;
    }
  } catch (_) {}

  /* 3) gagal semua: tetap kembalikan cache lama (kalau ada) — halaman tetap
        punya animasi CSS, jadi wallpaper foto hanya bonus. */
  return cacheWallpaper.url || null;
}

function infoWallpaper() {
  return {
    url: cacheWallpaper.url,
    sumber: cacheWallpaper.sumber,
    umurMenit: cacheWallpaper.waktu ? Math.round((Date.now() - cacheWallpaper.waktu) / 60000) : null,
    mati: String(process.env.MINI_WALLPAPER || '').toLowerCase() === 'off',
  };
}

/* ------------------------------- URL publik ---------------------------- */
function urlDasar() {
  const kandidat = [
    process.env.PUBLIC_URL,
    process.env.MINI_BASE_URL,
    process.env.RENDER_EXTERNAL_URL,
    process.env.RAILWAY_PUBLIC_DOMAIN && 'https://' + String(process.env.RAILWAY_PUBLIC_DOMAIN).replace(/^https?:\/\//, ''),
    process.env.WEB_URL,
  ].filter(Boolean);
  if (kandidat.length) return String(kandidat[0]).replace(/\/+$/, '');
  if (process.env.PORT && process.env.HOSTING) return 'http://localhost:' + process.env.PORT;
  return null;
}

/* ------------------------- server mini (opsional) ---------------------- */
let serverMini = null;

function mulaiServer(port) {
  if (serverMini) return serverMini;
  if (String(process.env.MINI_SERVER || '').toLowerCase() === 'off') return null;
  const p = Number(port || process.env.MINI_PORT || 8090);
  try {
    serverMini = http.createServer((req, res) => {
      const u = new URL(req.url, 'http://x');
      const m = u.pathname.match(/^\/mini\/([a-f0-9]{16})$/);
      if (!m) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Halaman mini tidak ditemukan.');
      }
      const html = sajikan(m[1]);
      if (!html) {
        res.writeHead(410, { 'Content-Type': 'text/plain; charset=utf-8' });
        return res.end('Halaman mini sudah kedaluwarsa (maks 2 jam). Minta lagi dari bot.');
      }
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Cache-Control': 'no-store',
      });
      return res.end(html);
    });
    serverMini.on('error', (e) => {
      console.error('[MINI] server gagal:', e.message);
      serverMini = null;
    });
    serverMini.listen(p, '0.0.0.0', () => console.log('[MINI] HTML mini siap di port ' + p));
    /* JANGAN menahan proses tetap hidup: tanpa unref(), audit/tes yang memanggil
       .htmlmini tidak pernah selesai karena server ini menahan event loop. */
    if (typeof serverMini.unref === 'function') serverMini.unref();
  } catch (e) {
    console.error('[MINI] tidak bisa start:', e.message);
    serverMini = null;
  }
  return serverMini;
}

/* --------------------------- pengiriman ke chat ------------------------ */
function dukungNative(sock) {
  if (sock && typeof sock.sendHtmlApp === 'function') return true;
  try {
    const P = require('@whiskeysockets/baileys/WAProto');
    const proto = (P && (P.proto || (P.default && P.default.proto))) || {};
    return !!(proto.HtmlResponseMessage || proto.HtmlSection || (proto.Message && proto.Message.HtmlResponseMessage));
  } catch (_) { return false; }
}

/**
 * Kirim mini app ke chat.
 * @returns {Promise<{tingkat:'native'|'webview'|'teks', token?:string, url?:string}>}
 */
async function kirim(sock, chat, { judul = 'Mini App', html, url, tombol = [], quoted, prefix = '.' }) {
  const isiHtml = html || buatHtml({ judul, blok: [] });
  const token = simpan(isiHtml);
  const dasar = urlDasar();
  const urlHalaman = url || (dasar ? dasar + '/mini/' + token : null);

  /* 1) native: hanya bila library/fork mendukung HTML app */
  if (dukungNative(sock) && typeof sock.sendHtmlApp === 'function') {
    try {
      await sock.sendHtmlApp(chat, { title: judul, html: isiHtml }, quoted ? { quoted } : {});
      return { tingkat: 'native', token, url: urlHalaman || undefined };
    } catch (_) { /* lanjut */ }
  }

  /* 2) webview: tombol nativeFlow open_webview */
  if (urlHalaman) {
    try {
      /* pakai pintu library yang sama dengan AIRich (lib/wa.js) supaya
         fork/alias apa pun tetap konsisten. */
      const waLib = require('./wa').muat();
      const generateWAMessageFromContent = waLib.generateWAMessageFromContent ||
        (waLib.default && waLib.default.generateWAMessageFromContent);
      const buttons = [{
        name: 'open_webview',
        buttonParamsJson: JSON.stringify({
          title: String(judul).slice(0, 24),
          link: { in_app_webview: true, url: urlHalaman },
        }),
      }];
      for (const t of tombol.slice(0, 2)) {
        buttons.push({
          name: 'quick_reply',
          buttonParamsJson: JSON.stringify({ display_text: String(t.teks).slice(0, 22), id: String(t.id) }),
        });
      }
      const konten = {
        viewOnceMessage: {
          message: {
            messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
            interactiveMessage: {
              header: { title: '🧩 ' + (process.env.BOT_NAME || 'EYANVERS'), hasMediaAttachment: false },
              body: { text: `*${judul}*\nHalaman mini siap dibuka di dalam WhatsApp.\n\n${urlHalaman}` },
              footer: { text: 'HTML mini • kedaluwarsa 2 jam' },
              nativeFlowMessage: { buttons },
            },
          },
        },
      };
      const pesan = await generateWAMessageFromContent(chat, konten, { userJid: sock.user && sock.user.id });
      if (typeof sock.relayMessage !== 'function') throw new Error('relayMessage tidak tersedia');
      await sock.relayMessage(chat, pesan.message, {
        messageId: pesan.key.id,
        additionalNodes: [{
          tag: 'biz', attrs: {},
          content: [{
            tag: 'interactive', attrs: { type: 'native_flow', v: '1' },
            content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }],
          }],
        }],
      });
      return { tingkat: 'webview', token, url: urlHalaman };
    } catch (_) { /* lanjut ke teks */ }
  }

  /* 3) teks: URL publik belum diatur */
  const pesan = dasar
    ? `🧩 *${judul}*\nHalaman mini: ${urlHalaman}`
    : `🧩 *${judul}*\nHalaman mini sudah dibuat, tapi URL publik bot belum diatur.\n\n` +
      `Owner tinggal isi salah satu di .env:\n• PUBLIC_URL=https://domain-botkamu\n` +
      `• atau jalankan server mini: MINI_PORT=${process.env.MINI_PORT || 8090}\n\n` +
      `Setelah itu tombol *BUKA* otomatis muncul (nativeFlow open_webview).\n` +
      `Token halaman: ${token}`;
  await sock.sendMessage(chat, { text: pesan }, quoted ? { quoted } : {});
  return { tingkat: 'teks', token, url: urlHalaman || undefined };
}

module.exports = {
  buatHtml, simpan, sajikan, jumlahHalaman, urlDasar,
  mulaiServer, kirim, dukungNative, DIR, TTL_MS,
  ambilWallpaper, infoWallpaper, kelopakSakura, emojiDepan,
};
