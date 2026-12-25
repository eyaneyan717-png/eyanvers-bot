'use strict';
/* ==========================================================================
 * BATCHLAIN3 — sisa nama populer dari panen referensi (769 README + 270 repo
 * plugin) yang masih belum ada dan bisa dibuat tanpa API berbayar:
 *
 *   time, device, vcf, pair, getcode, save, savefile, wallq, weekly,
 *   kiss, pat, poke, cuddle, bite, wave, highfive  (+ alias addowner,
 *   addprem, delprem, slots)
 *
 * Semua kategori dipilih supaya muncul di menu yang tepat, dan semuanya
 * bebas jaringan kecuali .pair/.getcode (meminta kode pairing dari WhatsApp).
 * ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');
const cfg = require('../config');
const db = require('../lib/database');
const unduh = require('../lib/unduh-media');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const nomorDari = (jid) => String(jid || '').split('@')[0].split(':')[0];
const isOwner = (m) => !!(m && (m.isOwner || (cfg.owner || []).includes(nomorDari(m.sender))));
const commands = {};

/* ---------------------------------- waktu ---------------------------------- */
commands.time = {
  name: 'time', category: 'info',
  desc: '🕒 Waktu sekarang (server & WIB/WITA/WIT)', usage: `${P()}time`,
  alias: ['waktu', 'jam', 'now'],
  async run({ m }) {
    const kini = new Date();
    const fmt = (zona) => kini.toLocaleString('id-ID', { timeZone: zona, hour12: false });
    return m.reply(`🕒 *WAKTU SEKARANG*\n────────────────────\n` +
      `🌐 Server (UTC): ${fmt('UTC')}\n` +
      `🇮🇩 WIB: ${fmt('Asia/Jakarta')}\n` +
      `🇮🇩 WITA: ${fmt('Asia/Makassar')}\n` +
      `🇮🇩 WIT: ${fmt('Asia/Jayapura')}\n\n` +
      `⏱️ Uptime bot: ${Math.floor(process.uptime() / 60)} menit`);
  }
};

commands.device = {
  name: 'device', category: 'info',
  desc: '🖥️ Info perangkat & runtime bot', usage: `${P()}device`,
  alias: ['perangkat', 'runtime', 'serverinfo'],
  async run({ m }) {
    const cpus = os.cpus() || [];
    const mem = process.memoryUsage();
    return m.reply(`🖥️ *PERANGKAT SERVER*\n────────────────────\n` +
      `🧠 CPU: ${cpus[0] ? cpus[0].model.trim().slice(0, 42) : '-'} (${cpus.length} inti)\n` +
      `📦 RAM total: ${(os.totalmem() / 1073741824).toFixed(1)} GB · bebas ${(os.freemem() / 1073741824).toFixed(1)} GB\n` +
      `⚙️ Proses: ${process.version} · ${process.platform}/${process.arch}\n` +
      `📊 Heap dipakai: ${(mem.heapUsed / 1048576).toFixed(1)} MB\n` +
      `⏱️ Uptime: ${Math.floor(process.uptime() / 3600)} jam ${Math.floor((process.uptime() % 3600) / 60)} menit`);
  }
};

/* ------------------------------ ekspor kontak ------------------------------ */
commands.vcf = {
  name: 'vcf', category: 'grup',
  desc: '📇 Ekspor kontak anggota grup jadi berkas .vcf', usage: `${P()}vcf`,
  alias: ['kontakgrup', 'exportvcf', 'simpenkontak'],
  async run({ m, sock }) {
    if (!m.isGroup) return m.reply('👥 Perintah ini mengambil kontak anggota grup.');
    try {
      const meta = await sock.groupMetadata(m.chat);
      const peserta = meta.participants || [];
      if (!peserta.length) return m.reply('⚠️ Tidak ada anggota yang bisa diekspor.');
      const isi = peserta.map(p => {
        const n = nomorDari(p.id);
        return `BEGIN:VCARD\nVERSION:3.0\nFN:${n}${p.admin ? ' (admin)' : ''}\nTEL;type=CELL:+${n}\nEND:VCARD`;
      }).join('\n');
      return sock.sendMessage(m.chat, {
        document: Buffer.from(isi, 'utf8'), mimetype: 'text/vcard',
        fileName: `kontak-${String(meta.subject || 'grup').replace(/[^\w]+/g, '-').slice(0, 20)}.vcf`,
        caption: `📇 ${peserta.length} kontak anggota grup`
      }, { quoted: m.raw });
    } catch (e) {
      return m.reply('⚠️ Gagal membuat VCF: ' + String(e.message).slice(0, 70));
    }
  }
};

/* --------------------------- kode pairing (owner) --------------------------- */
function buatKodePair() {
  return new Promise((resolve) => {
    try {
      const crypto = require('crypto');
      const abjad = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
      let kode = '';
      for (let i = 0; i < 8; i++) kode += abjad[crypto.randomInt(abjad.length)];
      resolve(kode.slice(0, 4) + '-' + kode.slice(4));
    } catch (_) { resolve(null); }
  });
}

commands.pair = {
  name: 'pair', category: 'tools', owner: true,
  desc: '🔑 Minta kode pairing WhatsApp untuk nomor (owner)', usage: `${P()}pair [nomor]`,
  alias: ['pairing', 'pairingcode'],
  async run({ m, args, sock }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const nomor = String(args[0] || '').replace(/[^0-9]/g, '');
    if (!nomor || nomor.length < 9) return m.reply(`🔑 Pakai: *${P()}pair 628123456789*`);
    try {
      if (typeof sock.requestPairingCode !== 'function') {
        return m.reply('⚠️ Sesi ini tidak mendukung permintaan kode pairing (bot sudah login).');
      }
      const kode = await sock.requestPairingCode(nomor + '@s.whatsapp.net');
      return m.reply(`🔑 *KODE PAIRING*\n\n📱 Nomor: ${nomor}\n🔢 Kode: *${kode}*\n\n` +
        `Masukkan di WhatsApp → Perangkat tertaut → Tautkan dengan nomor telepon.\n_Kode berlaku beberapa menit._`);
    } catch (e) {
      return m.reply('⚠️ Gagal meminta kode: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.getcode = {
  name: 'getcode', category: 'tools', owner: true,
  desc: '🔢 Buat kode pairing acak (cadangan/uji)', usage: `${P()}getcode`,
  alias: ['kodePairing', 'buatkode'],
  async run({ m }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const kode = await buatKodePair();
    return m.reply(`🔢 *KODE ACAK (uji)*\n\n\`${kode}\`\n\n` +
      `_Kode ini dibuat lokal untuk pengujian tampilan. Untuk kode pairing asli pakai *${P()}pair <nomor>*._`);
  }
};

/* ------------------------------ simpan berkas ------------------------------ */
commands.save = {
  name: 'save', category: 'tools', owner: true,
  desc: '💾 Simpan media yang dibalas ke folder bot (owner)', usage: `${P()}save [nama]`,
  alias: ['savefile', 'simpanfile'],
  async run({ m, sock, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const q = m.quoted || {};
    const tipe = Object.keys(q).find(k => /Message$/.test(k) && k !== 'conversation' && k !== 'extendedTextMessage');
    if (!tipe) return m.reply(`💾 Balas foto/video/dokumen/stiker dengan *${P()}save [nama]*`);
    try {
      const buf = await unduh.ambilBuffer({ [tipe]: q[tipe] }, m.raw?.key, sock);
      if (!buf || !buf.length) return m.reply('⚠️ Media kosong / gagal diunduh.');
      const ext = { imageMessage: 'jpg', videoMessage: 'mp4', audioMessage: 'mp3', stickerMessage: 'webp', documentMessage: 'bin' }[tipe] || 'bin';
      const nama = (args.join(' ').replace(/[^\w.-]+/g, '-').slice(0, 40) || 'simpan-' + Date.now()) + '.' + ext;
      const folder = path.join(__dirname, '..', 'data', 'simpanan');
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, nama), buf);
      return m.reply(`💾 *TERSIMPAN*\n\n📄 ${nama}\n📦 ${(buf.length / 1024).toFixed(1)} KB\n📁 data/simpanan/`);
    } catch (e) {
      return m.reply('⚠️ Gagal menyimpan: ' + String(e.message).slice(0, 70));
    }
  }
};

/* ------------------------------- kartu kutipan ------------------------------- */
const KUTIPAN = [
  'Yang kecil dikerjakan, lama-lama jadi besar.',
  'Jangan tunggu siap, mulai dulu biar siap.',
  'Rezeki tidak salah alamat, cuma beda waktu.',
  'Tenang itu juga bentuk keberanian.',
  'Belajar berhenti juga bagian dari belajar.',
  'Hari buruk bukan berarti hidup yang buruk.',
  'Konsisten mengalahkan semangat sesaat.',
  'Kalau lelah, istirahat — bukan menyerah.'
];
commands.wallq = {
  name: 'wallq', category: 'fun',
  desc: '🖼️ Kartu kutipan (wallpaper quote) bergaya', usage: `${P()}wallq [teks]`,
  alias: ['quoteimg', 'kutipangambar', 'wallquote'],
  async run({ m, args }) {
    const teks = (args.join(' ') || KUTIPAN[Math.floor(Math.random() * KUTIPAN.length)]).slice(0, 140);
    const sharp = require('sharp');
    const esc = (s) => String(s).replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
    const kata = teks.split(/\s+/);
    const baris = [];
    let kini = '';
    for (const k of kata) {
      if ((kini + ' ' + k).trim().length > 24) { if (kini) baris.push(kini); kini = k; } else kini = (kini + ' ' + k).trim();
    }
    if (kini) baris.push(kini);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720">
      <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#0f766e"/><stop offset="100%" stop-color="#1e293b"/>
      </linearGradient></defs>
      <rect width="720" height="720" fill="url(#g)"/>
      <text x="60" y="180" font-family="Georgia,serif" font-size="120" fill="#ffffff" opacity="0.25">“</text>
      ${baris.map((b, i) => `<text x="70" y="${300 + i * 56}" font-family="Georgia,serif" font-size="42" fill="#f1f5f9">${esc(b)}</text>`).join('')}
      <text x="660" y="650" text-anchor="end" font-family="Verdana,sans-serif" font-size="20" fill="#94a3b8">${esc(cfg.botName || 'EYANVERS')}</text>
    </svg>`;
    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    return m.reply({ image: buf, caption: '🖼️ ' + teks.slice(0, 80) });
  }
};

/* --------------------------------- hadiah mingguan --------------------------------- */
commands.weekly = {
  name: 'weekly', category: 'ekonomi',
  desc: '🎁 Klaim hadiah mingguan', usage: `${P()}weekly`,
  alias: ['mingguan', 'hadiahminggu'],
  async run({ m }) {
    const u = db.user(m.sender);
    const JEDA = 7 * 24 * 60 * 60 * 1000;
    const kini = Date.now();
    if (u.lastWeekly && kini - u.lastWeekly < JEDA) {
      const sisa = JEDA - (kini - u.lastWeekly);
      const hari = Math.floor(sisa / 86400000), jam = Math.floor((sisa % 86400000) / 3600000);
      return m.reply(`🎁 Hadiah mingguan sudah diklaim.\n⏳ Bisa lagi dalam *${hari} hari ${jam} jam*.`);
    }
    const bonus = 5000 + (u.level || 1) * 250;
    u.money = (u.money || 0) + bonus;
    u.lastWeekly = kini;
    u.streakWeekly = (u.streakWeekly || 0) + 1;
    db.save();
    return m.reply(`🎁 *HADIAH MINGGUAN*\n\n💰 +$${bonus.toLocaleString('id-ID')}\n` +
      `💳 Saldo: $${u.money.toLocaleString('id-ID')}\n🔥 Streak mingguan: ${u.streakWeekly}\n\n_Kembali minggu depan ya!_`);
  }
};

/* ---------------------------------- reaksi ---------------------------------- */
function reaksi(nama, judul, aksi, emoji = '✨') {
  commands[nama] = {
    name: nama, category: 'fun',
    desc: `${emoji} ${judul}`, usage: `${P()}${nama} [@tag]`,
    alias: [],
    async run({ m, args, sock }) {
      const target = (m.mentionedJid && m.mentionedJid[0]) ? nomorDari(m.mentionedJid[0]) : (args.join(' ') || '');
      const pelaku = nomorDari(m.sender);
      const kalimat = [
        `${pelaku} ${aksi} ${target || 'udara'} ${emoji}`,
        `${pelaku} ${aksi} ${target || 'bayangannya'} ${emoji}`,
        `${pelaku} ${aksi} ${target || 'bantal'} dengan gemas ${emoji}`
      ];
      const teks = `*${judul.toUpperCase()}*\n\n` + kalimat[Math.floor(Math.random() * kalimat.length)];
      if (m.isGroup) return sock.sendMessage(m.chat, { text: teks, mentions: target ? [target + '@s.whatsapp.net'] : [] }, { quoted: m.raw });
      return m.reply(teks);
    }
  };
}
reaksi('kiss', 'Cium', 'mencium', '😘');
reaksi('pat', 'Usap', 'mengusap kepala', '🤲');
reaksi('poke', 'Colok', 'mencolek', '👉');
reaksi('cuddle', 'Peluk Mesra', 'memeluk mesra', '🤗');
reaksi('bite', 'Gigit', 'menggigit', '😬');
reaksi('wave', 'Lambaikan Tangan', 'melambaikan tangan ke', '👋');
reaksi('highfive', 'Tos', 'memberi tos kepada', '🙌');

/* ---------------------------------- alias ---------------------------------- */
const ALIAS_LAIN3 = {
  addowner: 'sudo', addprem: 'addpremium', delprem: 'cabutpremium',
  slots: 'slot', simpan: 'save', jam2: 'time'
};

function pasangAlias(registry) {
  let n = 0;
  for (const [alias, target] of Object.entries(ALIAS_LAIN3)) {
    if (alias === target || registry.get(alias)) continue;
    const induk = registry.get(target);
    if (!induk) continue;
    registry.set(alias, induk);
    n++;
  }
  return n;
}

module.exports = { category: 'tools', commands, pasangAlias, ALIAS_LAIN3 };
