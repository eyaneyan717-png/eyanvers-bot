'use strict';
/* ================= BATCH 9: STALK LANJUTAN (NexOracle — terverifikasi) =================
 * tgstalk     -> info user Telegram
 * tgchannel   -> info channel Telegram
 * tggroup     -> info grup Telegram
 * wachannel   -> info channel WhatsApp
 * ipstalk     -> info IP address (negara, ISP, lokasi)
 * = 5 endpoint NexOracle yang TERBUKTI HIDUP (diuji 12/12/2026)
 */
const cfg = require('../config');
const { jfetch } = require('../lib/api');

const P = () => cfg.prefix[0];
const potong = (s, n) => { s = String(s ?? ''); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const NX = 'https://api.nexoracle.com';

async function nx(path) {
  if (!cfg.api.nexoracle) throw new Error('NEXORACLE_API_KEY belum diisi');
  const r = await jfetch(`${NX}${path}&apikey=${encodeURIComponent(cfg.api.nexoracle)}`, 20000);
  const j = r.json;
  if (j?.status !== 200) throw new Error(j?.result?.slice?.(0, 80) || 'API menolak (' + (j?.status || r.status) + ')');
  return j.result;
}

module.exports = {
  category: 'tools',
  commands: {
    /* ============ PASANG SESSIONID INSTAGRAM (opsional, gratis) ============ */
    igsession: {
      name: 'igsession', desc: '🔐 Status sessionid Instagram (stalk IG gratis tanpa API key)', usage: 'igsession',
      alias: ['iglogin', 'statusig', 'igsess'],
      owner: true,
      async run({ m }) {
        const c = require('../config');
        const ada = !!c.api.igsession;
        return m.reply(`🔐 *SESSIONID INSTAGRAM*

Status: ${ada ? '✅ *TERPASANG*' : '⚪ *BELUM DIISI*'}

${ada ? 'Stalk IG akan coba pakai akunmu lebih dulu (gratis, tanpa API key).' : ''}

*Cara isi (gratis, 2 menit):*
1. Buka *instagram.com* di browser **desktop**, login
2. Tekan *F12* → tab *Application* (Chrome) / *Storage* (Firefox)
3. Cookies → *https://www.instagram.com*
4. Cari *sessionid* → salin nilainya (~50 karakter)
5. Cari *csrftoken* → salin nilainya
6. Di file *.env* server, tambah:
\`\`\`
IG_SESSIONID=nilai_sessionid
IG_CSRFTOKEN=nilai_csrftoken
\`\`\`
7. Restart bot → coba *${require('../config').prefix[0]}igstalk instagram*

⚠️ *peringatan*
• sessionid = kunci akun IG-mu — *JANGAN* dibagikan ke siapa pun
• Pakai *akun cadangan*, bukan akun utama
• Terlalu banyak request bisa kena cekal sementara
• Kalau ragu, jangan diisi — pakai *RAPIDAPI_KEY* saja

💡 Tanpa sessionid, bot tetap coba API publik lain (sering down).`);
      }
    },

    /* -------- TELEGRAM USER -------- */
    tgstalk: {
      name: 'tgstalk', desc: '✈️ Info user Telegram', usage: 'tgstalk <username>',
      alias: ['telegramstalk', 'stalktg', 'tguser'],
      async run({ sock, m, arg }) {
        const user = (arg || '').trim().replace(/^@/, '');
        if (!user) return m.reply(`Contoh: *${P()}tgstalk telegram*`);
        await m.react('✈️');
        try {
          const d = await nx(`/stalking/telegram-user?user=${encodeURIComponent(user)}`);
          const isi = `✈️ *TELEGRAM: @${user}*

┃ 👤 Nama     : ${potong(d.name || '-', 40)}
┃ 📝 Bio      : ${potong(d.bio || '-', 90)}
┃ 🔗 Link     : ${d.url || '-'}`;
          if (d.image) {
            try {
              return await sock.sendMessage(m.chat, { image: { url: d.image }, caption: isi }, { quoted: m.raw });
            } catch (_) {}
          }
          return m.reply(isi);
        } catch (e) {
          return m.reply(`✈️ *GAGAL:* ${e.message.slice(0, 100)}\n\nPastikan username benar. Contoh: *${P()}tgstalk telegram*`);
        }
      }
    },

    tgchannel: {
      name: 'tgchannel', desc: '📢 Info channel Telegram', usage: 'tgchannel <username>',
      alias: ['tgsaluran', 'stalkchannel'],
      async run({ m, arg }) {
        const user = (arg || '').trim().replace(/^@/, '');
        if (!user) return m.reply(`Contoh: *${P()}tgchannel telegram*`);
        await m.react('📢');
        try {
          const d = await nx(`/stalking/telegram-channel?user=${encodeURIComponent(user)}`);
          return m.reply(`📢 *CHANNEL TELEGRAM: @${String(d.username || user).replace(/^@/, '')}*

┃ 📛 Judul    : ${potong(d.title || d.name || '-', 50)}
┃ 👥 Anggota  : ${d.members || d.subscribers || '-'}
┃ 📝 Deskripsi: ${potong(d.description || d.bio || '-', 110)}
┃ 🔗 Link     : ${d.url || 'https://t.me/' + user}`);
        } catch (e) {
          return m.reply(`📢 *GAGAL:* ${e.message.slice(0, 90)}`);
        }
      }
    },

    tggroup: {
      name: 'tggroup', desc: '👥 Info grup Telegram', usage: 'tggroup <username>',
      alias: ['tggrup', 'stalktggroup'],
      async run({ m, arg }) {
        const user = (arg || '').trim().replace(/^@/, '');
        if (!user) return m.reply(`Contoh: *${P()}tggroup grupku*`);
        await m.react('👥');
        try {
          const d = await nx(`/stalking/telegram-group?user=${encodeURIComponent(user)}`);
          return m.reply(`👥 *GRUP TELEGRAM: @${String(d.username || user).replace(/^@/, '')}*

┃ 📛 Judul    : ${potong(d.title || d.name || '-', 50)}
┃ 👥 Anggota  : ${d.members || '-'}
┃ 📝 Deskripsi: ${potong(d.description || d.bio || '-', 110)}
┃ 🔗 Link     : ${d.url || 'https://t.me/' + user}`);
        } catch (e) {
          return m.reply(`👥 *GAGAL:* ${e.message.slice(0, 90)}`);
        }
      }
    },

    /* -------- WHATSAPP CHANNEL -------- */
    wachannel: {
      name: 'wachannel', desc: '📢 Info channel WhatsApp (dari link)', usage: 'wachannel <link>',
      alias: ['infokanal', 'salturanwa', 'channelinfo'],
      async run({ sock, m, arg }) {
        const url = (arg || '').trim();
        if (!/whatsapp\.com\/channel\//i.test(url)) {
          return m.reply(`Kirim link channel WhatsApp.\nContoh:\n*${P()}wachannel https://whatsapp.com/channel/0029Vaq9pCUEawdzlDYdYF3p*`);
        }
        await m.react('📢');
        try {
          const d = await nx(`/stalking/whatsapp-channel?url=${encodeURIComponent(url)}`);
          const isi = `📢 *CHANNEL WHATSAPP*

┃ 📛 Judul     : ${potong(d.title || d.name || '-', 50)}
┃ 👥 Followers : ${d.followers || d.subscribers || '-'}
┃ 📝 Deskripsi : ${potong(d.description || '-', 130)}
┃ 🔗 Link      : ${d.link || url}`;
          if (d.image) {
            try {
              return await sock.sendMessage(m.chat, { image: { url: d.image }, caption: isi }, { quoted: m.raw });
            } catch (_) {}
          }
          return m.reply(isi);
        } catch (e) {
          return m.reply(`📢 *GAGAL:* ${e.message.slice(0, 90)}`);
        }
      }
    },

    /* -------- IP STALK -------- */
    ipstalk: {
      name: 'ipstalk', desc: '🌐 Info alamat IP (negara, ISP, lokasi)', usage: 'ipstalk <ip>',
      alias: ['ipinfo', 'cekip', 'infotip'],
      async run({ m, arg }) {
        const ip = (arg || '').trim();
        if (!ip) return m.reply(`Contoh: *${P()}ipstalk 8.8.8.8*`);
        await m.react('🌐');
        try {
          const d = await nx(`/stalking/ip?q=${encodeURIComponent(ip)}`);
          const bendera = d.countryCode ? `https://flagcdn.com/w80/${String(d.countryCode).toLowerCase()}.png` : null;
          const isi = `🌐 *INFO IP: ${d.query || ip}*

┃ 🌍 Negara   : ${d.country || '-'} ${d.countryCode ? '(' + d.countryCode + ')' : ''}
┃ 🗺️ Wilayah  : ${d.regionName || '-'} ${d.city ? '• ' + d.city : ''}
┃ 📮 Kode pos : ${d.zip || '-'}
┃ 📡 ISP      : ${d.isp || d.org || '-'}
┃ 🏢 Organisasi: ${potong(d.org || d.as || '-', 40)}
┃ 🕐 Zona waktu: ${d.timezone || '-'}
┃ 📍 Koordinat: ${d.lat || '-'}, ${d.lon || '-'}`;
          if (bendera && m.sock) {
            try {
              return await m.sock.sendMessage(m.chat, { image: { url: bendera }, caption: isi }, { quoted: m.raw });
            } catch (_) {}
          }
          return m.reply(isi);
        } catch (e) {
          return m.reply(`🌐 *GAGAL:* ${e.message.slice(0, 90)}`);
        }
      }
    }
  }
};
