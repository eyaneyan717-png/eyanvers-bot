'use strict';
/* ============================================================================
 * POPULER — fitur yang biasa ada di bot WhatsApp terkenal (hasil cek daftar
 * fitur bot publik di GitHub), tetapi BELUM ada di bot ini.
 *
 * Isi: tasbih digital, jadwal puasa sunnah, konversi hijriah, imsakiyah,
 * jadwal kuliah, brief pagi, target dana, habit streak, dompet digital,
 * anggaran, daftar belanja, agenda.
 *
 * Semua ber-state (tersimpan di database) atau hitungan lokal. Tidak ada
 * perintah yang mengulang fitur lama: .todo (grup), .uang, .remind, .hijriah,
 * .jadwalsholat tetap jadi milik perintah aslinya.
 * ========================================================================== */
const cfg = require('../config');
const db = require('../lib/database');
const tools = require('../lib/tools');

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
const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const tglKunci = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const HIJRI_BULAN = ['Muharram', 'Safar', 'Rabiul Awal', 'Rabiul Akhir', 'Jumadil Awal', 'Jumadil Akhir',
  'Rajab', 'Syaban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];

/* ---- konversi hijriah memakai kalender Umm al-Qura bawaan ICU ---- */
function keHijriah(d) {
  const bagian = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',
    { day: 'numeric', month: 'numeric', year: 'numeric', timeZone: 'Asia/Jakarta' }).formatToParts(d);
  const ambil = (t) => Number((bagian.find(p => p.type === t) || {}).value);
  return { h: ambil('day'), b: ambil('month'), t: ambil('year') };
}
function keMasehi(h, b, t) {
  /* telusuri ±1 tahun: cukup 800 hari untuk aman, lalu persempit */
  let cocok = null;
  const mulai = Date.UTC(t - 1, 0, 1);
  for (let i = 0; i < 800; i++) {
    const d = new Date(mulai + i * 864e5);
    const hj = keHijriah(d);
    if (hj.h === h && hj.b === b && hj.t === t) { cocok = d; break; }
  }
  return cocok;
}

const U = (m) => db.user(m.sender);
const D = (nama, desc, usage, alias, fn, contoh, kategori = 'tools') => {
  commands[nama] = { name: nama, category: kategori, desc, usage: P() + usage, alias: alias || [], contoh: contoh || '', async run(ctx) { return fn(ctx); } };
};

/* ============================== 1. TASBIH ================================= */
D('tasbih', '📿 Tasbih digital: hitung dzikir + target, tersimpan', 'tasbih [+1|target 99|reset]', ['dzikir'], ({ m, args }) => {
  const u = U(m);
  if (!u.tasbih) u.tasbih = { hitung: 0, target: 33, total: 0 };
  const t = u.tasbih;
  const sub = String(args[0] || '').toLowerCase();
  if (sub === 'reset') {
    t.hitung = 0; db.save();
    return m.reply('📿 Tasbih direset. Hitungan total tetap tersimpan: *' + num(t.total, 0) + '*');
  }
  if (sub === 'target') {
    const n = angka(args[1]);
    if (!Number.isFinite(n) || n < 1) return pakai(m, 'tasbih target 99');
    t.target = Math.floor(n); db.save();
    return m.reply(`📿 Target tasbih diset *${num(t.target, 0)}*. Ketik *${P()}tasbih* untuk menambah.`);
  }
  /* default: tambah satu */
  t.hitung++; t.total++;
  if (t.hitung > t.target) t.hitung = 1;
  db.save();
  const penuh = t.hitung >= t.target;
  const bar = '▰'.repeat(Math.round((t.hitung / t.target) * 10)) + '▱'.repeat(10 - Math.round((t.hitung / t.target) * 10));
  return m.reply(`📿 *TASBIH*\n${GARIS}\n${bar} ${t.hitung}/${t.target}\n` +
    (penuh ? `✅ Satu putaran selesai! Ketik lagi untuk mulai putaran baru.\n` : '') +
    `Total sepanjang waktu: *${num(t.total, 0)}*\n\n` +
    `Atur target: *${P()}tasbih target 99* · reset: *${P()}tasbih reset*`);
}, '');

/* ========================= 2. PUASA SUNNAH ================================ */
D('puasasunnah', '🌙 Jadwal puasa Senin–Kamis & ayyamul bidh 14 hari ke depan', 'puasasunnah [14]', ['jadwalpuasa'], ({ m, args }) => {
  const hari = Number.isFinite(angka(args[0])) ? Math.min(Math.max(angka(args[0]), 3), 31) : 14;
  const baris = [];
  for (let i = 0; i < hari; i++) {
    const d = new Date(Date.now() + i * 864e5);
    const hj = keHijriah(d);
    const label = [];
    if (d.getDay() === 1) label.push('Puasa Senin');
    if (d.getDay() === 4) label.push('Puasa Kamis');
    if (hj.h === 13 || hj.h === 14 || hj.h === 15) label.push('Ayyamul Bidh');
    if (hj.b === 9) label.push('Ramadan — wajib');
    const tanda = i === 0 ? '*(hari ini)*' : '';
    if (label.length) baris.push(`• ${HARI[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1} (${hj.h} ${HIJRI_BULAN[hj.b - 1]}) — ${label.join(', ')} ${tanda}`);
  }
  return m.reply(`🌙 *JADWAL PUASA SUNNAH*\n${GARIS}\n${hari} hari ke depan${baris.length ? '' : ' — tidak ada jadwal puasa sunnah'}\n\n` +
    (baris.join('\n') || '—') +
    `\n\nPatokan: Senin–Kamis puasa sunnah, 13–15 hijriah Ayyamul Bidh, ` +
    `puasa Arafah 9 Zulhijah, Asyura 10 Muharram.\n` +
    `⚠️ Tanggal hijriah bisa beda 1 hari dengan pemerintah/ormas.`);
}, '14');

D('hijrikonversi', '🌗 Konversi tanggal Masehi ↔ Hijriah (Umm al-Qura)', 'hijrikonversi 2026-12-10', ['konversihijri', 'tanggalkonversi'], ({ m, args }) => {
  const teks = String(args[0] || '');
  const masehi = teks.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (masehi) {
    const d = new Date(Date.UTC(+masehi[1], +masehi[2] - 1, +masehi[3], 5));
    if (Number.isNaN(d.getTime())) return pakai(m, 'hijrikonversi 2026-12-10');
    const hj = keHijriah(d);
    return m.reply(`🌗 *MASEHI → HIJRIAH*\n${GARIS}\n` +
      `Masehi : ${HARI[d.getUTCDay()]}, ${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}\n` +
      `Hijriah : *${hj.h} ${HIJRI_BULAN[hj.b - 1]} ${hj.t} H*\n\n` +
      `Kalender: Umm al-Qura (bisa beda ±1 hari dengan rukyat).`);
  }
  /* format 1448-7-1 atau 1-7-1448 */
  const hij = teks.match(/^(\d{1,4})-(\d{1,2})-(\d{1,4})$/);
  if (!hij) return m.reply(`Pakai:\n• *${P()}hijrikonversi 2026-12-10* (masehi → hijriah)\n• *${P()}hijrikonversi 1448-7-1* (hijriah → masehi)`);
  let h = Number(hij[1]), b = Number(hij[2]), t = Number(hij[3]);
  if (h > 1500) { const tmp = h; h = t; t = tmp; }
  if (!(h >= 1 && h <= 30 && b >= 1 && b <= 12)) return m.reply('❌ Format hijriah tidak valid (tanggal 1–30, bulan 1–12).');
  const d = keMasehi(h, b, t);
  if (!d) return m.reply('❌ Tanggal hijriah tidak ditemukan. Cek lagi tanggal & tahunnya.');
  return m.reply(`🌗 *HIJRIAH → MASEHI*\n${GARIS}\n` +
    `Hijriah : ${h} ${HIJRI_BULAN[b - 1]} ${t} H\n` +
    `Masehi : *${HARI[d.getUTCDay()]}, ${d.getUTCDate()}/${d.getUTCMonth() + 1}/${d.getUTCFullYear()}*\n`);
}, '2026-12-10');

/* =========================== 3. IMSAKIYAH ================================= */
D('imsakiyah', '🍽️ Imsakiyah: jam sahur & berbuka + hitung mundur', 'imsakiyah [kota]', ['sahur'], async ({ m, arg }) => {
  const kota = String(arg || 'Pekanbaru').trim().slice(0, 30);
  const keMenit = (s) => {
    const c = String(s || '').match(/(\d{1,2})[:.](\d{2})/);
    return c ? Number(c[1]) * 60 + Number(c[2]) : null;
  };
  try {
    const t = await tools.prayerTimes(kota);
    const imsak = keMenit(t.imsak), subuh = keMenit(t.subuh), terbit = keMenit(t.terbit);
    const maghrib = keMenit(t.maghrib), isya = keMenit(t.isya);
    const kini = new Date();
    const sekarang = kini.getHours() * 60 + kini.getMinutes();
    const acara = [
      ['Imsak (stop makan)', imsak], ['Subuh', subuh], ['Terbit', terbit],
      ['Dhuha', terbit === null ? null : terbit + 15],
      ['Dzuhur', keMenit(t.dzuhur)], ['Ashar', keMenit(t.ashar)],
      ['Maghrib (berbuka)', maghrib], ['Isya', isya]
    ].filter(([, v]) => v !== null);
    const berikut = acara.find(([, v]) => v > sekarang) || acara[0];
    const selisih = berikut[1] - sekarang + (berikut[1] <= sekarang ? 1440 : 0);
    return m.reply(`🍽️ *IMSAKIYAH — ${kota.toUpperCase()}*\n${GARIS}\n` +
      `📅 ${t.tanggal || tglKunci()}\n\n` +
      acara.map(([n, v]) => `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}  ${n}`).join('\n') +
      `\n\n⏳ Berikutnya: *${berikut[0]}* dalam ${Math.floor(selisih / 60)} jam ${selisih % 60} menit\n` +
      `🕐 Jam sekarang: ${kini.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}\n\n` +
      `💡 Pengingat otomatis: *${P()}adzan on*`);
  } catch (e) {
    return m.reply(`😵 Gagal mengambil jadwal *${kota}*: ${e.message}\nCoba lagi sebentar atau pakai nama kota lain.`);
  }
}, 'Pekanbaru');

/* ========================= 4. JADWAL KULIAH =============================== */
D('jadwalkuliah', '🎓 Jadwal kuliah/sekolah mingguan (tambah, hari ini, besok, hapus)', 'jadwalkuliah [tambah senin 08.00-10.00 Matematika B201 | hari ini | besok | minggu | hapus 2]', ['jadwalpelajaran', 'kelas'], ({ m, args }) => {
  const u = U(m);
  if (!u.jadwalKuliah) u.jadwalKuliah = [];
  const list = u.jadwalKuliah;
  const sub = String(args[0] || '').toLowerCase();
  const urut = (a, b) => a.hari - b.hari || a.mulai.localeCompare(b.mulai);
  const baris = (arr, denganNomor = true) => arr.sort(urut).map((j, i) =>
    `${denganNomor ? (list.indexOf(j) + 1) + '. ' : '• '}${HARI[j.hari]} ${j.mulai}–${j.selesai} · *${j.matkul}*${j.ruang ? ' (' + j.ruang + ')' : ''}`).join('\n');

  if (sub === 'tambah') {
    const hariTeks = String(args[1] || '').toLowerCase();
    const hari = HARI.findIndex(h => h.toLowerCase().startsWith(hariTeks.slice(0, 3)));
    const jam = String(args[2] || '').match(/^(\d{1,2}[.:]\d{2})-(\d{1,2}[.:]\d{2})$/);
    const sisa = args.slice(3);
    if (hari < 0 || !jam || !sisa.length) return pakai(m, 'jadwalkuliah tambah senin 08.00-10.00 Matematika B201');
    const ruang = sisa.length > 1 && sisa[sisa.length - 1].length <= 8 ? sisa.pop() : '';
    list.push({ hari, mulai: jam[1].replace(':', '.'), selesai: jam[2].replace(':', '.'), matkul: sisa.join(' ').slice(0, 40), ruang });
    db.save();
    return m.reply(`🎓 Jadwal ditambahkan (nomor ${list.length}).\nLihat: *${P()}jadwalkuliah minggu*`);
  }
  if (sub === 'hapus') {
    const n = angka(args[1]);
    if (!Number.isFinite(n) || !list[n - 1]) return pakai(m, 'jadwalkuliah hapus 2');
    list.splice(n - 1, 1); db.save();
    return m.reply('🗑️ Jadwal dihapus.');
  }
  if (sub === 'hariini' || sub === 'ini') {
    const isi = list.filter(j => j.hari === new Date().getDay());
    return m.reply(`🎓 *JADWAL HARI INI* (${HARI[new Date().getDay()]})\n${GARIS}\n${isi.length ? baris(isi) : 'Kosong — hari libur kuliah 🎉'}`);
  }
  if (sub === 'besok') {
    const besok = (new Date().getDay() + 1) % 7;
    const isi = list.filter(j => j.hari === besok);
    return m.reply(`🎓 *JADWAL BESOK* (${HARI[besok]})\n${GARIS}\n${isi.length ? baris(isi) : 'Kosong.'}`);
  }
  if (!list.length) return m.reply(`🎓 Belum ada jadwal.\nTambah: *${P()}jadwalkuliah tambah senin 08.00-10.00 Matematika B201*`);
  return m.reply(`🎓 *JADWAL MINGGUAN* (${list.length} mata kuliah)\n${GARIS}\n${baris(list.filter((j, i) => list.indexOf(j) === i))}\n\n` +
    `Hari ini: *${P()}jadwalkuliah hari ini* · besok: *${P()}jadwalkuliah besok*\nHapus: *${P()}jadwalkuliah hapus <nomor>*`);
}, '');
commands['jadwalkuliah'].alias.push('jadwalkuliah');

/* ============================ 5. BRIEF PAGI ============================== */
D('brief', '🌅 Brief pagi: jadwal hari ini + tugas grup + target', 'brief', ['ringkasanpagi', 'morningbrief'], ({ m }) => {
  const u = U(m);
  const hariIni = new Date().getDay();
  const jadwal = (u.jadwalKuliah || []).filter(j => j.hari === hariIni)
    .sort((a, b) => a.mulai.localeCompare(b.mulai));
  let tugas = [];
  try {
    const g = db.group(m.chat);
    tugas = (g.todo || []).filter(t => !t.selesai).slice(0, 5);
  } catch (_) { /* chat pribadi: tidak ada tugas grup */ }
  const dompet = Object.entries(u.dompet || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return m.reply(`🌅 *BRIEF PAGI* — ${HARI[hariIni]}, ${new Date().getDate()}/${new Date().getMonth() + 1}\n${GARIS}\n` +
    `*KULIAH* ${jadwal.length ? '' : '(kosong)'}\n` +
    (jadwal.map(j => `• ${j.mulai}–${j.selesai} ${j.matkul}${j.ruang ? ' (' + j.ruang + ')' : ''}`).join('\n') || '• —') +
    `\n\n*TUGAS BELUM SELESAI* ${tugas.length ? '' : '(bersih)'}\n` +
    (tugas.map((t, i) => `${i + 1}. ${t.isi}`).join('\n') || '• —') +
    `\n\n*SALDO DOMPET*\n` +
    (dompet.map(([k, v]) => `• ${k.toUpperCase()}: ${rp(v)}`).join('\n') || '• —') +
    `\n\nSemangat hari ini! 💪`);
}, '');

/* ============================ 6. TARGET DANA ============================= */

/* ============================= 7. HABIT ================================== */

/* ========================= 8. DOMPET DIGITAL ============================= */
D('dompetdigital', '👛 Saldo dompet digital & bank dalam satu tempat', 'dompetdigital [set ovo 150000 | kurang dana 20000 | hapus gopay]', ['saldodompet', 'ewallet'], ({ m, args }) => {
  const u = U(m);
  if (!u.dompet) u.dompet = {};
  const d = u.dompet;
  const sub = String(args[0] || '').toLowerCase();
  const nama = String(args[1] || '').toLowerCase();
  const nominal = angka(args[2]);
  const total = () => Object.values(d).reduce((a, b) => a + b, 0);
  if (sub === 'set') {
    if (!nama || !Number.isFinite(nominal)) return pakai(m, 'dompetdigital set ovo 150000');
    d[nama] = nominal; db.save();
    return m.reply(`👛 ${nama.toUpperCase()} = *${rp(nominal)}*\nTotal semua dompet: ${rp(total())}`);
  }
  if (sub === 'kurang' || sub === 'tambah') {
    if (!nama || !Number.isFinite(nominal) || d[nama] === undefined) return pakai(m, 'dompetdigital kurang dana 20000');
    d[nama] += sub === 'tambah' ? nominal : -nominal;
    db.save();
    return m.reply(`👛 ${nama.toUpperCase()} → *${rp(d[nama])}*\nTotal: ${rp(total())}`);
  }
  if (sub === 'hapus') {
    if (d[nama] === undefined) return pakai(m, 'dompetdigital hapus gopay');
    delete d[nama]; db.save();
    return m.reply(`🗑️ ${nama.toUpperCase()} dihapus.`);
  }
  const entri = Object.entries(d);
  if (!entri.length) return m.reply(`👛 Belum ada saldo.\nIsi: *${P()}dompetdigital set ovo 150000*`);
  return m.reply(`👛 *SALDO DOMPET*\n${GARIS}\n` +
    entri.sort((a, b) => b[1] - a[1]).map(([k, v]) => `• ${k.toUpperCase()}: ${rp(v)}`).join('\n') +
    `\n${GARIS}\nTotal: *${rp(total())}*\n\nKurangi: *${P()}dompetdigital kurang ovo 20000*`);
}, '');

/* ============================= 9. ANGGARAN =============================== */
D('anggaranku', '📊 Anggaran per kategori + sisa pemakaian', 'anggaranku [set makan 1500000 | pakai makan 50000 | hapus makan]', [], ({ m, args }) => {
  const u = U(m);
  if (!u.anggaran) u.anggaran = {};
  const a = u.anggaran; /* tetap disimpan di kunci 'anggaran' */
  const sub = String(args[0] || '').toLowerCase();
  const kat = String(args[1] || '').toLowerCase();
  const nominal = angka(args[2]);
  if (sub === 'set') {
    if (!kat || !Number.isFinite(nominal)) return pakai(m, 'anggaran set makan 1500000');
    a[kat] = { batas: nominal, pakai: (a[kat] && a[kat].pakai) || 0 };
    db.save();
    return m.reply(`📊 Anggaran *${kat}* = ${rp(nominal)}/bulan disimpan.`);
  }
  if (sub === 'pakai') {
    if (!kat || !Number.isFinite(nominal)) return pakai(m, 'anggaran pakai makan 50000');
    if (!a[kat]) a[kat] = { batas: 0, pakai: 0 };
    a[kat].pakai += nominal; db.save();
    const sisa = a[kat].batas - a[kat].pakai;
    return m.reply(`📊 *${kat.toUpperCase()}*\n${GARIS}\nTerpakai: ${rp(a[kat].pakai)} / ${rp(a[kat].batas)}\n` +
      `Sisa: *${rp(sisa)}* ${sisa < 0 ? '⚠️ sudah lewat anggaran!' : ''}`);
  }
  if (sub === 'hapus') {
    if (!a[kat]) return pakai(m, 'anggaran hapus makan');
    delete a[kat]; db.save();
    return m.reply('🗑️ Anggaran dihapus.');
  }
  const entri = Object.entries(a);
  if (!entri.length) return m.reply(`📊 Belum ada anggaran.\nSet: *${P()}anggaranku set makan 1500000*`);
  const totalBatas = entri.reduce((s, [, v]) => s + v.batas, 0);
  const totalPakai = entri.reduce((s, [, v]) => s + v.pakai, 0);
  return m.reply(`📊 *ANGGARAN BULANAN*\n${GARIS}\n` + entri.map(([k, v]) => {
    const persen = v.batas ? Math.min((v.pakai / v.batas) * 100, 999) : 0;
    return `• ${k}: ${rp(v.pakai)}/${rp(v.batas)} (${num(persen, 0)}%)${v.pakai > v.batas ? ' ⚠️' : ''}`;
  }).join('\n') + `\n${GARIS}\nTotal terpakai: *${rp(totalPakai)}* dari ${rp(totalBatas)}\n` +
    `Sisa: *${rp(totalBatas - totalPakai)}*`);
}, '');

/* =========================== 10. DAFTAR BELANJA ========================= */

/* ============================== 11. AGENDA ============================== */

module.exports = { category: 'tools', commands, __jumlah: Object.keys(commands).length };
