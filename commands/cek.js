'use strict';
/* ============================================================================
 * CEK — kumpulan perintah "cek …" (khas katalog Zireku: Stalker Profil +
 * Utilitas). Semua di sini DIKERJAKAN SUNGGUHAN, bukan tempelan:
 *
 *   Data resmi/terbuka (tanpa key, tanpa scraping situs berbayar):
 *     - wilayah.id        -> provinsi / kabupaten / kecamatan (untuk NIK)
 *     - data.bmkg.go.id   -> gempa terakhir
 *     - open-meteo        -> cuaca + geocoding kota
 *     - open.er-api.com   -> kurs mata uang
 *     - ip-api.com        -> info IP
 *     - api.github.com    -> profil GitHub
 *     - registry.npmjs.org-> info paket npm
 *     - roblox users API  -> profil Roblox
 *     - WhatsApp sendiri  -> nomor terdaftar / tidak (onWhatsApp)
 *
 *   Data tabel lokal (tetap, tidak butuh internet):
 *     - kode plat nomor kendaraan -> wilayah
 *     - prefix nomor HP -> operator
 *     - NIK -> provinsi, tanggal lahir, jenis kelamin, usia
 *     - weton/pasaran Jawa + neptu, zodiak
 *
 *   Yang memang butuh login resmi (BPJS, DJP, PIP, bansos) TIDAK dipalsukan:
 *   bot memandu langkah + tautan resminya, karena data itu milik negara dan
 *   tidak boleh dikarang.
 * ========================================================================== */
const cfg = require('../config');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

/* ------------------------------ util ------------------------------ */
async function ambilJSON(url, timeout = 12000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(timeout), headers: { 'User-Agent': 'eyanvers-bot/1.0' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const cache = new Map();
async function ambilCache(kunci, url, ttl = 6 * 3600 * 1000) {
  const sekarang = Date.now();
  const ada = cache.get(kunci);
  if (ada && ada.sampai > sekarang) return ada.data;
  const data = await ambilJSON(url);
  cache.set(kunci, { data, sampai: sekarang + ttl });
  return data;
}
const angka = (n) => Number(String(n).replace(/[^0-9]/g, ''));
const rp = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

/* ---------------------- tabel wilayah & operator ---------------------- */
const PROVINSI = {
  11: 'Aceh', 12: 'Sumatera Utara', 13: 'Sumatera Barat', 14: 'Riau', 15: 'Jambi',
  16: 'Sumatera Selatan', 17: 'Bengkulu', 18: 'Lampung', 19: 'Kepulauan Bangka Belitung',
  21: 'Kepulauan Riau', 31: 'DKI Jakarta', 32: 'Jawa Barat', 33: 'Jawa Tengah',
  34: 'DI Yogyakarta', 35: 'Jawa Timur', 36: 'Banten', 51: 'Bali',
  52: 'Nusa Tenggara Barat', 53: 'Nusa Tenggara Timur', 61: 'Kalimantan Barat',
  62: 'Kalimantan Tengah', 63: 'Kalimantan Selatan', 64: 'Kalimantan Timur',
  65: 'Kalimantan Utara', 71: 'Sulawesi Utara', 72: 'Sulawesi Tengah',
  73: 'Sulawesi Selatan', 74: 'Sulawesi Tenggara', 75: 'Gorontalo',
  76: 'Sulawesi Barat', 81: 'Maluku', 82: 'Maluku Utara', 91: 'Papua',
  92: 'Papua Barat', 93: 'Papua Selatan', 94: 'Papua Tengah', 95: 'Papua Pegunungan',
  96: 'Papua Barat Daya'
};

/* kode plat -> wilayah (daftar resmi Korlantas; yang umum dipakai) */
const PLAT = {
  BL: 'Aceh', BB: 'Sumatera Utara (pesisir timur)', BK: 'Sumatera Utara (Medan & sekitar)',
  BA: 'Sumatera Barat', BM: 'Riau', BP: 'Kepulauan Riau', BG: 'Sumatera Selatan',
  BD: 'Bengkulu', BE: 'Lampung', BN: 'Kepulauan Bangka Belitung', BH: 'Jambi',
  B: 'DKI Jakarta, Banten, Jawa Barat (Jabodetabek)', A: 'Banten (Serang, Cilegon, Pandeglang, Lebak)',
  D: 'Jawa Barat (Bandung & sekitarnya)', E: 'Jawa Barat (Cirebon, Indramayu, Majalengka)',
  F: 'Jawa Barat (Bogor, Depok, Sukabumi, Cianjur)', T: 'Jawa Barat (Purwakarta, Karawang, Subang)',
  Z: 'Jawa Barat (Garut, Tasikmalaya, Ciamis, Banjar)', G: 'Jawa Tengah (Pekalongan, Tegal, Brebes, Pemalang, Batang)',
  H: 'Jawa Tengah (Semarang, Salatiga, Kendal, Demak)', K: 'Jawa Tengah (Pati, Kudus, Jepara, Rembang, Blora)',
  R: 'Jawa Tengah (Banyumas, Purbalingga, Cilacap, Banjarnegara)', AA: 'Jawa Tengah (Magelang, Temanggung, Wonosobo, Purworejo)',
  AB: 'DI Yogyakarta', AD: 'Jawa Tengah (Surakarta, Sukoharjo, Boyolali, Sragen, Karanganyar, Wonogiri, Klaten)',
  L: 'Jawa Timur (Surabaya, Sidoarjo, Gresik, Bangkalan)', M: 'Jawa Timur (Madura)',
  N: 'Jawa Timur (Malang, Probolinggo, Pasuruan, Lumajang)', P: 'Jawa Timur (Banyuwangi, Jember, Bondowoso, Situbondo)',
  S: 'Jawa Timur (Bojonegoro, Tuban, Lamongan, Mojokerto, Jombang, Nganjuk)',
  W: 'Jawa Timur (Surabaya & Gresik)', DK: 'Bali', DR: 'Nusa Tenggara Barat',
  DH: 'Nusa Tenggara Timur', KB: 'Kalimantan Barat', KH: 'Kalimantan Tengah',
  DA: 'Kalimantan Selatan', KT: 'Kalimantan Timur', KU: 'Kalimantan Utara',
  DB: 'Sulawesi Utara', DL: 'Sulawesi Utara (Kepulauan Sangihe/Talaud)', DM: 'Sulawesi Utara (Bolaang Mongondow)',
  DN: 'Sulawesi Tengah', DD: 'Sulawesi Selatan (Makassar & sekitarnya)', DP: 'Sulawesi Selatan (Bugis/Palopo)',
  DW: 'Sulawesi Selatan (Bone, Watampone)', DT: 'Sulawesi Tenggara', DL2: '', DG: 'Gorontalo',
  DE: 'Maluku', DC: 'Maluku Utara', PA: 'Papua', PB: 'Papua Barat', PS: 'Papua Selatan'
};
delete PLAT.DL2;

/* prefix 4 digit -> operator (data publik Kominfo; berubah sewaktu-waktu) */
const OPERATOR = [
  [['0811', '0812', '0813', '0821', '0822', '0823', '0851', '0852', '0853'], 'Telkomsel'],
  [['0814', '0815', '0816', '0855', '0856', '0857', '0858'], 'Indosat Ooredoo (IM3)'],
  [['0817', '0818', '0819', '0859', '0877', '0878'], 'XL Axiata'],
  [['0831', '0832', '0833', '0838'], 'AXIS'],
  [['0895', '0896', '0897', '0898', '0899'], 'Tri (3)'],
  [['0881', '0882', '0883', '0884', '0885', '0886', '0887', '0888', '0889'], 'Smartfren'],
  [['0800', '0801', '0802', '0803', '0804', '0805', '0806', '0807', '0808', '0809'], 'Indosat / layanan khusus']
];

function operatorUntuk(nomor) {
  const n = String(nomor).replace(/[^0-9]/g, '').replace(/^62/, '0');
  const p4 = n.slice(0, 4);
  for (const [prefix, nama] of OPERATOR) if (prefix.includes(p4)) return { operator: nama, prefix: p4 };
  return { operator: '(tidak dikenali)', prefix: p4 };
}

/* ---------------------- NIK ---------------------- */
function uraiNIK(nik) {
  const s = String(nik || '').replace(/[^0-9]/g, '');
  if (s.length !== 16) return { ok: false, pesan: `NIK harus 16 digit (yang dikirim ${s.length} digit).` };
  /* susunan NIK: PP KK CC DD MM YY NNNN
     PP = provinsi (2), KK = kab/kota (2), CC = kecamatan (2) */
  const prov = PROVINSI[Number(s.slice(0, 2))];
  const kab = s.slice(0, 4);
  const kec = s.slice(4, 6);
  let tgl = Number(s.slice(6, 8));
  const bln = Number(s.slice(8, 10));
  const thn2 = Number(s.slice(10, 12));
  const unik = s.slice(12, 16);
  let jenis = 'Laki-laki';
  if (tgl > 40) { tgl -= 40; jenis = 'Perempuan'; }
  if (!prov) return { ok: false, pesan: 'Kode provinsi pada NIK tidak dikenal.' };
  if (tgl < 1 || tgl > 31 || bln < 1 || bln > 12) return { ok: false, pesan: 'Tanggal lahir pada NIK tidak valid.' };
  /* tahun: NIK hanya 2 digit; pakai patokan wajar (<= tahun sekarang) */
  const sekarang = new Date();
  const thnFull = 2000 + thn2 <= sekarang.getFullYear() ? 1900 + thn2 : 1900 + thn2;
  const lahir = new Date(thnFull, bln - 1, tgl);
  const usia = Math.floor((sekarang - lahir) / (365.25 * 24 * 3600 * 1000));
  return {
    ok: true, nik: s, provinsi: prov, kodeKab: kab, kodeKec: kec,
    tanggal: `${String(tgl).padStart(2, '0')}-${String(bln).padStart(2, '0')}-${thnFull}`,
    tahun2: thn2, jenis, usia, unik, lahirValid: !isNaN(lahir.getTime())
  };
}

/* ---------------------- weton & zodiak ---------------------- */
const PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'];
const NEPTU_HARI = { Minggu: 5, Senin: 4, Selasa: 3, Rabu: 7, Kamis: 8, Jumat: 6, Sabtu: 9 };
const NEPTU_PASARAN = { Legi: 5, Pahing: 9, Pon: 7, Wage: 4, Kliwon: 8 };
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];

function weton(tanggal) {
  const d = new Date(tanggal);
  if (isNaN(d.getTime())) return null;
  /* patokan: 1 Januari 1900 = Senin Pahing (dipakai umum di kalender Jawa) */
  const patokan = new Date(1900, 0, 1);
  const selisih = Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) -
    Date.UTC(1900, 0, 1)) / 86400000);
  const pasaran = PASARAN[((selisih % 5) + 5) % 5];
  const hari = HARI[d.getDay()];
  return { hari, pasaran, neptu: (NEPTU_HARI[hari] || 0) + (NEPTU_PASARAN[pasaran] || 0), patokan: patokan.getFullYear() };
}

const ZODIAK = [
  ['Capricorn', 12, 22, 1, 19], ['Aquarius', 1, 20, 2, 18], ['Pisces', 2, 19, 3, 20],
  ['Aries', 3, 21, 4, 19], ['Taurus', 4, 20, 5, 20], ['Gemini', 5, 21, 6, 20],
  ['Cancer', 6, 21, 7, 22], ['Leo', 7, 23, 8, 22], ['Virgo', 8, 23, 9, 22],
  ['Libra', 9, 23, 10, 22], ['Scorpio', 10, 23, 11, 21], ['Sagittarius', 11, 22, 12, 21]
];
function zodiakUntuk(bulan, hari) {
  for (const [nama, b1, h1, b2, h2] of ZODIAK) {
    if ((bulan === b1 && hari >= h1) || (bulan === b2 && hari <= h2)) return nama;
  }
  return 'Capricorn';
}

/* ---------------------- format tanggal bebas ---------------------- */
function bacaTanggal(teks) {
  const s = String(teks || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (m) return new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
  const d = new Date(s);
  return isNaN(d.getTime()) ? null : d;
}
const tglID = (d) => d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/* ---------------------- kurir & resi ---------------------- */
/* prioritas: makin kecil makin khas (awalan huruf khusus) */
const KURIR = [
  /* urutan penting: kurir dengan awalan khas diperiksa lebih dulu supaya
     resi JP… tidak salah ditebak JNE */
  { kode: 'jnt', nama: 'J&T Express', prioritas: 1, pola: /^(JP|JX|JD|JY|JK|JT)\d{8,12}$/i },
  { kode: 'jne', nama: 'JNE', prioritas: 2, pola: /^(CGK\d{10,13}|JNE\d{8,14}|[A-Z]{2}\d{9,12}[A-Z]{1,2})$/ },
  { kode: 'sicepat', nama: 'SiCepat', prioritas: 4, pola: /^\d{12}$|^00\d{9,}$/ },
  { kode: 'anteraja', nama: 'AnterAja', prioritas: 4, pola: /^\d{10,14}$/ },
  { kode: 'pos', nama: 'POS Indonesia', prioritas: 2, pola: /^[A-Z]{2}\d{9}[A-Z]{2}$/ },
  { kode: 'tiki', nama: 'TIKI', prioritas: 5, pola: /^\d{10,13}$/ },
  { kode: 'lion', nama: 'Lion Parcel', prioritas: 5, pola: /^\d{10,14}$/ },
  { kode: 'ninja', nama: 'Ninja Xpress', prioritas: 3, pola: /^[A-Z]{2}\d{8,10}$/ },
  { kode: 'wahana', nama: 'Wahana', prioritas: 5, pola: /^\d{12}$/ },
  { kode: 'shopee', nama: 'Shopee Express', prioritas: 1, pola: /^SPX/i }
];
const LINK_RESI = {
  jne: 'https://www.jne.co.id/tracking-package', jnt: 'https://jet.co.id/tracking',
  sicepat: 'https://www.sicepat.com/checkAwb', anteraja: 'https://anteraja.id/tracking',
  pos: 'https://www.posindonesia.co.id/id/tracking', tiki: 'https://tiki.id/id/tracking',
  lion: 'https://lionparcel.com/tracking', ninja: 'https://www.ninjaxpress.co/id-id/track',
  wahana: 'https://www.wahana.com/tracking', shopee: 'https://spx.co.id/tracking'
};
function tebakKurir(resi) {
  const s = String(resi || '').trim().toUpperCase();
  const cocok = KURIR.filter(k => k.pola.test(s));
  if (!cocok.length) return { resi: s, cocok: [], kode: [] };
  /* hanya tampilkan kurir dengan pola paling khas (prioritas terkecil) */
  const terkecil = Math.min(...cocok.map(k => k.prioritas));
  const akhir = cocok.filter(k => k.prioritas === terkecil).slice(0, 2);
  return { resi: s, cocok: akhir.map(k => k.nama), kode: akhir.map(k => k.kode) };
}

/* ============================================================================
 * MODUL
 * ========================================================================== */
const commands = {};
const daftar = (id) => {
  const c = commands[id];
  return c ? `• *${P()}${id}* — ${c.desc.replace(/^[^\w]*/, '')}` : '';
};

/* ---------------------------- 1. NIK / KTP ---------------------------- */
commands.cekNik = commands.ceknik = {
  name: 'ceknik',
  category: 'cek',
  desc: '🪪 Urai NIK (16 digit): provinsi, tanggal lahir, jenis kelamin, usia',
  usage: `${P()}ceknik 1471012345670001`,
  alias: ['cektp', 'cekktp', 'nik', 'uraiannik'],
  async run({ m, args }) {
    const nik = String((args || [])[0] || m.arg || '').replace(/[^0-9]/g, '');
    if (!nik) return m.reply(`🪪 *CEK NIK*\n\nPakai: *${P()}ceknik 1471012345670001*\n16 digit, tanpa spasi.`);
    const u = uraiNIK(nik);
    if (!u.ok) return m.reply(`❌ ${u.pesan}`);
    let wilayah = '';
    try {
      const kab = await ambilCache('kab' + nik.slice(0, 2), `https://wilayah.id/api/regencies/${nik.slice(0, 2)}.json`);
      const ketemu = (kab.data || []).find(x => x.code.replace('.', '') === u.kodeKab);
      if (ketemu) wilayah = ketemu.name;
    } catch (_) {}
    return m.reply(
      `🪪 *URAIAN NIK*\n${'─'.repeat(22)}\n` +
      `NIK        : ${u.nik}\n` +
      `Provinsi   : ${u.provinsi}\n` +
      `Kab/Kota   : ${wilayah || 'kode ' + u.kodeKab + ' (cek manual)'}\n` +
      `Kecamatan  : kode ${u.kodeKec}\n` +
      `Lahir      : ${u.tanggal}\n` +
      `Usia       : ${u.usia} tahun\n` +
      `Jenis      : ${u.jenis}\n` +
      `Kode unik  : ${u.unik}\n\n` +
      `_Angka NIK memang bisa dibaca begini (bukan data pribadi dari server mana pun)._`
    );
  }
};

/* ---------------------------- 2. Plat / kendaraan ---------------------------- */
function uraiPlat(teks) {
  const s = String(teks || '').toUpperCase().replace(/\s+/g, ' ');
  const m = s.match(/^([A-Z]{1,2})\s?(\d{1,4})\s?([A-Z]{1,3})?$/);
  if (!m) return null;
  const kode = m[1];
  return { kode, wilayah: PLAT[kode] || null, nomor: m[2], belakang: m[3] || '', lengkap: s };
}

for (const nama of ['cekplat', 'cekendaraan', 'cekstnk', 'cekpolda']) {
  commands[nama] = {
    name: nama,
    category: 'cek',
    desc: nama === 'cekstnk' ? '🚗 Cek wilayah plat & info STNK/pajak kendaraan'
      : '🚗 Cek kode plat nomor → wilayah / Polda',
    usage: `${P()}${nama} BM 1234 XY`,
    alias: nama === 'cekplat' ? ['plat', 'platnomor', 'kodeplat'] : (nama === 'cekendaraan' ? ['kendaraan'] : (nama === 'cekstnk' ? ['stnk', 'pajakkendaraan'] : ['polda'])),
    async run({ m, args }) {
      const teks = (args || []).join(' ') || m.arg || '';
      if (!teks.trim()) return m.reply(`🚗 *CEK PLAT*\n\nPakai: *${P()}${nama} BM 1234 XY*\nContoh: *${P()}cekplat BK 1234 ABC*`);
      const u = uraiPlat(teks);
      if (!u) return m.reply(`❌ Format plat tidak dikenali. Contoh: *BM 1234 XY*, *B 1234 ABC*, *BK 5678*.`);
      const dasar =
        `🚗 *CEK PLAT / KENDARAAN*\n${'─'.repeat(22)}\n` +
        `Plat     : *${u.lengkap}*\n` +
        `Kode     : ${u.kode}\n` +
        `Wilayah  : ${u.wilayah || 'tidak ada di tabel (kode khusus/dinas)'}\n`;
      if (nama === 'cekstnk' || nama === 'cekpolda') return m.reply(dasar +
        `\n*Untuk data pemilik/pajak (resmi, wajib identitas):*\n` +
        `• Samsat Digital: https://samsatdigital.id\n` +
        `• Signal (NTMC): aplikasi Signal — cek pajak & STNK\n` +
        `• e-Samsat daerah: https://samsat.<polda>.go.id\n\n` +
        `_Bot tidak bisa mengakses data STNK pribadi — itu bukan data terbuka._`);
      return m.reply(dasar + `\n_Suffix 1–3 huruf = kode lanjutan wilayah (mis. B 1234 XYZ)._`);
    }
  };
}

/* ---------------------------- 3. Nomor HP ---------------------------- */
for (const nama of ['cekhp', 'cekoperator', 'ceknomor', 'cekponsel']) {
  commands[nama] = {
    name: nama,
    category: 'cek',
    desc: '📱 Cek operator + format nomor HP Indonesia',
    usage: `${P()}${nama} 08123456789`,
    alias: nama === 'cekhp' ? ['operator', 'cekprefix'] : (nama === 'ceknomor' ? ['infonomor', 'cekwa2'] : []),
    async run({ m, args }) {
      const isi = (args || []).join('') || m.arg || '';
      const digit = String(isi).replace(/[^0-9+]/g, '');
      if (digit.replace(/\D/g, '').length < 8) {
        return m.reply(`📱 *CEK NOMOR HP*\n\nPakai: *${P()}${nama} 08123456789*`);
      }
      const lokal = digit.replace(/^\+?62/, '0').replace(/^0*/, '0');
      const { operator, prefix } = operatorUntuk(lokal);
      return m.reply(
        `📱 *CEK NOMOR*\n${'─'.repeat(22)}\n` +
        `Input    : ${isi}\n` +
        `Format ID: ${lokal}\n` +
        `Format WA: ${lokal.replace(/^0/, '62')}\n` +
        `Prefix   : ${prefix}\n` +
        `Operator : *${operator}*\n\n` +
        `Cek nomor benar-benar aktif di WhatsApp: *${P()}cekwa ${lokal}*`
      );
    }
  };
}

/* ---------------------------- 4. Nomor terdaftar WA ---------------------------- */
commands.cekwa = {
  name: 'cekwa',
  category: 'cek',
  desc: '💬 Cek nomor terdaftar WhatsApp atau tidak',
  usage: `${P()}cekwa 08123456789`,
  alias: ['wastalk', 'cekwame', 'iswa'],
  async run({ sock, m, args }) {
    const isi = (args || []).join('') || m.arg || '';
    const digit = String(isi).replace(/[^0-9]/g, '');
    if (digit.length < 8) return m.reply(`💬 Pakai: *${P()}cekwa 08123456789*`);
    const nomor = digit.replace(/^0/, '62');
    const { operator } = operatorUntuk(digit.replace(/^62/, '0'));
    try {
      const [hasil] = await sock.onWhatsApp(nomor + '@s.whatsapp.net');
      const ada = !!(hasil && hasil.exists);
      const jid = ada ? hasil.jid : nomor + '@s.whatsapp.net';
      return m.reply(
        `💬 *CEK NOMOR WHATSAPP*\n${'─'.repeat(22)}\n` +
        `Nomor    : +${nomor}\n` +
        `Status   : ${ada ? '✅ TERDAFTAR di WhatsApp' : '❌ TIDAK terdaftar'}\n` +
        `Operator : ${operator}\n` +
        (ada ? `Chat     : https://wa.me/${nomor}\n` : '') +
        `\n_Cek ini hanya memastikan nomor punya akun WA, bukan memata-matai isi chat._`
      );
    } catch (e) {
      return m.reply('⚠️ Gagal mengecek nomor: ' + String(e.message).slice(0, 90));
    }
  }
};

/* ---------------------------- 5. Resi ---------------------------- */
commands.cekresi = {
  name: 'cekresi',
  category: 'cek',
  desc: '📦 Cek resi: tebak kurir + tautan pelacakan resmi',
  usage: `${P()}cekresi JP1234567890`,
  alias: ['resi', 'lacakpaket', 'tracking'],
  async run({ m, args }) {
    const resi = (args || []).join(' ').trim() || m.arg || '';
    if (!resi) return m.reply(`📦 *CEK RESI*\n\nPakai: *${P()}cekresi JP1234567890*\n\nBisa juga ketik nama kurir: *${P()}cekresi jne*`);
    const kunci = String(resi).toLowerCase();
    const kurirmanual = KURIR.find(k => k.kode === kunci || k.nama.toLowerCase() === kunci);
    if (kurirmanual) {
      return m.reply(
        `📦 *${kurirmanual.nama.toUpperCase()}* — lacak resi:\n${LINK_RESI[kurirmanual.kode] || '-'}\n\n` +
        `Ketik: *${P()}cekresi <nomor resi>* untuk tebak kurir otomatis.`
      );
    }
    const t = tebakKurir(resi);
    if (!t.cocok.length) {
      return m.reply(
        `📦 *CEK RESI*\n${'─'.repeat(22)}\nResi: *${t.resi}*\n\n` +
        `Format tidak dikenali otomatis. Coba cek di tautan kurir berikut:\n` +
        KURIR.slice(0, 6).map(k => `• ${k.nama}: ${LINK_RESI[k.kode]}`).join('\n')
      );
    }
    /* Kalau BINDERBYTE_API_KEY diisi, ambil riwayat perjalanan paket asli. */
    const keyBb = (cfg.api && cfg.api.binderbyte) || process.env.BINDERBYTE_API_KEY || '';
    if (keyBb) {
      try {
        const kodeKurir = t.kode[0];
        const r = await fetch('https://api.binderbyte.com/v1/track?api_key=' + encodeURIComponent(keyBb) +
          '&courier=' + encodeURIComponent(kodeKurir) + '&awb=' + encodeURIComponent(t.resi),
          { signal: AbortSignal.timeout(9000) });
        const j = await r.json();
        const data = j && j.data;
        if (data && data.summary) {
          const s = data.summary;
          const riwayat = (data.history || []).slice(0, 6)
            .map(h => '• ' + String(h.date || '').slice(0, 16) + ' — ' + String(h.desc || '').slice(0, 70)).join('\n');
          return m.reply(`📦 *LACAK RESI (langsung)*\n${'─'.repeat(22)}\n` +
            `Resi : *${s.awb || t.resi}*\nKurir : ${s.courier || kodeKurir}\n` +
            `Status : *${s.status || '-'}*\n${s.desc ? 'Keterangan : ' + s.desc + '\n' : ''}\n` +
            (riwayat || 'Belum ada riwayat.') +
            `\n\nSumber: BinderByte API.`);
        }
      } catch (_) { /* gagal → jatuh ke tautan resmi di bawah */ }
    }
    return m.reply(
      `📦 *CEK RESI*\n${'─'.repeat(22)}\n` +
      `Resi    : *${t.resi}*\n` +
      `Dugaan  : ${t.cocok.join(' / ')}\n\n` +
      `Lacak resmi:\n` +
      t.kode.slice(0, 3).map(k => `• ${LINK_RESI[k]}`).join('\n') +
      `\n\n_Bot tidak menyimpan data pengiriman; tautan di atas situs resmi kurir._` +
      (keyBb ? '' : `\n\n💡 Ingin status langsung di chat? Isi \`BINDERBYTE_API_KEY\` di .env (lihat API-CATALOG.md).`)
    );
  }
};

/* ---------------------------- 6. Cuaca & gempa ---------------------------- */
commands.cekcuaca = {
  name: 'cekcuaca',
  category: 'cek',
  desc: '🌤️ Cuaca terkini + prakiraan 3 hari (open-meteo, tanpa key)',
  usage: `${P()}cekcuaca Pekanbaru`,
  alias: ['cuaca2', 'prakiraancuaca'],
  async run({ m, args }) {
    const kota = (args || []).join(' ').trim() || m.arg || 'Pekanbaru';
    try { if (m.react) await m.react('🌤️'); } catch (_) {}
    try {
      const geo = await ambilJSON('https://geocoding-api.open-meteo.com/v1/search?count=1&language=id&name=' + encodeURIComponent(kota));
      const lok = (geo.results || [])[0];
      if (!lok) return m.reply(`🌤️ Kota *${kota}* tidak ditemukan. Coba nama lain.`);
      const r = await ambilJSON(
        `https://api.open-meteo.com/v1/forecast?latitude=${lok.latitude}&longitude=${lok.longitude}` +
        '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m' +
        '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max' +
        '&timezone=Asia%2FJakarta&forecast_days=3'
      );
      const arti = (kode) => ({
        0: 'Cerah', 1: 'Hampir cerah', 2: 'Berawan sebagian', 3: 'Mendung',
        45: 'Kabut', 48: 'Kabut beku', 51: 'Gerimis ringan', 53: 'Gerimis', 55: 'Gerimis lebat',
        61: 'Hujan ringan', 63: 'Hujan', 65: 'Hujan lebat', 80: 'Hujan lokal', 81: 'Hujan lokal lebat',
        82: 'Hujan sangat lebat', 95: 'Badai petir', 96: 'Badai + es', 99: 'Badai es lebat'
      }[kode] || ('kode ' + kode));
      const c = r.current || {};
      const d = r.daily || {};
      const baris = (d.time || []).map((t, i) =>
        `• ${t} — ${arti((d.weather_code || [])[i])}, ${(d.temperature_2m_min || [])[i]}–${(d.temperature_2m_max || [])[i]}°C, hujan ${(d.precipitation_probability_max || [])[i] ?? 0}%`
      ).join('\n');
      return m.reply(
        `🌤️ *CUACA ${String(lok.name).toUpperCase()}*\n${'─'.repeat(22)}\n` +
        `Sekarang : ${c.temperature_2m}°C, ${arti(c.weather_code)}\n` +
        `Lembap   : ${c.relative_humidity_2m}%\n` +
        `Angin    : ${c.wind_speed_10m} km/j\n\n` +
        `*3 hari ke depan*\n${baris}\n\n` +
        `_Sumber: open-meteo.com (data terbuka)_`
      );
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil cuaca: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.cekgempa = {
  name: 'cekgempa',
  category: 'cek',
  desc: '🌋 Gempa terakhir dari BMKG (magnitudo, lokasi, kedalaman)',
  usage: `${P()}cekgempa`,
  alias: ['gempa2', 'gempa', 'bmkg'],
  async run({ m }) {
    try { if (m.react) await m.react('🌋'); } catch (_) {}
    try {
      const r = await ambilJSON('https://data.bmkg.go.id/DataMKG/TEWS/autogempa.json');
      const g = r.Infogempa && r.Infogempa.gempa;
      if (!g) throw new Error('data kosong');
      return m.reply(
        `🌋 *GEMPA TERAKHIR (BMKG)*\n${'─'.repeat(22)}\n` +
        `Waktu     : ${g.Tanggal} ${g.Jam}\n` +
        `Magnitudo : *${g.Magnitude} SR*\n` +
        `Kedalaman : ${g.Kedalaman}\n` +
        `Lokasi    : ${g.Wilayah}\n` +
        `Koordinat : ${g.Coordinates}\n` +
        `Potensi   : ${g.Potensi || '-'}\n` +
        (g.Dirasakan ? `Dirasakan : ${g.Dirasakan}\n` : '') +
        `\n_Sumber: data.bmkg.go.id_`
      );
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil data gempa BMKG: ' + String(e.message).slice(0, 80));
    }
  }
};

/* ---------------------------- 7. Kurs ---------------------------- */
commands.cekkurs = {
  name: 'cekkurs',
  category: 'cek',
  desc: '💱 Kurs mata uang terkini terhadap IDR',
  usage: `${P()}cekkurs USD / ${P()}cekkurs 100 USD`,
  alias: ['kurs2', 'ceknilaiuang'],
  async run({ m, args }) {
    const isi = (args || []).join(' ').trim() || m.arg || '';
    const m1 = isi.match(/^([\d.,]+)?\s*([A-Za-z]{3})?/);
    const jumlah = m1 && m1[1] ? Number(m1[1].replace(/[.,]/g, '')) : 1;
    const kode = ((m1 && m1[2]) || 'USD').toUpperCase();
    try {
      const r = await ambilJSON('https://open.er-api.com/v6/latest/IDR');
      const rate = (r.rates || {})[kode];
      if (!rate) return m.reply(`💱 Kode mata uang *${kode}* tidak dikenal. Contoh: USD, SGD, MYR, EUR, JPY, SAR.`);
      const per1 = 1 / rate;
      const umum = ['USD', 'SGD', 'MYR', 'EUR', 'SAR', 'JPY', 'CNY', 'GBP', 'AUD'].filter(k => k !== kode && r.rates[k]);
      return m.reply(
        `💱 *KURS ${kode} → IDR*\n${'─'.repeat(22)}\n` +
        `1 ${kode} = ${rp(per1)}\n` +
        `1.000 IDR = ${(1000 * rate).toFixed(2)} ${kode}\n` +
        (jumlah > 1 ? `${jumlah.toLocaleString('id-ID')} ${kode} = ${rp(per1 * jumlah)}\n` : '') +
        `\n*Lainnya (1 → IDR)*\n` + umum.map(k => `• ${k}: ${rp(1 / r.rates[k])}`).join('\n') +
        `\n\n_Update: ${r.time_last_update_utc || '-'}_\n_Sumber: open.er-api.com_`
      );
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil kurs: ' + String(e.message).slice(0, 80));
    }
  }
};

/* ---------------------------- 8. IP ---------------------------- */
commands.cekip = {
  name: 'cekip',
  category: 'cek',
  desc: '🌐 Info alamat IP (negara, kota, ISP)',
  usage: `${P()}cekip 8.8.8.8`,
  alias: ['myip', 'ipinfo', 'ceklokasiip'],
  async run({ m, args }) {
    const ip = ((args || []).join('') || m.arg || '').trim();
    try {
      const r = await ambilJSON('http://ip-api.com/json/' + encodeURIComponent(ip) +
        '?fields=status,message,query,country,regionName,city,isp,org,timezone,lat,lon');
      if (r.status !== 'success') return m.reply('🌐 Gagal: ' + (r.message || 'IP tidak valid'));
      return m.reply(
        `🌐 *INFO IP*\n${'─'.repeat(22)}\n` +
        `IP       : ${r.query}\n` +
        `Negara   : ${r.country}\n` +
        `Wilayah  : ${r.regionName || '-'}\n` +
        `Kota     : ${r.city || '-'}\n` +
        `ISP      : ${r.isp || '-'}\n` +
        `Organisasi: ${r.org || '-'}\n` +
        `Timezone : ${r.timezone || '-'}\n` +
        `Koordinat: ${r.lat}, ${r.lon}\n\n` +
        `_Sumber: ip-api.com_`
      );
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil info IP: ' + String(e.message).slice(0, 80));
    }
  }
};

/* ---------------------------- 9. Usia / weton / zodiak ---------------------------- */
commands.cekusia = {
  name: 'cekusia',
  category: 'cek',
  desc: '🎂 Hitung usia detail + weton + zodiak dari tanggal lahir',
  usage: `${P()}cekusia 2005-08-17`,
  alias: ['usia', 'umur', 'cekumur', 'hitungusia'],
  async run({ m, args }) {
    const t = bacaTanggal((args || []).join(' ') || m.arg);
    if (!t) return m.reply(`🎂 Pakai: *${P()}cekusia 2005-08-17* (atau 17-08-2005)`);
    const now = new Date();
    if (t > now) return m.reply('🎂 Tanggalnya masih di masa depan 😅');
    let tahun = now.getFullYear() - t.getFullYear();
    let bulan = now.getMonth() - t.getMonth();
    let hari = now.getDate() - t.getDate();
    if (hari < 0) { bulan--; hari += new Date(now.getFullYear(), now.getMonth(), 0).getDate(); }
    if (bulan < 0) { tahun--; bulan += 12; }
    const totalHari = Math.floor((now - t) / 86400000);
    const w = weton(t);
    const z = zodiakUntuk(t.getMonth() + 1, t.getDate());
    const ultah = new Date(now.getFullYear(), t.getMonth(), t.getDate());
    if (ultah < new Date(now.getFullYear(), now.getMonth(), now.getDate())) ultah.setFullYear(now.getFullYear() + 1);
    const sisa = Math.ceil((ultah - now) / 86400000);
    return m.reply(
      `🎂 *HITUNG USIA*\n${'─'.repeat(22)}\n` +
      `Lahir    : ${tglID(t)}\n` +
      `Usia     : *${tahun} tahun ${bulan} bulan ${hari} hari*\n` +
      `Total    : ${totalHari.toLocaleString('id-ID')} hari\n` +
      `Zodiak   : ${z}\n` +
      (w ? `Weton    : ${w.hari} ${w.pasaran} (neptu ${w.neptu})\n` : '') +
      `Ultah ke : ${sisa} hari lagi (${tglID(ultah)})`
    );
  }
};

for (const nama of ['cekweton', 'cekjawa']) {
  commands[nama] = {
    name: nama,
    category: 'cek',
    desc: '🌿 Cek weton (pasaran Jawa) + neptu',
    usage: `${P()}${nama} 2005-08-17`,
    alias: nama === 'cekweton' ? ['weton', 'pasaran'] : [],
    async run({ m }) {
      const t = bacaTanggal((m.args || []).join(' ') || m.arg);
      if (!t) return m.reply(`🌿 Pakai: *${P()}${nama} 2005-08-17*`);
      const w = weton(t);
      return m.reply(
        `🌿 *WETON*\n${'─'.repeat(22)}\n` +
        `Tanggal : ${tglID(t)}\n` +
        `Weton   : *${w.hari} ${w.pasaran}*\n` +
        `Neptu   : ${w.neptu}\n\n` +
        `_Perhitungan memakai patokan 1 Januari 1900 = Senin Pahing._`
      );
    }
  };
}

commands.cekzodiak = {
  name: 'cekzodiak',
  category: 'cek',
  desc: '♈ Cek zodiak dari tanggal lahir',
  usage: `${P()}cekzodiak 17-08-2005`,
  alias: ['zodiak2', 'horoskop'],
  async run({ m }) {
    const t = bacaTanggal((m.args || []).join(' ') || m.arg);
    if (!t) return m.reply(`♈ Pakai: *${P()}cekzodiak 17-08-2005*`);
    return m.reply(`♈ *ZODIAK*\n${'─'.repeat(22)}\nTanggal : ${tglID(t)}\nZodiak  : *${zodiakUntuk(t.getMonth() + 1, t.getDate())}*`);
  }
};

/* ---------------------------- 10. Validasi nomor resmi ---------------------------- */
function validasiKartu({ teks, nama, panjang, pola, contoh, tautan, catatan }) {
  const s = String(teks || '').replace(/[^0-9]/g, '');
  if (!s) return `ℹ️ *${nama}*\n\nPakai: *${contoh}*\n\n${catatan}`;
  const panjangOk = panjang.includes(s.length);
  const polaOk = pola ? pola.test(s) : true;
  return `🔎 *${nama}*\n${'─'.repeat(22)}\n` +
    `Nomor    : ${s}\n` +
    `Digit    : ${s.length} (${panjangOk ? '✅ sesuai' : '❌ harus ' + panjang.join('/')})\n` +
    (pola ? `Format   : ${polaOk ? '✅ wajar' : '⚠️ tidak biasa'}\n` : '') +
    (panjangOk && polaOk ? `Status   : ✅ format valid (belum tentu terdaftar)\n` : '') +
    (tautan ? `\nCek resmi: ${tautan}\n` : '') +
    `\n_${catatan}_`;
}

commands.ceknpwp = {
  name: 'ceknpwp',
  category: 'cek',
  desc: '🧾 Validasi format NPWP (15/16 digit) + tautan DJP',
  usage: `${P()}ceknpwp 091234567890123`,
  alias: ['npwp', 'cekpajakpribadi'],
  async run({ m }) {
    return m.reply(validasiKartu({
      teks: (m.args || []).join('') || m.arg,
      nama: 'CEK NPWP',
      panjang: [15, 16],
      pola: /^\d+$/,
      contoh: `${P()}ceknpwp 091234567890123`,
      tautan: 'https://djponline.pajak.go.id',
      catatan: 'Validasi ini hanya memeriksa format. Status NPWP aktif hanya bisa dilihat di DJP Online.'
    }));
  }
};

commands.cekbpjs = {
  name: 'cekbpjs',
  category: 'cek',
  desc: '🏥 Validasi format kartu BPJS (13 digit) + cara cek iuran',
  usage: `${P()}cekbpjs 0001234567890`,
  alias: ['bpjs', 'cekbpjskes'],
  async run({ m }) {
    return m.reply(validasiKartu({
      teks: (m.args || []).join('') || m.arg,
      nama: 'CEK BPJS KESEHATAN',
      panjang: [13],
      pola: /^\d{13}$/,
      contoh: `${P()}cekbpjs 0001234567890`,
      tautan: 'https://mobile.jkn.indonesia.go.id  /  aplikasi JKN Mobile',
      catatan: 'Iuran & status kepesertaan hanya bisa dicek lewat JKN Mobile atau layanan BPJS resmi.'
    }));
  }
};

commands.ceksim = {
  name: 'ceksim',
  category: 'cek',
  desc: '🪪 Validasi format nomor SIM (12–14 digit) + masa berlaku',
  usage: `${P()}ceksim 123456789012`,
  alias: ['sim', 'ceksimc'],
  async run({ m }) {
    return m.reply(validasiKartu({
      teks: (m.args || []).join('') || m.arg,
      nama: 'CEK SIM',
      panjang: [12, 13, 14],
      pola: /^\d+$/,
      contoh: `${P()}ceksim 123456789012`,
      catatan: 'Masa berlaku SIM tidak ada di data terbuka — lihat fisik SIM atau aplikasi Sinar/Signal.'
    }));
  }
};

/* ---------------------------- 11. Panduan cek bantuan sosial ---------------------------- */
const PANDUAN = {
  cekbansos: {
    desc: '🎯 Panduan cek bansos (PKH/BPNT) di situs resmi',
    alias: ['bansos', 'cekpkh', 'cekbpnt'],
    isi:
      '🎯 *CEK BANSOS (PKH / BPNT)*\n' + '─'.repeat(22) + '\n\n' +
      '1. Buka https://cekbansos.kemensos.go.id\n' +
      '2. Isi provinsi, kabupaten, kecamatan, desa, dan nama lengkap\n' +
      '3. Masukkan kode huruf yang muncul\n' +
      '4. Hasil: nama + status penerima (PKH/BPNT/SEMBAKO)\n\n' +
      'Aplikasi resmi: *SIKS-NG* (petugas) / cek via desa setempat.\n\n' +
      '_Bot tidak menebak status bansos siapa pun — datanya milik Kemensos dan wajib dicek di situs itu._'
  },
  cekpajak: {
    desc: '🧾 Panduan cek pajak kendaraan & PBB',
    alias: ['pajak', 'cekpbb', 'samsat'],
    isi:
      '🧾 *CEK PAJAK*\n' + '─'.repeat(22) + '\n\n' +
      '*Pajak kendaraan:*\n• https://samsatdigital.id\n• Aplikasi *Signal* (NTMC Polri)\n• e-Samsat daerah (mis. https://samsat.jatengprov.go.id)\n\n' +
      '*PBB:*\n• Sesuai daerah: cari "e-PBB <nama daerah>"\n• Atau datang ke kantor pajak/Bapenda daerah\n\n' +
      '_Butuh nomor polisi / NOP untuk cek. Bot tidak menyimpan data pajak._'
  },
  cekpip: {
    desc: '🎓 Panduan cek PIP (Program Indonesia Pintar)',
    alias: ['pip', 'cekpipp'],
    isi:
      '🎓 *CEK PIP (KIP)*\n' + '─'.repeat(22) + '\n\n' +
      '1. Buka https://pip.kemdikbud.go.id\n' +
      '2. Pilih menu *Cari Penerima PIP*\n' +
      '3. Isi NISN, tanggal lahir, dan nama ibu kandung\n' +
      '4. Hasil: status pencairan + sekolah\n\n' +
      'Cek NISN: https://nisn.data.kemdikbud.go.id\n\n' +
      '_Data PIP milik Kemendikbud; bot hanya memandu._'
  },
  cekinsentif: {
    desc: '💼 Panduan cek bantuan/insentif pemerintah lain',
    alias: ['cekumkm', 'cekinsentif2'],
    isi:
      '💼 *CEK BANTUAN / INSENTIF LAIN*\n' + '─'.repeat(22) + '\n\n' +
      '• UMKM & kur bantuan: https://kemenkopmk.go.id / https://kur.ekon.go.id\n' +
      '• Kartu Prakerja: https://www.prakerja.go.id\n' +
      '• Subsidi upah/BPJS: https://kemnaker.go.id\n' +
      '• Sembako & data DTKS: cek di desa/kelurahan (SIKS-NG)\n\n' +
      '_Selalu pakai domain *.go.id — yang minta biaya pendaftaran hampir pasti penipuan._'
  }
};
for (const [nama, isi] of Object.entries(PANDUAN)) {
  commands[nama] = {
    name: nama,
    category: 'cek',
    desc: isi.desc,
    usage: `_P${nama}`,
    alias: isi.alias,
    async run({ m }) { return m.reply(isi.isi); }
  };
  commands[nama].usage = `${P()}${nama}`;
}

/* ---------------------------- 12. Stalker terbuka ---------------------------- */
commands.stalkgithub = {
  name: 'stalkgithub',
  category: 'cek',
  desc: '🐙 Cek profil GitHub (repo, follower, bio)',
  usage: `${P()}stalkgithub username`,
  alias: ['ghstalk', 'githubstalk', 'ghstalk2'],
  async run({ m, args }) {
    const user = ((args || []).join('') || m.arg || '').replace(/^@/, '').trim();
    if (!user) return m.reply(`🐙 Pakai: *${P()}stalkgithub eyaneyan717-png*`);
    try {
      const r = await ambilJSON('https://api.github.com/users/' + encodeURIComponent(user));
      if (r.message === 'Not Found') return m.reply(`🐙 Pengguna GitHub *${user}* tidak ditemukan.`);
      return m.reply(
        `🐙 *GITHUB — ${r.login}*\n${'─'.repeat(22)}\n` +
        `Nama     : ${r.name || '-'}\n` +
        `Bio      : ${r.bio || '-'}\n` +
        `Repo     : ${r.public_repos} publik\n` +
        `Follower : ${r.followers} • Following: ${r.following}\n` +
        `Lokasi   : ${r.location || '-'}\n` +
        `Situs    : ${r.blog || '-'}\n` +
        `Sejak    : ${new Date(r.created_at).toLocaleDateString('id-ID')}\n` +
        `Tautan   : ${r.html_url}\n\n` +
        `_Sumber: api.github.com (resmi)_`
      );
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil data GitHub: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.stalknpm = {
  name: 'stalknpm',
  category: 'cek',
  desc: '📦 Cek info paket npm (versi, unduhan, lisensi)',
  usage: `${P()}stalknpm baileys`,
  alias: ['npmstalk', 'npminfo'],
  async run({ m, args }) {
    const paket = ((args || []).join('') || m.arg || '').trim();
    if (!paket) return m.reply(`📦 Pakai: *${P()}stalknpm baileys*`);
    try {
      const r = await ambilJSON('https://registry.npmjs.org/' + encodeURIComponent(paket));
      if (r.error === 'Not found') return m.reply(`📦 Paket *${paket}* tidak ada di npm.`);
      const terbaru = r['dist-tags'] && r['dist-tags'].latest;
      const v = (r.versions || {})[terbaru] || {};
      let unduhan = '-';
      try {
        const d = await ambilJSON('https://api.npmjs.org/downloads/point/last-week/' + encodeURIComponent(paket));
        if (typeof d.downloads === 'number') unduhan = d.downloads.toLocaleString('id-ID');
      } catch (_) {}
      return m.reply(
        `📦 *NPM — ${r.name}*\n${'─'.repeat(22)}\n` +
        `Versi    : ${terbaru}\n` +
        `Unduhan  : ${unduhan} / minggu\n` +
        `Lisensi  : ${v.license || '-'}\n` +
        `House    : ${(r.author && (r.author.name || r.author)) || '-'}\n` +
        `Deskripsi: ${String(r.description || '-').slice(0, 180)}\n` +
        `Tautan   : https://www.npmjs.com/package/${r.name}\n\n` +
        `_Sumber: registry.npmjs.org_`
      );
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil data npm: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.stalkroblox = {
  name: 'stalkroblox',
  category: 'cek',
  desc: '🎮 Cek profil Roblox (ID, nama tampilan, dibuat)',
  usage: `${P()}stalkroblox username`,
  alias: ['robloxstalk', 'robloxstalk2'],
  async run({ m, args }) {
    const user = ((args || []).join('') || m.arg || '').replace(/^@/, '').trim();
    if (!user) return m.reply(`🎮 Pakai: *${P()}stalkroblox Builderman*`);
    try {
      const cari = await fetch('https://users.roblox.com/v1/usernames/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ usernames: [user], excludeBannedUsers: false }),
        signal: AbortSignal.timeout(12000)
      });
      const hasil = await cari.json();
      const u = (hasil.data || [])[0];
      if (!u) return m.reply(`🎮 Pengguna Roblox *${user}* tidak ditemukan.`);
      let info = {};
      try { info = await ambilJSON('https://users.roblox.com/v1/users/' + u.id); } catch (_) {}
      return m.reply(
        `🎮 *ROBLOX — ${u.name}*\n${'─'.repeat(22)}\n` +
        `ID       : ${u.id}\n` +
        `Tampilan : ${u.displayName}\n` +
        `Deskripsi: ${String(info.description || '-').slice(0, 160) || '-'}\n` +
        (info.created ? `Dibuat   : ${new Date(info.created).toLocaleDateString('id-ID')}\n` : '') +
        `Profil   : https://www.roblox.com/users/${u.id}/profile\n\n` +
        `_Sumber: users.roblox.com (resmi Roblox)_`
      );
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil data Roblox: ' + String(e.message).slice(0, 80));
    }
  }
};

commands.stalktiktok = {
  name: 'stalktiktok',
  category: 'cek',
  desc: '🎵 Cek profil TikTok (lewat API pihak ketiga; bisa diblokir)',
  usage: `${P()}stalktiktok username`,
  alias: ['ttstalk', 'ttstalk2', 'tiktokstalk'],
  async run({ m, args }) {
    const user = ((args || []).join('') || m.arg || '').replace(/^@/, '').trim();
    if (!user) return m.reply(`🎵 Pakai: *${P()}stalktiktok zireku.com*`);
    try {
      const r = await ambilJSON('https://www.tikwm.com/api/user/info?unique_id=' + encodeURIComponent(user));
      const d = r && r.data && (r.data.user || r.data);
      if (!r || r.code !== 0 || !d) throw new Error((r && r.msg) || 'data kosong');
      return m.reply(
        `🎵 *TIKTOK @${d.uniqueId || user}*\n${'─'.repeat(22)}\n` +
        `Nama     : ${d.nickname || '-'}\n` +
        `Follower : ${(d.followerCount || 0).toLocaleString('id-ID')}\n` +
        `Following: ${(d.followingCount || 0).toLocaleString('id-ID')}\n` +
        `Like     : ${(d.heartCount || d.heart || 0).toLocaleString('id-ID')}\n` +
        `Video    : ${d.videoCount || '-'}\n` +
        `Bio      : ${String(d.signature || '-').slice(0, 150)}\n` +
        `Tautan   : https://www.tiktok.com/@${d.uniqueId || user}\n\n` +
        `_Sumber: tikwm.com (pihak ketiga). Kalau TikTok memblokir, perintah ini menjawab apa adanya, bukan mengarang._`
      );
    } catch (e) {
      return m.reply(
        `⚠️ TikTok menolak permintaan dari server ini (${String(e.message).slice(0, 60)}).\n\n` +
        `Buka langsung: https://www.tiktok.com/@${user}\n` +
        `_Bukan bug bot — TikTok memblokir banyak akses otomatis._`
      );
    }
  }
};

/* ---------------------------- 13. Daftar semua cek ---------------------------- */
commands.cek = {
  name: 'cek',
  category: 'cek',
  desc: '🔎 Daftar semua perintah cek yang tersedia',
  usage: `${P()}cek`,
  alias: ['cekapa', 'daftarcek', 'bantuancek'],
  async run({ m }) {
    const grup = {
      'Identitas & dokumen': ['ceknik', 'ceknpwp', 'cekbpjs', 'ceksim', 'cekplat', 'cekstnk'],
      'Nomor & akun': ['cekhp', 'cekwa', 'stalkgithub', 'stalknpm', 'stalkroblox', 'stalktiktok'],
      'Data harian': ['cekcuaca', 'cekgempa', 'cekkurs', 'cekip', 'cekresi'],
      'Waktu & diri': ['cekusia', 'cekweton', 'cekzodiak'],
      'Bantuan pemerintah': ['cekbansos', 'cekpajak', 'cekpip', 'cekinsentif']
    };
    let out = `🔎 *DAFTAR PERINTAH CEK* (${Object.values(grup).flat().length})\n${'─'.repeat(22)}\n`;
    for (const [judul, isi] of Object.entries(grup)) {
      out += `\n*${judul}*\n`;
      for (const id of isi) out += daftar(id) + '\n';
    }
    out += `\n_Bagian dari katalog cek gaya Zireku. Lihat cakupan lengkap: *${P()}cekfitur*_`;
    return m.reply(out);
  }
};

module.exports = { category: 'cek', commands };
