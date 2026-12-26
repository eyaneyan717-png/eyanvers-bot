'use strict';
/* Cek jalur Spotify mana yang hidup di server ini.
   Jalankan: node tools/spotify-cek.js */
const sp = require('../lib/spotify');

const baris = (ok, nama, info) => console.log(`${ok ? '✅' : '❌'} ${nama}${info ? ' — ' + info : ''}`);

(async () => {
  console.log('== Cek Spotify ==');

  const key = !!(process.env.SPOTIFY_ID && process.env.SPOTIFY_SECRET);
  baris(key, 'API key (.env: SPOTIFY_ID + SPOTIFY_SECRET)', key ? 'terpasang' : 'belum diisi (opsional)');

  const tok = await sp.token().catch(() => null);
  baris(!!tok, 'Token Spotify', tok ? 'token anonim/web player berhasil didapat' : 'diblokir dari server ini → pencarian kata kunci pakai cadangan');

  const embed = await sp.dariId('4cOdK2wGLETKBW3PvgPWqT').catch(() => null);
  baris(!!embed && !!embed.preview, 'Halaman embed (tanpa key)', embed ? `${embed.judul} — ${embed.artis}${embed.preview ? ', preview 30 dtk OK' : ', tanpa preview'}` : 'gagal');

  const tautan = await sp.dariTautan('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT');
  baris(!!tautan, 'Tautan Spotify langsung', tautan ? tautan.judul : 'gagal');

  const cari = await sp.cari('melukis senja').catch(() => []);
  baris(cari.length > 0, 'Pencarian kata kunci lewat Spotify', cari.length ? `${cari.length} hasil` : 'kosong → isi SPOTIFY_ID/SECRET kalau mau hasil Spotify penuh');
  if (cari[0]) console.log('   contoh:', cari[0].judul, '—', cari[0].artis);
})();
