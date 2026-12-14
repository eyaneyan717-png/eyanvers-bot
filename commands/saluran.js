'use strict';
/**
 * SALURAN (WHATSAPP CHANNEL) — fitur "buatkan bot saya saluran".
 *
 * Bot WhatsApp biasa bisa MEMBUAT saluran resmi lewat API Baileys:
 *   sock.newsletterCreate(nama, deskripsi)  -> jid saluran (…@newsletter)
 *   sock.newsletterUpdatePicture(jid, buf)  -> pasang foto profil saluran
 *   sock.newsletterUpdateDescription / Name
 *   sock.newsletterSubscribers(jid)         -> jumlah pengikut
 *   sock.sendMessage(jid, { image/text })   -> kirim postingan ke saluran
 *
 * Data saluran disimpan di database (d.saluran) supaya bisa dipakai lagi.
 */
const cfg = require('../config');
const db = require('../lib/database');
const fs = require('fs');
const path = require('path');
const P = cfg.prefix[0];

function simpanSaluran(data) {
  const d = db.load();
  d.saluran = Object.assign({}, d.saluran || {}, data);
  db.save();
  return d.saluran;
}
function ambilSaluran() {
  const d = db.load();
  return d.saluran || null;
}
function avatarSaluran() {
  for (const f of ['avatar-saluran.jpg', 'avatar-saluran2.jpg']) {
    try { return fs.readFileSync(path.join(__dirname, '..', 'assets', f)); } catch (_) {}
  }
  return null;
}

module.exports = {
  category: 'owner',
  commands: {
    /* ============ BUAT SALURAN ============ */
    bukusaluran: {
      name: 'bukasaluran',
      alias: ['bukusaluran', 'createsaluran', 'buatchannel'],
      desc: 'Buat saluran WhatsApp resmi milik bot (sekali saja)',
      usage: `${P}bukasaluran`,
      category: 'owner',
      async run({ sock, m, args }) {
        if (typeof sock.newsletterCreate !== 'function') {
          return m.reply('❌ Server WA ini tidak mendukung pembuatan saluran.');
        }
        const ada = ambilSaluran();
        if (ada && ada.jid) {
          return m.reply(`ℹ️ Saluran sudah ada:\n*${ada.nama}*\nID: ${ada.jid}\n\nLihat: *${P}saluran*`);
        }
        const nama = (args || []).join(' ').trim() ||
          `${cfg.botName} • ${cfg.ownerName}`;
        await m.react('📢');
        try {
          const info = await sock.newsletterCreate(nama, `Saluran resmi ${cfg.botName}. Info fitur, update bot, dan pengumuman dari ${cfg.ownerName}.`);
          const jid = info?.id || info?.jid || '';
          simpanSaluran({
            jid,
            nama,
            deskripsi: `Saluran resmi ${cfg.botName}`,
            dibuat: Date.now(),
            invite: info?.invite || ''
          });
          // foto profil saluran (avatar anime asli)
          const foto = avatarSaluran();
          if (foto && jid) {
            try { await sock.newsletterUpdatePicture(jid, foto); } catch (e) { console.warn('[SALURAN] foto gagal:', e.message.slice(0, 60)); }
          }
          await m.reply(
            `✅ *SALURAN DIBUAT*\n\n` +
            `📢 Nama: *${nama}*\n` +
            `🆔 ID: \`${jid}\`\n` +
            `🔗 Undangan: ${info?.invite ? 'https://whatsapp.com/channel/' + info.invite : '(belum tersedia)'}\n\n` +
            `Pasang foto: *${P}setsaluran fotosaluran*\n` +
            `Kirim pengumuman: *${P}postsaluran <teks>*\n` +
            `Lihat status: *${P}saluran*`
          );
        } catch (e) {
          console.error('[SALURAN] gagal buat:', e.message);
          await m.reply(`❌ Gagal membuat saluran: ${e.message.slice(0, 120)}\n\n_Coba lagi nanti — server WA kadang menolak pembuatan saluran untuk akun baru._`);
        }
      }
    },

    /* ============ LIHAT STATUS ============ */
    saluran: {
      name: 'saluranku',
      alias: ['channelsaya', 'channels'],
      desc: 'Info saluran bot (pengikut, ID, link)',
      usage: `${P}saluranku`,
      category: 'owner',
      async run({ sock, m }) {
        const s = ambilSaluran();
        if (!s || !s.jid) {
          return m.reply(`📢 *SALURAN BELUM ADA*\n\nBuat dengan: *${P}bukusaluran*\n\nSaluran dipakai untuk mengirim pengumuman & update bot ke pengikut.`);
        }
        let jumlah = '—';
        try {
          if (typeof sock.newsletterSubscribers === 'function') {
            const r = await sock.newsletterSubscribers(s.jid);
            jumlah = r?.subscribers ?? '—';
          }
        } catch (_) {}
        let invite = s.invite;
        try {
          if (!invite && typeof sock.newsletterMetadata === 'function') {
            const meta = await sock.newsletterMetadata('jid', s.jid);
            invite = meta?.invite || '';
            if (invite) simpanSaluran({ invite });
          }
        } catch (_) {}
        await m.reply(
          `📢 *SALURAN ${cfg.botName.toUpperCase()}*\n\n` +
          `Nama: *${s.nama}*\n` +
          `ID: \`${s.jid}\`\n` +
          `Pengikut: *${jumlah}*\n` +
          `Dibuat: ${new Date(s.dibuat || Date.now()).toLocaleDateString('id-ID')}\n` +
          (invite ? `🔗 https://whatsapp.com/channel/${invite}` : '🔗 _(link undangan belum ada)_') +
          `\n\n*${P}postsaluran <teks>* — kirim pengumuman\n*${P}setsaluran fotosaluran* — ganti foto`
        );
      }
    },

    /* ============ UBAH NAMA / DESKRIPSI / FOTO ============ */
    setsaluran: {
      name: 'aturchannel',
      alias: ['setsaluranku'],
      desc: 'Ubah nama, deskripsi, atau foto saluran bot',
      usage: `${P}aturchannel nama <teks>`,
      category: 'owner',
      async run({ sock, m, args }) {
        const s = ambilSaluran();
        if (!s || !s.jid) return m.reply(`Buat dulu: *${P}bukusaluran*`);
        const aksi = String(args[0] || '').toLowerCase();
        try {
          if (aksi === 'fotosaluran' || aksi === 'foto') {
            const foto = avatarSaluran();
            if (!foto) return m.reply('File avatar tidak ditemukan.');
            await sock.newsletterUpdatePicture(s.jid, foto);
            return m.reply('✅ Foto saluran diperbarui (avatar anime).');
          }
          if (aksi === 'nama' || aksi === 'name') {
            const n = args.slice(1).join(' ').trim();
            if (!n) return m.reply(`Format: *${P}setsaluran nama <teks>*`);
            await sock.newsletterUpdateName(s.jid, n);
            simpanSaluran({ nama: n });
            return m.reply('✅ Nama saluran: *' + n + '*');
          }
          if (aksi === 'desc' || aksi === 'deskripsi') {
            const d2 = args.slice(1).join(' ').trim();
            if (!d2) return m.reply(`Format: *${P}setsaluran desc <teks>*`);
            await sock.newsletterUpdateDescription(s.jid, d2);
            simpanSaluran({ deskripsi: d2 });
            return m.reply('✅ Deskripsi saluran diperbarui.');
          }
          await m.reply(
            `⚙️ *ATUR SALURAN*\n\n` +
            `• *${P}setsaluran fotosaluran* — pasang avatar anime\n` +
            `• *${P}setsaluran nama <teks>*\n` +
            `• *${P}setsaluran desc <teks>*`
          );
        } catch (e) { await m.reply('❌ Gagal: ' + e.message.slice(0, 100)); }
      }
    },

    /* ============ KIRIM POSTINGAN ============ */
    postsaluran: {
      name: 'postchannel',
      alias: ['kirimchannel'],
      desc: 'Kirim pengumuman ke saluran bot',
      usage: `${P}postchannel <teks>`,
      category: 'owner',
      async run({ sock, m, args }) {
        const s = ambilSaluran();
        if (!s || !s.jid) return m.reply(`Buat dulu: *${P}bukusaluran*`);
        const teks = (args || []).join(' ').trim() || (m.quoted && m.quoted.text) || '';
        if (!teks) return m.reply(`Format: *${P}postsaluran <teks pengumuman>*`);
        await m.react('📤');
        try {
          await sock.sendMessage(s.jid, { text: `📢 *${cfg.botName.toUpperCase()}*\n\n${teks}` });
          await m.reply('✅ Pengumuman terkirim ke saluran.');
        } catch (e) { await m.reply('❌ Gagal kirim: ' + e.message.slice(0, 100)); }
      }
    },

    /* ============ LEADERBOARD / AJAK GABUNG ============ */
    ajaksaluran: {
      name: 'ajakchannel',
      alias: ['ajaksaluranku'],
      desc: 'Kirim kartu ajakan ikut saluran ke chat',
      usage: `${P}ajakchannel`,
      category: 'owner',
      async run({ sock, m }) {
        const s = ambilSaluran();
        if (!s || !s.jid) return m.reply(`Buat dulu: *${P}bukusaluran*`);
        let invite = s.invite;
        if (!invite) {
          try { const meta = await sock.newsletterMetadata('jid', s.jid); invite = meta?.invite || ''; if (invite) simpanSaluran({ invite }); } catch (_) {}
        }
        const ios = require('../lib/ios-mockup');
        let gambar = null;
        try { gambar = fs.readFileSync(path.join(__dirname, '..', 'assets', 'banners', 'menu.jpg')); } catch (_) {}
        const kartu = await ios.infoSaluran({
          nama: s.nama, pengikut: '',
          subtitle: 'Saluran WhatsApp resmi · dikelola ' + (cfg.botName || 'bot'),
          deskripsi: `Ikuti saluran resmi ${cfg.botName} untuk pengumuman fitur baru, update, dan tips pemakaian bot.`,
          stat1: ['Fitur', String([...new Set([...require('./index').values()].map(c => c.name))].length)],
          stat2: ['Status', 'Aktif'],
          jam: new Date().toTimeString().slice(0, 5).replace(':', '.'),
          gambar, tipe: 'Saluran'
        });
        await sock.sendMessage(m.chat, {
          image: kartu,
          caption: invite
            ? `📢 *IKUTI SALURAN RESMI*\n\n${s.nama}\nhttps://whatsapp.com/channel/${invite}`
            : `📢 *SALURAN RESMI*\n\n${s.nama}\n_(link undangan belum tersedia — buka ${P}saluran)_`
        }, { quoted: m.raw });
      }
    }
  }
};
