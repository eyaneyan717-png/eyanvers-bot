'use strict';
/* ==========================================================================
 * LAINKIT — perintah yang muncul di README bot WhatsApp lain (GitHub) tapi
 * belum ada di bot ini. Semua di sini BENAR-BENAR jalan (bukan tombol hiasan):
 *
 *  1. Variabel bot     : setvar, getvar, delvar, listvar        (owner)
 *  2. Sakelar perintah : enable, disable, fiturmati             (owner)
 *  3. Info & sistem    : hello, source, githubmode, metrics, countstats,
 *                        privacy, donation
 *  4. Grup             : groupbackup, grouprestore, whois, feedback
 *  5. Lain-lain        : say, rps
 *  6. Alias lintas modul (pasangAlias): video, fb, insta, img, stats, test,
 *     gemini, deepseek, ask, agent, schedule, infogc, donation
 *
 * Kategori: utama (info), tools (utilitas), grup (alat grup), game (rps).
 * ========================================================================== */
const cfg = require('../config');
const db = require('../lib/database');
const pengaturan = require('../lib/pengaturan');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const commands = {};

const isOwner = (m) => !!(m && (m.isOwner || (cfg.owner && cfg.owner.includes(String(m.sender || '').split('@')[0]))));
const nomor = (jid) => String(jid || '').split('@')[0].split(':')[0];
const grupSaja = (m) => { if (!m.isGroup) { m.reply('👥 Perintah ini hanya untuk grup.'); return false; } return true; };

/* ------------------------- 1. VARIABEL BOT (owner) ------------------------- */
function ambilPengaturan() {
  const s = db.settings();
  s.vars = s.vars || {};
  return s;
}

commands.setvar = {
  name: 'setvar', category: 'tools', owner: true,
  desc: '💾 Simpan variabel bot (owner)', usage: `${P()}setvar <nama> <nilai>`,
  alias: ['setvariabel'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const nama = String(args[0] || '').toLowerCase();
    const nilai = args.slice(1).join(' ');
    if (!nama || !nilai) return m.reply(`💾 *SETVAR*\n\nPakai: *${P()}setvar <nama> <nilai>*\nContoh: *${P()}setvar linkdonasi https://saweria.co/namamu*`);
    const s = ambilPengaturan();
    const baru = !(nama in s.vars);
    s.vars[nama] = nilai;
    db.save();
    return m.reply(`${baru ? '✅ Variabel baru' : '♻️ Variabel diperbarui'}: *${nama}* = ${nilai}`);
  }
};

commands.getvar = {
  name: 'getvar', category: 'tools',
  desc: '🔎 Baca variabel bot', usage: `${P()}getvar <nama>`,
  alias: ['bacamvar'],
  async run({ m, args }) {
    const nama = String(args[0] || '').toLowerCase();
    const s = ambilPengaturan();
    if (!nama) {
      const kunci = Object.keys(s.vars);
      return m.reply(kunci.length
        ? `🔎 *VARIABEL TERSIMPAN* (${kunci.length})\n\n${kunci.map(k => '• *' + k + '*').join('\n')}\n\nBaca: *${P()}getvar <nama>*`
        : `🔎 Belum ada variabel. Buat: *${P()}setvar <nama> <nilai>* (owner)`);
    }
    if (!(nama in s.vars)) return m.reply(`⚠️ Variabel *${nama}* tidak ada. Lihat daftar: *${P()}getvar*`);
    return m.reply(`🔎 *${nama}*\n\n${s.vars[nama]}`);
  }
};

commands.delvar = {
  name: 'delvar', category: 'tools', owner: true,
  desc: '🗑️ Hapus variabel bot (owner)', usage: `${P()}delvar <nama>`,
  alias: ['hapusvar'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const nama = String(args[0] || '').toLowerCase();
    const s = ambilPengaturan();
    if (!nama || !(nama in s.vars)) return m.reply(`⚠️ Pakai: *${P()}delvar <nama>* (lihat daftar: *${P()}getvar*)`);
    delete s.vars[nama];
    db.save();
    return m.reply(`🗑️ Variabel *${nama}* dihapus.`);
  }
};

commands.listvar = {
  name: 'listvar', category: 'tools',
  desc: '📋 Daftar variabel bot', usage: `${P()}listvar`,
  alias: [],
  async run({ m }) {
    const s = ambilPengaturan();
    const kunci = Object.keys(s.vars);
    if (!kunci.length) return m.reply(`📋 Belum ada variabel. Owner bisa menambah dengan *${P()}setvar <nama> <nilai>*`);
    return m.reply(`📋 *VARIABEL BOT* (${kunci.length})\n\n` +
      kunci.map(k => `• *${k}* = ${String(s.vars[k]).slice(0, 40)}`).join('\n'));
  }
};

/* ---------------------- 2. SAKELAR PERINTAH (owner) ---------------------- */
commands.disable = {
  name: 'disable', category: 'tools', owner: true,
  desc: '🚫 Matikan sebuah perintah (owner)', usage: `${P()}disable <perintah>`,
  alias: ['matikanperintah'],
  async run({ m, args, registry }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const nama = String(args[0] || '').toLowerCase().replace(/^[.!#/]/, '');
    if (!nama) return m.reply(`🚫 Pakai: *${P()}disable <perintah>*\nContoh: *${P()}disable sticker*`);
    const cmd = registry && registry.get ? registry.get(nama) : null;
    if (!cmd) return m.reply(`⚠️ Perintah *${nama}* tidak dikenal. Cari dulu: *${P()}carifitur ${nama}*`);
    if (cmd.owner) return m.reply('🔒 Perintah owner tidak bisa dimatikan.');
    pengaturan.setCommandAktif(cmd.name, false);
    return m.reply(`🚫 Perintah *${P()}${cmd.name}* dimatikan. Hidupkan: *${P()}enable ${cmd.name}*`);
  }
};

commands.enable = {
  name: 'enable', category: 'tools', owner: true,
  desc: '✅ Hidupkan kembali sebuah perintah (owner)', usage: `${P()}enable <perintah>`,
  alias: ['hidupkanperintah'],
  async run({ m, args, registry }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const nama = String(args[0] || '').toLowerCase().replace(/^[.!#/]/, '');
    if (!nama) {
      const off = Object.keys(pengaturan.commandNonaktif());
      return m.reply(off.length
        ? `✅ Pakai: *${P()}enable <perintah>*\n\nSedang mati (${off.length}): ${off.slice(0, 30).join(', ')}`
        : `✅ Tidak ada perintah yang dimatikan.`);
    }
    const cmd = registry && registry.get ? registry.get(nama) : null;
    const namaAsli = cmd ? cmd.name : nama;
    pengaturan.setCommandAktif(namaAsli, true);
    return m.reply(`✅ Perintah *${P()}${namaAsli}* dihidupkan lagi.`);
  }
};

commands.fiturmati = {
  name: 'fiturmati', category: 'tools',
  desc: '📴 Daftar perintah yang dimatikan owner', usage: `${P()}fiturmati`,
  alias: ['perintahmati', 'cmdoff'],
  async run({ m }) {
    const off = Object.keys(pengaturan.commandNonaktif());
    if (!off.length) return m.reply('📴 Semua perintah aktif — tidak ada yang dimatikan.');
    return m.reply(`📴 *PERINTAH DIMATIKAN* (${off.length})\n\n${off.map(n => '• *' + P() + n + '*').join('\n')}\n\nOwner: *${P()}enable <perintah>*`);
  }
};

/* --------------------------- 3. INFO & SISTEM --------------------------- */
const WAKTU_MULAI = Date.now();

commands.hello = {
  name: 'hello', category: 'utama',
  desc: '👋 Sapaan cepat + info singkat bot', usage: `${P()}hello`,
  alias: ['hai', 'hi', 'halo', 'salam'],
  async run({ m }) {
    const menit = Math.floor((Date.now() - WAKTU_MULAI) / 60000);
    return m.reply(`👋 *Halo, ${String(m.pushName || 'kak')}!*\n\n` +
      `🤖 Bot: *${cfg.botName}*\n` +
      `⚡ Prefix: *${P()}*\n` +
      `⏱️ Aktif: ${menit < 60 ? menit + ' menit' : Math.floor(menit / 60) + ' jam ' + (menit % 60) + ' menit'}\n\n` +
      `📜 Menu: *${P()}menu*\n🔎 Cari fitur: *${P()}carifitur <kata>*`);
  }
};

commands.source = {
  name: 'source', category: 'utama',
  desc: '📦 Info sumber kode / repo bot', usage: `${P()}source`,
  alias: ['githubmode', 'repo', 'scbot'],
  async run({ m }) {
    const repo = 'https://github.com/eyaneyan717-png/eyanvers-bot';
    return m.reply(`📦 *SUMBER KODE*\n\n` +
      `Bot ini dibangun dari basis Baileys (WhatsApp Web) + Node.js.\n` +
      `Repo publik: ${repo}\n\n` +
      `🧩 Modul perintah: *${require('./index').size}* nama terdaftar\n` +
      `🔎 Cari perintah: *${P()}carifitur <kata>*\n` +
      `📊 Cakupan fitur: *${P()}cekfitur*`);
  }
};

commands.metrics = {
  name: 'metrics', category: 'tools',
  desc: '📈 Metrik runtime bot (memori, uptime, registry)', usage: `${P()}metrics`,
  alias: ['metrik', 'sisteminfo'],
  async run({ m }) {
    const mem = process.memoryUsage();
    const mb = (n) => (n / 1048576).toFixed(1) + ' MB';
    const up = process.uptime();
    const jam = Math.floor(up / 3600), mnt = Math.floor((up % 3600) / 60);
    const d = db.load();
    return m.reply(`📈 *METRIK BOT*\n────────────────────\n` +
      `⏱️ Uptime proses: ${jam}j ${mnt}m\n` +
      `🧠 RAM dipakai: ${mb(mem.rss)} (heap ${mb(mem.heapUsed)})\n` +
      `🧩 Registry perintah: ${require('./index').size}\n` +
      `👥 User tersimpan: ${Object.keys(d.users || {}).length}\n` +
      `👥 Grup tersimpan: ${Object.keys(d.groups || {}).length}\n` +
      `🖥️ Node: ${process.version} · ${process.platform}`);
  }
};

commands.countstats = {
  name: 'countstats', category: 'tools',
  desc: '🔢 Statistik pemakaian (hitung perintah/pesan)', usage: `${P()}countstats`,
  alias: ['statpemakaian', 'statistik'],
  async run({ m }) {
    const d = db.load();
    const s = d.stats || {};
    const perintah = Object.entries(s).filter(([k]) => k.startsWith('cmd:'));
    perintah.sort((a, b) => b[1] - a[1]);
    if (!perintah.length) return m.reply('🔢 Belum ada statistik pemakaian.');
    const total = perintah.reduce((a, [, n]) => a + n, 0);
    return m.reply(`🔢 *STATISTIK PEMAKAIAN*\n────────────────────\n` +
      `📨 Total perintah dijalankan: *${total}*\n` +
      `📊 Pesan masuk: *${s.messages || 0}*\n\n` +
      `🏆 *Terpopuler*\n` + perintah.slice(0, 10).map(([k, n], i) =>
        `${i + 1}. *${P()}${k.slice(4)}* — ${n}×`).join('\n'));
  }
};

commands.privacy = {
  name: 'privacy', category: 'utama',
  desc: '🔐 Kebijakan privasi singkat', usage: `${P()}privacy`,
  alias: ['privasi', 'kebijakanprivasi'],
  async run({ m }) {
    return m.reply(`🔐 *KEBIJAKAN PRIVASI*\n────────────────────\n` +
      `1. Bot hanya menyimpan yang dibutuhkan: nomor, nama panggilan, saldo game, dan pengaturan grup.\n` +
      `2. Tidak ada penjualan/pembagian data ke pihak ketiga.\n` +
      `3. Perintah AI meneruskan teksmu ke penyedia AI untuk diproses; jangan kirim data sensitif.\n` +
      `4. Owner bisa menghapus datamu: ketik *${P()}hapusdata* atau hubungi owner.\n` +
      `5. Riwayat singkat perintah disimpan agar menu *${P()}cepat* bekerja.`);
  }
};

commands.donation = {
  name: 'donation', category: 'utama',
  desc: '💝 Info dukungan/donasi untuk bot', usage: `${P()}donation`,
  alias: ['saweria', 'trakteer'],
  async run({ m }) {
    const s = db.settings();
    const link = (s.vars && s.vars.linkdonasi) || null;
    return m.reply(`💝 *DUKUNGAN*\n\n` +
      `Bot ini gratis dipakai. Kalau mau traktir owner:\n` +
      (link ? `🔗 ${link}\n` : `🔗 Owner belum mengisi link. Owner: *${P()}setvar linkdonasi <url>*\n`) +
      `\nTerima kasih sudah memakai *${cfg.botName}* 🙏`);
  }
};

/* ------------------------------- 4. GRUP ------------------------------- */
commands.groupbackup = {
  name: 'groupbackup', category: 'grup',
  desc: '💾 Simpan cadangan pengaturan grup', usage: `${P()}groupbackup`,
  alias: ['backupgrup', 'simpengaturan'],
  async run({ m }) {
    if (!grupSaja(m)) return;
    if (!(m.isAdmin || m.isOwner)) return m.reply('🔒 Hanya admin grup.');
    const g = db.group(m.chat);
    const salinan = {};
    for (const [k, v] of Object.entries(g)) {
      if (k === 'backup' || typeof v === 'function') continue;
      salinan[k] = JSON.parse(JSON.stringify(v === undefined ? null : v));
    }
    g.backup = { waktu: Date.now(), oleh: nomor(m.sender), data: salinan };
    db.save();
    return m.reply(`💾 *CADANGAN GRUP DIBUAT*\n\n${Object.keys(salinan).length} pengaturan disimpan.\nPulihkan: *${P()}grouprestore*`);
  }
};

commands.grouprestore = {
  name: 'grouprestore', category: 'grup',
  desc: '♻️ Pulihkan pengaturan grup dari cadangan', usage: `${P()}grouprestore`,
  alias: ['restoregrup', 'pulihkangrup'],
  async run({ m }) {
    if (!grupSaja(m)) return;
    if (!(m.isAdmin || m.isOwner)) return m.reply('🔒 Hanya admin grup.');
    const g = db.group(m.chat);
    if (!g.backup || !g.backup.data) return m.reply(`⚠️ Belum ada cadangan. Buat dulu: *${P()}groupbackup*`);
    Object.assign(g, JSON.parse(JSON.stringify(g.backup.data)));
    db.save();
    const kapan = new Date(g.backup.waktu || Date.now()).toLocaleString('id-ID');
    return m.reply(`♻️ *PENGATURAN DIPULIHKAN*\n\nDari cadangan ${kapan} oleh ${g.backup.oleh || '-'}.\n${Object.keys(g.backup.data).length} pengaturan kembali.`);
  }
};

commands.whois = {
  name: 'whois', category: 'tools',
  desc: '🕵️ Info singkat sebuah nomor/JID di bot ini', usage: `${P()}whois <nomor|@tag>`,
  alias: ['infonomor', 'ceknomor'],
  async run({ m, args }) {
    const target = (m.mentionedJid && m.mentionedJid[0]) ||
      (String(args[0] || '').match(/(\d{8,})/) || [])[1];
    if (!target) return m.reply(`🕵️ Pakai: *${P()}whois <nomor>* atau *${P()}whois @tag*\nContoh: *${P()}whois 628123456789*`);
    const jid = String(target).includes('@') ? String(target) : String(target).replace(/[^0-9]/g, '') + '@s.whatsapp.net';
    const n = nomor(jid);
    const d = db.load();
    const u = (d.users || {})[jid] || null;
    const grup = m.isGroup ? db.group(m.chat) : null;
    const diGrup = grup && Array.isArray(grup.memberCache) ? grup.memberCache.includes(n) : null;
    return m.reply(`🕵️ *WHOIS ${n}*\n────────────────────\n` +
      `📱 Nomor: ${n}\n` +
      `🧾 Format JID: ${jid}\n` +
      `💳 Saldo game: ${u ? '$' + Number(u.money || 0).toLocaleString('id-ID') : '_(belum terdaftar)_'}\n` +
      `🏅 Level: ${u ? (u.level || 1) : '-'}\n` +
      `🚫 Blacklist: ${((db.settings().blacklist || []).includes(n)) ? 'ya' : 'tidak'}` +
      (diGrup === null ? '' : `\n👥 Anggota grup ini: ${diGrup ? 'ya' : 'tidak'}`) +
      `\n\n_Data hanya dari basis data bot, bukan pelacakan._`);
  }
};

commands.feedback = {
  name: 'feedback', category: 'utama',
  desc: '📮 Kirim masukan/saran untuk bot', usage: `${P()}feedback <pesan>`,
  alias: ['saran', 'masukan'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`📮 Pakai: *${P()}feedback <pesan>*\nContoh: *${P()}feedback tambahkan fitur cek ongkir*`);
    const s = db.settings();
    s.feedback = s.feedback || [];
    s.feedback.push({ dari: nomor(m.sender), chat: m.chat, teks: teks.slice(0, 500), waktu: Date.now() });
    if (s.feedback.length > 300) s.feedback = s.feedback.slice(-300);
    db.save();
    return m.reply(`📮 *Terima kasih!* Masukanmu tersimpan (${s.feedback.length} total).\nOwner bisa membacanya lewat *${P()}bacasaran*.`);
  }
};

commands.bacasaran = {
  name: 'bacasaran', category: 'utama', owner: true,
  desc: '📬 Baca masukan pengguna (owner)', usage: `${P()}bacasaran`,
  alias: ['bacasaran', 'listfeedback'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const s = db.settings();
    const daftar = s.feedback || [];
    if (!daftar.length) return m.reply('📬 Belum ada masukan.');
    const hal = Math.max(1, parseInt(args[0] || '1', 10) || 1);
    const perHal = 10;
    const mulai = (hal - 1) * perHal;
    const potong = daftar.slice(-mulai - perHal, daftar.length - mulai).reverse();
    if (!potong.length) return m.reply(`📬 Halaman ${hal} kosong. Total ${daftar.length} masukan.`);
    return m.reply(`📬 *MASUKAN* (hal ${hal}/${Math.ceil(daftar.length / perHal)} · ${daftar.length} total)\n\n` +
      potong.map((f, i) => `${mulai + i + 1}. *${f.dari}* · ${new Date(f.waktu).toLocaleString('id-ID')}\n   ${f.teks}`).join('\n\n'));
  }
};

/* ----------------------------- 5. LAIN-LAIN ----------------------------- */
commands.say = {
  name: 'say', category: 'tools',
  desc: '🗣️ Bot mengulang teksmu', usage: `${P()}say <teks>`,
  alias: ['katakan', 'ulangi'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`🗣️ Pakai: *${P()}say <teks>*`);
    return m.reply(teks.slice(0, 1000));
  }
};

commands.rps = {
  name: 'rps', category: 'game',
  desc: '✊ Batu-gunting-kertas lawan bot', usage: `${P()}rps batu|gunting|kertas`,
  alias: ['suit', 'batuguntingkertas'],
  async run({ m, args }) {
    const pilihan = ['batu', 'gunting', 'kertas'];
    const p = String(args[0] || '').toLowerCase();
    if (!pilihan.includes(p)) return m.reply(`✊ *BATU GUNTING KERTAS*\n\nPilih: *${P()}rps batu* / *${P()}rps gunting* / *${P()}rps kertas*`);
    const bot = pilihan[Math.floor(Math.random() * 3)];
    const ikon = { batu: '✊', gunting: '✌️', kertas: '✋' };
    let hasil;
    if (p === bot) hasil = '🤝 Seri!';
    else if ((p === 'batu' && bot === 'gunting') || (p === 'gunting' && bot === 'kertas') || (p === 'kertas' && bot === 'batu')) hasil = '🎉 Kamu menang!';
    else hasil = '😅 Bot menang!';
    try { db.addStat('rps'); } catch (_) {}
    return m.reply(`✊ *BATU GUNTING KERTAS*\n\nKamu: ${ikon[p]} ${p}\nBot: ${ikon[bot]} ${bot}\n\n${hasil}`);
  }
};

/* --------------------- 6. ALIAS LINTAS MODUL (pasangAlias) --------------------- */
/* Nama yang di README bot lain dipakai untuk fitur yang di sini sudah ada dengan
   nama lain → didaftarkan sebagai alias, bukan duplikasi kode. */
const ALIAS_LINTAS = {
  video: 'ytmp4', fb: 'fbdl', facebook: 'fbdl', insta: 'igdl', ig: 'igdl',
  img: 'pinterest', image: 'pinterest', gambar: 'pinterest',
  stats: 'botstats', stat: 'botstats', data: 'botstats', metricsbot: 'botstats',
  test: 'ping', tes: 'ping',
  gemini: 'arenaai', deepseek: 'arenaai', gpt: 'arenaai', ask: 'ai', agent: 'ai',
  schedule: 'remind', jadwal: 'remind', reminder: 'remind',
  infogc: 'groupinfo', infogrup: 'groupinfo', gc: 'groupinfo',
  donation: 'donation', donate: 'donation'
};

function pasangAlias(registry) {
  let n = 0;
  for (const [alias, target] of Object.entries(ALIAS_LINTAS)) {
    if (alias === target) continue;
    if (registry.get(alias)) continue;          // sudah ada, jangan ditimpa
    const induk = registry.get(target);
    if (!induk) continue;
    registry.set(alias, induk);
    n++;
  }
  return n;
}

module.exports = { category: 'tools', commands, pasangAlias, ALIAS_LINTAS };
