'use strict';
/* ==========================================================================
 * BATCHLAIN2 — lanjutan panen katalog: nama perintah dari README + folder
 * plugin 600+ repo bot WhatsApp yang belum ada di bot ini.
 *
 *  1. TEKS & GAYA    : alay, styletext, tagme
 *  2. MODERASI GRUP  : antibadword, autoreply (ditegakkan di index.js)
 *  3. PERKAKAS       : shorten, advice, random, contacts, blocklist, jid,
 *                      plugins, getplugin, clear, settings, setbotpp, rename
 *  4. KARTU & REAKSI : simpcard, hornycard, slap, bonk, kill, crime
 *  5. ALIAS          : invite, feature(s), system, variable, stickermeme,
 *                      surah, screenshot, fish, resetprefix, setprefixbot
 * ========================================================================== */
const fs = require('fs');
const os = require('os');
const path = require('path');
const cfg = require('../config');
const db = require('../lib/database');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const nomorDari = (jid) => String(jid || '').split('@')[0].split(':')[0];
const isOwner = (m) => !!(m && (m.isOwner || (cfg.owner || []).includes(nomorDari(m.sender))));
const adminAtauOwner = (m) => !!(m.isAdmin || isOwner(m));
const commands = {};

/* ============================== 1. TEKS & GAYA ============================== */
const HURUF_ALAY = { a: '4', i: '1', e: '3', o: '0', s: '5', g: '9', t: '7', b: '8' };
commands.alay = {
  name: 'alay', category: 'tools',
  desc: '😎 Ubah teks jadi gaya "alay"', usage: `${P()}alay <teks>`,
  alias: ['alayin', 'gayaalay'],
  async run({ m, args }) {
    const teks = args.join(' ').trim();
    if (!teks) return m.reply(`😎 Pakai: *${P()}alay halo semua*`);
    let hasil = '';
    for (let i = 0; i < teks.length; i++) {
      const c = teks[i];
      const kecil = c.toLowerCase();
      let g = HURUF_ALAY[kecil] && Math.random() < 0.55 ? HURUF_ALAY[kecil] : c;
      if (/[a-z]/i.test(c) && Math.random() < 0.45) g = Math.random() < 0.5 ? g.toUpperCase() : g.toLowerCase();
      hasil += g;
    }
    return m.reply(`😎 *ALAY MODE*\n\n${hasil}`);
  }
};

commands.styletext = {
  name: 'styletext', category: 'tools',
  desc: '🎨 Tampilkan teks dalam beberapa gaya (fullwidth, smallcaps, dsb.)', usage: `${P()}styletext <teks>`,
  alias: ['gayateks', 'textstyle'],
  async run({ m, args }) {
    const t = args.join(' ').trim();
    if (!t) return m.reply(`🎨 Pakai: *${P()}styletext halo dunia*`);
    const full = t.replace(/[a-zA-Z0-9]/g, c => {
      const kode = c.charCodeAt(0);
      if (c >= 'a' && c <= 'z') return String.fromCharCode(0xFF41 + (kode - 97));
      if (c >= 'A' && c <= 'Z') return String.fromCharCode(0xFF21 + (kode - 65));
      if (c >= '0' && c <= '9') return String.fromCharCode(0xFF10 + (kode - 48));
      return c;
    });
    const kecil = t.replace(/[a-z]/g, c => 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘQʀꜱᴛᴜᴠᴡxʏᴢ'['abcdefghijklmnopqrstuvwxyz'.indexOf(c)] || c);
    const coret = [...t].map(c => c + '\u0336').join('');
    const spasi = t.toUpperCase().split('').join(' ');
    const balik = [...t].reverse().join('');
    return m.reply(`🎨 *GAYA TEKS*\n\n` +
      `• Normal: ${t}\n• Fullwidth: ${full}\n• Smallcaps: ${kecil}\n` +
      `• Coret: ${coret}\n• Berjarak: ${spasi}\n• Dibalik: ${balik}`);
  }
};

commands.tagme = {
  name: 'tagme', category: 'grup',
  desc: '🙋 Tandai dirimu sendiri di grup', usage: `${P()}tagme`,
  alias: ['tagself', 'panggilsaya'],
  async run({ m, sock }) {
    if (!m.isGroup) return m.reply('👥 Hanya untuk grup.');
    try {
      return sock.sendMessage(m.chat, { text: `🙋 @${nomorDari(m.sender)}`, mentions: [m.sender] }, { quoted: m.raw });
    } catch (_) {
      return m.reply(`🙋 ${nomorDari(m.sender)}`);
    }
  }
};

/* ============================ 2. MODERASI GRUP ============================ */
commands.antibadword = {
  name: 'antibadword', category: 'grup',
  desc: '🚫 Kelola kata terlarang grup (auto hapus)', usage: `${P()}antibadword tambah <kata> | hapus <kata> | list | on | off`,
  alias: ['antikata', 'badword', 'katakasar'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Hanya untuk grup.');
    const g = db.group(m.chat);
    g.bannedWords = Array.isArray(g.bannedWords) ? g.bannedWords : [];
    const sub = String(args[0] || '').toLowerCase();
    /* daftar boleh dilihat semua anggota; mengubah hanya admin/owner */
    if (['tambah', 'add', 'hapus', 'del', 'on', 'off'].includes(sub) && !adminAtauOwner(m)) {
      return m.reply('🔒 Hanya admin grup yang bisa mengubah daftar kata.');
    }
    if (sub === 'tambah' || sub === 'add') {
      const kata = String(args.slice(1).join(' ') || '').toLowerCase().trim();
      if (!kata) return m.reply(`🚫 Pakai: *${P()}antibadword tambah <kata>*`);
      if (g.bannedWords.includes(kata)) return m.reply(`⚠️ *${kata}* sudah ada di daftar.`);
      g.bannedWords.push(kata); db.save();
      return m.reply(`✅ Kata *${kata}* ditambahkan (${g.bannedWords.length} kata).`);
    }
    if (sub === 'hapus' || sub === 'del') {
      const kata = String(args.slice(1).join(' ') || '').toLowerCase().trim();
      if (!g.bannedWords.includes(kata)) return m.reply(`⚠️ *${kata}* tidak ada di daftar.`);
      g.bannedWords.splice(g.bannedWords.indexOf(kata), 1); db.save();
      return m.reply(`🗑️ Kata *${kata}* dihapus (${g.bannedWords.length} kata).`);
    }
    if (sub === 'on' || sub === 'off') {
      g.antibadword = sub === 'on'; db.save();
      return m.reply(`${sub === 'on' ? '✅ Anti badword AKTIF' : '🚫 Anti badword NONAKTIF'} untuk grup ini.`);
    }
    return m.reply(`🚫 *ANTI BADWORD* — ${g.antibadword ? 'AKTIF ✅' : 'NONAKTIF'}\n\n` +
      `Daftar (${g.bannedWords.length}): ${g.bannedWords.join(', ') || '_(kosong)_'}\n\n` +
      `Tambah: *${P()}antibadword tambah <kata>*\nHapus: *${P()}antibadword hapus <kata>*\n` +
      `Nyalakan: *${P()}antibadword on* · Matikan: *${P()}antibadword off*`);
  }
};

commands.autoreply = {
  name: 'autoreply', category: 'grup',
  desc: '🤖 Balasan otomatis grup untuk kata tertentu', usage: `${P()}autoreply tambah <kata> | <balasan>`,
  alias: ['autobalas', 'autorespon'],
  async run({ m, args }) {
    if (!m.isGroup) return m.reply('👥 Hanya untuk grup.');
    const g = db.group(m.chat);
    g.autoReply = g.autoReply || {};
    const sub = String(args[0] || '').toLowerCase();
    if (['tambah', 'add', 'hapus', 'del', 'on', 'off'].includes(sub) && !adminAtauOwner(m)) {
      return m.reply('🔒 Hanya admin grup yang bisa mengubah auto-reply.');
    }
    if (sub === 'tambah' || sub === 'add') {
      const isi = args.slice(1).join(' ');
      const [kata, ...sisa] = isi.split('|');
      const balas = sisa.join('|').trim();
      if (!kata.trim() || !balas) return m.reply(`🤖 Pakai: *${P()}autoreply tambah harga | Cek *.pricelist* ya*`);
      g.autoReply[kata.trim().toLowerCase()] = balas.slice(0, 400); db.save();
      return m.reply(`✅ Auto-reply *${kata.trim()}* disimpan.`);
    }
    if (sub === 'hapus' || sub === 'del') {
      const kata = String(args.slice(1).join(' ') || '').toLowerCase().trim();
      if (!g.autoReply[kata]) return m.reply(`⚠️ Tidak ada auto-reply untuk *${kata}*.`);
      delete g.autoReply[kata]; db.save();
      return m.reply(`🗑️ Auto-reply *${kata}* dihapus.`);
    }
    if (sub === 'on' || sub === 'off') {
      g.autoReplyAktif = sub === 'on'; db.save();
      return m.reply(`${sub === 'on' ? '✅ Auto-reply AKTIF' : '🚫 Auto-reply NONAKTIF'}.`);
    }
    const kunci = Object.keys(g.autoReply);
    return m.reply(`🤖 *AUTO-REPLY GRUP* — ${g.autoReplyAktif ? 'AKTIF ✅' : 'NONAKTIF'}\n\n` +
      (kunci.length ? kunci.map(k => `• *${k}* → ${String(g.autoReply[k]).slice(0, 50)}`).join('\n') : '_(belum ada)_') +
      `\n\nTambah: *${P()}autoreply tambah <kata> | <balasan>*\nNyalakan: *${P()}autoreply on*`);
  }
};

/* =============================== 3. PERKAKAS =============================== */
commands.shorten = {
  name: 'shorten', category: 'tools',
  desc: '🔗 Perpendek tautan (TinyURL, tanpa kunci)', usage: `${P()}shorten <url>`,
  alias: ['perpendek', 'tinyurl', 'linksingkat'],
  async run({ m, args }) {
    const url = String(args[0] || '').trim();
    if (!/^https?:\/\//i.test(url)) return m.reply(`🔗 Pakai: *${P()}shorten https://contoh.com/artikel-panjang*`);
    try {
      const r = await fetch('https://tinyurl.com/api-create.php?url=' + encodeURIComponent(url), { signal: AbortSignal.timeout(12000) });
      const pendek = (await r.text()).trim();
      if (!/^https?:\/\//.test(pendek)) return m.reply('⚠️ Layanan perpendek menolak tautan itu.');
      return m.reply(`🔗 *TAUTAN DIPERDEK*\n\n📎 Asli (${url.length} char):\n${url}\n\n✂️ Pendek:\n${pendek}`);
    } catch (e) {
      return m.reply('⚠️ Gagal memperpendek: ' + String(e.message).slice(0, 80));
    }
  }
};

const NASIHAT = [
  'Kerjakan yang paling kecil dulu; selesai itu obat cemas.',
  'Jangan bandingkan prosesmu dengan hasil akhir orang lain.',
  'Tidur cukup bukan kemalasan — itu investasi.',
  'Kalau bingung, tulis masalahnya. Tulisan memaksa kejujuran.',
  'Bilang "tidak" lebih cepat daripada berjanji lalu menghindar.',
  'Belajar satu hal baru hari ini, sekecil apa pun.',
  'Simpan 10% penghasilan sebelum kamu belanja.',
  'Minta bantuan itu keterampilan, bukan kelemahan.'
];
commands.advice = {
  name: 'advice', category: 'fun',
  desc: '💡 Nasihat acak singkat', usage: `${P()}advice`,
  alias: ['nasihat', 'saranhidup'],
  async run({ m }) {
    return m.reply('💡 *NASIHAT HARI INI*\n\n' + NASIHAT[Math.floor(Math.random() * NASIHAT.length)]);
  }
};

commands.random = {
  name: 'random', category: 'tools',
  desc: '🎲 Angka acak atau pilih satu dari daftar', usage: `${P()}random 1 100 | ${P()}random budi,ani,cepi`,
  alias: ['acak', 'pilih', 'randomnumber'],
  async run({ m, args }) {
    if (!args.length) return m.reply(`🎲 Pakai:\n• *${P()}random 1 100* → angka acak\n• *${P()}random budi, ani, cepi* → pilih satu`);
    const teks = args.join(' ');
    const duaAngka = teks.match(/^(\d+)\s+(\d+)$/);
    if (duaAngka) {
      let a = Number(duaAngka[1]), b = Number(duaAngka[2]);
      if (a > b) [a, b] = [b, a];
      const hasil = Math.floor(Math.random() * (b - a + 1)) + a;
      return m.reply(`🎲 Angka acak ${a}–${b}: *${hasil}*`);
    }
    const daftar = teks.split(/[,;]|\s+\/\s+/).map(x => x.trim()).filter(Boolean);
    if (daftar.length < 2) return m.reply(`🎲 Butuh minimal 2 pilihan, contoh: *${P()}random budi, ani*`);
    return m.reply(`🎲 Dari ${daftar.length} pilihan, terpilih: *${daftar[Math.floor(Math.random() * daftar.length)]}*`);
  }
};

commands.jid = {
  name: 'jid', category: 'tools',
  desc: '🆔 Tampilkan JID chat & pengirim', usage: `${P()}jid`,
  alias: ['idchat', 'chatid'],
  async run({ m }) {
    return m.reply(`🆔 *INFORMASI JID*\n────────────────────\n` +
      `💬 Chat: ${m.chat}\n👤 Kamu: ${m.sender}\n📛 Nomormu: ${nomorDari(m.sender)}\n` +
      `👥 Grup: ${m.isGroup ? 'ya' : 'tidak'}\n🔑 Admin: ${m.isAdmin ? 'ya' : 'tidak'}\n👑 Owner: ${isOwner(m) ? 'ya' : 'tidak'}`);
  }
};

commands.plugins = {
  name: 'plugins', category: 'tools',
  desc: '🧩 Daftar modul perintah (berkas commands/*.js)', usage: `${P()}plugins`,
  alias: ['listplugin', 'daftarplugin'],
  async run({ m }) {
    const dir = path.join(__dirname);
    const berkas = fs.readdirSync(dir).filter(f => f.endsWith('.js') && f !== 'index.js');
    const info = berkas.map(f => {
      try {
        const isi = fs.readFileSync(path.join(dir, f), 'utf8');
        const n = (isi.match(/^\s*(commands\.[a-zA-Z0-9_]+\s*=|name:\s*')/gm) || []).length;
        return { f, n };
      } catch (_) { return { f, n: 0 }; }
    }).sort((a, b) => b.n - a.n);
    return m.reply(`🧩 *MODUL PERINTAH* (${berkas.length} berkas)\n────────────────────\n` +
      info.slice(0, 30).map(x => `• ${x.f} — ~${x.n} entri`).join('\n') +
      `\n\nTotal perintah terdaftar: *${require('./index').size}*`);
  }
};

commands.getplugin = {
  name: 'getplugin', category: 'tools',owner: true,
  desc: '📄 Lihat potongan berkas modul (owner)', usage: `${P()}getplugin <nama.js> [baris]`,
  alias: ['bacaplugin', 'lihatplugin'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const nama = String(args[0] || '').replace(/[^a-zA-Z0-9_.-]/g, '');
    if (!nama) return m.reply(`📄 Pakai: *${P()}getplugin tekskit.js 1*`);
    const berkas = nama.endsWith('.js') ? nama : nama + '.js';
    const letak = path.join(__dirname, berkas);
    if (!letak.startsWith(__dirname) || !fs.existsSync(letak)) return m.reply('⚠️ Berkas tidak ditemukan.');
    const isi = fs.readFileSync(letak, 'utf8').split('\n');
    const mulai = Math.max(1, parseInt(args[1] || '1', 10) || 1);
    const potong = isi.slice(mulai - 1, mulai - 1 + 40).join('\n');
    return m.reply(`📄 *${berkas}* (baris ${mulai}–${Math.min(isi.length, mulai + 39)} dari ${isi.length})\n\`\`\`\n${potong.slice(0, 3200)}\n\`\`\``);
  }
};

commands.contacts = {
  name: 'contacts', category: 'tools', owner: true,
  desc: '📇 Ekspor daftar pengguna bot (owner)', usage: `${P()}contacts`,
  alias: ['eksporkontak', 'daftarpengguna'],
  async run({ m, sock }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const d = db.load();
    const users = Object.entries(d.users || {});
    if (!users.length) return m.reply('📇 Belum ada pengguna tersimpan.');
    const teks = users.map(([jid, u]) =>
      `${nomorDari(jid)}\t${u.name || '-'}\tlevel ${u.level || 1}\t$${u.money || 0}\t${u.premium ? 'premium' : 'gratis'}`).join('\n');
    return sock.sendMessage(m.chat, {
      document: Buffer.from(teks, 'utf8'), mimetype: 'text/plain',
      fileName: `pengguna-${new Date().toISOString().slice(0, 10)}.txt`,
      caption: `📇 ${users.length} pengguna bot`
    }, { quoted: m.raw });
  }
};

commands.blocklist = {
  name: 'blocklist', category: 'tools', owner: true,
  desc: '🚷 Daftar nomor yang diblokir di WhatsApp (owner)', usage: `${P()}blocklist`,
  alias: ['daftarblockir', 'wablocklist'],
  async run({ m, sock }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    try {
      if (typeof sock.fetchBlocklist !== 'function') return m.reply('⚠️ Klien WhatsApp ini tidak mendukung daftar blokir.');
      const d = await sock.fetchBlocklist();
      if (!d || !d.length) return m.reply('🚷 Tidak ada nomor yang diblokir.');
      return m.reply(`🚷 *DAFTAR BLOKIR WHATSAPP* (${d.length})\n\n${d.map(x => '• ' + nomorDari(x)).join('\n')}`);
    } catch (e) {
      return m.reply('⚠️ Gagal membaca daftar blokir: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.clear = {
  name: 'clear', category: 'tools',
  desc: '🧹 Bersihkan sesi game & berkas sementara', usage: `${P()}clear`,
  alias: ['bersihkan', 'clearsesi'],
  async run({ m }) {
    let sesi = 0;
    try {
      const games = require('../lib/games');
      if (games.sessions) { sesi = games.sessions.size; games.sessions.clear(); }
    } catch (_) {}
    let berkas = 0;
    try {
      const tmp = os.tmpdir();
      for (const f of fs.readdirSync(tmp)) {
        if (!/^(upl-|stc-|med-|eyan|tmp-)/.test(f)) continue;
        try { fs.unlinkSync(path.join(tmp, f)); berkas++; } catch (_) {}
      }
    } catch (_) {}
    return m.reply(`🧹 *DIBERSIHKAN*\n\n🎮 Sesi game dihapus: ${sesi}\n📦 Berkas sementara: ${berkas}`);
  }
};

commands.settings = {
  name: 'settings', category: 'grup',
  desc: '⚙️ Ringkasan setelan bot & grup ini', usage: `${P()}settings`,
  alias: ['setelan', 'pengaturan'],
  async run({ m }) {
    const s = db.settings();
    const g = m.isGroup ? db.group(m.chat) : null;
    const nyala = (v) => v ? '✅' : '⛔';
    let teks = `⚙️ *SETELAN BOT*\n────────────────────\n` +
      `🤖 Nama: ${cfg.botName}\n🔣 Prefix: ${(s.prefix || cfg.prefix).join(' ')}\n` +
      `🌍 Mode: ${s.public ? 'publik' : 'self'}\n` +
      `👑 Owner: ${(cfg.owner || []).map(nomorDari).join(', ') || '-'}\n` +
      `👥 User: ${Object.keys(db.load().users || {}).length} · Grup: ${Object.keys(db.load().groups || {}).length}\n`;
    if (g) {
      teks += `\n⚙️ *SETELAN GRUP*\n` +
        `welcome ${nyala(g.welcome)} · left ${nyala(g.left)} · antilink ${nyala(g.antilink)} · ` +
        `antispam ${nyala(g.antispam)} · antitoxic ${nyala(g.antitoxic)} · antibadword ${nyala(g.antibadword)} · ` +
        `autoreply ${nyala(g.autoReplyAktif)} · mute ${nyala(g.mute)}\n`;
    }
    return m.reply(teks);
  }
};

commands.setbotpp = {
  name: 'setbotpp', category: 'tools', owner: true,
  desc: '🖼️ Ganti foto profil bot (owner)', usage: `${P()}setbotpp (balas foto)`,
  alias: ['setprofile', 'gantibotpp'],
  async run({ m, sock }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const q = m.quoted || {};
    if (!q.imageMessage) return m.reply(`🖼️ Balas sebuah foto dengan *${P()}setbotpp*`);
    try {
      const unduh = require('../lib/unduh-media');
      const buf = await unduh.ambilBuffer({ imageMessage: q.imageMessage }, m.raw?.key, sock);
      const jid = (sock.user && sock.user.id) || cfg.botNumber || m.sender;
      await sock.updateProfilePicture(jid, buf);
      return m.reply('✅ Foto profil bot diperbarui.');
    } catch (e) {
      return m.reply('⚠️ Gagal mengganti foto profil: ' + String(e.message).slice(0, 70));
    }
  }
};

commands.rename = {
  name: 'rename', category: 'tools', owner: true,
  desc: '✏️ Ganti nama bot yang tampil di menu (owner)', usage: `${P()}rename <nama>`,
  alias: ['setnamebot', 'gantinama'],
  async run({ m, args }) {
    if (!isOwner(m)) return m.reply('🔒 Khusus owner.');
    const nama = args.join(' ').trim();
    if (!nama) return m.reply(`✏️ Nama sekarang: *${cfg.botName}*\nUbah: *${P()}rename Nama Baru*`);
    const s = db.settings();
    s.botName = nama.slice(0, 30); db.save();
    return m.reply(`✏️ Nama bot diubah menjadi *${s.botName}*.\n_Berjalan penuh setelah bot restart._`);
  }
};

/* ============================ 4. KARTU & REAKSI ============================ */
function kartuSvg(judul, nama, warna) {
  const esc = (s) => String(s || '').replace(/[<>&"']/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;' }[c]));
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${warna[0]}"/><stop offset="100%" stop-color="${warna[1]}"/>
    </linearGradient></defs>
    <rect width="640" height="360" fill="url(#g)"/>
    <rect x="18" y="18" width="604" height="324" fill="none" stroke="#ffffff" stroke-width="4" rx="18" opacity="0.6"/>
    <text x="320" y="130" text-anchor="middle" font-family="Verdana,sans-serif" font-size="46" font-weight="bold" fill="#ffffff">${esc(judul)}</text>
    <text x="320" y="210" text-anchor="middle" font-family="Verdana,sans-serif" font-size="38" fill="#fdfdfd">${esc(String(nama).slice(0, 22))}</text>
    <text x="320" y="300" text-anchor="middle" font-family="Verdana,sans-serif" font-size="18" fill="#ffffff" opacity="0.8">${esc(cfg.botName || 'EYANVERS')}</text>
  </svg>`);
}

commands.simpcard = {
  name: 'simpcard', category: 'fun',
  desc: '💘 Kartu "simp" iseng untuk temanmu', usage: `${P()}simpcard [@tag|nama]`,
  alias: ['simpcard2'],
  async run({ m, args }) {
    const nama = (m.mentionedJid && m.mentionedJid[0]) ? nomorDari(m.mentionedJid[0]) : (args.join(' ') || 'kamu');
    const sharp = require('sharp');
    const buf = await sharp(kartuSvg('SIMP CARD', nama, ['#e11d48', '#7c3aed'])).png().toBuffer();
    return m.reply({ image: buf, caption: `💘 Tingkat simp 100% untuk ${nama}` });
  }
};

commands.hornycard = {
  name: 'hornycard', category: 'fun',
  desc: '🔥 Kartu iseng "horny level" (bercanda)', usage: `${P()}hornycard [@tag|nama]`,
  alias: ['hornycard2'],
  async run({ m, args }) {
    const nama = (m.mentionedJid && m.mentionedJid[0]) ? nomorDari(m.mentionedJid[0]) : (args.join(' ') || 'kamu');
    const sharp = require('sharp');
    const buf = await sharp(kartuSvg('HORNY CARD', nama, ['#f59e0b', '#b91c1c'])).png().toBuffer();
    return m.reply({ image: buf, caption: `🔥 Level 999 — jangan serius, ini cuma bercanda 😅` });
  }
};

function reaksi(nama, judul, aksi, emoji = '✨') {
  commands[nama] = {
    name: nama, category: 'fun',
    desc: `${emoji} ${judul}`, usage: `${P()}${nama} [@tag]`,
    alias: [],
    async run({ m, args, sock }) {
      const target = (m.mentionedJid && m.mentionedJid[0]) ? nomorDari(m.mentionedJid[0]) : (args.join(' ') || '');
      const pelaku = nomorDari(m.sender);
      const kalimat = [
        `${pelaku} ${aksi} ${target || 'angin'} ${emoji}`,
        `${pelaku} ${aksi} ${target || 'bayangannya sendiri'} ${emoji}`,
        `${pelaku} ${aksi} ${target || 'kursi kosong'} tanpa ampun ${emoji}`
      ];
      const teks = `*${judul.toUpperCase()}*\n\n` + kalimat[Math.floor(Math.random() * kalimat.length)];
      if (m.isGroup) return sock.sendMessage(m.chat, { text: teks, mentions: target ? [target + '@s.whatsapp.net'] : [] }, { quoted: m.raw });
      return m.reply(teks);
    }
  };
}
reaksi('slap', 'Tampar', 'menampar', '👋');
reaksi('bonk', 'Bonk', 'membonk', '🔨');
reaksi('kill', 'Habisi', 'menghabisi', '💀');
reaksi('crime', 'Kejahatan', 'melakukan kejahatan pada', '🕵️');

/* ================================= 5. ALIAS ================================= */
const ALIAS_LAIN2 = {
  invite: 'grouplink', feature: 'cekfitur', features: 'cekfitur', system: 'metrics',
  variable: 'setvar', stickermeme: 'smeme', surah: 'quran', screenshot: 'ssweb',
  fish: 'mancing', resetprefix: 'setprefix', setprefixbot: 'setprefix',
  listban: 'listbanchat', unblock: 'unbanchat', bacares: 'getplugin',
  totaluser: 'metrics', totals: 'metrics'
};

function pasangAlias(registry) {
  let n = 0;
  for (const [alias, target] of Object.entries(ALIAS_LAIN2)) {
    if (alias === target || registry.get(alias)) continue;
    const induk = registry.get(target);
    if (!induk) continue;
    registry.set(alias, induk);
    n++;
  }
  return n;
}

module.exports = { category: 'tools', commands, pasangAlias, ALIAS_LAIN2 };
