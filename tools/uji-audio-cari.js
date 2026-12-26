'use strict';
/* ============================================================================
 * UJI AUDIO-CARI + SAMPUL KARTU
 *
 * Yang diuji:
 *   1. cariAudio() menemukan potongan audio dari iTunes (tanpa kunci API)
 *   2. cariDaftar() memberi bentuk data yang sama dengan spotify.cari()
 *   3. ambilGambar() benar-benar mengunduh gambar dari URL (penyebab kartu
 *      hitam kosong: sharp() tidak bisa membuka URL)
 *   4. layarPutar() menghasilkan JPEG > 100 KB (artinya sampul + latar blur
 *      ikut tergambar, bukan kotak hitam)
 *
 * Butuh internet. Jalankan: node tools/uji-audio-cari.js
 * ========================================================================== */
const sharp = require('sharp');
const audioCari = require('../lib/audio-cari');
const ui = require('../lib/spotify-ui');

let lulus = 0, gagal = 0;
function cek(nama, ok, info = '') {
  if (ok) { lulus++; console.log('✅ ' + nama + (info ? ' — ' + info : '')); }
  else { gagal++; console.log('❌ ' + nama + (info ? ' — ' + info : '')); }
}

(async () => {
  /* ---------------- 1: cariAudio ---------------- */
  let hasil = null;
  try { hasil = await audioCari.cariAudio({ judul: 'Melukis Senja', artis: 'Budi Doremi' }); } catch (_) {}
  cek('cariAudio: potongan audio ditemukan tanpa kunci API',
    !!(hasil && hasil.url && /^https?:/i.test(hasil.url)),
    hasil ? `${hasil.sumber} · ${hasil.judul} — ${hasil.artis}` : 'tidak ada');

  let audioBuf = null;
  try { audioBuf = await audioCari.unduh(hasil.url); } catch (_) {}
  cek('cariAudio: audio benar-benar bisa diunduh (>100 KB)',
    !!(audioBuf && audioBuf.length > 100 * 1024),
    audioBuf ? `${Math.round(audioBuf.length / 1024)} KB` : 'gagal unduh');

  /* ---------------- 2: cariDaftar ---------------- */
  const daftar = await audioCari.cariDaftar('melukis senja', 3).catch(() => []);
  const bentukOk = daftar.length > 0 && daftar.every((x) => 'judul' in x && 'artis' in x && 'preview' in x && 'sampul' in x);
  cek('cariDaftar: bentuk data sama dengan spotify.cari()', bentukOk,
    daftar.map((x) => `${x.judul}${x.preview ? ' [audio]' : ''}`).join(' · ') || 'kosong');
  cek('cariDaftar: hasil teratas = lagu yang diminta (artis asli di atas)',
    !!(daftar[0] && audioCari.cocok('melukis senja', daftar[0]) >= 0.35),
    daftar[0] ? `${daftar[0].judul} — ${daftar[0].artis} · skor ${audioCari.cocok('melukis senja', daftar[0]).toFixed(2)}` : '-');
  cek('cariDaftar: semua hasil punya tautan audio',
    daftar.length > 0 && daftar.every((x) => !!x.preview),
    `${daftar.filter((x) => x.preview).length}/${daftar.length}`);

  /* ---------------- 3: ambilGambar ---------------- */
  const urlSampul = (daftar[0] && daftar[0].sampul) || 'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/22/8f/6a/228f6a88-8deb-9b2c-90f2-f76005a681ea/810009356929_Cover.jpg/600x600bb.jpg';
  const bufGambar = await ui.ambilGambar(urlSampul).catch(() => null);
  cek('ambilGambar: URL sampul diunduh jadi Buffer', !!(bufGambar && bufGambar.length > 1000),
    bufGambar ? `${Math.round(bufGambar.length / 1024)} KB` : 'gagal');

  const meta = bufGambar ? await sharp(bufGambar).metadata().catch(() => null) : null;
  cek('ambilGambar: berkasnya gambar sah (bukan HTML error)',
    !!(meta && meta.width >= 100),
    meta ? `${meta.format} ${meta.width}×${meta.height}` : '-');

  /* ---------------- 4: kartu Now Playing ---------------- */
  const kartu = await ui.layarPutar({
    lagu: {
      judul: (daftar[0] && daftar[0].judul) || 'Melukis Senja',
      artis: (daftar[0] && daftar[0].artis) || 'Budi Doremi',
      menit: '4:11',
      sampul: urlSampul,
    },
    jumlah: daftar.length, progres: 62, durasi: 251,
  }).catch(() => null);
  cek('layarPutar: kartu berisi sampul + latar blur (>100 KB)', !!(kartu && kartu.length > 100 * 1024),
    kartu ? `${Math.round(kartu.length / 1024)} KB` : 'gagal');

  const kartuPolos = await ui.layarPutar({
    lagu: { judul: 'Tanpa Sampul', artis: 'Uji', menit: '3:00', sampul: null }, jumlah: 0, durasi: 180,
  }).catch(() => null);
  cek('layarPutar: tetap jalan walau tanpa sampul (tidak galat)', !!kartuPolos,
    kartuPolos ? `${Math.round(kartuPolos.length / 1024)} KB` : 'gagal');
  cek('layarPutar: kartu bersampul jauh lebih besar dari kartu polos (bukti gambarnya benar-benar ada)',
    !!(kartu && kartuPolos && kartu.length > kartuPolos.length * 1.5),
    kartu && kartuPolos ? `${Math.round(kartu.length / 1024)} KB vs ${Math.round(kartuPolos.length / 1024)} KB` : '-');

  /* ---------------- 5: layar cari ---------------- */
  const kartuCari = await ui.layarCari({ kueri: 'melukis senja', hasil: daftar }).catch(() => null);
  cek('layarCari: daftar hasil dengan sampul tergambar', !!(kartuCari && kartuCari.length > 40 * 1024),
    kartuCari ? `${Math.round(kartuCari.length / 1024)} KB` : 'gagal');

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
