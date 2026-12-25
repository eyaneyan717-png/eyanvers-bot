'use strict';
/* ============================================================================
 * IDE 2 — 66 fitur hasil IDE SENDIRI (bukan salinan bot lain), permintaan
 * pemilik bot: "tambahkan fitur menu pakai ide bikin sebanyak mungkin".
 *
 * Semua perintah di sini MURNI komputasi lokal / data tersimpan: tidak
 * bergantung API pihak ketiga, jadi tidak bisa "mati" gara-gara layanan luar.
 *
 *  A. WAKTU & PRODUKTIF : deadline, selisihhari, pekanini, agendaku, tidur,
 *                         catatanku, rencanaku, rotasi, juara, jurnal, syukur
 *  B. UANG              : hutang, inflasi, anggaran, kembalian, ppn, denda,
 *                         targetdana, bagihasil, uangjajan, dompetku,
 *                         cicilanku, belanjaku
 *  C. KESEHATAN         : protein, lemak, serat, kafein, detakjantung,
 *                         langkah, napas, stretching, ukur
 *  D. HITUNG            : statistika, peluang, pecahan, fpbkpk, skala, luas,
 *                         kecepatan, ukurandata, suhu, urutkan
 *  E. TEKS & DESAIN     : caesar, palindrom, singkat, hitungspasi, gantikata,
 *                         gradien, bayangan, kontras
 *  F. KEPUTUSAN & GRUP  : spin, tim, pilihacak, undi, antrian, keputusan,
 *                         papanperingkat
 *  G. TEKNIS            : resistor, tabelperiodik, ipcalc, lorem
 *  H. HARIAN            : palet, motivasihari, targetbaca, daftarbelanja,
 *                         cekemoji
 * ========================================================================== */
const cfg = require('../config');
const db = require('../lib/database');
const crypto = require('crypto');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const nomorDari = (jid) => String(jid || '').split('@')[0].split(':')[0];
const commands = {};

/* ------------------------------- utilitas --------------------------------- */
const angka = (x) => {
  const n = parseFloat(String(x == null ? '' : x).replace(/[^0-9.,-]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};
const uang = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const bulat = (n, d = 2) => Number(Number(n).toFixed(d));
const hariNama = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const bulanNama = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const HARI_MS = 86400000;

/** terima '2026-12-31', '31-12-2026', '31/12/2026', '31/12' (tahun ini) */
function bacaTanggal(t, sekarang = new Date()) {
  const s = String(t || '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  let d;
  if (m) d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  else {
    m = s.match(/^(\d{1,2})[/-](\d{1,2})(?:[/-](\d{2,4}))?$/);
    if (!m) return null;
    let th = m[3] ? Number(m[3]) : sekarang.getFullYear();
    if (th < 100) th += 2000;
    d = new Date(th, Number(m[2]) - 1, Number(m[1]));
  }
  return Number.isNaN(d.getTime()) ? null : d;
}
const tglRapi = (d) => `${d.getDate()} ${bulanNama[d.getMonth()]} ${d.getFullYear()}`;
const hariAwal = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const selisihHari = (a, b) => Math.round((hariAwal(b) - hariAwal(a)) / HARI_MS);

/** hash deterministik: acak yang stabil untuk teks + tanggal */
function hashAngka(teks) {
  return crypto.createHash('md5').update(String(teks)).digest().readUInt32BE(0);
}
const ambil = (arr, seed) => arr[seed % arr.length];
const daftarDari = (teks) => String(teks || '').split(/[,;|\n]|\s{2,}/).map(x => x.trim()).filter(Boolean);
// Ambil daftar nama/opsi dari argumen: hormati koma, baris baru, atau pemisah spasi.
const daftarArgs = (args = [], mulai = 0) => {
  const sisa = args.slice(mulai);
  const pisah = daftarDari(sisa.join(' '));
  if (pisah.length >= 2) return pisah;
  return sisa.length >= 2 ? sisa.filter(Boolean) : pisah;
};

/* ============================ A. WAKTU & PRODUKTIF ======================= */
commands.deadline = {
  name: 'deadline', category: 'tools',
  desc: '⏳ Sisa waktu menuju tanggal tertentu', usage: `${P()}deadline 31-12-2026 [nama]`,
  alias: ['sisadeadline', 'hitungdeadline'],
  async run({ m, args }) {
    const t = bacaTanggal(args[0]);
    if (!t) return m.reply(`⏳ Pakai: *${P()}deadline 31-12-2026* atau *${P()}deadline 25/12 liburan*`);
    const label = args.slice(1).join(' ').slice(0, 40) || 'deadline';
    const hari = selisihHari(new Date(), t);
    const lewat = hari < 0;
    return m.reply(`⏳ *${lewat ? 'SUDAH LEWAT' : 'HITUNG MUNDUR'}* — ${label}\n────────────────────\n` +
      `📅 Tanggal: ${tglRapi(t)} (${hariNama[t.getDay()]})\n` +
      `🕐 Hari ini: ${tglRapi(new Date())}\n` +
      `📊 Sisa: *${Math.abs(hari).toLocaleString('id-ID')} hari* (${bulat(Math.abs(hari) / 7, 1)} minggu)\n\n` +
      (lewat ? '⚠️ Tanggal ini sudah lewat.' : `💡 Kalau dicicil per hari: ${Math.ceil(Math.abs(hari) / 7)} minggu lagi.`));
  }
};

commands.selisihhari = {
  name: 'selisihhari', category: 'tools',
  desc: '📆 Selisih dua tanggal (termasuk hari kerja)', usage: `${P()}selisihhari 01-01-2026 31-12-2026`,
  alias: ['bedahari', 'jaraktanggal'],
  async run({ m, args }) {
    const a = bacaTanggal(args[0]), b = bacaTanggal(args[1]);
    if (!a || !b) return m.reply(`📆 Pakai: *${P()}selisihhari 01-01-2026 31-12-2026*`);
    const total = selisihHari(a, b);
    const dari = total >= 0 ? a : b, ke = total >= 0 ? b : a;
    let kerja = 0, akhir = 0;
    for (let d = new Date(dari); d < ke; d.setDate(d.getDate() + 1)) {
      const h = d.getDay();
      if (h === 0 || h === 6) akhir++; else kerja++;
    }
    return m.reply(`📆 *SELISIH TANGGAL*\n────────────────────\n` +
      `📅 ${tglRapi(dari)}\n➡️ ${tglRapi(ke)}\n\n` +
      `🗓️ Total: *${Math.abs(total)} hari*\n` +
      `💼 Hari kerja: ${kerja} · 🎉 Akhir pekan: ${akhir}\n` +
      `📊 ${bulat(Math.abs(total) / 30.44, 1)} bulan · ${bulat(Math.abs(total) / 365.25, 2)} tahun`);
  }
};

commands.pekanini = {
  name: 'pekanini', category: 'tools',
  desc: '🗓️ Kalender minggu ini (Senin–Minggu)', usage: `${P()}pekanini`,
  alias: ['mingguini', 'kalenderminggu'],
  async run({ m }) {
    const kini = new Date();
    const senin = new Date(kini);
    senin.setDate(kini.getDate() - ((kini.getDay() + 6) % 7));
    let out = '🗓️ *PEKAN INI*\n────────────────────\n';
    for (let i = 0; i < 7; i++) {
      const d = new Date(senin); d.setDate(senin.getDate() + i);
      const ini = d.toDateString() === kini.toDateString();
      out += `${ini ? '👉' : '  '} ${hariNama[d.getDay()].padEnd(7)} ${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}${ini ? '  *HARI INI*' : ''}\n`;
    }
    const sisa = 6 - ((kini.getDay() + 6) % 7);
    return m.reply(out + `\n📌 Sisa ${sisa} hari lagi menuju Minggu.`);
  }
};

commands.agendaku = {
  name: 'agendaku', category: 'tools',
  desc: '📌 Agenda & acara tersimpan + hitung mundur', usage: `${P()}agendaku tambah <tgl> <nama> | list | hapus <nomor>`,
  alias: ['acara', 'agendaku2', 'acaraku'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.agenda = Array.isArray(u.agenda) ? u.agenda : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'tambah' || sub === 'add') {
      const t = bacaTanggal(args[1]);
      const nama = args.slice(2).join(' ').slice(0, 50);
      if (!t || !nama) return m.reply(`📌 Pakai: *${P()}agendaku tambah 24-12-2026 acara keluarga*`);
      if (u.agenda.length >= 20) return m.reply('📌 Agenda penuh (maksimal 20). Hapus satu dulu.');
      u.agenda.push({ nama, tanggal: t.toISOString(), dibuat: Date.now() });
      u.agenda.sort((a, b) => new Date(a.tanggal) - new Date(b.tanggal));
      db.save();
      return m.reply(`📌 *AGENDA DITAMBAH*\n\n🗓️ ${tglRapi(t)}\n📝 ${nama}\n⏳ ${selisihHari(new Date(), t)} hari lagi`);
    }
    if (sub === 'hapus' || sub === 'del') {
      const i = parseInt(args[1], 10) - 1;
      if (!u.agenda[i]) return m.reply(`⚠️ Nomor ${args[1]} tidak ada. Lihat: *${P()}agendaku*`);
      const nama = u.agenda.splice(i, 1)[0].nama;
      db.save();
      return m.reply(`🗑️ Agenda *${nama}* dihapus.`);
    }
    if (!u.agenda.length) return m.reply(`📌 Belum ada agenda.\nTambah: *${P()}agendaku tambah 24-12-2026 acara keluarga*`);
    return m.reply(`📌 *AGENDAKU* (${u.agenda.length})\n────────────────────\n` +
      u.agenda.map((a, i) => {
        const t = new Date(a.tanggal);
        const s = selisihHari(new Date(), t);
        return `${i + 1}. ${String(t.getDate()).padStart(2, '0')}/${String(t.getMonth() + 1).padStart(2, '0')} — ${a.nama} _(${s >= 0 ? s + ' hari lagi' : 'lewat'})_`;
      }).join('\n'));
  }
};

commands.tidur = {
  name: 'tidur', category: 'info',
  desc: '😴 Jam tidur ideal dari jam bangun (siklus 90 menit)', usage: `${P()}tidur 05:30`,
  alias: ['jamtidur', 'siklustidur', 'kalkulatortidur'],
  async run({ m, args }) {
    const jamBangun = String(args[0] || '').match(/^(\d{1,2})[:.](\d{2})$/);
    if (!jamBangun) return m.reply(`😴 Pakai: *${P()}tidur 05:30* (jam bangun)`);
    const bangun = new Date();
    bangun.setHours(Number(jamBangun[1]), Number(jamBangun[2]), 0, 0);
    const fmt = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
    let out = `😴 *JAM TIDUR IDEAL*\n────────────────────\n⏰ Bangun: ${fmt(bangun)}\n\n`;
    for (const siklus of [6, 5, 4]) {
      const t = new Date(bangun.getTime() - (siklus * 90 + 15) * 60000);
      out += `• ${siklus} siklus (${bulat(siklus * 1.5, 1)} jam) → tidur *${fmt(t)}*\n`;
    }
    return m.reply(out + `\n💡 Siklus tidur ± 90 menit; +15 menit untuk waktu jatuh tertidur.`);
  }
};

commands.catatanku = {
  name: 'catatanku', category: 'tools',
  desc: '📝 Catatan cepat pribadi (maks 20)', usage: `${P()}catatanku <isi> | list | hapus <nomor>`,
  alias: ['catatanku2', 'notesku', 'catatanpribadi'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.catatan = Array.isArray(u.catatan) ? u.catatan : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'list' || !args.length) {
      if (!u.catatan.length) return m.reply(`📝 Belum ada catatan.\nSimpan: *${P()}catatanku beli susu*`);
      return m.reply(`📝 *CATATANKU* (${u.catatan.length})\n────────────────────\n` +
        u.catatan.map((c, i) => `${i + 1}. ${c.isi}`).join('\n') + `\n\nHapus: *${P()}catatanku hapus 1*`);
    }
    if (sub === 'hapus' || sub === 'del') {
      const i = parseInt(args[1], 10) - 1;
      if (!u.catatan[i]) return m.reply(`⚠️ Nomor ${args[1]} tidak ada.`);
      const isi = u.catatan.splice(i, 1)[0].isi;
      db.save();
      return m.reply(`🗑️ Catatan *${isi}* dihapus.`);
    }
    if (u.catatan.length >= 20) return m.reply('📝 Catatan penuh (maksimal 20). Hapus satu dulu.');
    const isi = args.join(' ').slice(0, 120);
    u.catatan.push({ isi, waktu: Date.now() });
    db.save();
    return m.reply(`📝 *TERSIMPAN* (${u.catatan.length}/20)\n\n${isi}`);
  }
};

commands.rencanaku = {
  name: 'rencanaku', category: 'tools',
  desc: '✅ Rencana harian (maks 3 prioritas)', usage: `${P()}rencanaku <rencana> | selesai <nomor> | reset`,
  alias: ['rencana', 'prioritashari'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.rencana = Array.isArray(u.rencana) ? u.rencana : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'reset') { u.rencana = []; db.save(); return m.reply('✅ Rencana dikosongkan. Mulai lagi besok!'); }
    if (sub === 'selesai' || sub === 'done') {
      const i = parseInt(args[1], 10) - 1;
      if (!u.rencana[i]) return m.reply(`⚠️ Nomor ${args[1]} tidak ada.`);
      u.rencana[i].selesai = true; db.save();
      const sisa = u.rencana.filter(r => !r.selesai).length;
      return m.reply(`✅ Rencana *${u.rencana[i].teks}* selesai!${sisa ? ` Sisa ${sisa} lagi.` : ' Semua beres 🎉'}`);
    }
    if (!args.length) {
      if (!u.rencana.length) return m.reply(`✅ Belum ada rencana.\nTulis: *${P()}rencanaku olahraga 30 menit*`);
      return m.reply(`✅ *RENCANA HARI INI*\n────────────────────\n` +
        u.rencana.map((r, i) => `${r.selesai ? '☑️' : '⬜'} ${i + 1}. ${r.teks}`).join('\n') +
        `\n\nTandai: *${P()}rencanaku selesai 1*`);
    }
    if (u.rencana.length >= 3) return m.reply('✅ Maksimal 3 prioritas per hari. Selesaikan atau *' + P() + 'rencanaku reset* dulu.');
    u.rencana.push({ teks: args.join(' ').slice(0, 80), selesai: false, waktu: Date.now() });
    db.save();
    return m.reply(`✅ Rencana ditambahkan (${u.rencana.length}/3):\n${args.join(' ').slice(0, 80)}`);
  }
};

commands.rotasi = {
  name: 'rotasi', category: 'grup',
  desc: '🔄 Rotasi tugas adil dari daftar nama', usage: `${P()}rotasi Andi, Budi, Citra`,
  alias: ['rotasitugas', 'giliran'],
  async run({ m, args }) {
    const nama = daftarArgs(args);
    if (nama.length < 2) return m.reply(`🔄 Pakai: *${P()}rotasi Andi, Budi, Citra*`);
    const pekan = Math.floor(Date.now() / (7 * HARI_MS));
    const mulai = pekan % nama.length;
    const urut = nama.map((_, i) => nama[(mulai + i) % nama.length]);
    return m.reply(`🔄 *ROTASI TUGAS* (pekan ini)\n────────────────────\n` +
      urut.map((n, i) => `${i === 0 ? '👉' : '  '} ${i + 1}. ${n}${i === 0 ? ' — *giliran sekarang*' : ''}`).join('\n') +
      `\n\n_Urutan berganti otomatis tiap pekan. Anggota: ${nama.length}_`);
  }
};

commands.juara = {
  name: 'juara', category: 'info',
  desc: '🏆 Peringkat pengguna berdasarkan EXP', usage: `${P()}juara [jumlah]`,
  alias: ['juaraexp', 'topexp'],
  async run({ m, args }) {
    const n = Math.min(20, Math.max(3, parseInt(args[0] || '10', 10) || 10));
    const data = db.load().users || {};
    const daftar = Object.entries(data)
      .map(([jid, u]) => ({ jid: nomorDari(jid), exp: Number(u.exp) || 0, level: Number(u.level) || 1 }))
      .filter(x => x.exp > 0)
      .sort((a, b) => b.exp - a.exp)
      .slice(0, n);
    if (!daftar.length) return m.reply('🏆 Belum ada data EXP. Pakai bot dulu (chat & game) supaya dapat EXP.');
    const medali = ['🥇', '🥈', '🥉'];
    return m.reply(`🏆 *PERINGKAT EXP*\n────────────────────\n` +
      daftar.map((x, i) => `${medali[i] || `${i + 1}.`} ${x.jid} — Lv ${x.level} · ${x.exp.toLocaleString('id-ID')} EXP`).join('\n'));
  }
};

commands.jurnal = {
  name: 'jurnal', category: 'tools',
  desc: '📔 Jurnal harian pribadi + rekap', usage: `${P()}jurnal <isi> | list | hapus <nomor>`,
  alias: ['jurnalku', 'diary'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.jurnal = Array.isArray(u.jurnal) ? u.jurnal : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'list' || !args.length) {
      if (!u.jurnal.length) return m.reply(`📔 Belum ada jurnal.\nTulis: *${P()}jurnal hari ini menyenangkan*`);
      const pekan = u.jurnal.filter(j => Date.now() - j.waktu < 7 * HARI_MS).length;
      return m.reply(`📔 *JURNALKU* (${u.jurnal.length}, ${pekan} minggu ini)\n────────────────────\n` +
        u.jurnal.slice(-7).map((j, i) => `${i + 1}. ${new Date(j.waktu).toLocaleDateString('id-ID')} — ${j.isi}`).join('\n'));
    }
    if (sub === 'hapus') {
      const i = parseInt(args[1], 10) - 1;
      if (!u.jurnal[i]) return m.reply('⚠️ Nomor jurnal tidak ada.');
      u.jurnal.splice(i, 1); db.save();
      return m.reply('🗑️ Jurnal dihapus.');
    }
    u.jurnal.push({ isi: args.join(' ').slice(0, 300), waktu: Date.now() });
    if (u.jurnal.length > 100) u.jurnal = u.jurnal.slice(-100);
    db.save();
    return m.reply(`📔 *JURNAL TERSIMPAN* (${u.jurnal.length})\n\n_${args.join(' ').slice(0, 300)}_`);
  }
};

commands.syukur = {
  name: 'syukur', category: 'tools',
  desc: '🙏 Catat 3 hal yang disyukuri hari ini', usage: `${P()}syukur <hal> | list`,
  alias: ['syukurku', 'rasasyukur'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.syukur = Array.isArray(u.syukur) ? u.syukur : [];
    const hariIni = new Date().toDateString();
    const punyaHariIni = u.syukur.filter(s => new Date(s.waktu).toDateString() === hariIni);
    if (!args.length || String(args[0]).toLowerCase() === 'list') {
      if (!u.syukur.length) return m.reply(`🙏 Belum ada catatan syukur.\nMulai: *${P()}syukur sehat hari ini*`);
      return m.reply(`🙏 *SYUKUR HARI INI* (${punyaHariIni.length}/3)\n────────────────────\n` +
        (punyaHariIni.length ? punyaHariIni.map((s, i) => `${i + 1}. ${s.hal}`).join('\n') : '_belum ada_') +
        `\n\n📚 Total tercatat: ${u.syukur.length}`);
    }
    if (punyaHariIni.length >= 3) return m.reply('🙏 Sudah 3 hal hari ini — cukup. Sampai besok!');
    u.syukur.push({ hal: args.join(' ').slice(0, 120), waktu: Date.now() });
    if (u.syukur.length > 300) u.syukur = u.syukur.slice(-300);
    db.save();
    return m.reply(`🙏 Tercatat (${punyaHariIni.length + 1}/3):\n_${args.join(' ').slice(0, 120)}_\n\n${punyaHariIni.length + 1 === 3 ? 'Lengkap! Tidur lebih tenang ya 😊' : 'Tambah lagi kalau ada.'}`);
  }
};

/* ================================ B. UANG ================================ */
commands.hutang = {
  name: 'hutang', category: 'ekonomi',
  desc: '🧾 Catat hutang & piutang', usage: `${P()}hutang tambah <hutang|piutang> <nama> <jumlah> | lunas <no> | list`,
  alias: ['utang', 'hutangpiutang'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.hutang = Array.isArray(u.hutang) ? u.hutang : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'tambah' || sub === 'add') {
      const jenis = /^piut/i.test(args[1] || '') ? 'piutang' : /^hut/i.test(args[1] || '') ? 'hutang' : null;
      const nama = String(args[2] || '').slice(0, 30);
      const jml = angka(args[3]);
      if (!jenis || !nama || !Number.isFinite(jml) || jml <= 0) {
        return m.reply(`🧾 Pakai: *${P()}hutang tambah hutang Budi 50000*\n(jenis: hutang/piutang, nama, jumlah)`);
      }
      u.hutang.push({ jenis, nama, jumlah: jml, lunas: false, waktu: Date.now() });
      db.save();
      return m.reply(`🧾 *TERCATAT*\n\n${jenis === 'hutang' ? '🔴 Aku hutang' : '🟢 Aku dipiutang'} *${nama}* ${uang(jml)}`);
    }
    if (sub === 'lunas' || sub === 'bayar') {
      const i = parseInt(args[1], 10) - 1;
      if (!u.hutang[i]) return m.reply('⚠️ Nomor tidak ada. Lihat daftarnya dulu.');
      u.hutang[i].lunas = true; db.save();
      return m.reply(`✅ *${u.hutang[i].nama}* — ${uang(u.hutang[i].jumlah)} ditandai lunas.`);
    }
    const aktif = u.hutang.filter(h => !h.lunas);
    if (!aktif.length) return m.reply(`🧾 Tidak ada hutang/piutang aktif.\nTambah: *${P()}hutang tambah hutang Budi 50000*`);
    const totalH = aktif.filter(h => h.jenis === 'hutang').reduce((a, b) => a + b.jumlah, 0);
    const totalP = aktif.filter(h => h.jenis === 'piutang').reduce((a, b) => a + b.jumlah, 0);
    return m.reply(`🧾 *HUTANG & PIUTANG* (${aktif.length} aktif)\n────────────────────\n` +
      u.hutang.map((h, i) => `${i + 1}. ${h.lunas ? '✅' : h.jenis === 'hutang' ? '🔴' : '🟢'} ${h.nama} — ${uang(h.jumlah)}${h.lunas ? ' (lunas)' : ''}`).join('\n') +
      `\n\n📉 Hutangku: ${uang(totalH)}\n📈 Piutangku: ${uang(totalP)}\n💳 Selisih: ${uang(totalP - totalH)}\n\nLunas: *${P()}hutang lunas 1*`);
  }
};

commands.inflasi = {
  name: 'inflasi', category: 'ekonomi',
  desc: '📉 Nilai uang di masa depan (efek inflasi)', usage: `${P()}inflasi <jumlah> <tahun> [inflasi%]`,
  alias: ['dayabeli', 'nilaiduit'],
  async run({ m, args }) {
    const jml = angka(args[0]), th = parseInt(args[1], 10);
    const rate = Number.isFinite(angka(args[2])) ? angka(args[2]) / 100 : 0.035;
    if (!Number.isFinite(jml) || !th || th < 1) return m.reply(`📉 Pakai: *${P()}inflasi 10000000 10 3.5*\n(jumlah uang, tahun, inflasi % per tahun — default 3,5%)`);
    const now = jml / Math.pow(1 + rate, th);
    const future = jml * Math.pow(1 + rate, th);
    return m.reply(`📉 *EFEK INFLASI* (${bulat(rate * 100, 2)}%/tahun)\n────────────────────\n` +
      `💵 Sekarang: ${uang(jml)}\n\n` +
      `⏩ ${th} tahun lagi, nilai uang itu setara *${uang(now)}* hari ini\n` +
      `💰 Untuk daya beli yang sama ${th} tahun lagi, kamu butuh *${uang(future)}*\n\n` +
      `_Artinya uang menganggur kehilangan ±${bulat((1 - 1 / Math.pow(1 + rate, th)) * 100, 1)}% dayanya dalam ${th} tahun._`);
  }
};

commands.anggaran = {
  name: 'anggaran', category: 'ekonomi',
  desc: '📊 Aturan anggaran 50/30/20 dari pemasukan', usage: `${P()}anggaran <pemasukan bulanan>`,
  alias: ['budgetku', 'poskeuangan'],
  async run({ m, args }) {
    const n = angka(args[0]);
    if (!Number.isFinite(n) || n <= 0) return m.reply(`📊 Pakai: *${P()}anggaran 5000000*`);
    return m.reply(`📊 *ANGGARAN 50/30/20*\n────────────────────\n💵 Pemasukan: ${uang(n)}\n\n` +
      `🏠 Kebutuhan pokok 50% → *${uang(n * 0.5)}*\n   _(makan, sewa, transport, tagihan)_\n` +
      `🎉 Keinginan 30% → *${uang(n * 0.3)}*\n   _(hiburan, jajan, langganan)_\n` +
      `🐷 Tabungan & investasi 20% → *${uang(n * 0.2)}*\n   _(dana darurat, investasi, bayar hutang)_\n\n` +
      `💡 Dana darurat ideal: ${uang(n * 3)}–${uang(n * 6)} (3–6 bulan biaya hidup).`);
  }
};

commands.kembalian = {
  name: 'kembalian', category: 'ekonomi',
  desc: '🧮 Hitung kembalian + pecahan uang paling efisien', usage: `${P()}kembalian <harga> <dibayar>`,
  alias: ['uangkembali', 'hitungkembalian'],
  async run({ m, args }) {
    const harga = angka(args[0]), bayar = angka(args[1]);
    if (!Number.isFinite(harga) || !Number.isFinite(bayar)) return m.reply(`🧮 Pakai: *${P()}kembalian 47000 100000*`);
    if (bayar < harga) return m.reply(`⚠️ Uang bayar kurang ${uang(harga - bayar)}.`);
    let sisa = bayar - harga;
    const pecahan = [100000, 50000, 20000, 10000, 5000, 2000, 1000, 500, 200, 100];
    const pakai = [];
    for (const p of pecahan) {
      const n = Math.floor(sisa / p);
      if (n > 0) { pakai.push(`${n}× ${uang(p)}`); sisa -= n * p; }
    }
    return m.reply(`🧮 *KEMBALIAN*\n────────────────────\n` +
      `🏷️ Harga: ${uang(harga)}\n💵 Dibayar: ${uang(bayar)}\n✅ Kembalian: *${uang(bayar - harga)}*\n\n` +
      `💡 Pecahan paling ringkas:\n${pakai.length ? pakai.map(x => '• ' + x).join('\n') : '• pas, tanpa kembalian'}`);
  }
};

commands.ppn = {
  name: 'ppn', category: 'ekonomi',
  desc: '🧾 Hitung PPN / pajak dari harga', usage: `${P()}ppn <harga> [persen]`,
  alias: ['hitungppn', 'pajaktambah'],
  async run({ m, args }) {
    const harga = angka(args[0]);
    const persen = Number.isFinite(angka(args[1])) ? angka(args[1]) : 11;
    if (!Number.isFinite(harga)) return m.reply(`🧾 Pakai: *${P()}ppn 500000* atau *${P()}ppn 500000 11*`);
    const pajak = harga * persen / 100;
    return m.reply(`🧾 *HITUNG PPN ${persen}%*\n────────────────────\n` +
      `🏷️ Harga sebelum pajak: ${uang(harga)}\n➕ PPN ${persen}%: ${uang(pajak)}\n💰 Total bayar: *${uang(harga + pajak)}*\n\n` +
      `_Kalau harga di atas SUDAH termasuk pajak: dasar ${uang(harga / (1 + persen / 100))} · pajak ${uang(harga - harga / (1 + persen / 100))}_`);
  }
};

commands.denda = {
  name: 'denda', category: 'ekonomi',
  desc: '⏰ Hitung denda keterlambatan', usage: `${P()}denda <pokok> <persen per hari> <hari>`,
  alias: ['dendatelat', 'hitungdenda'],
  async run({ m, args }) {
    const pokok = angka(args[0]), persen = angka(args[1]), hari = parseInt(args[2], 10);
    if (!Number.isFinite(pokok) || !Number.isFinite(persen) || !hari) {
      return m.reply(`⏰ Pakai: *${P()}denda 500000 0.5 10* (pokok, % per hari, jumlah hari)`);
    }
    const denda = pokok * persen / 100 * hari;
    return m.reply(`⏰ *HITUNG DENDA*\n────────────────────\n` +
      `💵 Pokok: ${uang(pokok)}\n📉 Denda: ${persen}%/hari × ${hari} hari\n\n` +
      `💰 Total denda: *${uang(denda)}*\n🧾 Total bayar: *${uang(pokok + denda)}*\n` +
      `📊 Efektif ${bulat(denda / pokok * 100, 1)}% dari pokok`);
  }
};

commands.targetdana = {
  name: 'targetdana', category: 'ekonomi',
  desc: '🎯 Setoran bulanan untuk mencapai target dana', usage: `${P()}targetdana <target> <tahun> [bunga%]`,
  alias: ['targetdanaku', 'rencanadana'],
  async run({ m, args }) {
    const target = angka(args[0]), tahun = angka(args[1]);
    const r = Number.isFinite(angka(args[2])) ? angka(args[2]) / 100 : 0;
    if (!Number.isFinite(target) || !tahun || tahun <= 0) return m.reply(`🎯 Pakai: *${P()}targetdana 50000000 5 6* (target, tahun, bunga %/tahun)`);
    const bulan = Math.round(tahun * 12);
    const rb = r / 12;
    const setoran = rb > 0 ? target * rb / (Math.pow(1 + rb, bulan) - 1) : target / bulan;
    return m.reply(`🎯 *RENCANA DANA*\n────────────────────\n` +
      `🏁 Target: ${uang(target)} dalam ${bulat(tahun, 1)} tahun (${bulan} bulan)\n📈 Bunga: ${bulat(r * 100, 2)}%/tahun\n\n` +
      `💸 Setoran per bulan: *${uang(setoran)}*\n📅 Per hari: ${uang(setoran / 30)}\n\n` +
      `${r > 0 ? `💡 Tanpa bunga kamu perlu ${uang(target / bulan)}/bulan — bunga menghemat ${uang(target / bulan - setoran)}/bulan.` : '💡 Tanpa bunga (tabungan biasa).'}`);
  }
};

commands.bagihasil = {
  name: 'bagihasil', category: 'ekonomi',
  desc: '🤝 Bagi hasil usaha sesuai modal', usage: `${P()}bagihasil <laba> <modal1,modal2,...>`,
  alias: ['bagimodal', 'bagilaba'],
  async run({ m, args }) {
    const laba = angka(args[0]);
    const modal = String(args[1] || '').split(/[,;|]/).map(x => angka(x)).filter(n => Number.isFinite(n) && n > 0);
    if (!Number.isFinite(laba) || modal.length < 2) return m.reply(`🤝 Pakai: *${P()}bagihasil 3000000 2000000,1000000,1000000*`);
    const total = modal.reduce((a, b) => a + b, 0);
    return m.reply(`🤝 *BAGI HASIL*\n────────────────────\n💵 Laba: ${uang(laba)}\n🏦 Total modal: ${uang(total)}\n\n` +
      modal.map((md, i) => `${i + 1}. Modal ${uang(md)} (${bulat(md / total * 100, 1)}%) → *${uang(laba * md / total)}*`).join('\n') +
      `\n\n_Adil secara proporsi modal. Kesepakatan usaha bisa berbeda._`);
  }
};

commands.uangjajan = {
  name: 'uangjajan', category: 'ekonomi',
  desc: '🍬 Jatah jajan harian dari uang bulanan', usage: `${P()}uangjajan <uang bulanan> [hari]`,
  alias: ['jatahharian', 'jajanharian'],
  async run({ m, args }) {
    const n = angka(args[0]);
    const hari = Math.min(31, Math.max(1, parseInt(args[1] || '30', 10) || 30));
    if (!Number.isFinite(n)) return m.reply(`🍬 Pakai: *${P()}uangjajan 1500000 30*`);
    return m.reply(`🍬 *JATAH HARIAN*\n────────────────────\n💵 Uang bulanan: ${uang(n)}\n📅 Dibagi ${hari} hari\n\n` +
      `✅ Jajan per hari: *${uang(n / hari)}*\n🗓️ Per minggu: ${uang(n / hari * 7)}\n` +
      `🐷 Sisihkan 20% dulu: ${uang(n * 0.2)} → sisa harian ${uang(n * 0.8 / hari)}`);
  }
};

commands.dompetku = {
  name: 'dompetku', category: 'ekonomi',
  desc: '👛 Rekap catatan .uang (masuk/keluar), bukan .dompet saldo', usage: `${P()}dompetku`,
  alias: ['ringkasdompet', 'saldoku'],
  async run({ m }) {
    const u = db.user(m.sender);
    const buku = Array.isArray(u.buku) ? u.buku : [];
    if (!buku.length) return m.reply(`👛 Belum ada catatan uang.\nMulai: *${P()}uang keluar 25000 makan*\n\n_Kalau maksudmu saldo dompet riil (top up/angpao), pakai *${P()}dompet*._`);
    const bulan = new Date().getMonth();
    const bulanIni = buku.filter(b => new Date(b.waktu).getMonth() === bulan);
    const masuk = bulanIni.filter(b => b.jenis === 'masuk').reduce((a, b) => a + b.jumlah, 0);
    const keluar = bulanIni.filter(b => b.jenis === 'keluar').reduce((a, b) => a + b.jumlah, 0);
    const saldo = buku.reduce((a, b) => a + (b.jenis === 'masuk' ? b.jumlah : -b.jumlah), 0);
    return m.reply(`👛 *DOMPETKU*\n────────────────────\n💳 Saldo catatan: *${uang(saldo)}*\n\n` +
      `📅 Bulan ini (${bulanNama[bulan]}):\n➕ Masuk ${uang(masuk)}\n➖ Keluar ${uang(keluar)}\n📊 Selisih ${uang(masuk - keluar)}\n\n` +
      `🧾 ${buku.length} catatan · rata-rata keluar ${uang(keluar / Math.max(1, bulanIni.filter(b => b.jenis === 'keluar').length))}/transaksi\n` +
      `\n_Rekap dari *${P()}uang*. Saldo dompet riil: *${P()}dompet*._`);
  }
};

commands.cicilanku = {
  name: 'cicilanku', category: 'ekonomi',
  desc: '🏦 Simpan daftar cicilan + total per bulan', usage: `${P()}cicilanku tambah <nama> <pokok> <bunga%> <bulan> | list | hapus <no>`,
  alias: ['daftarcicilan', 'cicilanku2'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.cicilan = Array.isArray(u.cicilan) ? u.cicilan : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'tambah' || sub === 'add') {
      const nama = String(args[1] || '').slice(0, 24);
      const pokok = angka(args[2]), bunga = angka(args[3]), bulan = parseInt(args[4], 10);
      if (!nama || !Number.isFinite(pokok) || !Number.isFinite(bunga) || !bulan) {
        return m.reply(`🏦 Pakai: *${P()}cicilanku tambah motor 12000000 6 24*`);
      }
      const total = pokok + pokok * bunga / 100 * (bulan / 12);
      u.cicilan.push({ nama, pokok, bunga, bulan, perBulan: total / bulan, waktu: Date.now() });
      db.save();
      return m.reply(`🏦 *CICILAN DITAMBAH*\n\n🏍️ ${nama}\n💵 ${uang(pokok)} · ${bunga}% · ${bulan} bln\n➗ Per bulan: *${uang(total / bulan)}*`);
    }
    if (sub === 'hapus') {
      const i = parseInt(args[1], 10) - 1;
      if (!u.cicilan[i]) return m.reply('⚠️ Nomor tidak ada.');
      u.cicilan.splice(i, 1); db.save();
      return m.reply('🗑️ Cicilan dihapus dari daftar.');
    }
    if (!u.cicilan.length) return m.reply(`🏦 Belum ada cicilan.\nTambah: *${P()}cicilanku tambah motor 12000000 6 24*`);
    const totalBulan = u.cicilan.reduce((a, b) => a + b.perBulan, 0);
    return m.reply(`🏦 *DAFTAR CICILAN* (${u.cicilan.length})\n────────────────────\n` +
      u.cicilan.map((c, i) => `${i + 1}. ${c.nama} — ${uang(c.perBulan)}/bln (${c.bulan}×)`).join('\n') +
      `\n\n💸 Total per bulan: *${uang(totalBulan)}*\n📅 Per tahun: ${uang(totalBulan * 12)}`);
  }
};

commands.belanjaku = {
  name: 'belanjaku', category: 'ekonomi',
  desc: '🛒 Daftar belanja + centang yang sudah dibeli', usage: `${P()}belanjaku tambah <barang> <harga> | beli <no> | list | bersih`,
  alias: ['daftarbelanjaku', 'listbelanja'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.belanja = Array.isArray(u.belanja) ? u.belanja : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'tambah' || sub === 'add') {
      const nama = args.slice(1, -1).join(' ') || args[1];
      const harga = angka(args[args.length - 1]);
      if (!nama || !Number.isFinite(harga)) return m.reply(`🛒 Pakai: *${P()}belanjaku tambah beras 5kg 65000*`);
      u.belanja.push({ nama: String(nama).slice(0, 40), harga, beli: false });
      db.save();
      return m.reply(`🛒 *DITAMBAH* — ${nama} ${uang(harga)}\nTotal daftar: *${uang(u.belanja.filter(b => !b.beli).reduce((a, b) => a + b.harga, 0))}*`);
    }
    if (sub === 'beli' || sub === 'centang') {
      const i = parseInt(args[1], 10) - 1;
      if (!u.belanja[i]) return m.reply('⚠️ Nomor tidak ada.');
      u.belanja[i].beli = !u.belanja[i].beli; db.save();
      return m.reply(`${u.belanja[i].beli ? '✅' : '⬜'} ${u.belanja[i].nama} — ${uang(u.belanja[i].harga)}`);
    }
    if (sub === 'bersih' || sub === 'reset') {
      const n = u.belanja.length; u.belanja = []; db.save();
      return m.reply(`🧹 Daftar belanja dibersihkan (${n} barang).`);
    }
    if (!u.belanja.length) return m.reply(`🛒 Belum ada daftar belanja.\nTambah: *${P()}belanjaku tambah beras 65000*`);
    const belum = u.belanja.filter(b => !b.beli);
    return m.reply(`🛒 *DAFTAR BELANJA*\n────────────────────\n` +
      u.belanja.map((b, i) => `${b.beli ? '☑️' : '⬜'} ${i + 1}. ${b.nama} — ${uang(b.harga)}`).join('\n') +
      `\n\n💰 Sisa belum dibeli: *${uang(belum.reduce((a, b) => a + b.harga, 0))}* (${belum.length} barang)`);
  }
};

/* ============================== C. KESEHATAN ============================= */
commands.protein = {
  name: 'protein', category: 'info',
  desc: '🥩 Kebutuhan protein harian dari berat badan', usage: `${P()}protein <berat kg> [aktif|atlet|diet]`,
  alias: ['kebutuhanprotein', 'proteinmu'],
  async run({ m, args }) {
    const bb = angka(args[0]);
    const mode = String(args[1] || 'aktif').toLowerCase();
    if (!Number.isFinite(bb) || bb <= 0) return m.reply(`🥩 Pakai: *${P()}protein 65 aktif*`);
    const kisaran = { mager: [0.8, 1.0], aktif: [1.2, 1.6], atlet: [1.6, 2.2], diet: [1.6, 2.0] }[mode] || [1.2, 1.6];
    return m.reply(`🥩 *KEBUTUHAN PROTEIN*\n────────────────────\n⚖️ Berat: ${bb} kg · gaya: ${mode}\n\n` +
      `🎯 Target: *${bulat(bb * kisaran[0], 0)}–${bulat(bb * kisaran[1], 0)} gram/hari*\n\n` +
      `💡 Setara:\n• ${Math.ceil(bb * kisaran[0] / 6)}–${Math.ceil(bb * kisaran[1] / 6)} butir telur\n` +
      `• ${Math.ceil(bb * kisaran[0] / 20)}–${Math.ceil(bb * kisaran[1] / 20)} potong ayam 100 g\n` +
      `• ${Math.ceil(bb * kisaran[0] / 8)}–${Math.ceil(bb * kisaran[1] / 8)} gelas susu\n\n_Untuk fungsi tubuh, bukan saran medis._`);
  }
};

commands.lemak = {
  name: 'lemak', category: 'info',
  desc: '🧈 Batas lemak harian dari kebutuhan kalori', usage: `${P()}lemak <kalori harian>`,
  alias: ['kebutuhanlemak', 'lemakharian'],
  async run({ m, args }) {
    const kal = angka(args[0]);
    if (!Number.isFinite(kal)) return m.reply(`🧈 Pakai: *${P()}lemak 2000*\n(lihat kebutuhan kalori: *${P()}kalori 60 170 25 L*)`);
    return m.reply(`🧈 *BATAS LEMAK HARIAN*\n────────────────────\n🔥 Kalori: ${kal} kkal\n\n` +
      `✅ Ideal 20–35%: *${bulat(kal * 0.2 / 9, 0)}–${bulat(kal * 0.35 / 9, 0)} gram*\n` +
      `⚠️ Batas lemak jenuh <10%: ${bulat(kal * 0.1 / 9, 0)} gram\n` +
      `🚫 Hindari lemak trans (0 gram).\n\n_1 gram lemak = 9 kkal._`);
  }
};

commands.serat = {
  name: 'serat', category: 'info',
  desc: '🥬 Kebutuhan serat harian', usage: `${P()}serat <kalori> [L/P]`,
  alias: ['kebuthanserat', 'seratharian'],
  async run({ m, args }) {
    const kal = angka(args[0]);
    if (!Number.isFinite(kal)) return m.reply(`🥬 Pakai: *${P()}serat 2000 L*`);
    const pria = !/^p/i.test(args[1] || 'L');
    const dasar = kal / 1000 * 14;
    const anjuran = pria ? 38 : 25;
    return m.reply(`🥬 *KEBUTUHAN SERAT*\n────────────────────\n🔥 Kalori: ${kal} kkal\n\n` +
      `📐 Rumus (14 g/1000 kkal): *${bulat(dasar, 0)} gram*\n` +
      `🎯 Anjuran ${pria ? 'pria' : 'wanita'}: *${anjuran} gram/hari* → pakai yang lebih tinggi: *${Math.max(bulat(dasar, 0), anjuran)} gram*\n\n` +
      `💡 Setara: ${Math.ceil(anjuran / 4)} porsi buah + ${Math.ceil(anjuran / 6)} porsi sayur.`);
  }
};

commands.kafein = {
  name: 'kafein', category: 'info',
  desc: '☕ Batas kafein harian & setara gelas kopi', usage: `${P()}kafein <berat kg>`,
  alias: ['bataskafein', 'kafeinku'],
  async run({ m, args }) {
    const bb = angka(args[0]);
    if (!Number.isFinite(bb) || bb <= 0) return m.reply(`☕ Pakai: *${P()}kafein 65*`);
    const batas = Math.min(400, bb * 6);
    return m.reply(`☕ *BATAS KAFEIN HARIAN*\n────────────────────\n⚖️ Berat: ${bb} kg\n\n` +
      `✅ Aman: *≤ ${Math.round(batas)} mg/hari* (± ${Math.floor(batas / 95)} gelas kopi tubruk 95 mg)\n` +
      `⚠️ Jangan lewat dari 400 mg/hari.\n\n` +
      `📊 Kandungan umum:\n• Kopi tubruk 200 ml — ±95 mg\n• Espresso 30 ml — ±63 mg\n• Teh hitam — ±47 mg\n• Cola 330 ml — ±34 mg\n• Cokelat hitam 30 g — ±24 mg\n\n` +
      `🕐 Kafein bertahan ±5 jam — hindari 6 jam sebelum tidur.`);
  }
};

commands.detakjantung = {
  name: 'detakjantung', category: 'info',
  desc: '❤️ Zona detak jantung latihan dari umur', usage: `${P()}detakjantung <umur>`,
  alias: ['zonadetak', 'heartrate'],
  async run({ m, args }) {
    const umur = parseInt(args[0], 10);
    if (!umur || umur < 5 || umur > 110) return m.reply(`❤️ Pakai: *${P()}detakjantung 25*`);
    const maks = 220 - umur;
    const zona = [
      ['Zona 1 pemanasan', 0.5, 0.6],
      ['Zona 2 pembakaran lemak', 0.6, 0.7],
      ['Zona 3 aerobik', 0.7, 0.8],
      ['Zona 4 anaerobik', 0.8, 0.9],
      ['Zona 5 maksimal', 0.9, 1.0]
    ];
    return m.reply(`❤️ *ZONA DETAK JANTUNG*\n────────────────────\n👤 Umur: ${umur} · Detak maks: *${maks} bpm*\n\n` +
      zona.map(([n, a, b]) => `• ${n}: ${Math.round(maks * a)}–${Math.round(maks * b)} bpm`).join('\n') +
      `\n\n💡 Latihan umum: 60–80% (zona 2–3) selama 30 menit.`);
  }
};

commands.langkah = {
  name: 'langkah', category: 'info',
  desc: '👟 Target langkah & kalori terbakar', usage: `${P()}langkah <berat kg> [langkah]`,
  alias: ['targetlangkah', 'jalankaki'],
  async run({ m, args }) {
    const bb = angka(args[0]);
    const langkah = parseInt(args[1] || '10000', 10) || 10000;
    if (!Number.isFinite(bb) || bb <= 0) return m.reply(`👟 Pakai: *${P()}langkah 65 10000*`);
    const km = bulat(langkah * 0.00075, 2);            // ±75 cm per langkah
    const kalori = Math.round(bb * km * 0.9);           // ±0,9 kkal/kg/km
    return m.reply(`👟 *TARGET LANGKAH*\n────────────────────\n⚖️ Berat: ${bb} kg\n🚶 Langkah: ${langkah.toLocaleString('id-ID')}\n\n` +
      `📏 Jarak: *${km} km*\n🔥 Kalori: *±${kalori} kkal*\n⏱️ Durasi: ±${Math.round(langkah / 100)} menit jalan santai\n\n` +
      `🎯 Untuk turun 0,5 kg/pekan: tambah ±${Math.round(500 / (kalori || 1) * 3)} ribu langkah/pekan dari sekarang.`);
  }
};

commands.napas = {
  name: 'napas', category: 'info',
  desc: '🧘 Panduan pernapasan 4-7-8 (tenang cepat)', usage: `${P()}napas [putaran]`,
  alias: ['pernapasan', 'napastenang'],
  async run({ m, args }) {
    const putaran = Math.min(10, Math.max(1, parseInt(args[0] || '4', 10) || 4));
    const total = putaran * 19;
    return m.reply(`🧘 *PERNAPASAN 4-7-8*\n────────────────────\n${putaran} putaran · ±${total} detik\n\n` +
      `Ulangi tiap putaran:\n1️⃣ Tarik napas lewat hidung — *4 detik*\n2️⃣ Tahan — *7 detik*\n3️⃣ Buang lewat mulut — *8 detik*\n\n` +
      `Mulai sekarang. Duduk tegak, bahu rileks, pandangan lembut.\n⏱️ Selesai dalam ±${total} detik.`);
  }
};

commands.stretching = {
  name: 'stretching', category: 'info',
  desc: '🤸 Rutinitas peregangan 5 menit di meja', usage: `${P()}stretching`,
  alias: ['peregangan', 'stretch'],
  async run({ m }) {
    return m.reply(`🤸 *PEREGANGAN 5 MENIT (di meja)*\n────────────────────\n` +
      `1. Leher — miringkan kanan/kiri, tahan 20 detik tiap sisi\n` +
      `2. Bahu — putar ke belakang 10×, ke depan 10×\n` +
      `3. Dada — genggam tangan di belakang, tarik 30 detik\n` +
      `4. Punggung — tekuk ke depan, gantung 30 detik\n` +
      `5. Pergelangan — putar + tarik jari ke belakang 20 detik\n` +
      `6. Kaki — berdiri, naikkan tumit 15× (pompa darah)\n\n` +
      `⏱️ Total ±5 menit · 🔁 ideal tiap 2 jam duduk\n💡 Bernapas lambat, jangan menahan napas.`);
  }
};

commands.ukur = {
  name: 'ukur', category: 'info',
  desc: '📏 Catat berat & lingkar perut + progres', usage: `${P()}ukur <berat kg> [lingkar cm]`,
  alias: ['catatberat', 'progresberat'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.ukur = Array.isArray(u.ukur) ? u.ukur : [];
    const bb = angka(args[0]);
    const lingkar = angka(args[1]);
    if (!Number.isFinite(bb)) {
      if (!u.ukur.length) return m.reply(`📏 Belum ada catatan.\nCatat: *${P()}ukur 65 85* (berat kg, lingkar perut cm)`);
      const awal = u.ukur[0], akhir = u.ukur[u.ukur.length - 1];
      const turun = awal.berat - akhir.berat;
      return m.reply(`📏 *RIWAYAT UKUR* (${u.ukur.length})\n────────────────────\n` +
        u.ukur.slice(-7).map((x, i) => `${i + 1}. ${new Date(x.waktu).toLocaleDateString('id-ID')} — ${x.berat} kg${x.lingkar ? ` · ${x.lingkar} cm` : ''}`).join('\n') +
        `\n\n📊 Perubahan total: *${turun > 0 ? '−' + bulat(turun, 1) : turun < 0 ? '+' + bulat(-turun, 1) : '0'} kg*\n` +
        `🎯 ${turun > 0 ? 'Turun berat — bagus, lanjutkan!' : turun < 0 ? 'Berat naik — cek pola makan.' : 'Stabil.'}`);
    }
    u.ukur.push({ berat: bb, lingkar: Number.isFinite(lingkar) ? lingkar : null, waktu: Date.now() });
    if (u.ukur.length > 60) u.ukur = u.ukur.slice(-60);
    db.save();
    const sebelum = u.ukur.length > 1 ? u.ukur[u.ukur.length - 2] : null;
    const delta = sebelum ? bb - sebelum.berat : 0;
    return m.reply(`📏 *TERCATAT*\n\n⚖️ ${bb} kg${Number.isFinite(lingkar) ? ` · lingkar ${lingkar} cm` : ''}\n` +
      (sebelum ? `📊 ${delta === 0 ? 'Sama dengan catatan lalu' : delta > 0 ? `Naik ${bulat(delta, 1)} kg` : `Turun ${bulat(-delta, 1)} kg`}\n` : '') +
      `\nLihat riwayat: *${P()}ukur*`);
  }
};

/* =============================== D. HITUNG =============================== */
commands.statistika = {
  name: 'statistika', category: 'tools',
  desc: '📈 Mean, median, modus, simpangan dari daftar angka', usage: `${P()}statistika 5 7 7 9 12`,
  alias: ['statistik', 'meanmedian'],
  async run({ m, args }) {
    const d = args.map(angka).filter(n => Number.isFinite(n));
    if (d.length < 2) return m.reply(`📈 Pakai: *${P()}statistika 5 7 7 9 12*`);
    const urut = [...d].sort((a, b) => a - b);
    const n = d.length;
    const mean = d.reduce((a, b) => a + b, 0) / n;
    const median = n % 2 ? urut[(n - 1) / 2] : (urut[n / 2 - 1] + urut[n / 2]) / 2;
    const freq = {};
    d.forEach(x => { freq[x] = (freq[x] || 0) + 1; });
    const maxF = Math.max(...Object.values(freq));
    const modus = maxF > 1 ? Object.keys(freq).filter(k => freq[k] === maxF).join(', ') : 'tidak ada';
    const sd = Math.sqrt(d.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / n);
    return m.reply(`📈 *STATISTIKA* (${n} data)\n────────────────────\n` +
      `📊 Mean (rata-rata): *${bulat(mean, 2)}*\n` +
      `🎯 Median: *${bulat(median, 2)}*\n` +
      `🔁 Modus: ${modus}\n` +
      `📉 Min ${urut[0]} · 📈 Maks ${urut[n - 1]} · Rentang ${bulat(urut[n - 1] - urut[0], 2)}\n` +
      `📐 Simpangan baku: ${bulat(sd, 2)}\n` +
      `🧮 Jumlah: ${bulat(d.reduce((a, b) => a + b, 0), 2)}`);
  }
};

commands.peluang = {
  name: 'peluang', category: 'tools',
  desc: '🎲 Kombinasi & permutasi (nCr / nPr)', usage: `${P()}peluang <kombinasi|permutasi> <n> <r>`,
  alias: ['kombinasi', 'permutasi'],
  async run({ m, args }) {
    const jenis = String(args[0] || '').toLowerCase();
    const n = parseInt(args[1], 10), r = parseInt(args[2], 10);
    if (!/^[kp]/i.test(jenis) || !n || !r || r > n || n > 170) {
      return m.reply(`🎲 Pakai:\n• *${P()}peluang k 5 2* (kombinasi)\n• *${P()}peluang p 5 2* (permutasi)`);
    }
    const fakt = (x) => { let h = 1n; for (let i = 2n; i <= BigInt(x); i++) h *= i; return h; };
    let hasil;
    if (/^k/i.test(jenis)) hasil = fakt(n) / (fakt(r) * fakt(n - r));
    else hasil = fakt(n) / fakt(n - r);
    const cara = /^k/i.test(jenis)
      ? `C(${n},${r}) = ${n}! / (${r}! × ${n - r}!)`
      : `P(${n},${r}) = ${n}! / ${n - r}!`;
    return m.reply(`🎲 *${/^k/i.test(jenis) ? 'KOMBINASI' : 'PERMUTASI'}*\n────────────────────\n${cara}\n\n` +
      `✅ Hasil: *${hasil.toString()}* cara\n\n` +
      `_Kombinasi: urutan tidak penting. Permutasi: urutan penting._`);
  }
};

commands.pecahan = {
  name: 'pecahan', category: 'tools',
  desc: '➗ Operasi pecahan (hasil disederhanakan)', usage: `${P()}pecahan 1/2 + 1/3`,
  alias: ['hitungpecahan', 'fraction'],
  async run({ m, args }) {
    const teks = args.join(' ');
    const m2 = teks.match(/^(-?\d+)\s*\/\s*(\d+)\s*([+\-*/x×:])\s*(-?\d+)\s*\/\s*(\d+)$/);
    if (!m2) return m.reply(`➗ Pakai: *${P()}pecahan 1/2 + 1/3*\nOperasi: + − * /`);
    let [a, b] = [Number(m2[1]), Number(m2[2])];
    let [c, d] = [Number(m2[4]), Number(m2[5])];
    const op = m2[3];
    if (!b || !d) return m.reply('➗ Penyebut tidak boleh 0.');
    const gcd = (x, y) => { x = Math.abs(x); y = Math.abs(y); while (y) [x, y] = [y, x % y]; return x || 1; };
    let p, q;
    if (op === '+') { p = a * d + c * b; q = b * d; }
    else if (op === '-') { p = a * d - c * b; q = b * d; }
    else if (op === '*' || op === 'x' || op === '×') { p = a * c; q = b * d; }
    else { if (c === 0) return m.reply('➗ Tidak bisa dibagi pecahan bernilai 0.'); p = a * d; q = b * c; }
    if (q < 0) { p = -p; q = -q; }
    const g = gcd(p, q);
    const sp = p / g, sq = q / g;
    return m.reply(`➗ *OPERASI PECAHAN*\n────────────────────\n${a}/${b} ${op} ${c}/${d}\n\n` +
      `✅ Hasil: *${sp}/${sq}*` + (Math.abs(sp) >= sq && sq !== 1 ? ` = ${bulat(sp / sq, 3)}` : '') +
      `\n📐 Desimal: ${bulat(p / q, 4)}\n` + (g > 1 ? `✂️ Disederhanakan dengan FPB ${g}` : ''));
  }
};

commands.fpbkpk = {
  name: 'fpbkpk', category: 'tools',
  desc: '🔢 FPB & KPK dari beberapa angka', usage: `${P()}fpbkpk 12 18 24`,
  alias: ['kpkfpb', 'fpbkpk2'],
  async run({ m, args }) {
    const d = args.map(x => parseInt(x, 10)).filter(n => Number.isFinite(n) && n > 0);
    if (d.length < 2) return m.reply(`🔢 Pakai: *${P()}fpbkpk 12 18*`);
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const fpb = d.reduce((a, b) => gcd(a, b));
    const kpk = d.reduce((a, b) => (a * b) / gcd(a, b));
    return m.reply(`🔢 *FPB & KPK*\n────────────────────\n🔢 Angka: ${d.join(', ')}\n\n` +
      `➗ FPB: *${fpb}*\n✖️ KPK: *${kpk}*\n\n` +
      `_FPB = pembagi terbesar bersama · KPK = kelipatan terkecil bersama._`);
  }
};

commands.skala = {
  name: 'skala', category: 'tools',
  desc: '🗺️ Hitung jarak nyata dari skala peta', usage: `${P()}skala <cm di peta> <skala, mis. 100000>`,
  alias: ['skalapeta', 'jarakpeta'],
  async run({ m, args }) {
    const cm = angka(args[0]), skala = angka(String(args[1] || '').replace(/^1\s*:\s*/, ''));
    if (!Number.isFinite(cm) || !Number.isFinite(skala)) return m.reply(`🗺️ Pakai: *${P()}skala 5 100000*\n(5 cm di peta skala 1:100.000)`);
    const nyataCm = cm * skala;
    return m.reply(`🗺️ *HITUNG SKALA 1:${skala.toLocaleString('id-ID')}*\n────────────────────\n` +
      `📏 Di peta: ${cm} cm\n🌍 Jarak nyata: *${bulat(nyataCm / 100000, 3)} km* (${bulat(nyataCm / 100, 1)} m)\n\n` +
      `💡 Balik: 1 cm di peta = ${bulat(skala / 100000, 3)} km di dunia nyata.`);
  }
};

commands.luas = {
  name: 'luas', category: 'tools',
  desc: '📐 Luas bangun datar & keliling', usage: `${P()}luas <persegi|pp|segitiga|lingkaran|trapesium> <angka...>`,
  alias: ['hitungluas', 'luasbangun'],
  async run({ m, args }) {
    const jenis = String(args[0] || '').toLowerCase();
    const a = angka(args[1]), b = angka(args[2]), c = angka(args[3]);
    const phi = Math.PI;
    let out = null;
    if (/^persegi$/.test(jenis) && Number.isFinite(a)) out = `Luas: ${bulat(a * a, 2)} · Keliling: ${bulat(4 * a, 2)}`;
    else if (/^(pp|persegipanjang|persegi panjang)$/.test(jenis) && Number.isFinite(a) && Number.isFinite(b)) out = `Luas: ${bulat(a * b, 2)} · Keliling: ${bulat(2 * (a + b), 2)}`;
    else if (/^segitiga$/.test(jenis) && Number.isFinite(a) && Number.isFinite(b)) out = `Luas: ${bulat(a * b / 2, 2)} (alas × tinggi / 2)`;
    else if (/^lingkaran$/.test(jenis) && Number.isFinite(a)) out = `Luas: ${bulat(phi * a * a, 2)} · Keliling: ${bulat(2 * phi * a, 2)}`;
    else if (/^trapesium$/.test(jenis) && Number.isFinite(a) && Number.isFinite(b) && Number.isFinite(c)) out = `Luas: ${bulat((a + b) / 2 * c, 2)} ((a+b)/2 × tinggi)`;
    if (!out) {
      return m.reply(`📐 *LUAS BANGUN*\n\n• *${P()}luas persegi 4*\n• *${P()}luas pp 5 3* (persegi panjang)\n• *${P()}luas segitiga 6 4*\n• *${P()}luas lingkaran 7*\n• *${P()}luas trapesium 4 6 5*`);
    }
    return m.reply(`📐 *${jenis.toUpperCase()}*\n────────────────────\n${out}\n\n_φ = ${bulat(phi, 5)}_`);
  }
};

commands.kecepatan = {
  name: 'kecepatan', category: 'tools',
  desc: '🚀 Hitung kecepatan / jarak / waktu', usage: `${P()}kecepatan <jarak km> <waktu jam>`,
  alias: ['hitungkecepatan', 'kecepatan2'],
  async run({ m, args }) {
    const jarak = angka(args[0]), waktu = angka(args[1]);
    if (!Number.isFinite(jarak) || !Number.isFinite(waktu) || waktu <= 0) {
      return m.reply(`🚀 Pakai: *${P()}kecepatan 120 2*\n(jarak km, waktu jam → km/jam)`);
    }
    const kmh = jarak / waktu;
    return m.reply(`🚀 *HITUNG KECEPATAN*\n────────────────────\n` +
      `📏 Jarak: ${jarak} km · ⏱️ Waktu: ${waktu} jam\n\n` +
      `✅ Kecepatan: *${bulat(kmh, 2)} km/jam*\n↔️ ${bulat(kmh / 3.6, 2)} m/s\n` +
      `⏳ Per km: ${bulat(60 / kmh, 2)} menit\n\n_km/jam ÷ 3,6 = m/s_`);
  }
};

commands.ukurandata = {
  name: 'ukurandata', category: 'tools',
  desc: '💾 Konversi ukuran data (B→TB)', usage: `${P()}ukurandata <jumlah> <dari> <ke>`,
  alias: ['sizedata', 'konversidata'],
  async run({ m, args }) {
    const tabel = { b: 1, kb: 1024, mb: 1048576, gb: 1073741824, tb: 1099511627776 };
    const n = angka(args[0]);
    const dari = String(args[1] || '').toLowerCase(), ke = String(args[2] || '').toLowerCase();
    if (!Number.isFinite(n) || !tabel[dari] || !tabel[ke]) {
      return m.reply(`💾 Pakai: *${P()}ukurandata 5 gb mb*\nSatuan: b, kb, mb, gb, tb (basis 1024)`);
    }
    const hasil = n * tabel[dari] / tabel[ke];
    const bit = n * tabel[dari] * 8;
    return m.reply(`💾 *KONVERSI DATA*\n────────────────────\n${n} ${dari.toUpperCase()} = *${bulat(hasil, 4)} ${ke.toUpperCase()}*\n\n` +
      `🔢 ${n * tabel[dari]} byte · ${bit.toLocaleString('id-ID')} bit\n` +
      `⏱️ Unduh di 10 Mbps: ±${bulat(n * tabel[dari] * 8 / 1e7 / 60, 2)} menit`);
  }
};

commands.suhu = {
  name: 'suhu', category: 'tools',
  desc: '🌡️ Konversi suhu C/F/K/R', usage: `${P()}suhu <angka> <c|f|k|r> <c|f|k|r>`,
  alias: ['konversisuhu', 'temperatur'],
  async run({ m, args }) {
    const n = angka(args[0]);
    const dari = String(args[1] || '').toLowerCase(), ke = String(args[2] || '').toLowerCase();
    const sah = ['c', 'f', 'k', 'r'];
    if (!Number.isFinite(n) || !sah.includes(dari) || !sah.includes(ke)) {
      return m.reply(`🌡️ Pakai: *${P()}suhu 30 c f*\nSatuan: c (Celsius), f (Fahrenheit), k (Kelvin), r (Reamur)`);
    }
    const c = dari === 'f' ? (n - 32) * 5 / 9 : dari === 'k' ? n - 273.15 : dari === 'r' ? n * 5 / 4 : n;
    const hasil = ke === 'f' ? c * 9 / 5 + 32 : ke === 'k' ? c + 273.15 : ke === 'r' ? c * 4 / 5 : c;
    const ket = c >= 100 ? '🌋 mendidih' : c <= 0 ? '🧊 membeku' : c >= 35 ? '🥵 sangat panas' : c >= 30 ? '☀️ panas' : c >= 20 ? '🙂 nyaman' : '❄️ dingin';
    return m.reply(`🌡️ *KONVERSI SUHU*\n\n${n}° ${dari.toUpperCase()} = *${bulat(hasil, 2)}° ${ke.toUpperCase()}*\n\n${ket} (${bulat(c, 1)}°C)`);
  }
};

commands.urutkan = {
  name: 'urutkan', category: 'tools',
  desc: '🔀 Urutkan angka/teks naik/turun', usage: `${P()}urutkan <angka...> | desc`,
  alias: ['sortir', 'urut'],
  async run({ m, args }) {
    const turun = /^(desc|turun|d)$/i.test(args[args.length - 1] || '');
    const isi = (turun ? args.slice(0, -1) : args).filter(x => String(x).trim());
    if (isi.length < 2) return m.reply(`🔀 Pakai: *${P()}urutkan 9 3 1 7* atau *${P()}urutkan 9 3 1 7 desc*`);
    const semuaAngka = isi.every(x => Number.isFinite(angka(x)));
    const hasil = semuaAngka
      ? isi.map(angka).sort((a, b) => (turun ? b - a : a - b))
      : [...isi].sort((a, b) => (turun ? b.localeCompare(a) : a.localeCompare(b)));
    return m.reply(`🔀 *HASIL URUT ${turun ? 'TURUN' : 'NAIK'}* (${semuaAngka ? 'angka' : 'teks'})\n\n` +
      `${hasil.join(' · ')}\n\n🔢 ${hasil.length} item · min ${hasil[0]} · maks ${hasil[hasil.length - 1]}`);
  }
};

/* =========================== E. TEKS & DESAIN =========================== */
commands.caesar = {
  name: 'caesar', category: 'tools',
  desc: '🔐 Sandi Caesar (geser huruf)', usage: `${P()}caesar <geser> <teks>`,
  alias: ['sandicaesar', 'caesarcipher'],
  async run({ m, args }) {
    const geser = parseInt(args[0], 10);
    const teks = args.slice(1).join(' ');
    if (!Number.isFinite(geser) || !teks) return m.reply(`🔐 Pakai: *${P()}caesar 3 halo dunia* (geser −25..25)`);
    const g = ((geser % 26) + 26) % 26;
    const hasil = teks.replace(/[a-zA-Z]/g, (c) => {
      const dasar = c <= 'Z' ? 65 : 97;
      return String.fromCharCode((c.charCodeAt(0) - dasar + g) % 26 + dasar);
    });
    return m.reply(`🔐 *SANDI CAESAR* (geser ${geser})\n────────────────────\n📝 Asli: ${teks}\n🔒 Hasil: *${hasil}*\n\n` +
      `💡 Balikkan dengan geser ${-geser}.`);
  }
};

commands.palindrom = {
  name: 'palindrom', category: 'tools',
  desc: '🪞 Cek kata/frasa palindrom', usage: `${P()}palindrom <teks>`,
  alias: ['cekpalindrom', 'palindrome'],
  async run({ m, args }) {
    const asli = args.join(' ');
    if (!asli) return m.reply(`🪞 Pakai: *${P()}palindrom kasur rusak*`);
    const bersih = asli.toLowerCase().replace(/[^a-z0-9]/g, '');
    const balik = [...bersih].reverse().join('');
    const ya = bersih === balik;
    return m.reply(`🪞 *CEK PALINDROM*\n────────────────────\n📝 ${asli}\n🔁 ${balik}\n\n` +
      `${ya ? '✅ *PALINDROM* — dibaca dari dua arah sama.' : '❌ *BUKAN palindrom*.'}\n📏 ${bersih.length} karakter (tanpa spasi/tanda).`);
  }
};

commands.singkat = {
  name: 'singkat', category: 'tools',
  desc: '🔤 Buat akronim dari kalimat panjang', usage: `${P()}singkat <kalimat>`,
  alias: ['akronim', 'singkatan'],
  async run({ m, args }) {
    const teks = args.join(' ');
    if (!teks) return m.reply(`🔤 Pakai: *${P()}singkat rapat kerja tahunan divisi teknologi*`);
    const kata = teks.split(/\s+/).filter(k => k.length > 2 && !/^(di|ke|dari|dan|yang|untuk|pada|dengan|atau|the|of|a|an)$/i.test(k));
    if (!kata.length) return m.reply('🔤 Tidak ada kata bermakna untuk disingkat.');
    const awal = kata.map(k => k[0]).join('').toUpperCase();
    const tiga = kata.length > 3 ? kata.slice(0, 3).map(k => k.slice(0, 2)).join('').toUpperCase() : null;
    return m.reply(`🔤 *AKRONIM*\n────────────────────\n📝 ${teks}\n\n` +
      `🔠 Huruf awal: *${awal}*\n${tiga ? `🔡 Varian 2-huruf: *${tiga}*\n` : ''}` +
      `📊 ${kata.length} kata bermakna dari ${teks.split(/\s+/).length} kata`);
  }
};

commands.hitungspasi = {
  name: 'hitungspasi', category: 'tools',
  desc: '📝 Statistik teks: kata, kalimat, waktu baca', usage: `${P()}hitungspasi <teks>`,
  alias: ['statteks', 'analisateks'],
  async run({ m, args }) {
    const teks = args.join(' ');
    if (!teks) return m.reply(`📝 Pakai: *${P()}hitungspasi <teks panjang>*`);
    const kata = teks.trim().split(/\s+/).filter(Boolean);
    const kalimat = teks.split(/[.!?]+/).filter(s => s.trim()).length;
    const paragraf = teks.split(/\n{2,}/).filter(s => s.trim()).length;
    const spasi = (teks.match(/\s/g) || []).length;
    const menit = kata.length / 200;
    return m.reply(`📝 *STATISTIK TEKS*\n────────────────────\n` +
      `🔡 Karakter: ${teks.length} (${teks.length - spasi} non-spasi)\n` +
      `📝 Kata: *${kata.length}*\n🧩 Paragraf: ${paragraf}\n📄 Kalimat: ${kalimat}\n` +
      `␣ Spasi: ${spasi}\n⏱️ Waktu baca: ±${menit < 1 ? Math.ceil(menit * 60) + ' detik' : bulat(menit, 1) + ' menit'} (200 kata/menit)\n` +
      `📏 Rata-rata kata/kalimat: ${kalimat ? bulat(kata.length / kalimat, 1) : '-'}`);
  }
};

commands.gantikata = {
  name: 'gantikata', category: 'tools',
  desc: '🔁 Ganti kata dalam teks', usage: `${P()}gantikata <teks> | <lama> | <baru>`,
  alias: ['replacetext', 'gantiteks'],
  async run({ m, args }) {
    const bagian = args.join(' ').split('|').map(x => x.trim());
    if (bagian.length < 3 || !bagian[1]) return m.reply(`🔁 Pakai: *${P()}gantikata aku suka kopi | kopi | teh*`);
    const [teks, lama, baru] = bagian;
    const jml = (teks.match(new RegExp(lama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi')) || []).length;
    const hasil = teks.replace(new RegExp(lama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'), baru || '');
    return m.reply(`🔁 *GANTI KATA*\n────────────────────\n📝 Asli: ${teks}\n✂️ Ganti: ${lama} → ${baru || '(dihapus)'}\n\n✅ Hasil:\n${hasil}\n\n🔢 ${jml} penggantian`);
  }
};

commands.gradien = {
  name: 'gradien', category: 'tools',
  desc: '🎨 Buat CSS linear-gradient dari 2 warna', usage: `${P()}gradien <warna1> <warna2> [derajat]`,
  alias: ['cssgradient', 'gradiencss'],
  async run({ m, args }) {
    const sah = (w) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(String(w || ''));
    let [a, b, deg] = args;
    if (!sah(a) || !sah(b)) return m.reply(`🎨 Pakai: *${P()}gradien #ff7a18 #af002d 135*\n(warna hex 3/6 digit, derajat opsional)`);
    const d = parseInt(deg || '135', 10) || 135;
    return m.reply(`🎨 *CSS GRADIENT*\n────────────────────\n\`background: linear-gradient(${d}deg, ${a}, ${b});\`\n\n` +
      `🎯 Arah ${d}° · ${a} → ${b}\n💡 Tambah 3 warna: *${P()}palet ${a}*`);
  }
};

commands.bayangan = {
  name: 'bayangan', category: 'tools',
  desc: '🕶️ Buat CSS box-shadow rapi', usage: `${P()}bayangan <x> <y> <blur> [#warna]`,
  alias: ['cssshadow', 'boxshadow'],
  async run({ m, args }) {
    const x = angka(args[0]), y = angka(args[1]), blur = angka(args[2]);
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(blur)) {
      return m.reply(`🕶️ Pakai: *${P()}bayangan 0 4 12 #00000066*\n(x, y, blur, warna opsional)`);
    }
    let warna = String(args[3] || 'rgba(0,0,0,0.25)');
    if (/^#$/.test(warna) === false && /^#([0-9a-f]{3,8})$/i.test(warna) === false) warna = 'rgba(0,0,0,0.25)';
    return m.reply(`🕶️ *CSS BOX-SHADOW*\n────────────────────\n\`box-shadow: ${x}px ${y}px ${blur}px ${warna};\`\n\n` +
      `📋 Salin ke CSS. Contoh lengkap:\n\`border-radius: 12px; box-shadow: ${x}px ${y}px ${blur}px ${warna};\``);
  }
};

commands.kontras = {
  name: 'kontras', category: 'tools',
  desc: '🔆 Cek kontras teks WCAG (AA/AAA)', usage: `${P()}kontras <warna teks> <warna latar>`,
  alias: ['kontraswarna', 'wcag'],
  async run({ m, args }) {
    const hex = (w) => {
      const s = String(w || '').replace('#', '');
      if (!/^([0-9a-f]{3}|[0-9a-f]{6})$/i.test(s)) return null;
      const full = s.length === 3 ? s.split('').map(c => c + c).join('') : s;
      return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
    };
    const a = hex(args[0]), b = hex(args[1] || 'ffffff');
    if (!a || !b) return m.reply(`🔆 Pakai: *${P()}kontras #333333 #ffffff*`);
    const lum = (rgb) => {
      const c = rgb.map(v => {
        const x = v / 255;
        return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    };
    const l1 = lum(a), l2 = lum(b);
    const rasio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    const aa = rasio >= 4.5, aaa = rasio >= 7;
    return m.reply(`🔆 *KONTRAS WARNA*\n────────────────────\n🎨 Teks ${args[0]} · Latar ${args[1] || '#ffffff'}\n\n` +
      `📊 Rasio: *${bulat(rasio, 2)}:1*\n\n` +
      `WCAG AA (4.5:1) → ${aa ? '✅ lolos' : '❌ gagal'}\n` +
      `WCAG AAA (7:1) → ${aaa ? '✅ lolos' : '❌ gagal'}\n` +
      `Teks besar AA (3:1) → ${rasio >= 3 ? '✅ lolos' : '❌ gagal'}\n\n` +
      `💡 ${aa ? 'Aman dibaca.' : 'Gelapkan teks atau terangkan latar.'}`);
  }
};

/* ========================= F. KEPUTUSAN & GRUP ========================== */
commands.spin = {
  name: 'spin', category: 'fun',
  desc: '🎡 Putar roda untuk memilih opsi', usage: `${P()}spin <opsi1> <opsi2> ...`,
  alias: ['rodaputar', 'spinroda'],
  async run({ m, args }) {
    const opsi = daftarArgs(args);
    if (opsi.length < 2) return m.reply(`🎡 Pakai: *${P()}spin sate bakso nasi goreng* (minimal 2 opsi)`);
    const seed = hashAngka(opsi.join('|') + Date.now());
    const pilih = opsi[seed % opsi.length];
    const sisa = opsi.filter(o => o !== pilih);
    return m.reply(`🎡 *RODA DIPUTAR*\n────────────────────\n` +
      `🔁 ${opsi.length} opsi: ${opsi.join(' · ')}\n\n🎯 Hasil: *${pilih}* 🎉\n` +
      (sisa.length ? `\n_${sisa.length} opsi lain kalah putaran ini._` : ''));
  }
};

commands.tim = {
  name: 'tim', category: 'grup',
  desc: '👥 Bagi nama ke beberapa tim secara adil', usage: `${P()}tim <jumlah tim> <nama1,nama2,...>`,
  alias: ['bagitim', 'kelompokkan'],
  async run({ m, args }) {
    const n = parseInt(args[0], 10);
    const nama = daftarArgs(args, 1);
    if (!n || n < 2 || nama.length < n) {
      return m.reply(`👥 Pakai: *${P()}tim 2 Andi, Budi, Citra, Dodi*`);
    }
    const acak = [...nama].sort((a, b) => hashAngka(a + Date.now()) % 3 - 1.5);
    const tim = Array.from({ length: n }, () => []);
    acak.forEach((x, i) => tim[i % n].push(x));
    return m.reply(`👥 *PEMBAGIAN TIM* (${nama.length} orang, ${n} tim)\n────────────────────\n` +
      tim.map((t, i) => `🟦 Tim ${i + 1} (${t.length}): ${t.join(', ') || '-'}`).join('\n') +
      `\n\n_Urutan diacak supaya tidak selalu orang yang sama satu tim._`);
  }
};

commands.pilihacak = {
  name: 'pilihacak', category: 'fun',
  desc: '🎲 Ambil N nama acak dari daftar', usage: `${P()}pilihacak <jumlah> <nama1,nama2,...>`,
  alias: ['acakpilih', 'pilihrandom'],
  async run({ m, args }) {
    const n = Math.max(1, parseInt(args[0], 10) || 1);
    const nama = daftarArgs(args, 1);
    if (nama.length < 1) return m.reply(`🎲 Pakai: *${P()}pilihacak 2 Andi, Budi, Citra*`);
    const pilih = [...nama].sort(() => Math.random() - 0.5).slice(0, Math.min(n, nama.length));
    return m.reply(`🎲 *PILIHAN ACAK* (${pilih.length} dari ${nama.length})\n────────────────────\n` +
      pilih.map((x, i) => `${i + 1}. *${x}*`).join('\n'));
  }
};

commands.undi = {
  name: 'undi', category: 'grup',
  desc: '🎯 Undi pemenang dari tag atau daftar nama', usage: `${P()}undi @a @b | ${P()}undi Andi, Budi`,
  alias: ['undipemenang', 'kocokpemenang'],
  async run({ m, args }) {
    let peserta = daftarArgs(args);
    if (!peserta.length && Array.isArray(m.mentionedJid) && m.mentionedJid.length) {
      peserta = m.mentionedJid.map(nomorDari);
    }
    if (peserta.length < 2) return m.reply(`🎯 Pakai: *${P()}undi Andi, Budi, Citra* atau tag 2 orang`);
    const pemenang = peserta[Math.floor(Math.random() * peserta.length)];
    return m.reply(`🎯 *UNDIAN* (${peserta.length} peserta)\n────────────────────\n` +
      `👥 ${peserta.join(' · ')}\n\n🏆 Pemenang: *${pemenang}* 🎉`);
  }
};

commands.antrian = {
  name: 'antrian', category: 'grup',
  desc: '🎫 Ambil nomor antrian di grup', usage: `${P()}antrian ambil [keperluan] | lihat | reset`,
  alias: ['nomorantrian', 'queue'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Antrian dipakai di grup.');
    const g = db.group(m.chat);
    g.antrian = Array.isArray(g.antrian) ? g.antrian : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'reset') {
      if (!(m.isAdmin || m.isOwner)) return m.reply('🔒 Hanya admin grup yang bisa mereset antrian.');
      const n = g.antrian.length; g.antrian = []; db.save();
      return m.reply(`🧹 Antrian direset (${n} tiket dibersihkan).`);
    }
    if (sub === 'ambil' || sub === 'daftar' || !args.length) {
      const sudah = g.antrian.find(a => a.jid === nomorDari(m.sender));
      if (sudah) return m.reply(`🎫 Kamu sudah dapat nomor *${sudah.no}* (${sudah.keperluan}).\nLihat: *${P()}antrian lihat*`);
      const no = g.antrian.length + 1;
      const keperluan = args.slice(1).join(' ').slice(0, 40) || 'tanpa keterangan';
      g.antrian.push({ no, jid: nomorDari(m.sender), keperluan, waktu: Date.now() });
      if (g.antrian.length > 50) g.antrian = g.antrian.slice(-50);
      db.save();
      return m.reply(`🎫 *NOMOR ANTRIAN: ${no}*\n\n👤 ${nomorDari(m.sender)}\n📝 ${keperluan}\n⏳ Menunggu giliran · posisi ${no} dari ${g.antrian.length}`);
    }
    if (!g.antrian.length) return m.reply(`🎫 Antrian kosong.\nAmbil: *${P()}antrian ambil urus surat*`);
    return m.reply(`🎫 *DAFTAR ANTRIAN* (${g.antrian.length})\n────────────────────\n` +
      g.antrian.map((a, i) => `${i === 0 ? '👉' : '  '} ${a.no}. ${a.jid} — ${a.keperluan}`).join('\n'));
  }
};

commands.keputusan = {
  name: 'keputusan', category: 'fun',
  desc: '🤔 Bantu putuskan ya/tidak + alasan', usage: `${P()}keputusan <pertanyaan>`,
  alias: ['putuskan', 'yaitidak'],
  async run({ m, args }) {
    const tanya = args.join(' ').trim();
    if (!tanya) return m.reply(`🤔 Pakai: *${P()}keputusan beli hp baru sekarang?*`);
    const seed = hashAngka(tanya.toLowerCase() + new Date().toDateString());
    const ya = seed % 100 >= 45;
    const alasanYa = [
      'Peluangnya lebih besar daripada risikonya.',
      'Kamu sudah mikir cukup lama — hentikan ragu.',
      'Sekali coba lebih baik daripada terus bertanya "kalau saja".',
      'Yang kamu butuhkan cuma langkah pertama.'
    ];
    const alasanTidak = [
      'Waktunya belum tepat — tunda dulu satu pekan.',
      'Cek ulang biaya dan waktunya sebelum bergerak.',
      'Ada pilihan lain yang lebih murah untuk hasil serupa.',
      'Kalau masih ragu, jawabannya biasanya belum.'
    ];
    return m.reply(`🤔 *KEPUTUSAN* — "${tanya.slice(0, 90)}"\n────────────────────\n` +
      `${ya ? '✅ *YA, lanjutkan.*' : '❌ *TIDAK, tunda dulu.*'}\n\n💡 ${ya ? ambil(alasanYa, seed) : ambil(alasanTidak, seed)}\n\n` +
      `_Keputusan final tetap milikmu. Ini pemicu, bukan ramalan._`);
  }
};

commands.papanperingkat = {
  name: 'papanperingkat', category: 'info',
  desc: '📊 Peringkat EXP lengkap dengan level & progres', usage: `${P()}papanperingkat [jumlah]`,
  alias: ['leaderboard', 'peringkat'],
  async run({ m, args }) {
    const n = Math.min(25, Math.max(3, parseInt(args[0] || '10', 10) || 10));
    const users = db.load().users || {};
    const daftar = Object.entries(users)
      .map(([jid, u]) => ({
        jid: nomorDari(jid), exp: Number(u.exp) || 0, level: Number(u.level) || 1,
        premium: !!u.premium, limit: Number(u.limit) || 0
      }))
      .sort((a, b) => (b.level - a.level) || (b.exp - a.exp))
      .slice(0, n);
    const aktif = Object.values(users).filter(u => (Number(u.exp) || 0) > 0).length;
    if (!daftar.length) return m.reply(`📊 Belum ada data peringkat.\nPakai bot dulu supaya EXP terkumpul.`);
    return m.reply(`📊 *PAPAN PERINGKAT* (${daftar.length} teratas dari ${aktif} pemain aktif)\n────────────────────\n` +
      daftar.map((x, i) => `${i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`} ${x.jid} — Lv ${x.level} · ${x.exp.toLocaleString('id-ID')} EXP${x.premium ? ' 💎' : ''}`).join('\n') +
      `\n\n_Urutan: level dulu, lalu EXP._`);
  }
};

/* =============================== G. TEKNIS =============================== */
const WARNA_RESISTOR = {
  hitam: [0, 1], coklat: [1, 10], merah: [2, 100], oranye: [3, 1000], kuning: [4, 10000],
  hijau: [5, 100000], biru: [6, 1000000], ungu: [7, 10000000], abu: [8, null], putih: [9, null],
  emas: [null, 0.1], perak: [null, 0.01]
};
const TOLERANSI = { coklat: 1, merah: 2, emas: 5, perak: 10, abu: 0.05 };

commands.resistor = {
  name: 'resistor', category: 'tools',
  desc: '⚡ Hitung nilai resistor dari kode warna', usage: `${P()}resistor merah merah coklat emas`,
  alias: ['koderesistor', 'resistorwarna'],
  async run({ m, args }) {
    const w = args.map(x => String(x).toLowerCase());
    if (w.length < 3) return m.reply(`⚡ Pakai: *${P()}resistor merah merah coklat emas*\n4 warna: digit1 digit2 pengali [toleransi]`);
    const [w1, w2, w3, w4] = w;
    const d1 = WARNA_RESISTOR[w1], d2 = WARNA_RESISTOR[w2], mul = WARNA_RESISTOR[w3];
    if (!d1 || !d2 || !mul || d1[0] == null || d2[0] == null || mul[1] == null) {
      return m.reply(`⚡ Warna tidak valid. Urutan: ${Object.keys(WARNA_RESISTOR).join(', ')}`);
    }
    const nilai = (d1[0] * 10 + d2[0]) * mul[1];
    const r = (v) => v >= 1e6 ? `${bulat(v / 1e6, 2)} MΩ` : v >= 1e3 ? `${bulat(v / 1e3, 2)} kΩ` : `${bulat(v, 2)} Ω`;
    const tol = TOLERANSI[w4] != null ? TOLERANSI[w4] : 20;
    return m.reply(`⚡ *NILAI RESISTOR*\n────────────────────\n🎨 Warna: ${w.join(' → ')}\n\n` +
      `✅ Nilai: *${r(nilai)}*\n📊 Toleransi: ±${tol}%\n` +
      `➡️ Rentang: ${r(nilai * (1 - tol / 100))} – ${r(nilai * (1 + tol / 100))}\n\n` +
      `_Hitung: (${d1[0]}${d2[0]}) × ${mul[1]}${w4 ? ` · ${w4} = ±${tol}%` : ' · tanpa gelang toleransi = ±20%'}_`);
  }
};

const UNSUR = [
  ['H', 'Hidrogen', 1, 1.008], ['He', 'Helium', 2, 4.003], ['Li', 'Litium', 3, 6.94], ['Be', 'Berilium', 4, 9.012],
  ['B', 'Boron', 5, 10.81], ['C', 'Karbon', 6, 12.011], ['N', 'Nitrogen', 7, 14.007], ['O', 'Oksigen', 8, 15.999],
  ['F', 'Fluor', 9, 18.998], ['Ne', 'Neon', 10, 20.18], ['Na', 'Natrium', 11, 22.99], ['Mg', 'Magnesium', 12, 24.305],
  ['Al', 'Aluminium', 13, 26.982], ['Si', 'Silikon', 14, 28.085], ['P', 'Fosfor', 15, 30.974], ['S', 'Belerang', 16, 32.06],
  ['Cl', 'Klorin', 17, 35.45], ['Ar', 'Argon', 18, 39.948], ['K', 'Kalium', 19, 39.098], ['Ca', 'Kalsium', 20, 40.078],
  ['Fe', 'Besi', 26, 55.845], ['Co', 'Kobalt', 27, 58.933], ['Ni', 'Nikel', 28, 58.693], ['Cu', 'Tembaga', 29, 63.546],
  ['Zn', 'Seng', 30, 65.38], ['Ag', 'Perak', 47, 107.868], ['Sn', 'Timah', 50, 118.71], ['I', 'Iodin', 53, 126.904],
  ['Au', 'Emas', 79, 196.967], ['Hg', 'Raksa', 80, 200.592], ['Pb', 'Timbal', 82, 207.2], ['U', 'Uranium', 92, 238.029]
];

commands.tabelperiodik = {
  name: 'tabelperiodik', category: 'info',
  desc: '⚗️ Info unsur kimia (32 unsur utama)', usage: `${P()}tabelperiodik <simbol|nomor>`,
  alias: ['unsur', 'kimiaunsur'],
  async run({ m, args }) {
    const q = String(args[0] || '').trim();
    if (!q) {
      return m.reply(`⚗️ Pakai: *${P()}tabelperiodik Fe*\nContoh lain: H, O, Na, Au, 26\n\nTersedia ${UNSUR.length} unsur: ${UNSUR.map(u => u[0]).join(' ')}`);
    }
    const ketemu = UNSUR.find(u => u[0].toLowerCase() === q.toLowerCase())
      || UNSUR.find(u => String(u[2]) === q)
      || UNSUR.find(u => u[1].toLowerCase() === q.toLowerCase());
    if (!ketemu) return m.reply(`⚗️ Unsur *${q}* tidak ada di daftar (${UNSUR.length} unsur utama).`);
    const [simbol, nama, no, massa] = ketemu;
    return m.reply(`⚗️ *UNSUR ${nama.toUpperCase()}*\n────────────────────\n` +
      `🔤 Simbol: *${simbol}*\n🔢 Nomor atom: ${no}\n⚖️ Massa atom: ${massa} u\n\n` +
      `💡 Nomor atom = jumlah proton = jumlah elektron (netral).`);
  }
};

commands.ipcalc = {
  name: 'ipcalc', category: 'tools',
  desc: '🌐 Hitung network/broadcast dari IP & CIDR', usage: `${P()}ipcalc 192.168.1.10/24`,
  alias: ['subnet', 'hitungip'],
  async run({ m, args }) {
    const t = String(args[0] || '').match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})(?:\/(\d{1,2}))?$/);
    if (!t) return m.reply(`🌐 Pakai: *${P()}ipcalc 192.168.1.10/24*`);
    const okt = [t[1], t[2], t[3], t[4]].map(Number);
    const cidr = t[5] ? Number(t[5]) : 24;
    if (okt.some(o => o > 255) || cidr > 32) return m.reply('🌐 IP atau CIDR tidak valid.');
    const ipNum = ((okt[0] << 24) | (okt[1] << 16) | (okt[2] << 8) | okt[3]) >>> 0;
    const mask = cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0;
    const net = (ipNum & mask) >>> 0;
    const bcast = (net | (~mask)) >>> 0;
    const fmt = (n) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
    const host = cidr >= 31 ? 0 : Math.pow(2, 32 - cidr) - 2;
    return m.reply(`🌐 *HITUNG SUBNET*\n────────────────────\n` +
      `📮 IP: ${okt.join('.')}/${cidr}\n🎭 Netmask: ${fmt(mask)}\n` +
      `🧩 Network: *${fmt(net)}*\n📢 Broadcast: *${fmt(bcast)}*\n` +
      `👥 Host tersedia: *${host.toLocaleString('id-ID')}*\n` +
      (host > 0 ? `📌 Rentang host: ${fmt(net + 1)} – ${fmt(bcast - 1)}\n` : '') +
      `🔒 ${cidr >= 24 ? 'Jaringan kecil (LAN)' : cidr >= 16 ? 'Jaringan sedang' : 'Jaringan besar'}`);
  }
};

commands.lorem = {
  name: 'lorem', category: 'tools',
  desc: '📄 Teks dummy (lorem ipsum) untuk desain', usage: `${P()}lorem [jumlah kalimat]`,
  alias: ['teksdummy', 'dummytext'],
  async run({ m, args }) {
    const n = Math.min(12, Math.max(1, parseInt(args[0] || '3', 10) || 3));
    const bank = [
      'lorem ipsum dolor sit amet consectetur adipiscing elit',
      'sed do eiusmod tempor incididunt ut labore et dolore magna aliqua',
      'ut enim ad minim veniam quis nostrud exercitation ullamco laboris',
      'duis aute irure dolor in reprehenderit in voluptate velit esse',
      'excepteur sint occaecat cupidatat non proident sunt in culpa',
      'qui officia deserunt mollit anim id est laborum'
    ];
    const kalimat = [];
    for (let i = 0; i < n; i++) {
      const s = bank[i % bank.length];
      kalimat.push(s.charAt(0).toUpperCase() + s.slice(1) + '.');
    }
    return m.reply(`📄 *TEKS DUMMY* (${n} kalimat)\n────────────────────\n${kalimat.join(' ')}\n\n` +
      `🔢 ${kalimat.join(' ').split(/\s+/).length} kata · siap tempel ke desain`);
  }
};

/* =============================== H. HARIAN ============================== */
function hexKeRgb(h) {
  const s = String(h).replace('#', '');
  const full = s.length === 3 ? s.split('').map(c => c + c).join('') : s;
  if (!/^[0-9a-f]{6}$/i.test(full)) return null;
  return [0, 2, 4].map(i => parseInt(full.slice(i, i + 2), 16));
}
const rgbKeHex = (r) => '#' + r.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
function rgbKeHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const maks = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0, s = 0;
  const l = (maks + min) / 2;
  const d = maks - min;
  if (d) {
    s = l > 0.5 ? d / (2 - maks - min) : d / (maks + min);
    if (maks === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
    else if (maks === g) h = ((b - r) / d + 2) / 6;
    else h = ((r - g) / d + 4) / 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}
function hslKeRgb([h, s, l]) {
  h /= 360; s /= 100; l /= 100;
  const hue = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  if (!s) return [l * 255, l * 255, l * 255];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [hue(p, q, h + 1 / 3) * 255, hue(p, q, h) * 255, hue(p, q, h - 1 / 3) * 255];
}

commands.palet = {
  name: 'palet', category: 'tools',
  desc: '🎨 5 warna turunan dari satu warna dasar', usage: `${P()}palet #3366ff`,
  alias: ['paletwarna', 'warnaturunan'],
  async run({ m, args }) {
    const rgb = hexKeRgb(args[0] || '');
    if (!rgb) return m.reply(`🎨 Pakai: *${P()}palet #3366ff*`);
    const [h, s, l] = rgbKeHsl(rgb);
    const variasi = [
      ['Terang 40%', hslKeRgb([h, s, Math.min(97, l + 40)])],
      ['Terang 20%', hslKeRgb([h, s, Math.min(92, l + 20)])],
      ['Asli', rgb],
      ['Gelap 20%', hslKeRgb([h, s, Math.max(5, l - 20)])],
      ['Gelap 40%', hslKeRgb([h, s, Math.max(3, l - 40)])]
    ];
    return m.reply(`🎨 *PALET WARNA*\n────────────────────\n` +
      `🎯 Dasar: ${args[0]} → HSL(${h}°, ${s}%, ${l}%)\n\n` +
      variasi.map(([nama, c]) => `• ${nama.padEnd(10)} ${rgbKeHex(c)}  (rgb: ${c.map(v => Math.round(v)).join(',')})`).join('\n') +
      `\n\n💡 Pasangan kontras: ${rgbKeHex(hslKeRgb([(h + 180) % 360, s, l]))}`);
  }
};

commands.motivasihari = {
  name: 'motivasihari', category: 'info',
  desc: '🌤️ Kutipan harian (sama sepanjang hari)', usage: `${P()}motivasihari`,
  alias: ['kutipanharian', 'semangathari'],
  async run({ m }) {
    const bank = [
      ['Mulai saja dulu, sempurna itu urusan nanti.', 'Konsistensi kecil mengalahkan semangat besar yang sebentar.'],
      ['Yang kamu kerjakan hari ini adalah utang yang dibayar masa depanmu.', 'Fokus 25 menit lebih baik daripada rencana 3 jam.'],
      ['Jangan bandingkan bab 1 hidupmu dengan bab 20 orang lain.', 'Progres yang tidak kelihatan tetap progres.'],
      ['Kegagalan cuma data: memberi tahu apa yang belum bekerja.', 'Perbaiki satu hal kecil hari ini — itu sudah cukup.'],
      ['Waktu terbaik menanam pohon adalah 20 tahun lalu; kedua, sekarang.', 'Mulai dari yang paling kecil dan bisa kamu selesaikan.'],
      ['Diam-diam bekerja lebih baik daripada ramai berjanji.', 'Hasil akan bicara sendiri.'],
      ['Istirahat juga bagian dari kerja.', 'Tidur cukup membuat otak 2× lebih tajam.']
    ];
    const hari = new Date();
    const kunci = `${hari.getFullYear()}-${hari.getMonth()}-${hari.getDate()}`;
    const pilih = bank[hashAngka(kunci) % bank.length];
    return m.reply(`🌤️ *KUTIPAN HARI INI*\n────────────────────\n💬 _${pilih[0]}_\n\n💡 ${pilih[1]}\n\n📅 ${tglRapi(hari)} · ${hariNama[hari.getDay()]}\n_Kutipan berganti otomatis besok._`);
  }
};

commands.targetbaca = {
  name: 'targetbaca', category: 'tools',
  desc: '📚 Hitung halaman baca per hari', usage: `${P()}targetbaca <total halaman> <hari> [jam/hari]`,
  alias: ['targetbacaan', 'bacabuku'],
  async run({ m, args }) {
    const total = parseInt(args[0], 10), hari = parseInt(args[1], 10);
    const jam = Number.isFinite(angka(args[2])) ? angka(args[2]) : 1;
    if (!total || !hari) return m.reply(`📚 Pakai: *${P()}targetbaca 300 30 1*\n(300 halaman, 30 hari, 1 jam/hari)`);
    const perHari = total / hari;
    const halamanPerJam = perHari / jam;
    return m.reply(`📚 *TARGET BACA*\n────────────────────\n` +
      `📖 Buku: ${total} halaman\n📅 Waktu: ${hari} hari\n\n` +
      `✅ Per hari: *${Math.ceil(perHari)} halaman*\n⏱️ Per jam baca: ${bulat(halamanPerJam, 1)} halaman\n` +
      `📊 Total jam: ${bulat(hari * jam, 0)} jam\n\n` +
      `💡 1 halaman ≈ ${bulat(60 / halamanPerJam, 1)} menit di kecepatan ini.`);
  }
};

commands.daftarbelanja = {
  name: 'daftarbelanja', category: 'ekonomi',
  desc: '📋 Checklist belanja tanpa harga', usage: `${P()}daftarbelanja tambah <barang> | hapus <no> | list | bersih`,
  alias: ['checklistbelanja', 'daftarbarang'],
  async run({ m, args }) {
    const u = db.user(m.sender);
    u.belanja2 = Array.isArray(u.belanja2) ? u.belanja2 : [];
    const sub = String(args[0] || '').toLowerCase();
    if (sub === 'tambah') {
      const nama = args.slice(1).join(' ');
      if (!nama) return m.reply(`📋 Pakai: *${P()}daftarbelanja tambah sabun mandi*`);
      u.belanja2.push({ nama: nama.slice(0, 40) }); db.save();
      return m.reply(`📋 Ditambahkan: ${nama}\nTotal daftar: ${u.belanja2.length} barang`);
    }
    if (sub === 'hapus') {
      const i = parseInt(args[1], 10) - 1;
      if (!u.belanja2[i]) return m.reply('⚠️ Nomor tidak ada.');
      u.belanja2.splice(i, 1); db.save();
      return m.reply('🗑️ Barang dihapus.');
    }
    if (sub === 'bersih') { u.belanja2 = []; db.save(); return m.reply('🧹 Daftar belanja dikosongkan.'); }
    if (!u.belanja2.length) return m.reply(`📋 Belum ada daftar.\nTambah: *${P()}daftarbelanja tambah sabun mandi*`);
    return m.reply(`📋 *CHECKLIST BELANJA* (${u.belanja2.length})\n────────────────────\n` +
      u.belanja2.map((b, i) => `⬜ ${i + 1}. ${b.nama}`).join('\n') +
      `\n\nHapus: *${P()}daftarbelanja hapus 1*`);
  }
};

commands.cekemoji = {
  name: 'cekemoji', category: 'tools',
  desc: '😀 Analisis emoji dalam teks', usage: `${P()}cekemoji <teks>`,
  alias: ['analisaemoji', 'hitungemoji'],
  async run({ m, args }) {
    const teks = args.join(' ');
    if (!teks) return m.reply(`😀 Pakai: *${P()}cekemoji aku senang sekali 😀🎉🎉*`);
    const re = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F1E6}-\u{1F1FF}\u{FE0F}\u{2764}]/gu;
    const emoji = teks.match(re) || [];
    const unik = [...new Set(emoji)];
    const kata = teks.replace(re, ' ').trim().split(/\s+/).filter(Boolean);
    return m.reply(`😀 *ANALISIS EMOJI*\n────────────────────\n` +
      `🔢 Total emoji: *${emoji.length}*\n✨ Unik: ${unik.length}${unik.length ? ' → ' + unik.join(' ') : ''}\n` +
      `📝 Kata tanpa emoji: ${kata.length}\n📏 Karakter: ${teks.length}\n` +
      `💡 Rata-rata emoji per kata: ${kata.length ? bulat(emoji.length / kata.length, 2) : emoji.length}`);
  }
};

/* ================================ EXPORT ================================ */
module.exports = { category: 'tools', commands, __jumlah: Object.keys(commands).length };
