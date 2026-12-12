#!/usr/bin/env node
/**
 * BUAT-BANNER-LIVE — bikin banner LIVE 16:9 (960x540) untuk menu WA.
 *
 * Kenapa file ini ada:
 *   Banner lama di assets/banners-live/ semuanya 540x960 (PORTRAIT).
 *   Di WhatsApp video portrait tampil sebagai strip TIPIS MEMANJANG KE BAWAH —
 *   itu penyebab menu terlihat "lurus ke bawah tipis".
 *
 * Yang dilakukan:
 *   1. ambil foto landscape 16:9
 *   2. efek Ken Burns (zoom + pan halus, 6 detik, 20 fps)
 *   3. overlay RIXX: gradasi arang di atas/bawah, garis emerald, label + titik LIVE
 *   4. encode H.264 siap diputar WA (gifPlayback)
 *
 * Pakai:
 *   node scripts/buat-banner-live.js <foto.jpg> <keluaran.mp4> ["JUDUL ATAS"]
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');

const FF = path.join(__dirname, '..', 'node_modules', 'ffmpeg-static', 'ffmpeg');
const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
const MONO = '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf';

const W = 960, H = 540, DUR = 6, FPS = 20;

function run(bin, args) {
  return new Promise((res, rej) => execFile(bin, args, { timeout: 120000, maxBuffer: 1 << 26 }, e => e ? rej(e) : res()));
}

/** Overlay PNG dengan alpha asli (SVG -> transparan gagal, jadi pakai IM) */
async function buatOverlay(judul) {
  const f = path.join(os.tmpdir(), 'ovl-' + process.pid + '.png');
  const args = [
    '-size', `${W}x${H}`, 'xc:none',
    // gradasi HALUS (bukan kotak)
    '-size', `${W}x190`, 'gradient:#0b0f14B8-#0b0f1400', '-geometry', '+0+0', '-composite',
    '-size', `${W}x330`, 'gradient:#0b0f1400-#0b0f14F2', '-geometry', '+0+210', '-composite',
    // garis emerald atas & bawah
    '-fill', '#00e58f', '-draw', `rectangle 0,0 ${W},4`,
    '-fill', 'rgba(0,229,143,0.55)', '-draw', `rectangle 0,${H - 4} ${W},${H}`,
    // judul
    '-font', FONT, '-pointsize', '14', '-fill', '#00e58f', '-annotate', `+48+${H - 112}`, 'E Y A N V E R S',
    '-font', FONT, '-pointsize', '38', '-fill', '#eef2f7', '-annotate', `+48+${H - 62}`, judul,
    '-font', MONO, '-pointsize', '13', '-fill', '#8b9bb0', '-annotate', `+48+${H - 30}`, 'WALLPAPER BERGERAK · RIXX',
    // penanda LIVE kanan atas
    '-fill', '#00e58f', '-draw', `circle ${W - 30},36 ${W - 30},44`,
    '-font', MONO, '-pointsize', '15', '-fill', '#00e58f', '-annotate', `+${W - 86}+42`, 'LIVE'
  ];
  await run('convert', args).catch(() => {});
  // fallback: overlay tanpa teks
  if (!fs.existsSync(f)) {
    await run('convert', args.concat([f]));
  } else {
    await run('convert', args.concat([f]));
  }
  return f;
}

async function buatBanner(foto, keluar, judul) {
  if (!fs.existsSync(FF)) throw new Error('ffmpeg-static tidak ada: ' + FF);
  const tmp = os.tmpdir();
  const ovl = await buatOverlay(String(judul || 'ANIME · LIVE BANNER').slice(0, 26));
  const raw = path.join(tmp, 'raw-' + process.pid + '.mp4');

  // 1) Ken Burns: zoom 1.00 -> 1.14 + pan pelan
  await run(FF, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-loop', '1', '-i', foto, '-t', String(DUR),
    '-vf', `scale=1200:675,zoompan=z='1.0+0.023*on':x='iw/2-(iw/zoom/2)+((on/${DUR * FPS})*40)':y='ih/2-(ih/zoom/2)-((on/${DUR * FPS})*20)':d=${DUR * FPS}:s=${W}x${H}:fps=${FPS},format=yuv420p`,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', raw
  ]);

  // 2) overlay + fade in
  await run(FF, [
    '-y', '-hide_banner', '-loglevel', 'error',
    '-i', raw, '-loop', '1', '-i', ovl,
    '-filter_complex', '[0:v][1:v]overlay=0:0:format=auto:shortest=1,fade=t=in:st=0:d=0.4,format=yuv420p',
    '-t', String(DUR),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart', keluar
  ]);

  try { fs.unlinkSync(raw); } catch (_) {}
  try { fs.unlinkSync(ovl); } catch (_) {}
  const size = fs.statSync(keluar).size;
  return { keluar, kb: Math.round(size / 1024) };
}

/** cek apakah sebuah mp4 landscape (16:9) atau portrait (penyebab menu "tipis") */
function cekRasio(file) {
  const { execFileSync } = require('child_process');
  let out = '';
  try {
    out = execFileSync(FF, ['-hide_banner', '-i', file], { stdio: ['ignore', 'ignore', 'pipe'] }).toString();
  } catch (e) { out = String(e.stderr || ''); }
  const m = out.match(/(\d{2,4})x(\d{2,4})/);
  if (!m) return null;
  const w = +m[1], h = +m[2];
  return { w, h, rasio: +(w / h).toFixed(2), landscape: w > h };
}

module.exports = { buatBanner, cekRasio, buatOverlay };

if (require.main === module) {
  const [foto, keluar, judul] = process.argv.slice(2);
  if (!foto || !keluar) {
    console.log('Pakai: node scripts/buat-banner-live.js <foto.jpg> <keluaran.mp4> ["JUDUL"]');
    process.exit(1);
  }
  buatBanner(foto, keluar, judul)
    .then(r => {
      const c = cekRasio(r.keluar);
      console.log(`✅ ${path.basename(r.keluar)}  ${r.kb} KB  ${c.w}x${c.h} (${c.landscape ? 'LANDSCAPE 16:9 ✅' : 'PORTRAIT ❌'})`);
    })
    .catch(e => { console.error('❌', e.message); process.exit(1); });
}
