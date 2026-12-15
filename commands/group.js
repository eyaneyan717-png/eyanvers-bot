'use strict';
/* ================= GRUP MANAGER (ADMIN TOOLS) ================= */
const cfg = require('../config');
const db = require('../lib/database');
const { toUserJid, num } = require('../lib/utils');
const tag = require('../lib/tag');

async function getAdmins(sock, chat) {
  const meta = await sock.groupMetadata(chat);
  // p.id bisa berupa LID (angka acak). Pakai nomor telepon supaya tag valid.
  const { jids: admins } = await tag.daftarTag(sock, meta.participants.filter(p => p.admin));
  return { meta, admins, isBotAdmin: admins.includes(sock.user?.id?.split(':')[0] + '@s.whatsapp.net') || admins.some(a => a.includes(sock.user?.id?.split(':')[0])) };
}

module.exports = {
  category: 'grup',
  commands: {
    piket: {
      name: 'piket', desc: '🧹 Piket Grup — jadwal piket harian siapa hari ini?', usage: 'piket / piket klaim / piket tambah <nama>',
      alias: ['piketgrup', 'jadwalpiket'],
      async run({ sock, m, args, db: database }) {
        const panel = require('../lib/panel');
        const d = database.load();
        d.piket = d.piket || {};
        d.piket[m.chat] = d.piket[m.chat] || ['Belum ada anggota piket'];
        const sub = (args[0] || '').toLowerCase();
        const tgl = new Date().toISOString().slice(0, 10);
        if (sub === 'tambah' && args[1]) {
          if (d.piket[m.chat].length >= 15) return m.reply('Maksimal 15 anggota piket!');
          d.piket[m.chat].push(args.slice(1).join(' '));
          database.save();
          return m.reply(`🧹 Anggota piket ditambahkan: *${args.slice(1).join(' ')}*`);
        }
        const jadwal = d.piket[m.chat];
        const hari = Math.floor(Date.now() / 86400000);
        const giliran = jadwal[hari % jadwal.length];
        if (sub === 'klaim') {
          d.piketKlaim = d.piketKlaim || {};
          d.piketKlaim[m.chat + tgl] = m.pushName || m.sender.split('@')[0];
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🧹 PIKET DIKLAIM!',
            text: `Terima kasih sudah piket hari ini! ✨\n_${new Date().toDateString()}_`,
            buttons: [{ id: `${cfg.prefix[0]}piket`, text: '📋 Jadwal Piket' }]
          }, m.raw);
        }
        const klaim = d.piketKlaim && d.piketKlaim[m.chat + tgl];
        return panel.sendInteractive(sock, m.chat, {
          title: `🧹 PIKET HARI INI`,
          text: `📅 ${new Date().toDateString()}\n👤 Giliran: *${giliran}*\n${klaim ? `✅ Diklaim oleh: ${klaim}` : '⬜ Belum diklaim'}\n\n📋 *Jadwal:* ${jadwal.join(', ')}`,
          buttons: [
            { id: `${cfg.prefix[0]}piket klaim`, text: '✅ Saya Sudah Piket' },
            { id: `${cfg.prefix[0]}piket tambah `, text: '➕ Tambah Anggota' },
            { id: `${cfg.prefix[0]}absen`, text: '📋 Absensi' }
          ]
        }, m.raw);
      }
    },

    peraturan: {
      name: 'peraturan', desc: '📜 Peraturan Grup — set & lihat aturan grup!', usage: 'peraturan / peraturan set <aturan> / peraturan tambah <aturan>',
      alias: ['aturangrup', 'daftarrules'],
      async run({ sock, m, args, arg, db: database }) {
        const panel = require('../lib/panel');
        const d = database.load();
        d.peraturan = d.peraturan || {};
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'set' && arg.replace(/^set\s*/i, '')) {
          d.peraturan[m.chat] = [arg.replace(/^set\s*/i, '')];
          database.save();
          return m.reply('📜 Peraturan grup diatur ulang!');
        }
        if (sub === 'tambah' && arg.replace(/^tambah\s*/i, '')) {
          d.peraturan[m.chat] = d.peraturan[m.chat] || [];
          if (d.peraturan[m.chat].length >= 10) return m.reply('Maksimal 10 peraturan!');
          d.peraturan[m.chat].push(arg.replace(/^tambah\s*/i, ''));
          database.save();
          return m.reply('📜 Peraturan ditambahkan!');
        }
        const aturan = d.peraturan[m.chat] || ['Belum ada peraturan. Admin bisa set dengan: *peraturan set <aturan>*'];
        return panel.sendInteractive(sock, m.chat, {
          title: '📜 PERATURAN GRUP',
          text: aturan.map((a, i) => `${i + 1}. ${a}`).join('\n'),
          buttons: [
            { id: `${cfg.prefix[0]}peraturan set `, text: '✏️ Set Ulang' },
            { id: `${cfg.prefix[0]}peraturan tambah `, text: '➕ Tambah' },
            { id: `${cfg.prefix[0]}groupinfo`, text: 'ℹ️ Info Grup' }
          ]
        }, m.raw);
      }
    },

    promote: {
      name: 'promote', desc: 'Jadikan admin grup', usage: 'promote @user', group: true,
      async run({ sock, m }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!target) return m.reply('Tag orangnya: *promote @user*');
        const { isBotAdmin } = await getAdmins(sock, m.chat);
        if (!isBotAdmin) return m.reply('Bot harus jadi admin dulu!');
        await sock.groupParticipantsUpdate(m.chat, [target], 'promote');
        await m.reply('✅ Berhasil dipromosikan jadi admin!', { mentions: [target] });
      }
    },

    demote: {
      name: 'demote', desc: 'Turunkan admin grup', usage: 'demote @user', group: true,
      async run({ sock, m }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!target) return m.reply('Tag orangnya: *demote @user*');
        const { isBotAdmin } = await getAdmins(sock, m.chat);
        if (!isBotAdmin) return m.reply('Bot harus jadi admin dulu!');
        await sock.groupParticipantsUpdate(m.chat, [target], 'demote');
        await m.reply('✅ Berhasil diturunkan dari admin.', { mentions: [target] });
      }
    },

    kick: {
      name: 'kick', desc: 'Keluarkan member', usage: 'kick @user', group: true,
      async run({ sock, m }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!target) return m.reply('Tag orangnya: *kick @user*');
        const { isBotAdmin } = await getAdmins(sock, m.chat);
        if (!isBotAdmin) return m.reply('Bot harus jadi admin dulu!');
        await sock.groupParticipantsUpdate(m.chat, [target], 'remove');
        await m.reply('👋 Sampai jumpa!', { mentions: [target] });
      }
    },

    add: {
      name: 'add', desc: 'Tambah member ke grup', usage: 'add 628xxxx', group: true,
      async run({ sock, m, args }) {
        if (!args[0]) return m.reply('Masukkan nomor: *add 628578xxxx*');
        const { isBotAdmin } = await getAdmins(sock, m.chat);
        if (!isBotAdmin) return m.reply('Bot harus jadi admin dulu!');
        const jid = toUserJid(args[0]);
        await sock.groupParticipantsUpdate(m.chat, [jid], 'add');
        await m.reply(`✅ Permintaan add dikirim ke @${jid.split('@')[0]}`, { mentions: [jid] });
      }
    },

    hidetag: {
      name: 'hidetag', desc: 'Tag semua member tersembunyi', usage: 'hidetag <teks>', group: true,
      async run({ sock, m, arg }) {
        const meta = await sock.groupMetadata(m.chat);
        // Nomor acak di hidetag berasal dari participants yang berupa @lid.
        const { jids: members, dilewati } = await tag.daftarTag(sock, meta.participants);
        await sock.sendMessage(m.chat, {
          text: (arg || '👋') + (dilewati ? `\n\n_(${dilewati} member tanpa nomor publik dilewati)_` : ''),
          mentions: members
        });
      }
    },

    tagall: {
      name: 'tagall', desc: 'Tag semua member', usage: 'tagall <teks>', group: true,
      async run({ sock, m, arg }) {
        const meta = await sock.groupMetadata(m.chat);
        const { jids: members, dilewati } = await tag.daftarTag(sock, meta.participants);
        const text = `📢 *TAG ALL*\n\n${arg || 'Ada pengumuman!'}\n\n` +
          members.map(x => `• @${tag.namaTag(x)}`).join('\n') +
          (dilewati ? `\n\n_(${dilewati} member tanpa nomor publik dilewati)_` : '');
        await sock.sendMessage(m.chat, { text, mentions: members });
      }
    },

    open: {
      name: 'open', desc: 'Buka grup (semua bisa chat)', usage: 'open', group: true,
      async run({ sock, m }) {
        await sock.groupSettingUpdate(m.chat, 'not_announcement');
        await m.reply('✅ Grup dibuka!');
      }
    },

    close: {
      name: 'close', desc: 'Tutup grup (admin saja)', usage: 'close', group: true,
      async run({ sock, m }) {
        await sock.groupSettingUpdate(m.chat, 'announcement');
        await m.reply('✅ Grup ditutup!');
      }
    },

    setname: {
      name: 'setname', desc: 'Ganti nama grup', usage: 'setname <nama>', group: true,
      async run({ sock, m, arg }) {
        if (!arg) return m.reply('Masukkan nama baru!');
        await sock.groupUpdateSubject(m.chat, arg);
        await m.reply('✅ Nama grup diubah!');
      }
    },

    setdesc: {
      name: 'setdesc', desc: 'Ganti deskripsi grup', usage: 'setdesc <teks>', group: true,
      async run({ sock, m, arg }) {
        if (!arg) return m.reply('Masukkan deskripsi baru!');
        await sock.groupUpdateDescription(m.chat, arg);
        await m.reply('✅ Deskripsi diubah!');
      }
    },

    groupinfo: {
      name: 'groupinfo', desc: 'Info lengkap grup', usage: 'groupinfo',
      alias: ['ginfo', 'infogrup'], group: true,
      async run({ sock, m }) {
        const meta = await sock.groupMetadata(m.chat);
        const g = db.group(m.chat);
        await m.reply(`🏘️ *INFO GRUP*\n\n📌 Nama: ${meta.subject}\n🆔 ID: ${meta.id || m.chat}\n👥 Member: ${meta.participants.length}\n👑 Admin: ${meta.participants.filter(p => p.admin).length}\n📅 Dibuat: ${new Date(meta.creation * 1000).toLocaleDateString('id-ID')}\n\n*Pengaturan Bot:*\n👋 Welcome: ${g.welcome ? 'ON' : 'OFF'}\n🔗 Anti-link: ${g.antilink ? 'ON' : 'OFF'}\n🛡️ Anti-spam: ${g.antispam ? 'ON' : 'OFF'}\n🕌 Adzan: ${g.adzan ? 'ON (' + g.city + ')' : 'OFF'}`);
      }
    },

    welcome: {
      name: 'welcome', desc: 'ON/OFF pesan sambutan', usage: 'welcome on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.welcome = on;
        db.save();
        await m.reply(`👋 Welcome ${on ? 'diaktifkan' : 'dinonaktifkan'}!`);
      }
    },

    antilink: {
      name: 'antilink', desc: 'ON/OFF anti-link grup', usage: 'antilink on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.antilink = on;
        db.save();
        await m.reply(`🔗 Anti-link ${on ? 'diaktifkan' : 'dinonaktifkan'}!`);
      }
    },

    antispam: {
      name: 'antispam', desc: 'ON/OFF anti-spam/flood', usage: 'antispam on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.antispam = on;
        db.save();
        await m.reply(`🛡️ Anti-spam ${on ? 'diaktifkan' : 'dinonaktifkan'}!`);
      }
    },

    autotr: {
      name: 'autotr', desc: 'Auto-translate pesan grup', usage: 'autotr on/off [kode_bahasa]', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        if (/off/i.test(args[0] || '')) {
          g.autoTranslate = null; db.save();
          return m.reply('🌐 Auto-translate dimatikan.');
        }
        const lang = (args[1] || 'id').toLowerCase();
        g.autoTranslate = lang; db.save();
        await m.reply(`🌐 Auto-translate AKTIF → *${lang.toUpperCase()}*\nSemua pesan grup akan diterjemahkan otomatis.`);
      }
    },

    autosticker: {
      name: 'autosticker', desc: 'Auto jadikan stiker foto yang dikirim', usage: 'autosticker on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.autoSticker = on;
        db.save();
        await m.reply(`🎨 Auto-sticker ${on ? 'diaktifkan' : 'dinonaktifkan'}!`);
      }
    },

    warn: {
      name: 'warn', desc: 'Beri peringatan member', usage: 'warn @user', group: true,
      async run({ sock, m }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!target) return m.reply('Tag orangnya: *warn @user*');
        const u = db.user(target);
        u.warn = (u.warn || 0) + 1;
        db.save();
        const max = 3;
        if (u.warn >= max) {
          const { isBotAdmin } = await getAdmins(sock, m.chat);
          if (isBotAdmin) {
            await sock.groupParticipantsUpdate(m.chat, [target], 'remove');
            await m.reply(`⛔ @${target.split('@')[0]} di-kick! (${u.warn}/${max} warn)`, { mentions: [target] });
            u.warn = 0; db.save();
            return;
          }
          return m.reply(`⚠️ @${target.split('@')[0]} mencapai ${u.warn}/${max} warn! (bot bukan admin, tidak bisa kick)`, { mentions: [target] });
        }
        await m.reply(`⚠️ *WARNING* @${target.split('@')[0]}\nPeringatan ${u.warn}/${max}.\nHati-hati ya!`, { mentions: [target] });
      }
    },

    delwarn: {
      name: 'delwarn', desc: 'Hapus peringatan member', usage: 'delwarn @user', group: true,
      async run({ m }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!target) return m.reply('Tag orangnya!');
        const u = db.user(target);
        u.warn = 0;
        db.save();
        await m.reply(`✅ Warn @${target.split('@')[0]} dihapus.`, { mentions: [target] });
      }
    },

    onlyadmin: {
      name: 'onlyadmin',
      desc: '🔒 Mode hanya-admin: perintah hanya jalan untuk admin grup',
      usage: 'onlyadmin on/off/status',
      alias: ['adminonly', 'hanyaadmin', 'modeadmin'],
      group: true,
      async run({ sock, m, args, db: database }) {
        const sub = (args[0] || 'status').toLowerCase();
        const d = database.load();
        d.onlyAdmin = d.onlyAdmin || {};
        if (sub === 'status') {
          const aktif = !!d.onlyAdmin[m.chat];
          return m.reply(
            `🔒 *MODE HANYA-ADMIN*\n━━━━━━━━━━━━━━━━\n` +
            `Status: ${aktif ? '✅ AKTIF' : '❌ NONAKTIF'}\n\n` +
            `${aktif
              ? 'Saat ini hanya *admin* yang bisa memakai perintah bot di grup ini.'
              : 'Saat ini *semua anggota* bisa memakai perintah bot.'}\n\n` +
            `▸ *${cfg.prefix[0]}onlyadmin on* — aktifkan\n` +
            `▸ *${cfg.prefix[0]}onlyadmin off* — matikan`
          );
        }
        const { isAdmin } = await getAdmins(sock, m.chat);
        if (!m.isOwner && !isAdmin && !m.isAdmin) {
          return m.reply('❌ Hanya admin grup yang bisa mengubah pengaturan ini.');
        }
        if (sub === 'on' || sub === 'aktif') {
          d.onlyAdmin[m.chat] = true; database.save(d);
          return m.reply('✅ *MODE HANYA-ADMIN AKTIF*\n\nSekarang hanya admin yang bisa memakai perintah bot di grup ini.');
        }
        if (sub === 'off' || sub === 'mati') {
          d.onlyAdmin[m.chat] = false; database.save(d);
          return m.reply('✅ *MODE HANYA-ADMIN NONAKTIF*\n\nSemua anggota bisa memakai perintah bot lagi.');
        }
        return m.reply(`Gunakan: *${cfg.prefix[0]}onlyadmin on* atau *${cfg.prefix[0]}onlyadmin off*`);
      }
    },

    listadmin: {
      name: 'listadmin', desc: 'Daftar admin grup', usage: 'listadmin', group: true,
      async run({ sock, m }) {
        const { meta, admins } = await getAdmins(sock, m.chat);
        await m.reply(`👑 *ADMIN ${meta.subject}*\n\n` + admins.map((a, i) => `${i + 1}. @${a.split('@')[0]}`).join('\n'),
          { mentions: admins });
      }
    },

    mutegrup: {
      name: 'mutegrup', desc: 'Mode bot diam di grup (owner/admin)', usage: 'mutegrup on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.mute = on;
        db.save();
        await m.reply(`🔇 Bot ${on ? 'diam (mute)' : 'aktif kembali'} di grup ini.`);
      }
    },

    antidesah: {
      name: 'antidesah', desc: '🚫 Anti stiker desah/NSFW (auto hapus)', usage: 'antidesah on/off', group: true,
      alias: ['antistikerdesah', 'antidesak', 'antisensor'],
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.antidesah = on;
        if (/strict/i.test(args.join(' '))) g.antidesahStrict = on;
        db.save();
        await m.reply(`🚫 *ANTI STIKER DESAH* ${on ? 'AKTIF ✅' : 'MATI ❌'}\n\n` +
          (on ? 'Stiker desah/NSFW akan otomatis DIHAPUS!\n' +
            '• Deteksi kata kunci + blocklist hash\n' +
            '• Tambah blokir manual: reply stiker > *blocksticker*\n' +
            '• Mode super ketat: *antidesah strict* (semua stiker non-admin dihapus)'
            : 'Proteksi stiker dimatikan.'));
      }
    },

    blocksticker: {
      name: 'blocksticker', desc: '🚫 Blokir stiker ini permanen (reply stiker)', usage: 'blocksticker (reply stiker)', group: true,
      alias: ['blokstiker'],
      async run({ sock, m, db: database }) {
        const target = m.quoted || m;
        const type = m.quoted ? m.quoted.type : m.type;
        if (!/sticker|webp/.test(type)) return m.reply('Reply stiker yang mau diblokir: *blocksticker*');
        const buf = m.quoted ? await m.quoted.download() : await m.download();
        const mod = require('../lib/moderation');
        const hash = mod.blockSticker(buf, m.sender);
        await m.reply(`🚫 *STIKER DIBLOKIR!*\n🔑 Hash: \`${hash}\`\nStiker ini akan otomatis dihapus di semua grup (jika anti desah aktif).`);
      }
    },

    liststicker: {
      name: 'liststicker', desc: '📋 Daftar stiker yang diblokir', usage: 'liststicker',
      hidden: true,
      async run({ m }) {
        const mod = require('../lib/moderation');
        const list = mod.listBlocked();
        await m.reply(list.length
          ? `🚫 *STIKER TERBLOKIR (${list.length})*\n\n` + list.map((h, i) => `${i + 1}. \`${h}\``).join('\n')
          : 'Belum ada stiker yang diblokir.');
      }
    },

    antidelete: {
      name: 'antidelete', desc: '👁️ Pesan yang dihapus dikirim ulang', usage: 'antidelete on/off', group: true,
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.antidelete = on;
        db.save();
        await m.reply(`👁️ *ANTI-DELETE* ${on ? 'AKTIF ✅' : 'MATI ❌'}\n${on ? 'Pesan yang dihapus member akan dikirim ulang oleh bot!' : ''}`);
      }
    },

    antiviewonce: {
      name: 'antiviewonce', desc: '📸 Media view-once diteruskan utuh', usage: 'antiviewonce on/off', group: true,
      alias: ['antivo'],
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.antiviewonce = on;
        db.save();
        await m.reply(`📸 *ANTI VIEW-ONCE* ${on ? 'AKTIF ✅' : 'MATI ❌'}\n${on ? 'Foto/video sekali lihat akan diteruskan utuh oleh bot!' : ''}`);
      }
    },

    antiedit: {
      name: 'antiedit', desc: '✏️ Bongkar pesan yang diedit (sebelum vs sesudah)', usage: 'antiedit on/off', group: true,
      alias: ['anti editpesan', 'antieditpesan', 'antieditmessage'],
      async run({ m, args }) {
        const g = db.group(m.chat);
        const on = /on/i.test(args[0] || '');
        g.antiedit = on;
        db.save();
        await m.reply(`✏️ *ANTI EDIT PESAN* ${on ? 'AKTIF ✅' : 'MATI ❌'}\n\n` +
          (on ? 'Setiap pesan yang diedit akan dibongkar:\n📝 Sebelum → ✏️ Sesudah\n\n' +
            'Gabung dengan *antidelete on* untuk proteksi lengkap!' : ''));
      }
    },

    setelan: {
      name: 'setelan', desc: '⚙️ Panel pengaturan grup interaktif (tap ON/OFF)', usage: 'setelan [toggle] <fitur>',
      alias: ['panelgrup', 'grupsetelan', 'setgroup'],
      group: true,
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const g = db.group(m.chat);
        const TOGGLES = [
          { key: 'welcome', label: '👋 Welcome pesan sambutan' },
          { key: 'antilink', label: '🔗 Anti-link' },
          { key: 'antispam', label: '🛡️ Anti-spam' },
          { key: 'antidesah', label: '🚫 Anti stiker desah' },
          { key: 'antidelete', label: '👁️ Anti delete pesan' },
          { key: 'antiviewonce', label: '📸 Anti view-once' },
          { key: 'antiedit', label: '✏️ Anti edit pesan' },
          { key: 'autosticker', label: '🎨 Auto stiker foto' },
          { key: 'mute', label: '🔇 Bot diam (mute)' }
        ];
        const meta = await sock.groupMetadata(m.chat).catch(() => null);
        const p = meta?.participants?.find(x => x.id === m.sender);
        const isOwner = String(m.sender).includes(cfg.ownerNumber);
        if (!p?.admin && !isOwner) return m.reply('⚙️ Panel ini khusus *admin grup*!');
        const key = (args[0] || '').toLowerCase();
        const t = TOGGLES.find(x => x.key === key);
        if (t) {
          g[t.key] = !g[t.key];
          db.save();
          await m.reply(`${g[t.key] ? '✅' : '❌'} *${t.label}* sekarang *${g[t.key] ? 'ON' : 'OFF'}*`);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '⚙️ PANEL PENGATURAN GRUP',
          text: 'Ketuk fitur untuk ON/OFF 👇',
          buttons: [
            {
              type: 'select', title: '⚙️ Pengaturan',
              rows: TOGGLES.map(x => ({
                id: `${cfg.prefix[0]}setelan ${x.key}`,
                title: `${g[x.key] ? '🟢' : '🔴'} ${x.label}`,
                description: `Ketuk untuk ${g[x.key] ? 'mematikan' : 'mengaktifkan'}`
              }))
            },
            { id: `${cfg.prefix[0]}groupinfo`, text: 'ℹ️ Info Grup' },
            { id: `${cfg.prefix[0]}menu grup`, text: '📋 Menu Grup' }
          ]
        }, m.raw);
      }
    }
  }
};
