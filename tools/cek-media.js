'use strict';
/* ============================================================================
 * CEK WALLPAPER LIVE — kenapa kartu tampil FOTO, bukan video?
 *
 * Jalankan: node tools/cek-media.js
 * Keluar kode 0 kalau video bisa di-stream lewat URL (kartu = video).
 * ========================================================================== */

const fs = require('fs');
const path = require('path');
const mp = require('../lib/media-publik');

const BERKAS = path.join(__dirname, '..', 'assets', 'wallpaper', 'anime-loop.mp4');

async function utama() {
  const dasar = mp.urlDasar();
  console.log('— CEK WALLPAPER LIVE —');
  console.log('berkas video :', fs.existsSync(BERKAS)
    ? path.relative(path.join(__dirname, '..'), BERKAS) + ' (' + Math.round(fs.statSync(BERKAS).size / 1024) + ' KB)'
    : 'TIDAK ADA (jalankan: node tools/buat-wallpaper-anime.js)');

  if (!dasar) {
    console.log('alamat publik : KOSONG');
    console.log('\n❌ KARTU AKAN TAMPIL FOTO (poster), BUKAN VIDEO.');
    console.log('   Sebabnya: tanpa alamat publik, videonya ditanam sebagai base64 dan');
    console.log('   webview WhatsApp menolaknya → yang tampil cuma bingkai pertama.');
    console.log('\n✅ Cara memperbaiki:');
    console.log('   1. Jalankan web server bot (web/server.js) supaya rute /media/ hidup.');
    console.log('   2. Isi .env:');
    console.log('        PUBLIC_URL=https://alamat-publik-bot-kamu');
    console.log('   3. Ulangi cek ini: node tools/cek-media.js');
    return 1;
  }

  console.log('alamat publik :', dasar);
  const url = dasar + '/media/wallpaper.mp4';
  console.log('uji unduh    :', url);
  try {
    const r = await fetch(url, { headers: { range: 'bytes=0-1023' } });
    if (!r.ok && r.status !== 206) throw new Error('HTTP ' + r.status);
    const buf = Buffer.from(await r.arrayBuffer());
    const mp4 = buf.slice(0, 8).toString('latin1').includes('ftyp');
    console.log('status       :', r.status, '| ' + buf.length + ' byte', '| header mp4:', mp4 ? 'YA' : 'TIDAK');
    if (!mp4) throw new Error('balasan bukan video mp4 — alamat salah?');
    console.log('\n✅ KARTU AKAN MENAMPILKAN VIDEO (di-stream dari', dasar + '/media/)');
    return 0;
  } catch (e) {
    console.log('status       : GAGAL —', e.message);
    console.log('\n❌ Alamat publik ada, tapi /media/ tidak bisa diakses.');
    console.log('   Pastikan web/server.js jalan di balik alamat itu dan folder tmp/media bisa dibaca.');
    return 1;
  }
}

utama().then((kode) => process.exit(kode));
