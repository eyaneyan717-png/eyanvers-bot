'use strict';
/* ============================================================================
 * MENU DASHBOARD — kartu `.menu` yang MIRIP dengan menu bot di video TikTok
 * (https://vt.tiktok.com/ZStdg9fbc/ — Rixx Bot, "Premium WhatsApp Experience").
 *
 * Apa yang dilihat di video itu (diperiksa frame-per-frame dari videonya):
 *   1. satu kartu gelap membulat,
 *   2. di dalamnya ada GAMBAR ANIME (wallpaper) menempel di badan kartu,
 *   3. judul bot + sapaan, lalu GRID 2×2 berisi STATUS / MODE / TOTAL FITUR /
 *      RUNTIME,
 *   4. baris CUACA (kota + kondisi + suhu),
 *   5. baris JAM HIJAU yang BERJALAN SENDIRI (21:56:03 → :06 → :09) dan
 *      RUNTIME yang ikut bertambah (3m 54d → 3m 57d → 4m 0d),
 *   6. baris tips, lalu kaki "By ... • Premium WhatsApp Experience",
 *   7. pesan kedua berisi tombol "📂 BUKA MENU".
 *
 * Poin 3–6 tidak mungkin dibuat dengan gambar PNG (kartu WhatsApp diam) —
 * itulah sebabnya video itu memakai HTML di dalam bubble. Modul ini membuat
 * HTML itu, dan `commands/menu.js` mengirimnya lewat `lib/htmlgame.js`
 * (GenAIaeacdsnwHtmlPrimitive) sehingga jam & runtime benar-benar berdetak.
 *
 * WALLPAPER: video JSON Pexels/Pixabay tidak bisa dipasang langsung di HTML
 * (butuh alamat publik). Jadi bingkai pertama videonya diekstrak, ditaruh
 * sebagai data-URI, lalu diberi animasi ken-burns + kilau + partikel CSS —
 * hasilnya "hidup" tanpa perlu hosting. Kalau videonya kecil (< 1,2 MB base64)
 * videonya sendiri ikut ditanam sebagai <video autoplay muted loop>.
 *
 * Halaman 100% mandiri: tanpa font/gambar/CDN eksternal.
 * ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');

const BATAS_VIDEO_B64 = 1200 * 1024;

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** Ambil satu bingkai dari MP4 (buffer) → JPEG buffer. Gagal = null. */
async function bingkaiJpeg(mp4, { lebar = 720 } = {}) {
  if (!mp4 || !Buffer.isBuffer(mp4)) return null;
  let tools = null;
  try { tools = require('./tools'); } catch (_) { return null; }
  if (!tools || !tools.ffmpeg) return null;
  const id = Date.now() + '-' + Math.random().toString(36).slice(2);
  const masuk = path.join(os.tmpdir(), 'dash-' + id + '.mp4');
  const keluar = path.join(os.tmpdir(), 'dash-' + id + '.jpg');
  try {
    fs.writeFileSync(masuk, mp4);
    await tools.ffmpeg([
      '-y', '-ss', '0.6', '-i', masuk, '-frames:v', '1',
      '-vf', `scale=${lebar}:-2:flags=lanczos`,
      '-q:v', '4', keluar,
    ]);
    const out = fs.readFileSync(keluar);
    return out.length > 3000 ? out : null;
  } catch (_) {
    return null;
  } finally {
    for (const f of [masuk, keluar]) { try { fs.unlinkSync(f); } catch (_) {} }
  }
}

function dataUri(buf, mime) {
  if (!buf) return '';
  return `data:${mime};base64,${Buffer.from(buf).toString('base64')}`;
}

/**
 * Susun halaman dashboard menu.
 *
 * @param {object} o
 * @param {string} o.judul        nama bot (mis. "EYANVERS BOT")
 * @param {string} o.sapaan       "Halo, Eyan! Mau dibantu apa hari ini?"
 * @param {string} o.status       nilai kotak STATUS (mis. "👑 Owner")
 * @param {string} o.mode         nilai kotak MODE (mis. "Group")
 * @param {string} o.total        jumlah fitur
 * @param {string} o.runtime      runtime awal (mis. "3m 51d")
 * @param {number} o.uptimeDetik  supaya runtime di halaman ikut berjalan
 * @param {string} o.cuaca        baris cuaca (opsional)
 * @param {string} o.tips         baris tips di dalam kartu
 * @param {string} o.kaki         teks kaki kartu
 * @param {Buffer} [o.video]      wallpaper MP4 (opsional → ditanam bila kecil)
 * @param {Buffer} [o.gambar]     gambar diam (dipakai bila video tidak ada)
 */
function halamanMenu(o = {}) {
  const judul = esc(o.judul || 'EYANVERS BOT');
  const sapaan = esc(o.sapaan || 'Mau dibantu apa hari ini?');
  const status = esc(o.status || 'Owner');
  const mode = esc(o.mode || 'Group');
  const total = esc(o.total == null ? '-' : o.total);
  const runtime = esc(o.runtime || '-');
  const cuaca = esc(o.cuaca || '');
  const tips = esc(o.tips || '');
  const kaki = esc(o.kaki || '');
  const uptimeDetik = Math.max(0, Math.round(Number(o.uptimeDetik) || 0));

  const vid = o.video ? dataUri(o.video, 'video/mp4') : '';
  const pakaiVideo = !!vid && vid.length <= BATAS_VIDEO_B64;
  const gambar = o.gambar ? dataUri(o.gambar, 'image/jpeg') : '';

  const media = pakaiVideo
    ? `<video class="wp-media" src="${vid}" autoplay muted loop playsinline></video>`
    : (gambar
      ? `<img class="wp-media" src="${gambar}" alt="wallpaper">`
      : '<div class="wp-media wp-kosong"></div>');

  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1">
<title>${judul} — Menu</title>
<style>
 *{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
 html,body{margin:0;padding:0;min-height:100%;background:#05080f;color:#e9eefb;
   font:15px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:hidden}
 /* latar halaman (di luar kartu) — senada dengan kartu game HTML lain */
 .latar{position:fixed;inset:-20%;z-index:0;
   background:radial-gradient(circle at 18% 16%,#1a2650 0%,transparent 55%),
   radial-gradient(circle at 82% 24%,#3a1b4e 0%,transparent 52%),
   linear-gradient(160deg,#06090f,#0a0f1e 60%,#0d0b18);
   animation:geser 20s ease-in-out infinite alternate}
 @keyframes geser{from{transform:translate3d(-1.5%,-1.5%,0) scale(1.02)}
   to{transform:translate3d(1.5%,1.5%,0) scale(1.07)}}
 .bungkus{position:relative;z-index:1;max-width:460px;margin:0 auto;padding:12px 10px 22px}

 /* ===== KARTU ===== */
 .kartu{background:#0d1218;border:1px solid #1b232f;border-radius:16px;overflow:hidden;
   box-shadow:0 18px 44px rgba(0,0,0,.6)}
 .wp{position:relative;height:170px;overflow:hidden;background:#0a0f16}
 .wp-media{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;
   animation:kenburns 24s ease-in-out infinite alternate}
 @keyframes kenburns{from{transform:scale(1.04) translate3d(-1%,-1%,0)}
   to{transform:scale(1.16) translate3d(1.5%,1.5%,0)}}
 .wp-kosong{background:linear-gradient(135deg,#16233d,#2b1b3d 55%,#0d2a2b);
   animation:kenburns 24s ease-in-out infinite alternate}
 /* kilau bergerak di atas wallpaper = kesan "live" walau gambarnya diam */
 .wp-kilau{position:absolute;inset:0;pointer-events:none;
   background:linear-gradient(115deg,transparent 30%,rgba(255,255,255,.14) 48%,transparent 62%);
   background-size:280% 280%;animation:kilau 7s linear infinite}
 @keyframes kilau{from{background-position:120% 0}to{background-position:-40% 0}}
 .wp-tirai{position:absolute;inset:0;pointer-events:none;
   background:linear-gradient(to bottom,rgba(13,18,24,0) 45%,rgba(13,18,24,.75) 78%,#0d1218 100%)}
 .wp-partikel{position:absolute;inset:0;pointer-events:none;opacity:.75;
   background-image:radial-gradient(1.6px 1.6px at 18% 30%,#fff,transparent),
   radial-gradient(1.6px 1.6px at 68% 18%,#fff,transparent),
   radial-gradient(1.6px 1.6px at 42% 64%,#fff,transparent),
   radial-gradient(1.6px 1.6px at 86% 52%,#fff,transparent),
   radial-gradient(1.6px 1.6px at 10% 78%,#fff,transparent);
   animation:kelip 4.5s ease-in-out infinite alternate}
 @keyframes kelip{from{opacity:.2}to{opacity:.8}}

 .isi{padding:14px 14px 16px}
 h1{margin:0;font-size:17px;letter-spacing:.2px;font-weight:800}
 h1 .titik{color:#39d98a}
 .sapa{margin:6px 0 12px;font-size:13px;color:#a8b6d0}
 .grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}
 .sel{border:1px solid #1e2836;background:#101722;border-radius:11px;padding:8px 10px;
   min-height:52px;display:flex;flex-direction:column;justify-content:center;gap:2px}
 .sel .label{font-size:9.5px;letter-spacing:.12em;color:#71809b;text-transform:uppercase}
 .sel b{font-size:13.5px;font-weight:700;color:#f2f6ff;white-space:nowrap;overflow:hidden;
   text-overflow:ellipsis}
 .baris{margin-top:9px;border:1px solid #1e2836;background:#101722;border-radius:11px;
   padding:9px 11px;font-size:12.5px;color:#cfd9ec;display:flex;align-items:center;gap:8px}
 .baris .label{font-size:9.5px;letter-spacing:.12em;color:#71809b;text-transform:uppercase;
   display:block;margin-bottom:2px}
 .baris .isi2{flex:1;min-width:0}
 .jam{background:linear-gradient(180deg,#0d2a20,#0b2318);border-color:#1c4a34}
 .jam b{font-size:19px;font-weight:800;color:#eafff4;letter-spacing:.5px;
   font-variant-numeric:tabular-nums}
 .jam .kanan{margin-left:auto;text-align:right;font-size:11px;color:#8fb8a3;line-height:1.25}
 .detik{color:#39d98a}
 .kaki{margin-top:12px;text-align:center;font-size:10.5px;color:#6b7a93;line-height:1.5}
 .kaki b{color:#9fb0cc;font-weight:600}
 @media (max-width:360px){.wp{height:150px}h1{font-size:16px}}
</style>
</head>
<body>
<div class="latar"></div>
<div class="bungkus">
  <div class="kartu">
    <div class="wp">
      ${media}
      <div class="wp-kilau"></div>
      <div class="wp-partikel"></div>
      <div class="wp-tirai"></div>
    </div>
    <div class="isi">
      <h1>${judul}<span class="titik">.</span></h1>
      <p class="sapa">👋 ${sapaan}</p>

      <div class="grid">
        <div class="sel"><span class="label">Status</span><b>${status}</b></div>
        <div class="sel"><span class="label">Mode</span><b>${mode}</b></div>
        <div class="sel"><span class="label">Total fitur</span><b>${total}</b></div>
        <div class="sel"><span class="label">Runtime</span><b id="runtime">${runtime}</b></div>
      </div>

      ${cuaca ? `<div class="baris"><span>📍</span><div class="isi2">${cuaca}</div></div>` : ''}

      <div class="baris jam">
        <span>⏱</span>
        <b id="jam">--:--<span class="detik">:--</span></b>
        <div class="kanan"><span id="tanggal">memuat…</span></div>
      </div>

      ${tips ? `<div class="baris"><span>🎮</span><div class="isi2">${tips}</div></div>` : ''}

      <div class="kaki">
        Tap <b>📂 BUKA MENU</b> di pesan berikutnya, atau ketik <b>${esc(o.prefix || '.')}menu &lt;kategori&gt;</b><br>
        ${kaki || '&nbsp;'}
      </div>
    </div>
  </div>
</div>

<script>
(function(){
  'use strict';
  var HARI = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
  var BULAN = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
  var dua = function(n){ return (n < 10 ? '0' : '') + n; };
  var elJam = document.getElementById('jam');
  var elTgl = document.getElementById('tanggal');
  var elRun = document.getElementById('runtime');
  var mulai = Date.now() - (${uptimeDetik} * 1000);

  /* runtime ikut bertambah seperti di video (3m 54d -> 3m 57d -> 4m 0d) */
  function runtimeTeks(ms){
    var s = Math.floor(ms / 1000);
    var hari = Math.floor(s / 86400);
    var jam = Math.floor((s % 86400) / 3600);
    var menit = Math.floor((s % 3600) / 60);
    if (hari > 0) return hari + 'h ' + jam + 'j';
    if (jam > 0) return jam + 'j ' + menit + 'm';
    return menit + 'm ' + (s % 60) + 'd';
  }

  function detak(){
    var d = new Date();
    if (elJam) elJam.innerHTML = dua(d.getHours()) + ':' + dua(d.getMinutes()) +
      '<span class="detik">:' + dua(d.getSeconds()) + '</span>';
    if (elTgl) elTgl.textContent = HARI[d.getDay()] + ', ' + d.getDate() + ' ' +
      BULAN[d.getMonth()] + ' ' + d.getFullYear();
    if (elRun) elRun.textContent = runtimeTeks(Date.now() - mulai);
  }
  detak();
  setInterval(detak, 1000);
})();
</script>
</body>
</html>`;
}

module.exports = { halamanMenu, bingkaiJpeg, BATAS_VIDEO_B64, dataUri };
