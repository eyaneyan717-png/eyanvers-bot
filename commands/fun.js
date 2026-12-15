'use strict';
/* ================= ANIME & FUN ================= */
const cfg = require('../config');
const { pick, randomInt, tanggal } = require('../lib/utils');
const { fetchJSON } = require('../lib/tools');

const PANTUN = [
  'Jalan-jalan ke kota tua,\nNaik delman bersama kakek.\nBot EYANVERS bikin bahagia,\nFiturnya lengkap, hati pun sekejap! ✨',
  'Buah nangka buah duren,\nDibeli mbak di pasar senen.\nKalau galau jangan dipendam,\nNgobrol sama bot aja, keren! 😆',
  'Pergi ke pasar membeli ikan,\nSekalian membeli gula merah.\nJangan lupa senyum kawan,\nHidup ini indah luar biasa! 😊',
  'Naik sepeda ke ujung gang,\nBalik lagi bawa cendol.\nMain werewolf rame-rame yuk,\nDijamin seru sampai ngakak pol! 🐺',
  'Buah semangka diiris tipis,\nDimakan enak saat siang.\nEYANVERS selalu setia menemani,\nDari pagi sampai malam! 🌸'
];

const TRUTH = [
  'Siapa orang yang paling kamu kangenin sekarang?',
  'Hal paling memalukan yang pernah kamu alami?',
  'Kalau bisa jadi orang lain sehari, siapa?',
  'Pernah bohong sama orang tua? Soal apa?',
  'Rahasia terbesar yang belum pernah kamu ceritakan?',
  'Ceritain crush pertama kamu!',
  'Hal terbodoh yang pernah kamu lakukan demi cinta?'
];

const DARE = [
  'Kirim voice note nyanyi 10 detik! 🎤',
  'Ganti nama kamu jadi "Aku Anak Sholeh" 10 menit!',
  'Chat orang terakhir di WA: "Aku suka kamu" 😱',
  'Bikin pantun 2 baris sekarang juga!',
  'Kirim foto selfie jelek terbaru kamu 😂',
  'Jawab 3 pertanyaan dari pemain lain dengan jujur!',
  'Teriak "EYANVERS PALING KEREN" lalu kirim VN-nya!'
];

const KERANG = [
  'Menurutku... iya, tapi jangan terlalu dipikirkan 😄',
  'Tanda-tanda mengarah ke YA! ✨',
  'Hmm... sepertinya tidak. Maaf ya 😅',
  'Tanya lagi nanti, jawabanku masih loading... 🤔',
  'Sudah pasti IYA! 🎉',
  'Sumberku bilang... 50:50 😆'
];

module.exports = {
  category: 'fun',
  commands: {
    waifu: {
      name: 'waifu', desc: 'Waifu random (anime cewek)', usage: 'waifu',
      alias: ['neko', 'randomwaifu'],
      async run({ sock, m }) {
        await m.react('🌸');
        /* ===== BUG YANG DIPERBAIKI (2) — "waifu kok selalu kucing" =====
           Versi sebelumnya SELALU mengambil dari endpoint /api/v2/NEKO
           (nekos.best) sebagai sumber pertama. "neko" = KUCING, jadi hasil
           .waifu dan .neko sama-sama kucing (catgirl), dan sumber waifu
           (waifu.pics / waifu.im) tidak pernah sempat dicoba karena
           sumber pertama sudah berhasil.
           Sekarang ditentukan oleh perintah yang dipakai:
             .waifu / .randomwaifu -> endpoint WAIFU (anime cewek)
             .neko                 -> endpoint NEKO (kucing), tetap ada
           Masing-masing punya daftar sumber cadangan sendiri. */
        const mauNeko = m.command === 'neko';
        const sumber = mauNeko ? [
          async () => {
            const r = await fetchJSON('https://nekos.best/api/v2/neko', {}, 20000);
            return r.ok ? r.json?.results?.[0]?.url : null;
          },
          async () => {
            const r = await fetchJSON('https://api.waifu.pics/sfw/neko', {}, 20000);
            return r.ok ? r.json?.url : null;
          }
        ] : [
          // nekos.best — endpoint WAIFU (bukan neko!)
          async () => {
            const r = await fetchJSON('https://nekos.best/api/v2/waifu', {}, 20000);
            return r.ok ? r.json?.results?.[0]?.url : null;
          },
          // waifu.pics (mungkin hidup lagi kapan-kapan)
          async () => {
            const r = await fetchJSON('https://api.waifu.pics/sfw/waifu', {}, 20000);
            return r.ok ? r.json?.url : null;
          },
          // waifu.im (sfw saja)
          async () => {
            const r = await fetchJSON('https://api.waifu.im/search?included_tags=waifu&is_nsfw=false', {}, 20000);
            return r.ok ? r.json?.images?.[0]?.url : null;
          }
        ];
        let url = null, gagal = [];
        for (const ambil of sumber) {
          try { url = await ambil(); if (url) break; } catch (e) { gagal.push(e.message.slice(0, 30)); }
        }
        if (!url) {
          return m.reply(`😵 Semua sumber gambar ${mauNeko ? 'neko' : 'waifu'} sedang tidak bisa dihubungi.\nCoba lagi nanti ya.`);
        }
        try {
          await sock.sendMessage(m.chat, {
            image: { url },
            caption: mauNeko
              ? `🐱 *NEKO RANDOM* 🐱\n\nLucu kan? 😺\nMau lagi? ketik *${cfg.prefix[0]}neko*\nMau anime cewek? ketik *${cfg.prefix[0]}waifu*`
              : `🌸 *WAIFU RANDOM* 🌸\n\nCantik kan? 😍\nMau lagi? ketik *${cfg.prefix[0]}waifu*`
          }, { quoted: m.raw });
        } catch (e) {
          await m.reply('😵 Gambar gagal dikirim. Coba lagi ya.');
        }
      }
    },

    animequote: {
      name: 'animequote', desc: 'Quote anime random', usage: 'animequote',
      alias: ['quoteanime'],
      async run({ m }) {
        const quotes = [
          '*"Aku tidak akan lari lagi... karena sekarang aku punya orang-orang yang ingin aku lindungi."* — Naruto',
          '*"Orang yang tidak bisa menghargai temannya, lebih buruk dari sampah."* — Obito',
          '*"Keadilan akan selalu menang? Tentu saja! Karena pemenanglah yang disebut adil."* — Doflamingo',
          '*"Makanan buatan orang yang tersenyum saat memasaknya, pasti enak!"* — Soma',
          '*"Ketakutan bukanlah kejahatan. Ia membantu kita untuk waspada."* — Nanachi',
          '*"Aku percaya diriku yang percaya pada dirimu."* — Kamina'
        ];
        await m.reply(`🎌 *ANIME QUOTE*\n\n${pick(quotes)}`);
      }
    },

    pantun: {
      name: 'pantun', desc: 'Pantun random lucu', usage: 'pantun',
      async run({ m }) {
        await m.reply(`🎋 *PANTUN EYANVERS*\n\n${pick(PANTUN)}`);
      }
    },

    truth: {
      name: 'truth', desc: 'Pertanyaan truth seru', usage: 'truth',
      async run({ m }) {
        await m.reply(`😬 *TRUTH!*\n\n${pick(TRUTH)}\n\n_Harus jujur ya!_`);
      }
    },

    dare: {
      name: 'dare', desc: 'Tantangan dare seru', usage: 'dare',
      async run({ m }) {
        await m.reply(`😈 *DARE!*\n\n${pick(DARE)}\n\n_Berani kan?_`);
      }
    },

    apakah: {
      name: 'apakah', desc: 'Pertanyaan apakah... random', alias: ['bisakah'], usage: 'apakah <pertanyaan>',
      async run({ m, arg }) {
        if (!arg) return m.reply('Mau tanya apa?');
        const jawab = ['Ya, sudah pasti! ✅', 'Tidak mungkin! ❌', 'Bisa jadi... 🤔', 'Tanya ibumu 😆', 'Kemungkinan besar iya ✨', 'Lupakan saja 😅', 'Tunggu hujan dulu 🌧️'];
        await m.reply(`❓ *APAKAH ${arg.toUpperCase()}?*\n\n👉 ${pick(jawab)}`);
      }
    },

    siapa: {
      name: 'siapa', desc: 'Randomkan siapa di grup', usage: 'siapa <pertanyaan>', group: true,
      /* FIX: dulu kalau daftar peserta tidak bisa dibaca (bukan grup / metadata
         kosong), `chosen` = undefined lalu .split() melempar error sehingga bot
         diam. Sekarang dijawab jelas. */
      async run({ sock, m, arg }) {
        let peserta = [];
        try {
          const meta = (m.groupMetadata && await m.groupMetadata()) || (sock.groupMetadata && await sock.groupMetadata(m.chat));
          const tag = require('../lib/tag');
          // Pilih dari nomor telepon; peserta tanpa nomor publik dilewati.
          const hasil = await tag.daftarTag(sock, meta && meta.participants ? meta.participants : []);
          // jangan pernah memilih bot sendiri
          const nomorBot = String(sock.user?.id || '').split(':')[0].split('@')[0];
          peserta = hasil.jids.filter(j => String(j).split('@')[0] !== nomorBot);
        } catch (_) { peserta = []; }
        if (!peserta.length) return m.reply('👥 Fitur ini hanya jalan di *grup* dan butuh minimal 1 anggota.');
        const chosen = pick(peserta);
        await sock.sendMessage(m.chat, {
          text: `🎯 *${arg || 'SIAPA ORANG PALING...?'}*\n\nJawabannya: @${String(chosen).split('@')[0]}! 😆`,
          mentions: [chosen]
        }, { quoted: m.raw });
      }
    },

    rate: {
      name: 'rate', desc: 'Nilai sesuatu secara random', usage: 'rate <sesuatu>',
      async run({ m, arg }) {
        await m.reply(`⭐ *RATE ${arg || 'KAMU'}*\n\nNilai: *${randomInt(1, 100)}/100*\n${randomInt(1, 100) > 70 ? 'Lumayan bagus! ✨' : 'Perlu ditingkatkan ya 😅'}`);
      }
    },

    kartu: {
      name: 'kartu', desc: '🎴 Kartu Gacha — kumpulkan kartu anime langka!', usage: 'kartu buka|koleksi|jual <nama>',
      alias: ['gacha', 'kartugacha', 'booster'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        u.koleksi = u.koleksi || {};
        const KARTU = [
          { nama: 'Naruto', rarity: 'Legendaris' }, { nama: 'Sasuke', rarity: 'Legendaris' },
          { nama: 'Levi', rarity: 'Legendaris' }, { nama: 'Goku', rarity: 'Legendaris' },
          { nama: 'Gojo', rarity: 'Epik' }, { nama: 'Nezuko', rarity: 'Epik' },
          { nama: 'Zero Two', rarity: 'Epik' }, { nama: 'Mikasa', rarity: 'Epik' },
          { nama: 'Tanjiro', rarity: 'Langka' }, { nama: 'Luffy', rarity: 'Langka' },
          { nama: 'Rem', rarity: 'Langka' }, { nama: 'Hinata', rarity: 'Langka' },
          { nama: 'Sakura', rarity: 'Biasa' }, { nama: 'Usopp', rarity: 'Biasa' },
          { nama: 'Konohamaru', rarity: 'Biasa' }, { nama: 'Armin', rarity: 'Biasa' }
        ];
        const NILAI = { Biasa: 50, Langka: 150, Epik: 400, Legendaris: 1000 };
        const EMO = { Biasa: '⬜', Langka: '🟦', Epik: '🟪', Legendaris: '🟨' };
        const rollKartu = () => {
          const r = Math.random();
          const rarity = r < 0.5 ? 'Biasa' : r < 0.8 ? 'Langka' : r < 0.95 ? 'Epik' : 'Legendaris';
          const pool = KARTU.filter(k => k.rarity === rarity);
          return pool[Math.floor(Math.random() * pool.length)];
        };
        if (sub === 'buka' || sub === 'beli') {
          const COOLDOWN = 20 * 60 * 1000;
          const sisa = (u.lastKartu || 0) + COOLDOWN - Date.now();
          if (sisa > 0 && sub === 'buka') {
            return panel.sendInteractive(sock, m.chat, {
              title: '🎴 KARTU GACHA',
              text: `Pack berikutnya gratis dalam *${Math.ceil(sisa / 60000)} menit* ⏳\nBeli sekarang dengan $300?`,
              buttons: [
                { id: `${cfg.prefix[0]}kartu beli`, text: '💳 Beli Pack ($300)' },
                { id: `${cfg.prefix[0]}kartu koleksi`, text: '📚 Koleksiku' }
              ]
            }, m.raw);
          }
          if (sub === 'beli') {
            if (u.money < 300) return m.reply('Saldo tidak cukup! Butuh $300 💸');
            u.money -= 300;
          } else u.lastKartu = Date.now();
          const k = rollKartu();
          u.koleksi[k.nama] = (u.koleksi[k.nama] || 0) + 1;
          u.menang = (u.menang || 0) + 1;
          db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `${EMO[k.rarity]} KARTU DAPAT: ${k.nama}!`,
            text: `🎴 *${k.nama}*\n${'⭐'.repeat(k.rarity === 'Legendaris' ? 5 : k.rarity === 'Epik' ? 4 : k.rarity === 'Langka' ? 3 : 2)} ${k.rarity}\nNilai: $${NILAI[k.rarity]}\n\n📚 Total kartu: ${Object.values(u.koleksi).reduce((a, b) => a + b, 0)}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
            buttons: [
              { id: `${cfg.prefix[0]}kartu buka`, text: '🎴 Buka Lagi!' },
              { id: `${cfg.prefix[0]}kartu koleksi`, text: '📚 Koleksiku' },
              { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
            ]
          }, m.raw);
        }
        if (sub === 'koleksi') {
          const entries = Object.entries(u.koleksi);
          if (!entries.length) return m.reply('Koleksimu kosong! Buka pack: *kartu buka* 🎴');
          const byR = { Legendaris: [], Epik: [], Langka: [], Biasa: [] };
          entries.forEach(([n, c]) => {
            const kartu = KARTU.find(k => k.nama === n) || { rarity: 'Biasa' };
            byR[kartu.rarity].push(`${n}${c > 1 ? ` x${c}` : ''}`);
          });
          const totalNilai = entries.reduce((a, [n, c]) => {
            const kartu = KARTU.find(k => k.nama === n);
            return a + (kartu ? NILAI[kartu.rarity] * c : 0);
          }, 0);
          return panel.sendInteractive(sock, m.chat, {
            title: '📚 KOLEKSI KARTU',
            text: Object.entries(byR).filter(([, v]) => v.length).map(([r, v]) => `${EMO[r]} *${r}:* ${v.join(', ')}`).join('\n') + `\n\n💰 Total nilai: $${totalNilai}\n🎴 Total kartu: ${entries.reduce((a, [, c]) => a + c, 0)}`,
            buttons: [
              { id: `${cfg.prefix[0]}kartu buka`, text: '🎴 Buka Pack' },
              { id: `${cfg.prefix[0]}prestasi`, text: '🏆 Prestasi' }
            ]
          }, m.raw);
        }
        if (sub === 'jual') {
          const nama = args.slice(1).join(' ');
          const kartu = KARTU.find(k => k.nama.toLowerCase() === nama.toLowerCase());
          if (!kartu || !u.koleksi[kartu.nama]) return m.reply('Kartu tidak ada di koleksimu! Cek: *kartu koleksi*');
          if (u.koleksi[kartu.nama] < 2) return m.reply('Tidak bisa jual kartu terakhir! (minimal punya 2)');
          u.koleksi[kartu.nama]--;
          u.money += NILAI[kartu.rarity];
          db.save();
          return m.reply(`💰 *KARTU DIJUAL!*\n${kartu.nama} (${kartu.rarity}) → +$${NILAI[kartu.rarity]}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🎴 KARTU GACHA',
          text: 'Buka pack dan kumpulkan kartu anime! ✨\n🟨 Legendaris • 🟪 Epik • 🟦 Langka • ⬜ Biasa\n\n🎁 Gratis 1 pack tiap 20 menit!\n💳 Beli pack instan: $300',
          buttons: [
            { id: `${cfg.prefix[0]}kartu buka`, text: '🎴 Buka Pack Gratis!' },
            { id: `${cfg.prefix[0]}kartu beli`, text: '💳 Beli Pack ($300)' },
            { id: `${cfg.prefix[0]}kartu koleksi`, text: '📚 Koleksiku' }
          ]
        }, m.raw);
      }
    },

    zodiak: {
      name: 'zodiak', desc: '🔮 Ramalan Zodiak Harian — pilih zodiakmu!', usage: 'zodiak / zodiak <nama_zodiak>',
      alias: ['ramalanzodiak', 'bintang', 'horoskop'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const Z = [
          ['aries', '♈', 'Aries'], ['taurus', '♉', 'Taurus'], ['gemini', '♊', 'Gemini'], ['cancer', '♋', 'Cancer'],
          ['leo', '♌', 'Leo'], ['virgo', '♍', 'Virgo'], ['libra', '♎', 'Libra'], ['scorpio', '♏', 'Scorpio'],
          ['sagitarius', '♐', 'Sagitarius'], ['capricorn', '♑', 'Capricorn'], ['aquarius', '♒', 'Aquarius'], ['pisces', '♓', 'Pisces']
        ];
        const RAMALAN = [
          'Hari ini energimu luar biasa! Saatnya ambil keputusan besar. 🔥',
          'Keuanganmu membaik. Tapi jangan boros ya! 💰',
          'Akan ada kejutan manis dari orang terdekat. 💌',
          'Fokus pada kesehatanmu hari ini. Istirahat cukup! 🌿',
          'Kariermu bersinar, atasan melihat potensimu. ⭐',
          'Hindari konflik kecil, jaga hati dan pikiran. 🍃',
          'Petualangan baru menunggumu hari ini! 🚀',
          'Doamu akan terkabul dalam waktu dekat. 🤲',
          'Hari yang sempurna untuk memulai hobi baru. 🎨',
          'Seseorang dari masa lalu akan menghubungimu. 📞'
        ];
        const cari = (args[0] || '').toLowerCase();
        const z = Z.find(x => x[0] === cari || x[2].toLowerCase() === cari);
        if (!z) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🔮 RAMALAN ZODIAK',
            text: 'Pilih zodiakmu untuk melihat ramalan hari ini! ✨',
            buttons: [{
              type: 'select', title: '🔮 Pilih Zodiak',
              rows: Z.map(x => ({ id: `${cfg.prefix[0]}zodiak ${x[0]}`, title: `${x[1]} ${x[2]}`, description: 'Lihat ramalan' }))
            }]
          }, m.raw);
        }
        // seeded by date + zodiak
        const seed = tanggal().split('').reduce((a, c) => a + c.charCodeAt(0), 0) + z[2].length * 7;
        const ramalan = RAMALAN[seed % RAMALAN.length];
        const hoki = (seed * 3) % 99 + 1;
        const love = 50 + (seed * 7) % 50;
        const karir = 50 + (seed * 11) % 50;
        return panel.sendInteractive(sock, m.chat, {
          title: `${z[1]} ${z[2].toUpperCase()} — ${tanggal()}`,
          text: `${ramalan}\n\n🍀 Angka hoki: *${hoki}*\n💕 Love: ${'❤️'.repeat(Math.round(love / 20))} ${love}%\n💼 Karier: ${'⭐'.repeat(Math.round(karir / 20))} ${karir}%`,
          buttons: [
            { id: `${cfg.prefix[0]}zodiak`, text: '🔮 Zodiak Lain' },
            { id: `${cfg.prefix[0]}fakta`, text: '💡 Fakta Unik' },
            { id: `${cfg.prefix[0]}kepribadian`, text: '🧠 Kuis Kepribadian' }
          ]
        }, m.raw);
      }
    },

    ultah: {
      name: 'ultah', desc: '🎂 Ulang Tahun — simpan tanggal lahirmu & cek yang berulang tahun!', usage: 'ultah set <tgl-bulan> / ultah list / ultah cek',
      alias: ['birthday', 'ulangtahun', 'hbd'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        const d = db.load();
        if (sub === 'set') {
          const tgl = (args[1] || '');
          if (!/^\d{1,2}-\d{1,2}$/.test(tgl)) return m.reply(`Format: *${cfg.prefix[0]}ultah set 25-12* (tgl-bulan)`);
          u.ultah = tgl;
          db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🎂 TANGGAL LAHIR DISIMPAN!',
            text: `Tanggal: *${tgl}*\nAku akan merayakan ulang tahunmu! 🎉\n\nTag temanmu yang berulang tahun hari ini!`,
            buttons: [{ id: `${cfg.prefix[0]}ultah cek`, text: '🎂 Siapa Ultah Hari Ini?' }, { id: `${cfg.prefix[0]}profil`, text: '👤 Profil' }]
          }, m.raw);
        }
        const semua = Object.entries(d.users || {}).filter(([, v]) => v.ultah);
        const hariIni = tanggal().split(' ')[1]; // "05 Desember"
        const hariIniShort = `${parseInt(hariIni, 10)}-${new Date().getMonth() + 1}`;
        const bulanIni = new Date().getMonth() + 1;
        if (sub === 'cek' || sub === 'list') {
          const yangUltah = semua.filter(([, v]) => v.ultah === hariIniShort || (v.ultah && parseInt(v.ultah.split('-')[1], 10) === bulanIni));
          const hariIniSaja = semua.filter(([, v]) => v.ultah === hariIniShort);
          return panel.sendInteractive(sock, m.chat, {
            title: '🎂 DAFTAR ULANG TAHUN',
            text: (hariIniSaja.length ? `🎉 *ULTAH HARI INI:*\n${hariIniSaja.map(([j]) => `🎈 ${j.split('@')[0]}`).join('\n')}\n\n` : '') +
              (yangUltah.length ? `📅 *Bulan ini:*\n${yangUltah.map(([j, v]) => `🎂 ${j.split('@')[0]} — ${v.ultah}`).join('\n')}` : 'Belum ada yang berulang tahun bulan ini.') +
              `\n\nSimpan tanggal lahirmu: *${cfg.prefix[0]}ultah set <tgl-bulan>*`,
            buttons: [
              { id: `${cfg.prefix[0]}ultah set`, text: '📅 Set Tanggal Lahirmu' },
              { id: `${cfg.prefix[0]}bonus`, text: '🎁 Bonus Harian' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🎂 ULANG TAHUN',
          text: `Tanggal lahirmu: ${u.ultah || 'belum disimpan'}\n\n• *ultah set 25-12* — simpan tanggal lahir\n• *ultah list* — lihat siapa yang ultah\n• *ultah cek* — cek hari ini 🎉`,
          buttons: [{ id: `${cfg.prefix[0]}ultah set`, text: '📅 Set Tanggal Lahir' }, { id: `${cfg.prefix[0]}ultah list`, text: '📋 Daftar Ultah' }]
        }, m.raw);
      }
    },

    artinama: {
      name: 'artinama', desc: '✨ Arti nama & watak (API primbon asli)', usage: 'artinama <nama>',
      alias: ['meaningname', 'namaku'],
      async run({ sock, m, args }) {
        const cfg = require('../config');
        const nama = args.join(' ').trim();
        if (!nama) return m.reply(`Masukkan nama!\nContoh: *${cfg.prefix[0]}artinama Budi* ✨`);
        await m.react('✨');
        // API primbon asli (siputzx) — gratis tanpa key
        let arti = null;
        try {
          const { API, coba } = require('../lib/api');
          const r = await coba(API.primbon.artinama(nama), d => {
            const x = d?.data || d?.result || d;
            return (x && (x.arti || x.result || x.meaning)) ? x : null;
          }, 14000);
          arti = r.arti || r.result || r.meaning;
        } catch (_) {}
        // cadangan lokal bila API mati
        if (!arti) {
          const ARTI = [
            ['Pemberani', '🔥', 'Kamu punya jiwa petualang yang tak kenal takut!'],
            ['Bijaksana', '🦉', 'Keputusanmu selalu dipertimbangkan matang.'],
            ['Cahaya', '✨', 'Kamu membawa kebahagiaan ke mana pun kamu pergi.'],
            ['Pemimpin', '👑', 'Terlahir untuk memimpin banyak orang.'],
            ['Penyayang', '💕', 'Hatimu lembut dan penuh kasih.'],
            ['Cerdas', '🧠', 'Otakmu tajam, penyelesaian masalah adalah keahlianmu.'],
            ['Berkah', '🍀', 'Hidupmu penuh keberuntungan dan rezeki.'],
            ['Kuat', '💪', 'Tantangan membuatmu semakin hebat.']
          ];
          const seed = nama.toLowerCase().split('').reduce((a, c) => a + c.charCodeAt(0), 0);
          const x = ARTI[seed % ARTI.length];
          arti = `${x[1]} ${x[0]} — ${x[2]}`;
        }
        return m.reply(`✨ *ARTI NAMA: ${nama.toUpperCase()}*\n\n${arti}\n\n` +
          `💡 Coba juga: *${cfg.prefix[0]}zodiak* • *${cfg.prefix[0]}weton* • *${cfg.prefix[0]}jodoh*`);
      }
    },

    surat: {
      name: 'surat', desc: '💌 Surat Anonim — kirim pesan rahasia, terima balasan rahasia!', usage: 'surat @user <pesan> / surat balas <id> <pesan>',
      alias: ['suratanonim', 'loveletter', 'pesanrahasia'],
      async run({ sock, m, args, arg, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const d = db.load();
        d.surat = d.surat || [];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'balas') {
          const id = parseInt(args[1], 10);
          const pesan = args.slice(2).join(' ');
          const s0 = d.surat[id];
          if (!s0 || !pesan) return m.reply(`Contoh: *${cfg.prefix[0]}surat balas ${id || 0} Halo juga!*`);
          const idBaru = d.surat.length;
          d.surat.push({ from: m.sender, to: s0.from, pesan, at: Date.now() });
          db.save();
          sock.sendMessage(s0.from, {
            text: `💌 *BALASAN SURAT ANONIM #${id}!*\n\n"${pesan}"\n\n_Dari: seseorang yang misterius..._ 🤫\nBalas lagi: *${cfg.prefix[0]}surat balas ${idBaru} <pesan>*`
          }).catch(() => {});
          await m.reply(`💌 Balasan anonim terkirim! (ID #${idBaru})\nIdentitasmu tetap rahasia 🤫`);
          return;
        }
        const men = m.mentions && (m.mentions || [])[0];
        const pesan = args.filter(a => !a.startsWith('@')).join(' ');
        if (!men || !pesan) return m.reply(`Kirim surat anonim!\nContoh: *${cfg.prefix[0]}surat @teman Aku suka kamu...* 💌\n\nIdentitas pengirim DIRAHASIAKAN! 🤫`);
        if (men === m.sender) return m.reply('Kirim ke diri sendiri? 😅 Tag orang lain!');
        const id = d.surat.length;
        d.surat.push({ from: m.sender, to: men, pesan, at: Date.now() });
        db.save();
        await m.reply(`💌 *SURAT ANONIM TERKIRIM!* (ID #${id})\n\n"${pesan}"\n\nPenerima tidak akan tahu kamu pengirimnya 🤫`);
        sock.sendMessage(men, {
          text: `💌 *KAMU MENERIMA SURAT ANONIM!*\n\n"${pesan}"\n\n_Dari: seseorang yang merahasiakan identitasnya..._ 🤫\n\nBalas secara anonim: *${cfg.prefix[0]}surat balas ${id} <pesan>*`
        }).catch(() => {});
        return panel.sendInteractive(sock, m.chat, {
          title: '💌 SURAT ANONIM',
          text: 'Suratmu sudah dikirim secara rahasia! ✨\nMau kirim surat lain?',
          buttons: [
            { id: `${cfg.prefix[0]}cocok`, text: '💕 Uji Kecocokan' },
            { id: `${cfg.prefix[0]}piagam`, text: '📜 Buat Piagam' },
            { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
          ]
        }, m.raw);
      }
    },

    piagam: {
      name: 'piagam', desc: '📜 Piagam Penghargaan — buatkan piagam untuk temanmu!', usage: 'piagam @user <judul_penghargaan>',
      alias: ['sertifikat', 'certificate', 'penghargaan'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const men = m.mentions && (m.mentions || [])[0];
        const judul = args.filter(a => !a.startsWith('@')).join(' ');
        if (!men || !judul) return m.reply(`Buatkan piagam untuk temanmu!\nContoh: *${cfg.prefix[0]}piagam @teman Juara Game Terbaik* 📜`);
        const nama = men.split('@')[0];
        return panel.sendInteractive(sock, m.chat, {
          title: '📜 PIAGAM PENGHARGAAN',
          text: `╭━━━━━━━━━━━━━━━━━╮\n┃  ✦ PIAGAT PENGHARGAAN ✦\n╰━━━━━━━━━━━━━━━━━╯\n\n*Diberikan kepada:*\n@${nama}\n\n*Atas prestasinya sebagai:*\n✨ ${judul} ✨\n\n_Ditandatangani oleh:_\n${m.pushName || 'Seorang Sahabat'}\n${tanggal()} • ${cfg.botName}\n╰━━━━━━━━━━━━━━━━━╯`,
          buttons: [
            { id: `${cfg.prefix[0]}piagam @${m.sender.split('@')[0]} Teman Terbaik`, text: '📜 Piagam Balasan' },
            { id: `${cfg.prefix[0]}prestasi`, text: '🏆 Prestasi' },
            { id: `${cfg.prefix[0]}surat`, text: '💌 Surat Anonim' }
          ],
          mentions: [men]
        }, m.raw);
      }
    },

    award: {
      name: 'award', desc: '🏆 Awards Grup — voting kategori seru, pemenang dapat piagam!', usage: 'award / award vote <kategori> @user / award hasil',
      alias: ['awards', 'penghargaangrup'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const sub = (args[0] || '').toLowerCase();
        const d = db.load();
        d.awards = d.awards || {};
        const KATEGORI = [
          ['lucu', '😹 Paling Lucu'], ['rajin', '🔥 Paling Rajin'],
          ['jago', '🎮 Paling Jago Game'], ['ramah', '🌸 Paling Ramah']
        ];
        const chat = m.chat;
        d.awards[chat] = d.awards[chat] || {};
        if (sub === 'vote') {
          const kat = (args[1] || '').toLowerCase();
          const men = m.mentions && (m.mentions || [])[0];
          if (!KATEGORI.some(k => k[0] === kat) || !men) return m.reply(`Contoh: *${cfg.prefix[0]}award vote lucu @teman*\nKategori: ${KATEGORI.map(k => k[0]).join(', ')}`);
          d.awards[chat][kat] = d.awards[chat][kat] || {};
          d.awards[chat][kat][m.sender] = men;
          db.save();
          return m.reply(`🗳️ Vote tercatat! Kamu memilih *${men.split('@')[0]}* sebagai ${KATEGORI.find(k => k[0] === kat)[1]}!`);
        }
        if (sub === 'hasil') {
          const hasil = KATEGORI.map(([k, nama]) => {
            const votes = d.awards[chat][k] || {};
            const hitung = {};
            Object.values(votes).forEach(v => hitung[v] = (hitung[v] || 0) + 1);
            const top = Object.entries(hitung).sort((a, b) => b[1] - a[1])[0];
            return `*${nama}*: ${top ? `👑 @${top[0].split('@')[0]} (${top[1]} vote)` : '— belum ada vote —'}`;
          }).join('\n');
          return panel.sendInteractive(sock, m.chat, {
            title: '🏆 HASIL AWARDS GRUP',
            text: hasil + `\n\nVote dengan: *${cfg.prefix[0]}award vote <kategori> @user*`,
            buttons: KATEGORI.slice(0, 3).map(([k, nama]) => ({ id: `${cfg.prefix[0]}award vote ${k} @${m.sender.split('@')[0]}`, text: `🗳️ ${nama}` }))
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🏆 AWARDS GRUP',
          text: `Voting kategori seru untuk grup ini! 🎉\n\n${KATEGORI.map(k => `• ${k[1]}`).join('\n')}\n\nCara: *${cfg.prefix[0]}award vote <kategori> @user*\nContoh: *${cfg.prefix[0]}award vote lucu @Budi*`,
          buttons: [
            ...KATEGORI.slice(0, 4).map(([k, nama]) => ({ id: `${cfg.prefix[0]}award vote ${k} @${m.sender.split('@')[0]}`, text: `🗳️ ${nama}` })),
            { id: `${cfg.prefix[0]}award hasil`, text: '📊 Hasil' }
          ]
        }, m.raw);
      }
    },

    jalanjalan: {
      name: 'jalanjalan', desc: '🗺️ Wisata Indonesia — kunjungi kota, kumpulkan cap perjalanan!', usage: 'jalanjalan / jalanjalan <no> / jalanjalan koleksi',
      alias: ['wisata', 'traveling', 'liburan'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const u = db.user(m.sender);
        u.kota = u.kota || [];
        const KOTA = [
          ['Bali', '🏖️', 'Pulau Dewata — pantai, pura, dan sunset terbaik dunia!', 80, 250],
          ['Yogyakarta', '🏛️', 'Kota budaya — Malioboro, Keraton, dan gudeg legendaris!', 60, 200],
          ['Bandung', '🌸', 'Kota kembang — udara sejuk, fashion factory outlet!', 55, 180],
          ['Jakarta', '🌆', 'Ibu kota — Monas, kuliner betawi, kota tak pernah tidur!', 70, 220],
          ['Surabaya', '🐊', 'Kota pahlawan — tugu pahlawan, rujak cingur mantap!', 65, 200],
          ['Lombok', '🏝️', 'Pantai pasir putih dan Gunung Rinjani yang megah!', 85, 260],
          ['Raja Ampat', '🐠', 'Surga bawah laut — terumbu karang terbaik dunia!', 120, 400],
          ['Bukittinggi', '🏔️', 'Ngarai Sianok, Jam Gadang, dan rendang otentik!', 75, 230],
          ['Malang', '🍎', 'Apel segar, Batu Night Spectacular, Bromo sunrise!', 60, 210],
          ['Manado', '🐡', 'Bunaken — diving kelas dunia dan tinutur yang lezat!', 95, 300],
          ['Makassar', '⛵', 'Losari sunset, pisang epe, dan Benteng Rotterdam!', 85, 270],
          ['Labuan Bajo', '🐉', 'Pulau Komodo — naga purba dan Pink Beach!', 110, 380]
        ];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'koleksi') {
          return panel.sendInteractive(sock, m.chat, {
            title: `🗺️ CAP PERJALANANMU (${u.kota.length}/${KOTA.length})`,
            text: KOTA.map((k, i) => `${u.kota.includes(i) ? '✅' : '⬜'} ${k[1]} ${k[0]}`).join('\n') + `\n\n${u.kota.length === KOTA.length ? '🏆 PENJELAJAH SEJATI — SEMUA KOTA! ' : 'Jelajahi semua kota untuk jadi Penjelajah Sejati! 🧭'}`,
            buttons: [
              { id: `${cfg.prefix[0]}jalanjalan`, text: '🗺️ Jalan-Jalan Lagi' },
              { id: `${cfg.prefix[0]}prestasi`, text: '🏆 Prestasi' }
            ]
          }, m.raw);
        }
        const i = parseInt(sub, 10) - 1;
        if (i >= 0 && i < KOTA.length) {
          const [nama, emoji, fakta, biaya, hadiah] = KOTA[i];
          if (u.money < biaya) return m.reply(`Tiket ke ${nama} $${biaya}! Saldo kurang 💸`);
          u.money -= biaya;
          const bonus = hadiah + Math.floor(Math.random() * 100);
          u.money += bonus;
          const baru = !u.kota.includes(i);
          if (baru) u.kota.push(i);
          db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `${emoji} SELAMAT DATANG DI ${nama.toUpperCase()}!`,
            text: `${fakta}\n\n🎫 Tiket: -$${biaya} | 🎁 Oleh-oleh: +$${bonus}\n${baru ? `🆕 *CAP BARU!* (${u.kota.length}/${KOTA.length} kota)` : ''}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
            buttons: [
              { id: `${cfg.prefix[0]}jalanjalan`, text: '🗺️ Kota Lain' },
              { id: `${cfg.prefix[0]}jalanjalan koleksi`, text: '🗺️ Cap Perjalanan' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🗺️ WISATA INDONESIA',
          text: `Cap perjalanan: ${u.kota.length}/${KOTA.length} kota 🧭\nPilih destinasi — dapat fakta unik + oleh-oleh! 🎁`,
          buttons: [
            {
              type: 'select', title: '🗺️ Pilih Destinasi',
              rows: KOTA.map((k, i2) => ({ id: `${cfg.prefix[0]}jalanjalan ${i2 + 1}`, title: `${k[1]} ${k[0]}`, description: `Tiket $${k[3]} • Oleh-oleh ~$${k[4]}${u.kota.includes(i2) ? ' • ✅ sudah dikunjungi' : ''}` }))
            },
            { id: `${cfg.prefix[0]}jalanjalan koleksi`, text: '🗺️ Cap Perjalanan' }
          ]
        }, m.raw);
      }
    },

    acaknama: {
      name: 'acaknama', desc: '🎲 Random Picker — acak nama dengan dramatis!', usage: 'acaknama @a @b @c',
      alias: ['randompick', 'rollnama', 'undinama'],
      async run({ sock, m, db }) {
        const men = m.mentions && m.mentions.length >= 2 ? m.mentions : null;
        if (!men) return m.reply(`Tag minimal 2 orang!\nContoh: *${cfg.prefix[0]}acaknama @Budi @Siti @Andi* 🎲`);
        const nama = men.map(j => j.split('@')[0]);
        await m.reply(`🎲 *MENGACAK...*\n\n${nama.map(n => `🔹 ${n}`).join('\n')}\n\n._._._._._._._._._._._._._`);
        await new Promise(r => setTimeout(r, 1500));
        const pemenang = nama[Math.floor(Math.random() * nama.length)];
        return m.reply(`🎉 *HASIL ACAKAN:*\n\n✨✨✨ *${pemenang}* ✨✨✨\n\n_Dari ${nama.length} peserta!_ 🎊`, { mentions: [men[Math.floor(Math.random() * men.length)]] }).catch(() =>
          m.reply(`🎉 *HASIL ACAKAN:*\n\n✨✨✨ *${pemenang}* ✨✨✨`));
      }
    },

    jadian: {
      name: 'jadian', desc: '💕 Jadian — ajak teman jadi pasangan, kartu couple + anniversary!', usage: 'jadian @user / jadian terima|tolak|status|list',
      alias: ['couple', 'pacaran', 'relationship'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        const d = db.load();
        d.jadianReq = d.jadianReq || {};
        const nama = j => j.split('@')[0];
        if (sub === 'status') {
          if (!u.couple) return m.reply('Kamu masih jomblo! 😅 Cari pasangan: *jadian @user*');
          const p = db.user(u.couple.pasangan);
          const hari = Math.max(1, Math.floor((Date.now() - u.couple.tanggal) / 86400000));
          return panel.sendInteractive(sock, m.chat, {
            title: `💕 KARTU COUPLE`,
            text: `╭━━━━━━━━━━━╮\n┃ @${nama(m.sender)} ❤️ @${nama(u.couple.pasangan)}\n╰━━━━━━━━━━━╯\n\n📅 Bersama: *${hari} hari*\n💌 Status: ${hari > 100 ? 'Cinta sejati! 💍' : hari > 30 ? 'Langgeng! 💕' : 'Masih PDKT manis 🌸'}\n${p && p.couple ? '💞 Saling mencintai!' : ''}`,
            buttons: [
              { id: `${cfg.prefix[0]}cocok @${nama(m.sender)} @${nama(u.couple.pasangan)}`, text: '💕 Uji Kecocokan' },
              { id: `${cfg.prefix[0]}surat`, text: '💌 Kirim Surat' },
              { id: `${cfg.prefix[0]}putus`, text: '💔 Putus' }
            ],
            mentions: [m.sender, u.couple.pasangan]
          }, m.raw);
        }
        if (sub === 'list') {
          const couples = Object.entries(d.users || {}).filter(([, v]) => v.couple && String(v.couple.pasangan).localeCompare(String(v)) > 0);
          return m.reply(couples.length
            ? `💕 *DAFTAR COUPLE:*\n${couples.map(([j, v]) => `• ${j.split('@')[0]} ❤️ ${v.couple.pasangan.split('@')[0]}`).join('\n')}`
            : 'Belum ada couple di database! 💔');
        }
        if (sub === 'terima') {
          const req = d.jadianReq[m.chat + m.sender];
          if (!req) return m.reply('Tidak ada yang mengajakmu jadian! 😅');
          if (u.couple) return m.reply('Kamu sudah punya pasangan! *putus* dulu jika mau.');
          const p = db.user(req);
          if (p.couple) return m.reply('Dia sudah punya pasangan!');
          u.couple = { pasangan: req, tanggal: Date.now() };
          p.couple = { pasangan: m.sender, tanggal: Date.now() };
          delete d.jadianReq[m.chat + m.sender];
          db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '💕💕💕 RESMI JADIAN! 💕💕💕',
            text: `@${nama(req)} ❤️ @${nama(m.sender)}\n\nSelamat! Kalian resmi berpacaran! 🎉🌸\nSemoga langgeng sampai halal! 🤲💍`,
            buttons: [
              { id: `${cfg.prefix[0]}jadian status`, text: '💕 Kartu Couple' },
              { id: `${cfg.prefix[0]}cocok @${nama(req)} @${nama(m.sender)}`, text: '💕 Uji Kecocokan' }
            ],
            mentions: [req, m.sender]
          }, m.raw);
        }
        if (sub === 'tolak') {
          delete d.jadianReq[m.chat + m.sender];
          db.save();
          return m.reply('💔 Permintaan jadian ditolak. Semoga dapat yang lebih baik! 🌸');
        }
        const men = m.mentions && (m.mentions || [])[0];
        if (!men) return m.reply(`Ajak seseorang jadian!\nContoh: *${cfg.prefix[0]}jadian @teman* 💕\n\nAtau cek: *jadian status* / *jadian list*`);
        if (men === m.sender) return m.reply('Narsis! 😅 Tag orang lain.');
        if (u.couple) return m.reply('Kamu sudah punya pasangan! Setia dong 💕');
        const t = db.user(men);
        if (t.couple) return m.reply('Dia sudah punya pasangan! Cari yang lain 🌸');
        d.jadianReq[m.chat + men] = m.sender;
        db.save();
        return panel.sendInteractive(sock, m.chat, {
          title: '💕 PERMINTAAN JADIAN!',
          text: `@${nama(m.sender)} menyatakan perasaan ke @${nama(men)}! 🌹\n\n"${nama(men)}, mau jadi pasanganku?" 💕\n\nKetuk terima jika hatimu berdebar! 💓`,
          buttons: [
            { id: `${cfg.prefix[0]}jadian terima`, text: '💕 TERIMA!' },
            { id: `${cfg.prefix[0]}jadian tolak`, text: '💔 Tolak' }
          ],
          mentions: [m.sender, men]
        }, m.raw);
      }
    },

    putus: {
      name: 'putus', desc: '💔 Putus dengan pasangan', usage: 'putus',
      alias: ['breakup', 'cerai'],
      async run({ sock, m, db }) {
        const u = db.user(m.sender);
        if (!u.couple) return m.reply('Kamu tidak punya pasangan! 😅');
        const pasangan = u.couple.pasangan;
        const p = db.user(pasangan);
        if (p.couple && p.couple.pasangan === m.sender) p.couple = null;
        u.couple = null;
        db.save();
        return m.reply(`💔 *KAMU PUTUS...*\n\nSemoga yang terbaik untuk kalian berdua. 🌸\n_Waktu akan menyembuhkan segalanya._`);
      }
    },

    curhat: {
      name: 'curhat', desc: '🫂 Dinding Curhat Anonim — luapkan perasaanmu, dapat dukungan!', usage: 'curhat <isi> / curhat support <id> / curhat wall',
      alias: ['confess', 'curcol', 'luapkan'],
      async run({ sock, m, args, arg, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const d = db.load();
        d.curhat = d.curhat || [];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'wall' || (!arg && sub !== 'support')) {
          const wall = d.curhat.slice(-5);
          return panel.sendInteractive(sock, m.chat, {
            title: '🫂 DINDING CURHAT',
            text: wall.length ? wall.map((c, i) => `*#${d.curhat.length - wall.length + i}* ${c.teks}\n🫂 ${Object.keys(c.support || {}).length} dukungan`).join('\n\n') : 'Belum ada curhatan. Jadilah yang pertama! 🌸\n\nKetik: *curhat <isi hatimu>*',
            buttons: [
              ...wall.slice(-3).map((c, i) => ({ id: `${cfg.prefix[0]}curhat support ${d.curhat.length - wall.length + wall.slice(-3).length - 3 + i}`, text: '🫂 Beri Dukungan' })),
              { id: `${cfg.prefix[0]}saran`, text: '📝 Saran ke Owner' }
            ]
          }, m.raw);
        }
        if (sub === 'support') {
          const id = parseInt(args[1], 10);
          const c = d.curhat[id];
          if (!c) return m.reply('Curhatan tidak ditemukan!');
          c.support = c.support || {};
          if (c.support[m.sender]) return m.reply('Sudah kamu dukung! 🫂');
          c.support[m.sender] = 1;
          db.save();
          return m.reply(`🫂 *Dukungan terkirim!* Curhatan #${id} dapat ${Object.keys(c.support).length} dukungan.\n\n_Semangat untuk yang bercerita!_ 🌸`);
        }
        const id = d.curhat.length;
        d.curhat.push({ teks: arg, support: {}, at: Date.now() });
        if (d.curhat.length > 50) d.curhat.shift();
        db.save();
        await m.reply(`🫂 *CURHATANMU TERSIMPAN (#${id})*\n\n"${arg}"\n\n_Kamu tidak sendirian. Semangat!_ 🌸`);
        return panel.sendInteractive(sock, m.chat, {
          title: '🫂 TERIMA KASIH SUDAH BERCERITA',
          text: `Curhatan anonim #${id} terposting.\nSemoga lebih lega sekarang! 💨🌸`,
          buttons: [
            { id: `${cfg.prefix[0]}curhat support ${id}`, text: '🫂 Dukung Dirimu Sendiri' },
            { id: `${cfg.prefix[0]}curhat wall`, text: '🫂 Dinding Curhat' },
            { id: `${cfg.prefix[0]}semangat`, text: '💪 Motivasi' }
          ]
        }, m.raw);
      }
    },

    roast: {
      name: 'roast', desc: '🔥 Roast Halus — bercanda pedas untuk temanmu!', usage: 'roast @user',
      alias: ['bakar', 'sindir', 'roasting'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const R = [
          'Kamu itu seperti WiFi gratis... semua orang suka, tapi koneksinya lemot 😂',
          'Kalau kepintaran itu uang, kamu akan jadi orang paling dermawan... karena selalu memberi ke orang lain 😌',
          'Kamu bukan yang terburuk... tapi kalau yang terburuk resign, kamu naik jabatan 😏',
          'Senyummu seperti matahari... menyilaukan dan bikin orang memalingkan muka 🌞',
          'Kamu punya dua sisi menarik: kiri dan kanan... kalau tengahnya lagi istirahat 😆',
          'Andai otak itu WiFi, kamu cuma dapat satu bar 📶',
          'Kamu seperti tombol snooze... semua orang menekanmu tapi tidak ada yang serius 😴',
          'Jangan minder... orang bodoh itu juga punya hak sama seperti kita 🤗',
          'Kamu itu bukti kalau Tuhan itu humoris 😂',
          'Level percaya dirimu... tolong bagi sedikit ke yang butuh 🙏'
        ];
        const men = m.mentions && (m.mentions || [])[0];
        const target = men ? '@' + men.split('@')[0] : m.pushName || 'kamu';
        return panel.sendInteractive(sock, m.chat, {
          title: `🔥 ROAST UNTUK ${target.toUpperCase()}`,
          text: R[Math.floor(Math.random() * R.length)] + '\n\n_...cuma bercanda ya! Jangan baper_ 😘',
          buttons: [
            { id: `${cfg.prefix[0]}roast`, text: '🔥 Roast Lagi!' },
            { id: `${cfg.prefix[0]}pujian`, text: '💐 Pujian (Penawar)' },
            { id: `${cfg.prefix[0]}gombal`, text: '💕 Gombalan' }
          ],
          mentions: men ? [men] : []
        }, m.raw);
      }
    },

    pujian: {
      name: 'pujian', desc: '💐 Pujian Tulus — buat hari seseorang lebih cerah!', usage: 'pujian @user',
      alias: ['compliment', 'puji', 'sanjungan'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const P = [
          'Kamu itu seperti kopi pagi... bikin semangat semua orang ☕✨',
          'Senyummu bisa menerangi ruangan yang paling gelap sekalipun 🌟',
          'Kamu punya hati yang hangat seperti roti yang baru keluar dari oven 🍞💕',
          'Caramu peduli pada orang lain itu luar biasa 👏',
          'Kamu adalah tipe orang yang membuat dunia ini lebih baik hanya dengan hadir 🌍',
          'Kecerdasan dan kebaikanmu itu kombinasi langka 🦄',
          'Ketegaranmu menginspirasi orang-orang di sekitarmu 💪',
          'Kamu itu bukti kalau orang baik itu nyata adanya 🤗',
          'Energimu menular! Semangat! ⚡',
          'Kalau kebaikan itu bintang, kamu adalah galaksi 🌌'
        ];
        const men = m.mentions && (m.mentions || [])[0];
        const target = men ? '@' + men.split('@')[0] : m.pushName || 'kamu';
        return panel.sendInteractive(sock, m.chat, {
          title: `💐 PUJIAN UNTUK ${target.toUpperCase()}`,
          text: P[Math.floor(Math.random() * P.length)],
          buttons: [
            { id: `${cfg.prefix[0]}pujian`, text: '💐 Pujian Lagi!' },
            { id: `${cfg.prefix[0]}roast`, text: '🔥 Roast' },
            { id: `${cfg.prefix[0]}piagam`, text: '📜 Buat Piagam' }
          ],
          mentions: men ? [men] : []
        }, m.raw);
      }
    },

    gombal: {
      name: 'gombal', desc: '💕 Gombalan Romantis — rayuan ala anak hits!', usage: 'gombal @user',
      alias: ['flirt', 'rayuan', 'gombalan'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const G = [
          'Aku tidak butuh Google... karena semua yang aku cari ada di dirimu 🔍💕',
          'Kamu tahu tidak bedanya kamu dengan kopi? Kopi bikin melek, kamu bikin melayang ☕😍',
          'Kalau kamu jadi bintang, aku rela jadi langit... supaya kamu selalu ada di pelukanku 🌟',
          'Aku tidak takut gelap... karena senyummu sudah cukup menerangi 🕯️',
          'GPS-ku bilang "recalculating"... ternyata tujuan hatiku memang ke kamu 🗺️❤️',
          'Aku baru saja sadar... aku tidak butuh WiFi, karena koneksi kita sudah kuat 📶💕',
          'Kalau kamu jadi soal ujian, aku rela nilai nol... asalkan bisa memikirkanmu terus 📝',
          'Aku tidak suka horor... tapi kalau kamu yang menakuti, aku pasrah 👻💕',
          'Kamu itu seperti jam alarm... selalu di pikiranku dari pagi sampai malam ⏰😍',
          'Aku tidak jago matematika... tapi aku tahu kita itu pasangan yang sempurna ➕💕'
        ];
        const men = m.mentions && (m.mentions || [])[0];
        const target = men ? '@' + men.split('@')[0] : 'dirimu';
        return panel.sendInteractive(sock, m.chat, {
          title: '💕 GOMBALAN HARI INI',
          text: G[Math.floor(Math.random() * G.length)] + `\n\n_untuk ${target} 😘_`,
          buttons: [
            { id: `${cfg.prefix[0]}gombal`, text: '💕 Gombal Lagi!' },
            { id: `${cfg.prefix[0]}cocok`, text: '💘 Uji Kecocokan' },
            { id: `${cfg.prefix[0]}surat`, text: '💌 Surat Anonim' }
          ],
          mentions: men ? [men] : []
        }, m.raw);
      }
    },

    maumana: {
      name: 'maumana', desc: '🎲 Mau Mana? — pilih A atau B, lihat pilihan orang lain!', usage: 'maumana / maumana pilih a|b',
      alias: ['wouldurather', 'thisorthat', 'pilihmau'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const SOAL = [
          ['🌙 Tidak pernah tidur lagi', '🍚 Tidak pernah makan lagi'],
          ['🦅 Bisa terbang', '🐠 Bisa bernapas di air'],
          ['⏰ Bisa mundur waktu', '🔮 Bisa melihat masa depan'],
          ['💰 Punya uang tak terbatas', '🧠 Punya otak terpintar'],
          ['🐶 Jadi kaya raya tapi anjing', '🐱 Jadi biasa tapi bahagia'],
          ['🎬 Jadi pemeran film terkenal', '⚽ Jadi atlet juara dunia'],
          ['🏝️ Tinggal di pulau sepi', '🏙️ Tinggal di kota ramai'],
          ['🍕 Pizza seumur hidup', '🍦 Es krim seumur hidup'],
          ['👻 Bisa tembus dinding', '⚡ Bisa secepat kilat'],
          ['🎮 Game favorit tidak pernah kalah', '📚 Selalu dapat nilai sempurna'],
          ['🎤 Bisa menyanyi sempurna', '🎨 Bisa melukis sempurna'],
          ['🚀 Pindah ke Mars', '🌋 Pindah ke pulau vulkanik']
        ];
        const sub = (args[0] || '').toLowerCase();
        const d = db.load();
        d.mauManaVote = d.mauManaVote || {};
        const q = SOAL[Math.floor(Math.random() * SOAL.length)];
        const key = q[0];
        d.mauManaVote[key] = d.mauManaVote[key] || { a: 0, b: 0 };
        if (sub === 'pilih' || sub === 'a' || sub === 'b') {
          const p = (sub === 'pilih' ? (args[1] || '') : sub).toLowerCase();
          if (['a', 'b'].includes(p)) {
            d.mauManaVote[key][p]++;
            db.save();
            const v = d.mauManaVote[key];
            const total = v.a + v.b;
            await m.reply(`🎲 Pilihanmu: *${p === 'a' ? q[0] : q[1]}*\n\nSementara:\n🅰️ ${q[0]}: ${Math.round(v.a / total * 100)}%\n🅱️ ${q[1]}: ${Math.round(v.b / total * 100)}% (${total} voter)`);
          }
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🎲 MAU MANA?',
          text: `*${q[0]}* 🆚 *${q[1]}*\n\nPilih yang kamu mau! 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}maumana pilih a`, text: `🅰️ ${q[0].slice(2, 22)}` },
            { id: `${cfg.prefix[0]}maumana pilih b`, text: `🅱️ ${q[1].slice(2, 22)}` },
            { id: `${cfg.prefix[0]}maumana`, text: '🔄 Soal Lain' }
          ]
        }, m.raw);
      }
    },

    akupernah: {
      name: 'akupernah', desc: '🙋 Aku Pernah... — seberapa nakal/kamu? Tap jujur!', usage: 'akupernah / akupernah pilih ya|tidak',
      alias: ['neverhave', 'akuudah', 'ihaveever'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const S = [
          'Aku pernah begadang sampai pagi main game 🎮',
          'Aku pernah salah kirim chat ke orang yang salah 😱',
          'Aku pernah pura-pura sibuk supaya tidak diajak pergi 🙈',
          'Aku pernah makan mie jam 2 pagi 🍜',
          'Aku pernah kepoin akun orang sampai scroll jauh banget 📱',
          'Aku pernah ketawa di tempat serius 😂',
          'Aku pernah nyanyi kencang-kencang di kamar mandi 🎤',
          'Aku pernah lupa nama orang yang baru kenalan 🤦',
          'Aku pernah baca chat tanpa balas berhari-hari 💬',
          'Aku pernah jatuh cinta pada pandangan pertama 😍'
        ];
        const sub = (args[0] || '').toLowerCase();
        const q = S[Math.floor(Math.random() * S.length)];
        if (['ya', 'tidak'].includes(sub)) {
          return panel.sendInteractive(sock, m.chat, {
            title: sub === 'ya' ? '🙋 TERUNGKAP!' : '🙅 BERSIH!',
            text: sub === 'ya' ? `Kamu mengaku: *${q}*\n\n_Kita semua pernah kok..._ 😆` : `Kamu bilang TIDAK pernah: *${q}*\n\n_Percaya deh..._ 😏`,
            buttons: [
              { id: `${cfg.prefix[0]}akupernah`, text: '🔄 Pernyataan Lain' },
              { id: `${cfg.prefix[0]}maumana`, text: '🎲 Mau Mana?' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🙋 AKU PERNAH...',
          text: `*${q}*\n\nJujur saja! 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}akupernah ya`, text: '🙋 Pernah!' },
            { id: `${cfg.prefix[0]}akupernah tidak`, text: '🙅 Tidak Pernah' },
            { id: `${cfg.prefix[0]}akupernah`, text: '🔄 Pernyataan Lain' }
          ]
        }, m.raw);
      }
    },

    react: {
      name: 'react', desc: '🤗 Reaksi Interaktif — peluk, tampar, tepuk, joget ke temanmu!', usage: 'react peluk|tampar|cium|tepuk|joget|salam @user',
      alias: ['reaksi', 'hug', 'peluk'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const AKSI = {
          peluk: { nama: '🤗 Pelukan Hangat', art: '╰༼ つ ͡° ͜ʖ ͡° ༽つ ╯' },
          tampar: { nama: '👋 Tamparan Sayang', art: '( ╥﹏╥) ノシ' },
          cium: { nama: '😘 Ciuman', art: '( ˘ ³˘)❤' },
          tepuk: { nama: '👏 Tepuk Punggung', art: '(っˆڡˆς)' },
          joget: { nama: '💃 Joget Bareng', art: 'ᕕ( ᐛ )ᕗ ♪ ♫' },
          salam: { nama: '🤝 Salam Olahraga', art: '( ・ω・)b' },
          tos: { nama: '🙌 Tos!', art: '＼(^o^)／' },
          semangat: { nama: '💪 Semangat!', art: '(ง •̀_•́)ง' }
        };
        const sub = (args[0] || '').toLowerCase();
        const men = m.mentions && (m.mentions || [])[0];
        const a = AKSI[sub];
        if (a) {
          const target = men ? '@' + men.split('@')[0] : m.pushName || 'teman';
          return panel.sendInteractive(sock, m.chat, {
            title: a.nama,
            text: `${a.art}\n\n*${m.pushName || 'Seseorang'}* → *${target}*\n\n_Kirim reaksi lain!_ ✨`,
            buttons: Object.entries(AKSI).slice(0, 4).map(([k, v]) => ({ id: `${cfg.prefix[0]}react ${k} ${men ? '@' + men.split('@')[0] : ''}`, text: v.nama })),
            mentions: men ? [men] : []
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🤗 PILIH REAKSI',
          text: 'Ekspresikan perasaanmu ke teman! Tag mereka 👇',
          buttons: [{
            type: 'select', title: '🤗 Pilih Reaksi',
            rows: Object.entries(AKSI).map(([k, v]) => ({ id: `${cfg.prefix[0]}react ${k}`, title: v.nama, description: v.art }))
          }]
        }, m.raw);
      }
    },

    meme: {
      name: 'meme', desc: '😂 Meme Kocak — teks meme segar tiap saat!', usage: 'meme',
      alias: ['memeindo', 'memekocak'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const cfg = require('../config');
        const M = [
          ['KETIKA WIFI TURUN', 'Anak muda: 😭\nAnak 90an: 😌 "akhirnya keluar juga"'],
          ['KALAU SUDAH JATUH', 'Cinta itu buta...\nTapi dompet itu... juga ikut buta 💸'],
          ['SENIN PAGI', 'Alarm: ⏰⏰⏰\nAku: "5 menit lagi..." *3 jam kemudian*'],
          ['KETIKA DITAGIH', 'Dompetku: "Aku tidak kenal kamu" 🏃💨'],
          ['STATUS: ONLINE JAM 3 PAGI', 'Otak: "Tidur!"\nJempol: "Scroll dulu..." 📱'],
          ['KETIKA DIET', 'Kulkas malam hari: "Psst... ada pizza..." 🍕'],
          ['ANAK KOS HARI KE-25', 'Menu: nasi + kecap + imajinasi 🍚'],
          ['KETIKA LUPA TUGAS', 'Google: "Ketik cepat!"\nOtak: "Error 404" 🧠'],
          ['DIBELIIN HP BARU', 'Seminggu pertama: peluk tiap hari 🤗\nSeminggu kemudian: "kapan ganti?" 🙄'],
          ['KETIKA HUJAN', 'Bapak-bapak: "Motor mana motor?" 🌧️🛵']
        ];
        const m0 = M[Math.floor(Math.random() * M.length)];
        return panel.sendInteractive(sock, m.chat, {
          title: `😂 ${m0[0]}`,
          text: m0[1],
          buttons: [
            { id: `${cfg.prefix[0]}meme`, text: '😂 Meme Lagi!' },
            { id: `${cfg.prefix[0]}roast`, text: '🔥 Roast' },
            { id: `${cfg.prefix[0]}fakta`, text: '💡 Fakta' }
          ]
        }, m.raw);
      }
    },

    saran: {
      name: 'saran', desc: '📝 Kotak saran — kirim saran/kritik ke owner!', usage: 'saran <isi>',
      alias: ['kotaksaran', 'kritik', 'report'],
      async run({ sock, m, args, arg, db }) {
        const cfg = require('../config');
        const d = db.load();
        d.saran = d.saran || [];
        const sub = (args[0] || '').toLowerCase();
        const isOwner = String(m.sender).includes(cfg.ownerNumber);
        if (sub === 'balas' && isOwner) {
          const id = parseInt(args[1], 10);
          const pesan = args.slice(2).join(' ');
          const sr = d.saran[id];
          if (!sr || !pesan) return m.reply(`Contoh: *saran balas ${id} Terima kasih sarannya!*`);
          sr.status = 'dibalas';
          db.save();
          sock.sendMessage(sr.jid, { text: `💬 *BALASAN DARI OWNER*\n\n"${pesan}"\n\n_Saran #${id} kamu dibalas! Terima kasih sudah peduli 🙏_` }).catch(() => {});
          return m.reply(`✅ Balasan dikirim ke ${sr.jid.split('@')[0]}`);
        }
        if (!arg) return m.reply(`Tulis saranmu!\nContoh: *${cfg.prefix[0]}saran tolong tambah game balapan*\n\nSaranmu akan dibaca langsung oleh owner 🙏`);
        const id = d.saran.length;
        d.saran.push({ jid: m.sender, isi: arg, at: Date.now(), status: 'baru' });
        db.save();
        await m.reply(`📨 *SARAN TERKIRIM!*\nNomor: #${id}\n"${arg}"\n\nTerima kasih sudah membantu bot lebih baik! 💪`);
        sock.sendMessage(cfg.ownerNumber + '@s.whatsapp.net', {
          text: `📝 *SARAN BARU #${id}*\nDari: ${m.sender.split('@')[0]}\nIsi: "${arg}"\n\nBalas: *saran balas ${id} <pesan>*`
        }).catch(() => {});
      }
    },

    dilan: {
      name: 'dilan', desc: 'Kata-kata Dilan kekinian', usage: 'dilan',
      async run({ m }) {
        const quotes = [
          'Jangan rindu. Berat. Aku tak sanggup. Biar aku saja. 😌',
          'Kalau kamu jadi senar gitar, aku nggak mau jadi gitarisnya. Aku mau jadi gitarnya aja, biar kamu selalu nempel sama aku. 🎸',
          'Makan, ya. Jangan telat. Nanti sakit. Aku yang repot. 🍚',
          'Aku tidak takut sama siapa-siapa. Tapi kalau kamu marah, aku ciut. 😅'
        ];
        await m.reply(`🏍️ *DILAN MODE*\n\n"${pick(quotes)}"`);
      }
    }
  },

  // kategori anime didefinisikan sebagai command terpisah
  animeCommands: {
    anime: {
      name: 'anime', desc: 'Random anime artwork', usage: 'anime',
      category: 'anime',
      async run({ sock, m }) {
        try {
          const r = await fetchJSON('https://api.waifu.pics/sfw/waifu', {}, 30000);
          await sock.sendMessage(m.chat, {
            image: { url: r.json?.url },
            caption: `🎌 *ANIME ART*\n\nKetik *${cfg.prefix[0]}waifu* / *${cfg.prefix[0]}animequote* untuk lainnya!`
          }, { quoted: m.raw });
        } catch (e) {
          await m.reply('🖼️ *GAMBAR ANIME*\n\n⚠️ Sumber gambar anime sedang tidak merespons.\n\n*Cara pakai:* *.anime* untuk gambar acak, atau *.anime <kategori>*\nContoh: *.anime neko*\n\nCoba lagi sebentar lagi ya 🙏');
        }
      }
    },

    karakter: {
      name: 'karakter', desc: '🎌 Profil karakter anime (AI)', usage: 'karakter <nama>',
      category: 'anime',
      alias: ['char', 'karakteranime'],
      async run({ m, arg, ai }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}karakter rem* / *${cfg.prefix[0]}karakter levi*`);
        await m.react('🎌');
        const out = await ai.chatAI(
          `Buat profil singkat karakter anime "${arg}" dalam format:\n🎌 Nama\n📺 Anime\n📝 Deskripsi (2-3 kalimat)\n⚡ Kekuatan ikonik\n💯 Rating popularitas\n\nMaksimal 120 kata, bahasa Indonesia seru.`,
          { maxTokens: 250 }
        );
        await m.reply(`🎌 *PROFIL KARAKTER*\n\n${out}`);
      }
    },

    manga: {
      name: 'manga', desc: '📖 Rekomendasi & info manga/anime', usage: 'manga <judul/genre>',
      category: 'anime',
      alias: ['animerekomendasi', 'recommend'],
      async run({ m, arg, ai }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}manga isekai terbaik* / *${cfg.prefix[0]}manga one piece*`);
        await m.react('📖');
        const out = await ai.chatAI(
          `Rekomendasi manga/anime untuk "${arg}". Berikan 3-5 rekomendasi dengan format:\n📖 Judul — genre, tahun, rating ⭐\nSingkat ceritanya 1 kalimat.\n\nBahasa Indonesia, seru, maksimal 150 kata.`,
          { maxTokens: 350 }
        );
        await m.reply(`📖 *REKOMENDASI*\n\n${out}`);
      }
    },

    otaku: {
      name: 'otaku', desc: '🌸 Fakta & quiz dunia anime', usage: 'otaku',
      category: 'anime',
      alias: ['faktaanime', 'weebs'],
      async run({ m, ai }) {
        await m.react('🌸');
        const out = await ai.chatAI(
          'Buat 3 fakta anime unik dan mengejutkan (campur klasik & modern) dalam bahasa Indonesia. Format bernomor, seru, maksimal 100 kata.',
          { maxTokens: 250 }
        );
        await m.reply(`🌸 *FAKTA WEEB HARI INI*\n\n${out}`);
      }
    },

    waifurate: {
      name: 'waifurate', desc: '💘 Rating waifu/husbandomu (AI)', usage: 'waifurate <nama>',
      category: 'anime',
      alias: ['ratewaifu'],
      async run({ m, arg, ai }) {
        if (!arg) return m.reply(`Contoh: *${cfg.prefix[0]}waifurate rem*`);
        await m.react('💘');
        const out = await ai.chatAI(
          `Beri rating waifu/husbando "${arg}" dalam format:\n💘 Nama\n⭐ Rating: x/100\n📊 Analisis: kepribadian, kekuatan, popularitas (2 kalimat)\n🏆 Vonis: layak jadi waifu/husbando #1 atau tidak\n\nBahasa Indonesia seru, maksimal 100 kata.`,
          { maxTokens: 250 }
        );
        await m.reply(out);
      }
    },

  }
};
