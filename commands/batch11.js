'use strict';
/* ================= BATCH 11: GRUP ADMIN + MEDIA + SISTEM =================
 * GRUP ADMIN : totag, promoteall, demoteall, setpp, introgrup, notifadmin
 * WARN SISTEM: unwarn, listwarn, resetwarn
 * MEDIA      : trim, slowmo, fastmo, reverse, audio2text, text2audio
 * HIBURAN    : cantik, ganteng, mirip, sifat, matabatin
 * SISTEM     : version, serverinfo, debug
 */
const cfg = require('../config');
const db = require('../lib/database');
const { isOwner } = require('../lib/utils');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile } = require('child_process');

const P = () => cfg.prefix[0];
const OWNER = m => m.isOwner || isOwner(m.sender, cfg);
const tag = require('../lib/tag');

/* ---------- ambil admin grup ---------- */
async function ambilAdmin(sock, chat, pi) {
  const g = await sock.groupMetadata(chat).catch(() => null);
  if (!g) throw new Error('Bukan grup / gagal ambil metadata');
  /* p.id bisa berupa LID (angka acak) -> selalu ubah ke nomor telepon. */
  const adminPeserta = g.participants.filter(p => p.admin === 'admin' || p.admin === 'superadmin');
  const biasaPeserta = g.participants.filter(p => !p.admin);
  const { jids: admins } = await tag.daftarTag(sock, adminPeserta);
  const { jids: biasa } = await tag.daftarTag(sock, biasaPeserta);
  const sayaNomor = String(sock.user?.id || '').split(':')[0].split('@')[0];
  const sayaParticipant = g.participants.find(p => tag.nomorPeserta(p).split('@')[0] === sayaNomor || String(p.id).split(':')[0].split('@')[0] === sayaNomor);
  const sayaAdmin = !!(sayaParticipant?.admin);
  if (!admins.includes(pi) && !sayaAdmin) throw new Error('Kamu bukan admin grup');
  if (!sayaAdmin) throw new Error('Bot bukan admin di grup ini — jadikan admin dulu');
  return { g, admins, biasa };
}

/* ---------- ffmpeg helper untuk media ---------- */
const tmpf = ext => path.join(os.tmpdir(), 'b11-' + Date.now() + '-' + Math.floor(Math.random() * 1e6) + '.' + ext);
/* FIX: dulu memanggil 'ffmpeg' telanjang dari PATH. Bila sistem tak punya
   ffmpeg, semua fitur media di batch ini mati. Sekarang pakai ffmpeg-static
   (sudah jadi dependency npm) supaya tidak butuh instalasi sistem. */
const FF_BIN = (() => { try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; } })();
const ff = args => new Promise((ok, no) => execFile(FF_BIN, args, { timeout: 120000, maxBuffer: 20 * 1024 * 1024 }, e => (e ? no(e) : ok())));

module.exports = {
  category: 'grup',
  commands: {
    /* ================= GRUP ADMIN ================= */
    totag: {
      name: 'totag', desc: '📢 Tag semua member dengan pesan (tanpa menampilkan tag)', usage: 'totag <pesan>',
      alias: ['tagallhidden', 'hidetagmsg'], minAdmin: true,
      async run({ sock, m, arg }) {
        if (!m.isGroup) return m.reply('Khusus grup');
        try {
          const { g } = await ambilAdmin(sock, m.chat, m.sender);
          // Bangun tag dari nomor telepon, bukan LID, supaya tidak muncul angka acak.
          const { jids: semua, dilewati } = await tag.daftarTag(sock, g.participants);
          const teks = (arg || `📢 Pengumuman dari ${m.pushName || 'admin'}`) +
            (dilewati ? `\n\n_(${dilewati} member tanpa nomor publik dilewati)_` : '');
          await sock.sendMessage(m.chat, { text: teks, mentions: semua });
          await m.react('📢');
          return;
        } catch (e) { return m.reply('❌ ' + e.message); }
      }
    },

    promoteall: {
      name: 'promoteall', desc: '⬆️ Jadikan SEMUA member admin (owner/admin)', usage: 'promoteall',
      alias: ['alladmin'], minAdmin: true,
      async run({ sock, m }) {
        if (!m.isGroup) return m.reply('Khusus grup');
        if (!OWNER(m) && !m.isAdmin) return m.reply('Khusus admin grup atau owner bot');
        await m.reply('⬆️ Menjadikan semua member admin...');
        try {
          const { g, biasa } = await ambilAdmin(sock, m.chat, m.sender);
          if (!biasa.length) return m.reply('Semua orang sudah admin ✅');
          let ok = 0, gagal = 0;
          for (const p of biasa.slice(0, 50)) {
            try { await sock.groupParticipantsUpdate(m.chat, [p], 'promote'); ok++; } catch (_) { gagal++; }
            await new Promise(r => setTimeout(r, 350));
          }
          return m.reply(`⬆️ *PROMOTE SELESAI*\n✅ Berhasil: ${ok}\n❌ Gagal: ${gagal}${biasa.length > 50 ? '\n⚠️ Dibatasi 50 orang per perintah (anti-flood)' : ''}`);
        } catch (e) { return m.reply('❌ ' + e.message); }
      }
    },

    demoteall: {
      name: 'demoteall', desc: '⬇️ Turunkan SEMUA admin jadi member (owner)', usage: 'demoteall',
      alias: ['allmember'], minAdmin: true,
      async run({ sock, m }) {
        if (!m.isGroup) return m.reply('Khusus grup');
        if (!OWNER(m)) return m.reply('Khusus owner bot (risiko tinggi)');
        await m.reply('⬇️ Menurunkan semua admin...');
        try {
          const { admins } = await ambilAdmin(sock, m.chat, m.sender);
          const saya = (sock.user?.id || '').split(':')[0] + '@s.whatsapp.net';
          const target = admins.filter(a => a.split('@')[0] !== saya.split('@')[0]);
          if (!target.length) return m.reply('Tidak ada admin lain');
          let ok = 0, gagal = 0;
          for (const p of target.slice(0, 50)) {
            try { await sock.groupParticipantsUpdate(m.chat, [p], 'demote'); ok++; } catch (_) { gagal++; }
            await new Promise(r => setTimeout(r, 350));
          }
          return m.reply(`⬇️ *DEMOTE SELESAI*\n✅ Berhasil: ${ok}\n❌ Gagal: ${gagal}`);
        } catch (e) { return m.reply('❌ ' + e.message); }
      }
    },

    setpp: {
      name: 'setpp', desc: '🖼️ Ganti foto profil grup (reply gambar)', usage: 'setpp (reply gambar)', minAdmin: true,
      alias: ['setppgc', 'fotogrup'], minAdminOnly: true,
      async run({ sock, m }) {
        if (!m.isGroup) return m.reply('Khusus grup');
        if (!m.isAdmin && !OWNER(m)) return m.reply('Khusus admin grup');
        if (!m.quoted) return m.reply(`Balas gambar dengan *${P()}setpp*`);
        if (!/image/i.test(m.quoted.type || '')) return m.reply('Itu bukan gambar');
        await m.react('🖼️');
        try {
          const buf = await m.quoted.download();
          if (!buf) return m.reply('Gagal unduh gambar');
          const tmp = tmpf('jpg');
          fs.writeFileSync(tmp, buf);
          await sock.updateProfilePicture(m.chat, { url: tmp });
          try { fs.unlinkSync(tmp); } catch (_) {}
          return m.reply('✅ Foto profil grup diganti!');
        } catch (e) { return m.reply('❌ Gagal: ' + e.message.slice(0, 90)); }
      }
    },

    introgrup: {
      name: 'introgrup', desc: '📋 Ringkasan info grup (member, admin, deskripsi)', usage: 'introgrup', minAdminOnly: false,
      alias: ['infogrup', 'grupinfo', 'cek grup'],
      async run({ sock, m }) {
        if (!m.isGroup) return m.reply('Khusus grup');
        try {
          const g = await sock.groupMetadata(m.chat);
          const admins = g.participants.filter(p => p.admin);
          const isi = `📋 *INFO GRUP*\n\n` +
            `┃ 📛 Nama     : ${g.subject || '-'}\n` +
            `┃ 🆔 ID       : ${m.chat.split('@')[0]}\n` +
            `┃ 👥 Member   : ${g.participants.length}\n` +
            `┃ 👑 Admin    : ${admins.length}\n` +
            `┃ 📅 Dibuat   : ${g.creation ? new Date(g.creation * 1000).toLocaleDateString('id-ID') : '-'}\n` +
            `┃ 🔒 Terkunci : ${g.announce ? 'Ya (admin saja)' : 'Tidak'}\n` +
            `┃ ✏️ Edit info: ${g.restrict ? 'Admin saja' : 'Semua'}\n\n` +
            `📝 *Deskripsi:*\n${g.desc || '_tidak ada_'}`;
          const pp = await sock.profilePictureUrl(m.chat, 'image').catch(() => null);
          if (pp) {
            try { return await sock.sendMessage(m.chat, { image: { url: pp }, caption: isi }, { quoted: m.raw }); } catch (_) {}
          }
          return m.reply(isi);
        } catch (e) { return m.reply('❌ ' + e.message.slice(0, 90)); }
      }
    },

    notifadmin: {
      name: 'notifadmin', desc: '🔔 Kirim notifikasi ke semua admin', usage: 'notifadmin <pesan>', minAdmin: true,
      alias: ['infoadmin', 'aduanadmin'],
      async run({ sock, m, arg }) {
        if (!m.isGroup) return m.reply('Khusus grup');
        try {
          const { admins } = await ambilAdmin(sock, m.chat, m.sender);
          const teks = arg || `🔔 ${m.pushName || 'Member'} butuh bantuan admin`;
          const list = admins.map(a => `@${a.split('@')[0]}`).join(' ');
          await sock.sendMessage(m.chat, {
            text: `🔔 *NOTIF ADMIN*\n\n${teks}\n\n${list}`,
            mentions: admins
          });
          return m.react('🔔');
        } catch (e) { return m.reply('❌ ' + e.message); }
      }
    },

    /* ================= WARN SISTEM ================= */
    unwarn: {
      name: 'unwarn', desc: '➖ Kurangi 1 warning user (admin)', usage: 'unwarn @user', minAdmin: true,
      alias: ['kurangiwarn', 'hapuswarn'],
      async run({ m }) {
        if (!m.isGroup) return m.reply('Khusus grup');
        if (!m.isAdmin && !OWNER(m)) return m.reply('Khusus admin');
        const target = (m.mentions && (m.mentions || [])[0]) || (m.quoted && m.quoted.sender);
        if (!target) return m.reply(`Contoh: *${P()}unwarn @user*`);
        const u = db.user(target);
        if (!u.warn) return m.reply(`ℹ️ @${target.split('@')[0]} tidak punya warning`, { mentions: [target] });
        u.warn = Math.max(0, u.warn - 1);
        db.save();
        return m.reply(`➖ Warning @${target.split('@')[0]} dikurangi. Sisa: *${u.warn}/3*`, { mentions: [target] });
      }
    },

    listwarn: {
      name: 'listwarn', desc: '📋 Daftar member yang punya warning', usage: 'listwarn', minAdmin: true,
      alias: ['daftarwarn', 'cekwarn'],
      async run({ m }) {
        if (!m.isGroup) return m.reply('Khusus grup');
        const d = db.load();
        const list = Object.entries(d.users || {})
          .filter(([, u]) => u.warn > 0)
          .sort((a, b) => b[1].warn - a[1].warn)
          .slice(0, 20);
        if (!list.length) return m.reply('✅ Tidak ada member yang punya warning. Semua aman!');
        const isi = list.map(([jid, u], i) => `${i + 1}. @${jid.split('@')[0]} — *${u.warn}/3*${u.warn >= 3 ? ' ⚠️' : ''}`).join('\n');
        return m.reply(`📋 *DAFTAR WARNING*\n\n${isi}\n\n3 warning = kick otomatis`, { mentions: list.map(([jid]) => jid) });
      }
    },

    resetwarn: {
      name: 'resetwarn', desc: '🔄 Reset semua warning di grup (admin)', usage: 'resetwarn', minAdmin: true,
      alias: ['hapussemuawarn', 'clearwarn'],
      async run({ m }) {
        if (!m.isGroup) return m.reply('Khusus grup');
        if (!m.isAdmin && !OWNER(m)) return m.reply('Khusus admin');
        const d = db.load();
        let n = 0;
        for (const u of Object.values(d.users || {})) { if (u.warn) { u.warn = 0; n++; } }
        db.save();
        return m.reply(`🔄 *RESET WARNING*\n${n} member direset ke 0.`);
      }
    },

    /* ================= MEDIA ================= */
    trim: {
      name: 'trim', desc: '✂️ Potong audio/video (reply + durasi)', usage: 'trim 15 (reply media)',
      alias: ['potong', 'cut'],
      async run({ sock, m, arg }) {
        if (!m.quoted) return m.reply(`Balas video/audio dengan *${P()}trim 15* (potong 15 detik pertama)`);
        const tipe = m.quoted.type || '';
        if (!/video|audio/i.test(tipe)) return m.reply('Balas video atau audio');
        const detik = Math.min(300, Math.max(1, parseInt(arg, 10) || 15));
        await m.react('✂️');
        try {
          const buf = await m.quoted.download();
          if (!buf) return m.reply('Gagal unduh');
          const ext = /video/i.test(tipe) ? 'mp4' : 'mp3';
          const inp = tmpf(ext), out = tmpf(ext);
          fs.writeFileSync(inp, buf);
          await ff(['-y', '-i', inp, '-t', String(detik), '-c', 'copy', out]);
          const hasil = fs.readFileSync(out);
          try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {}
          if (/video/i.test(tipe)) {
            return sock.sendMessage(m.chat, { video: hasil, caption: `✂️ Dipotong ${detik} detik` }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, { audio: hasil, mimetype: 'audio/mp4', ptt: false }, { quoted: m.raw });
        } catch (e) { return m.reply('❌ Gagal potong: ' + e.message.slice(0, 90)); }
      }
    },

    slowmo: {
      name: 'slowmo', desc: '🐢 Perlamat video/audio', usage: 'slowmo (reply media)',
      alias: ['pelan', 'slowmotion'],
      async run({ sock, m }) {
        if (!m.quoted) return m.reply(`Balas video/audio dengan *${P()}slowmo*`);
        const tipe = m.quoted.type || '';
        if (!/video|audio/i.test(tipe)) return m.reply('Balas video atau audio');
        await m.react('🐢');
        try {
          const buf = await m.quoted.download();
          const ext = /video/i.test(tipe) ? 'mp4' : 'mp3';
          const inp = tmpf(ext), out = tmpf(ext);
          fs.writeFileSync(inp, buf);
          if (/video/i.test(tipe)) {
            await ff(['-y', '-i', inp, '-filter_complex', '[0:v]setpts=2.0*PTS[v];[0:a]atempo=0.5[a]', '-map', '[v]', '-map', '[a]', out]);
          } else {
            await ff(['-y', '-i', inp, '-filter:a', 'atempo=0.5', out]);
          }
          const hasil = fs.readFileSync(out);
          try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {}
          if (/video/i.test(tipe)) return sock.sendMessage(m.chat, { video: hasil, caption: '🐢 Diperlambat 2×' }, { quoted: m.raw });
          return sock.sendMessage(m.chat, { audio: hasil, mimetype: 'audio/mp4' }, { quoted: m.raw });
        } catch (e) { return m.reply('❌ Gagal: ' + e.message.slice(0, 90)); }
      }
    },

    fastmo: {
      name: 'fastmo', desc: '🐇 Percepat video/audio', usage: 'fastmo (reply media)',
      alias: ['cepat', 'speedup'],
      async run({ sock, m }) {
        if (!m.quoted) return m.reply(`Balas video/audio dengan *${P()}fastmo*`);
        const tipe = m.quoted.type || '';
        if (!/video|audio/i.test(tipe)) return m.reply('Balas video atau audio');
        await m.react('🐇');
        try {
          const buf = await m.quoted.download();
          const ext = /video/i.test(tipe) ? 'mp4' : 'mp3';
          const inp = tmpf(ext), out = tmpf(ext);
          fs.writeFileSync(inp, buf);
          if (/video/i.test(tipe)) {
            await ff(['-y', '-i', inp, '-filter_complex', '[0:v]setpts=0.5*PTS[v];[0:a]atempo=2.0[a]', '-map', '[v]', '-map', '[a]', out]);
          } else {
            await ff(['-y', '-i', inp, '-filter:a', 'atempo=2.0', out]);
          }
          const hasil = fs.readFileSync(out);
          try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {}
          if (/video/i.test(tipe)) return sock.sendMessage(m.chat, { video: hasil, caption: '🐇 Dipercepat 2×' }, { quoted: m.raw });
          return sock.sendMessage(m.chat, { audio: hasil, mimetype: 'audio/mp4' }, { quoted: m.raw });
        } catch (e) { return m.reply('❌ Gagal: ' + e.message.slice(0, 90)); }
      }
    },

    reverse: {
      name: 'reverse', desc: '🔄 Balik video (diputar mundur)', usage: 'reverse (reply video)',
      alias: ['balik', 'mundur', 'reversevideo'],
      async run({ sock, m }) {
        if (!m.quoted) return m.reply(`Balas video dengan *${P()}reverse*`);
        if (!/video/i.test(m.quoted.type || '')) return m.reply('Balas video');
        await m.react('🔄');
        try {
          const buf = await m.quoted.download();
          const inp = tmpf('mp4'), out = tmpf('mp4');
          fs.writeFileSync(inp, buf);
          await ff(['-y', '-i', inp, '-vf', 'reverse', '-af', 'areverse', out]);
          const hasil = fs.readFileSync(out);
          try { fs.unlinkSync(inp); fs.unlinkSync(out); } catch (_) {}
          return sock.sendMessage(m.chat, { video: hasil, caption: '🔄 Video dibalik' }, { quoted: m.raw });
        } catch (e) { return m.reply('❌ Gagal (video terlalu panjang?): ' + e.message.slice(0, 80)); }
      }
    },

    audio2text: {
      name: 'audio2text', desc: '📝 Ubah voice note jadi teks (Whisper)', usage: 'audio2text (reply VN)',
      alias: ['vntotext', 'suarake teks', 'transkripvn'],
      async run({ m }) {
        if (!m.quoted) return m.reply(`Balas voice note dengan *${P()}audio2text*`);
        if (!/audio|ptt/i.test(m.quoted.type || '')) return m.reply('Balas voice note');
        await m.react('📝');
        try {
          const ai = require('../lib/ai');
          const buf = await m.quoted.download();
          const teks = await ai.sttTranskripsi(buf, 'id');
          if (!teks) return m.reply('Tidak ada suara terdeteksi');
          return m.reply(`📝 *TRANSKRIP*\n\n_"${teks}"_`);
        } catch (e) { return m.reply('❌ ' + e.message.slice(0, 100)); }
      }
    },

    text2audio: {
      name: 'text2audio', desc: '🔊 Teks jadi voice note', usage: 'text2audio <teks>',
      alias: ['t2a', 'tekskeSuara'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Contoh: *${P()}text2audio halo apa kabar*`);
        await m.react('🔊');
        try {
          const tools = require('../lib/tools');
          const vn = await tools.ttsVoiceNote(arg, 'id');
          return sock.sendMessage(m.chat, { audio: vn.buffer, mimetype: vn.mimetype, ptt: true }, { quoted: m.raw });
        } catch (e) { return m.reply('❌ ' + e.message.slice(0, 90)); }
      }
    },

    /* ================= HIBURAN ================= */
    cantik: {
      name: 'cantik', desc: '💖 Skor kecantikan (asal-asalan, buat seru)', usage: 'cantik [@user]',
      alias: ['cekcantik', 'beauty'],
      async run({ m }) {
        const t = (m.mentions && (m.mentions || [])[0]) || m.sender;
        const seed = String(t).split('').reduce((a, c) => a + c.charCodeAt(0), 0);
        const skor = 55 + (seed % 46); // 55-100
        const bintang = '⭐'.repeat(Math.round(skor / 20));
        const komen = skor >= 95 ? 'Luar biasa! 😍' : skor >= 85 ? 'Cantik banget! 💖' : skor >= 75 ? 'Manis kok 😊' : skor >= 65 ? 'Lumayan ✨' : 'Yang penting percaya diri 😌';
        return m.reply(`💖 *CEK KECANTIKAN*\n\n👤 @${t.split('@')[0]}\n📊 Skor: *${skor}/100* ${bintang}\n\n_${komen}_\n\n_(Hasil iseng, jangan dianggap serius 😄)_`, { mentions: [t] });
      }
    },

    ganteng: {
      name: 'ganteng', desc: '💙 Skor ketampanan (asal-asalan)', usage: 'ganteng [@user]',
      alias: ['cekganteng', 'handsome'],
      async run({ m }) {
        const t = (m.mentions && (m.mentions || [])[0]) || m.sender;
        const seed = String(t).split('').reduce((a, c) => a + c.charCodeAt(0), 0);
        const skor = 55 + ((seed * 7) % 46);
        const bintang = '⭐'.repeat(Math.round(skor / 20));
        const komen = skor >= 95 ? 'Ganteng maksimal! 🔥' : skor >= 85 ? 'Keren banget! 💙' : skor >= 75 ? 'Ganteng kok 😎' : skor >= 65 ? 'Boleh lah ✨' : 'Inner beauty lebih penting 😌';
        return m.reply(`💙 *CEK KETAMPANAN*\n\n👤 @${t.split('@')[0]}\n📊 Skor: *${skor}/100* ${bintang}\n\n_${komen}_\n\n_(Hasil iseng ya 😄)_`, { mentions: [t] });
      }
    },

    mirip: {
      name: 'mirip', desc: '👥 Seberapa mirip 2 orang (iseng)', usage: 'mirip @user1 @user2',
      alias: ['kecocokan', 'seberapamirip'],
      async run({ m }) {
        const a = (m.mentions && (m.mentions || [])[0]) || m.sender;
        const b = (m.mentions && m.mentions[1]);
        if (!b) return m.reply(`Tag *2 orang*.\nContoh: *${P()}mirip @user1 @user2*`);
        const seed = String(a + b).split('').reduce((x, c) => x + c.charCodeAt(0), 0);
        const persen = 20 + (seed % 81);
        const ket = persen >= 80 ? 'Sangat mirip! Mungkin kembar 👯' : persen >= 60 ? 'Cukup mirip 💫' : persen >= 40 ? 'Sedikit mirip 🤔' : 'Beda banget 😅';
        return m.reply(`👥 *SEBERAPA MIRIP?*\n\n@${a.split('@')[0]} ✕ @${b.split('@')[0]}\n\n📊 *${persen}%*\n_${ket}_`, { mentions: [a, b] });
      }
    },

    sifat: {
      name: 'sifat', desc: '🔮 Analisis sifat dari nama (iseng)', usage: 'sifat <nama>',
      alias: ['watak', 'analisissifat'],
      async run({ m, arg }) {
        const nama = (arg || '').trim();
        if (!nama) return m.reply(`Contoh: *${P()}sifat Eyan*`);
        const SIFAT = [
          ['Pemimpin alami 👑', 'Kamu mudah dipercaya orang dan suka mengayomi.'],
          ['Kreatif 🎨', 'Ide-idemu selalu segar, suka hal baru.'],
          ['Penyayang 💕', 'Kamu peka perasaan orang lain, sangat setia.'],
          ['Tekun 🎯', 'Sekali fokus, kamu tak mudah menyerah.'],
          ['Sosial 🗣️', 'Mudah bergaul, punya banyak teman.'],
          ['Analitis 🧠', 'Kamu suka memikirkan sesuatu sampai dalam.'],
          ['Bebas 🕊️', 'Tidak suka dikekang, mandiri sejak kecil.'],
          ['Tenang 🧘', 'Kamu kalem, jarang panik, jadi penengah.']
        ];
        const seed = nama.toLowerCase().split('').reduce((a, c) => a + c.charCodeAt(0), 0);
        const a = SIFAT[seed % SIFAT.length];
        const b = SIFAT[(seed * 3 + 5) % SIFAT.length];
        return m.reply(`🔮 *ANALISIS SIFAT: ${nama.toUpperCase()}*\n\n` +
          `✨ *Utama:* ${a[0]}\n${a[1]}\n\n` +
          `💫 *Sampingan:* ${b[0]}\n${b[1]}\n\n` +
          `_Berdasarkan numerologi nama — buat seru-seruan ya 😄_`);
      }
    },

    matabatin: {
      name: 'matabatin', desc: '👁️ Ramalan mata batin (iseng)', usage: 'matabatin <pertanyaan>',
      alias: ['matabatin', 'ramalmata', 'indigo'],
      async run({ m, arg }) {
        const q = (arg || '').trim() || 'nasibmu hari ini';
        const seed = q.split('').reduce((a, c) => a + c.charCodeAt(0), 0) + Date.now() % 100;
        const RAMAL = [
          '👁️ Mata batinku melihat... kamu akan mendapat kabar baik minggu ini.',
          '🔮 Ada energi positif di sekitarmu. Manfaatkan!',
          '🌙 Hati-hati dengan janji orang. Periksa dulu sebelum percaya.',
          '✨ Rezekimu sedang terbuka lebar. Jangan ragu usaha.',
          '💫 Ada seseorang yang diam-diam memperhatikanmu baik-baik.',
          '🌊 Perasaanmu sedang bercabang. Tenangkan diri dulu.',
          '🔥 Semangatmu sedang tinggi. Gunakan untuk hal produktif.',
          '🍀 Keberuntungan datang dari arah tak terduga.'
        ];
        const jawab = RAMAL[seed % RAMAL.length];
        return m.reply(`👁️ *MATA BATIN*\n\n❓ ${q}\n\n${jawab}\n\n_(Hanya untuk hiburan 😄)_`);
      }
    },

    /* ================= SISTEM ================= */
    version: {
      name: 'version', desc: 'ℹ️ Versi bot & info sistem', usage: 'version',
      alias: ['versi', 'ver', 'about'],
      async run({ m }) {
        let v = '?';
        try { v = require('../package.json').version || '?'; } catch (_) {}
        const mem = process.memoryUsage();
        return m.reply(`ℹ️ *${cfg.botName}* — v${v}\n\n` +
          `┃ 👑 Owner     : ${cfg.ownerName}\n` +
          `┃ 📦 Edisi     : ${cfg.edition}\n` +
          `┃ 🟢 Node      : ${process.version}\n` +
          `┃ 💾 RAM       : ${(mem.rss / 1024 / 1024).toFixed(1)} MB\n` +
          `┃ ⏱️ Uptime    : ${Math.floor(process.uptime() / 3600)}j ${Math.floor((process.uptime() % 3600) / 60)}m\n` +
          `┃ 🧩 Perintah  : ${new Set([...require('./index').values()].map(c => c.name)).size}\n` +
          `┃ 🖥️ Platform  : ${process.platform}\n` +
          `┃ 🔢 PID       : ${process.pid}`);
      }
    },

    serverinfo: {
      name: 'serverinfo', desc: '🖥️ Info server (RAM, CPU, disk)', usage: 'serverinfo',
      alias: ['statserver', 'sysinfo', 'spekinfo'], owner: true,
      async run({ m }) {
        const mem = process.memoryUsage();
        const osM = require('os');
        const totalRam = osM.totalmem() / 1024 / 1024 / 1024;
        const freeRam = osM.freemem() / 1024 / 1024 / 1024;
        const cpus = osM.cpus();
        const load = osM.loadavg();
        return m.reply(`🖥️ *INFO SERVER*\n\n` +
          `┃ 🧠 CPU       : ${cpus[0]?.model?.slice(0, 40) || '?'}\n` +
          `┃ 🔢 Core      : ${cpus.length}\n` +
          `┃ 📊 Load      : ${load.map(x => x.toFixed(2)).join(' / ')}\n` +
          `┃ 💾 RAM total : ${totalRam.toFixed(2)} GB\n` +
          `┃ 🟢 RAM bebas : ${freeRam.toFixed(2)} GB\n` +
          `┃ 🔥 RAM bot   : ${(mem.rss / 1024 / 1024).toFixed(1)} MB\n` +
          `┃ ⏱️ Uptime    : ${Math.floor(process.uptime() / 86400)}h ${Math.floor((process.uptime() % 86400) / 3600)}j\n` +
          `┃ 🖥️ Platform  : ${osM.platform()} ${osM.arch()}\n` +
          `┃ 🟢 Node      : ${process.version}`);
      }
    },

    debug: {
      name: 'debug', desc: '🐛 Debug info bot (owner)', usage: 'debug [cmd]', owner: true, hidden: true,
      async run({ m, arg, registry }) {
        if (!OWNER(m)) return m.reply('Khusus owner');
        const cari = (arg || '').trim();
        if (cari) {
          const c = registry.get(cari);
          if (!c) return m.reply(`Perintah *${cari}* tidak ditemukan`);
          return m.reply(`🐛 *DEBUG: ${c.name}*\n\n` +
            `┃ Kategori : ${c.category || '-'}\n` +
            `┃ Alias    : ${(c.alias || []).join(', ') || '-'}\n` +
            `┃ Owner    : ${c.owner ? 'Ya' : 'Tidak'}\n` +
            `┃ Hidden   : ${c.hidden ? 'Ya' : 'Tidak'}\n` +
            `┃ Admin    : ${c.minAdmin ? 'Ya' : 'Tidak'}\n` +
            `┃ Usage    : ${c.usage || '-'}\n\n` +
            `\`\`\`${c.run.toString().slice(0, 500)}\`\`\``);
        }
        const mem = process.memoryUsage();
        const d = db.load();
        return m.reply(`🐛 *DEBUG INFO*\n\n` +
          `┃ 🧩 Perintah  : ${new Set([...registry.values()].map(c => c.name)).size}\n` +
          `┃ 👥 Users DB  : ${Object.keys(d.users || {}).length}\n` +
          `┃ 🏘️ Grup DB   : ${Object.keys(d.groups || {}).length}\n` +
          `┃ 💾 Heap used : ${(mem.heapUsed / 1024 / 1024).toFixed(1)} MB\n` +
          `┃ 💾 RSS       : ${(mem.rss / 1024 / 1024).toFixed(1)} MB\n` +
          `┃ ⏱️ Uptime    : ${Math.floor(process.uptime())}s\n\n` +
          `💡 *${P()}debug <cmd>* untuk lihat detail perintah`);
      }
    }
  }
};
