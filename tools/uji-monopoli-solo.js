'use strict';
/* ============================================================================
 * UJI MONOPOLI HTML MINI (solo vs bot) — papan standar 40 kotak (Hasbro)
 * Data & tarif HARUS sama dengan arena multiplayer (lib/monopoli-inti.js).
 * Jalankan: node tools/uji-monopoli-solo.js
 * ========================================================================== */
const inti = require('../lib/monopoli-inti');
const gm = require('../lib/game-monopoli');
const arenaMono = require('../lib/arena/monopoli');

let lulus = 0, gagal = 0;
const cek = (n, ok, k = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${n}${k ? ' — ' + k : ''}`); };

const K = inti.KOTAK;

/* ============================== 1. PAPAN ================================ */
{
  cek('papan: 40 kotak', K.length === 40, String(K.length));
  cek('papan: 22 jalan', K.filter((k) => k.jenis === 'jalan').length === 22);
  cek('papan: 4 stasiun', K.filter((k) => k.jenis === 'stasiun').length === 4);
  cek('papan: 2 perusahaan', K.filter((k) => k.jenis === 'perusahaan').length === 2);
  cek('papan: 3 Kesempatan + 3 Dana Umum',
    K.filter((k) => k.jenis === 'kesempatan').length === 3 && K.filter((k) => k.jenis === 'danaumum').length === 3);
  cek('papan: 8 grup warna', Object.keys(inti.GRUP).length === 8, Object.keys(inti.GRUP).join(','));
  cek('papan: uang awal 1500 & gaji START 200', inti.UANG_AWAL === 1500 && inti.GAJI === 200);
  cek('papan: kotak 0 = START, 10 = penjara, 20 = bebas parkir, 30 = masuk penjara',
    K[0].jenis === 'start' && K[10].jenis === 'penjara' && K[20].jenis === 'bebas' && K[30].jenis === 'masukpenjara');
}
{
  const pos = [];
  const unik = new Set();
  for (let i = 0; i < 40; i++) {
    const p = gm.posisiPapan(i);
    pos.push(p);
    unik.add(`${p.r}-${p.c}`);
  }
  cek('tata letak: 40 sel menempati 40 kotak berbeda (tanpa tumpuk)', unik.size === 40, String(unik.size));
  cek('tata letak: semua sel di tepi papan 11×11 (keliling)',
    pos.every((p) => p.r === 1 || p.r === 11 || p.c === 1 || p.c === 11));
  cek('tata letak: START di kanan-bawah, penjara kiri-bawah, bebas parkir kanan-atas',
    JSON.stringify(gm.posisiPapan(0)) === JSON.stringify({ r: 11, c: 11 })
    && JSON.stringify(gm.posisiPapan(10)) === JSON.stringify({ r: 11, c: 1 })
    && JSON.stringify(gm.posisiPapan(20)) === JSON.stringify({ r: 1, c: 1 }));
}

/* ======================== 2. SAMA DENGAN ARENA ========================== */
{
  cek('data: KOTAK solo identik dengan arena multiplayer',
    JSON.stringify(K) === JSON.stringify(arenaMono.KOTAK));
  cek('data: grup & tarif sama (8 grup, 22 jalan)',
    JSON.stringify(inti.GRUP) === JSON.stringify(arenaMono.GRUP));
}

/* ============================== 3. SEWA ================================ */
{
  const pemilik = K.map(() => null);
  const rumah = K.map(() => 0);
  const coklat = inti.GRUP.coklat;
  pemilik[coklat[0]] = 0;
  cek('sewa: jalan biasa = sewa dasar', inti.hitungSewa(K, { kotak: coklat[0], pemilik, rumah, pemain: 1, dadu: 7 }) === 60 * 0 + 2,
    String(inti.hitungSewa(K, { kotak: coklat[0], pemilik, rumah, pemain: 1, dadu: 7 })));
  pemilik[coklat[1]] = 0;
  cek('sewa: grup lengkap = 2× sewa dasar',
    inti.hitungSewa(K, { kotak: coklat[0], pemilik, rumah, pemain: 1, dadu: 7 }) === 4);
  rumah[coklat[0]] = 2;
  cek('sewa: 2 rumah = 30 (tarif resmi)',
    inti.hitungSewa(K, { kotak: coklat[0], pemilik, rumah, pemain: 1, dadu: 7 }) === 30);
  cek('sewa: properti sendiri tidak bayar',
    inti.hitungSewa(K, { kotak: coklat[0], pemilik, rumah, pemain: 0, dadu: 7 }) === 0);
}
{
  const pemilik = K.map(() => null);
  const rumah = K.map(() => 0);
  const st = K.map((k, n) => (k.jenis === 'stasiun' ? n : -1)).filter((n) => n >= 0);
  pemilik[st[0]] = 0;
  cek('stasiun: 1 stasiun = 25', inti.hitungSewa(K, { kotak: st[0], pemilik, rumah, pemain: 1, dadu: 7 }) === 25);
  pemilik[st[1]] = 0;
  pemilik[st[2]] = 0;
  pemilik[st[3]] = 0;
  cek('stasiun: 4 stasiun = 200', inti.hitungSewa(K, { kotak: st[0], pemilik, rumah, pemain: 1, dadu: 7 }) === 200);
  const pr = K.map((k, n) => (k.jenis === 'perusahaan' ? n : -1)).filter((n) => n >= 0);
  pemilik[pr[0]] = 0;
  cek('perusahaan: 1 perusahaan = 4× dadu', inti.hitungSewa(K, { kotak: pr[0], pemilik, rumah, pemain: 1, dadu: 9 }) === 36);
  pemilik[pr[1]] = 0;
  cek('perusahaan: 2 perusahaan = 10× dadu', inti.hitungSewa(K, { kotak: pr[0], pemilik, rumah, pemain: 1, dadu: 9 }) === 90);
  const gadai = K.map(() => false);
  gadai[pr[0]] = true;
  cek('gadai: properti digadai tidak menarik sewa',
    inti.hitungSewa(K, { kotak: pr[0], pemilik, rumah, gadai, pemain: 1, dadu: 9 }) === 0);
}
{
  const pemilik = K.map(() => null);
  const coklat = inti.GRUP.coklat;
  pemilik[coklat[0]] = 0;
  cek('grup lengkap: satu jalan saja belum lengkap',
    inti.grupLengkap(K, pemilik, 'coklat', null) === false);
  pemilik[coklat[1]] = 0;
  cek('grup lengkap: dua jalan satu pemilik = lengkap',
    inti.grupLengkap(K, pemilik, 'coklat', null) === true);
}

/* ============================= 4. KARTU ================================ */
{
  cek('kartu: 12 Kesempatan & 12 Dana Umum', inti.KESEMPATAN.length === 12 && inti.DANA_UMUM.length === 12);
  cek('kartu: ada efek standar (uang, penjara, maju, bebas penjara)',
    inti.KESEMPATAN.some((k) => k.penjara) && inti.KESEMPATAN.some((k) => k.ke === 0)
    && inti.KESEMPATAN.some((k) => k.bebas) && inti.DANA_UMUM.some((k) => k.uang));
}

/* ============================ 5. HALAMAN HTML =========================== */
{
  const html = gm.halamanMonopoli({ nama: 'Ani' });
  require('fs').writeFileSync('/tmp/mono-baru.html', html);
  cek('halaman: menyebut papan standar 40 kotak', /40 kotak/.test(html));
  cek('halaman: 40 sel ditanam (SEL)', /var SEL = \[/.test(html) && (html.match(/"i":\d+/g) || []).length === 40,
    String((html.match(/"i":\d+/g) || []).length));
  cek('halaman: tombol lempar/beli/lewat/bangun/bayar/baru',
    ['lempar', 'beli', 'lewat', 'bangun', 'bayar', 'baru'].every((id) => new RegExp('id="' + id + '"').test(html)));
  cek('halaman: memakai data & fungsi sewa bersama (grupLengkap/hitungSewa)',
    /var grupLengkap = function grupLengkap/.test(html) && /var hitungSewa = function hitungSewa/.test(html));
  cek('halaman: aturan 3× kembar = penjara', /3× kembar/i.test(html) || /tiga dadu kembar/i.test(html));
  cek('halaman: aturan penjara (kembar atau denda 50)', /denda/i.test(html) && /50/.test(html));
  cek('halaman: aturan hotel setelah 4 rumah', /hotel/i.test(html));
  cek('halaman: JUJUR soal lelang & gadai belum ada di mini',
    /lelang/i.test(html) && /gadai/i.test(html) && /arena/i.test(html));
  const urlLuar = (html.replace(/https?:\/\/www\.w3\.org/g, '').match(/https?:\/\//g) || []);
  cek('halaman: tanpa aset luar', urlLuar.length === 0 && !/<img/i.test(html), urlLuar.join(','));
  cek('halaman: tanpa poll', !/sendPoll|poll\s*:/i.test(html));
  cek('halaman: ukuran wajar (< 120 KB)', html.length < 120000, `${(html.length / 1024).toFixed(1)} KB`);
  const div = (html.match(/<div/g) || []).length, tutup = (html.match(/<\/div>/g) || []).length;
  cek('halaman: tag <div> seimbang', div === tutup, `${div}/${tutup}`);
}

console.log(`\n=================================================`);
console.log(` LULUS ${lulus} · GAGAL ${gagal}`);
console.log('=================================================');
process.exit(gagal ? 1 : 0);
