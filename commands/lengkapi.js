'use strict';
/* ============================================================
   🧰 EYANVERS PLENGKAPI KATEGORI — 18 fitur untuk kategori
   yang kurang: downloader, AI, sticker, grup, ekonomi,
   tools, kuis edukasi, + niche gelombang 3.
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');
const db = require('../lib/database');
const tools = require('../lib/tools');
const ai = require('../lib/ai');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const tanggalStr = () => new Date().toISOString().slice(0, 10);

const PANTUN = [
  'Kalau ada jarum yang patah,\nJangan disimpan di dalam saku,\nKalau ada teman yang tersakiti,\nJangan disimpan di dalam hatiku',
  'Pergi ke pasar membeli duku,\nDuku dibeli untuk buah hati,\nKalau kamu sedang berduku,\nAku siap jadi tempat berlindung sejati',
  'Buah mangga manis rasanya,\nDimakan siang di atas kursi,\nKalau kamu merasa sendirianya,\nIngat ada aku yang selalu abadi'
];

/* FIX BUG: dulu panel ini bergantung penuh pada sendInteractive (poll-first).
   Kalau poll ditolak server, TIDAK ADA pesan sama sekali -> user melihat bot
   DIAM setelah menunggu ±14 detik. Sekarang: kirim teks dulu (selalu sampai),
   tombol menyusul sebagai pelengkap. */
async function dlPanel(sock, m, judul, teks) {
  const isi = `╭─〔 ${judul} 〕─⬣\n\n${teks}\n\n╰────────────⬣`;
  let terkirim = false;
  try {
    await sock.sendMessage(m.chat, { text: isi }, { quoted: m.raw });
    terkirim = true;
  } catch (_) {}
  if (!terkirim) { try { await m.reply(isi); terkirim = true; } catch (_) {} }
  // tombol pelengkap (kalau gagal, teks di atas sudah terkirim)
  try {
    await require('../lib/panel').kirimTombolAsli(sock, m.chat, {
      text: '📥 *NAVIGASI*',
      footer: cfg.botName,
      buttons: [
        { type: 'reply', title: '📥 Menu Downloader', id: `${cfg.prefix[0]}menu downloader` },
        { type: 'reply', title: '⚡ Cek Koneksi', id: `${cfg.prefix[0]}ping` }
      ]
    }, m.raw);
  } catch (_) {}
  return true;
}

const commands = {
    /* ============ 📥 DOWNLOADER ============ */
    twitter: {
      name: 'twitter', desc: '🐦 Download Video/Foto Twitter (X) — tempel link!', usage: 'twitter <url>',
      category: 'downloader',
      alias: ['twdownload', 'xdown'],
      async run({ sock, m, args }) {
        const url = args[0];
        if (!url) return dlPanel(sock, m, '🐦 DOWNLOADER TWITTER', `Tempel link Twitter/X!\nContoh: *${cfg.prefix[0]}twitter https://x.com/user/status/123*`);
        try {
          const r = await tools.fetchJSON(`https://api.siputzx.my.id/api/d/twitter?url=${encodeURIComponent(url)}`);
          const R = (r && (r.json || r));   // fetchJSON mengembalikan {ok,status,json,text}
          const d = R.data || R.result || R;
          const video = d.url || d.video || d.media || (Array.isArray(d) ? d[0] : null);
          if (!video) throw new Error('no media');
          await sock.sendMessage(m.chat, { video: { url: video }, caption: '🐦 *Twitter/X Download* ✅' }, { quoted: m.raw });
        } catch {
          return dlPanel(sock, m, '🐦 TWITTER DOWNLOADER', '⚠️ Gagal mengambil media (API sibuk / link tidak valid). Coba lagi nanti ya!');
        }
      }
    },

    facebook: {
      name: 'facebook', desc: '📘 Download Video Facebook — tempel link!', usage: 'facebook <url>',
      category: 'downloader',
      alias: ['fbdown', 'fbdl'],
      async run({ sock, m, args }) {
        const url = args[0];
        if (!url) return dlPanel(sock, m, '📘 DOWNLOADER FACEBOOK', `Tempel link video Facebook!\nContoh: *${cfg.prefix[0]}facebook https://fb.watch/xxx*`);
        try {
          const r = await tools.fetchJSON(`https://api.siputzx.my.id/api/d/facebook?url=${encodeURIComponent(url)}`);
          const R = (r && (r.json || r));   // fetchJSON mengembalikan {ok,status,json,text}
          const d = R.data || R.result || R;
          const video = d.url || d.video || d.hd || d.sd || (Array.isArray(d) ? d[0] : null);
          if (!video) throw new Error('no media');
          await sock.sendMessage(m.chat, { video: { url: video }, caption: '📘 *Facebook Download* ✅' }, { quoted: m.raw });
        } catch {
          return dlPanel(sock, m, '📘 FACEBOOK DOWNLOADER', '⚠️ Gagal mengambil video (API sibuk / link tidak valid). Coba lagi nanti ya!');
        }
      }
    },

    mediafire: {
      name: 'mediafire', hidden: true, desc: '📦 Info & Link File MediaFire — tempel link!', usage: 'mediafire <url>',
      category: 'downloader',
      alias: ['mfdl', 'mediafiredl'],
      async run({ sock, m, args }) {
        const url = args[0];
        if (!url) return dlPanel(sock, m, '📦 MEDIAFIRE DOWNLOADER', `Tempel link MediaFire!\nContoh: *${cfg.prefix[0]}mediafire https://www.mediafire.com/file/xxx*`);
        try {
          const r = await tools.fetchJSON(`https://api.siputzx.my.id/api/d/mediafire?url=${encodeURIComponent(url)}`);
          const R = (r && (r.json || r));   // fetchJSON mengembalikan {ok,status,json,text}
          const d = R.data || R.result || R;
          if (!d || (!d.url && !d.link)) throw new Error('no data');
          return dlPanel(sock, m, '📦 FILE MEDIAFIRE DITEMUKAN', `📄 Nama: *${d.filename || d.name || 'file'}*\n📦 Ukuran: *${d.size || '?'}*\n\n🔗 Link unduh langsung:\n${d.url || d.link}`);
        } catch {
          return dlPanel(sock, m, '📦 MEDIAFIRE DOWNLOADER', '⚠️ Gagal mengambil data file (API sibuk / link tidak valid).');
        }
      }
    },

    threads: {
      name: 'threads', desc: '🧵 Download Video/Foto Threads — tempel link!', usage: 'threads <url>',
      category: 'downloader',
      alias: ['threadssave', 'threadsdl'],
      async run({ sock, m, args }) {
        const url = args[0];
        if (!url) return dlPanel(sock, m, '🧵 DOWNLOADER THREADS', `Tempel link postingan Threads!\nContoh: *${cfg.prefix[0]}threads https://www.threads.net/@user/post/xxx*`);
        try {
          const r = await tools.fetchJSON(`https://api.siputzx.my.id/api/d/threads?url=${encodeURIComponent(url)}`);
          const R = (r && (r.json || r));   // fetchJSON mengembalikan {ok,status,json,text}
          const d = R.data || R.result || R;
          const video = d.url || d.video || d.media || (Array.isArray(d) ? d[0] : null);
          if (!video) throw new Error('no media');
          await sock.sendMessage(m.chat, { video: { url: video }, caption: '🧵 *Threads Download* ✅' }, { quoted: m.raw });
        } catch {
          return dlPanel(sock, m, '🧵 THREADS DOWNLOADER', '⚠️ Gagal mengambil media (API sibuk / link tidak valid). Coba lagi nanti ya!');
        }
      }
    },

    /* ============ 🤖 AI ============ */
    guru: {
      name: 'guru', desc: '📚 Guru Pribadi — bantuan PR & penjelasan pelajaran!', usage: 'guru <pertanyaan>',
      category: 'ai',
      alias: ['gurubelajar', 'belajarai', 'pr'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Tanya apa saja ke Guruku! Contoh: *${cfg.prefix[0]}guru jelaskan fotosintesis dengan sederhana*`);
        await m.reply('📚 *Guru sedang menjelaskan...*');
        const jawab = await ai.chatAI(arg, { system: 'Kamu adalah guru yang sabar, ramah, dan menyenangkan bernama Pak Guru Eyan. Jelaskan materi pelajaran dengan bahasa sederhana, contoh nyata, dan langkah demi langkah untuk siswa Indonesia. Beri semangat belajar di akhir.' });
        await m.reply(`📚 *Guru Eyan*\n\n${jawab}\n\n_Semangat belajar!_ 💪`);
      }
    },

    dokter: {
      name: 'dokter', desc: '🩺 Dokter Eyan — info kesehatan umum (bukan pengganti dokter sungguhan)!', usage: 'dokter <keluhan>',
      category: 'ai',
      alias: ['dokterku', 'sehatai'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Ceritakan keluhanmu! Contoh: *${cfg.prefix[0]}dokter tenggorokan sakit saat menelan*\n\n⚠️ _Ini hanya informasi umum, bukan diagnosis medis._`);
        await m.reply('🩺 *Dokter Eyan memeriksa...*');
        const jawab = await ai.chatAI(arg, { system: 'Kamu adalah Dokter Eyan, tenaga kesehatan yang empatik. Beri informasi kesehatan umum, tips perawatan di rumah, dan tanda kapan harus ke dokter sungguhan. SELALU akhiri dengan disclaimer: informasi ini bukan diagnosis medis dan konsultasikan ke tenaga kesehatan profesional.' });
        await m.reply(`🩺 *Dokter Eyan*\n\n${jawab}`);
      }
    },

    chef: {
      name: 'chef', desc: '👨‍🍳 Chef Eyan — ide masak dari bahan yang kamu punya!', usage: 'chef <bahan yang ada>',
      category: 'ai',
      alias: ['koki', 'masakai'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Sebutkan bahan yang ada di dapurmu! Contoh: *${cfg.prefix[0]}chef telur, mie, sawi, kecap*`);
        await m.reply('👨‍🍳 *Chef Eyan sedang berpikir...*');
        const jawab = await ai.chatAI(arg, { system: 'Kamu adalah Chef Eyan, koki Indonesia yang kreatif. Berikan 2-3 ide masakan sederhana dari bahan yang disebutkan, lengkap dengan langkah singkat, waktu memasak, dan tips anti gagal. Gunakan bumbu yang mudah ditemukan di Indonesia.' });
        await m.reply(`👨‍🍳 *Chef Eyan*\n\n${jawab}\n\n_Selamat memasak!_ 🍳`);
      }
    },

    /* ============ 📦 STICKER ============ */
    emojimix: {
      name: 'emojimix', desc: '🎨 Emoji Mix — campur 2 emoji jadi kreasi baru!', usage: 'emojimix 😀 + 😈',
      category: 'sticker',
      alias: ['mixemoji', 'campuremoji'],
      async run({ sock, m, args }) {
        const teks = args.join(' ');
        const emojis = teks.match(/\p{Extended_Pictographic}/gu) || [];
        if (emojis.length < 2) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎨 EMOJI MIX',
            text: `Campur 2 emoji jadi kreasi unik!\nContoh: *${cfg.prefix[0]}emojimix 😇 + 😈*`,
            buttons: [
              { id: `${cfg.prefix[0]}emojimix 😇 + 😈`, text: '😇😈 Malaiblis' },
              { id: `${cfg.prefix[0]}emojimix 🐱 + 🦁`, text: '🐱🦁 CatLion' },
              { id: `${cfg.prefix[0]}emojimix 🌊 + 🔥`, text: '🌊🔥 SteamWave' }
            ]
          }, m.raw);
        }
        const [a, b] = emojis;
        const NAMA = ['Malaiblis', 'Surgapetir', 'Cataur', 'Lionfish', 'SteamWave', 'IceFlame', 'SunMoon', 'Dragonix', 'Ghostberry', 'StarStorm', 'EmberWing', 'FrostHeart'];
        const seed = (a.codePointAt(0) + b.codePointAt(0));
        return panel.sendInteractive(sock, m.chat, {
          title: `🎨 HASIL MIX: ${a}${b}`,
          text: `*${a}* + *${b}* = *${a}${b} ${NAMA[seed % NAMA.length]}*\n\n✨ Kekuatan: *${40 + (seed % 60)}%*\n🎭 Karakter: *${['Ceria tapi berbahaya', 'Lembut tapi misterius', 'Kuat tapi penyayang', 'Lucu tapi licik', 'Tenang tapi meledak'][seed % 5]}*\n\n_Kirim ke temanmu!_`,
          buttons: [
            { id: `${cfg.prefix[0]}emojimix ${a} + ${b}`, text: '🔄 Mix Ulang' },
            { id: `${cfg.prefix[0]}qc ${a}${b} ${NAMA[seed % NAMA.length]}`, text: '🎴 Jadi Stiker' }
          ]
        }, m.raw);
      }
    },

    /* ============ 👥 GRUP ============ */
    carimember: {
      name: 'carimember', desc: '🔍 Cari Member Grup — cari siapa dari namanya!', usage: 'carimember <nama>',
      category: 'grup',
      alias: ['cariuser', 'cariorang'],
      async run({ sock, m, args, db: database }) {
        const kata = (args[0] || '').toLowerCase();
        if (!kata) return m.reply(`Cari member dari nama!\nContoh: *${cfg.prefix[0]}carimember budi*`);
        try {
          const meta = await sock.groupMetadata(m.chat);
          const tagMod = require('../lib/tag');
          const cocok = meta.participants.filter(p => (p.notify || tagMod.namaTag(p.id)).toLowerCase().includes(kata));
          if (!cocok.length) return m.reply(`Tidak ada member dengan nama "*${kata}*".`);
          const nomorCocok = (await tagMod.daftarTag(sock, cocok.slice(0, 10))).jids;
          return panel.sendInteractive(sock, m.chat, {
            title: `🔍 HASIL PENCARIAN: ${cocok.length} MEMBER`,
            text: nomorCocok.map((j, i) => `${i + 1}. @${tagMod.namaTag(j)}`).join('\n'),
            buttons: [{ id: `${cfg.prefix[0]}tagall`, text: '📢 Tag Semua' }],
            mentions: nomorCocok
          }, m.raw);
        } catch {
          return m.reply('⚠️ Hanya bisa di grup!');
        }
      }
    },

    /* ============ 💰 EKONOMI ============ */
    maling: {
      name: 'maling', desc: '🥷 Maling — curi uang temanmu (berisiko ditangkap!)!', usage: 'maling @user',
      category: 'ekonomi',
      alias: ['copet', 'rampok'],
      async run({ sock, m, args, db: database }) {
        const men = m.mentions && (m.mentions || [])[0];
        if (!men) return m.reply(`Tag korbannya! Contoh: *${cfg.prefix[0]}maling @teman*\n\n⚠️ Berisiko ditangkap dan didenda!`);
        const u = database.user(m.sender);
        const korban = database.user(men);
        const COOLDOWN = 30 * 60 * 1000;
        const sisa = (u.lastMaling || 0) + COOLDOWN - Date.now();
        if (sisa > 0) return m.reply(`🚔 Polisi masih berpatroli! Tunggu *${Math.ceil(sisa / 60000)} menit* lagi.`);
        if (korban.money < 100) return m.reply('Korbannya tidak punya uang... cari yang lebih kaya! 😅');
        u.lastMaling = Date.now();
        const sukses = Math.random() < 0.45;
        if (sukses) {
          const curi = Math.min(korban.money, 50 + Math.floor(Math.random() * 251));
          korban.money -= curi;
          u.money += curi;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🥷 BERHASIL MENCURI +$${curi}!`,
            text: `Kamu berhasil mengambil *$${curi}* dari @${men.split('@')[0]}! 💰\n\n_Kabur sebelum ketahuan!_ 🏃💨`,
            buttons: [
              { id: `${cfg.prefix[0]}balance`, text: '💳 Cek Saldo' },
              { id: `${cfg.prefix[0]}maling`, text: '🥷 Maling Lagi' }
            ],
            mentions: [men]
          }, m.raw);
        }
        const denda = 30 + Math.floor(Math.random() * 121);
        u.money = Math.max(0, u.money - denda);
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `🚔 TERTANGKAP! DENDA $${denda}`,
          text: `Kamu ketahuan warga dan dihukum denda *$${denda}*! 😵\n\n_Nasib maling... coba lagi 30 menit._`,
          buttons: [
            { id: `${cfg.prefix[0]}kerja`, text: '💼 Kerja Jujur Saja' },
            { id: `${cfg.prefix[0]}balance`, text: '💳 Cek Saldo' }
          ]
        }, m.raw);
      }
    },

    ternak: {
      name: 'ternak', desc: '🐔 Ternak Ayam — beli ayam, panen telur tiap hari!', usage: 'ternak / ternak beli / ternak panen / ternak jual',
      category: 'ekonomi',
      alias: ['ternakan', 'ayam'],
      async run({ sock, m, args, db: database }) {
        const u = database.user(m.sender);
        u.ternak = u.ternak || { ayam: 0, telur: 0, lastPanen: 0 };
        const sub = (args[0] || 'status').toLowerCase();
        const T = u.ternak;
        if (sub === 'beli') {
          if (u.money < 200) return m.reply('Ayam berharga *$200* per ekor! Saldomu kurang.');
          u.money -= 200;
          T.ayam++;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🐔 AYAM DIBELI! (${T.ayam} ekor)`,
            text: `Satu ayam baru bergabung ke peternakanmu! 🥚\n\n_Panen telur setiap 6 jam dengan *ternak panen*._`,
            buttons: [
              { id: `${cfg.prefix[0]}ternak beli`, text: '🐔 Beli Lagi ($200)' },
              { id: `${cfg.prefix[0]}ternak panen`, text: '🥚 Panen!' }
            ]
          }, m.raw);
        }
        if (sub === 'panen') {
          const sisa = (T.lastPanen || 0) + 6 * 3600 * 1000 - Date.now();
          if (sisa > 0) return m.reply(`Ayam-ayam masih bertelur... panen lagi dalam *${Math.ceil(sisa / 60000)} menit*! ⏳`);
          const hasil = T.ayam * (1 + Math.floor(Math.random() * 3));
          T.telur += hasil;
          T.lastPanen = Date.now();
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🥚 PANEN TELUR +${hasil}!`,
            text: `Telur terkumpul: *${T.telur} butir* (dari ${T.ayam} ayam)\n\n_Jual dengan *ternak jual*!_`,
            buttons: [
              { id: `${cfg.prefix[0]}ternak jual`, text: '💰 Jual Telur' },
              { id: `${cfg.prefix[0]}ternak beli`, text: '🐔 Beli Ayam' }
            ]
          }, m.raw);
        }
        if (sub === 'jual') {
          if (!T.telur) return m.reply('Belum ada telur untuk dijual!');
          const hasil = T.telur * 15;
          u.money += hasil;
          T.telur = 0;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `💰 TELUR TERJUAL +$${hasil}!`,
            text: `Semua telur laku terjual! 💵\n💳 Saldo: $${u.money}`,
            buttons: [
              { id: `${cfg.prefix[0]}ternak`, text: '🐔 Peternakanku' },
              { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🐔 PETERNAKANMU (${T.ayam} ayam)`,
          text: `🐔 Ayam: *${T.ayam} ekor*\n🥚 Telur: *${T.telur} butir* ($${T.telur * 15})\n\n_1 ayam = ±1-3 telur tiap 6 jam. Telur dihargai $15/butir!_`,
          buttons: [
            { id: `${cfg.prefix[0]}ternak beli`, text: '🐔 Beli Ayam ($200)' },
            { id: `${cfg.prefix[0]}ternak panen`, text: '🥚 Panen Telur' },
            { id: `${cfg.prefix[0]}ternak jual`, text: '💰 Jual Telur' }
          ]
        }, m.raw);
      }
    },

    /* ============ 🛠️ TOOLS ============ */
    githubstalk: {
      name: 'githubstalk', desc: '🐙 Stalk GitHub — info profil & repo user GitHub!', usage: 'githubstalk <username>',
      category: 'tools',
      alias: ['ghstalk', 'gitstalk'],
      async run({ sock, m, args }) {
        const user = args[0];
        if (!user) return m.reply(`Masukkan username GitHub!\nContoh: *${cfg.prefix[0]}githubstalk torvalds*`);
        try {
          const r = await fetch(`https://api.github.com/users/${encodeURIComponent(user)}`);
          if (r.status === 404) return m.reply(`❌ User *${user}* tidak ditemukan di GitHub.`);
          const d = await r.json();
          return panel.sendInteractive(sock, m.chat, {
            title: `🐙 GITHUB: ${d.name || d.login}`,
            text: `👤 *${d.name || d.login}* (${d.login})${d.bio ? `\n📝 ${d.bio}` : ''}\n\n📁 Repo: *${d.public_repos}* | ⭐ Followers: *${d.followers}* | 👥 Following: *${d.following}*\n🏢 ${d.company || '-'} | 📍 ${d.location || '-'}\n📅 Bergabung: ${String(d.created_at).slice(0, 10)}\n\n🔗 ${d.html_url}`,
            buttons: [
              { id: `${cfg.prefix[0]}githubstalk ${user}`, text: '🔄 Refresh' },
              { id: `${cfg.prefix[0]}ssweb ${d.html_url}`, text: '📸 Lihat Profil' }
            ]
          }, m.raw);
        } catch {
          return m.reply('⚠️ Gagal mengambil data GitHub (butuh koneksi internet).');
        }
      }
    },

    /* ============ 🎯 KUIS EDUKASI ============ */




    /* ============ 💎 NICHE GELOMBANG 3 ============ */
    petagaib: {
      name: 'petagaib', desc: '🗺️ Peta Gaib — tempat paling angker di Nusantara!', usage: 'petagaib / petagaib <kota>',
      category: '🌟 Fitur Spesial',
      alias: ['tempatangker', 'angker'],
      async run({ sock, m, args }) {
        const T = [
          ['🏚️ Lawang Sewu', 'Semarang, Jawa Tengah', '★★★★★', 'Gedung peninggalan Belanda yang konon dihuni sosok genderuwo dan penampakan tentara. Lantai bawahnya paling "ramai"!'],
          ['🏫 SMA 3 Bandung (Angker)', 'Bandung, Jawa Barat', '★★★★☆', 'Salah satu sekolah paling terkenal angker di Indonesia — banyak kisah penampakan di lorong malam hari.'],
          ['🌳 Alas Purwo', 'Banyuwangi, Jawa Timur', '★★★★★', 'Hutan paling sakral di Jawa — konon tempat para siluman dan pesugihan. Orang hilang sering dikaitkan dengan tempat ini.'],
          ['🏨 Hotel Anyer (Mitos)', 'Anyer, Banten', '★★★☆☆', 'Bangunan tua di tepi pantai yang ditinggalkan — warga sekitar sering mendengar suara musik dari kejauhan.'],
          ['🛤️ Terowongan Casablanca', 'Jakarta', '★★★★☆', 'Terowongan yang konon sering menampilkan sosok perempuan berambut panjang di tengah malam.'],
          ['🪦 TPU Jeruk Purut', 'Jakarta Selatan', '★★★★★', 'Pemakaman legendaris dengan kisah pocong berjalan dan penampakan noni Belanda.'],
          ['⛰️ Gunung Kawi', 'Malang, Jawa Timur', '★★★★☆', 'Gunung yang terkenal dengan ritual pesugihan — banyak cerita mistis dari para pendaki.'],
          ['🏘️ Rumah Kentang', 'Bandung', '★★★★☆', 'Rumah tua yang konon tercium bau kentang rebus tanda kehadiran makhluk halus.']
        ];
        const cari = (args.join(' ') || '').toLowerCase();
        const t = cari ? T.find(x => x[1].toLowerCase().includes(cari) || x[0].toLowerCase().includes(cari)) : pick(T);
        if (!t) return m.reply('Tempat tidak ditemukan. Coba: Semarang, Bandung, Jakarta, Banyuwangi...');
        return panel.sendInteractive(sock, m.chat, {
          title: `🗺️ PETA GAIB: ${t[0]}`,
          text: `📍 *${t[1]}*\n👻 Tingkat keseraman: *${t[2]}*\n\n${t[3]}\n\n_Jangan berkunjung sendirian..._ 🕯️`,
          buttons: [
            { id: `${cfg.prefix[0]}petagaib`, text: '🗺️ Tempat Lain' },
            { id: `${cfg.prefix[0]}horror`, text: '👻 Cerita Horor' },
            { id: `${cfg.prefix[0]}legenda`, text: '📜 Legenda' }
          ]
        }, m.raw);
      }
    },

    duelpuisi: {
      name: 'duelpuisi', desc: '⚔️ Duel Puisi — tulis puisimu sendiri, grup jadi juri!', usage: 'duelpuisi @user / duelpuisi kirim <baris1 | baris2 | baris3> / duelpuisi vote a|b',
      category: '🌟 Fitur Spesial',
      alias: ['puisibattle', 'adupuisi'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.duelPuisi = d.duelPuisi || {};
        const S = d.duelPuisi[m.chat];
        const sub = (args[0] || '').toLowerCase();
        const men = m.mentions && (m.mentions || [])[0];
        if (sub === 'selesai' && S) {
          const vA = S.votes.a.length;
          const vB = S.votes.b.length;
          const menang = vA === vB ? null : (vA > vB ? S.p1 : S.p2);
          if (menang) {
            const u = database.user(menang.id);
            u.money += 75;
            database.save();
          }
          delete d.duelPuisi[m.chat];
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `⚔️ HASIL DUEL PUISI: ${vA} vs ${vB}`,
            text: menang ? `🏆 Pemenang: *${menang.nama}* (+$75)! Puisinya paling menyentuh hati juri!` : '🤝 Seri! Keduanya sama-sama pujangga.',
            buttons: [{ id: `${cfg.prefix[0]}duelpuisi`, text: '⚔️ Duel Baru' }],
            mentions: [S.p1.id, S.p2.id]
          }, m.raw);
        }
        if (S && (sub === 'vote' || sub === 'a' || sub === 'b')) {
          const p = (sub === 'vote' ? (args[1] || '') : sub).toLowerCase();
          if (!['a', 'b'].includes(p)) return m.reply('Vote: *duelpuisi vote a* atau *vote b*');
          for (const k of ['a', 'b']) S.votes[k] = S.votes[k].filter(id => id !== m.sender);
          S.votes[p].push(m.sender);
          database.save();
          return m.reply(`🗳️ Vote untuk *Puisi ${p.toUpperCase()}*! Sementara: A=${S.votes.a.length} vs B=${S.votes.b.length}`);
        }
        if (S && sub === 'kirim') {
          const baris = arg.replace(/^kirim\s*/i, '').split('|').map(x => x.trim()).filter(Boolean);
          if (baris.length < 2) return m.reply('Tulis minimal 2 baris puisi dipisah tanda |\nContoh: *duelpuisi kirim Senja datang perlahan | membawa rindu yang tak sempat kusampaikan*');
          const gilir = !S.puisiA ? 'A' : (!S.puisiB ? 'B' : null);
          if (!gilir) return m.reply('Kedua puisi sudah terkirim! Ketik *duelpuisi vote a/b* untuk memilih.');
          if ((gilir === 'A' && S.p1.id !== m.sender) || (gilir === 'B' && S.p2.id !== m.sender)) return m.reply('Belum giliranmu menulis puisi!');
          S['puisi' + gilir] = baris;
          database.save();
          if (gilir === 'A') {
            return m.reply(`✅ Puisi A diterima (${baris.length} baris)!\n\nSekarang giliran *${S.p2.nama}* menulis: *duelpuisi kirim <baris | baris>*`);
          }
          return panel.sendInteractive(sock, m.chat, {
            title: '⚔️ DUEL PUISI — KEDUA PUISI SIAP!',
            text: `*Puisi A — ${S.p1.nama}:*\n${S.puisiA.join('\n')}\n\n*Puisi B — ${S.p2.nama}:*\n${S.puisiB.join('\n')}\n\n🗳️ Grup, pilih puisi terbaik!`,
            buttons: [
              { id: `${cfg.prefix[0]}duelpuisi vote a`, text: '🅰️ Puisi A!' },
              { id: `${cfg.prefix[0]}duelpuisi vote b`, text: '🅱️ Puisi B!' },
              { id: `${cfg.prefix[0]}duelpuisi selesai`, text: '🏆 Hitung Suara' }
            ],
            mentions: [S.p1.id, S.p2.id]
          }, m.raw);
        }
        if (men) {
          d.duelPuisi[m.chat] = {
            p1: { id: m.sender, nama: m.pushName || 'Pujangga 1' },
            p2: { id: men, nama: '@' + men.split('@')[0] },
            puisiA: null, puisiB: null, votes: { a: [], b: [] }
          };
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '⚔️ TANTANGAN DUEL PUISI!',
            text: `*${m.pushName || 'Pujangga 1'}* menantang *@${men.split('@')[0]}* beradu puisi!\n\nKetik *duelpuisi terima* untuk memulai.`,
            buttons: [
              { id: `${cfg.prefix[0]}duelpuisi terima`, text: '⚔️ Terima!' },
              { id: `${cfg.prefix[0]}duelpuisi selesai`, text: '❌ Batal' }
            ],
            mentions: [men]
          }, m.raw);
        }
        if (S && sub === 'terima') {
          return panel.sendInteractive(sock, m.chat, {
            title: '⚔️ DUEL PUISI DIMULAI!',
            text: `Tulisan puisi kalian SENDIRI (2+ baris, dipisah |)!\n\n*${S.p1.nama}* menulis duluan: *duelpuisi kirim <baris | baris>*\nLalu *${S.p2.nama}*.\n\nPemenang dapat *$75!* 🏆`,
            buttons: [{ id: `${cfg.prefix[0]}puisi`, text: '📜 Inspirasi Puisi' }],
            mentions: [S.p1.id, S.p2.id]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '⚔️ DUEL PUISI',
          text: 'Beda dengan Duel Pantun — di sini kalian *menulis puisi sendiri!* Grup jadi juri.\n\nContoh kirim: *duelpuisi kirim Hujan sore ini | seperti rindu yang tak berkesudahan*',
          buttons: [{ id: `${cfg.prefix[0]}duelpantun`, text: '📜 Duel Pantun' }]
        }, m.raw);
      }
    },

    petaemosi: {
      name: 'petaemosi', desc: '🎭 Peta Emosi Grup — lapor moodmu, lihat emosi grup hari ini!', usage: 'petaemosi / petaemosi <senang|sedih|marah|capek|excited|biasa>',
      category: '🌟 Fitur Spesial',
      alias: ['emosigrup', 'moodgrup'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.petaEmosi = d.petaEmosi || {};
        const tgl = tanggalStr();
        d.petaEmosi[m.chat] = d.petaEmosi[m.chat] || {};
        d.petaEmosi[m.chat][tgl] = d.petaEmosi[m.chat][tgl] || {};
        const E = d.petaEmosi[m.chat][tgl];
        const MOOD = { senang: '😊', sedih: '😢', marah: '😠', capek: '😫', excited: '🤩', biasa: '😐' };
        const sub = (args[0] || '').toLowerCase();
        if (MOOD[sub]) {
          E[m.sender] = sub;
          database.save();
        } else if (args[0]) {
          return m.reply('Mood tidak dikenal! Pilih: senang, sedih, marah, capek, excited, biasa');
        }
        const hitung = {};
        for (const v of Object.values(E)) hitung[v] = (hitung[v] || 0) + 1;
        const total = Object.values(hitung).reduce((a, b) => a + b, 0);
        const dominan = Object.entries(hitung).sort((a, b) => b[1] - a[1])[0];
        const cuaca = total === 0 ? '🌫️ Belum ada data' : dominan[0] === 'senang' || dominan[0] === 'excited' ? '☀️ Cerah Bahagia' : dominan[0] === 'sedih' ? '🌧️ Hujan Haru' : dominan[0] === 'marah' ? '⛈️ Badai Emosi' : dominan[0] === 'capek' ? '☁️ Mendung Lelah' : '⛅ Tenang Biasa';
        return panel.sendInteractive(sock, m.chat, {
          title: `🎭 PETA EMOSI GRUP ${tgl}: ${cuaca}`,
          text: `Partisipan hari ini: *${total} orang*\n\n${Object.entries(MOOD).map(([k, v]) => `${v} ${k}: *${hitung[k] || 0}*`).join('\n')}\n\nKetik *${cfg.prefix[0]}petaemosi <mood>* untuk ikut melapor!`,
          buttons: [
            { id: `${cfg.prefix[0]}petaemosi senang`, text: '😊 Senang' },
            { id: `${cfg.prefix[0]}petaemosi capek`, text: '😫 Capek' },
            { id: `${cfg.prefix[0]}petaemosi excited`, text: '🤩 Excited' }
          ]
        }, m.raw);
      }
    }
};

module.exports = { category: 'tools', commands };
