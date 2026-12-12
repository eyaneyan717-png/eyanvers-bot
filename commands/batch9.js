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

    /* ============ IG POST — lihat postingan profil ============ */
    igpost: {
      name: 'igpost', desc: '🖼️ Postingan terbaru sebuah profil Instagram', usage: 'igpost <username>',
      alias: ['igfeed', 'postinganig', 'igmedia'],
      category: 'tools',
      async run({ sock, m, arg }) {
        const cfg2 = require('../config');
        const { jfetch } = require('../lib/api');
        const user = (arg || '').trim().replace(/^@/, '');
        if (!user) return m.reply(`Contoh: *${cfg2.prefix[0]}igpost zynovers*`);
        await m.react('🖼️');

        // 1) IG_SESSIONID (kalau user isi) — dapat timeline_media lengkap
        if (cfg2.api.igsession) {
          try {
            const r = await jfetch(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(user)}`, 20000, {
              headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
                'x-ig-app-id': '936619743392459',
                'X-CSRFToken': cfg2.api.igcsrftoken || 'missing',
                'X-Requested-With': 'XMLHttpRequest',
                Referer: `https://www.instagram.com/${user}/`,
                Cookie: `sessionid=${cfg2.api.igsession}; csrftoken=${cfg2.api.igcsrftoken || 'missing'}`
              }
            });
            const edges = r.json?.data?.user?.edge_owner_to_timeline_media?.edges || [];
            if (edges.length) {
              const isi = edges.slice(0, 6).map((e, i) => {
                const n = e.node;
                const cap = (n.edge_media_to_caption?.edges?.[0]?.node?.text || '').replace(/\s+/g, ' ').slice(0, 70);
                return `${i + 1}. ${n.is_video ? '🎬' : '🖼️'} ❤️ ${n.edge_liked_by?.count || 0} • 💬 ${n.edge_media_to_comment?.count || 0}\n   🔗 instagram.com/p/${n.shortcode}\n   ${cap || '_tanpa caption_'}`;
              }).join('\n\n');
              const total = r.json.data.user.edge_owner_to_timeline_media.count;
              const avatar = r.json.data.user.profile_pic_url;
              const caption = `🖼️ *POSTINGAN @${user.toUpperCase()}*\n_${total} post total_\n\n${isi}`;
              const thumb = edges[0]?.node?.display_url;
              if (thumb) {
                try { return await sock.sendMessage(m.chat, { image: { url: thumb }, caption }, { quoted: m.raw }); } catch (_) {}
              }
              return m.reply(caption);
            }
          } catch (_) {}
        }

        // 2) NexOracle (IG rusak, tapi coba saja)
        try {
          const r = await jfetch(`https://api.nexoracle.com/stalking/insta-user?apikey=${encodeURIComponent(cfg2.api.nexoracle)}&user=${encodeURIComponent(user)}`, 15000);
          if (r.json?.status === 200 && r.json.result) {
            const d = r.json.result;
            return m.reply(`🖼️ *POSTINGAN @${user.toUpperCase()}*\n\n` +
              `👥 Followers: ${d.followers || d.followerCount || '-'}\n` +
              `📸 Postingan: ${d.posts || d.postCount || '-'}\n` +
              `📝 Bio: ${String(d.bio || d.biography || '-').slice(0, 100)}\n\n` +
              `_Untuk daftar post lengkap, isi IG_SESSIONID di .env (gratis)_`);
          }
        } catch (_) {}

        return m.reply(`🖼️ *BELUM BISA AMBIL POSTINGAN*\n\n` +
          `API publik IG sedang memblokir.\n\n` +
          `*Solusi GRATIS:* pakai akunmu sendiri — isi *IG_SESSIONID* + *IG_CSRFTOKEN* di *.env*\n` +
          `Ikuti panduan: *${cfg2.prefix[0]}igsession*\n\n` +
          `Atau buka langsung: https://instagram.com/${user}`);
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
