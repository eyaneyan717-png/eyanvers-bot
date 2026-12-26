'use strict';
/* Cek kesiapan Spotify Live: kunci, tier, kuota, dan satu pencarian percobaan.
   Jalankan: node tools/spotify-cek.js  [kata kunci] */
require('../config');
const spotify = require('../lib/spotify');

const baris = (ok, nama, info) => console.log(`${ok ? '✅' : '❌'} ${nama}${info ? ' — ' + info : ''}`);

(async () => {
  const kueri = process.argv[2] || 'melukis senja';
  const s = spotify.status();

  console.log('== Cek Spotify Web API ==');
  baris(s.kunci, 'Client ID & Secret di .env', s.kunci ? 'terpasang' : 'belum diisi (lihat SPOTIFY-SETUP.md)');
  baris(true, 'Tier yang dipakai bot', `${s.tier}${s.tier === 'personal' ? ' (tanpa preview_url → tanpa audio 30 dtk)' : ' (preview_url tersedia → audio 30 dtk)'}`);
  if (s.tier === 'personal') {
    console.log('   → pastikan tier di dashboard memang Personal; kalau Business, setel SPOTIFY_TIER=business.');
    console.log('   → pemilik app Personal wajib Spotify Premium, kalau tidak semua permintaan 403.');
  }
  if (s.kuotaHabisSampai) baris(false, 'Kuota', `sempat QUOTA_EXCEEDED sampai ${s.kuotaHabisSampai}`);

  try {
    const hasil = await spotify.cari(kueri, 3);
    baris(hasil.length > 0, `Pencarian "${kueri}"`, hasil.length ? `${hasil.length} lagu` : 'kosong');
    for (const l of hasil) {
      console.log(`   • ${l.judul} — ${l.artis}${l.menit ? ' · ' + l.menit : ''}${l.preview ? ' · ada preview 30 dtk' : ' · tanpa preview'}`);
    }
    if (hasil[0]) {
      const satu = await spotify.lagu(hasil[0].id);
      baris(!!satu, 'GET /tracks/{id}', satu ? `${satu.judul} · sampul ${satu.sampul ? 'ada' : 'tidak ada'}` : 'gagal');
    }
  } catch (e) {
    baris(false, 'Panggilan API', `${e.kode || ''} ${e.message}`);
    if (e.kode === 'TERLARANG') {
      console.log('   → 403: cek pemilik app Premium, allowlist user (Personal: pemilik + 5), atau scope.');
    }
    if (e.kode === 'KUOTA') console.log('   → Kuota: hentikan panggilan dulu, jangan diulang otomatis.');
  }
})();
