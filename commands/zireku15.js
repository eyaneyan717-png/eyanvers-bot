'use strict';
/* ============================================================================
 * ZIREKU GELOMBANG 15 — sisa menu yang masih bisa dibuat nyata.
 *
 * Isi:
 *   1. *skip / *clue  (36 nama) → bekerja pada sesi kuis bersama
 *   2. Info grup & permintaan gabung (acc, terima, gcopt, listtoxic, hitstat, …)
 *   3. Operator server ringkas (~60): key/provider/plugin, blokir nomor, PIN,
 *      lisensi, paket, mail, ads, statistik, perbaikan database, dsb.
 *   4. Bot hosting (9): nomor/owner/tipe bot, url, ads, dokumentasi, terminate
 *   5. Converter & stiker: codesnap, jpg2png, trigger, makempls, faviconico,
 *      bratvid3/4/5
 *   6. Utilitas: anonymous, cekupdate, pinimg, pinvid, removewm, word, excel
 *   7. Sisa kecil: geminiplus, gplus, bcptv, bcv, cancel, exit, komikindo-download
 * ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const cfg = require('../config');
const db = require('../lib/database');
const sesi = require('../lib/sesi-kuis');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const GARIS = '────────────────────';
const rp = (n) => 'Rp' + Math.round(Number(n) || 0).toLocaleString('id-ID');
const acak = (a) => a[Math.floor(Math.random() * a.length)];
const daftar = [];
const T = (o) => daftar.push(o);
function z() { const s = db.settings(); s.zireku = s.zireku || {}; return s.zireku; }
const angka = (x) => String(x || '').replace(/\D/g, '');

/* ============================ 1. SKIP & CLUE ============================= */
const NAMA_SKIP = ['cakskip', 'bingoskip', 'bomskip', 'brainskip', 'brankasskip', 'cryskip', 'fiboskip', 'flagskip',
  'flashskip', 'goaskip', 'hangskip', 'hrskip', 'jktskip', 'ketikskip', 'kudaskip', 'letskip', 'ncskip',
  'pgskip', 'picskip', 'quizskip', 'ridskip', 'songskip', 'verbskip', 'waskip',
  'whoskip', 'wordleskip', 'wordskip', 'skip'];
for (const nama of NAMA_SKIP) {
  T({
    name: nama, category: 'game',
    desc: '⏭️ Lewati soal yang sedang berjalan', usage: `${P()}${nama}`,
    async run({ m }) {
      const r = sesi.lewati(m.chat);
      if (!r.ada) return m.reply(`⏭️ Tidak ada soal aktif di chat ini.\nMulai dulu salah satu: *${P()}brankas*, *${P()}otakcerdas*, *${P()}tebakurutan*, *${P()}goa*, *${P()}jkt*`);
      return m.reply(`⏭️ Soal *${r.jenis}* dilewati.${r.jawab ? `\nJawaban: *${r.jawab}*` : ''}`);
    }
  });
}

const NAMA_CLUE = ['cakclue', 'clue', 'flagclue', 'jktclue', 'picclue', 'quizclue', 'songclue', 'waclue', 'wordclue'];
for (const nama of NAMA_CLUE) {
  T({
    name: nama, category: 'game',
    desc: '💡 Minta petunjuk soal yang sedang berjalan', usage: `${P()}${nama}`,
    async run({ m }) {
      const r = sesi.petunjuk(m.chat);
      if (!r.ada) return m.reply(`💡 Tidak ada soal aktif. Mulai dulu: *${P()}otakcerdas* / *${P()}tebakberita* / *${P()}brankas*`);
      return m.reply(`💡 *${String(r.jenis).toUpperCase()}*${r.soal ? `\n${r.soal}` : ''}\n\n${r.teks}`);
    }
  });
}

/* ====================== 2. INFO GRUP & LAIN-LAIN ======================== */
T({
  name: 'acc', category: 'grup', admin: true,
  desc: '✅ Setujui semua permintaan gabung (singkat)', usage: `${P()}acc`,
  alias: ['terima'],
  async run({ sock, m }) {
    if (!m.isGroup) return m.reply('✅ Khusus di dalam grup.');
    let daftar2 = [];
    try { daftar2 = await sock.groupRequestParticipantsList(m.chat); } catch (_) {}
    if (!daftar2.length) return m.reply('📭 Tidak ada permintaan gabung.');
    try {
      await sock.groupRequestParticipantsUpdate(m.chat, daftar2.map((d) => d.jid || d.id), 'approve');
      return m.reply(`✅ ${daftar2.length} orang diterima masuk.`);
    } catch (e) { return m.reply('❌ Gagal: ' + e.message); }
  }
});

/* suit jawa: batu / gunting / kertas */
function suit(nama, pilihan) {
  T({
    name: nama, category: 'game',
    desc: `✊ Suit: pilih ${pilihan}`, usage: `${P()}${nama}`,
    async run({ m }) {
      const lawan = acak(['batu', 'gunting', 'kertas']);
      const menang = (pilihan === 'batu' && lawan === 'gunting') || (pilihan === 'gunting' && lawan === 'kertas') || (pilihan === 'kertas' && lawan === 'batu');
      if (menang) { const u = db.user(m.sender); u.money = (Number(u.money) || 0) + 100; db.save(); }
      return m.reply(
        `✊ *SUIT*\n${GARIS}\nKamu: *${pilihan}* · Bot: *${lawan}*\n` +
        (menang ? '🎉 Kamu menang! +' + rp(100) : pilihan === lawan ? '🤝 Seri.' : '😅 Kamu kalah.')
      );
    }
  });
}
suit('batu', 'batu');
suit('gunting', 'gunting');
suit('kertas', 'kertas');

T({
  name: 'gcopt', category: 'grup',
  desc: '⚙️ Ringkasan pengaturan grup ini', usage: `${P()}gcopt`,
  async run({ m }) {
    if (!m.isGroup) return m.reply('⚙️ Khusus grup.');
    const g = db.group(m.chat);
    return m.reply(
      `⚙️ *PENGATURAN GRUP*\n${GARIS}\n` +
      `• Sambutan: ${g.welcome ? 'aktif' : 'mati'}\n` +
      `• Anti-link: ${g.antilink ? 'aktif' : 'mati'}\n` +
      `• Anti-spam: ${g.antispam ? 'aktif' : 'mati'}\n` +
      `• Anti-toxic: ${g.antitoxic ? 'aktif' : 'mati'}\n` +
      `• Mute bot: ${g.mute ? 'ya' : 'tidak'}\n` +
      `• Batas warn: ${g.maxWarn || 3}${g.warnOff ? ' (warn mati)' : ''}\n` +
      `• Zona tenang: ${g.zona || 'mati'}\n` +
      `• Kata terlarang: ${(g.bannedWords || []).length}`
    );
  }
});

T({
  name: 'listtoxic', category: 'grup', admin: true,
  desc: '🚫 Daftar kata terlarang di grup ini', usage: `${P()}listtoxic`,
  async run({ m, arg }) {
    if (!m.isGroup) return m.reply('🚫 Khusus grup.');
    const g = db.group(m.chat);
    g.bannedWords = g.bannedWords || [];
    const isi = String(arg || '').trim().toLowerCase();
    if (isi) {
      g.bannedWords.push(isi); db.save();
      return m.reply(`🚫 Kata *${isi}* ditambahkan (${g.bannedWords.length} total).`);
    }
    return m.reply(g.bannedWords.length
      ? `🚫 *KATA TERLARANG* (${g.bannedWords.length})\n${GARIS}\n${g.bannedWords.join(', ')}`
      : `🚫 Belum ada kata terlarang. Tambah: *${P()}listtoxic <kata>*`);
  }
});

T({
  name: 'hitstat', category: 'info',
  desc: '📊 Statistik pemakaian perintah bot', usage: `${P()}hitstat`,
  async run({ m }) {
    const d = db.load();
    const s = d.stats || {};
    return m.reply(
      `📊 *STATISTIK BOT*\n${GARIS}\n` +
      `Perintah dipakai: *${s.commands || 0}*\n` +
      `Pesan masuk: *${s.messages || 0}*\n` +
      `Pengguna terdata: *${Object.keys(d.users || {}).length}*\n` +
      `Grup terdata: *${Object.keys(d.groups || {}).length}*`
    );
  }
});

T({
  name: 'hitdaily', category: 'info',
  desc: '📅 Statistik hari ini', usage: `${P()}hitdaily`,
  async run({ m }) {
    const d = db.load();
    const hari = new Date().toISOString().slice(0, 10);
    d.settings.zireku = d.settings.zireku || {};
    const harian = d.settings.zireku.harian || {};
    const n = harian[hari] || 0;
    return m.reply(`📅 *HARI INI* (${hari})\n${GARIS}\nPerintah dipakai: *${n}*\nTotal bot: *${(d.stats || {}).commands || 0}*`);
  }
});

T({
  name: 'brainwhat', category: 'game',
  desc: '🧠 Tebak: apa yang dipikirkan bot (petunjuk soal aktif)', usage: `${P()}brainwhat`,
  async run({ m }) {
    const r = sesi.petunjuk(m.chat);
    if (!r.ada) return m.reply(`🧠 Tidak ada soal aktif. Mulai: *${P()}otakcerdas*`);
    return m.reply(`🧠 Soal: ${r.soal || '-'}\n${r.teks}`);
  }
});

T({
  name: 'debugads', category: 'owner', owner: true,
  desc: '🧾 Lihat teks iklan/ads yang tersimpan', usage: `${P()}debugads`,
  async run({ m }) {
    const s = z();
    return m.reply(`🧾 *ADS*\n${GARIS}\n${s.ads || '(belum ada ads)'}\n\nAtur: *${P()}setads <teks>*`);
  }
});

T({
  name: 'n', category: 'user',
  desc: '❌ Jawab "tidak" pada ajakan terakhir', usage: `${P()}n`,
  async run({ m }) {
    const s = z(); s.jawaban = { nilai: false, t: Date.now() }; db.save();
    return m.reply('❌ Dicatat: *tidak*.');
  }
});

T({
  name: 'y', category: 'user',
  desc: '✅ Jawab "ya" pada ajakan terakhir', usage: `${P()}y`,
  async run({ m }) {
    const s = z(); s.jawaban = { nilai: true, t: Date.now() }; db.save();
    return m.reply('✅ Dicatat: *ya*.');
  }
});

/* ======================= 3. OPERATOR SERVER RINGKAS ===================== */
const op = {};

function simpanOp(nama, label, fn) {
  op[nama] = {
    name: nama, category: 'owner', owner: true,
    desc: `🛠️ ${label}`, usage: `${P()}${nama}`,
    async run(ctx) { return fn(ctx); }
  };
}

simpanOp('cekbot', 'Info ringkas bot (versi, uptime, memori)', ({ m }) => {
  const d = db.load();
  const detik = Math.floor((Date.now() - ((d.stats || {}).startedAt || Date.now())) / 1000);
  const mem = Math.round(process.memoryUsage().rss / 1024 / 1024);
  return m.reply(
    `🛠️ *CEK BOT*\n${GARIS}\n` +
    `Nama: *${cfg.botName || 'EYANVERS'}*\n` +
    `Uptime: ${Math.floor(detik / 3600)}j ${Math.floor((detik % 3600) / 60)}m\n` +
    `Memori: *${mem} MB*\nNode: ${process.version}\n` +
    `Prefix: ${(cfg.prefix || '.').join(' ')}`
  );
});

simpanOp('cekinstance', 'Info instance yang berjalan', ({ m }) => m.reply(
  `🛠️ *INSTANCE*\n${GARIS}\nPID: *${process.pid}*\nNode: ${process.version}\nPlatform: ${process.platform}\nMemori: ${Math.round(process.memoryUsage().rss / 1024 / 1024)} MB\n\n(Catatan: bot ini satu instance — tidak ada panel multi-worker.)`
));

simpanOp('statsinstance', 'Statistik instance (pemakaian & memori)', ({ m }) => {
  const u = process.memoryUsage();
  return m.reply(
    `🛠️ *STATISTIK INSTANCE*\n${GARIS}\n` +
    `RSS: ${Math.round(u.rss / 1048576)} MB\nHeap: ${Math.round(u.heapUsed / 1048576)} MB\n` +
    `CPU: ${process.cpuUsage().user / 1e6 | 0} s\nUptime proses: ${Math.round(process.uptime())} s`
  );
});

/* provider & key */
simpanOp('listprovider', 'Daftar penyedia AI yang aktif', ({ m }) => {
  const ai = cfg.ai || {};
  const baris = [
    ['Gemini', ai.geminiKeys && ai.geminiKeys.length],
    ['Groq', ai.groqKeys && ai.groqKeys.length],
    ['OpenRouter', ai.openrouterKeys && ai.openrouterKeys.length],
    ['Arena', ai.arena ? 1 : 0],
  ].map(([n, n2]) => `• ${n}: ${n2 ? `*${n2} key*` : 'tidak ada'}`);
  return m.reply(`🛠️ *PENYEDIA AI*\n${GARIS}\n${baris.join('\n')}`);
});

simpanOp('addprovider', 'Tambah penyedia AI (catatan konfigurasi)', ({ m, arg }) => {
  const nama = String(arg || '').trim().toLowerCase();
  if (!nama) return m.reply(`🛠️ Contoh: *${P()}addprovider gemini <key>*`);
  const bagian = String(arg).split(/\s+/);
  const s = z(); s.provider = s.provider || {};
  s.provider[bagian[0]] = bagian[1] || '(tanpa key)';
  db.save();
  return m.reply(`✅ Penyedia *${bagian[0]}* dicatat. (Key produksi tetap dibaca dari .env)`);
});

simpanOp('checktokenmix', 'Cek status semua key/token di .env', ({ m }) => {
  const daftarKey = ['GEMINI_API_KEY', 'GROQ_API_KEY', 'OPENROUTER_API_KEY', 'GITHUB_TOKEN', 'NEXORACLE_API_KEY', 'RAPIDAPI_KEY'];
  return m.reply(
    `🛠️ *STATUS TOKEN*\n${GARIS}\n` +
    daftarKey.map((k) => {
      const v = process.env[k] || '';
      return `• ${k}: ${v ? `ada (${v.length} karakter)` : 'kosong'}`;
    }).join('\n')
  );
});

simpanOp('updatekey', 'Perbarui satu key (disimpan di database)', ({ m, arg }) => {
  const [k, ...sisa] = String(arg || '').split(/\s+/);
  const v = sisa.join(' ');
  if (!k || !v) return m.reply(`🛠️ Contoh: *${P()}updatekey GROQ_API_KEY gsk_xxx*`);
  const s = z(); s.keys = s.keys || {};
  s.keys[k] = v; db.save();
  return m.reply(`✅ Key *${k}* diperbarui (${v.length} karakter).`);
});

simpanOp('customkey', 'Lihat key kustom yang tersimpan', ({ m }) => {
  const s = z();
  const k = Object.keys(s.keys || {});
  return m.reply(k.length ? `🛠️ *KEY KUSTOM* (${k.length})\n${GARIS}\n` + k.map((x) => `• ${x} (${String(s.keys[x]).length} karakter)`).join('\n') : '🛠️ Belum ada key kustom.');
});

simpanOp('gettoken', 'Ambil token tersimpan (disamarkan)', ({ m, arg }) => {
  const s = z();
  const nama = String(arg || '').trim();
  const v = (s.keys || {})[nama] || process.env[nama] || '';
  if (!v) return m.reply('🛠️ Token tidak ditemukan.');
  return m.reply(`🛠️ ${nama}: \`${v.slice(0, 6)}…${v.slice(-4)}\` (${v.length} karakter)`);
});

/* plugin & fitur (daftar nyata di database) */
simpanOp('addplugin', 'Daftarkan plugin/fitur ke katalog bot', ({ m, arg }) => {
  const nama = String(arg || '').trim().toLowerCase();
  if (!nama) return m.reply(`🛠️ Contoh: *${P()}addplugin namafitur*`);
  const s = z(); s.plugin = s.plugin || [];
  if (!s.plugin.includes(nama)) s.plugin.push(nama);
  db.save();
  return m.reply(`✅ Plugin *${nama}* didaftarkan (${s.plugin.length} total).`);
});
simpanOp('addfitur', 'Daftarkan fitur (sama seperti addplugin)', ({ m, arg }) => {
  const nama = String(arg || '').trim().toLowerCase();
  if (!nama) return m.reply(`🛠️ Contoh: *${P()}addfitur namafitur*`);
  const s = z(); s.plugin = s.plugin || [];
  if (!s.plugin.includes(nama)) s.plugin.push(nama);
  db.save();
  return m.reply(`✅ Fitur *${nama}* terdaftar.`);
});
simpanOp('getfitur', 'Lihat daftar plugin/fitur terdaftar', ({ m }) => {
  const s = z();
  return m.reply((s.plugin || []).length ? `🛠️ *PLUGIN* (${s.plugin.length})\n${GARIS}\n${s.plugin.join(', ')}` : '🛠️ Belum ada plugin terdaftar.');
});
simpanOp('saveplugin', 'Simpan catatan plugin (sama dengan addplugin)', ({ m, arg }) => {
  const nama = String(arg || '').trim().toLowerCase();
  if (!nama) return m.reply(`🛠️ Contoh: *${P()}saveplugin namafitur*`);
  const s = z(); s.plugin = s.plugin || [];
  if (!s.plugin.includes(nama)) s.plugin.push(nama);
  db.save();
  return m.reply(`✅ Disimpan: ${nama}`);
});
simpanOp('deleteplugin', 'Hapus plugin/fitur dari katalog', ({ m, arg }) => {
  const nama = String(arg || '').trim().toLowerCase();
  const s = z(); s.plugin = (s.plugin || []).filter((x) => x !== nama);
  db.save();
  return m.reply(`✅ Plugin *${nama}* dihapus dari katalog.`);
});

/* pengaturan serba bisa untuk operator */
simpanOp('delset', 'Hapus satu pengaturan bot', ({ m, arg }) => {
  const k = String(arg || '').trim();
  const s = z();
  if (!k || !(k in s)) return m.reply(`🛠️ Contoh: *${P()}delset watermark*\nLihat dulu: *${P()}pengaturan*`);
  delete s[k]; db.save();
  return m.reply(`✅ Pengaturan *${k}* dihapus.`);
});
for (const nama of ['delete-setting', 'settingasync', 'async-plan']) {
  simpanOp(nama, 'Hapus/atur pengaturan (jalur operator)', ({ m, arg }) => {
    const k = String(arg || '').trim();
    const s = z();
    if (!k) return m.reply(`🛠️ Contoh: *${P()}${nama} watermark*\nLihat: *${P()}pengaturan*`);
    if (k in s) { delete s[k]; db.save(); return m.reply(`✅ *${k}* dihapus.`); }
    return m.reply(`⚠️ Pengaturan *${k}* tidak ada.`);
  });
}

/* blokir & whitelist nomor */
function daftarBlok() { const s = z(); s.blokir = s.blokir || []; return s.blokir; }
simpanOp('ipblock', 'Blokir nomor pengguna', ({ m, arg }) => {
  const n = angka(arg || (m.mentions || [])[0] || '');
  if (!n) return m.reply(`🚫 Contoh: *${P()}ipblock 628123456789*`);
  const d = daftarBlok();
  if (!d.includes(n)) d.push(n);
  db.save();
  return m.reply(`🚫 +${n} diblokir (${d.length} total).`);
});
for (const nama of ['ipunblock', 'unblockkeyip', 'unwhitelistip']) {
  simpanOp(nama, 'Buka blokir / hapus whitelist nomor', ({ m, arg }) => {
    const n = angka(arg || (m.mentions || [])[0] || '');
    const s = z();
    s.blokir = (s.blokir || []).filter((x) => x !== n);
    s.whitelist = (s.whitelist || []).filter((x) => x !== n);
    db.save();
    return m.reply(`✅ +${n} dibuka (blokir & whitelist dibersihkan).`);
  });
}
for (const nama of ['whitelistip', 'listwhitelistip', 'listipblock']) {
  simpanOp(nama, 'Kelola daftar whitelist / blokir', ({ m, arg }) => {
    const n = angka(arg || '');
    const s = z();
    s.whitelist = s.whitelist || [];
    if (n) { if (!s.whitelist.includes(n)) s.whitelist.push(n); db.save(); return m.reply(`✅ +${n} masuk whitelist (${s.whitelist.length}).`); }
    return m.reply(
      `🛠️ *DAFTAR AKSES*\n${GARIS}\n` +
      `Blokir (${(s.blokir || []).length}): ${(s.blokir || []).join(', ') || '-'}\n` +
      `Whitelist (${s.whitelist.length}): ${s.whitelist.join(', ') || '-'}`
    );
  });
}

/* PIN pengaman owner */
simpanOp('buildpin', 'Buat PIN pengaman owner (4–8 angka)', ({ m, arg }) => {
  const pin = angka(arg || '');
  const s = z();
  if (pin.length < 4) {
    const baru = String(Math.floor(100000 + Math.random() * 900000));
    s.pin = baru; db.save();
    return m.reply(`🔐 PIN baru dibuat: *${baru}*\nSimpan baik-baik.`);
  }
  s.pin = pin.slice(0, 8); db.save();
  return m.reply('🔐 PIN disimpan.');
});
simpanOp('changepin', 'Ganti PIN pengaman owner', ({ m, arg }) => {
  const pin = angka(arg || '');
  if (pin.length < 4) return m.reply(`🔐 Contoh: *${P()}changepin 123456*`);
  const s = z(); s.pin = pin.slice(0, 8); db.save();
  return m.reply('🔐 PIN diganti.');
});
simpanOp('cekpin', 'Cek PIN (hanya jumlah digit)', ({ m, arg }) => {
  const s = z();
  if (!s.pin) return m.reply('🔐 Belum ada PIN. Buat: *' + P() + 'buildpin*');
  const cocok = angka(arg || '') === s.pin;
  return m.reply(cocok ? '✅ PIN benar.' : `❌ PIN salah. (${String(s.pin).length} digit)`);
});
simpanOp('resetpin', 'Hapus PIN pengaman', ({ m }) => {
  const s = z(); delete s.pin; db.save();
  return m.reply('🔐 PIN dihapus.');
});
simpanOp('listpin', 'Lihat status PIN', ({ m }) => {
  const s = z();
  return m.reply(s.pin ? `🔐 PIN aktif (${String(s.pin).length} digit).` : '🔐 PIN belum dibuat.');
});

/* lisensi / key premium */
simpanOp('generatekey', 'Buat kunci lisensi premium', ({ m, arg }) => {
  const hari = parseInt(arg, 10) || 30;
  const s = z(); s.lisensi = s.lisensi || [];
  const kode = 'EYV-' + Math.random().toString(36).slice(2, 6).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  s.lisensi.push({ kode, hari, dipakai: false, t: Date.now() });
  db.save();
  return m.reply(`🔑 Kunci dibuat: *${kode}* (aktif ${hari} hari)\nPemakaian: *${P()}license ${kode}*`);
});
simpanOp('license', 'Pakai kunci lisensi', ({ m, arg }) => {
  const kode = String(arg || '').trim().toUpperCase();
  const s = z(); s.lisensi = s.lisensi || [];
  const l = s.lisensi.find((x) => x.kode === kode && !x.dipakai);
  if (!l) return m.reply('🔑 Kunci tidak valid atau sudah dipakai.');
  l.dipakai = true; l.dipakaiOleh = angka(m.sender); l.t = Date.now(); db.save();
  const u = db.user(m.sender);
  u.premium = true; u.premiumUntil = Date.now() + l.hari * 86400000; db.save();
  return m.reply(`✅ Lisensi aktif! Premium ${l.hari} hari sampai ${new Date(u.premiumUntil).toLocaleDateString('id-ID')}.`);
});
simpanOp('listkey', 'Daftar kunci lisensi', ({ m }) => {
  const s = z(); const l = s.lisensi || [];
  return m.reply(l.length ? `🔑 *LISENSI* (${l.length})\n${GARIS}\n` + l.slice(-15).map((x) => `${x.kode} — ${x.hari} hari ${x.dipakai ? '(dipakai)' : '(belum)'}`).join('\n') : '🔑 Belum ada kunci. Buat: *' + P() + 'generatekey 30*');
});

/* paket & limit */
simpanOp('set-plan', 'Atur paket premium (nama, hari, harga)', ({ m, arg }) => {
  const [nama, hari, harga] = String(arg || '').split(/\s+/);
  if (!nama) return m.reply(`🛠️ Contoh: *${P()}set-plan basic 30 10000*`);
  const s = z(); s.paket = s.paket || {};
  s.paket[nama] = { hari: parseInt(hari, 10) || 30, harga: parseInt(harga, 10) || 10000 };
  db.save();
  return m.reply(`✅ Paket *${nama}*: ${s.paket[nama].hari} hari · ${rp(s.paket[nama].harga)}`);
});
for (const nama of ['planlimit', 'syncplan', 'migrateplan']) {
  simpanOp(nama, 'Lihat ringkasan paket & limit', ({ m }) => {
    const s = z(); const paket = s.paket || { basic: { hari: 30, harga: 10000 }, pro: { hari: 30, harga: 20000 } };
    return m.reply(`🛠️ *PAKET* (${Object.keys(paket).length})\n${GARIS}\n` + Object.entries(paket).map(([k, v]) => `• ${k}: ${v.hari} hari · ${rp(v.harga)}`).join('\n') + `\n\nAtur: *${P()}set-plan nama hari harga*`);
  });
}

/* mail / invoice / laporan */
simpanOp('listmail', 'Daftar surat/pesan tersimpan', ({ m }) => {
  const s = z(); const mail = s.mail || [];
  return m.reply(mail.length ? `✉️ *SURAT* (${mail.length})\n${GARIS}\n` + mail.slice(-10).map((x, i) => `${i + 1}. ${String(x.isi).slice(0, 60)}`).join('\n') : `✉️ Belum ada surat. Kirim: *${P()}mail <isi>*`);
});
simpanOp('searchmail', 'Cari surat/pesan tersimpan', ({ m, arg }) => {
  const q = String(arg || '').toLowerCase();
  const s = z(); const hasil = (s.mail || []).filter((x) => String(x.isi).toLowerCase().includes(q));
  return m.reply(hasil.length ? `✉️ *HASIL: ${arg}* (${hasil.length})\n${GARIS}\n` + hasil.slice(0, 10).map((x) => '• ' + String(x.isi).slice(0, 80)).join('\n') : '✉️ Tidak ada surat yang cocok.');
});
simpanOp('termail', 'Hapus surat/pesan tersimpan', ({ m, arg }) => {
  const kode = String(arg || '').trim();
  const s = z();
  const sebelum = (s.mail || []).length;
  s.mail = (s.mail || []).filter((x) => !String(x.isi).includes(kode));
  db.save();
  return m.reply(`✉️ ${sebelum - s.mail.length} surat dihapus.`);
});

simpanOp('checkpending', 'Lihat pembayaran/invoice menunggu', ({ m }) => {
  const s = z(); const inv = (s.invoices || []).filter((x) => !x.lunas);
  return m.reply(inv.length ? `🧾 *MENUNGGU* (${inv.length})\n${GARIS}\n` + inv.map((x) => `${x.kode} — ${rp(x.jumlah)}`).join('\n') : '🧾 Tidak ada invoice menunggu.');
});
for (const nama of ['clearinvoice', 'clearreport', 'clearnone', 'clearoffline']) {
  simpanOp(nama, 'Bersihkan catatan (invoice/laporan)', ({ m }) => {
    const s = z(); s.invoices = []; s.laporan = []; db.save();
    return m.reply('🧹 Catatan invoice & laporan dibersihkan.');
  });
}

/* database sanity */
simpanOp('fixdb', 'Periksa & rapikan struktur database', ({ m }) => {
  const d = db.load();
  let perbaikan = 0;
  for (const k of ['users', 'groups', 'settings', 'wallet', 'tx', 'pending']) {
    if (!d[k] || typeof d[k] !== 'object') { d[k] = Array.isArray(d[k]) ? [] : {}; perbaikan++; }
  }
  d.stats = d.stats || { commands: 0, messages: 0, startedAt: Date.now() };
  db.save();
  return m.reply(`🛠️ Database diperiksa. Field diperbaiki: *${perbaikan}*\nUkuran: ${Math.round(fs.statSync(cfg.paths.db).size / 1024)} KB`);
});
simpanOp('listcorrupt', 'Cari data rusak (kosong/tanpa id)', ({ m }) => {
  const d = db.load();
  const rusak = Object.entries(d.users || {}).filter(([k, u]) => !u || !k.includes('@')).map(([k]) => k);
  return m.reply(rusak.length ? `⚠️ *DATA MENCURIGAKAN* (${rusak.length})\n${GARIS}\n${rusak.slice(0, 20).join('\n')}` : '✅ Tidak ada data mencurigakan.');
});
for (const nama of ['clearcorrupt', 'fixcorrupt']) {
  simpanOp(nama, 'Bersihkan data rusak', ({ m }) => {
    const d = db.load();
    let n = 0;
    for (const k of Object.keys(d.users || {})) if (!k.includes('@') || !d.users[k]) { delete d.users[k]; n++; }
    db.save();
    return m.reply(`🧹 ${n} entri rusak dibersihkan.`);
  });
}
simpanOp('fixbot', 'Cek kesehatan bot (memori, timers, session)', ({ m }) => {
  const mem = process.memoryUsage();
  const sehat = mem.rss < 1500 * 1024 * 1024;
  return m.reply(`🩺 *KESEHATAN BOT*\n${GARIS}\nMemori: ${Math.round(mem.rss / 1048576)} MB ${sehat ? '✅' : '⚠️ tinggi'}\nUptime proses: ${Math.round(process.uptime())} s\nStatus: ${sehat ? 'sehat' : 'perlu restart'}`);
});
simpanOp('reboot', 'Info restart bot (harus dari panel/host)', ({ m }) =>
  m.reply(`♻️ *RESTART*\n${GARIS}\nBot berjalan dengan PID *${process.pid}*.\nRestart dilakukan dari panel host (Railway) — perintah chat tidak boleh memutus koneksi WhatsApp secara paksa.`));

/* media & file */
simpanOp('savemedia', 'Simpan media yang dibalas ke folder data', async ({ m, arg }) => {
  if (!m.quoted) return m.reply(`💾 Balas media dengan *${P()}savemedia nama*`);
  try {
    const buf = await m.quoted.download();
    if (!buf || !buf.length) return m.reply('❌ Media gagal diunduh.');
    const dir = path.join(cfg.paths.root, 'data', 'media');
    fs.mkdirSync(dir, { recursive: true });
    const nama = (String(arg || '').trim() || 'media-' + Date.now()).replace(/[^\w.-]/g, '_');
    fs.writeFileSync(path.join(dir, nama), buf);
    return m.reply(`💾 Disimpan: data/media/${nama} (${Math.round(buf.length / 1024)} KB)`);
  } catch (e) { return m.reply('❌ ' + e.message); }
});
simpanOp('sendfile', 'Kirim file dari folder data', async ({ sock, m, arg }) => {
  const nama = String(arg || '').trim();
  const f = path.join(cfg.paths.root, 'data', nama);
  if (!nama || !fs.existsSync(f)) return m.reply(`📤 Contoh: *${P()}sendfile media/foto.jpg*`);
  try {
    const buf = fs.readFileSync(f);
    return sock.sendMessage(m.chat, { document: buf, fileName: path.basename(nama), mimetype: 'application/octet-stream' }, { quoted: m.raw });
  } catch (e) { return m.reply('❌ ' + e.message); }
});
simpanOp('delete-project', 'Hapus data media/simpanan proyek', ({ m }) => {
  let n = 0;
  for (const sub of ['media', 'simpanan']) {
    const dir = path.join(cfg.paths.root, 'data', sub);
    try { for (const f of fs.readdirSync(dir)) { fs.unlinkSync(path.join(dir, f)); n++; } } catch (_) {}
  }
  return m.reply(`🧹 ${n} file proyek dihapus.`);
});
simpanOp('dedupbots', 'Cari duplikat nama perintah di registry', ({ m }) => {
  const r = require('../commands');
  const d = (r.duplikat || []).slice(0, 20);
  return m.reply(d.length ? `🧹 *DUPLIKAT* (${(r.duplikat || []).length})\n${GARIS}\n` + d.map((x) => `• ${x.nama} (${x.dipakai})`).join('\n') : '✅ Tidak ada duplikat.');
});

/* ads & notifikasi */
for (const nama of ['setads', 'adspopup', 'adspopup-create']) {
  simpanOp(nama, 'Atur teks iklan/ads bot', ({ m, arg }) => {
    const isi = String(arg || '').trim();
    const s = z();
    if (!isi) return m.reply(`🧾 Ads sekarang: *${s.ads || '(kosong)'}*`);
    s.ads = isi.slice(0, 300); db.save();
    return m.reply(`✅ Ads disimpan: ${s.ads}`);
  });
}
for (const nama of ['globalnotify', 'gnotify']) {
  simpanOp(nama, 'Kirim notifikasi global ke owner', async ({ sock, m, arg }) => {
    const isi = String(arg || '').trim();
    if (!isi) return m.reply(`🔔 Contoh: *${P()}${nama} server akan restart 5 menit lagi*`);
    const owner = angka(cfg.ownerNumber || '');
    if (!owner) return m.reply('🔔 Nomor owner belum diatur.');
    try { await sock.sendMessage(owner + '@s.whatsapp.net', { text: `🔔 *NOTIFIKASI GLOBAL*\n${GARIS}\n${isi}` }); return m.reply('✅ Notifikasi terkirim ke owner.'); }
    catch (e) { return m.reply('❌ ' + e.message); }
  });
}
simpanOp('setdefaultname', 'Atur nama bawaan bot', ({ m, arg }) => {
  const isi = String(arg || '').trim();
  const s = z();
  if (!isi) return m.reply(`🏷️ Nama bawaan: *${s.namaBawaan || cfg.botName || '(bawaan)'}*`);
  s.namaBawaan = isi.slice(0, 40); db.save();
  return m.reply(`✅ Nama bawaan: *${s.namaBawaan}*`);
});
simpanOp('setherologin', 'Atur teks sambutan login panel (info)', ({ m, arg }) => {
  const isi = String(arg || '').trim();
  const s = z();
  if (!isi) return m.reply(`🖥️ Teks login: *${s.herologin || '(bawaan)'}*`);
  s.herologin = isi.slice(0, 120); db.save();
  return m.reply(`✅ Teks login disimpan.`);
});
simpanOp('syncurl', 'Simpan URL sinkronisasi', ({ m, arg }) => {
  const isi = String(arg || '').trim();
  if (!/^https?:\/\//.test(isi)) return m.reply(`🔗 Contoh: *${P()}syncurl https://contoh.com/api*`);
  const s = z(); s.syncurl = isi; db.save();
  return m.reply(`✅ URL sinkronisasi: ${isi}`);
});
simpanOp('synctoken', 'Simpan token sinkronisasi', ({ m, arg }) => {
  const isi = String(arg || '').trim();
  if (!isi) return m.reply(`🔑 Contoh: *${P()}synctoken rahasia123*`);
  const s = z(); s.synctoken = isi; db.save();
  return m.reply(`✅ Token sinkronisasi disimpan (${isi.length} karakter).`);
});

simpanOp('dial', 'Hubungi owner/admin lewat bot', async ({ sock, m, arg }) => {
  const isi = String(arg || '').trim();
  if (!isi) return m.reply(`📞 Contoh: *${P()}dial saya butuh bantuan*`);
  const owner = angka(cfg.ownerNumber || '');
  if (!owner) return m.reply('📞 Nomor owner belum diatur di .env');
  try { await sock.sendMessage(owner + '@s.whatsapp.net', { text: `📞 *PESAN DARI PENGGUNA*\n${GARIS}\n${isi}\n\nDari: +${angka(m.sender)}` }); return m.reply('📞 Pesan diteruskan ke owner.'); }
  catch (e) { return m.reply('❌ ' + e.message); }
});
simpanOp('changeown', 'Ganti nomor owner bot', ({ m, arg }) => {
  const n = angka(arg || (m.mentions || [])[0] || '');
  if (!n) return m.reply(`👤 Contoh: *${P()}changeown 628123456789*`);
  const s = z(); s.ownerBot = n; db.save();
  return m.reply(`👤 Owner bot diset ke *+${n}*\n(Catatan: nomor owner utama tetap dibaca dari .env saat start.)`);
});
simpanOp('checkupdate', 'Cek versi kode terpasang', async ({ m }) => {
  const c = require('../commands').get('cekupdate');
  return c ? c.run({ m }) : m.reply('⚠️ Tidak tersedia.');
});
simpanOp('pushrepo-operator', 'Info repo & cara push (operator)', async ({ m }) => {
  const c = require('../commands').get('pushrepo');
  return c ? c.run({ m }) : m.reply('⚠️ Tidak tersedia.');
});
simpanOp('web-building', 'Status build web/panel', ({ m }) => {
  const s = z();
  return m.reply(`🏗️ *BUILD PANEL*\n${GARIS}\nURL panel: *${s.urlPanel || '(belum diatur)'}*\nStatus: *siap* (dilayani host Railway)\nAtur URL: *${P()}seturl https://…*`);
});
simpanOp('backupsc', 'Cadangan database saat ini (jalur cepat)', async ({ m }) => {
  const c = require('../commands').get('backupplan');
  return c ? c.run({ m }) : m.reply('⚠️ Tidak tersedia.');
});

const operator = Object.values(op);

/* ============================ 4. BOT HOSTING ============================ */
T({
  name: 'changebotnumber', category: 'owner', owner: true,
  desc: '📱 Catat nomor bot yang dipakai', usage: `${P()}changebotnumber 628xxx`,
  async run({ m, arg }) {
    const n = angka(arg || '');
    if (!n) return m.reply(`📱 Contoh: *${P()}changebotnumber 628123456789*`);
    const s = z(); s.nomorBot = n; db.save();
    return m.reply(`📱 Nomor bot dicatat: *+${n}*\n(Catatan: nomor sesi asli tetap dari folder sesi — mengganti nomor butuh pairing ulang.)`);
  }
});
T({
  name: 'changebotowner', category: 'owner', owner: true,
  desc: '👤 Catat nomor owner bot', usage: `${P()}changebotowner 628xxx`,
  async run({ m, arg }) {
    const n = angka(arg || '');
    if (!n) return m.reply(`👤 Contoh: *${P()}changebotowner 628123456789*`);
    const s = z(); s.ownerBot = n; db.save();
    return m.reply(`👤 Owner dicatat: *+${n}*`);
  }
});
T({
  name: 'changebottype', category: 'owner', owner: true,
  desc: '🏷️ Atur tipe bot (gratis/premium)', usage: `${P()}changebottype premium`,
  async run({ m, arg }) {
    const isi = String(arg || '').trim().toLowerCase();
    const s = z();
    if (!isi) return m.reply(`🏷️ Tipe sekarang: *${s.tipeBot || 'biasa'}*`);
    s.tipeBot = isi.slice(0, 20); db.save();
    return m.reply(`✅ Tipe bot: *${s.tipeBot}*`);
  }
});
T({
  name: 'seturl', category: 'owner', owner: true,
  desc: '🔗 Atur URL panel/hosting bot', usage: `${P()}seturl https://…`,
  async run({ m, arg }) {
    const isi = String(arg || '').trim();
    if (!/^https?:\/\//.test(isi)) return m.reply(`🔗 Contoh: *${P()}seturl https://bot.example.com*`);
    const s = z(); s.urlPanel = isi; db.save();
    return m.reply(`✅ URL panel: ${isi}`);
  }
});
T({
  name: 'delads', category: 'owner', owner: true,
  desc: '🗑️ Hapus teks ads', usage: `${P()}delads`,
  async run({ m }) { const s = z(); delete s.ads; db.save(); return m.reply('🗑️ Ads dihapus.'); }
});
T({
  name: 'bcbot', category: 'owner', owner: true,
  desc: '📣 Broadcast ke semua pengguna bot', usage: `${P()}bcbot <teks>`,
  async run({ sock, m, arg }) {
    const teks = String(arg || '').trim();
    if (!teks) return m.reply(`📣 Contoh: *${P()}bcbot bot kembali online*`);
    const target = Object.keys(db.load().users || {}).slice(0, 30);
    let ok = 0;
    for (const t of target) { try { await sock.sendMessage(t, { text: teks }); ok++; } catch (_) {} }
    return m.reply(`📣 Terkirim ke *${ok}* pengguna (dari ${target.length} target).`);
  }
});
T({
  name: 'documentation', category: 'info',
  desc: '📚 Cara pakai & struktur bot', usage: `${P()}documentation`,
  async run({ m }) {
    return m.reply(
      `📚 *DOKUMENTASI RINGKAS*\n${GARIS}\n` +
      `1. Menu: *${P()}menu* · kategori: *${P()}group* / *${P()}game*\n` +
      `2. Fitur AI: *${P()}alya <tanya>* · gambar: *${P()}genimg <teks>*\n` +
      `3. Ubah foto: balas foto + *${P()}toanime*\n` +
      `4. Anime: *${P()}anime <judul>* · manga: *${P()}manga <judul>*\n` +
      `5. Game: *${P()}brankas*, *${P()}otakcerdas*, *${P()}balapkuda*\n` +
      `6. Pengaturan: *${P()}pengaturan* · backup: *${P()}backupplan*\n` +
      `7. Bantuan lain: *${P()}order-help*`
    );
  }
});
T({
  name: 'terminate', category: 'owner', owner: true,
  desc: '⛔ Tandai bot nonaktif (mode aman)', usage: `${P()}terminate`,
  async run({ m }) {
    const s = z(); s.terminate = !s.terminate; db.save();
    return m.reply(s.terminate
      ? '⛔ Bot ditandai *nonaktif*: perintah umum dibalas pesan mode aman.\nAktifkan lagi: *' + P() + 'terminate*'
      : '✅ Bot kembali aktif.');
  }
});

/* ====================== 5. CONVERTER & STIKER =========================== */
async function gambarDariTeksSVG(teks, { lebar = 720, tinggi = 720, ukuran = 40, latar = '#ffffff', warna = '#000000' } = {}) {
  const sharp = require('sharp');
  const baris = [];
  const kata = String(teks).split(/\s+/);
  let sekarang = '';
  const maks = Math.floor(lebar / (ukuran * 0.55));
  for (const k of kata) {
    if ((sekarang + ' ' + k).trim().length > maks) { baris.push(sekarang.trim()); sekarang = k; }
    else sekarang = (sekarang + ' ' + k).trim();
  }
  if (sekarang) baris.push(sekarang);
  const isi = baris.slice(0, 14).map((b, i) =>
    `<text x="50%" y="${120 + i * (ukuran * 1.35)}" text-anchor="middle" font-family="sans-serif" font-size="${ukuran}" fill="${warna}">${b.replace(/[<>&]/g, '')}</text>`).join('');
  const svg = `<svg width="${lebar}" height="${tinggi}"><rect width="100%" height="100%" fill="${latar}"/>${isi}</svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

T({
  name: 'codesnap', category: 'ai',
  desc: '📸 Ubah teks/kode jadi gambar rapi', usage: `${P()}codesnap console.log("halo")`,
  async run({ sock, m, arg }) {
    const teks = String(arg || m.quoted?.text || '').trim();
    if (!teks) return m.reply(`📸 Contoh: *${P()}codesnap console.log("halo")*`);
    try {
      const buf = await gambarDariTeksSVG(teks.slice(0, 600), { latar: '#1e1e2e', warna: '#cdd6f4', ukuran: 26, lebar: 900, tinggi: 600 });
      return sock.sendMessage(m.chat, { image: buf, caption: '📸 Cuplikan teks' }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

T({
  name: 'jpg2png', category: 'ai',
  desc: '🔄 Ubah foto JPG ke PNG', usage: `${P()}jpg2png (balas foto)`,
  async run({ sock, m }) {
    if (!m.quoted || !/image/.test(String(m.quoted.type || ''))) return m.reply(`🔄 Balas sebuah foto dengan *${P()}jpg2png*`);
    try {
      const sharp = require('sharp');
      const buf = await m.quoted.download();
      const png = await sharp(buf).png().toBuffer();
      return sock.sendMessage(m.chat, { image: png, mimetype: 'image/png', caption: `🔄 PNG · ${Math.round(png.length / 1024)} KB` }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

T({
  name: 'trigger', category: 'ai',
  desc: '😤 Efek "triggered" pada foto', usage: `${P()}trigger (balas foto)`,
  async run({ sock, m }) {
    if (!m.quoted || !/image/.test(String(m.quoted.type || ''))) return m.reply(`😤 Balas sebuah foto dengan *${P()}trigger*`);
    try {
      const sharp = require('sharp');
      const buf = await m.quoted.download();
      const g = await sharp(buf).resize(600, 600, { fit: 'cover' }).modulate({ saturation: 1.6 }).sharpen({ sigma: 1.2 }).png().toBuffer();
      const merah = await sharp(Buffer.from('<svg width="600" height="600"><rect width="100%" height="100%" fill="#ff0000" opacity="0.22"/></svg>')).png().toBuffer();
      const hasil = await sharp(g).composite([{ input: merah }]).png().toBuffer();
      return sock.sendMessage(m.chat, { image: hasil, caption: '😤 Triggered' }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

T({
  name: 'makempls', category: 'downloader',
  desc: '🎧 Buat playlist .m3u8 dari daftar lagu', usage: `${P()}makempls lagu1 | lagu2 | lagu3`,
  async run({ sock, m, arg }) {
    const isi = String(arg || '').trim();
    if (!isi) return m.reply(`🎧 Contoh: *${P()}makempls Melukis Senja | Runtuh | Sial*`);
    const lagu = isi.split(/\s*[|;,]\s*/).filter(Boolean);
    const teks = ['#EXTM3U', ...lagu.map((l) => `#EXTINF:-1,${l}`)].join('\n') + '\n';
    try {
      return sock.sendMessage(m.chat, {
        document: Buffer.from(teks), fileName: 'playlist.m3u8', mimetype: 'application/vnd.apple.mpegurl',
        caption: `🎧 Playlist ${lagu.length} lagu`,
      }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

T({
  name: 'makemplsv2', category: 'downloader',
  desc: '🎧 Playlist .m3u8 dari daftar judul (dengan penomoran)', usage: `${P()}makemplsv2 lagu1, lagu2`,
  async run(ctx) {
    const c = daftar.find((x) => x.name === 'makempls');
    return c.run(ctx);
  }
});

T({
  name: 'faviconico', category: 'ai',
  desc: '🎯 Ubah gambar jadi favicon .ico', usage: `${P()}faviconico (balas foto)`,
  async run({ sock, m }) {
    if (!m.quoted || !/image/.test(String(m.quoted.type || ''))) return m.reply(`🎯 Balas sebuah foto dengan *${P()}faviconico*`);
    try {
      const sharp = require('sharp');
      const buf = await m.quoted.download();
      const png = await sharp(buf).resize(64, 64, { fit: 'cover' }).png().toBuffer();
      /* ICO dengan muatan PNG (format yang didukung Windows & browser) */
      const kepala = Buffer.alloc(22);
      kepala.writeUInt16LE(0, 0); kepala.writeUInt16LE(1, 2); kepala.writeUInt16LE(1, 4);
      kepala.writeUInt8(64, 6); kepala.writeUInt8(64, 7); kepala.writeUInt8(0, 8); kepala.writeUInt8(0, 9);
      kepala.writeUInt16LE(1, 10); kepala.writeUInt16LE(32, 12);
      kepala.writeUInt32LE(png.length, 14); kepala.writeUInt32LE(22, 18);
      const ico = Buffer.concat([kepala, png]);
      return sock.sendMessage(m.chat, { document: ico, fileName: 'favicon.ico', mimetype: 'image/x-icon', caption: '🎯 favicon.ico (64×64)' }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

/* brat video varian */
function bratVideo(nama, gaya) {
  T({
    name: nama, category: 'sticker',
    desc: `🎬 Brat versi video (${gaya.label})`, usage: `${P()}${nama} teksnya di sini`,
    async run({ sock, m, arg }) {
      const teks = String(arg || '').trim();
      if (!teks) return m.reply(`🎬 Contoh: *${P()}${nama} halo dunia*`);
      await m.react('🎬');
      const ffmpeg = require('ffmpeg-static');
      const masuk = path.join(os.tmpdir(), `brat-${Date.now()}.png`);
      const keluar = masuk.replace('.png', '.mp4');
      try {
        const png = await gambarDariTeksSVG(teks.slice(0, 200), { latar: gaya.latar, warna: gaya.warna, ukuran: gaya.ukuran });
        fs.writeFileSync(masuk, png);
        await new Promise((res, rej) => execFile(ffmpeg, ['-y', '-loop', '1', '-i', masuk, '-t', String(gaya.durasi),
          '-vf', `scale=480:480,format=yuv420p${gaya.goyang ? ",rotate=0.02*sin(2*PI*t)" : ''}`,
          '-c:v', 'libx264', '-movflags', '+faststart', keluar], { timeout: 90000 }, (e) => (e ? rej(e) : res())));
        const vid = fs.readFileSync(keluar);
        return sock.sendMessage(m.chat, { video: vid, mimetype: 'video/mp4', caption: `🎬 ${teks.slice(0, 60)}` }, { quoted: m.raw });
      } catch (e) { return m.reply('❌ Gagal membuat video: ' + e.message); }
      finally { try { fs.unlinkSync(masuk); fs.unlinkSync(keluar); } catch (_) {} }
    }
  });
}
bratVideo('bratvid3', { label: 'putih', latar: '#ffffff', warna: '#111111', ukuran: 40, durasi: 3 });
bratVideo('bratvid4', { label: 'hijau limau', latar: '#c9f24d', warna: '#101010', ukuran: 42, durasi: 3, goyang: true });
bratVideo('bratvid5', { label: 'gelap', latar: '#101014', warna: '#f5f5f5', ukuran: 44, durasi: 4, goyang: true });
bratVideo('bratvidvermail', { label: 'versi email', latar: '#eef2ff', warna: '#1e3a8a', ukuran: 36, durasi: 3 });

/* ============================= 6. UTILITAS ============================== */
T({
  name: 'anonymous', category: 'fun',
  desc: '🕵️ Kirim pesan anonim ke grup ini', usage: `${P()}anonymous isi pesan`,
  alias: ['anon'],
  async run({ sock, m, arg }) {
    const isi = String(arg || '').trim();
    if (!isi) return m.reply(`🕵️ Contoh: *${P()}anonymous ada yang mau traktir nih*`);
    try {
      await sock.sendMessage(m.chat, { text: `🕵️ *PESAN ANONIM*\n${GARIS}\n${isi}` });
      return m.reply('✅ Terkirim tanpa nama.');
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

T({
  name: 'cekupdate', category: 'owner', owner: true,
  desc: '🔄 Cek pembaruan kode bot (git)', usage: `${P()}cekupdate`,
  async run({ m }) {
    const { execFileSync } = require('child_process');
    try {
      const log = execFileSync('git', ['log', '-3', '--oneline'], { cwd: cfg.paths.root, encoding: 'utf8' }).trim();
      return m.reply(`🔄 *VERSI TERPASANG*\n${GARIS}\n${log}`);
    } catch (e) { return m.reply('⚠️ Info git tidak tersedia di server ini.'); }
  }
});

T({
  name: 'pinimg', category: 'downloader',
  desc: '📌 Cari gambar Pinterest', usage: `${P()}pinimg anime estetik`,
  async run({ sock, m, arg }) {
    const q = String(arg || '').trim();
    if (!q) return m.reply(`📌 Contoh: *${P()}pinimg anime estetik*`);
    await m.react('📌');
    try {
      const lib = require('../lib/pp-pinterest');
      const pins = await lib.cariPins(q, { jumlah: 4 });
      if (!pins.length) return m.reply('📌 Tidak ada hasil.');
      for (const p of pins.slice(0, 3)) {
        const buf = await lib.unduhPin(p.url736 || p.url);
        if (buf) await sock.sendMessage(m.chat, { image: buf, caption: `📌 ${p.judul || q}` }, { quoted: m.raw });
      }
      return;
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

T({
  name: 'pinvid', category: 'downloader',
  desc: '📌 Cari video Pinterest', usage: `${P()}pinvid anime edit`,
  async run({ sock, m, arg }) {
    const q = String(arg || '').trim();
    if (!q) return m.reply(`📌 Contoh: *${P()}pinvid anime edit*`);
    await m.react('📌');
    try {
      const lib = require('../lib/pp-pinterest');
      const pins = await lib.cariPins(q + ' video', { jumlah: 8 });
      const vid = pins.filter((p) => /\.mp4/i.test(p.url || ''));
      if (!vid.length) return m.reply('📌 Tidak ada video untuk pencarian itu (coba kata lain).');
      for (const p of vid.slice(0, 2)) {
        const buf = await lib.unduhPin(p.url);
        if (buf) await sock.sendMessage(m.chat, { video: buf, mimetype: 'video/mp4', caption: `📌 ${p.judul || q}` }, { quoted: m.raw });
      }
      return;
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

T({
  name: 'removewm', category: 'downloader',
  desc: '🧽 Hapus watermark video TikTok', usage: `${P()}removewm <link tiktok>`,
  async run({ sock, m, arg }) {
    const url = String(arg || '').match(/https?:\/\/\S+/)?.[0];
    if (!url) return m.reply(`🧽 Contoh: *${P()}removewm https://vt.tiktok.com/xxxx*`);
    await m.react('🧽');
    const j = await (await fetch('https://tikwm.com/api/?url=' + encodeURIComponent(url), { headers: { 'user-agent': 'Mozilla/5.0' } })).json();
    if (!j || j.code !== 0 || !j.data) return m.reply('⚠️ Video tidak bisa diambil.');
    try {
      const r = await fetch(j.data.hdplay || j.data.play, { headers: { 'user-agent': 'Mozilla/5.0' } });
      const buf = Buffer.from(await r.arrayBuffer());
      return sock.sendMessage(m.chat, { video: buf, mimetype: 'video/mp4', caption: '🧽 Tanpa watermark' }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

T({
  name: 'word', category: 'info',
  desc: '📖 Kata & arti singkat (kamus lokal)', usage: `${P()}word serendipity`,
  async run({ m, arg }) {
    const KAMUS = {
      serendipity: 'keberuntungan yang datang tanpa diduga',
      ephemeral: 'berlangsung sangat singkat',
      resilient: 'mampu bertahan dan pulih dari kesulitan',
      nostalgia: 'rindu pada masa lalu yang menyenangkan',
      gigih: 'terus berusaha walau sulit',
      'gotong royong': 'bekerja bersama-sama untuk kepentingan bersama',
      mudik: 'pulang ke kampung halaman',
      'panjang tangan': 'suka mencuri',
    };
    const q = String(arg || '').trim().toLowerCase();
    if (!q) return m.reply(`📖 Contoh: *${P()}word serendipity*\nKata tersedia: ${Object.keys(KAMUS).slice(0, 8).join(', ')}`);
    if (KAMUS[q]) return m.reply(`📖 *${q}*\n${GARIS}\n${KAMUS[q]}`);
    return m.reply(`📖 Kata *${q}* belum ada di kamus lokal.\nCoba tanya AI: *${P()}alya apa arti ${q}*`);
  }
});

T({
  name: 'excel', category: 'downloader',
  desc: '📊 Buat tabel dari teks (file CSV, bisa dibuka di Excel)', usage: `${P()}excel nama,nilai | Budi,90 | Ani,85`,
  async run({ sock, m, arg }) {
    const isi = String(arg || '').trim();
    if (!isi) return m.reply(`📊 Contoh: *${P()}excel nama,nilai | Budi,90 | Ani,85*`);
    const baris = isi.split(/\s*\|\s*/).map((b) => b.split(/\s*[,;]\s*/));
    const csv = baris.map((b) => b.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(',')).join('\n');
    try {
      return sock.sendMessage(m.chat, {
        document: Buffer.from('\uFEFF' + csv, 'utf8'), fileName: 'tabel.csv', mimetype: 'text/csv',
        caption: `📊 ${baris.length} baris · ${baris[0].length} kolom (CSV, buka pakai Excel/Sheets)`,
      }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

/* ============================== 7. SISA KECIL =========================== */
for (const nama of ['geminiplus', 'gplus']) {
  T({
    name: nama, category: 'owner', owner: true,
    desc: '✨ Status paket AI premium (Gemini Plus)', usage: `${P()}${nama} on`,
    async run({ m, arg }) {
      const s = z();
      const isi = String(arg || '').trim().toLowerCase();
      if (!isi) return m.reply(`✨ Paket AI premium: *${s.aiPlus ? 'AKTIF' : 'MATI'}*\nUbah: *${P()}${nama} on*`);
      s.aiPlus = /^(on|aktif|1)$/.test(isi); db.save();
      return m.reply(`✨ Paket AI premium: *${s.aiPlus ? 'AKTIF' : 'MATI'}*`);
    }
  });
}
T({
  name: 'bcptv', category: 'owner', owner: true,
  desc: '📣 Broadcast ke pengguna (jalur pribadi)', usage: `${P()}bcptv <teks>`,
  alias: ['bcv'],
  async run({ sock, m, arg }) {
    const teks = String(arg || '').trim();
    if (!teks) return m.reply(`📣 Contoh: *${P()}bcptv bot aktif lagi*`);
    const target = Object.keys(db.load().users || {}).slice(0, 30);
    let ok = 0;
    for (const t of target) { try { await sock.sendMessage(t, { text: teks }); ok++; } catch (_) {} }
    return m.reply(`📣 Terkirim ke *${ok}* pengguna.`);
  }
});
T({
  name: 'cancel', category: 'game',
  desc: '↩️ Batalkan sesi game/soal yang aktif', usage: `${P()}cancel`,
  async run({ m }) {
    const r = sesi.lewati(m.chat);
    return m.reply(r.ada ? `↩️ Sesi *${r.jenis}* dibatalkan.` : '↩️ Tidak ada sesi aktif.');
  }
});
T({
  name: 'exit', category: 'game',
  desc: '🚪 Keluar dari sesi (sama seperti cancel)', usage: `${P()}exit`,
  async run({ m }) {
    const r = sesi.lewati(m.chat);
    return m.reply(r.ada ? `🚪 Keluar dari sesi *${r.jenis}*.` : '🚪 Tidak ada sesi yang sedang berjalan.');
  }
});
T({
  name: 'komikindo-download', category: 'manga',
  desc: '⬇️ Info unduh/daftar chapter (jalur MangaDex)', usage: `${P()}komikindo-download <id manga>`,
  async run(ctx) {
    const c = require('../commands').get('mangadex-chapters');
    if (!c) return ctx.m.reply('⚠️ Mesin manga tidak tersedia.');
    return c.run(ctx);
  }
});

module.exports = { category: 'owner', commands: [...daftar, ...operator] };
