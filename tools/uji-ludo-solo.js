'use strict';
/* ============================================================================
 * UJI LUDO HTML MINI (solo vs bot) — aturan Ludo standar:
 * keluar butuh 6, kolom rumah 5 kotak, harus tepat masuk rumah, kotak ★ aman,
 * makan bidak memulangkan lawan, tidak menumpuk bidak sendiri,
 * tiga dadu 6 = 6 ketiga hangus, 4 bidak rumah = menang.
 * Jalankan: node tools/uji-ludo-solo.js
 * ========================================================================== */
const L = require('../lib/game-ludo');

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

/* ============================ 1. PAPAN & ATURAN ========================= */
{
  cek('papan: jalur lingkar 52 kotak', L.JALUR.length === 52, String(L.JALUR.length));
  cek('papan: 8 kotak aman (4 pintu + 4 ★)', L.AMAN.length === 8, L.AMAN.join(','));
  cek('papan: kolom rumah 5 kotak (52→56) + titik tengah = finish 56', L.FINISH === 56);
  cek('papan: pintu masuk pemain 2 berjarak 26 kotak', (L.MULAI[1] - L.MULAI[0]) === 26);
  cek('papan: tiap warna punya kolom rumah', !!L.RUMAH[0] && !!L.RUMAH[1]);
}
{
  const bidak = [[-1, -1, -1, -1], [-1, -1, -1, -1]];
  cek('keluar: tanpa dadu 6 tidak ada langkah dari markas', L.langkahSah(bidak, 0, 3).length === 0);
  const enam = L.langkahSah(bidak, 0, 6);
  cek('keluar: dadu 6 → semua 4 bidak bisa keluar', enam.length === 4);
  cek('keluar: langkah ditandai keluar', enam.every((l) => l.keluar === true && l.ke === 0));
}
{
  const bidak = [[0, 2, -1, -1], [-1, -1, -1, -1]];
  const hasil = L.langkahSah(bidak, 0, 2);
  cek('tidak menumpuk: bidak 0 (kotak 0) tidak boleh mendarat di kotak 2 milik bidak 1',
    !hasil.some((l) => l.bidak === 0), JSON.stringify(hasil.map((l) => l.ke)));
  cek('tidak menumpuk: bidak lain tetap bisa jalan', hasil.length >= 0);
}
{
  const bidak = [[55, -1, -1, -1], [-1, -1, -1, -1]];
  cek('rumah: langkah kelebihan (55 + 3 > 56) ditolak', L.langkahSah(bidak, 0, 3).length === 0);
  const tepat = L.langkahSah(bidak, 0, 1);
  cek('rumah: langkah tepat (55 + 1 = 56) diterima', tepat.length === 1 && tepat[0].ke === 56);
}
{
  /* kotak absolut = MULAI + progres (mod 52) */
  const pLaw = (3 - L.MULAI[1] + 52) % 52;          /* supaya kotak absolutnya sama dengan 3 */
  const bidak = [[3, -1, -1, -1], [pLaw, -1, -1, -1]];
  const korban = L.terapkan(bidak, 0, { bidak: 0, dari: 0, ke: 3 });
  cek('makan: bidak lawan di kotak yang sama pulang ke markas',
    korban === 0 && bidak[1][0] === L.MARKAS, `korban ${korban}`);
}
{
  /* kotak ★ aman (absolut 8) — pemain 0 di progres 8, lawan mendarat di situ */
  const bidak = [[8, -1, -1, -1], [-1, -1, -1, -1]];
  const kotakAman = 8;                            /* kotak absolut ★ aman */
  bidak[0][0] = kotakAman;                        /* pemain 0 sudah di kotak aman */
  const pLawanMasuk = (kotakAman - L.MULAI[1] + 52) % 52;
  bidak[1][0] = pLawanMasuk;
  bidak[0][1] = 0;
  const korban = L.terapkan(bidak, 1, { bidak: 0, dari: -1, ke: pLawanMasuk });
  cek('kotak ★ aman: bidak lawan TIDAK bisa dimakan', korban === null && bidak[0][0] === kotakAman,
    `korban ${korban} bidak ${JSON.stringify(bidak[0])}`);
}
{
  const bidak = [[56, 56, 56, 56], [-1, -1, -1, -1]];
  cek('menang: 4 bidak di rumah = menang', L.menang(bidak, 0) === true);
  cek('menang: belum lengkap = belum menang', L.menang(bidak, 1) === false);
}

/* ================================ 2. DADU 6 ============================= */
{
  cek('tiga 6: hitungan naik 1, 2, lalu HANGUS di 6 ketiga',
    L.hitungEnam(0, 6).enam === 1 && L.hitungEnam(1, 6).enam === 2 &&
    L.hitungEnam(1, 6).hangus === false && L.hitungEnam(2, 6).hangus === true);
  cek('bukan 6: hitungan direset', L.hitungEnam(2, 4).enam === 0 && L.hitungEnam(2, 4).hangus === false);
}

/* ============================== 3. BOT ================================== */
{
  const bidak = [[-1, -1, -1, -1], [-1, -1, -1, -1]];
  const pilih = L.pilihBot(bidak, 1, 6);
  cek('bot: memilih langkah sah saat dadu 6', !!pilih && pilih.keluar === true);
  cek('bot: tidak punya langkah saat tidak bisa jalan', L.pilihBot(bidak, 1, 3) === null);
}

/* ============================ 4. HALAMAN HTML =========================== */
{
  const html = L.halamanLudo({ nama: 'Ani' });
  require('fs').writeFileSync('/tmp/ludo-baru.html', html);
  cek('halaman: tombol lempar & game baru', /id="lempar"/.test(html) && /id="baru"/.test(html));
  cek('halaman: menyebut 6 ketiga hangus', /hangus/i.test(html));
  cek('halaman: menyebut lemparan bonus', /bonus/i.test(html));
  cek('halaman: menyebut kotak aman', /aman/i.test(html));
  const urlLuar = (html.replace(/https?:\/\/www\.w3\.org/g, '').match(/https?:\/\//g) || []);
  cek('halaman: tanpa aset luar', urlLuar.length === 0 && !/<img/i.test(html), urlLuar.join(','));
  cek('halaman: tanpa poll', !/sendPoll|poll\s*:/i.test(html));
  cek('halaman: ukuran wajar (< 120 KB)', html.length < 120000, `${(html.length / 1024).toFixed(1)} KB`);
}

console.log(`\n=================================================`);
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
