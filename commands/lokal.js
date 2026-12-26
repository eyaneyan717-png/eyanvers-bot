'use strict';
/* ============================================================================
 * LOKAL — alat khas Indonesia/Riau yang jarang ada di bot lain:
 * satuan tanah Melayu, jarak kota (haversine, tabel koordinat di dalam file),
 * arah kiblat, jam dunia, weton/pasaran Jawa, pantun & pepatah Melayu,
 * listrik PLN, BBM, bagi hasil tani.
 *
 * Semua offline: tidak ada API, jadi tidak bisa mati.
 * ========================================================================== */
const cfg = require('../config');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};
const GARIS = '────────────────────';
const angka = (x) => {
  const n = parseFloat(String(x == null ? '' : x).replace(/[^0-9.,-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const num = (n, d = 2) => Number(Number(n).toFixed(d)).toLocaleString('id-ID');
const pakai = (m, c) => m.reply(`Pakai: *${P()}${c}*`);
const T = (nama, desc, usage, alias, fn, contoh) => {
  commands[nama] = { name: nama, category: 'tools', desc, usage: P() + usage, alias: alias || [], contoh: contoh || '', async run(ctx) { return fn(ctx); } };
};

/* ========================= 1. SATUAN TANAH MELAYU ========================= */
/* 1 tumbak ≈ 14 m² (Riau/Sumut), 1 bahu = 500 tumbak? — dipakai acuan
   setempat: bahu ≈ 7.140 m², rantai ≈ 484 m² (22×22 m), bata ≈ 14 m²
   (di Riau "bata" sering dianggap sama dengan tumbak). */
const SATUAN_TANAH = {
  tumbak: 14, bata: 14, bahu: 7140, rantai: 484, borong: 7140, hektar: 10000, are: 100, meter: 1
};

T('tanah', '📐 Konversi satuan tanah Melayu (tumbak, bahu, rantai, bata) ↔ m²', 'tanah 100 tumbak', ['satutantahan'], ({ m, args }) => {
  const n = angka(args[0]);
  const nama = String(args[1] || 'tumbak').toLowerCase();
  if (!Number.isFinite(n)) return pakai(m, 'tanah 100 tumbak');
  const faktor = SATUAN_TANAH[nama];
  if (!faktor) return m.reply(`❓ Satuan *${nama}* tidak dikenal.\nPilihan: ${Object.keys(SATUAN_TANAH).join(' · ')}`);
  const m2 = n * faktor;
  return m.reply(`📐 *${num(n, 2)} ${nama.toUpperCase()}*\n${GARIS}\n` +
    `= *${num(m2, 2)} m²*\n= ${num(m2 / 100, 4)} are\n= ${num(m2 / 10000, 4)} hektar\n\n` +
    Object.entries(SATUAN_TANAH)
      .filter(([k, f]) => k !== nama && f !== SATUAN_TANAH[nama] && k !== 'borong' && k !== 'meter')
      .map(([k, f]) => `• ${num(m2 / f, 3)} ${k}`).join('\n') +
    `\n\n⚠️ Nilai satuan berbeda antardaerah — cek kebiasaan setempat.`);
}, '100 tumbak');

T('hargatanah', '💰 Harga tanah: luas (m²/tumbak) × harga per satuan', 'hargatanah 500 tumbak 500000', ['nilaitanah'], ({ m, args }) => {
  const luas = angka(args[0]);
  const satuan = /m2|meter/i.test(String(args[2] || '')) ? 1 : 14;
  const per = angka(args[1]);
  if (![luas, per].every(Number.isFinite)) return pakai(m, 'hargatanah 500 tumbak 500000');
  const m2 = luas * satuan;
  return m.reply(`💰 *HARGA TANAH*\n${GARIS}\n` +
    `Luas : ${num(luas, 2)} ${satuan === 1 ? 'm²' : 'tumbak'} = ${num(m2, 1)} m² (${num(m2 / 10000, 3)} ha)\n` +
    `Harga : ${rp(per)}/${satuan === 1 ? 'm²' : 'tumbak'}\n` +
    `Total : *${rp(luas * per)}*\n` +
    `Per m² : ${rp((luas * per) / m2)}\nPer hektar : *${rp((luas * per) / (m2 / 10000))}*\n\n` +
    (satuan === 1 ? '' : 'Kalau harga dihitung per m², tambahkan kata "m2": ' + P() + 'hargatanah ' + num(luas, 0) + ' ' + num(per, 0) + ' m2\n') +
    `Jangan lupa cek: sertifikat, PBB, akses jalan, dan banjir.`);
}, '500 tumbak 500000');


/* =========================== 2. JARAK & ARAH ============================== */
const KOTA = {
  pekanbaru: [0.5071, 101.4478], dumai: [1.6667, 101.45], rengat: [0.3667, 102.55],
  tembilahan: [0.3167, 103.15], bengkalis: [1.4667, 102.0833], siak: [0.9333, 102],
  bangkinang: [0.3333, 101.0333], pasirpengaraian: [0.8667, 100.2833], telukkuantan: [0.5333, 101.5667],
  selatpanjang: [0.9833, 102.7], bagansiapiapi: [2.1667, 100.8167], ujungtanjung: [1.7833, 100.85],
  jakarta: [-6.2088, 106.8456], bandung: [-6.9175, 107.6191], surabaya: [-7.2575, 112.7521],
  medan: [3.5952, 98.6722], padang: [-0.9471, 100.4172], palembang: [-2.9761, 104.7754],
  jambi: [-1.6101, 103.6131], batam: [1.1301, 104.0529], tanjungpinang: [0.9186, 104.4465],
  bandaaceh: [5.5483, 95.3238], pontianak: [-0.0263, 109.3425], banjarmasin: [-3.3186, 114.5944],
  makassar: [-5.1477, 119.4327], denpasar: [-8.6705, 115.2126], yogyakarta: [-7.7956, 110.3695],
  semarang: [-6.9932, 110.4203], solo: [-7.5755, 110.8243], malang: [-7.9666, 112.6326],
  balikpapan: [-1.2379, 116.8529], samarinda: [-0.5022, 117.1536], manado: [1.4748, 124.8421],
  lampung: [-5.4292, 105.261], bengkulu: [-3.7928, 102.2608], serang: [-6.11, 106.15],
  bogor: [-6.595, 106.8166], bekasi: [-6.2383, 106.9756], tangerang: [-6.1783, 106.6319],
  tegal: [-6.8698, 109.1401], purwokerto: [-7.4249, 109.23], kediri: [-7.848, 112.0178],
  jember: [-8.1689, 113.702], mataram: [-8.5833, 116.1167], kupang: [-10.1772, 123.607],
  tarakan: [3.3, 117.6333], ambon: [-3.6954, 128.1814], jayapura: [-2.5916, 140.669]
};
const rad = (d) => (d * Math.PI) / 180;
function haversine(a, b) {
  const R = 6371;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
const cariKota = (s) => {
  const k = String(s || '').toLowerCase().replace(/[^a-z]/g, '');
  if (KOTA[k]) return k;
  return Object.keys(KOTA).find(x => x.startsWith(k.slice(0, 4)) && k.length >= 3) || null;
};

T('jaukkota', '🗺️ Jarak lurus & estimasi jalan antarkota', 'jaukkota pekanbaru medan', ['jarakkota'], ({ m, args }) => {
  const a = cariKota(args[0]), b = cariKota(args[1]);
  if (!a || !b) return m.reply(`Pakai: *${P()}jaukkota pekanbaru medan*\nKota tersedia (${Object.keys(KOTA).length}): ` +
    Object.keys(KOTA).slice(0, 18).join(' · ') + ' …');
  const km = haversine(KOTA[a], KOTA[b]);
  const jalan = km * 1.25;
  return m.reply(`🗺️ *JARAK KOTA*\n${GARIS}\n` +
    `${a.toUpperCase()} → ${b.toUpperCase()}\n` +
    `Garis lurus : *${num(km, 1)} km*\n` +
    `Perkiraan jalan (±25%) : *${num(jalan, 0)} km*\n\n` +
    `🕐 Mobil 60 km/j : ${num(jalan / 60, 1)} jam\n🕐 Motor 50 km/j : ${num(jalan / 50, 1)} jam\n` +
    `⛽ BBM (12 km/l, ${rp(10000)}/l) : ${rp((jalan / 12) * 10000)}`);
}, 'pekanbaru medan');

T('kiblat', '🕋 Arah kiblat (derajat dari utara) & jarak ke Makkah', 'kiblat pekanbaru', ['arahkiblat'], ({ m, args }) => {
  const kota = cariKota(args[0]);
  let lat, lon, nama;
  if (kota) { [lat, lon] = KOTA[kota]; nama = kota; }
  else {
    lat = angka(args[0]); lon = angka(args[1]); nama = 'lokasimu';
    if (![lat, lon].every(Number.isFinite)) return m.reply(`Pakai: *${P()}kiblat pekanbaru*\natau *${P()}kiblat 0.5071 101.4478* (lintang bujur)`);
  }
  const KAB = [21.4225, 39.8262];
  const dLon = rad(KAB[1] - lon);
  const y = Math.sin(dLon);
  const x = Math.cos(rad(lat)) * Math.tan(rad(KAB[0])) - Math.sin(rad(lat)) * Math.cos(dLon);
  let arah = (Math.atan2(y, x) * 180) / Math.PI;
  if (arah < 0) arah += 360;
  const km = haversine([lat, lon], KAB);
  const mata = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'][Math.round(arah / 45) % 8];
  return m.reply(`🕋 *ARAH KIBLAT*\n${GARIS}\n` +
    `Lokasi : ${nama} (${num(lat, 4)}, ${num(lon, 4)})\n` +
    `Arah : *${num(arah, 1)}°* dari utara (searah jarum jam)\n` +
    `Mata angin : ${mata}\nJarak ke Makkah : *${num(km, 0)} km*\n\n` +
    `Cara pakai: buka kompas HP, putar sampai angka ${num(arah, 0)}° di atas. ` +
    `Untuk Pekanbaru arahnya ±${num(arah, 0)}° = barat laut.`);
}, 'pekanbaru');

T('jamdunia', '🌍 Jam sekarang di beberapa zona waktu', 'jamdunia [wib|wita|wit|gmt]', ['worldclock'], ({ m, args }) => {
  const pilih = String(args[0] || '').toLowerCase();
  const ZONA = [
    ['WIB (Jakarta/Pekanbaru)', 7], ['WITA (Makassar/Bali)', 8], ['WIT (Jayapura)', 9],
    ['Singapura/Malaysia', 8], ['Makkah (Arab Saudi)', 3], ['Tokyo', 9], ['London', 0], ['New York', -5]
  ];
  const sekarang = Date.now();
  const baris = ZONA.filter(([n]) => !pilih || n.toLowerCase().includes(pilih))
    .map(([n, off]) => {
      const d = new Date(sekarang + off * 3600e3);
      return `• ${n} : *${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}*` +
        (pilih ? ` (${d.getUTCDate()}/${d.getUTCMonth() + 1})` : '');
    });
  return m.reply(`🌍 *JAM DUNIA*\n${GARIS}\n${baris.join('\n')}\n\nWaktu server: ${new Date().toLocaleString('id-ID')}`);
}, '');

/* ======================== 3. WETON, PASARAN, NEPTU ======================== */
const HARI7 = ['Jumat', 'Sabtu', 'Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis'];
const PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'];
const NEPTU_HARI = { Minggu: 5, Senin: 4, Selasa: 3, Rabu: 7, Kamis: 8, Jumat: 6, Sabtu: 9 };
const NEPTU_PASARAN = { Legi: 5, Pahing: 9, Pon: 7, Wage: 4, Kliwon: 8 };
const ACUAN = Date.UTC(1945, 7, 17); /* 17 Agustus 1945 = Jumat Legi */


T('neptujodoh', '💞 Neptu pasangan & kategori kecocokan (tradisi Jawa)', 'neptujodoh 1998-05-17 1999-08-02', ['wetonjodoh'], ({ m, args }) => {
  const hitung = (t) => {
    const c = String(t || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (!c) return null;
    const d = Date.UTC(+c[1], +c[2] - 1, +c[3]);
    const hari = Math.floor((d - ACUAN) / 864e5);
    const h = HARI7[((hari % 7) + 7) % 7], ps = PASARAN[((hari % 5) + 5) % 5];
    return { weton: `${h} ${ps}`, neptu: NEPTU_HARI[h] + NEPTU_PASARAN[ps] };
  };
  const a = hitung(args[0]), b = hitung(args[1]);
  if (!a || !b) return pakai(m, 'neptujodoh 1998-05-17 1999-08-02');
  const total = a.neptu + b.neptu;
  const sisa = total % 7;
  const ARTi = {
    1: 'Wasesa Segara — lapang dada, pemaaf',
    2: 'Tunggak Semi — rezeki kuat, mudah pulih',
    3: 'Satriya Wibawa — dihormati, berwibawa',
    4: 'Sumur Sinaba — jadi tempat bertanya orang',
    5: 'Bumi Kapetak — rajin, kadang keras hati',
    6: 'Satriya Wirang — sering diuji, perlu rendah hati',
    7: 'Pandan Wangi — disukai, tapi mudah cemburu'
  };
  return m.reply(`💞 *NEPTU JODOH*\n${GARIS}\n` +
    `Kamu : ${a.weton} (neptu ${a.neptu})\nPasangan : ${b.weton} (neptu ${b.neptu})\n` +
    `Jumlah neptu : ${total} → sisa ${sisa} dari 7\n` +
    `Kategori : *${ARTi[sisa] || '—'}*\n\n⚠️ Ini hitungan tradisi untuk seru-seruan, bukan penentu jodoh.`);
}, '1998-05-17 1999-08-02');

/* ============================ 4. PANTUN & PEPATAH ========================= */
const PANTUN = {
  cinta: [
    ['Menanam jagung di tepi sawah,\nRumput tumbuh bergoyang-goyang;', 'Kalau memang sudah berjodoh,\nJarak jauh tak jadi halang.'],
    ['Pucuk pauh delima batu,\nAnak sembilang di tapak tangan;', 'Jauh di mata orang tak tahu,\nDi hati rindu bertambah bukan.'],
    ['Naik perahu ke Tanjung Pinang,\nSinggah sebentar membeli kain;', 'Sekali pandang hati tertawan,\nRasa rindu tak dapat ditahan.']
  ],
  nasihat: [
    ['Cencang dua segeragai,\nDua-dua boleh dimakan;', 'Hidup ini sekali saja,\nJangan sampai menyesal kemudian.'],
    ['Berdiri pohon di tengah padang,\nDahan patah ditimpa angin;', 'Bertutur kata berhati-hati,\nMulut bisa jadi duri.'],
    ['Padi segenggam diasah lading,\nRumput jangan diinjak-injak;', 'Rezeki secuil dicari jangan,\nJangan lupa berdoa banyak.']
  ],
  rindu: [
    ['Bunga sekuntum di halaman,\nDisiram tiap hari pagi;', 'Bila rindu tak tertahan,\nKirim salam lewat diri ini.'],
    ['Bulan penuh di tengah malam,\nBintang bertabur di langit biru;', 'Ku berlayar jauh di lautan,\nHatiku tinggal padamu.']
  ],
  kampung: [
    ['Sungai Siak airnya tenang,\nPerahu lewat bawa tenggiling;', 'Tanah kelahiran tempat ku senang,\nJasanya tak pernah ku lupakan.'],
    ['Pekanbaru kota bertuah,\nBunga kamboja di halaman raja;', 'Adat Melayu penuh berkah,\nSyukur ku pada Yang Maha Kuasa.']
  ],
  kerja: [
    ['Kalau berladang jangan ditunda,\nMusim hujan datang mari dipakai;', 'Kalau usaha jangan sekadar kata,\nMulai sekarang jangan menanti lagi.'],
    ['Menggiling padi di tepi rumah,\nBeras dibungkus daun mengkuang;', 'Bekerja keras jangan sampai lemah,\nHasilnya nanti pasti beruang.']
  ]
};
T('pantunmelayu', '🌺 Pantun Melayu siap kirim (5 tema)', 'pantunmelayu [tema]', ['pantunme'], ({ m, args }) => {
  const tema = String(args[0] || '').toLowerCase();
  const kunci = Object.keys(PANTUN).find(k => k.startsWith(tema.slice(0, 3)) && tema) || Object.keys(PANTUN)[Math.floor(Math.random() * 5)];
  const arr = PANTUN[kunci];
  const [sampiran, isi] = arr[Math.floor(Math.random() * arr.length)];
  return m.reply(`🌺 *PANTUN — ${kunci.toUpperCase()}*\n${GARIS}\n${sampiran}\n${isi}\n\n` +
    `Tema lain: ${Object.keys(PANTUN).join(' · ')}`);
}, 'cinta');

const PEPATAH = [
  ['Tak lapuk dek hujan, tak lekang dek panas', 'Sesuatu yang tetap utuh walau diuji waktu — biasanya tentang adat atau janji.'],
  ['Kain yang sudah buruk janganlah dijual belah', 'Rahasia keluarga sebaiknya tidak dibeberkan.'],
  ['Adat bersendi syarak, syarak bersendi kitabullah', 'Adat Melayu berpijak pada syariat.'],
  ['Kening sama berpaut, adat sama dipegang', 'Sesama orang Melayu seia sekata menjaga adat.'],
  ['Kalau takut dilimbur pasang, jangan berumah di tepi pantai', 'Berani mengambil risiko harus siap menanggung akibatnya.'],
  ['Sekali air bah, sekali tepian berubah', 'Setiap zaman punya aturan yang berganti.'],
  ['Lain padang lain belalang, lain lubuk lain ikannya', 'Adat dan kebiasaan berbeda antardaerah.'],
  ['Berat sama dipikul, ringan sama dijinjing', 'Susahlah yang ringan sama-sama dijalani.'],
  ['Bersua di hutan, bertemu di jalan', 'Pertemuan tak terduga dari orang yang saling mencari.'],
  ['Unik tarik khianat, tarik menarikh benci', 'Kecurangan akan berbalik kepada pelakunya.'],
  ['Belum duduk sudah berlunjur', 'Ingin enaknya sekarang, tanpa berusaha.'],
  ['Pucuk dicita ulam pun sampai', 'Mendapat dua keuntungan sekaligus.'],
  ['Kecil-kecil cabai rawit', 'Orang kecil badan tapi berani.'],
  ['Malu bertanya sesat di jalan', 'Jangan segan bertanya bila belum paham.'],
  ['Sesal dahulu pendapatan, sesal kemudian tidak berguna', 'Pikirkan dulu sebelum bertindak.']
];
T('pepatahmelayu', '📜 Pepatah Melayu + artinya', 'pepatahmelayu [kata]', ['pepatah'], ({ m, args }) => {
  const cari = String(args.join(' ') || '').toLowerCase();
  const hasil = cari ? PEPATAH.filter(([p, a]) => (p + a).toLowerCase().includes(cari)) : PEPATAH;
  if (!hasil.length) return m.reply(`Tidak ada pepatah yang memuat *${cari}*. Coba 1–2 kata lain.`);
  const ambil = cari ? hasil.slice(0, 5) : [hasil[Math.floor(Math.random() * hasil.length)]];
  return m.reply(`📜 *PEPATAH MELAYU* (${PEPATAH.length} tersedia)\n${GARIS}\n` +
    ambil.map(([p, a]) => `“${p}”\n_${a}_`).join('\n\n') +
    (cari ? '' : `\n\nCari lagi: *${P()}pepatahmelayu adat*`));
}, '');

/* ============================== 5. LISTRIK & BBM ========================== */
T('listriktoken', '⚡ Token listrik: kWh yang didapat + perkiraan habis', 'listriktoken 100000 [golongan]', ['tokonlistrik'], ({ m, args }) => {
  const beli = angka(args[0]);
  if (!Number.isFinite(beli)) return pakai(m, 'listriktoken 100000');
  const gol = /1300/i.test(String(args[1] || '')) ? 1444.7 : /900/i.test(String(args[1] || '')) ? 1352 : 1444.7;
  const kwh = beli / gol;
  return m.reply(`⚡ *TOKEN LISTRIK*\n${GARIS}\n` +
    `Beli : ${rp(beli)}\nTarif rata² (termasuk PPJ) : ${rp(gol)}/kWh\n` +
    `Dapat : *${num(kwh, 2)} kWh*\n\n` +
    `Tahan berapa lama?\n• 450 W nyala 12 j : ${num(kwh / (0.45 * 12), 1)} hari\n` +
    `• 900 W nyala 10 j : ${num(kwh / (0.9 * 10), 1)} hari\n` +
    `• 1300 W nyala 8 j : ${num(kwh / (1.3 * 8), 1)} hari`);
}, '100000');

T('biayalistrik', '🔌 Biaya listrik bulanan alat rumah (watt × jam × hari)', 'biayalistrik 100 8 30 [tarif]', ['listrikalat'], ({ m, args }) => {
  const watt = angka(args[0]), jam = angka(args[1]), hari = angka(args[2]);
  if (![watt, jam].every(Number.isFinite)) return pakai(m, 'biayalistrik 100 8 30');
  const h = Number.isFinite(hari) ? hari : 30;
  const tarif = Number.isFinite(angka(args[3])) ? angka(args[3]) : 1444.7;
  const kwh = (watt / 1000) * jam * h;
  return m.reply(`🔌 *BIAYA LISTRIK ALAT*\n${GARIS}\n` +
    `Daya : ${num(watt, 0)} watt\nPemakaian : ${num(jam, 1)} jam/hari × ${num(h, 0)} hari\n` +
    `Energi : *${num(kwh, 2)} kWh*\n` +
    `Biaya : *${rp(kwh * tarif)}* (tarif ${rp(tarif)}/kWh)\n\n` +
    `Contoh patokan: AC 1 PK ±750 W · kulkas ±100 W · setrika ±300 W · pompa air ±125 W.`);
}, '100 8 30');

T('hematlampu', '💡 Hemat ganti lampu: LED vs pijar per tahun', 'hematlampu 4 8 30', ['ledhemat'], ({ m, args }) => {
  const jumlah = angka(args[0]), jam = angka(args[1]), hari = angka(args[2]);
  if (![jumlah, jam].every(Number.isFinite)) return pakai(m, 'hematlampu 4 8 30');
  const h = Number.isFinite(hari) ? hari : 30;
  const tarif = 1444.7;
  const kwhLed = (jumlah * 9 / 1000) * jam * h * 12;
  const kwhPijar = (jumlah * 40 / 1000) * jam * h * 12;
  return m.reply(`💡 *HEMAT LAMPU*\n${GARIS}\n` +
    `Jumlah : ${num(jumlah, 0)} titik · ${num(jam, 0)} jam/hari\n\n` +
    `LED 9 W : *${rp(kwhLed * tarif)}/tahun* (${num(kwhLed, 1)} kWh)\n` +
    `Pijar 40 W : ${rp(kwhPijar * tarif)}/tahun\n` +
    `Hemat : *${rp((kwhPijar - kwhLed) * tarif)}/tahun*\n\n` +
    `LED 9 W setara terang pijar 60 W; umur LED ±15.000 jam vs pijar 1.000 jam.`);
}, '4 8 30');

T('biayabbm', '⛽ Biaya BBM perjalanan (jarak, konsumsi, harga)', 'biayabbm 300 12 10000', ['bbm'], ({ m, args }) => {
  const km = angka(args[0]), konsumsi = angka(args[1]), harga = angka(args[2]);
  if (![km, konsumsi].every(Number.isFinite) || konsumsi <= 0) return pakai(m, 'biayabbm 300 12 10000');
  const h = Number.isFinite(harga) ? harga : 10000;
  const liter = km / konsumsi;
  return m.reply(`⛽ *BIAYA BBM*\n${GARIS}\n` +
    `Jarak : ${num(km, 0)} km\nKonsumsi : ${num(konsumsi, 1)} km/liter\nHarga : ${rp(h)}/liter\n` +
    `BBM : *${num(liter, 2)} liter* → *${rp(liter * h)}*\n` +
    `Per km : ${rp((liter * h) / km)}\n\n` +
    `Pulang-pergi : ${rp(liter * h * 2)} · tol/parkir belum dihitung.`);
}, '300 12 10000');

T('waktutempuh', '🕐 Waktu tempuh dari jarak & kecepatan (+ istirahat)', 'waktutempuh 300 60 [istirahat]', ['tempuh'], ({ m, args }) => {
  const km = angka(args[0]), kec = angka(args[1]);
  if (![km, kec].every(Number.isFinite) || kec <= 0) return pakai(m, 'waktutempuh 300 60 30');
  const istirahat = angka(args[2]) || 0;
  const total = (km / kec) * 60 + istirahat;
  const jj = Math.floor(total / 60), mm = Math.round(total % 60);
  return m.reply(`🕐 *WAKTU TEMPUH*\n${GARIS}\n` +
    `Jarak ${num(km, 0)} km · kecepatan rata² ${num(kec, 0)} km/j\n` +
    `Jalan : ${num((km / kec) * 60, 0)} menit\nIstirahat : ${num(istirahat, 0)} menit\n` +
    `Total : *${jj} jam ${mm} menit*\n\n` +
    `Berangkat sekarang → tiba ±${new Date(Date.now() + total * 60000).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`);
}, '300 60 30');

T('bagipengeluaran', '🧾 Bagi biaya patungan perjalanan/kegiatan', 'bagipengeluaran 1200000 4 [namalain]', [], ({ m, args }) => {
  const total = angka(args[0]), orang = angka(args[1]);
  if (![total, orang].every(Number.isFinite) || orang < 1) return pakai(m, 'bagipengeluaran 1200000 4');
  const per = total / orang;
  return m.reply(`🧾 *PATUNGAN*\n${GARIS}\n` +
    `Total : ${rp(total)}\nOrang : ${num(orang, 0)}\n` +
    `Per orang : *${rp(per)}*\n\n` +
    `Kalau ada yang bayar lebih dulu, pakai pembulatan ke atas ${rp(Math.ceil(per / 5000) * 5000)} supaya tidak ada yang nombok.`);
}, '1200000 4');

module.exports = { category: 'tools', commands, __jumlah: Object.keys(commands).length };
