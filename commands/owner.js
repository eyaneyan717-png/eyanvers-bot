'use strict';
/* ================= OWNER MENU ================= */
const fs = require('fs');
const path = require('path');
const cfg = require('../config');
const db = require('../lib/database');
const { num, runtime, toUserJid, tanggal } = require('../lib/utils');

module.exports = {
  category: 'owner',
  commands: {
    mode: {
      name: 'mode', desc: 'Ganti mode bot public/self', usage: 'mode public/self', owner: true,
      async run({ m, args }) {
        const s = db.settings();
        const on = /public/i.test(args[0] || '');
        s.public = on;
        db.save();
        await m.reply(`✅ Mode bot sekarang: *${on ? 'PUBLIC' : 'SELF'}*`);
      }
    },

    setnamebot: {
      name: 'setnamebot', desc: 'Ganti nama bot (session)', usage: 'setnamebot <nama>', owner: true,
      async run({ m, args }) {
        if (!args[0]) return m.reply('Masukkan nama baru!');
        db.settings().botName = args.join(' ');
        db.save();
        await m.reply(`✅ Nama bot diubah ke: *${args.join(' ')}*`);
      }
    },

    backup: {
      name: 'backup', desc: 'Backup database bot', usage: 'backup', owner: true,
      alias: ['backupdb'],
      async run({ sock, m }) {
        db.saveNow();
        const data = fs.readFileSync(cfg.paths.db);
        await sock.sendMessage(m.chat, {
          document: data,
          fileName: `eyanvers-backup-${new Date().toISOString().slice(0, 10)}.json`,
          mimetype: 'application/json',
          caption: `💾 *BACKUP DATABASE BERHASIL*\n📊 Ukuran: ${(data.length / 1024).toFixed(1)} KB\n\nSimpan file ini baik-baik!`
        }, { quoted: m.raw });
      }
    },

    restore: {
      name: 'restore', desc: 'Restore database dari file backup', usage: 'restore (reply file json)', owner: true,
      async run({ sock, m }) {
        const target = m.quoted || m;
        const type = m.quoted ? m.quoted.type : m.type;
        if (!/document/.test(type)) return m.reply('Reply file backup .json dengan *.restore*');
        try {
          const buf = m.quoted ? await m.quoted.download() : await m.download();
          JSON.parse(buf.toString('utf8')); // validasi
          fs.writeFileSync(cfg.paths.db, buf);
          await m.reply('✅ *DATABASE BERHASIL DI-RESTORE!*\nBot akan menggunakan data baru.');
          if (!process.env.AUDIT_MODE && !process.env.SMOKE_TEST) setTimeout(() => process.exit(0), 2000); // restart sederhana
        } catch (e) {
          await m.reply('File backup tidak valid 😵 ' + e.message);
        }
      }
    },

    broadcast: {
      name: 'broadcast', desc: 'Broadcast ke semua grup', usage: 'broadcast <pesan>', owner: true,
      alias: ['bc', 'siaga'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply('Masukkan pesan broadcast!');
        const groups = Object.keys(db.load().groups);
        await m.reply(`📣 Memulai broadcast ke ${groups.length} grup...`);
        let ok = 0;
        for (const g of groups) {
          try {
            await sock.sendMessage(g, {
              text: `📣 *BROADCAST ${cfg.botName}*\n\n${arg}\n\n_${cfg.ownerName} • ${tanggal()}*`
            });
            ok++;
            await new Promise(r => setTimeout(r, 1500));
          } catch (_) {}
        }
        await m.reply(`✅ Broadcast selesai! Terkirim: ${ok}/${groups.length} grup.`);
      }
    },

    addpesan: {
      name: 'addpesan', desc: '📨 Kirim pesan teks langsung ke chat ini (khusus owner)', usage: 'addpesan <teks>', owner: true,
      async run({ sock, m, arg }) {
        const teks = String(arg || '').trim();
        if (!teks) return m.reply(`📨 *KIRIM PESAN OWNER*\n\nTeks yang kamu tulis akan dikirim langsung oleh bot ke chat ini.\n\nContoh: *${cfg.prefix[0]}addpesan Halo semua, ada info penting!*`);
        if (teks.length > 4000) return m.reply('⚠️ Pesan terlalu panjang. Batas perintah ini 4.000 karakter.');
        /* BUG YANG DIPERBAIKI — "tag di addpesan jadi nomor acak":
           WhatsApp bisa mengirim tag sebagai LID (@<angka panjang>@lid), baik di
           mentionedJid maupun di dalam teks. Dulu teks dikirim apa adanya tanpa
           daftar mentions, sehingga yang muncul deretan angka acak.
           Sekarang LID diterjemahkan ke nomor telepon dan mentions ikut dikirim. */
        const tag = require('../lib/tag');
        const rapi = await tag.rapikanTeksTag(sock, teks, m.mentionsMentah || [], m.mentions || []);
        return sock.sendMessage(m.chat, {
          text: rapi.teks,
          ...(rapi.mentions.length ? { mentions: rapi.mentions } : {})
        });
      }
    },

    addpremium: {
      name: 'addpremium', desc: 'Tambah user premium', usage: 'addpremium @user [hari] / addpremium 628xxx 30', owner: true,
      async run({ m, args, db: database }) {
        /* BUG YANG DIPERBAIKI — "premium jadi nomor random":
           1. Dulu HANYA menerima tag/balasan. Kalau tag datang sebagai LID
              (@lid), yang tersimpan adalah nomor acak panjang, sehingga
              premium tidak pernah terbaca saat user mengirim pesan.
           2. Sekarang menerima juga nomor yang DIKETIK (628xxx / 08xxx),
              dan semuanya dinormalkan ke bentuk 62xxx@s.whatsapp.net.
           3. Memakai lib/premium.js (sumber kebenaran yang juga dipakai
              .premium, .limit, .ceksewa) — dulu menulis ke tempat lain
              sehingga .premium selalu bilang "bukan premium". */
        const { rapikanNomor } = require('../lib/utils');
        let target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender) || '';
        // kalau tidak ada tag, coba baca nomor yang diketik
        if (!target) {
          const angka = args.find(a => /^\+?\d{8,15}$/.test(a.replace(/[\s-]/g, '')));
          if (angka) target = rapikanNomor(angka);
        }
        if (!target) return m.reply('Tag orangnya, balas pesannya, atau tulis nomornya.\nContoh: *' + (require('../config').prefix[0]) + 'addpremium 6281234567890 30*');
        target = String(target).endsWith('@s.whatsapp.net') || String(target).endsWith('@lid') ? target : rapikanNomor(target);
        /* Kalau tag tetap berupa @lid (WhatsApp belum pernah membagikan nomor
           aslinya ke bot), jangan simpan nomor random — suruh tulis nomornya. */
        if (String(target).endsWith('@lid')) {
          return m.reply('⚠️ Nomor asli orang itu belum dikenali WhatsApp (tag berupa ID internal).\n\nTulis nomornya langsung:\n*' + (require('../config').prefix[0]) + 'addpremium 6281234567890 ' + (parseInt(args.find(a => /^\d+$/.test(a)), 10) || 30) + '*');
        }
        const days = parseInt(args.find(a => /^\d+$/.test(a)), 10) || 30;
        const prem = require('../lib/premium');
        prem.beri(target, days, 'premium');
        database.save();
        await m.reply(`👑 @${target.split('@')[0]} jadi premium ${days} hari!`, { mentions: [target] });
      }
    },

    listpremium: {
      name: 'listpremium', desc: 'Daftar user premium', usage: 'listpremium', owner: true,
      async run({ m, db: database }) {
        const d = database.load();
        const prem = Object.entries(d.users).filter(([, u]) => u.premium);
        if (!prem.length) return m.reply('Belum ada user premium.');
        await m.reply(`👑 *USER PREMIUM*\n\n` + prem.map(([j, u], i) =>
          `${i + 1}. @${j.split('@')[0]} — sisa ${Math.max(0, Math.ceil((u.premiumUntil - Date.now()) / 864e5))} hari`
        ).join('\n'), { mentions: prem.map(([j]) => j) });
      }
    },

    clearchat: {
      name: 'clearchat', desc: 'Bersihkan session & cache bot', usage: 'clearchat', owner: true,
      async run({ m }) {
        const tmp = cfg.paths.tmp;
        if (fs.existsSync(tmp)) {
          for (const f of fs.readdirSync(tmp)) {
            try { fs.unlinkSync(path.join(tmp, f)); } catch (_) {}
          }
        }
        await m.reply('✅ Cache dibersihkan!');
      }
    },

    restart: {
      name: 'restart', desc: 'Restart bot', usage: 'restart', owner: true,
      async run({ m }) {
        await m.reply('🔄 Restarting bot...');
        db.saveNow();
        // JANGAN exit saat audit/smoke (bikin test mati di tengah)
        if (process.env.AUDIT_MODE || process.env.SMOKE_TEST) return m.reply('♻️ (audit) restart dilewati');
        if (!process.env.AUDIT_MODE) setTimeout(() => process.exit(0), 1500);
      }
    },

    getsesi: {
      name: 'getsesi', desc: 'Info status session bot', usage: 'getsesi', owner: true,
      async run({ sock, m }) {
        const sesFiles = fs.existsSync(cfg.sessionDir) ? fs.readdirSync(cfg.sessionDir) : [];
        await m.reply(`🔐 *SESSION INFO*\n\n📂 Folder: ${cfg.sessionDir}\n📄 Files: ${sesFiles.length}\n📱 Nomor: ${sock.user?.id || 'N/A'}\n✅ Status: Terhubung`);
      }
    },

    setppbot: {
      name: 'setppbot', desc: 'Ganti foto profil bot', usage: 'setppbot (reply/kirim foto)', owner: true,
      async run({ sock, m }) {
        const target = m.quoted || m;
        const type = m.quoted ? m.quoted.type : m.type;
        if (!/image/.test(type)) return m.reply('Kirim/reply foto dengan caption *setppbot*');
        try {
          const buf = m.quoted ? await m.quoted.download() : await m.download();
          await sock.updateProfilePicture(sock.user.id, buf);
          await m.reply('✅ Foto profil bot berhasil diganti!');
        } catch (e) {
          await m.reply('Gagal ganti foto: ' + e.message);
        }
      }
    },

    setbio: {
      name: 'setbio', desc: 'Ganti bio WhatsApp bot', usage: 'setbio <teks>', owner: true,
      async run({ sock, m, arg }) {
        if (!arg) return m.reply('Masukkan teks bio!');
        await sock.updateProfileStatus(arg.slice(0, 139));
        await m.reply('✅ Bio bot berhasil diganti!');
      }
    },

    block: {
      name: 'block', desc: 'Blokir user di WhatsApp', usage: 'block @user / <nomor>', owner: true,
      async run({ sock, m, args }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender) ||
          (args[0] ? require('../lib/utils').toUserJid(args[0]) : null);
        if (!target) return m.reply('Tag/nomor orangnya: *block @user*');
        await sock.updateBlockStatus(target, 'block');
        await m.reply(`🚫 @${target.split('@')[0]} diblokir!`, { mentions: [target] });
      }
    },

    unblock: {
      name: 'unblock', desc: 'Buka blokir user', usage: 'unblock @user / <nomor>', owner: true,
      async run({ sock, m, args }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender) ||
          (args[0] ? require('../lib/utils').toUserJid(args[0]) : null);
        if (!target) return m.reply('Tag/nomor orangnya!');
        await sock.updateBlockStatus(target, 'unblock');
        await m.reply(`✅ @${target.split('@')[0]} dibuka blokirnya!`, { mentions: [target] });
      }
    },

    ban: {
      name: 'ban', desc: 'Ban user (tidak bisa pakai bot)', usage: 'ban @user', owner: true,
      async run({ m, db: database }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!target) return m.reply('Tag orangnya: *ban @user*');
        const s = database.settings();
        s.banned = s.banned || [];
        if (!s.banned.includes(target)) s.banned.push(target);
        database.saveNow();
        await m.reply(`⛔ @${target.split('@')[0]} DI-BAN dari bot!`, { mentions: [target] });
      }
    },

    unban: {
      name: 'unban', desc: 'Unban user', usage: 'unban @user', owner: true,
      async run({ m, db: database }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!target) return m.reply('Tag orangnya!');
        const s = database.settings();
        s.banned = (s.banned || []).filter(j => j !== target);
        database.saveNow();
        await m.reply(`✅ @${target.split('@')[0]} di-unban!`, { mentions: [target] });
      }
    },

    listban: {
      name: 'listban', desc: 'Daftar user yang di-ban', usage: 'listban', owner: true,
      async run({ m, db: database }) {
        const banned = database.settings().banned || [];
        await m.reply(banned.length
          ? `⛔ *USER DI-BAN (${banned.length})*\n\n` + banned.map((j, i) => `${i + 1}. @${j.split('@')[0]}`).join('\n')
          : 'Tidak ada user yang di-ban.', { mentions: banned });
      }
    },

    leave: {
      name: 'leave', desc: 'Bot keluar dari grup ini', usage: 'leave', owner: true, group: true,
      async run({ sock, m }) {
        // pengaman: jangan pernah memanggil groupLeave di chat pribadi
        if (!m.isGroup) return m.reply('❌ Perintah ini hanya bisa dipakai di dalam grup.');
        if (typeof sock.groupLeave !== 'function') {
          return m.reply('⚠️ Fitur keluar-grup tidak tersedia di sesi ini.');
        }
        await m.reply('👋 Bye! Bot keluar dari grup.');
        await sock.groupLeave(m.chat);
      }
    },

    buatkode: {
      name: 'buatkode', desc: '🎁 Buat kode hadiah untuk user (owner)', usage: 'buatkode <kode> <nilai> [maks_penukar]',
      alias: ['kodehadiah'],
      owner: true,
      async run({ sock, m, args, db }) {
        const kode = (args[0] || '').toUpperCase();
        const nilai = parseInt(args[1], 10);
        const maks = parseInt(args[2], 10) || 0;
        if (!kode || !Number.isInteger(nilai) || nilai <= 0) return m.reply(`Contoh: *${cfg.prefix[0]}buatkode EYAN2026 5000 100*`);
        const d = db.load();
        d.redeemCodes = d.redeemCodes || {};
        if (d.redeemCodes[kode]) return m.reply('Kode sudah ada! Pakai kode lain.');
        d.redeemCodes[kode] = { value: nilai, used: [], max: maks, at: Date.now() };
        db.save();
        await m.reply(`✅ *KODE DIBUAT!*

Kode: *${kode}*
Nilai: $${nilai}${maks ? `
Maks penukar: ${maks}` : ''}

User menukar dengan: *${cfg.prefix[0]}redeem ${kode}*`);
        sock.sendMessage(m.chat, {
          text: `🎁 *KODE HADIAH BARU!*

Kode: *${kode}*
Nilai: *$${nilai}*
Tukar sekarang: *${cfg.prefix[0]}redeem ${kode}*

Siapa cepat dia dapat! 🏃💨`
        }).catch(() => {});
      }
    },

    pengumuman: {
      name: 'pengumuman', desc: '📢 Pengumuman ke semua grup dengan tombol konfirmasi baca', usage: 'pengumuman <pesan>',
      alias: ['announce', 'pengumumanresmi'],
      async run({ sock, m, arg, args, db }) {
        const panel = require('../lib/panel');
        const d = db.load();
        d.announcements = d.announcements || {};
        const sub = (args[0] || '').toLowerCase();
        const isOwner = String(m.sender).includes(cfg.ownerNumber);
        if (sub === 'baca') {
          const ann = d.announcements[args[1]];
          if (!ann) return m.reply('Pengumuman tidak ditemukan.');
          ann.acks = ann.acks || {};
          if (ann.acks[m.sender]) return m.reply('Kamu sudah menandai sudah baca ✅');
          ann.acks[m.sender] = Date.now();
          db.save();
          sock.sendMessage(cfg.ownerNumber + '@s.whatsapp.net', {
            text: `✅ *KONFIRMASI BACA PENGUMUMAN ${args[1]}*
Dari: @${m.sender.split('@')[0]} (${Object.keys(ann.acks).length} orang sudah baca)`,
            mentions: [m.sender]
          }).catch(() => {});
          return m.reply('✅ Terima kasih sudah membaca pengumuman! 🙏');
        }
        if (!isOwner) return m.reply('👑 Perintah ini khusus owner!');
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}pengumuman Maintenance malam ini jam 22.00*`);
        const id = 'PG' + Date.now().toString(36).slice(-5).toUpperCase();
        d.announcements[id] = { id, text: arg, acks: {}, at: Date.now() };
        db.save();
        let terkirim = 0;
        try {
          const groups = await sock.groupFetchAllParticipating();
          for (const gid of Object.keys(groups)) {
            await sock.sendMessage(gid, {
              text: `📢 *PENGUMUMAN RESMI ${cfg.botName}*

${arg}

_${cfg.ownerName} • ${tanggal()}_`
            }).catch(() => {});
            await panel.sendInteractive(sock, gid, {
              title: '📢 PENGUMUMAN',
              text: 'Ketuk jika sudah membaca 👇',
              buttons: [
                { id: `${cfg.prefix[0]}pengumuman baca ${id}`, text: '✅ Sudah Membaca' },
                { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
              ]
            }).catch(() => {});
            terkirim++;
          }
        } catch (e) { /* fallback diam */ }
        await m.reply(`📢 *PENGUMUMAN TERKIRIM*
ID: ${id}
Grup: ${terkirim}

Cek yang sudah baca: laporan otomatis dikirim ke owner.`);
      }
    },

    /* =================================================================
     * FITUR KHUSUS OWNER (permintaan owner, tugas 30):
     *   .hapusbot  — hapus pesan BOT (reply pesannya, atau yang terakhir)
     *   .editbot   — edit teks pesan BOT
     *   .mati      — matikan bot (diam total; hanya owner yang dilayani)
     *   .hidup     — hidupkan bot lagi
     * Semua owner:true -> non-owner otomatis ditolak dispatcher.
     * Target pesan dicari oleh lib/pesan-bot.js (pelacak pesan keluar bot),
     * jadi tidak wajib reply; tapi reply tetap cara paling Pasti.
     * ================================================================= */
    hapusbot: {
      name: 'hapusbot', desc: '🧹 Hapus pesan bot (reply pesannya, atau hapus pesan bot terakhir)', usage: 'hapusbot (reply pesan bot)', owner: true,
      alias: ['delbot', 'hapuspesanbot', 'delbotmsg'],
      async run({ sock, m }) {
        const tb = require('../lib/tag-balas');
        const pb = require('../lib/pesan-bot');
        let key = null;
        if (m.quoted) {
          /* reply: pastikan yang dibalas memang pesan bot, bukan pesan orang lain */
          const ids = tb.idBot(sock);
          const pengirim = String(m.quoted.sender || '').split(':')[0].split('@')[0].trim();
          const dariBot = pengirim ? tb.cocokBot(pengirim, ids) : (m.isGroup === false);
          if (!dariBot) {
            return m.reply('🧹 *.hapusbot* hanya bisa menghapus pesan *BOT* sendiri.\n\nReply pesan bot yang mau dihapus, atau ketik *.hapusbot* saja untuk menghapus pesan bot terakhir di chat ini.');
          }
          if (!m.quoted.id) return m.reply('⚠️ Pesan yang dibalas tidak punya ID — coba reply ulang pesan bot-nya.');
          key = { remoteJid: m.chat, fromMe: true, id: m.quoted.id };
          if (m.isGroup && m.quoted.sender) key.participant = m.quoted.sender;
        } else {
          const t = pb.terakhir(m.chat);
          if (!t) return m.reply('🤔 Belum ada pesan bot yang tercatat di chat ini.\n\nReply pesan bot yang mau dihapus dengan *.hapusbot*.');
          key = t.key;
        }
        try {
          await sock.sendMessage(m.chat, { delete: key });
          pb.lupakan(m.chat, key.id);
          try { await m.react('🧹'); } catch (_) {}
          return true;                       // sengaja tanpa balasan teks: chat tetap bersih
        } catch (e) {
          return m.reply('❌ Gagal menghapus pesan: ' + String((e && e.message) || e).slice(0, 120) +
            '\n\nCatatan: WhatsApp hanya mengizinkan pesan dihapus dalam ±2 hari sejak dikirim.');
        }
      }
    },

    editbot: {
      name: 'editbot', desc: '✏️ Edit teks pesan bot (reply pesannya, atau edit pesan bot terakhir)', usage: 'editbot <teks baru> (atau reply pesan bot)', owner: true,
      alias: ['editpesanbot', 'editbotmsg'],
      async run({ sock, m, arg }) {
        const teks = String(arg || '').trim();
        if (!teks) {
          return m.reply('✏️ Contoh:\n• Reply pesan bot lalu ketik *.editbot teks baru*\n• Atau langsung *.editbot teks baru* untuk mengedit pesan bot terakhir di chat ini.');
        }
        const tb = require('../lib/tag-balas');
        const pb = require('../lib/pesan-bot');
        let key = null;
        if (m.quoted) {
          const ids = tb.idBot(sock);
          const pengirim = String(m.quoted.sender || '').split(':')[0].split('@')[0].trim();
          const dariBot = pengirim ? tb.cocokBot(pengirim, ids) : (m.isGroup === false);
          if (!dariBot) {
            return m.reply('✏️ *.editbot* hanya bisa mengedit pesan *BOT* sendiri.\n\nReply pesan bot yang mau diedit, atau ketik *.editbot <teks baru>* untuk mengedit pesan bot terakhir.');
          }
          if (!m.quoted.id) return m.reply('⚠️ Pesan yang dibalas tidak punya ID — coba reply ulang pesan bot-nya.');
          key = { remoteJid: m.chat, fromMe: true, id: m.quoted.id };
          if (m.isGroup && m.quoted.sender) key.participant = m.quoted.sender;
        } else {
          const t = pb.terakhir(m.chat);
          if (!t) return m.reply('🤔 Belum ada pesan bot yang tercatat di chat ini.\n\nReply pesan bot yang mau diedit dengan *.editbot <teks baru>*.');
          if (!t.teks) return m.reply('⚠️ Pesan bot terakhir bukan pesan teks (media/tombol) — reply langsung pesan teks yang mau diedit.');
          key = t.key;
        }
        try {
          await sock.sendMessage(m.chat, { text: teks.slice(0, 4000), edit: key });
          pb.perbarui(m.chat, key.id, teks);
          try { await m.react('✏️'); } catch (_) {}
          return true;
        } catch (e) {
          return m.reply('❌ Gagal mengedit pesan: ' + String((e && e.message) || e).slice(0, 120) +
            '\n\nCatatan: WhatsApp hanya mengizinkan EDIT pesan milik sendiri dalam ±15 menit, dan hanya untuk pesan teks.');
        }
      }
    },

    mati: {
      name: 'mati', desc: '🛑 Matikan bot — diam total, hanya owner yang masih dilayani', usage: 'mati', owner: true,
      alias: ['botoff', 'offbot', 'matikanbot'],
      async run({ m }) {
        if (process.env.AUDIT_MODE || process.env.SMOKE_TEST) return m.reply('🛑 (audit) sakelar mati tidak diubah');
        const st = db.settings();
        st.botMati = true;
        db.save();
        return m.reply('🛑 *BOT DIMATIKAN*\n\nMulai sekarang bot diam — tidak membalas perintah, chat, tag, maupun AI untuk siapa pun kecuali owner.\n\nKetik *.hidup* untuk menyalakan lagi (khusus owner).');
      }
    },

    hidup: {
      name: 'hidup', desc: '🟢 Hidupkan bot lagi (setelah .mati)', usage: 'hidup', owner: true,
      alias: ['boton', 'onbot', 'nyalakanbot'],
      async run({ m }) {
        if (process.env.AUDIT_MODE || process.env.SMOKE_TEST) return m.reply('🟢 (audit) sakelar hidup tidak diubah');
        const st = db.settings();
        const tadiMati = !!st.botMati;
        st.botMati = false;
        db.save();
        return m.reply(tadiMati
          ? '🟢 *BOT HIDUP LAGI*\n\nSemua fitur sudah bisa dipakai kembali.'
          : 'ℹ️ Bot memang sedang hidup.\nKetik *.mati* untuk mematikan.');
      }
    },

    bubblechat: {
      name: 'bubblechat', desc: '💬 Bubble "sedang mengetik…" sebelum bot mengirim pesan (on/off)', usage: 'bubblechat on/off', owner: true,
      alias: ['bubble', 'typingbubble', 'mengetik'],
      async run({ m, args }) {
        const on = /^(on|1|aktif|nyala)$/i.test(args[0] || '');
        const off = /^(off|0|mati|nonaktif)$/i.test(args[0] || '');
        if (!on && !off) {
          const status = db.settings().typingBubble !== false ? 'AKTIF ✅' : 'NONAKTIF 🛑';
          return m.reply(`💬 *BUBBLE MENGETIK* — status sekarang: *${status}*\n\nSaat aktif, setiap kali bot mau mengirim pesan, di chat muncul gelembung "mengetik…" dulu, baru pesannya masuk.\n\nPakai: *${cfg.prefix[0]}bubblechat on* / *off*`);
        }
        if (process.env.AUDIT_MODE || process.env.SMOKE_TEST) return m.reply(`💬 (audit) sakelar bubble ${on ? 'on' : 'off'} tidak diubah`);
        const st = db.settings();
        st.typingBubble = on;
        db.save();
        return m.reply(on
          ? '💬 *BUBBLE MENGETIK DIAKTIFKAN* ✅\n\nBot akan menampilkan gelembung "mengetik…" dulu sebelum mengirim pesan.'
          : '🛑 *BUBBLE MENGETIK DIMATIKAN*\n\nPesan bot akan langsung terkirim tanpa bubble mengetik.');
      }
    },

    panelowner: {
      name: 'panelowner', desc: '⚙️ Panel kontrol owner (semua aksi bisa di-tap)', usage: 'panelowner', owner: true,
      alias: ['opanel', 'ownermenu2'],
      async run({ sock, m }) {
        const panel = require('../lib/panel');
        return panel.sendInteractive(sock, m.chat, {
          title: '⚙️ PANEL OWNER',
          text: 'Kontrol cepat bot — ketuk untuk pakai 👇',
          buttons: [
            {
              type: 'select', title: '👑 Aksi Owner',
              rows: [
                { id: `${cfg.prefix[0]}statistik`, title: '📊 Statistik Bot', description: 'Statistik lengkap (owner)' },
                { id: `${cfg.prefix[0]}getsesi`, title: '🔑 Status Sesi', description: 'Info session bot' },
                { id: `${cfg.prefix[0]}backup`, title: '💾 Backup Database', description: 'Backup database bot' },
                { id: `${cfg.prefix[0]}restore`, title: '♻️ Restore Database', description: 'Restore dari file backup' },
                { id: `${cfg.prefix[0]}clearchat`, title: '🧹 Bersihkan Cache', description: 'Bersihkan session & cache' },
                { id: `${cfg.prefix[0]}hapusbot`, title: '🧹 Hapus Pesan Bot', description: 'Hapus pesan bot terakhir / yang di-reply' },
                { id: `${cfg.prefix[0]}editbot`, title: '✏️ Edit Pesan Bot', description: 'Edit teks pesan bot (contoh: .editbot teks baru)' },
                { id: `${cfg.prefix[0]}mati`, title: '🛑 Matikan Bot', description: 'Bot diam total (khusus owner tetap dilayani)' },
                { id: `${cfg.prefix[0]}hidup`, title: '🟢 Hidupkan Bot', description: 'Nyalakan lagi setelah .mati' },
                { id: `${cfg.prefix[0]}bubblechat`, title: '💬 Bubble Mengetik', description: 'Toggle bubble "mengetik…" (on/off)' },
                { id: `${cfg.prefix[0]}addpesan`, title: '📨 Kirim Pesan Owner', description: 'Lihat cara kirim pesan: .addpesan <teks>' },
                { id: `${cfg.prefix[0]}listban`, title: '🚫 Daftar Ban', description: 'Lihat user ter-ban' },
                { id: `${cfg.prefix[0]}listpremium`, title: '💎 Daftar Premium', description: 'Lihat user premium' },
                { id: `${cfg.prefix[0]}mode`, title: '🔁 Ganti Mode Bot', description: 'mode public/self' },
                { id: `${cfg.prefix[0]}restart`, title: '🔄 Restart Bot', description: 'Restart proses bot' }
              ]
            },
            { id: `${cfg.prefix[0]}menu owner`, text: '👑 Menu Owner' },
            { id: `${cfg.prefix[0]}setppbot`, text: '🖼️ Set PP Bot' }
          ]
        }, m.raw);
      }
    }
  }
};
