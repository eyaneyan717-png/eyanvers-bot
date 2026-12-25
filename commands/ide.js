'use strict';
/* ==========================================================================
 * IDE — fitur yang TIDAK ada di bot referensi mana pun; ide sendiri untuk
 * melengkapi menu (diminta pemilik bot: "kamu tambahkan ide menu fitur").
 *
 *  1. MENU PINTAR : favorit, riwayat, tophari, menuide
 *  2. HITUNG      : konversi (satuan), cicilan, diskon, tip, kalori, air,
 *                   hitungnilai
 *  3. PRODUKTIF   : pomodoro, nabung (target tabungan)
 *  4. KEUANGAN    : uang (catat), laporanuangan
 *  5. GRUP        : kas, izin
 *  6. SISTEM      : diagnosa
 * ========================================================================== */
const cfg = require('../config');
const db = require('../lib/database');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const nomorDari = (jid) => String(jid || '').split('@')[0].split(':')[0];
const rupiah = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
/* BUG YANG DIPERBAIKI: data target dari versi lama / hasil uji bisa tidak
 * lengkap (tanpa `jumlah`), dan dulu menu mencetak "TABUNGAN: UNDEFINED" +
 * "NaN%". Sekarang target dianggap ada HANYA bila bentuknya benar. */
const targetSah = (u) => {
  const t = u && u.target;
  return !!(t && typeof t === 'object' && t.nama && Number(t.jumlah) > 0);
};
const commands = {};

/* ============================ 1. MENU PINTAR ============================ */
commands.favorit = {
  name: 'favorit', category: 'utama',
  desc: '⭐ Simpan & jalankan perintah favoritmu', usage: `${P()}favorit tambah <perintah> | hapus <perintah> | daftar`,
  alias: ['fav', 'simpanperintah', 'bookmark'],
  async run({ m, args, registry }) {
    const reg = registry || require('./index');
    const u = db.user(m.sender);
    u.favorit = Array.isArray(u.favorit) ? u.favorit : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'tambah' || sub === 'add') {
      const nama = String(args[1] || '').toLowerCase().replace(/^[.!#/]/, '');
      const cmd = reg.get(nama);
      if (!cmd) return m.reply(`⚠️ Perintah *${nama}* tidak dikenal. Cari dulu: *${P()}carifitur ${nama}*`);
      // simpan nama yang DIKETIK (bisa jadi alias), tapi anggap sama bila
      // keduanya menunjuk perintah yang sama -> tidak ada duplikat.
      if (u.favorit.some(f => f === nama || reg.get(f) === cmd)) {
        return m.reply(`⭐ *${P()}${nama}* sudah ada di favorit.`);
      }
      if (u.favorit.length >= 15) return m.reply('⭐ Favorit penuh (maksimal 15). Hapus satu dulu.');
      u.favorit.push(nama); db.save();
      return m.reply(`⭐ *${P()}${nama}* ditambahkan ke favorit (${u.favorit.length}/15).\nLihat: *${P()}favorit daftar*`);
    }
    if (sub === 'hapus' || sub === 'del') {
      const nama = String(args[1] || '').toLowerCase().replace(/^[.!#/]/, '');
      const cmd = reg.get(nama);
      const kena = u.favorit.filter(f => f === nama || (cmd && reg.get(f) === cmd));
      if (!kena.length) return m.reply(`⚠️ *${nama}* tidak ada di favoritmu.`);
      u.favorit = u.favorit.filter(f => !kena.includes(f)); db.save();
      return m.reply(`🗑️ *${nama}* dihapus dari favorit.`);
    }
    if (!u.favorit.length) return m.reply(`⭐ Belum ada favorit.\nTambah: *${P()}favorit tambah sticker*`);
    return m.reply(`⭐ *FAVORITMU* (${u.favorit.length})\n────────────────────\n` +
      u.favorit.map((n, i) => `${i + 1}. *${P()}${n}*`).join('\n') +
      `\n\nTambah: *${P()}favorit tambah <perintah>* · Hapus: *${P()}favorit hapus <perintah>*`);
  }
};

commands.riwayat = {
  name: 'riwayat', category: 'utama',
  desc: '🕘 Perintah yang terakhir kamu pakai', usage: `${P()}riwayat`,
  alias: ['history', 'terakhir', 'recent'],
  async run({ m }) {
    const u = db.user(m.sender);
    const r = Array.isArray(u.recent) ? u.recent : [];
    if (!r.length) return m.reply('🕘 Belum ada riwayat. Coba pakai beberapa perintah dulu.');
    return m.reply(`🕘 *RIWAYAT PERINTAHMU*\n────────────────────\n` +
      r.map((n, i) => `${i + 1}. *${P()}${n}*`).join('\n') +
      `\n\nSimpan yang sering dipakai: *${P()}favorit tambah <perintah>*`);
  }
};

commands.tophari = {
  name: 'tophari', category: 'utama',
  desc: '🔥 Fitur paling sering dipakai (statistik bot)', usage: `${P()}tophari`,
  alias: ['topfitur', 'terpopuler', 'topcmd'],
  async run({ m }) {
    const s = db.load().stats || {};
    const daftar = Object.entries(s).filter(([k]) => k.startsWith('cmd:')).sort((a, b) => b[1] - a[1]).slice(0, 12);
    if (!daftar.length) return m.reply('🔥 Belum ada data pemakaian.');
    const total = Object.entries(s).filter(([k]) => k.startsWith('cmd:')).reduce((a, [, n]) => a + n, 0);
    return m.reply(`🔥 *FITUR TERPOPULER*\n────────────────────\n` +
      daftar.map(([k, n], i) => `${i + 1}. *${P()}${k.slice(4)}* — ${n}×`).join('\n') +
      `\n\n📊 Total pemakaian perintah: ${total.toLocaleString('id-ID')}`);
  }
};

commands.menuide = {
  name: 'menuide', category: 'utama',
  desc: '💡 Halaman ide fitur (usulan orisinal bot ini)', usage: `${P()}menuide`,
  alias: ['ide', 'fituride', 'menuide2'],
  async run({ m }) {
    const daftar = [
      ['favorit', 'simpan perintah yang sering kamu pakai'],
      ['riwayat', 'lihat perintah terakhir yang kamu jalankan'],
      ['tophari', 'statistik fitur paling populer'],
      ['konversi', 'konversi satuan panjang/berat/suhu/data'],
      ['cicilan', 'hitung cicilan pinjaman + bunga'],
      ['diskon', 'hitung harga setelah diskon'],
      ['tip', 'hitung tip & bagi tagihan'],
      ['kalori', 'kebutuhan kalori harian (Mifflin-St Jeor)'],
      ['air', 'target minum air harian'],
      ['pomodoro', 'timer fokus 25 menit'],
      ['nabung', 'target tabungan + progres'],,
      ['uang', 'catat pemasukan & pengeluaran'],
      ['laporanuangan', 'rekap keuangan pribadi'],
      ['kas', 'iuran kas grup'],
      ['izin', 'catat izin tidak hadir di grup'],
      ['diagnosa', 'uji kesehatan bot (modul, DB, disk, latensi)'],
      ['hitungnilai', 'konversi nilai angka ↔ huruf ↔ IPK']
    ];
    return m.reply(`💡 *IDE FITUR (ORISINAL BOT INI)*\n────────────────────\n` +
      daftar.map(([n, d], i) => `${i + 1}. *${P()}${n}* — ${d}`).join('\n') +
      `\n\n_${daftar.length} fitur di halaman ini dibuat khusus untuk bot ini, bukan hasil salin dari bot lain._`);
  }
};

/* =============================== 2. HITUNG =============================== */
const SATUAN = {
  panjang: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mil: 1609.34, inci: 0.0254, kaki: 0.3048, yard: 0.9144 },
  berat: { kg: 1, g: 0.001, mg: 0.000001, ton: 1000, kuintal: 100, pon: 0.453592, ons: 0.0283495 },
  data: { kb: 1, mb: 1024, gb: 1048576, tb: 1073741824, b: 0.0009765625 },
  waktu: { detik: 1, menit: 60, jam: 3600, hari: 86400, minggu: 604800 }
};
commands.konversi = {
  name: 'konversi', category: 'tools',
  desc: '📐 Konversi satuan (panjang/berat/data/waktu/suhu)', usage: `${P()}konversi 10 km m`,
  alias: ['satuan', 'ubahsatuan', 'convert'],
  async run({ m, args }) {
    const nilai = parseFloat((args[0] || '').replace(',', '.'));
    const dari = String(args[1] || '').toLowerCase();
    const ke = String(args[2] || '').toLowerCase();
    if (!Number.isFinite(nilai) || !dari || !ke) {
      return m.reply(`📐 *KONVERSI SATUAN*\n\nContoh:\n• *${P()}konversi 10 km m*\n• *${P()}konversi 2 kg g*\n• *${P()}konversi 512 mb gb*\n• *${P()}konversi 90 f c* (suhu)\n\nSatuan: ${Object.entries(SATUAN).map(([k, v]) => `${k}(${Object.keys(v).join('/')})`).join(', ')} · suhu(c/f/k/r)`);
    }
    // suhu
    const suhu = ['c', 'f', 'k', 'r', 'celsius', 'fahrenheit', 'kelvin', 'reamur'];
    if (suhu.includes(dari) && suhu.includes(ke)) {
      const c = (x, s) => (s.startsWith('f') ? (x - 32) * 5 / 9 : s.startsWith('k') ? x - 273.15 : s.startsWith('r') ? x * 5 / 4 : x);
      const hasilC = c(nilai, dari);
      const hasil = ke.startsWith('f') ? hasilC * 9 / 5 + 32 : ke.startsWith('k') ? hasilC + 273.15 : ke.startsWith('r') ? hasilC * 4 / 5 : hasilC;
      return m.reply(`📐 ${nilai}° ${dari.toUpperCase()} = *${Number(hasil.toFixed(2))}° ${ke.toUpperCase()}*`);
    }
    for (const [nama, tabel] of Object.entries(SATUAN)) {
      if (tabel[dari] != null && tabel[ke] != null) {
        const hasil = nilai * tabel[dari] / tabel[ke];
        return m.reply(`📐 *${nama.toUpperCase()}*\n\n${nilai} ${dari} = *${Number(hasil.toPrecision(10))} ${ke}*`);
      }
    }
    return m.reply('📐 Satuan tidak dikenali. Ketik *' + P() + 'konversi* untuk daftar satuan.');
  }
};

commands.cicilan = {
  name: 'cicilan', category: 'tools',
  desc: '🏦 Hitung cicilan pinjaman (bunga flat)', usage: `${P()}cicilan <pokok> <bunga%> <bulan>`,
  alias: ['kredit', 'angsuran', 'loan'],
  async run({ m, args }) {
    const pokok = parseFloat(String(args[0] || '').replace(/[^0-9.]/g, ''));
    const bunga = parseFloat(String(args[1] || '').replace(/[^0-9.]/g, ''));
    const bulan = parseInt(args[2] || '', 10);
    if (!pokok || !Number.isFinite(bunga) || !bulan || bulan < 1) {
      return m.reply(`🏦 Pakai: *${P()}cicilan 5000000 6 12*\n(pokok, bunga % per tahun, jumlah bulan)`);
    }
    const bungaTotal = pokok * (bunga / 100) * (bulan / 12);
    const total = pokok + bungaTotal;
    const perBulan = total / bulan;
    return m.reply(`🏦 *SIMULASI CICILAN*\n────────────────────\n` +
      `💵 Pokok: ${rupiah(pokok)}\n📈 Bunga: ${bunga}% / tahun (flat)\n📅 Tenor: ${bulan} bulan\n\n` +
      `➗ Cicilan per bulan: *${rupiah(perBulan)}*\n💰 Total bayar: ${rupiah(total)}\n📊 Total bunga: ${rupiah(bungaTotal)}`);
  }
};

commands.diskon = {
  name: 'diskon', category: 'tools',
  desc: '🏷️ Hitung harga setelah diskon', usage: `${P()}diskon <harga> <diskon%> [diskon2%]`,
  alias: ['potongan', 'hargadiskon', 'promo'],
  async run({ m, args }) {
    const harga = parseFloat(String(args[0] || '').replace(/[^0-9.]/g, ''));
    const d1 = parseFloat(String(args[1] || '').replace(/[^0-9.]/g, ''));
    const d2 = parseFloat(String(args[2] || '').replace(/[^0-9.]/g, ''));
    if (!harga || !Number.isFinite(d1)) return m.reply(`🏷️ Pakai: *${P()}diskon 250000 20* atau *${P()}diskon 250000 20 10* (diskon bertingkat)`);
    let akhir = harga * (1 - d1 / 100);
    if (Number.isFinite(d2) && d2 > 0) akhir = akhir * (1 - d2 / 100);
    return m.reply(`🏷️ *HITUNG DISKON*\n────────────────────\n` +
      `💰 Harga awal: ${rupiah(harga)}\n` +
      `📉 Diskon: ${d1}%${Number.isFinite(d2) && d2 > 0 ? ' + ' + d2 + '%' : ''}\n\n` +
      `✅ Harga akhir: *${rupiah(akhir)}*\n💸 Hemat: ${rupiah(harga - akhir)} (${((1 - akhir / harga) * 100).toFixed(1)}%)`);
  }
};

commands.tip = {
  name: 'tip', category: 'tools',
  desc: '🍽️ Hitung tip & pembagian tagihan', usage: `${P()}tip <total> <orang> [tip%]`,
  alias: ['bagitagihan', 'splitbill2', 'bill'],
  async run({ m, args }) {
    const total = parseFloat(String(args[0] || '').replace(/[^0-9.]/g, ''));
    const orang = parseInt(args[1] || '', 10) || 1;
    const persen = Number.isFinite(parseFloat(args[2])) ? parseFloat(args[2]) : 10;
    if (!total) return m.reply(`🍽️ Pakai: *${P()}tip 300000 4 10*\n(total tagihan, jumlah orang, tip %)`);
    const tipNominal = total * persen / 100;
    const totalAkhir = total + tipNominal;
    return m.reply(`🍽️ *BAGI TAGIHAN*\n────────────────────\n` +
      `🧾 Tagihan: ${rupiah(total)}\n🙏 Tip ${persen}%: ${rupiah(tipNominal)}\n💰 Total: ${rupiah(totalAkhir)}\n\n` +
      `👥 Per orang (${orang}): *${rupiah(totalAkhir / orang)}*`);
  }
};

commands.kalori = {
  name: 'kalori', category: 'info',
  desc: '🔥 Kebutuhan kalori harian (Mifflin-St Jeor)', usage: `${P()}kalori <berat kg> <tinggi cm> <umur> <L/P>`,
  alias: ['kalkalori', 'bmr', 'kaloriharian'],
  async run({ m, args }) {
    const bb = parseFloat(args[0]), tb = parseFloat(args[1]), umur = parseInt(args[2] || '', 10);
    const jk = String(args[3] || '').toLowerCase();
    if (!bb || !tb || !umur || !['l', 'p', 'pria', 'wanita'].includes(jk)) {
      return m.reply(`🔥 Pakai: *${P()}kalori 60 170 25 L*\n(berat kg, tinggi cm, umur, L/P)`);
    }
    const pria = jk.startsWith('l') || jk === 'pria';
    const bmr = 10 * bb + 6.25 * tb - 5 * umur + (pria ? 5 : -161);
    const aktif = { mager: 1.2, ringan: 1.375, sedang: 1.55, berat: 1.725 };
    return m.reply(`🔥 *KEBUTUHAN KALORI*\n────────────────────\n` +
      `👤 ${pria ? 'Pria' : 'Wanita'} · ${bb} kg · ${tb} cm · ${umur} th\n` +
      `⚡ BMR: *${Math.round(bmr)} kkal*\n\n` +
      `🛋️ Mager: ${Math.round(bmr * aktif.mager)} kkal\n🚶 Aktivitas ringan: ${Math.round(bmr * aktif.ringan)} kkal\n` +
      `🏃 Sedang: ${Math.round(bmr * aktif.sedang)} kkal\n🏋️ Berat: ${Math.round(bmr * aktif.berat)} kkal\n\n` +
      `_Perkiraan, bukan pengganti saran ahli gizi._`);
  }
};

commands.air = {
  name: 'air', category: 'info',
  desc: '💧 Target minum air harian', usage: `${P()}air <berat kg>`,
  alias: ['minumair', 'targetair', 'hidrasi'],
  async run({ m, args }) {
    const bb = parseFloat(args[0]);
    if (!bb) return m.reply(`💧 Pakai: *${P()}air 60* (berat badan kg)`);
    const liter = (bb * 0.03).toFixed(1);
    const gelas = Math.round(bb * 0.03 * 1000 / 250);
    return m.reply(`💧 *TARGET MINUM AIR*\n\n⚖️ Berat: ${bb} kg\n🎯 Target: *${liter} liter/hari* (± ${gelas} gelas 250 ml)\n\n` +
      `💡 Bagi jadi ${Math.round(gelas / 4)} kali: pagi, siang, sore, malam.`);
  }
};

commands.hitungnilai = {
  name: 'hitungnilai', category: 'tools',
  desc: '🎓 Konversi nilai angka ↔ huruf ↔ IPK', usage: `${P()}hitungnilai <angka>`,
  alias: ['grade', 'nilaikuliah', 'ipk'],
  async run({ m, args }) {
    const n = parseFloat(String(args[0] || '').replace(',', '.'));
    if (!Number.isFinite(n) || n < 0 || n > 100) return m.reply(`🎓 Pakai: *${P()}hitungnilai 85*`);
    const tabel = [
      [85, 'A', 4.0], [80, 'A-', 3.7], [75, 'B+', 3.3], [70, 'B', 3.0], [65, 'B-', 2.7],
      [60, 'C+', 2.3], [55, 'C', 2.0], [50, 'C-', 1.7], [40, 'D', 1.0], [0, 'E', 0]
    ];
    const baris = tabel.find(([min]) => n >= min);
    return m.reply(`🎓 *KONVERSI NILAI*\n\n🔢 Angka: *${n}*\n🔤 Huruf: *${baris[1]}*\n📊 Bobot IPK: *${baris[2].toFixed(1)}*\n\n` +
      (n >= 70 ? '✅ Lulus dengan baik.' : n >= 55 ? '⚠️ Lulus, tapi tingkatkan lagi.' : '❌ Di bawah standar, perlu perbaikan.'));
  }
};

/* ============================= 3. PRODUKTIF ============================= */
commands.pomodoro = {
  name: 'pomodoro', category: 'tools',
  desc: '🍅 Timer fokus 25 menit (diingatkan di chat)', usage: `${P()}pomodoro [menit] [label]`,
  alias: ['fokus', 'timer', 'fokustimer'],
  async run({ m, sock, args }) {
    const menit = Math.min(120, Math.max(1, parseInt(args[0] || '25', 10) || 25));
    const label = args.slice(1).join(' ').slice(0, 60) || 'belajar/kerja';
    const jid = m.chat;
    setTimeout(async () => {
      try {
        await sock.sendMessage(jid, { text: `🍅 *POMODORO SELESAI*\n\n✅ ${menit} menit untuk *${label}* sudah habis.\n☕ Istirahat 5 menit, lalu lanjut lagi.` });
      } catch (_) {}
    }, menit * 60000).unref?.();
    return m.reply(`🍅 *POMODORO DIMULAI*\n\n⏱️ ${menit} menit\n🎯 Fokus: ${label}\n\nAku akan mengingatmu di chat ini saat waktunya habis.`);
  }
};

commands.nabung = {
  name: 'nabung', category: 'ekonomi',
  desc: '🐷 Target tabungan + progres pencapaian', usage: `${P()}nabung <nama> <jumlah> | ${P()}nabung tambah <jumlah>`,
  alias: ['targetnabung', 'tabungan', 'impian', 'goalnabung'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    const sub = String(args[0] || '').toLowerCase();
    if (!targetSah(u) && u && u.target) delete u.target;   // bersihkan data rusak
    if (sub === 'tambah' || sub === 'isi') {
      const n = parseFloat(String(args[1] || '').replace(/[^0-9.]/g, ''));
      if (!targetSah(u) || !n) return m.reply(`🐷 Buat target dulu: *${P()}nabung laptop 8000000*`);
      u.target.terkumpul = (Number(u.target.terkumpul) || 0) + n;
      db.save();
      const persen = Math.min(100, ((Number(u.target.terkumpul) || 0) / Number(u.target.jumlah)) * 100).toFixed(1);
      return m.reply(`🐷 *TABUNGAN DIPERBARUI*\n\n💰 Terkumpul: ${rupiah(u.target.terkumpul)} / ${rupiah(u.target.jumlah)}\n📊 Progres: ${persen}%`);
    }
    if (!args.length) {
      if (!targetSah(u)) return m.reply(`🐷 Belum ada target tabungan.\nBuat: *${P()}nabung laptop 8000000*`);
      const persen = Math.min(100, ((Number(u.target.terkumpul) || 0) / Number(u.target.jumlah)) * 100).toFixed(1);
      const kotak = '█'.repeat(Math.max(0, Math.round(Number(persen) / 10))).padEnd(10, '░');
      return m.reply(`🐷 *TABUNGAN: ${String(u.target.nama).toUpperCase()}*\n\n${kotak} ${persen}%\n\n` +
        `💰 ${rupiah(u.target.terkumpul || 0)} dari ${rupiah(u.target.jumlah)}\n` +
        `📉 Sisa: ${rupiah(Math.max(0, Number(u.target.jumlah) - (Number(u.target.terkumpul) || 0)))}\n\n` +
        `Tambah: *${P()}nabung tambah 500000*`);
    }
    const nama = String(args[0]).slice(0, 30);
    const jumlah = parseFloat(String(args[1] || '').replace(/[^0-9.]/g, ''));
    if (!jumlah) return m.reply(`🎯 Pakai: *${P()}nabung laptop 8000000*`);
    u.target = { nama, jumlah, terkumpul: 0, mulai: Date.now() };
    db.save();
    return m.reply(`🐷 *TARGET TABUNGAN BARU*\n\n🏁 ${nama}\n💰 ${rupiah(jumlah)}\n\nIsi progres: *${P()}nabung tambah <jumlah>*`);
  }
};

/* ============================== 4. KEUANGAN ============================== */
commands.uang = {
  name: 'uang', category: 'ekonomi',
  desc: '💸 Catat pemasukan/pengeluaran pribadi', usage: `${P()}uang masuk|keluar <jumlah> <keterangan>`,
  alias: ['catatuang', 'pengeluaran', 'keuanganku'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.buku = Array.isArray(u.buku) ? u.buku : [];
    const sub = String(args[0] || '').toLowerCase();
    if (!['masuk', 'keluar', 'in', 'out'].includes(sub)) {
      return m.reply(`💸 *CATAT KEUANGAN*\n\n• *${P()}uang keluar 25000 makan siang*\n• *${P()}uang masuk 500000 gaji*\n\nRekap: *${P()}laporanuangan*`);
    }
    const jumlah = parseFloat(String(args[1] || '').replace(/[^0-9.]/g, ''));
    const ket = args.slice(2).join(' ').slice(0, 60) || (sub.startsWith('m') || sub === 'in' ? 'pemasukan' : 'pengeluaran');
    if (!jumlah) return m.reply(`💸 Pakai: *${P()}uang keluar 25000 makan siang*`);
    const jenis = sub === 'masuk' || sub === 'in' ? 'masuk' : 'keluar';
    u.buku.push({ jenis, jumlah, ket, waktu: Date.now() });
    if (u.buku.length > 200) u.buku = u.buku.slice(-200);
    db.save();
    const saldo = u.buku.reduce((a, b) => a + (b.jenis === 'masuk' ? b.jumlah : -b.jumlah), 0);
    return m.reply(`💸 *TERCATAT*\n\n${jenis === 'masuk' ? '➕' : '➖'} ${rupiah(jumlah)} — ${ket}\n💳 Saldo catatan: *${rupiah(saldo)}*`);
  }
};

commands.laporanuangan = {
  name: 'laporanuangan', category: 'ekonomi',
  desc: '📊 Rekap keuangan pribadi (7 hari terakhir)', usage: `${P()}laporanuangan`,
  alias: ['rekapkeuangan', 'laporanku', 'saldo'],
  async run({ m }) {
    const u = db.user(m.sender);
    const buku = Array.isArray(u.buku) ? u.buku : [];
    if (!buku.length) return m.reply(`📊 Belum ada catatan. Mulai: *${P()}uang keluar 25000 makan*`);
    const batas = Date.now() - 7 * 86400000;
    const pekan = buku.filter(b => b.waktu >= batas);
    const masuk = pekan.filter(b => b.jenis === 'masuk').reduce((a, b) => a + b.jumlah, 0);
    const keluar = pekan.filter(b => b.jenis === 'keluar').reduce((a, b) => a + b.jumlah, 0);
    const per = {};
    for (const b of pekan.filter(x => x.jenis === 'keluar')) {
      const k = b.ket.split(' ')[0].toLowerCase();
      per[k] = (per[k] || 0) + b.jumlah;
    }
    const top = Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 5);
    return m.reply(`📊 *REKAP 7 HARI*\n────────────────────\n` +
      `➕ Masuk: ${rupiah(masuk)}\n➖ Keluar: ${rupiah(keluar)}\n💳 Selisih: *${rupiah(masuk - keluar)}*\n\n` +
      (top.length ? `🔝 *Pengeluaran terbesar*\n${top.map(([k, v], i) => `${i + 1}. ${k} — ${rupiah(v)}`).join('\n')}` : '') +
      `\n\n📝 Total catatan: ${buku.length}`);
  }
};

/* ================================ 5. GRUP ================================ */
commands.kas = {
  name: 'kas', category: 'grup',
  desc: '💰 Kas grup: setor, rekap, tagih', usage: `${P()}kas setor <jumlah> | ${P()}kas rekap | ${P()}kas target <jumlah>`,
  alias: ['kasgrup', 'iuran', 'kasrt'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Kas hanya untuk grup.');
    const g = db.group(m.chat);
    g.kas = g.kas || { target: 0, catatan: [] };
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'setor' || sub === 'bayar') {
      const n = parseFloat(String(args[1] || '').replace(/[^0-9.]/g, ''));
      if (!n) return m.reply(`💰 Pakai: *${P()}kas setor 20000*`);
      g.kas.catatan.push({ jid: nomorDari(m.sender), jumlah: n, waktu: Date.now() });
      db.save();
      const total = g.kas.catatan.reduce((a, b) => a + b.jumlah, 0);
      return m.reply(`💰 *SETORAN DITERIMA*\n\n👤 ${nomorDari(m.sender)}\n💵 ${rupiah(n)}\n🏦 Total kas: *${rupiah(total)}*`);
    }
    if (sub === 'target') {
      if (!(m.isAdmin || m.isOwner)) return m.reply('🔒 Hanya admin grup.');
      const n = parseFloat(String(args[1] || '').replace(/[^0-9.]/g, ''));
      if (!n) return m.reply(`💰 Pakai: *${P()}kas target 500000*`);
      g.kas.target = n; db.save();
      return m.reply(`🎯 Target kas grup: *${rupiah(n)}*`);
    }
    const total = g.kas.catatan.reduce((a, b) => a + b.jumlah, 0);
    const per = {};
    for (const c of g.kas.catatan) per[c.jid] = (per[c.jid] || 0) + c.jumlah;
    const urut = Object.entries(per).sort((a, b) => b[1] - a[1]).slice(0, 10);
    return m.reply(`💰 *KAS GRUP*\n────────────────────\n` +
      `🏦 Terkumpul: *${rupiah(total)}*${g.kas.target ? ` / ${rupiah(g.kas.target)}` : ''}\n` +
      `📝 Transaksi: ${g.kas.catatan.length}\n\n` +
      (urut.length ? `👥 *Penyetor*\n${urut.map(([j, v], i) => `${i + 1}. ${j} — ${rupiah(v)}`).join('\n')}` : '_belum ada setoran_') +
      `\n\nSetor: *${P()}kas setor 20000*`);
  }
};

commands.izin = {
  name: 'izin', category: 'grup',
  desc: '📝 Catat izin tidak hadir (absen alasan)', usage: `${P()}izin <alasan> | ${P()}izin list`,
  alias: ['izinabsen', 'tidakmasuk', 'permisi'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Fitur izin dipakai di grup.');
    const g = db.group(m.chat);
    g.izin = Array.isArray(g.izin) ? g.izin : [];
    const teks = args.join(' ').trim();
    if (!teks || /^list$/i.test(teks)) {
      if (!g.izin.length) return m.reply(`📝 Belum ada izin tercatat.\nKirim: *${P()}izin sakit demam*`);
      return m.reply(`📝 *DAFTAR IZIN* (${g.izin.length})\n────────────────────\n` +
        g.izin.slice(-15).map((x, i) => `${i + 1}. ${x.jid} — ${x.alasan} _(${new Date(x.waktu).toLocaleDateString('id-ID')})_`).join('\n'));
    }
    g.izin.push({ jid: nomorDari(m.sender), alasan: teks.slice(0, 120), waktu: Date.now() });
    if (g.izin.length > 100) g.izin = g.izin.slice(-100);
    db.save();
    return m.reply(`📝 *IZIN TERCATAT*\n\n👤 ${nomorDari(m.sender)}\n📄 ${teks.slice(0, 120)}\n\nLihat semua: *${P()}izin list*`);
  }
};

/* =============================== 6. SISTEM =============================== */
commands.diagnosa = {
  name: 'diagnosa', category: 'tools',
  desc: '🩺 Uji kesehatan bot (modul, DB, disk, latensi)', usage: `${P()}diagnosa`,
  alias: ['sehat', 'healthcheck', 'cekboting'],
  async run({ m, registry }) {
    const reg = registry || require('./index');
    const mulai = Date.now();
    const d = db.load();
    const baris = [];
    const unik = [...new Set(reg.values())];
    baris.push(`🧩 Perintah terdaftar: *${reg.size}* (${unik.length} fitur, ${unik.filter(c => !c.hidden).length} tampil)`);
    baris.push(`👥 User: ${Object.keys(d.users || {}).length} · Grup: ${Object.keys(d.groups || {}).length}`);
    const mem = process.memoryUsage();
    baris.push(`🧠 RAM: ${(mem.rss / 1048576).toFixed(0)} MB (heap ${(mem.heapUsed / 1048576).toFixed(0)} MB)`);
    baris.push(`⏱️ Uptime: ${Math.floor(process.uptime() / 60)} menit`);
    let disk = 'tidak diketahui';
    try {
      const st = fs.statfsSync ? fs.statfsSync(__dirname) : null;
      if (st) disk = `${(st.bavail * st.bsize / 1073741824).toFixed(1)} GB bebas`;
    } catch (_) {}
    baris.push(`💾 Disk: ${disk}`);
    const latensi = Date.now() - mulai;
    const masalah = [];
    if (unik.filter(c => !c.hidden).length < 100) masalah.push('jumlah fitur tampil terlalu sedikit');
    if (mem.rss > 900 * 1048576) masalah.push('RAM mendekati batas');
    return m.reply(`🩺 *DIAGNOSA BOT*\n────────────────────\n${baris.join('\n')}\n\n` +
      `⚡ Latensi periksa: ${latensi} ms\n` +
      (masalah.length ? `⚠️ *Perlu dicek:* ${masalah.join(', ')}` : '✅ Semua indikator normal.'));
  }
};

const fs = require('fs');

module.exports = { category: 'utama', commands };
