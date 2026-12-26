'use strict';
/* ============================================================================
 * HITUNG 3 — kalkulator nyata: zakat, keuangan usaha, kebun sawit/karet,
 * perikanan, ternak, kebugaran.
 *
 * Aturan modul ini:
 *   • TIDAK memanggil API apa pun → tidak bisa mati karena layanan luar.
 *   • TIDAK ada perintah "daftar/ringkasan menu" (itu tugas .menu / .help).
 *   • Setiap angka dikembalikan lengkap dengan asumsi yang dipakai, supaya
 *     pengguna tahu dari mana angkanya datang dan bisa menggantinya sendiri.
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
const bulat = (n, d = 2) => Number(Number(n).toFixed(d));
const num = (n, d = 2) => bulat(n, d).toLocaleString('id-ID');
const kg = (n) => `${num(n, 2)} kg`;
const kosong = (m, contoh) => m.reply(`Pakai: *${contoh}*`);
const pakai = (m, c) => kosong(m, P() + c);
const D = (nama, desc, usage, alias, fn, contoh) => {
  commands[nama] = { name: nama, category: 'ekonomi', desc, usage: P() + usage, alias: alias || [], contoh: contoh || '', async run(ctx) { return fn(ctx); } };
};
const T = (nama, desc, usage, alias, fn, contoh) => {
  commands[nama] = { name: nama, category: 'tools', desc, usage: P() + usage, alias: alias || [], contoh: contoh || '', async run(ctx) { return fn(ctx); } };
};

/* ============================ A. ZAKAT & IBADAH ============================ */
D('zakatpenghasilan', '💰 Zakat penghasilan 2,5% + cek nisab 85 g emas', 'zakatpenghasilan 8000000 [hargaemas]', ['zakatharta', 'zakatgaji'], ({ m, args }) => {
  const p = angka(args[0]);
  if (!Number.isFinite(p)) return pakai(m, 'zakatpenghasilan 8000000');
  const hEmas = Number.isFinite(angka(args[1])) ? angka(args[1]) : 1650000;
  const nisab = 85 * hEmas;
  const wajib = p >= nisab;
  return m.reply(`💰 *ZAKAT PENGHASILAN*\n${GARIS}\n` +
    `Penghasilan : ${rp(p)}/bulan\n` +
    `Nisab (85 g × ${rp(hEmas)}) : ${rp(nisab)}\n` +
    `Status : ${wajib ? '✅ wajib zakat' : '➖ belum wajib (di bawah nisab)'}\n` +
    `Zakat 2,5% : *${rp(p * 0.025)}*/bulan\n\n` +
    `Asumsi harga emas ${rp(hEmas)}/gram — ganti dengan harga hari ini:\n*${P()}zakatpenghasilan ${Math.round(p)} 1700000*`);
}, '8000000');

D('zakatemas', '🥇 Zakat emas & perak (nisab emas 85 g, perak 595 g)', 'zakatemas 100', ['zakatsimpenan'], ({ m, args }) => {
  const g = angka(args[0]);
  if (!Number.isFinite(g)) return pakai(m, 'zakatemas 100');
  const perak = /perak|silver/i.test(String(args[1] || ''));
  const nisab = perak ? 595 : 85;
  const kadar = perak ? 0.025 : 0.025;
  return m.reply(`🥇 *ZAKAT ${perak ? 'PERAK' : 'EMAS'}*\n${GARIS}\n` +
    `Berat : ${num(g, 2)} gram\nNisab : ${nisab} gram\n` +
    `Status : ${g >= nisab ? '✅ wajib zakat' : `➖ kurang ${num(nisab - g, 2)} gram`}\n` +
    `Zakat ${kadar * 100}% : *${num(g * kadar, 3)} gram*` +
    (g >= nisab ? `\nKalau diuangkan (asumsi 1.650.000/g): *${rp(g * kadar * 1650000)}*` : '') +
    `\n\nSyarat: sudah dimiliki 1 tahun (haul).`);
}, '100');

D('zakatfitrah', '🍚 Zakat fitrah: 2,5 kg beras/jiwa + nilainya', 'zakatfitrah 4 [hargaberas]', ['fitrah'], ({ m, args }) => {
  const jiwa = angka(args[0]);
  if (!Number.isFinite(jiwa)) return pakai(m, 'zakatfitrah 4 15000');
  const h = Number.isFinite(angka(args[1])) ? angka(args[1]) : 15000;
  return m.reply(`🍚 *ZAKAT FITRAH*\n${GARIS}\n` +
    `Jiwa : ${num(jiwa, 0)} orang\nBerat : *${kg(jiwa * 2.5)} beras* (2,5 kg/jiwa)\n` +
    `Atau uang : *${rp(jiwa * 2.5 * h)}* (beras ${rp(h)}/kg)\n\n` +
    `Boleh juga 3,5 liter/jiwa ≈ ${num(jiwa * 3.5, 1)} liter.`);
}, '4 15000');

D('fidyah', '🍲 Fidyah puasa (1 mud ≈ 675 g beras per hari)', 'fidyah 7 [hargaberas]', ['bayarfidyah'], ({ m, args }) => {
  const hari = angka(args[0]);
  if (!Number.isFinite(hari)) return pakai(m, 'fidyah 7 15000');
  const h = Number.isFinite(angka(args[1])) ? angka(args[1]) : 15000;
  return m.reply(`🍲 *FIDYAH PUASA*\n${GARIS}\n` +
    `Hari ditinggalkan : ${num(hari, 0)}\n1 mud ≈ 675 gram beras\n` +
    `Beras : *${kg(hari * 0.675)}*\nUang : *${rp(hari * 0.675 * h)}*` +
    `\n\nBoleh juga 1 porsi makan/hari: ${rp(hari * 15000)} (asumsi 15.000/porsi).`);
}, '7 15000');

D('qurban', '🐄 Qurban: patungan sapi untuk 7 orang', 'qurban 35000000 [orang]', ['qurbansapi'], ({ m, args }) => {
  const harga = angka(args[0]);
  if (!Number.isFinite(harga)) return pakai(m, 'qurban 35000000 7');
  const orang = Number.isFinite(angka(args[1])) ? angka(args[1]) : 7;
  return m.reply(`🐄 *PATUNGAN QURBAN SAPI*\n${GARIS}\n` +
    `Harga sapi : ${rp(harga)}\nJumlah peserta : ${num(orang, 0)} orang (maks 7)\n` +
    `Per orang : *${rp(harga / orang)}*\n` +
    `Sisa urunan bila ${num(orang, 0)} orang : ${rp(harga - Math.round(harga / orang) * orang)}\n\n` +
    `${orang > 7 ? '⚠️ Satu sapi maksimal 7 orang.\n' : ''}Kambing/domba: 1 ekor untuk 1 orang.`);
}, '35000000 7');

D('aqiqah', '🐐 Aqiqah: 2 kambing (laki-laki) / 1 kambing (perempuan)', 'aqiqah laki 2500000', ['aqiqahan'], ({ m, args }) => {
  const jenis = /perempuan|cewek|p|^1$/i.test(String(args[0] || '')) ? 'perempuan' : 'laki';
  const h = Number.isFinite(angka(args[1])) ? angka(args[1]) : 2500000;
  const ekor = jenis === 'laki' ? 2 : 1;
  return m.reply(`🐐 *AQIQAH (${jenis.toUpperCase()})*\n${GARIS}\n` +
    `Kambing : *${ekor} ekor*\nHarga/ekor : ${rp(h)}\nTotal : *${rp(ekor * h)}*\n\n` +
    `Boleh diganti sapi 1 ekor (1/7 bagian bila patungan).`);
}, 'laki 2500000');

D('mahar', '💍 Rincian mahar & seserahan', 'mahar 5000000 2000000', ['maharnikah'], ({ m, args }) => {
  const mahar = angka(args[0]);
  if (!Number.isFinite(mahar)) return pakai(m, 'mahar 5000000 2000000');
  const lainnya = angka(args[1]) || 0;
  return m.reply(`💍 *RENCANA MAHAR*\n${GARIS}\n` +
    `Mahar : ${rp(mahar)}\nSeserahan : ${rp(lainnya)}\n` +
    `Total : *${rp(mahar + lainnya)}*\n\n` +
    `Saran alokasi seserahan:\n• Perhiasan 40% — ${rp(lainnya * 0.4)}\n• Pakaian & sepatu 25% — ${rp(lainnya * 0.25)}\n` +
    `• Perlengkapan ibadah 20% — ${rp(lainnya * 0.2)}\n• Cadangan 15% — ${rp(lainnya * 0.15)}`);
}, '5000000 2000000');

/* ============================== B. KEUANGAN ================================ */

D('dpnabung', '🎯 Berapa bulan nabung untuk DP rumah/motor', 'dpnabung 150000000 10 2000000', ['nabungdp'], ({ m, args }) => {
  const harga = angka(args[0]), persen = angka(args[1]), perBulan = angka(args[2]);
  if (![harga, persen, perBulan].every(Number.isFinite) || perBulan <= 0) return pakai(m, 'dpnabung 150000000 10 2000000');
  const target = harga * (persen / 100);
  const bulan = Math.ceil(target / perBulan);
  return m.reply(`🎯 *TABUNGAN DP*\n${GARIS}\n` +
    `Harga : ${rp(harga)}\nDP ${num(persen, 0)}% = *${rp(target)}*\n` +
    `Nabung : ${rp(perBulan)}/bulan\n` +
    `Butuh : *${bulan} bulan* (${num(bulan / 12, 1)} tahun)\n` +
    `Selesai sekitar : ${new Date(Date.now() + bulan * 30.4 * 864e5).toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}`);
}, '150000000 10 2000000');

D('diskon2', '🏷️ Diskon bertingkat (50% + 20%)', 'diskon2 500000 50 20', ['diskonkembar'], ({ m, args }) => {
  const h = angka(args[0]), d1 = angka(args[1]), d2 = angka(args[2]);
  if (![h, d1].every(Number.isFinite)) return pakai(m, 'diskon2 500000 50 20');
  const d2x = Number.isFinite(d2) ? d2 : 0;
  const akhir = h * (1 - d1 / 100) * (1 - d2x / 100);
  return m.reply(`🏷️ *DISKON BERTINGKAT*\n${GARIS}\n` +
    `Harga awal : ${rp(h)}\nDiskon 1 : ${num(d1, 0)}% → ${rp(h * (1 - d1 / 100))}\n` +
    `Diskon 2 : ${num(d2x, 0)}% → *${rp(akhir)}*\n` +
    `Hemat : *${rp(h - akhir)}* (${num((1 - akhir / h) * 100, 1)}%)\n\n` +
    `⚠️ Bukan ${num(d1 + d2x, 0)}% — diskon kedua dihitung dari harga setelah diskon pertama.`);
}, '500000 50 20');

D('cashback', '💸 Cashback & harga bersih setelah promo', 'cashback 300000 10 [ongkir]', [], ({ m, args }) => {
  const h = angka(args[0]), cb = angka(args[1]);
  if (![h, cb].every(Number.isFinite)) return pakai(m, 'cashback 300000 10 20000');
  const ongkir = angka(args[2]) || 0;
  const kembali = h * (cb / 100);
  return m.reply(`💸 *CASHBACK*\n${GARIS}\n` +
    `Harga : ${rp(h)}\nCashback ${num(cb, 0)}% : *${rp(kembali)}*\n` +
    `Ongkir : ${rp(ongkir)}\nBayar di muka : *${rp(h + ongkir)}*\n` +
    `Efektif setelah cashback : ${rp(h + ongkir - kembali)}`);
}, '300000 10 20000');


D('thr', '🎁 THR prorata sesuai masa kerja', 'thr 5000000 8', ['thrprorata'], ({ m, args }) => {
  const gaji = angka(args[0]), bulanKerja = angka(args[1]);
  if (![gaji, bulanKerja].every(Number.isFinite)) return pakai(m, 'thr 5000000 8');
  const thr = gaji * Math.min(bulanKerja, 12) / 12;
  return m.reply(`🎁 *THR PRORATA*\n${GARIS}\n` +
    `Gaji : ${rp(gaji)}/bulan\nMasa kerja : ${num(bulanKerja, 1)} bulan\n` +
    `THR : *${rp(thr)}*\n\n` +
    (bulanKerja >= 12 ? 'Masa kerja ≥ 12 bulan → THR 1× gaji penuh.' : 'Kurang 12 bulan → dihitung proporsional (Permenaker 6/2016).'));
}, '5000000 8');

D('lembur', '⏰ Upah lembur per jam (rumus 1/173)', 'lembur 5000000 4', ['upahlembur'], ({ m, args }) => {
  const gaji = angka(args[0]), jam = angka(args[1]);
  if (![gaji, jam].every(Number.isFinite)) return pakai(m, 'lembur 5000000 4');
  const perJam = gaji / 173;
  const hariKerja = perJam * 1.5 * jam;
  const libur = perJam * 2 * jam;
  return m.reply(`⏰ *UPAH LEMBUR*\n${GARIS}\n` +
    `Gaji bulanan : ${rp(gaji)}\nUpah/jam (gaji÷173) : ${rp(perJam)}\n` +
    `Lembur ${num(jam, 1)} jam hari kerja (×1,5) : *${rp(hariKerja)}*\n` +
    `Lembur ${num(jam, 1)} jam hari libur (×2) : *${rp(libur)}*`);
}, '5000000 4');


D('hppmargin', '🏷️ Harga jual dari HPP + margin (dan sebaliknya)', 'hppmargin 25000 40', ['pasangharga'], ({ m, args }) => {
  const hpp = angka(args[0]), margin = angka(args[1]);
  if (![hpp, margin].every(Number.isFinite)) return pakai(m, 'hppmargin 25000 40');
  const jual = hpp * (1 + margin / 100);
  return m.reply(`🏷️ *HARGA JUAL*\n${GARIS}\n` +
    `HPP : ${rp(hpp)}\nMargin ${num(margin, 0)}% : ${rp(jual - hpp)}\n` +
    `Harga jual : *${rp(jual)}*\n\n` +
    `Kalau harga pasar ${rp(jual)} tapi mau margin ${num(margin, 0)}% dari harga jual:\n` +
    `jual = HPP ÷ (1 − ${num(margin, 0)}/100) = *${rp(hpp / (1 - margin / 100))}*`);
}, '25000 40');

D('bepunit', '⚖️ Titik impas (BEP) unit & omzet', 'bepunit 5000 3000 20000000', ['bep', 'impas'], ({ m, args }) => {
  const jual = angka(args[0]), variabel = angka(args[1]), tetap = angka(args[2]);
  if (![jual, variabel, tetap].every(Number.isFinite)) return pakai(m, 'bepunit 5000 3000 20000000');
  const margin = jual - variabel;
  if (margin <= 0) return m.reply('❌ Harga jual harus lebih besar dari biaya variabel per unit.');
  const unit = Math.ceil(tetap / margin);
  return m.reply(`⚖️ *TITIK IMPAS (BEP)*\n${GARIS}\n` +
    `Harga jual/unit : ${rp(jual)}\nBiaya variabel/unit : ${rp(variabel)}\n` +
    `Margin kontribusi : ${rp(margin)}\nBiaya tetap/bulan : ${rp(tetap)}\n\n` +
    `BEP : *${num(unit, 0)} unit/bulan* ≈ ${num(Math.ceil(unit / 30), 0)} unit/hari\n` +
    `BEP omzet : *${rp(unit * jual)}*\n\nTarget untung ${rp(5000000)}/bulan → jual ${num(Math.ceil((tetap + 5000000) / margin), 0)} unit.`);
}, '5000 3000 20000000');

D('komisimarket', '🛒 Potongan komisi marketplace & uang masuk', 'komisimarket 150000 8 20', ['komisishopee'], ({ m, args }) => {
  const harga = angka(args[0]), komisi = angka(args[1]);
  if (![harga, komisi].every(Number.isFinite)) return pakai(m, 'komisimarket 150000 8 20');
  const voucher = angka(args[2]) || 0;
  const potKomisi = harga * komisi / 100;
  const potVoucher = harga * voucher / 100;
  const masuk = harga - potKomisi - potVoucher;
  return m.reply(`🛒 *KOMISI MARKETPLACE*\n${GARIS}\n` +
    `Harga jual : ${rp(harga)}\nKomisi ${num(komisi, 0)}% : −${rp(potKomisi)}\n` +
    (voucher ? `Voucher toko ${num(voucher, 0)}% : −${rp(potVoucher)}\n` : '') +
    `Uang masuk : *${rp(masuk)}* (${num(masuk / harga * 100, 1)}% dari harga)`);
}, '150000 8 20');

D('ongkirvolume', '📦 Berat volumetrik ekspedisi (P×L×T ÷ 6000)', 'ongkirvolume 40 30 20 2', ['beratvolume'], ({ m, args }) => {
  const p = angka(args[0]), l = angka(args[1]), t = angka(args[2]), berat = angka(args[3]);
  if (![p, l, t].every(Number.isFinite)) return pakai(m, 'ongkirvolume 40 30 20 2');
  const vol = (p * l * t) / 6000;
  const asli = Number.isFinite(berat) ? berat : 0;
  const pakai2 = Math.max(vol, asli);
  return m.reply(`📦 *BERAT VOLUMETRIK*\n${GARIS}\n` +
    `Dimensi : ${num(p, 0)}×${num(l, 0)}×${num(t, 0)} cm\n` +
    `Volume : ${num(vol, 2)} kg\nBerat timbangan : ${num(asli, 2)} kg\n` +
    `Ditagih : *${num(pakai2, 2)} kg* (${vol > asli ? 'volume lebih besar' : 'berat asli lebih besar'})\n\n` +
    `Pembagi lain: darat 6000, udara 6000, beberapa jasa 5000.`);
}, '40 30 20 2');


D('rasioutang', '📉 Rasio cicilan vs penghasilan (aman < 30%)', 'rasioutang 8000000 2500000', ['debtRatio'], ({ m, args }) => {
  const income = angka(args[0]), cicilan = angka(args[1]);
  if (![income, cicilan].every(Number.isFinite) || income <= 0) return pakai(m, 'rasioutang 8000000 2500000');
  const rasio = cicilan / income * 100;
  const status = rasio <= 30 ? '✅ aman' : rasio <= 40 ? '⚠️ mulai berat' : '❌ berisiko';
  return m.reply(`📉 *RASIO UTANG*\n${GARIS}\n` +
    `Penghasilan : ${rp(income)}\nTotal cicilan : ${rp(cicilan)}\n` +
    `Rasio : *${num(rasio, 1)}%* → ${status}\n` +
    `Batas aman 30% : ${rp(income * 0.3)}\nSisa untuk hidup : ${rp(income - cicilan)}`);
}, '8000000 2500000');

D('bungamajemuk', '📈 Bunga majemuk: modal tumbuh berapa', 'bungamajemuk 10000000 8 10', ['compounding'], ({ m, args }) => {
  const modal = angka(args[0]), rate = angka(args[1]), tahun = angka(args[2]);
  if (![modal, rate, tahun].every(Number.isFinite)) return pakai(m, 'bungamajemuk 10000000 8 10');
  const akhir = modal * Math.pow(1 + rate / 100, tahun);
  return m.reply(`📈 *BUNGA MAJEMUK*\n${GARIS}\n` +
    `Modal : ${rp(modal)}\nBunga : ${num(rate, 2)}%/tahun\nLama : ${num(tahun, 1)} tahun\n` +
    `Akhir : *${rp(akhir)}*\nCuan : *${rp(akhir - modal)}*\n\n` +
    `Bunga tunggal (pembanding) : ${rp(modal * (1 + rate / 100 * tahun))}`);
}, '10000000 8 10');

D('deposito', '🏦 Hasil deposito setelah pajak 20%', 'deposito 50000000 5.5 12', ['bungadeposito'], ({ m, args }) => {
  const modal = angka(args[0]), rate = angka(args[1]), bulan = angka(args[2]);
  if (![modal, rate, bulan].every(Number.isFinite)) return pakai(m, 'deposito 50000000 5.5 12');
  const kotor = modal * (rate / 100) * (bulan / 12);
  const pajak = kotor * 0.2;
  return m.reply(`🏦 *DEPOSITO*\n${GARIS}\n` +
    `Modal : ${rp(modal)}\nBunga : ${num(rate, 2)}%/tahun · ${num(bulan, 0)} bulan\n` +
    `Bunga kotor : ${rp(kotor)}\nPajak 20% : −${rp(pajak)}\n` +
    `Bunga bersih : *${rp(kotor - pajak)}*\nSaldo akhir : *${rp(modal + kotor - pajak)}*`);
}, '50000000 5.5 12');


/* =========================== C. KEBUGARAN & DIET =========================== */
T('porsikalori', '🍱 Kalori per porsi dari total masakan', 'porsikalori 1200 4', ['kaloriporsi'], ({ m, args }) => {
  const total = angka(args[0]), porsi = angka(args[1]);
  if (![total, porsi].every(Number.isFinite) || porsi < 1) return pakai(m, 'porsikalori 1200 4');
  return m.reply(`🍱 *KALORI PER PORSI*\n${GARIS}\n` +
    `Total masakan : ${num(total, 0)} kkal\nDibagi : ${num(porsi, 0)} porsi\n` +
    `Per porsi : *${num(total / porsi, 0)} kkal*\n\n` +
    `Patokan: 1 porsi nasi putih ≈ 200 kkal, protein 150–250 kkal, sayur 50 kkal.`);
}, '1200 4');

T('proteinbutuh', '🥚 Kebutuhan protein harian (g/kg berat badan)', 'proteinbutuh 65 1.6', [], ({ m, args }) => {
  const bb = angka(args[0]), faktor = angka(args[1]);
  if (!Number.isFinite(bb)) return pakai(m, 'proteinbutuh 65 1.6');
  const f = Number.isFinite(faktor) ? faktor : 1.2;
  return m.reply(`🥚 *KEBUTUHAN PROTEIN*\n${GARIS}\n` +
    `Berat : ${num(bb, 1)} kg · faktor ${num(f, 2)} g/kg\n` +
    `Protein/hari : *${num(bb * f, 0)} gram*\n\n` +
    `Patokan faktor: santai 0,8–1,0 · aktif 1,2–1,4 · angkat beban 1,6–2,0\n` +
    `Setara: ${num(bb * f / 6, 0)} butir telur (6 g/butir) atau ${num(bb * f / 31, 0)} g dada ayam (31 g protein/100 g).`);
}, '65 1.6');

T('airminum', '💧 Kebutuhan air minum harian (35 ml/kg)', 'airminum 65 [menitolahraga]', [], ({ m, args }) => {
  const bb = angka(args[0]);
  if (!Number.isFinite(bb)) return pakai(m, 'airminum 65 30');
  const olahraga = angka(args[1]) || 0;
  const liter = (bb * 35) / 1000 + (olahraga / 30) * 0.5;
  return m.reply(`💧 *KEBUTUHAN AIR*\n${GARIS}\n` +
    `Berat : ${num(bb, 1)} kg\nOlahraga : ${num(olahraga, 0)} menit\n` +
    `Air/hari : *${num(liter, 2)} liter* ≈ ${Math.ceil(liter * 4)} gelas 250 ml\n\n` +
    `Tambah bila cuaca panas atau banyak berkeringat.`);
}, '65 30');

T('pace', '🏃 Pace lari & kecepatan dari jarak + waktu', 'pace 10 55', ['pacelari'], ({ m, args }) => {
  const jarak = angka(args[0]), menit = angka(args[1]);
  if (![jarak, menit].every(Number.isFinite) || jarak <= 0) return pakai(m, 'pace 10 55');
  const perKm = menit / jarak;
  const mm = Math.floor(perKm), ss = Math.round((perKm - mm) * 60);
  return m.reply(`🏃 *PACE LARI*\n${GARIS}\n` +
    `Jarak : ${num(jarak, 2)} km · waktu ${num(menit, 0)} menit\n` +
    `Pace : *${mm}'${String(ss).padStart(2, '0')}"/km*\n` +
    `Kecepatan : *${num(jarak / (menit / 60), 2)} km/jam*\n\n` +
    `Prediksi: 5K ${num(perKm * 5, 0)} mnt · 10K ${num(perKm * 10, 0)} mnt · half ${num(perKm * 21.1, 0)} mnt · full ${num(perKm * 42.2, 0)} mnt`);
}, '10 55');

T('kalorilari', '🔥 Kalori terbakar lari/jalan (kkal ≈ 1,0 × kg × km)', 'kalorilari 65 5', ['bakarkalori'], ({ m, args }) => {
  const bb = angka(args[0]), km = angka(args[1]);
  if (![bb, km].every(Number.isFinite)) return pakai(m, 'kalorilari 65 5');
  return m.reply(`🔥 *KALORI TERBAKAR*\n${GARIS}\n` +
    `Berat ${num(bb, 1)} kg · ${num(km, 2)} km\n` +
    `Lari : *${num(bb * km * 1.036, 0)} kkal*\n` +
    `Jalan cepat : *${num(bb * km * 0.65, 0)} kkal*\n` +
    `Sepeda santai : *${num(bb * km * 0.35, 0)} kkal*\n\nSetara nasi: ${num(bb * km * 1.036 / 200, 1)} porsi (200 kkal).`);
}, '65 5');

T('latihan1rm', '🏋️ Perkiraan 1RM dari beban × repetisi (Epley)', 'latihan1rm 60 8', ['onerepmax'], ({ m, args }) => {
  const beban = angka(args[0]), rep = angka(args[1]);
  if (![beban, rep].every(Number.isFinite) || rep < 1) return pakai(m, 'latihan1rm 60 8');
  const rm = beban * (1 + rep / 30);
  return m.reply(`🏋️ *PERKIRAAN 1RM*\n${GARIS}\n` +
    `Beban : ${num(beban, 1)} kg × ${num(rep, 0)} rep\n` +
    `1RM : *${num(rm, 1)} kg*\n\nBeban latihan:\n` +
    `• 5 rep (85%) : ${num(rm * 0.85, 1)} kg\n• 8 rep (75%) : ${num(rm * 0.75, 1)} kg\n` +
    `• 10 rep (70%) : ${num(rm * 0.70, 1)} kg\n• 12 rep (67%) : ${num(rm * 0.67, 1)} kg`);
}, '60 8');

T('denyutmax', '❤️ Denyut jantung maksimal & zona latihan', 'denyutmax 25', [], ({ m, args }) => {
  const umur = angka(args[0]);
  if (!Number.isFinite(umur)) return pakai(m, 'denyutmax 25');
  const max = 220 - umur;
  return m.reply(`❤️ *ZONA DENYUT JANTUNG*\n${GARIS}\n` +
    `Umur : ${num(umur, 0)} tahun · HRmax ${num(max, 0)} bpm\n\n` +
    `• Zona 1 santai 50–60% : ${num(max * 0.5, 0)}–${num(max * 0.6, 0)} bpm\n` +
    `• Zona 2 bakar lemak 60–70% : ${num(max * 0.6, 0)}–${num(max * 0.7, 0)} bpm\n` +
    `• Zona 3 aerobik 70–80% : ${num(max * 0.7, 0)}–${num(max * 0.8, 0)} bpm\n` +
    `• Zona 4 anaerobik 80–90% : ${num(max * 0.8, 0)}–${num(max * 0.9, 0)} bpm\n` +
    `• Zona 5 maksimal 90–100% : ${num(max * 0.9, 0)}–${num(max, 0)} bpm`);
}, '25');

/* ========================== D. KEBUN SAWIT & KARET ========================= */
T('sphsawit', '🌴 SPH: jumlah pokok per hektar dari jarak tanam', 'sphsawit 9.2 segitiga', ['pokokhektar'], ({ m, args }) => {
  const jarak = angka(args[0]);
  if (!Number.isFinite(jarak) || jarak <= 0) return pakai(m, 'sphsawit 9.2 segitiga');
  const pola = /bujur|persegi|kotak|square/i.test(String(args[1] || '')) ? 'persegi' : 'segitiga';
  const luas = pola === 'segitiga' ? jarak * jarak * 0.866 : jarak * jarak;
  const sph = Math.floor(10000 / luas);
  return m.reply(`🌴 *SPH KELAPA SAWIT*\n${GARIS}\n` +
    `Jarak tanam : ${num(jarak, 2)} m · pola ${pola}\n` +
    `Ruang/pokok : ${num(luas, 2)} m²\n` +
    `SPH : *${num(sph, 0)} pokok/hektar*\n\n` +
    `Kebutuhan bibit (luas L ha, sisip 5%): L × ${num(sph, 0)} × 1,05\n` +
    `Contoh 10 ha → ${num(Math.ceil(10 * sph * 1.05), 0)} bibit.\n` +
    `Rumus: segitiga 10.000 ÷ (j² × 0,866) · persegi 10.000 ÷ j²`);
}, '9.2 segitiga');

T('pupuksawit', '🌱 Dosis pupuk sawit per pokok sesuai umur (kg/pokok/tahun)', 'pupuksawit 8 [pokok]', ['dosispupuk'], ({ m, args }) => {
  const umur = angka(args[0]);
  if (!Number.isFinite(umur)) return pakai(m, 'pupuksawit 8 1360');
  const pokok = Number.isFinite(angka(args[1])) ? angka(args[1]) : 136;
  /* acuan SawitPro / kebunsawit.id: dosis per pokok per tahun menurut umur */
  const TABEL = [
    { max: 2, urea: 0.5, tsp: 0.5, mop: 0.5, kieserit: 0.25, dolomit: 1.0, borat: 0.03, catatan: 'TBM (belum menghasilkan)' },
    { max: 5, urea: 1.5, tsp: 1.0, mop: 1.5, kieserit: 0.5, dolomit: 2.25, borat: 0.10, catatan: 'TM muda' },
    { max: 7, urea: 1.5, tsp: 1.75, mop: 1.25, kieserit: 0.75, dolomit: 2.00, borat: 0.15, catatan: 'TM 1' },
    { max: 15, urea: 1.5, tsp: 1.5, mop: 1.25, kieserit: 0.75, dolomit: 2.00, borat: 0.10, catatan: 'TM 2 (puncak produksi)' },
    { max: 19, urea: 1.25, tsp: 1.0, mop: 1.0, kieserit: 0.5, dolomit: 1.75, borat: 0.10, catatan: 'TM 3' },
    { max: 999, urea: 1.25, tsp: 1.0, mop: 1.0, kieserit: 0.5, dolomit: 0, borat: 0, catatan: 'TM tua (>19 th)' }
  ];
  /* FIX: umur aneh (0, negatif, >999) dulu membuat TABEL.find() = undefined
     lalu meledak "Cannot read properties of undefined (reading 'urea')". */
  const t = TABEL.find(x => umur <= x.max) || TABEL[TABEL.length - 1];
  const jenis = [['Urea', t.urea], ['TSP/SP-36', t.tsp], ['MOP/KCl', t.mop], ['Kieserit', t.kieserit], ['Dolomit', t.dolomit], ['Borat', t.borat]];
  return m.reply(`🌱 *DOSIS PUPUK SAWIT*\n${GARIS}\n` +
    `Umur : ${num(umur, 0)} tahun (${t.catatan})\nPokok : ${num(pokok, 0)}\n\n` +
    jenis.filter(([, v]) => v > 0).map(([n, v]) =>
      `• ${n}: ${num(v, 2)} kg/pokok → *${num(v * pokok, 1)} kg/tahun* (${num(v * pokok / 50, 1)} karung 50 kg)`).join('\n') +
    `\n\nBagikan 2–3 kali aplikasi/tahun, saat tanah lembap.\n` +
    `⚠️ Acuan umum — dosis final ikut hasil analisis daun & tanah.`);
}, '8 1360');

T('produksitbs', '🌾 Perkiraan produksi TBS & CPO satu kebun', 'produksitbs 10 136 20', ['produksisawit'], ({ m, args }) => {
  const luas = angka(args[0]), sph = angka(args[1]), kgPokok = angka(args[2]);
  if (![luas, sph, kgPokok].every(Number.isFinite)) return pakai(m, 'produksitbs 10 136 20');
  const totalKg = luas * sph * kgPokok;
  return m.reply(`🌾 *PRODUKSI TBS*\n${GARIS}\n` +
    `Luas : ${num(luas, 2)} ha · SPH ${num(sph, 0)} · ${num(kgPokok, 1)} kg/pokok/tahun\n` +
    `Produksi : *${num(totalKg / 1000, 2)} ton TBS/tahun* (${num(totalKg / 1000 / 12, 2)} ton/bulan)\n\n` +
    `CPO (rendemen 20%) : *${num(totalKg * 0.2 / 1000, 2)} ton*\n` +
    `PKO (rendemen 5%) : ${num(totalKg * 0.05 / 1000, 2)} ton\n` +
    `Pendapatan TBS ${rp(2000)}/kg : *${rp(totalKg * 2000)}*`);
}, '10 136 20');

T('rendemencpo', '🏭 CPO dari TBS sesuai rendemen', 'rendemencpo 50 20', ['cpo'], ({ m, args }) => {
  const tbs = angka(args[0]), rendemen = angka(args[1]);
  if (![tbs, rendemen].every(Number.isFinite)) return pakai(m, 'rendemencpo 50 20');
  return m.reply(`🏭 *RENDEMEN CPO*\n${GARIS}\n` +
    `TBS : ${num(tbs, 2)} ton\nRendemen ${num(rendemen, 1)}% : *${num(tbs * rendemen / 100, 3)} ton CPO*\n` +
    `Setara : ${num(tbs * rendemen / 100 * 1000, 0)} kg CPO\n\n` +
    `Rendemen pabrik normal 18–24%. Di bawah 18% → cek kematangan & jeda angkut.`);
}, '50 20');

T('pupukkaret', '🌳 Dosis pupuk karet per pokok per tahun', 'pupukkaret 6 [pokok]', ['dosiskaret'], ({ m, args }) => {
  const umur = angka(args[0]);
  if (!Number.isFinite(umur)) return pakai(m, 'pupukkaret 6 500');
  const pokok = Number.isFinite(angka(args[1])) ? angka(args[1]) : 500;
  const urea = umur <= 3 ? 0.3 : umur <= 6 ? 0.5 : 0.7;
  const tsp = umur <= 3 ? 0.2 : umur <= 6 ? 0.3 : 0.4;
  const kcl = umur <= 3 ? 0.2 : umur <= 6 ? 0.35 : 0.5;
  return m.reply(`🌳 *PUPUK KARET*\n${GARIS}\n` +
    `Umur : ${num(umur, 0)} tahun · ${num(pokok, 0)} pokok\n\n` +
    `• Urea ${num(urea, 2)} kg/pokok → *${num(urea * pokok, 1)} kg*\n` +
    `• TSP ${num(tsp, 2)} kg/pokok → *${num(tsp * pokok, 1)} kg*\n` +
    `• KCl ${num(kcl, 2)} kg/pokok → *${num(kcl * pokok, 1)} kg*\n\n` +
    `Aplikasi 2× setahun (awal & akhir hujan). ⚠️ Acuan umum, ikuti rekomendasi penyuluh.`);
}, '6 500');

T('upahpanen', '👷 Upah pemanen TBS per kg & per hari', 'upahpanen 1000 150 4', ['upahpanensawit'], ({ m, args }) => {
  const kgTbs = angka(args[0]), upahPerKg = angka(args[1]), pekerja = angka(args[2]);
  if (![kgTbs, upahPerKg].every(Number.isFinite)) return pakai(m, 'upahpanen 1000 150 4');
  const orang = Number.isFinite(pekerja) ? pekerja : 1;
  const total = kgTbs * upahPerKg;
  return m.reply(`👷 *UPAH PANEN*\n${GARIS}\n` +
    `TBS : ${num(kgTbs, 0)} kg · upah ${rp(upahPerKg)}/kg\n` +
    `Pekerja : ${num(orang, 0)} orang\n` +
    `Total upah : *${rp(total)}*\nPer orang : *${rp(total / orang)}*`);
}, '1000 150 4');

/* ============================ E. IKAN & TERNAK ============================= */
T('pakanlele', '🐟 Kebutuhan pakan lele (3%/hari) + total sampai panen', 'pakanlele 5000 0.05 90', ['pakanikan'], ({ m, args }) => {
  const ekor = angka(args[0]), bobot = angka(args[1]), hari = angka(args[2]);
  if (![ekor, bobot].every(Number.isFinite)) return pakai(m, 'pakanlele 5000 0.05 90');
  const h = Number.isFinite(hari) ? hari : 90;
  const biomassa = ekor * bobot;
  const perHari = biomassa * 0.03;
  return m.reply(`🐟 *PAKAN LELE*\n${GARIS}\n` +
    `Ekor : ${num(ekor, 0)} · bobot rata² ${num(bobot * 1000, 0)} g\n` +
    `Biomassa : ${num(biomassa, 1)} kg\n` +
    `Pakan/hari sekarang : *${num(perHari, 2)} kg*\n` +
    `Perkiraan total ${num(h, 0)} hari (FCR 1,1) : *${num(ekor * (0.25 - bobot) * 1.1, 1)} kg*\n\n` +
    `Cek nafsu makan tiap hari — pakan dihabiskan < 5 menit artinya kurang.`);
}, '5000 0.05 90');

T('tebarkolam', '🐠 Padat tebar benih per volume kolam', 'tebarkolam 3 100', ['padattebar'], ({ m, args }) => {
  const volume = angka(args[0]), padat = angka(args[1]);
  if (!Number.isFinite(volume)) return pakai(m, 'tebarkolam 3 100');
  const p = Number.isFinite(padat) ? padat : 100;
  return m.reply(`🐠 *PADAT TEBAR*\n${GARIS}\n` +
    `Volume air : ${num(volume, 2)} m³\nPadat : ${num(p, 0)} ekor/m³\n` +
    `Tebar : *${num(volume * p, 0)} ekor*\n\n` +
    `Patokan: lele bioflok 100–150/m³ · nila 20–30/m³ · gurame 5–10/m³.\n` +
    `Perkiraan panen lele (SR 90%, 250 g/ekor): ${num(volume * p * 0.9 * 0.25, 1)} kg.`);
}, '3 100');

T('kapurkolam', '🧪 Kebutuhan kapur/dolomit kolam (g/m²)', 'kapurkolam 100 200', ['dolomitkolam'], ({ m, args }) => {
  const luas = angka(args[0]), dosis = angka(args[1]);
  if (!Number.isFinite(luas)) return pakai(m, 'kapurkolam 100 200');
  const d = Number.isFinite(dosis) ? dosis : 200;
  return m.reply(`🧪 *KAPUR KOLAM*\n${GARIS}\n` +
    `Luas : ${num(luas, 0)} m² · dosis ${num(d, 0)} g/m²\n` +
    `Kebutuhan : *${num(luas * d / 1000, 1)} kg kapur*\n\n` +
    `Atur pH 6,5–8,5. Aplikasi 3–7 hari sebelum tebar benih.`);
}, '100 200');

T('pakanayam', '🐔 Kebutuhan pakan ayam harian & total', 'pakanayam 100 90 30', ['pakanternak'], ({ m, args }) => {
  const ekor = angka(args[0]), gram = angka(args[1]), hari = angka(args[2]);
  if (![ekor, gram].every(Number.isFinite)) return pakai(m, 'pakanayam 100 90 30');
  const h = Number.isFinite(hari) ? hari : 30;
  return m.reply(`🐔 *PAKAN AYAM*\n${GARIS}\n` +
    `Ekor : ${num(ekor, 0)} · ${num(gram, 0)} g/ekor/hari\n` +
    `Per hari : *${num(ekor * gram / 1000, 1)} kg*\n` +
    `Selama ${num(h, 0)} hari : *${num(ekor * gram * h / 1000, 1)} kg* (${num(ekor * gram * h / 1000 / 50, 1)} karung 50 kg)\n\n` +
    `Patokan broiler: 60–100 g/ekor/hari tergantung umur.`);
}, '100 90 30');

T('benihjagung', '🌽 Kebutuhan benih & populasi jagung per hektar', 'benihjagung 1 [jarak]', ['bibitjagung'], ({ m, args }) => {
  const luas = angka(args[0]);
  if (!Number.isFinite(luas)) return pakai(m, 'benihjagung 1 0.75');
  const jarak = Number.isFinite(angka(args[1])) ? angka(args[1]) : 0.75;
  const populasi = Math.floor(10000 / (jarak * 0.2));
  return m.reply(`🌽 *BENIH JAGUNG*\n${GARIS}\n` +
    `Luas : ${num(luas, 2)} ha\nJarak tanam ${num(jarak, 2)} × 0,20 m\n` +
    `Populasi : *${num(populasi, 0)} tanaman/ha* → total ${num(populasi * luas, 0)}\n` +
    `Benih (2 butir/lubang, 20 g/1000 butir) : *${num(populasi * luas * 2 * 20 / 1000, 1)} kg*\n\n` +
    `Pupuk urea 300 kg/ha → ${num(300 * luas, 0)} kg; SP-36 100 kg/ha → ${num(100 * luas, 0)} kg.`);
}, '1 0.75');

module.exports = { category: 'ekonomi', commands, __jumlah: Object.keys(commands).length };
