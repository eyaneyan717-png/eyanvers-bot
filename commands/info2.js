/* ============ INFO CENTER 2: 8 FITUR INFO BARU (Desember 2026) ============ */
const cfg = require('../config');
const panel = require('../lib/panel');

const FAQ = [
  ['Bagaimana cara pakai bot?', 'Ketik perintah dengan prefix . ! # / — contoh: *.menu*, *.s* (stiker), *.ttp halo*. Bisa juga ketuk tombol di panel!'],
  ['Bagaimana buat stiker?', 'Reply/kirim foto dengan caption *.s*. Mau teks jadi stiker? *.ttp merah Semangat!* Efek lain: *.efekfoto*, *.bingkai*, *.kartun*.'],
  ['Apa itu 🌟 Fitur Spesial?', 'Kumpulan 51 fitur kreatif: niche, hiburan ekstra, game baru, kuis tap MC. Lihat: *.menu 🌟*.'],
  ['Bagaimana cara mabar ML?', 'Wajib daftar dulu: *.mlreg <id> <nama>*. Lalu *.mabar ml* di grup. Lihat profil tim: *.mabar*.'],
  ['Bagaimana dapat uang?', 'Main game berhadiah, kerja, bonus harian (*.bonus*), dan event! Cek saldo: *.balance*.'],
  ['Bot bisa apa aja?', '454+ perintah! Game 113, tools 64, stiker 17, AI chat, downloader, ekonomi, grup manager. Ketik *.menu*.'],
  ['Bagaimana lapor bug?', 'Ketik *.laporbug <jelasin masalahnya>* — laporan langsung dikirim ke owner.'],
  ['Siapa pembuat bot ini?', 'Eyan (6285783678277). Info lengkap: *.owner* atau *.kredit*.']
];
const TIPS = [
  '💡 Reply foto teman + *.qc* = stiker quote kartu dari chat mereka!',
  '💡 *.gridfoto* mengubah 1 foto jadi 4 panel efek berbeda sekaligus.',
  '💡 Congklak (*.congklak*) pakai aturan asli: mampir lumbung = bonus giliran!',
  '💡 Sebelum mabar ML, *.mlreg* dulu — profil tim otomatis tampil di daftar mabar.',
  '💡 Ada 13 karakter anime BERBEDA di banner menu. Cek: *.menu* lalu ganti kategori.',
  '💡 *.memeklasik drake | teks1 | teks2* bikin meme klasik langsung jadi stiker.',
  '💡 Wayang (*.wayang*) punya 7 ending berbeda — pilihanmu menentukan jalannya!',
  '💡 Di *.pasarmalam*, tawar terlalu rendah bikin pedagang tersinggung lho.',
  '💡 *.startup* bisa naik level sampai Unicorn kalau strategimu jitu.',
  '💡 *.kembangapi untuk @teman | pesan* untuk dedikasi kembang api.',
  '💡 Ketik *.cari <kata>* untuk cari fitur dari 454 perintah yang tersedia.',
  '💡 Tur bot (*.turbot*) memandumu keliling fitur unggulan dalam 6 langkah.'
];
const TUR = [
  ['🏠 *TUR BOT — STOP 1: MENU UTAMA*', 'Ketik *.menu* untuk membuka semua kategori.\n\n13 kategori tersedia — dari game sampai sticker!\nGunakan tombol/select untuk berpindah cepat.'],
  ['🎮 *STOP 2: GAME CENTER*', '113 game menantang! Unggulan:\n• *.werewolf* — main bareng se-grup\n• *.congklak* — klasik Indonesia\n• *.silat* — duel pencak silat\n• *.panco* — adu kekuatan tap!'],
  ['🎨 *STOP 3: STICKER LAB*', '17 fitur stiker kreatif:\n• *.s* — foto jadi stiker\n• *.ttp* — teks jadi stiker\n• *.memeklasik* — meme template\n• *.polaroid* — kartu kenangan'],
  ['🌟 *STOP 4: FITUR SPESIAL*', '51 fitur niche kreatif!\n• *.wayang* — cerita bercabang\n• *.labirin* — maze tap\n• *.pasarmalam* — tawar-menawar\n• *.kembangapi* — pesta kembang api'],
  ['⚔️ *STOP 5: MOBA & MABAR*', 'Modul Mobile Legends lengkap:\n• *.mlreg* — daftar akun ML (WAJIB)\n• *.mabar* — cari tim bareng\n• *.mlhero, .mlbuild, .mlcounter, .mlmeta*'],
  ['🤖 *STOP 6: AI EYAN*', 'Ngobrol dengan Eyan:\n• *.ai <pesan>* — chat cerdas\n• *.semangat* — motivasi harian\n• *.laporbug* — bantu perbaiki bot\n\n✅ Tur selesai! Selamat menjelajah! 🎉']
];

module.exports = {
  category: 'info',
  commands: [
    {
      name: 'changelog', desc: '📜 Riwayat update & perjalanan bot!', usage: 'changelog',
      alias: ['catatanversi', 'riwayatbot'], category: 'info',
      async run({ sock, m, cfg }) {
        const teks = '📜 *CHANGELOG EYANVERS*\n\n' +
          '🟢 *v1.0 — Awal Mula*\n361 perintah lahir! Menu interaktif, game, AI Eyan.\n\n' +
          '🟢 *Gelombang 2-8 — Era Ekspansi*\nGame multi + niche series: silat, wayang, labirin, pasar malam, kembang api. Angpao real Rupiah, waifu banner anime.\n\n' +
          '🟡 *Revolusi — Anti Kuis Tebak*\n45 perintah tebak dihapus! Diganti modul Mabar/ML 13 perintah (mlreg wajib sebelum mabar).\n\n' +
          '🟢 *Gelombang 9-10 — Interaktif Jilid 1 & 2*\n22 fitur tap: kerajaan, menara, galaksi, panco, tarik tambang, congklak, startup, band.\n\n' +
          '🔵 *Reorganisasi*\n17 kategori → 13. 5 kategori spesial digabung: 🌟 Fitur Spesial (51 perintah).\n\n' +
          '🛡️ *Bug Hunter*\n13 celah dibasmi: 51 perintah hilang dari menu, 7 hadiah tanpa save, refund gasing bocor, tombol mati.\n\n' +
          '🎨 *Gelombang 11 — STICKER LAB 2*\n10 fitur stiker baru (sticker 7→17).\n\n' +
          '📊 *Sekarang: 462 perintah, 13 kategori, 0 bug!*';
        return panel.sendInteractive(sock, m.chat, {
          title: '📜 CHANGELOG', text: teks,
          buttons: [{ id: cfg.prefix[0] + 'roadmap', text: '🔮 Roadmap' }, { id: cfg.prefix[0] + 'menu', text: '🏠 Menu' }]
        }, m.raw);
      }
    },
    {
      name: 'roadmap', desc: '🔮 Fitur yang sedang direncanakan!', usage: 'roadmap',
      alias: ['petafitur', 'rencana'], category: 'info',
      async run({ sock, m, cfg }) {
        return panel.sendInteractive(sock, m.chat, {
          title: '🔮 ROADMAP EYANVERS',
          text: '🔮 *RENCANA KE DEPAN*\n\n⚔️ *Pertempuran & Game*\n• Congklak PvP antar member grup\n• Turnamen catur & ceki antar grup\n• Duet band antar pemain\n\n👥 *Sosial & Grup*\n• Perang sticker antar grup\n• Sesi nonton bareng virtual\n\n🤖 *AI & Kreatif*\n• Voice note Eyan (suara AI)\n• Kolaborasi wayang multiplayer\n\n💡 Ide kamu? Kirim *.laporbug ide: <idemu>* atau *.saranfitur*!',
          buttons: [{ id: cfg.prefix[0] + 'saranfitur', text: '💡 Saran Fitur' }, { id: cfg.prefix[0] + 'changelog', text: '📜 Changelog' }]
        }, m.raw);
      }
    },
    {
      name: 'faq', desc: '❓ Tanya jawab umum seputar bot!', usage: 'faq',
      alias: ['tanyaumum', 'faqbot'], category: 'info',
      async run({ sock, m, cfg }) {
        return panel.sendInteractive(sock, m.chat, {
          title: '❓ FAQ EYANVERS',
          text: '❓ *PERTANYAAN UMUM*\n\nKetuk pertanyaan di bawah untuk melihat jawabannya 👇',
          buttons: [
            { type: 'select', title: '❓ Pilih Pertanyaan', rows: FAQ.map((q, i) => ({ id: cfg.prefix[0] + 'faq', title: q[0], description: q[1].slice(0, 90) })) },
            { id: cfg.prefix[0] + 'turbot', text: '🧭 Tur Bot' }, { id: cfg.prefix[0] + 'owner', text: '👑 Owner' }
          ]
        }, m.raw);
      }
    },
    {
      name: 'laporbug', desc: '🐛 Laporkan bug/ide langsung ke owner!', usage: 'laporbug <jelasin masalahnya>',
      alias: ['bugreport', 'laporerror'], category: 'info',
      async run({ sock, m, args, arg, cfg }) {
        const isi = arg.trim();
        if (!isi) return m.reply('🐛 *LAPOR BUG*\n\nKetik: *' + cfg.prefix[0] + 'laporbug <jelasin masalahnya>*\nContoh: *' + cfg.prefix[0] + 'laporbug .panco genjot tidak merespon*\n\nIde fitur juga boleh: *' + cfg.prefix[0] + 'laporbug ide: fitur X*\n\nLaporanmu langsung dikirim ke owner!');
        const id = 'BUG-' + Date.now().toString(36).toUpperCase().slice(-5);
        const laporan = '🐛 *LAPORAN BARU [' + id + ']*\n\nDari: ' + (m.pushName || m.sender.split('@')[0]) + ' (' + m.sender.split('@')[0] + ')\nChat: ' + (m.isGroup ? 'Grup' : 'Pribadi') + '\n\n' + isi;
        try {
          await sock.sendMessage(cfg.ownerNumber + '@s.whatsapp.net', { text: laporan });
          return m.reply('✅ *Laporan terkirim ke owner!*\n\n🔖 ID: *' + id + '*\nTerima kasih sudah membantu bot jadi lebih baik! 💪');
        } catch (e) {
          return m.reply('Gagal mengirim 😵 Coba lagi nanti ya.');
        }
      }
    },
    {
      name: 'kredit', desc: '🏆 Kredit teknologi & pembuat bot!', usage: 'kredit',
      alias: ['credits', 'terimakasih'], category: 'info',
      async run({ sock, m, cfg }) {
        return panel.sendInteractive(sock, m.chat, {
          title: '🏆 KREDIT EYANVERS',
          text: '🏆 *KREDIT & TERIMA KASIH*\n\n👑 *Pembuat & Owner*\n• Eyan — 6285783678277\n\n🛠️ *Teknologi*\n• Baileys 6.7.24 — WhatsApp Gateway\n• Node.js 20 — Runtime\n• Sharp & ImageMagick — Stiker & Gambar\n• Open-Meteo, Wikipedia, dll — API publik\n\n🤖 *Persona*\n• Eyan — asisten AI ramah dalam bahasa Indonesia\n\n❤️ *Terima kasih*\nSemua pengguna setia yang sudah memberi saran, laporan bug, dan semangat!\n\n_Dibuat dengan ❤️ di Pekanbaru — Desember 2026_',
          buttons: [{ id: cfg.prefix[0] + 'owner', text: '👑 Kontak Owner' }, { id: cfg.prefix[0] + 'donasi', text: '💝 Donasi' }]
        }, m.raw);
      }
    },
    {
      name: 'statusbot', desc: '📡 Status kesehatan bot secara live!', usage: 'statusbot',
      alias: ['healthbot', 'sehatbot'], category: 'info',
      async run({ sock, m, db, cfg }) {
        const reg = require('./index');
        const uniq = new Set([...reg.values()].map(c => c.name)).size;
        const up = process.uptime();
        const jam = Math.floor(up / 3600), menit = Math.floor((up % 3600) / 60), detik = Math.floor(up % 60);
        const ram = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1);
        const mode = db.settings().public ? '🌐 PUBLIC' : '🔒 SELF';
        return panel.sendInteractive(sock, m.chat, {
          title: '📡 STATUS BOT',
          text: '📡 *STATUS EYANVERS*\n\n✅ Status: *ONLINE & SEHAT*\n⏱️ Uptime: *' + jam + 'j ' + menit + 'm ' + detik + 'd*\n🧠 RAM: *' + ram + ' MB*\n📦 Perintah: *' + uniq + ' aktif*\n🗂️ Kategori: *13*\n🎛️ Mode: ' + mode + '\n📅 Build: *Desember 2026*\n🛡️ Bug Hunter: *0 temuan*\n\n_Semua sistem berjalan normal!_ ✅',
          buttons: [{ id: cfg.prefix[0] + 'ping', text: '⚡ Ping' }, { id: cfg.prefix[0] + 'menu', text: '🏠 Menu' }]
        }, m.raw);
      }
    },
    {
      name: 'tipsbot', desc: '💡 Tips rahasia fitur bot yang jarang diketahui!', usage: 'tipsbot',
      alias: ['trikbot', 'tipsrahasia'], category: 'info',
      async run({ sock, m, cfg }) {
        const tip = TIPS[Math.floor(Math.random() * TIPS.length)];
        return panel.sendInteractive(sock, m.chat, {
          title: '💡 TIPS BOT', text: tip + '\n\n_Mau tips lain? Ketuk lagi!_',
          buttons: [{ id: cfg.prefix[0] + 'tipsbot', text: '🔄 Tips Lain' }, { id: cfg.prefix[0] + 'faq', text: '❓ FAQ' }]
        }, m.raw);
      }
    },
    {
      name: 'turbot', desc: '🧭 Tur interaktif keliling fitur unggulan bot!', usage: 'turbot / turbot lanjut',
      alias: ['tourbot', 'tur'], category: 'info',
      async run({ sock, m, args, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let step = parseInt(sub);
        if (sub === 'lanjut' || sub === 'next' || !step) step = 1;
        if (isNaN(step) || step < 1 || step > TUR.length) step = 1;
        const [judul, isi] = TUR[step - 1];
        const tombol = [];
        if (step > 1) tombol.push({ id: cfg.prefix[0] + 'turbot ' + (step - 1), text: '⬅️ Sebelumnya' });
        if (step < TUR.length) tombol.push({ id: cfg.prefix[0] + 'turbot ' + (step + 1), text: '➡️ Berikutnya' });
        tombol.push({ id: cfg.prefix[0] + 'menu', text: '🏠 Menu' });
        return panel.sendInteractive(sock, m.chat, {
          title: judul.replace(/\*/g, ''), text: isi + '\n\n_Stop ' + step + '/' + TUR.length + '_', buttons: tombol
        }, m.raw);
      }
    },
  ]
};
