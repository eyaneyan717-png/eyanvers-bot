'use strict';
/* ============================================================================
 * MESIN: MONOPOLI — PAPAN STANDAR 40 KOTAK (2–4 pemain)
 *
 * Owner: *"Konsep game aneh, nggak sesuai game — ikuti referensi game-nya."*
 * Versi lama memakai papan karangan 20 kotak. Sekarang mengikuti Monopoli
 * standar (aturan Hasbro):
 *
 *   • 40 kotak: START, 22 jalan (8 grup warna), 4 stasiun, 2 perusahaan
 *     (Listrik & Air), 2 Dana Umum, 3 Kesempatan, 2 pajak, penjara,
 *     bebas parkir, masuk penjara
 *   • uang awal 1500; lewat/mendarat START dapat 200
 *   • sewa: grup warna lengkap = sewa dasar ×2; 1–4 rumah & hotel punya tarif
 *     sendiri; stasiun 25/50/100/200 sesuai jumlah yang dimiliki; perusahaan
 *     4× dadu (1 perusahaan) atau 10× dadu (keduanya)
 *   • rumah dibangun merata dalam satu grup (tidak boleh loncat), hotel setelah
 *     4 rumah
 *   • gadai: dapat separuh harga, sewa mati sampai ditebus (+10% bunga)
 *   • penjara: coba dadu kembar (maks 3 giliran) atau bayar denda 50
 *   • bangkrut = aset disita, keluar dari permainan; sisa 1 pemain menang
 *   • kalau properti ditolak -> LELANG (pemain menawar, penawar tertinggi dapat)
 * ========================================================================== */

/* jenis: start | jalan | stasiun | perusahaan | danaumum | kesempatan | pajak |
          penjara | bebas | masukpenjara                                        */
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

const UANG_AWAL = 1500;
const GAJI = 200;
const DENDA_PENJARA = 50;
const MAKS_RUMAH = 4;          // 4 rumah lalu hotel (5)
const GRUP = {};
KOTAK.forEach((k, n) => { if (k.jenis === 'jalan') (GRUP[k.grup] = GRUP[k.grup] || []).push(n); });

/* ---------------- kartu Kesempatan & Dana Umum (efek standar) ---------------- */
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

function acakKartu(daftar, state, jenis) {
  const util = require('./util');       // sumber acak yang bisa diganti saat uji
  const tumpuk = state.kartu[jenis];
  if (!tumpuk || !tumpuk.length) state.kartu[jenis] = util.kocok(daftar.map((_, i) => i));
  const ambil = state.kartu[jenis].pop();
  return daftar[ambil % daftar.length];
}

module.exports = {
  id: 'monopoli',
  nama: 'Monopoli',
  emoji: '🏘️',
  min: 2,
  maks: 4,
  perintah: ['lempar', 'beli', 'lewat', 'tawar', 'bangun', 'jual', 'gadai', 'tebus', 'bayar', 'bangkrut'],
  aturan: [
    'Papan standar 40 kotak: 22 jalan, 4 stasiun, 2 perusahaan, Dana Umum, Kesempatan.',
    'Uang awal 1500; lewat atau mendarat di START dapat 200.',
    'Sewa jadi 2× kalau satu grup warna lengkap; rumah/hotel menaikkan sewa.',
    'Stasiun: 25/50/100/200 sesuai jumlah stasiun yang kamu punya. Perusahaan: 4× atau 10× dadu.',
    'Rumah harus dibangun merata dalam grup (*mp bangun <kotak>*), hotel setelah 4 rumah.',
    'Penjara: coba dadu kembar (maks 3 giliran) atau bayar denda 50 (*mp bayar*).',
    'Menolak membeli = properti dilelang (*mp tawar <nominal>*, *mp lewat* untuk tidak ikut).',
    'Kalau uang tidak cukup: jual rumah/gadai dulu (*mp jual* / *mp gadai*), baru menyerah dengan *mp bangkrut*.',
    'Bangkrut = keluar, aset disita pemberi piutang; sisa satu pemain menang.',
  ],

  buat(pemain) {
    const n = pemain.length;
    return {
      uang: pemain.map(() => UANG_AWAL),
      posisi: pemain.map(() => 0),
      penjara: pemain.map(() => ({ dalam: false, coba: 0, kartu: 0 })),
      keluar: pemain.map(() => false),
      pemilik: KOTAK.map(() => null),
      rumah: KOTAK.map(() => 0),
      gadai: KOTAK.map(() => false),
      menungguBeli: null,          // {i, kotak}
      hutang: null,                // {i, jumlah, ke} — utang yang harus ditutup dengan jual/gadai
      lelang: null,                // {kotak, tertinggi, penawar, lulus:Set}
      langkah: 0,
      daduKembar: pemain.map(() => 0),
      kartu: {
        kesempatan: [], danaumum: [],
      },
      terakhir: [],
      n,
    };
  },

  _grupLengkap(state, i, grup) {
    const daftar = GRUP[grup] || [];
    return daftar.length > 0 && daftar.every((n) => state.pemilik[n] === i && !state.gadai[n]);
  },

  _hitungSewa(state, kotak, i, dadu) {
    const k = KOTAK[kotak];
    const pemilik = state.pemilik[kotak];
    if (pemilik == null || pemilik === i || state.gadai[kotak]) return 0;
    if (k.jenis === 'jalan') {
      const rm = state.rumah[kotak];
      if (rm > 0) return k.sewa[Math.min(rm, 5)];
      return this._grupLengkap(state, pemilik, k.grup) ? k.sewa[0] * 2 : k.sewa[0];
    }
    if (k.jenis === 'stasiun') {
      const jumlah = KOTAK.filter((x, n) => x.jenis === 'stasiun' && state.pemilik[n] === pemilik && !state.gadai[n]).length;
      return [0, 25, 50, 100, 200][jumlah] || 0;
    }
    if (k.jenis === 'perusahaan') {
      const jumlah = KOTAK.filter((x, n) => x.jenis === 'perusahaan' && state.pemilik[n] === pemilik && !state.gadai[n]).length;
      return (jumlah >= 2 ? 10 : 4) * (dadu || 7);
    }
    return 0;
  },

  /* Monopoli asli: kalau uang tidak cukup, pemain WAJIB menjual rumah atau
     menggadaikan tanah dulu. Bot mencatat utangnya, bukan langsung mem-bangkrutkan. */
  _bayar(state, dari, jumlah, ke) {
    state.uang[dari] -= jumlah;
    if (ke != null) state.uang[ke] += jumlah;
    if (state.uang[dari] < 0) {
      state.hutang = { i: dari, jumlah: -state.uang[dari], ke: ke == null ? null : ke };
    } else if (state.hutang && state.hutang.i === dari) {
      state.hutang = null;
    }
    return state.uang[dari];
  },

  /* dipanggil saat giliran ditutup: masih minus = bangkrut */
  _tutup(state, i) {
    if (state.uang[i] < 0) {
      const ke = state.hutang && state.hutang.i === i ? state.hutang.ke : null;
      return this._bangkrutkan(state, i, ke);
    }
    if (state.hutang && state.hutang.i === i) state.hutang = null;
    return [];
  },

  _bangkrutkan(state, i, ke) {
    if (state.keluar[i]) return [];
    state.keluar[i] = true;
    const log = [`💀 pemain ${i + 1} BANGKRUT & keluar`];
    for (let n = 0; n < KOTAK.length; n++) {
      if (state.pemilik[n] !== i) continue;
      if (ke != null && !state.keluar[ke]) {
        state.pemilik[n] = ke;
        state.rumah[n] = 0;
        log.push(`↪️ ${KOTAK[n].nama} disita pemain ${ke + 1}`);
      } else {
        state.pemilik[n] = null;
        state.rumah[n] = 0;
        state.gadai[n] = false;
      }
    }
    if (ke != null && !state.keluar[ke]) state.uang[ke] += Math.max(0, state.uang[i]);
    state.uang[i] = 0;
    return log;
  },

  _berikut(state, i) {
    let k = i;
    for (let n = 0; n < state.n; n++) {
      k = (k + 1) % state.n;
      if (!state.keluar[k]) return k;
    }
    return i;
  },

  _hidup(state) {
    return state.keluar.map((v, k) => (v ? -1 : k)).filter((k) => k >= 0);
  },

  aksi(state, i, input) {
    const jenis = String((input && input.jenis) || 'lempar').toLowerCase();
    const log = [];
    const n = state.n;

    /* ---------- LELANG ---------- */
    if (state.lelang) {
      const L = state.lelang;
      if (jenis === 'tawar') {
        const tawar = parseInt(String(input.nilai || '').replace(/\D/g, ''), 10);
        if (!Number.isFinite(tawar) || tawar <= (L.tertinggi || 0)) {
          return { state, galat: true, giliranBerikut: i, log: [`🚫 Tawaran harus lebih dari ${L.tertinggi || 0}.`] };
        }
        if (tawar > state.uang[i]) {
          return { state, galat: true, giliranBerikut: i, log: ['🚫 Uangmu tidak cukup untuk tawaran itu.'] };
        }
        L.tertinggi = tawar; L.penawar = i;
        L.lulus = new Set();
        log.push(`🔨 pemain ${i + 1} menawar ${tawar} untuk *${KOTAK[L.kotak].nama}*`);
      } else if (jenis === 'lewat') {
        L.lulus = L.lulus || new Set();
        L.lulus.add(i);
        log.push(`🙅 pemain ${i + 1} tidak ikut lelang`);
      } else {
        return {
          state, galat: true, giliranBerikut: i,
          log: [`🔨 Lelang *${KOTAK[L.kotak].nama}* sedang berjalan — *mp tawar <nominal>* atau *mp lewat*.`],
        };
      }
      const peserta = this._hidup(state).filter((k) => k !== L.penawar);
      const selesai = L.penawar != null && peserta.every((k) => (L.lulus || new Set()).has(k));
      const semuaLulus = this._hidup(state).every((k) => (L.lulus || new Set()).has(k));
      if (selesai) {
        state.uang[L.penawar] -= L.tertinggi;
        state.pemilik[L.kotak] = L.penawar;
        log.push(`🏷️ *${KOTAK[L.kotak].nama}* terjual ke pemain ${L.penawar + 1} seharga ${L.tertinggi}`);
        state.lelang = null;
        return { state, log, selesai: false, pemenang: null, giliranBerikut: L.penawar };
      }
      if (semuaLulus) {
        log.push(`🏦 tidak ada penawar — *${KOTAK[L.kotak].nama}* tetap milik bank`);
        state.lelang = null;
        return { state, log, selesai: false, pemenang: null, giliranBerikut: (i + 1) % n };
      }
      return { state, log, selesai: false, pemenang: null, giliranBerikut: i };
    }

    /* ---------- BELI / LEWAT (tawaran langsung) ---------- */
    if (jenis === 'beli' || jenis === 'lewat') {
      if (!state.menungguBeli || state.menungguBeli.i !== i) {
        return { state, galat: true, giliranBerikut: i, log: ['🚫 Tidak ada properti yang sedang ditawarkan.'] };
      }
      const k = state.menungguBeli.kotak;
      state.menungguBeli = null;
      if (jenis === 'beli') {
        const harga = KOTAK[k].harga;
        if (state.uang[i] < harga) {
          log.push(`💸 uang tidak cukup (butuh ${harga}) — properti dilelang`);
          state.lelang = { kotak: k, tertinggi: 0, penawar: null, lulus: new Set() };
          return { state, log, selesai: false, pemenang: null, giliranBerikut: i };
        }
        state.uang[i] -= harga;
        state.pemilik[k] = i;
        log.push(`🏠 *${KOTAK[k].nama}* dibeli ${harga} (sisa ${state.uang[i]})`);
      } else {
        log.push(`🙅 tidak membeli *${KOTAK[k].nama}* — dilelang (aturan resmi)`);
        state.lelang = { kotak: k, tertinggi: 0, penawar: null, lulus: new Set() };
        return { state, log, selesai: false, pemenang: null, giliranBerikut: i };
      }
      return { state, log, selesai: false, pemenang: null, giliranBerikut: this._berikut(state, i) };
    }

    /* ---------- BANGUN / JUAL RUMAH / GADAI / TEBUS ---------- */
    if (['bangun', 'jual', 'gadai', 'tebus'].includes(jenis)) {
      const k = parseInt(String(input.nilai || '').replace(/\D/g, ''), 10);
      if (!Number.isInteger(k) || !KOTAK[k]) {
        return { state, galat: true, giliranBerikut: i, log: ['🚫 Sebutkan nomor kotaknya, contoh: *mp bangun 6*.'] };
      }
      const info = KOTAK[k];
      if (info.jenis !== 'jalan') {
        return { state, galat: true, giliranBerikut: i, log: ['🚫 Rumah hanya bisa dibangun di jalan.'] };
      }
      if (state.pemilik[k] !== i) {
        return { state, galat: true, giliranBerikut: i, log: ['🚫 Itu bukan propertimu.'] };
      }

      if (jenis === 'bangun') {
        if (!this._grupLengkap(state, i, info.grup)) {
          return { state, galat: true, giliranBerikut: i, log: ['🚫 Harus punya SEMUA jalan di grup warna itu dulu.'] };
        }
        if (state.rumah[k] >= 5) return { state, galat: true, giliranBerikut: i, log: ['🚫 Sudah hotel.'] };
        const daftar = GRUP[info.grup];
        const minRumah = Math.min(...daftar.map((x) => state.rumah[x]));
        if (state.rumah[k] > minRumah) {
          return { state, galat: true, giliranBerikut: i, log: ['🚫 Rumah harus dibangun merata dalam grup.'] };
        }
        const biaya = info.rumah;
        if (state.uang[i] < biaya) return { state, galat: true, giliranBerikut: i, log: [`💸 butuh ${biaya}.`] };
        state.uang[i] -= biaya;
        state.rumah[k] += 1;
        log.push(`🏗️ ${info.nama}: ${state.rumah[k] === 5 ? 'HOTEL' : state.rumah[k] + ' rumah'} (bayar ${biaya})`);
      } else if (jenis === 'jual') {
        if (state.rumah[k] <= 0) return { state, galat: true, giliranBerikut: i, log: ['🚫 Tidak ada rumah.'] };
        const daftar = GRUP[info.grup];
        const maks = Math.max(...daftar.map((x) => state.rumah[x]));
        if (state.rumah[k] < maks) {
          return { state, galat: true, giliranBerikut: i, log: ['🚫 Jual rumah harus merata juga.'] };
        }
        state.rumah[k] -= 1;
        state.uang[i] += Math.floor(info.rumah / 2);
        log.push(`🔨 ${info.nama}: rumah dijual (+${Math.floor(info.rumah / 2)})`);
      } else if (jenis === 'gadai') {
        if (state.gadai[k]) return { state, galat: true, giliranBerikut: i, log: ['🚫 Sudah digadaikan.'] };
        if (state.rumah[k] > 0) return { state, galat: true, giliranBerikut: i, log: ['🚫 Jual rumahnya dulu sebelum menggadai.'] };
        state.gadai[k] = true;
        state.uang[i] += Math.floor(info.harga / 2);
        log.push(`🏦 ${info.nama} digadaikan (+${Math.floor(info.harga / 2)}), sewa mati sampai ditebus`);
      } else {
        if (!state.gadai[k]) return { state, galat: true, giliranBerikut: i, log: ['🚫 Tidak sedang digadaikan.'] };
        const tebus = Math.ceil(info.harga * 0.55);
        if (state.uang[i] < tebus) return { state, galat: true, giliranBerikut: i, log: [`💸 butuh ${tebus} untuk menebus.`] };
        state.uang[i] -= tebus;
        state.gadai[k] = false;
        log.push(`✅ ${info.nama} ditebus (${tebus})`);
      }
      return { state, log, selesai: false, pemenang: null, giliranBerikut: i };
    }

    /* ---------- MENYERAH (bangkrut sukarela) ---------- */
    if (jenis === 'bangkrut') {
      if (!state.hutang || state.hutang.i !== i) {
        return { state, galat: true, giliranBerikut: i, log: ['🚫 Kamu tidak sedang berutang — tidak perlu bangkrut.'] };
      }
      const ke = state.hutang.ke;
      const log2 = this._bangkrutkan(state, i, ke);
      const hidup = this._hidup(state);
      return {
        state, log: [...log2], selesai: hidup.length === 1, pemenang: hidup.length === 1 ? hidup[0] : null,
        giliranBerikut: hidup.length === 1 ? null : this._berikut(state, i),
      };
    }

    /* ---------- BAYAR DENDA PENJARA ---------- */
    if (jenis === 'bayar') {
      if (!state.penjara[i].dalam) return { state, galat: true, giliranBerikut: i, log: ['🚫 Kamu tidak di penjara.'] };
      if (state.penjara[i].kartu > 0) {
        state.penjara[i].kartu -= 1;
        state.penjara[i].dalam = false;
        state.penjara[i].coba = 0;
        log.push('🎟️ kartu bebas penjara dipakai — keluar tanpa bayar');
        return { state, log, selesai: false, pemenang: null, giliranBerikut: this._berikut(state, i) };
      }
      state.uang[i] -= DENDA_PENJARA;
      state.penjara[i].dalam = false;
      state.penjara[i].coba = 0;
      log.push(`💵 denda ${DENDA_PENJARA} dibayar — bebas dari penjara`);
      return { state, log, selesai: false, pemenang: null, giliranBerikut: this._berikut(state, i) };
    }

    /* ---------- LEMPAR DADU ---------- */
    /* sanitasi dadu: chat bisa mengirim "abc", -999, 1e9, atau kosong */
    const { DADU } = require('./util');
    const d1 = DADU(input && input.dadu, 1);
    const d2 = DADU(input && input.dadu2, d1);
    const total = d1 + d2;
    const kembar = d1 > 0 && d1 === d2;
    state.langkah += 1;

    /* penjara */
    if (state.penjara[i].dalam) {
      if (kembar) {
        state.penjara[i].dalam = false;
        state.penjara[i].coba = 0;
        log.push(`🎲 dadu kembar ${d1}+${d2} — keluar dari penjara!`);
      } else {
        state.penjara[i].coba += 1;
        if (state.penjara[i].coba >= 3) {
          state.uang[i] -= DENDA_PENJARA;
          state.penjara[i].dalam = false;
          state.penjara[i].coba = 0;
          log.push(`🎲 tidak kembar 3× — wajib bayar denda ${DENDA_PENJARA}, giliran hangus`);
        } else {
          log.push(`🎲 tidak kembar (${state.penjara[i].coba}/3) — tetap di penjara, giliran hangus`);
        }
        const bangkrutX = this._tutup(state, i);
        return {
          state, log: [...log, ...bangkrutX], selesai: false, pemenang: null,
          giliranBerikut: this._berikut(state, i),
        };
      }
    }

    state.daduKembar[i] = kembar ? state.daduKembar[i] + 1 : 0;
    if (kembar && state.daduKembar[i] >= 3) {
      state.daduKembar[i] = 0;
      state.penjara[i].dalam = true;
      state.posisi[i] = 10;
      log.push('🚔 tiga dadu kembar berturut-turut — MASUK PENJARA');
      return { state, log, selesai: false, pemenang: null, giliranBerikut: this._berikut(state, i) };
    }

    const lama = state.posisi[i];
    let pos = (((lama + total) % KOTAK.length) + KOTAK.length) % KOTAK.length;
    if (pos < lama) {
      state.uang[i] += GAJI;
      log.push(`💰 lewat START, gaji +${GAJI}`);
    }
    state.posisi[i] = pos;
    const kotak = KOTAK[pos] || KOTAK[0];
    log.push(`🎲 dadu ${d1}+${d2} = **${total}** → ${pos}. *${kotak.nama}*`);

    /* efek kotak */
    let lanjut = kembar;
    if (kotak.jenis === 'jalan' || kotak.jenis === 'stasiun' || kotak.jenis === 'perusahaan') {
      const pemilik = state.pemilik[pos];
      if (pemilik == null) {
        state.menungguBeli = { i, kotak: pos };
        lanjut = false;
        log.push(`🏷️ belum ada pemilik — *mp beli* (${kotak.harga}) atau *mp lewat* (dilelang)`);
        return { state, log, selesai: false, pemenang: null, giliranBerikut: i };
      }
      if (pemilik === i) {
        log.push('🏠 propertimu sendiri — aman');
      } else {
        const sewa = this._hitungSewa(state, pos, i, total);
        this._bayar(state, i, sewa, pemilik);
        lanjut = false;
        log.push(`💵 bayar sewa ${sewa} ke pemain ${pemilik + 1} (sisa ${state.uang[i]})`);
      }
    } else if (kotak.jenis === 'pajak') {
      this._bayar(state, i, kotak.nilai, null);
      log.push(`🧾 pajak ${kotak.nilai} (sisa ${state.uang[i]})`);
    } else if (kotak.jenis === 'penjara') {
      log.push('👀 hanya berkunjung ke penjara');
    } else if (kotak.jenis === 'masukpenjara') {
      state.penjara[i].dalam = true;
      state.posisi[i] = 10;
      lanjut = false;
      log.push('🚔 MASUK PENJARA');
    } else if (kotak.jenis === 'bebas') {
      log.push('🅿️ bebas parkir — tidak ada efek');
    } else if (kotak.jenis === 'start') {
      state.uang[i] += GAJI;
      log.push(`💰 mendarat di START, +${GAJI}`);
    } else if (kotak.jenis === 'kesempatan' || kotak.jenis === 'danaumum') {
      const kartu = acakKartu(kotak.jenis === 'kesempatan' ? KESEMPATAN : DANA_UMUM, state, kotak.jenis);
      log.push(`🃏 ${kotak.jenis === 'kesempatan' ? 'Kesempatan' : 'Dana Umum'}: ${kartu.teks}`);
      if (kartu.uang) { state.uang[i] += kartu.uang; }
      if (kartu.ke != null && typeof kartu.ke === 'number') {
        const ke = kartu.ke;
        const lewatStart = ke < state.posisi[i];
        state.posisi[i] = ke;
        if (lewatStart) { state.uang[i] += GAJI; log.push(`💰 lewat START, +${GAJI}`); }
        const kk = KOTAK[ke];
        log.push(`➡️ sekarang di *${kk.nama}*`);
        if (kk.jenis === 'jalan' && state.pemilik[ke] != null && state.pemilik[ke] !== i) {
          const sewa = this._hitungSewa(state, ke, i, total);
          this._bayar(state, i, sewa, state.pemilik[ke]);
          log.push(`💵 bayar sewa ${sewa}`);
        }
      }
      if (kartu.mundur) {
        state.posisi[i] = (state.posisi[i] - kartu.mundur + KOTAK.length) % KOTAK.length;
        log.push(`↩️ mundur ke ${state.posisi[i]}. *${KOTAK[state.posisi[i]].nama}*`);
      }
      if (kartu.penjara) { state.penjara[i].dalam = true; state.posisi[i] = 10; lanjut = false; }
      if (kartu.bebas) { state.penjara[i].kartu += 1; log.push('🎟️ kartu bebas penjara disimpan'); }
      if (kartu.perbaikan) {
        const [perRumah, perHotel] = kartu.perbaikan;
        let total2 = 0;
        for (let x = 0; x < KOTAK.length; x++) {
          if (state.pemilik[x] !== i) continue;
          if (state.rumah[x] === 5) total2 += perHotel;
          else total2 += perRumah * state.rumah[x];
        }
        if (total2) { this._bayar(state, i, total2, null); log.push(`🔧 biaya perbaikan ${total2}`); }
      }
      if (typeof kartu.ke === 'string') {
        if (kartu.ke === 'stasiun') {
          /* stasiun terdekat sesudah posisi sekarang */
          let ke = state.posisi[i];
          for (let s = 1; s <= KOTAK.length; s++) {
            const c = (state.posisi[i] + s) % KOTAK.length;
            if (KOTAK[c].jenis === 'stasiun') { ke = c; break; }
          }
          if (ke < state.posisi[i]) { state.uang[i] += GAJI; log.push(`💰 lewat START, +${GAJI}`); }
          state.posisi[i] = ke;
          if (state.pemilik[ke] != null && state.pemilik[ke] !== i) {
            const sewa = this._hitungSewa(state, ke, i, total) * 2;
            this._bayar(state, i, sewa, state.pemilik[ke]);
            log.push(`💵 bayar 2× sewa stasiun ${sewa}`);
          }
        } else if (kartu.ke === 'perusahaan') {
          const ke = KOTAK.findIndex((x) => x.jenis === 'perusahaan');
          state.posisi[i] = ke;
          if (state.pemilik[ke] != null && state.pemilik[ke] !== i) {
            const sewa = 10 * total;
            this._bayar(state, i, sewa, state.pemilik[ke]);
            log.push(`💵 bayar 10× dadu = ${sewa}`);
          }
        }
      }
    }

    /* masih minus? beri kesempatan menjual rumah/gadai dulu (aturan Monopoli) */
    if (state.uang[i] < 0) {
      log.push(`⚠️ uangmu minus ${-state.uang[i]} — jual rumah (*mp jual <kotak>*) atau gadai (*mp gadai <kotak>*), lalu *mp bayar*; kalau tidak sanggup: *mp bangkrut*`);
      return { state, log, selesai: false, pemenang: null, giliranBerikut: i };
    }
    if (state.hutang && state.hutang.i === i) state.hutang = null;

    const hidup = this._hidup(state);
    if (hidup.length === 1) {
      return {
        state, log: [...log, `🏆 tinggal satu pemain — *${hidup[0] + 1}* menang`],
        selesai: true, pemenang: hidup[0], giliranBerikut: null,
      };
    }
    if (hidup.length === 0) {
      return { state, log: [...log, '🤝 semua bangkrut — seri'], selesai: true, seri: true, pemenang: null, giliranBerikut: null };
    }
    return {
      state, log, selesai: false, pemenang: null,
      giliranBerikut: lanjut ? i : this._berikut(state, i),
      lemparLagi: lanjut,
    };
  },

  lewat(state, i) {
    if (state.uang[i] < 0) {
      return {
        galat: true, giliranBerikut: i,
        log: ['⚠️ Uangmu masih minus — jual rumah/gadai dulu, atau *mp bangkrut* untuk menyerah.'],
      };
    }
    const bangkrut = this._tutup(state, i);
    state.menungguBeli = null;
    const hidup = this._hidup(state);
    const habis = hidup.length <= 1;
    return {
      log: ['⏭️ lewat waktu, giliran berpindah', ...bangkrut], giliranBerikut: habis ? null : this._berikut(state, i),
      selesai: habis, pemenang: habis && hidup.length === 1 ? hidup[0] : null,
    };
  },

  ringkas(state, pemain, i) {
    const baris = pemain.map((p, k) => {
      const tanda = state.keluar[k] ? '💀' : state.penjara[k].dalam ? '🚔' : '';
      const tanah = state.pemilik.filter((v) => v === k).length;
      return `${k + 1}. ${p.nama}: 💰${state.uang[k]} · kotak ${state.posisi[k]} · ${tanah} properti ${tanda}`;
    });
    const tunggu = state.menungguBeli && state.menungguBeli.i === i
      ? `\n🏷️ Kamu di *${KOTAK[state.menungguBeli.kotak].nama}* — *mp beli* (${KOTAK[state.menungguBeli.kotak].harga}) atau *mp lewat* (dilelang)` : '';
    const utang = state.hutang && state.hutang.i === i
      ? `\n⚠️ Kamu berutang ${state.hutang.jumlah} — *mp jual <kotak>* / *mp gadai <kotak>*, atau *mp bangkrut*` : '';
    const lelang = state.lelang
      ? `\n🔨 LELANG *${KOTAK[state.lelang.kotak].nama}* — tawaran tertinggi ${state.lelang.tertinggi || 0}${state.lelang.penawar != null ? ' (pemain ' + (state.lelang.penawar + 1) + ')' : ''} · *mp tawar <nominal>* / *mp lewat*` : '';
    return `🎯 Giliran *${pemain[i] ? pemain[i].nama : '-'}* — ketik *lempar*${tunggu}${utang}${lelang}\n` + baris.join('\n');
  },

  papan(state, pemain, util) {
    const { esc } = util;
    const WARNA_GRUP = {
      coklat: '#8b5a2b', biruMuda: '#7fb6ff', pink: '#d9649b', oranye: '#e08a2e',
      merah: '#d9453f', kuning: '#e6c681', hijau: '#2f9e6a', biruTua: '#3f5bd9',
    };
    let html = '<div class="monopoli">';
    KOTAK.forEach((k, n) => {
      const pemilik = state.pemilik[n];
      const warna = k.jenis === 'jalan' ? WARNA_GRUP[k.grup]
        : k.jenis === 'stasiun' ? '#9aa3b2'
          : k.jenis === 'perusahaan' ? '#5fdc9a'
            : k.jenis === 'kesempatan' ? '#b98d3f'
              : k.jenis === 'danaumum' ? '#7fb6ff' : '#3a4152';
      const isi = state.posisi.map((p, i) => (p === n && !state.keluar[i] ? `P${i + 1}` : '')).filter(Boolean).join(' ');
      html += `<span style="border-color:${warna}">` +
        `<b>${n}</b>${esc(k.nama)}` +
        (k.harga ? `<i>${k.harga}</i>` : '') +
        (state.rumah[n] ? `<em>${state.rumah[n] === 5 ? '🏨' : '🏠'.repeat(state.rumah[n])}</em>` : '') +
        (state.gadai[n] ? '<s>gadai</s>' : '') +
        (pemilik != null ? `<u>P${pemilik + 1}</u>` : '') +
        (isi ? `<u>${isi}</u>` : '') + '</span>';
    });
    html += '</div><div class="info" style="margin-top:10px">';
    pemain.forEach((p, k) => {
      html += `<span style="border-color:${['#2f6fe0', '#e33b3b', '#2f9e58', '#e0a72f'][k]}">${esc(p.nama)} · 💰${state.uang[k]}</span>`;
    });
    html += '</div>';
    return html;
  },

  KOTAK, GRUP, UANG_AWAL, GAJI, DENDA_PENJARA, MAKS_RUMAH, KESEMPATAN, DANA_UMUM,
};
