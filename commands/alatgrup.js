'use strict';
/* ============================================================================
 * ALAT GRUP — pembagi tim, jadwal turnamen, rotasi piket, arisan, rekap kas,
 * skor pertandingan, hitung mundur, usia kehamilan, usia tanaman.
 *
 * Semua murni logika lokal. Dibuat karena fitur seperti ini jarang ada:
 * kebanyakan bot cuma punya ".poll" dan ".vote".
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
const daftarNama = (s) => String(s || '').split(/[,;]+|\bdan\b/).map(x => x.trim()).filter(Boolean);
const acak = (arr) => {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const G = (nama, desc, usage, alias, fn, contoh) => {
  commands[nama] = { name: nama, category: 'grup', desc, usage: P() + usage, alias: alias || [], contoh: contoh || '', async run(ctx) { return fn(ctx); } };
};
const F = (nama, desc, usage, alias, fn, contoh) => {
  commands[nama] = { name: nama, category: 'fun', desc, usage: P() + usage, alias: alias || [], contoh: contoh || '', async run(ctx) { return fn(ctx); } };
};

/* ============================ 1. PEMBAGI & UNDIAN ========================= */
G('bagitim', '🎽 Bagi nama jadi beberapa tim seimbang', 'bagitim 2 budi,ani,citra,dedi', ['bagitimpan'], ({ m, args }) => {
  const tim = angka(args[0]);
  const nama = daftarNama(args.slice(1).join(' '));
  if (!Number.isFinite(tim) || tim < 2 || nama.length < tim) return pakai(m, 'bagitim 2 budi,ani,citra,dedi');
  const kocok = acak(nama);
  const hasil = Array.from({ length: tim }, () => []);
  kocok.forEach((n, i) => hasil[i % tim].push(n));
  return m.reply(`🎽 *PEMBAGIAN TIM*\n${GARIS}\n` +
    hasil.map((t, i) => `*Tim ${i + 1}* (${t.length})\n` + t.map(n => `• ${n}`).join('\n')).join('\n\n') +
    `\n\nTotal ${nama.length} orang dibagi ${tim} tim.`);
}, '2 budi,ani,citra,dedi');

F('spinroda', '🎡 Pilih satu nama secara acak (roda putar)', 'spinroda nasi,mi,ayam,sate', ['pilihdari'], ({ m, args }) => {
  const pilihan = daftarNama(args.join(' '));
  if (!pilihan.length) return pakai(m, 'spinroda nasi,mi,ayam,sate');
  const pemenang = pilihan[Math.floor(Math.random() * pilihan.length)];
  return m.reply(`🎡 *SPIN RODA*\n${GARIS}\nPeserta: ${pilihan.join(' · ')}\n\n` +
    `🎯 Hasil: *${pemenang}*\n(peluang 1 dari ${pilihan.length})`);
}, 'nasi,mi,ayam,sate');

F('kocokurutan', '🔀 Acak urutan daftar (untuk sambutan/urutan main)', 'kocokurutan budi,ani,citra', ['acakurutan'], ({ m, args }) => {
  const nama = daftarNama(args.join(' '));
  if (nama.length < 2) return pakai(m, 'kocokurutan budi,ani,citra');
  return m.reply(`🔀 *URUTAN ACAK*\n${GARIS}\n` + acak(nama).map((n, i) => `${i + 1}. ${n}`).join('\n'));
}, 'budi,ani,citra');

G('undianhadiah', '🎁 Undian pemenang (bisa lebih dari satu, tanpa pengulangan)', 'undianhadiah 2 budi,ani,citra,dedi', [], ({ m, args }) => {
  const jml = angka(args[0]);
  const nama = daftarNama(args.slice(1).join(' '));
  if (!Number.isFinite(jml) || jml < 1 || nama.length < 1) return pakai(m, 'undianhadiah 2 budi,ani,citra,dedi');
  const kocok = acak(nama).slice(0, Math.min(jml, nama.length));
  return m.reply(`🎁 *UNDIAN HADIAH*\n${GARIS}\nPeserta: ${nama.length} nama\n\n` +
    `Pemenang:\n${kocok.map((n, i) => `${['🥇', '🥈', '🥉'][i] || '🎖️'} ${n}`).join('\n')}\n\n` +
    `Setiap nama punya peluang sama: 1/${nama.length}.`);
}, '2 budi,ani,citra,dedi');

G('jadwalturnamen', '🏆 Jadwal turnamen sistem gugur (round robin sederhana)', 'jadwalturnamen budi,ani,citra,dedi', [], ({ m, args }) => {
  const nama = daftarNama(args.join(' '));
  if (nama.length < 2) return pakai(m, 'jadwalturnamen budi,ani,citra,dedi');
  const tim = nama.length % 2 ? [...nama, 'BYE'] : nama.slice();
  const ronde = tim.length - 1;
  const separuh = tim.length / 2;
  let susun = tim.slice();
  const out = [];
  for (let r = 0; r < ronde; r++) {
    const laga = [];
    for (let i = 0; i < separuh; i++) {
      const a = susun[i], b = susun[susun.length - 1 - i];
      if (a !== 'BYE' && b !== 'BYE') laga.push(`${a} vs ${b}`);
    }
    out.push(`*Ronde ${r + 1}* (${laga.length} laga)\n${laga.map(x => '• ' + x).join('\n')}`);
    susun = [susun[0], susun[susun.length - 1], ...susun.slice(1, susun.length - 1)];
  }
  return m.reply(`🏆 *JADWAL TURNAMEN*\n${GARIS}\n${nama.length} peserta · ${ronde} ronde · ${(nama.length * (nama.length - 1)) / 2} laga total\n\n` +
    out.join('\n\n'));
}, 'budi,ani,citra,dedi');

G('jadwalpiket', '📆 Rotasi piket harian dari daftar nama', 'jadwalpiket budi,ani,citra 7', [], ({ m, args }) => {
  const nama = daftarNama(args.slice(0, -1).join(' ') || args.join(' ')).filter(n => !/^\d+$/.test(n));
  const hari = angka(args[args.length - 1]);
  if (!nama.length) return pakai(m, 'jadwalpiket budi,ani,citra 7');
  const h = Number.isFinite(hari) ? Math.min(hari, 14) : 7;
  const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const baris = [];
  for (let i = 0; i < h; i++) {
    const d = new Date(Date.now() + i * 864e5);
    baris.push(`• ${HARI[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} — *${nama[i % nama.length]}*`);
  }
  return m.reply(`📆 *JADWAL PIKET*\n${GARIS}\n${h} hari ke depan, ${nama.length} orang bergilir\n\n${baris.join('\n')}`);
}, 'budi,ani,citra 7');

/* ============================== 2. SKOR & LIGA ============================ */
F('skorvoli', '🏐 Cek skor set bola voli (25/15, selisih 2)', 'skorvoli 25 23', ['voli'], ({ m, args }) => {
  const a = angka(args[0]), b = angka(args[1]);
  if (![a, b].every(Number.isFinite)) return pakai(m, 'skorvoli 25 23');
  const target = Math.max(a, b) >= 15 && Math.min(a, b) < 15 && Math.max(a, b) < 25 ? 15 : 25;
  const menang = Math.abs(a - b) >= 2 && Math.max(a, b) >= target;
  return m.reply(`🏐 *SKOR VOLI*\n${GARIS}\n${num(a, 0)} – ${num(b, 0)}\n` +
    (menang ? `✅ Set selesai — *${a > b ? 'tim A' : 'tim B'} menang*` : `⏳ Set belum selesai\nTarget ${target} poin, selisih minimal 2.`) +
    `\n\nAturan: set 1–4 sampai 25, set penentu 15, harus unggul 2 poin.`);
}, '25 23');

F('skorbulutangkis', '🏸 Cek skor bulu tangkis (21, unggul 2)', 'skorbulutangkis 21 19', ['badminton'], ({ m, args }) => {
  const a = angka(args[0]), b = angka(args[1]);
  if (![a, b].every(Number.isFinite)) return pakai(m, 'skorbulutangkis 21 19');
  const menang = Math.max(a, b) >= 21 && Math.abs(a - b) >= 2 || Math.max(a, b) === 30;
  return m.reply(`🏸 *SKOR BULU TANGKIS*\n${GARIS}\n${num(a, 0)} – ${num(b, 0)}\n` +
    (menang ? `✅ Game selesai — *${a > b ? 'pemain A' : 'pemain B'} menang*` : '⏳ Belum selesai (target 21, unggul 2, maksimal 30).') +
    `\n\n${Math.max(a, b) >= 20 && Math.abs(a - b) < 2 ? 'Setting! Harus unggul 2 poin.' : ''}`);
}, '21 19');

F('poinliga', '🥇 Poin klasemen (menang 3, seri 1, kalah 0)', 'poinliga 5 2 3', ['klasemen'], ({ m, args }) => {
  const menang = angka(args[0]), seri = angka(args[1]), kalah = angka(args[2]) || 0;
  if (![menang, seri].every(Number.isFinite)) return pakai(m, 'poinliga 5 2 3');
  const main = menang + seri + kalah;
  return m.reply(`🥇 *POIN LIGA*\n${GARIS}\n` +
    `Main ${num(main, 0)} · M${num(menang, 0)} S${num(seri, 0)} K${num(kalah, 0)}\n` +
    `Poin : *${num(menang * 3 + seri, 0)}*\n` +
    `Rata² poin/laga : ${num((menang * 3 + seri) / Math.max(main, 1), 2)}\n` +
    `Persentase kemenangan : ${num((menang / Math.max(main, 1)) * 100, 1)}%`);
}, '5 2 3');

/* =============================== 3. UANG GRUP ============================= */
G('kasgrup', '💰 Rekap kas grup: tagihan per orang & sisa saldo', 'kasgrup 500000 8 1200000', ['kaskelas'], ({ m, args }) => {
  const iuran = angka(args[0]), anggota = angka(args[1]), kas = angka(args[2]);
  if (![iuran, anggota].every(Number.isFinite)) return pakai(m, 'kasgrup 500000 8 1200000');
  const masuk = iuran * anggota;
  const saldo = (Number.isFinite(kas) ? kas : 0) + masuk;
  return m.reply(`💰 *REKAP KAS GRUP*\n${GARIS}\n` +
    `Iuran : ${rp(iuran)} × ${num(anggota, 0)} orang = *${rp(masuk)}*\n` +
    `Kas sebelumnya : ${rp(Number.isFinite(kas) ? kas : 0)}\n` +
    `Saldo setelah setor : *${rp(saldo)}*\n\n` +
    `Pengeluaran aman (sisakan 20%) : ${rp(saldo * 0.8)}`);
}, '500000 8 1200000');


G('bagimodal', '🤝 Bagi untung sesuai porsi modal', 'bagimodal 6000000 4000000 3000000', ['bagiuntung'], ({ m, args }) => {
  const a = angka(args[0]), b = angka(args[1]), untung = angka(args[2]);
  if (![a, b].every(Number.isFinite)) return pakai(m, 'bagimodal 6000000 4000000 3000000');
  const total = a + b;
  const u = Number.isFinite(untung) ? untung : 0;
  return m.reply(`🤝 *BAGI UNTUNG MODAL*\n${GARIS}\n` +
    `Modal A : ${rp(a)} (${num((a / total) * 100, 1)}%)\nModal B : ${rp(b)} (${num((b / total) * 100, 1)}%)\n` +
    `Untung : ${rp(u)}\n\nA dapat : *${rp((a / total) * u)}*\nB dapat : *${rp((b / total) * u)}*\n\n` +
    `Kalau ada pengelola yang tidak modal, sepakati dulu bagi hasilnya tertulis.`);
}, '6000000 4000000 3000000');

G('rekapabsen', '🗒️ Rekap kehadiran dari daftar status', 'rekapabsen hadir,izin,sakit,hadir,alfa', [], ({ m, args }) => {
  const isi = daftarNama(args.join(' ')).map(s => s.toLowerCase());
  if (!isi.length) return pakai(m, 'rekapabsen hadir,izin,sakit,hadir,alfa');
  const hitung = {};
  for (const s of isi) hitung[s] = (hitung[s] || 0) + 1;
  const total = isi.length;
  return m.reply(`🗒️ *REKAP KEHADIRAN* (${total} orang)\n${GARIS}\n` +
    Object.entries(hitung).map(([k, v]) => `• ${k}: ${v} (${num((v / total) * 100, 0)}%)`).join('\n') +
    `\n\nTingkat kehadiran: *${num(((hitung.hadir || 0) / total) * 100, 1)}%*`);
}, 'hadir,izin,sakit,hadir,alfa');

/* ============================== 4. WAKTU & TANGGAL ======================== */
const parseTgl = (s) => {
  const c = String(s || '').match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/) || String(s || '').match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (!c) return null;
  const d = c[1].length === 4 ? new Date(+c[1], +c[2] - 1, +c[3]) : new Date(+c[3], +c[2] - 1, +c[1]);
  return Number.isNaN(d.getTime()) ? null : d;
};



G('harikerja', '💼 Jumlah hari kerja (Senin–Jumat) antara dua tanggal', 'harikerja 2026-12-01 2026-12-31', ['hariefektif'], ({ m, args }) => {
  const a = parseTgl(args[0]), b = parseTgl(args[1]);
  if (!a || !b) return pakai(m, 'harikerja 2026-12-01 2026-12-31');
  const mulai = a < b ? a : b, akhir = a < b ? b : a;
  let kerja = 0, total = 0, sabtu = 0;
  for (let d = new Date(mulai); d <= akhir; d.setDate(d.getDate() + 1)) {
    total++;
    const w = d.getDay();
    if (w === 6) sabtu++;
    if (w !== 0 && w !== 6) kerja++;
  }
  return m.reply(`💼 *HARI KERJA*\n${GARIS}\nPeriode ${mulai.toLocaleDateString('id-ID')} – ${akhir.toLocaleDateString('id-ID')}\n\n` +
    `Total hari : ${total}\nHari kerja (Sen–Jum) : *${kerja}*\nSabtu : ${sabtu}\nMinggu/libur : ${total - kerja - sabtu}\n\n` +
    `⚠️ Belum dikurangi hari libur nasional.`);
}, '2026-12-01 2026-12-31');

F('ultahmundur', '🎂 Sisa hari menuju ulang tahun berikutnya + umur', 'ultahmundur 1998-05-17', ['ultahcounter'], ({ m, args }) => {
  const lahir = parseTgl(args[0]);
  if (!lahir) return pakai(m, 'ultahmundur 1998-05-17');
  const kini = new Date();
  let ultah = new Date(kini.getFullYear(), lahir.getMonth(), lahir.getDate());
  if (ultah < new Date(kini.getFullYear(), kini.getMonth(), kini.getDate())) ultah = new Date(kini.getFullYear() + 1, lahir.getMonth(), lahir.getDate());
  const sisaHari = Math.round((ultah - new Date(kini.getFullYear(), kini.getMonth(), kini.getDate())) / 864e5);
  let umur = kini.getFullYear() - lahir.getFullYear();
  if (kini.getMonth() < lahir.getMonth() || (kini.getMonth() === lahir.getMonth() && kini.getDate() < lahir.getDate())) umur--;
  return m.reply(`🎂 *ULANG TAHUN*\n${GARIS}\nLahir : ${lahir.toLocaleDateString('id-ID')}\n` +
    `Umur sekarang : *${umur} tahun*\n` +
    `Ultah berikutnya : ${ultah.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n` +
    `Sisa : *${sisaHari} hari*${sisaHari === 0 ? ' 🎉 HARI INI!' : ''}`);
}, '1998-05-17');

G('kehamilan', '🤰 Usia kehamilan dari HPHT + perkiraan lahir (Naegele)', 'kehamilan 2026-03-10', ['hpl', 'usiakandungan'], ({ m, args }) => {
  const hpht = parseTgl(args[0]);
  if (!hpht) return pakai(m, 'kehamilan 2026-03-10');
  const hari = Math.floor((Date.now() - hpht) / 864e5);
  if (hari < 0) return m.reply('❌ Tanggal HPHT tidak boleh di masa depan.');
  const minggu = Math.floor(hari / 7), sisaHari = hari % 7;
  const hpl = new Date(hpht.getTime() + 280 * 864e5);
  const trimester = minggu < 13 ? 1 : minggu < 27 ? 2 : 3;
  return m.reply(`🤰 *USIA KEHAMILAN*\n${GARIS}\nHPHT : ${hpht.toLocaleDateString('id-ID')}\n` +
    `Usia : *${minggu} minggu ${sisaHari} hari* (${hari} hari)\n` +
    `Trimester : ${trimester}\n` +
    `Perkiraan lahir (HPL) : *${hpl.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}*\n` +
    `${hari > 280 ? `⚠️ Sudah melewati HPL ${hari - 280} hari — segera periksa ke bidan/dokter.` : `Sisa : ${280 - hari} hari`}\n\n` +
    `⚠️ Perkiraan, bukan kepastian. USG dokter tetap acuan utama.`);
}, '2026-03-10');

G('umurtanam', '🌱 Umur tanaman dari tanggal tanam + fase (sawit/karet)', 'umurtanam 2020-03-15 [sawit]', ['usiatanaman'], ({ m, args }) => {
  const tanam = parseTgl(args[0]);
  if (!tanam) return pakai(m, 'umurtanam 2020-03-15 sawit');
  const jenis = /karet/i.test(String(args[1] || '')) ? 'karet' : 'sawit';
  const bulan = Math.floor((Date.now() - tanam) / (30.44 * 864e5));
  const tahun = Math.floor(bulan / 12);
  const fase = jenis === 'sawit'
    ? (tahun < 3 ? 'TBM (belum menghasilkan)' : tahun < 6 ? 'TM muda — mulai panen' : tahun < 20 ? 'TM produktif' : 'TM tua')
    : (tahun < 5 ? 'TBM (belum sadap)' : tahun < 25 ? 'TM (bisa disadap)' : 'perlu peremajaan');
  return m.reply(`🌱 *UMUR TANAMAN*\n${GARIS}\nJenis : ${jenis}\nTanam : ${tanam.toLocaleDateString('id-ID')}\n` +
    `Umur : *${tahun} tahun ${bulan % 12} bulan* (${bulan} bulan)\nFase : *${fase}*\n\n` +
    (jenis === 'sawit' ? `Cek dosis pupuk sesuai umur: *${P()}pupuksawit ${tahun}*` : `Cek dosis pupuk karet: *${P()}pupukkaret ${tahun}*`));
}, '2020-03-15 sawit');

F('tarifojek', '🛵 Tarif ojek/antar: per km + minimum + pulang', 'tarifojek 8 2500 8000', ['ongkosojek'], ({ m, args }) => {
  const km = angka(args[0]), perKm = angka(args[1]), minimum = angka(args[2]);
  if (![km, perKm].every(Number.isFinite)) return pakai(m, 'tarifojek 8 2500 8000');
  const min = Number.isFinite(minimum) ? minimum : 0;
  const dasar = km * perKm;
  const bayar = Math.max(dasar, min);
  return m.reply(`🛵 *TARIF OJEK/ANTAR*\n${GARIS}\n` +
    `Jarak : ${num(km, 1)} km · ${rp(perKm)}/km\n` +
    `Hitungan : ${rp(dasar)}\nMinimum : ${rp(min)}\n` +
    `Dibayar : *${rp(bayar)}*\nPulang-pergi : ${rp(bayar * 2)}\n\n` +
    `Reminder: tips sopan 10–20% kalau hujan atau bawa barang.`);
}, '8 2500 8000');

F('dobelukur', '📏 Cek bahan bangunan: kebutuhan cat dari luas dinding', 'dobelukur 60 [1]', ['kebutuhancat'], ({ m, args }) => {
  const luas = angka(args[0]);
  if (!Number.isFinite(luas)) return pakai(m, 'dobelukur 60 2');
  const lapis = Number.isFinite(angka(args[1])) ? angka(args[1]) : 2;
  const kg = (luas / 10) * lapis;
  return m.reply(`📏 *KEBUTUHAN CAT*\n${GARIS}\nLuas dinding : ${num(luas, 1)} m²\n` +
    `Jumlah lapis : ${num(lapis, 0)}\n` +
    `Cat : *${num(kg, 1)} kg* (±${num(kg / 5, 1)} kaleng 5 kg)\n` +
    `Plamir/undercoat : ${num(luas / 12, 1)} kg\n\n` +
    `Patokan: 1 kg cat menutup ±10 m² sekali lapis. Kurangi luas pintu/jendela.`);
}, '60 2');

F('keramik', '🧱 Kebutuhan keramik dari luas lantai (isi/dus)', 'keramik 36 60x60', ['kebutuhan keramik'.replace(' ', '')], ({ m, args }) => {
  const luas = angka(args[0]);
  const uk = String(args[1] || '60x60').toLowerCase().split('x').map(Number);
  if (!Number.isFinite(luas) || uk.length !== 2 || !uk.every(n => Number.isFinite(n) && n > 0)) return pakai(m, 'keramik 36 60x60');
  const perKeping = (uk[0] * uk[1]) / 10000;
  const butir = Math.ceil(luas / perKeping);
  const dus = Math.ceil((butir / 4) * 1.05); /* isi keping/dus + 5% cadangan */
  return m.reply(`🧱 *KEBUTUHAN KERAMIK*\n${GARIS}\nLuas : ${num(luas, 1)} m² · keramik ${uk[0]}×${uk[1]} cm\n` +
    `Per keping : ${num(perKeping, 3)} m²\n` +
    `Usia keping : *${butir} keping* (+5% cadangan = ${Math.ceil(butir * 1.05)})\n` +
    `Dus (isi 4) : *${dus} dus*\n\nLem/pere kat: ±4 kg/m² → ${num(luas * 4, 1)} kg.`);
}, '36 60x60');

module.exports = { category: 'grup', commands, __jumlah: Object.keys(commands).length };
