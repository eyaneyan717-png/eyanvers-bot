'use strict';
/* ============================================================================
 * DATA & ATURAN MONOPOLI (satu sumber untuk arena multiplayer DAN halaman
 * HTML mini solo) — mengikuti **Monopoli standar (Hasbro)**.
 *
 * Owner: *"yang lain html mini juga masih nggak sesuai"* — halaman solo dulu
 * memakai papan karangan 20 kotak dengan sewa 30%. Sekarang papan 40 kotak
 * yang sama dengan arena: 22 jalan (8 grup warna), 4 stasiun, 2 perusahaan,
 * 3 Kesempatan, 3 Dana Umum, 2 pajak, penjara, bebas parkir, masuk penjara.
 * ========================================================================== */

const KOTAK = [
  { nama: 'START', jenis: 'start' },
  { nama: 'Jl. Malioboro', jenis: 'jalan', grup: 'coklat', harga: 60, sewa: [2, 10, 30, 90, 160, 250], rumah: 50 },
  { nama: 'Dana Umum', jenis: 'danaumum' },
  { nama: 'Jl. Braga', jenis: 'jalan', grup: 'coklat', harga: 60, sewa: [4, 20, 60, 180, 320, 450], rumah: 50 },
  { nama: 'Pajak Penghasilan', jenis: 'pajak', nilai: 200 },
  { nama: 'Stasiun Jakarta', jenis: 'stasiun', harga: 200 },
  { nama: 'Jl. Cihampelas', jenis: 'jalan', grup: 'biruMuda', harga: 100, sewa: [6, 30, 90, 270, 400, 550], rumah: 50 },
  { nama: 'Kesempatan', jenis: 'kesempatan' },
  { nama: 'Jl. Riau', jenis: 'jalan', grup: 'biruMuda', harga: 100, sewa: [6, 30, 90, 270, 400, 550], rumah: 50 },
  { nama: 'Jl. Merdeka', jenis: 'jalan', grup: 'biruMuda', harga: 120, sewa: [8, 40, 100, 300, 450, 600], rumah: 50 },
  { nama: 'Penjara / Kunjungan', jenis: 'penjara' },
  { nama: 'Jl. Gajah Mada', jenis: 'jalan', grup: 'pink', harga: 140, sewa: [10, 50, 150, 450, 625, 750], rumah: 100 },
  { nama: 'Perusahaan Listrik', jenis: 'perusahaan', harga: 150 },
  { nama: 'Jl. Pemuda', jenis: 'jalan', grup: 'pink', harga: 140, sewa: [10, 50, 150, 450, 625, 750], rumah: 100 },
  { nama: 'Jl. Diponegoro', jenis: 'jalan', grup: 'pink', harga: 160, sewa: [12, 60, 180, 500, 700, 900], rumah: 100 },
  { nama: 'Stasiun Bandung', jenis: 'stasiun', harga: 200 },
  { nama: 'Jl. Asia Afrika', jenis: 'jalan', grup: 'oranye', harga: 180, sewa: [14, 70, 200, 550, 750, 950], rumah: 100 },
  { nama: 'Dana Umum', jenis: 'danaumum' },
  { nama: 'Jl. Sunda', jenis: 'jalan', grup: 'oranye', harga: 180, sewa: [14, 70, 200, 550, 750, 950], rumah: 100 },
  { nama: 'Jl. Thamrin', jenis: 'jalan', grup: 'oranye', harga: 200, sewa: [16, 80, 220, 600, 800, 1000], rumah: 100 },
  { nama: 'Bebas Parkir', jenis: 'bebas' },
  { nama: 'Jl. Sudirman', jenis: 'jalan', grup: 'merah', harga: 220, sewa: [18, 90, 250, 700, 875, 1050], rumah: 150 },
  { nama: 'Kesempatan', jenis: 'kesempatan' },
  { nama: 'Jl. Gatot Subroto', jenis: 'jalan', grup: 'merah', harga: 220, sewa: [18, 90, 250, 700, 875, 1050], rumah: 150 },
  { nama: 'Jl. Rasuna Said', jenis: 'jalan', grup: 'merah', harga: 240, sewa: [20, 100, 300, 750, 925, 1100], rumah: 150 },
  { nama: 'Stasiun Surabaya', jenis: 'stasiun', harga: 200 },
  { nama: 'Jl. Basuki Rahmat', jenis: 'jalan', grup: 'kuning', harga: 260, sewa: [22, 110, 330, 800, 975, 1150], rumah: 150 },
  { nama: 'Jl. Tunjungan', jenis: 'jalan', grup: 'kuning', harga: 260, sewa: [22, 110, 330, 800, 975, 1150], rumah: 150 },
  { nama: 'Perusahaan Air', jenis: 'perusahaan', harga: 150 },
  { nama: 'Jl. Kertajaya', jenis: 'jalan', grup: 'kuning', harga: 280, sewa: [24, 120, 360, 850, 1025, 1200], rumah: 150 },
  { nama: 'Masuk Penjara', jenis: 'masukpenjara' },
  { nama: 'Jl. Ahmad Yani', jenis: 'jalan', grup: 'hijau', harga: 300, sewa: [26, 130, 390, 900, 1100, 1275], rumah: 200 },
  { nama: 'Jl. Pahlawan', jenis: 'jalan', grup: 'hijau', harga: 300, sewa: [26, 130, 390, 900, 1100, 1275], rumah: 200 },
  { nama: 'Dana Umum', jenis: 'danaumum' },
  { nama: 'Jl. Urip Sumoharjo', jenis: 'jalan', grup: 'hijau', harga: 320, sewa: [28, 150, 450, 1000, 1200, 1400], rumah: 200 },
  { nama: 'Stasiun Medan', jenis: 'stasiun', harga: 200 },
  { nama: 'Kesempatan', jenis: 'kesempatan' },
  { nama: 'Jl. Merdeka Barat', jenis: 'jalan', grup: 'biruTua', harga: 350, sewa: [35, 175, 500, 1100, 1300, 1500], rumah: 200 },
  { nama: 'Pajak Barang Mewah', jenis: 'pajak', nilai: 100 },
  { nama: 'Jl. Boulevard', jenis: 'jalan', grup: 'biruTua', harga: 400, sewa: [50, 200, 600, 1400, 1700, 2000], rumah: 200 },
];

const GRUP = {};
KOTAK.forEach((k, n) => { if (k.jenis === 'jalan') (GRUP[k.grup] = GRUP[k.grup] || []).push(n); });

const WARNA_GRUP = {
  coklat: '#8b5a2b', biruMuda: '#7fb6ff', pink: '#d9649b', oranye: '#e08a2e',
  merah: '#d9453f', kuning: '#e6c681', hijau: '#2f9e6a', biruTua: '#3f5bd9',
};

const UANG_AWAL = 1500;
const GAJI = 200;
const DENDA_PENJARA = 50;
const MAKS_RUMAH = 4;      /* 4 rumah lalu hotel (5) */
const JUMLAH = 40;

/* ---------------- kartu Kesempatan & Dana Umum ---------------- */
const KESEMPATAN = [
  { teks: 'Maju ke START, terima 200', ke: 0 },
  { teks: 'Maju ke Jl. Malioboro', ke: 1 },
  { teks: 'Maju ke Jl. Thamrin — kalau lewat START terima 200', ke: 19 },
  { teks: 'Maju ke Stasiun terdekat, bayar 2× sewa', ke: 'stasiun' },
  { teks: 'Maju ke Perusahaan Listrik, bayar 10× dadu', ke: 'perusahaan' },
  { teks: 'Bank membayar dividen 50', uang: 50 },
  { teks: 'Kartu bebas penjara (disimpan)', bebas: true },
  { teks: 'Mundur 3 kotak', mundur: 3 },
  { teks: 'Masuk penjara', penjara: true },
  { teks: 'Perbaikan rumah: 25/rumah, 100/hotel', perbaikan: [25, 100] },
  { teks: 'Denda kecepatan 15', uang: -15 },
  { teks: 'Maju ke Jl. Sudirman', ke: 21 },
];

const DANA_UMUM = [
  { teks: 'Maju ke START, terima 200', ke: 0 },
  { teks: 'Bank membayar 200', uang: 200 },
  { teks: 'Biaya dokter 50', uang: -50 },
  { teks: 'Penjualan saham 50', uang: 50 },
  { teks: 'Kartu bebas penjara (disimpan)', bebas: true },
  { teks: 'Masuk penjara', penjara: true },
  { teks: 'Menang lomba 100', uang: 100 },
  { teks: 'Warisan 100', uang: 100 },
  { teks: 'Biaya rumah sakit 100', uang: -100 },
  { teks: 'Biaya sekolah 50', uang: -50 },
  { teks: 'Terima kembali pajak 20', uang: 20 },
  { teks: 'Perbaikan jalan: 40/rumah, 115/hotel', perbaikan: [40, 115] },
];

/** Bola 8 … bukan. Ini properti: pemilik lengkap satu grup? */
function grupLengkap(KOTAK_, pemilik, grup, gadai) {
  const daftar = GRUP[grup] || [];
  return daftar.length > 0 && daftar.every((n) => pemilik[n] != null && pemilik[n] === pemilik[daftar[0]]
    && !(gadai && gadai[n]));
}

/** Sewa sesuai aturan resmi (jalan/stasiun/perusahaan). */
function hitungSewa(KOTAK_, opsi) {
  const { kotak, pemilik, rumah, gadai, pemain, dadu } = opsi;
  const k = KOTAK_[kotak];
  const pem = pemilik[kotak];
  if (pem == null || pem === pemain) return 0;
  if (gadai && gadai[kotak]) return 0;
  if (k.jenis === 'jalan') {
    const rm = rumah[kotak] || 0;
    if (rm > 0) return k.sewa[Math.min(rm, 5)];
    const lengkap = (GRUP[k.grup] || []).every((n) => pemilik[n] === pem && !(gadai && gadai[n]));
    return lengkap ? k.sewa[0] * 2 : k.sewa[0];
  }
  if (k.jenis === 'stasiun') {
    const jml = KOTAK_.filter((x, n) => x.jenis === 'stasiun' && pemilik[n] === pem && !(gadai && gadai[n])).length;
    return [0, 25, 50, 100, 200][jml] || 0;
  }
  if (k.jenis === 'perusahaan') {
    const jml = KOTAK_.filter((x, n) => x.jenis === 'perusahaan' && pemilik[n] === pem && !(gadai && gadai[n])).length;
    return (jml >= 2 ? 10 : 4) * (dadu || 7);
  }
  return 0;
}

module.exports = {
  KOTAK, GRUP, WARNA_GRUP, UANG_AWAL, GAJI, DENDA_PENJARA, MAKS_RUMAH, JUMLAH,
  KESEMPATAN, DANA_UMUM, grupLengkap, hitungSewa,
};
