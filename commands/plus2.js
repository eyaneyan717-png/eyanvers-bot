'use strict';
/* ============================================================
   ➕ EYANVERS PLUS 2 — 11 fitur pelengkap gelombang lanjutan
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');
const db = require('../lib/database');
const ai = require('../lib/ai');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

const commands = {
    /* ===== AI ===== */
    lirikmaker: {
      name: 'lirikmaker', desc: '🎵 Lirik Maker — buatkan lirik lagu dari tema pilihanmu!', usage: 'lirikmaker <tema> contoh: lirikmaker rindu di kota besar',
      category: 'ai',
      alias: ['buatlagu', 'lirikai'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Apa tema lagumu? Contoh: *${cfg.prefix[0]}lirikmaker semangat pagi untuk anak rantau*`);
        await m.reply('🎵 *Sedang merangkai lirik...*');
        const lirik = await ai.chatAI(arg, { system: 'Kamu adalah penulis lagu Indonesia profesional. Buatkan lirik lagu berdasarkan tema: 1 bait pembuka, 1 refrain, 2 bait, dan refrain penutup. Bahasa Indonesia puitis, mudah dinyanyikan, penuh perasaan. Beri juga saran judul lagu.' });
        await panel.sendInteractive(sock, m.chat, {
          title: '🎵 LIRIK BARU UNTUKMU',
          text: lirik.slice(0, 1500),
          buttons: [
            { id: `${cfg.prefix[0]}lirikmaker ${arg}`, text: '🔄 Buat Lagi' },
            { id: `${cfg.prefix[0]}puisi`, text: '📜 Puisi' }
          ]
        }, m.raw);
      }
    },

    idebisnis: {
      name: 'idebisnis', desc: '💼 Ide Bisnis — inspirasi usaha dari modalmu!', usage: 'idebisnis <modal> contoh: idebisnis 500 ribu',
      category: 'ai',
      alias: ['bisnisku', 'ideusaha'],
      async run({ sock, m, arg }) {
        if (!arg) return m.reply(`Sebutkan modalmu! Contoh: *${cfg.prefix[0]}idebisnis 1 juta, suka memasak*`);
        await m.reply('💼 *Konsultan bisnis sedang berpikir...*');
        const ide = await ai.chatAI(arg, { system: 'Kamu adalah konsultan bisnis UMKM Indonesia yang realistis. Berikan 3 ide bisnis sesuai modal dan minat pengguna. Untuk tiap ide: nama usaha, langkah pertama, estimasi untung bulanan, dan tips anti gagal. Gunakan bahasa praktis dan memotivasi.' });
        await panel.sendInteractive(sock, m.chat, {
          title: '💼 IDE BISNIS UNTUKMU',
          text: ide.slice(0, 1500),
          buttons: [
            { id: `${cfg.prefix[0]}idebisnis ${arg}`, text: '🔄 Ide Lain' },
            { id: `${cfg.prefix[0]}kerja`, text: '💼 Kerja' }
          ]
        }, m.raw);
      }
    },

    /* ===== TOOLS ===== */
    cv: {
      name: 'cv', desc: '📄 CV Generator — buat draft CV profesional dalam hitungan detik!', usage: 'cv <nama> | <posisi> | <skill1, skill2>',
      category: 'tools',
      alias: ['biodata', 'buatcv'],
      async run({ sock, m, args, arg }) {
        const bagian = arg ? arg.split('|').map(x => x.trim()) : [];
        if (bagian.length < 2) {
          return panel.sendInteractive(sock, m.chat, {
            title: '📄 CV GENERATOR',
            text: `Buat draft CV profesional!\n\nContoh: *${cfg.prefix[0]}cv Budi Santoso | Admin Produksi | Excel, Komunikasi, Leadership*`,
            buttons: [{ id: `${cfg.prefix[0]}cv Budi Santoso | Admin | Komunikasi, Excel, Disiplin`, text: '📄 Contoh CV' }]
          }, m.raw);
        }
        const [nama, posisi, skill] = bagian;
        return panel.sendInteractive(sock, m.chat, {
          title: `📄 CV: ${nama.toUpperCase()}`,
          text: `*CURRICULUM VITAE*\n━━━━━━━━━━━━━━━\n👤 *${nama}*\n🎯 Posisi dilamar: *${posisi}*\n📍 Indonesia\n\n*PROFIL SINGKAT*\nProfesional muda berdedikasi dengan pengalaman di bidang ${posisi.toLowerCase()}. Terbiasa bekerja dalam tim, target-oriented, dan cepat beradaptasi.\n\n*KEAHLIAN*\n${(skill || 'Komunikasi, Kerja Tim, Disiplin').split(',').map(s => '• ' + s.trim()).join('\n')}\n\n*PENDIDIKAN*\n• S1 / SMA (sesuaikan)\n\n*PENGALAMAN*\n• (isi pengalaman kerja/organisasi)\n\n_Poles lagi sesuai kebutuhanmu!_ ✨`,
          buttons: [
            { id: `${cfg.prefix[0]}cv ${nama} | ${posisi} | ${skill || ''}`, text: '🔄 Susun Ulang' },
            { id: `${cfg.prefix[0]}idebisnis`, text: '💼 Ide Bisnis' }
          ]
        }, m.raw);
      }
    },

    kwitansi: {
      name: 'kwitansi', desc: '🧾 Kwitansi Digital — buat tanda terima pembayaran resmi!', usage: 'kwitansi <nama barang> | <nominal>',
      category: 'tools',
      alias: ['kwitansiku', 'tandaterima'],
      async run({ sock, m, args, arg }) {
        const bagian = arg ? arg.split('|').map(x => x.trim()) : [];
        if (bagian.length < 2) return m.reply(`Format: *${cfg.prefix[0]}kwitansi Sewa Lapak | 500000*\n\n🧾 Kwitansi jadi dalam sekejap!`);
        const [item, nominalRaw] = bagian;
        const nominal = parseInt(nominalRaw.replace(/\D/g, ''), 10) || 0;
        const no = 'KW-' + Date.now().toString().slice(-8);
        const tgl = new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
        return panel.sendInteractive(sock, m.chat, {
          title: '🧾 KWITANSI PEMBAYARAN',
          text: `\`\`\`\n        KWITANSI\n      No. ${no}\n━━━━━━━━━━━━━━━━━━\nTelah diterima dari:\n  ${m.pushName || '........................'}\n\nUang sejumlah:\n  Rp ${nominal.toLocaleString('id-ID')}\n\nUntuk pembayaran:\n  ${item}\n\nTanggal: ${tgl}\n\n        [ LUNAS ]\n━━━━━━━━━━━━━━━━━━\n     Tanda tangan,\n\n\n   (.....................)\n\`\`\`\n\n_Kwitansi digital — sah untuk catatan pribadi._`,
          buttons: [
            { id: `${cfg.prefix[0]}kwitansi ${item} | ${nominal}`, text: '🔄 Buat Lagi' },
            { id: `${cfg.prefix[0]}splitbill`, text: '🧾 Split Bill' }
          ]
        }, m.raw);
      }
    },

    crypto: {
      name: 'crypto', desc: '₿ Harga Crypto — harga aset kripto real-time!', usage: 'crypto / crypto <nama> contoh: crypto bitcoin',
      category: 'tools',
      alias: ['cryptoku', 'hargacrypto'],
      async run({ sock, m, args }) {
        const coin = (args[0] || '').toLowerCase();
        const daftar = coin || 'bitcoin,ethereum,solana,dogecoin';
        try {
          const r = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(daftar)}&vs_currencies=idr&include_24hr_change=true`);
          const j = await r.json();
          const rows = Object.entries(j).map(([k, v]) => {
            const harga = v.idr ? v.idr.toLocaleString('id-ID') : '?';
            const ubah = v.idr_24h_change ? v.idr_24h_change.toFixed(2) : '0';
            return `*${k.toUpperCase()}*: Rp ${harga} (${parseFloat(ubah) >= 0 ? '📈' : '📉'} ${ubah}%)`;
          });
          if (!rows.length) throw new Error('empty');
          return panel.sendInteractive(sock, m.chat, {
            title: '₿ HARGA CRYPTO (real-time)',
            text: rows.join('\n') + '\n\n_Sumber: CoinGecko • bukan nasihat investasi!_',
            buttons: [
              { id: `${cfg.prefix[0]}crypto`, text: '🔄 Refresh' },
              { id: `${cfg.prefix[0]}investasi`, text: '📈 Investasi' }
            ]
          }, m.raw);
        } catch {
          return panel.sendInteractive(sock, m.chat, {
            title: '₿ HARGA CRYPTO',
            text: '⚠️ Gagal mengambil harga (API sibuk / butuh internet). Coba lagi nanti!\n\nKoin populer: bitcoin, ethereum, solana, dogecoin',
            buttons: [{ id: `${cfg.prefix[0]}crypto`, text: '🔄 Coba Lagi' }]
          }, m.raw);
        }
      }
    },

    hitungpajak: {
      name: 'hitungpajak', desc: '🧮 Hitung PPh21 — estimasi pajak penghasilan tahunan Indonesia!', usage: 'hitungpajak <penghasilan tahunan> contoh: hitungpajak 120000000',
      category: 'tools',
      alias: ['pajakku', 'pajakpenghasilan'],
      async run({ sock, m, args }) {
        const penghasilan = parseInt((args[0] || '').replace(/\D/g, ''), 10);
        if (!Number.isFinite(penghasilan) || penghasilan < 0) return m.reply(`Masukkan penghasilan tahunan!\nContoh: *${cfg.prefix[0]}hitungpajak 120000000*`);
        const PTKP = 54000000;
        const pkp = Math.max(0, penghasilan - PTKP);
        const BRACKETS = [[60000000, 0.05], [190000000, 0.15], [250000000, 0.25], [4500000000, 0.30], [Infinity, 0.35]];
        let sisa = pkp, pajak = 0, detail = [];
        for (const [batas, tarif] of BRACKETS) {
          if (sisa <= 0) break;
          const kena = Math.min(sisa, batas);
          pajak += kena * tarif;
          if (kena > 0) detail.push(`${(tarif * 100).toFixed(0)}% × Rp ${kena.toLocaleString('id-ID')}`);
          sisa -= kena;
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🧮 ESTIMASI PPh21 TAHUNAN',
          text: `💰 Penghasilan: *Rp ${penghasilan.toLocaleString('id-ID')}*\n🔻 PTKP: *Rp ${PTKP.toLocaleString('id-ID')}* (TK/0)\n📊 PKP: *Rp ${pkp.toLocaleString('id-ID')}*\n\n*Lapisan tarif:*\n${detail.join('\n') || '-'}\n\n🧾 *Estimasi pajak: Rp ${Math.round(pajak).toLocaleString('id-ID')}*\n📉 Efektif: *${penghasilan > 0 ? (pajak / penghasilan * 100).toFixed(1) : 0}%*\n\n_Estimasi PPh21 progresif — konsultasi ke pajak resmi untuk angka final._`,
          buttons: [
            { id: `${cfg.prefix[0]}hitungpajak ${penghasilan}`, text: '🔄 Hitung Ulang' },
            { id: `${cfg.prefix[0]}konversiuang 100 usd ke idr`, text: '💱 Kurs' }
          ]
        }, m.raw);
      }
    },

    /* ===== GAME ===== */
    puzzle8: {
      name: 'puzzle8', desc: '🧩 Puzzle Geser 8 — susun angka 1-8 lewat TAP!', usage: 'puzzle8 / puzzle8 up|down|left|right',
      category: 'game',
      alias: ['puzzle8ku', 'slidingpuzzle'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.puzzle8 = d.puzzle8 || {};
        let S = d.puzzle8[m.chat];
        const sub = (args[0] || '').toLowerCase();
        const render = () => `\`\`\`\n${S.g.map(r => r.map(v => v || '··').map(v => String(v).padStart(2)).join(' ')).join('\n')}\n\`\`\``;
        const solved = () => S.g.flat().join(',') === '1,2,3,4,5,6,7,8,0';
        if (sub === 'baru' || !S) {
          let g = [[1, 2, 3], [4, 5, 6], [7, 8, 0]];
          let er = 2, ec = 2, langkah = 0;
          for (let i = 0; i < 120; i++) {
            const gerak = pick([[0, 1], [0, -1], [1, 0], [-1, 0]]);
            const nr = er + gerak[0], nc = ec + gerak[1];
            if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3) {
              g[er][ec] = g[nr][nc];
              g[nr][nc] = 0;
              er = nr; ec = nc;
            }
          }
          S = { g, langkah: 0, done: false };
          d.puzzle8[m.chat] = S;
          database.save();
        } else if (['up', 'down', 'left', 'right'].includes(sub)) {
          if (S.done) return m.reply('Sudah selesai! Ketik *puzzle8 baru*');
          const arah = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] }[sub];
          let er = -1, ec = -1;
          for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) if (!S.g[r][c]) { er = r; ec = c; }
          const nr = er + arah[0], nc = ec + arah[1];
          if (nr < 0 || nr > 2 || nc < 0 || nc > 2) return m.reply('Tidak bisa digeser ke situ!');
          S.g[er][ec] = S.g[nr][nc];
          S.g[nr][nc] = 0;
          S.langkah++;
          if (solved()) {
            S.done = true;
            const u = database.user(m.sender);
            const bonus = Math.max(80, 250 - S.langkah);
            u.money += bonus;
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: `🧩 PUZZLE SELESAI! +$${bonus}`,
              text: `${render()}\n\nLangkah: *${S.langkah}* — makin sedikit makin besar bonusnya!`,
              buttons: [{ id: `${cfg.prefix[0]}puzzle8 baru`, text: '🔄 Main Lagi' }]
            }, m.raw);
          }
          database.save();
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🧩 PUZZLE GESER 8 (${S.langkah} langkah)`,
          text: render() + '\n\nSusun angka 1-8 berurutan! Geser ubin kosong (··) dengan TAP arah.',
          buttons: [
            { id: `${cfg.prefix[0]}puzzle8 up`, text: '⬆️' },
            { id: `${cfg.prefix[0]}puzzle8 left`, text: '⬅️' },
            { id: `${cfg.prefix[0]}puzzle8 right`, text: '➡️' },
            { id: `${cfg.prefix[0]}puzzle8 down`, text: '⬇️' },
            { id: `${cfg.prefix[0]}puzzle8 baru`, text: '🔄 Baru' }
          ]
        }, m.raw);
      }
    },

    /* ===== FUN & KONTEN ===== */
    buku: {
      name: 'buku', desc: '📚 Rekomendasi Buku — ide bacaan seru untukmu!', usage: 'buku',
      category: 'fun',
      alias: ['resensibuku', 'rekomendasibuku'],
      async run({ sock, m }) {
        const B = [
          ['📖 Bumi Manusia — Pramoedya Ananta Toer', 'Sastra Indonesia', 'Mahakarya tentang cinta, kolonialisme, dan perjuangan intelektual di awal abad ke-20. Wajib baca!'],
          ['🧠 Filosofi Teras — Henry Manampiring', 'Pengembangan Diri', 'Stoikisme modern dengan bahasa Indonesia yang renyah — obat overthinking paling manjur!'],
          ['💡 Atomic Habits — James Clear', 'Pengembangan Diri', 'Kebiasaan kecil, perubahan besar. Buku paling praktis untuk mengubah hidupmu.'],
          ['📕 Laskar Pelangi — Andrea Hirata', 'Sastra Indonesia', 'Perjuangan anak-anak Belitung menuntut ilmu. Mengharukan dan penuh semangat!'],
          ['💸 Rich Dad Poor Dad — Robert Kiyosaki', 'Keuangan', 'Cara pandang baru tentang uang dan investasi — mengubah mindset finansial jutaan orang.'],
          ['🌍 The Alchemist — Paulo Coelho', 'Fiksi Dunia', 'Perjalanan bocah penggembala mencari harta — dan menemukan makna hidup.'],
          ['🌟 Negeri 5 Menara — Ahmad Fuadi', 'Sastra Indonesia', '"Man Jadda Wajada" — siapa yang bersungguh-sungguh pasti berhasil!'],
          ['🧩 Seni Bersikap Bodo Amat — Mark Manson', 'Pengembangan Diri', 'Hidup itu pilihan — pilih apa yang layak kamu pedulikan.'],
          ['📚 Sang Pemimpi — Andrea Hirata', 'Sastra Indonesia', 'Sekuel Laskar Pelangi yang membara — mimpi tidak pernah dibatasi pulau!'],
          ['🦁 To Kill a Mockingbird — Harper Lee', 'Fiksi Dunia', 'Pelajaran tentang keadilan dan empati dari mata seorang anak.'],
          ['👻 Perahu Kertas — Dee Lestari', 'Sastra Indonesia', 'Dua jiwa kreatif yang berlayar menuju mimpinya — hangat dan menginspirasi.'],
          ['🧠 1984 — George Orwell', 'Fiksi Dunia', 'Dystopia klasik yang bikin kamu memandang dunia dengan cara baru.']
        ];
        const b = pick(B);
        return panel.sendInteractive(sock, m.chat, {
          title: b[0],
          text: `🏷️ Genre: *${b[1]}*\n\n${b[2]}\n\n_Selamat membaca!_ 📖`,
          buttons: [
            { id: `${cfg.prefix[0]}buku`, text: '📚 Buku Lain' },
            { id: `${cfg.prefix[0]}nonton`, text: '🎬 Film' },
            { id: `${cfg.prefix[0]}manga`, text: '📖 Manga' }
          ]
        }, m.raw);
      }
    },

    mantra: {
      name: 'mantra', desc: '🪄 Mantra Ajaib — mantra kocak penolak sial!', usage: 'mantra',
      category: 'fun',
      alias: ['mantraku', 'sihir'],
      async run({ sock, m }) {
        const M = [
          ['🪄 Mantra Anti Telat', "Niat ingsun ora telat, sing telat iku wektu! *KRAK!*"],
          ['🪄 Mantra Pengusir Tugas', "Tugas tugas sirna, deadline minggat! ...Eh, becanda. Kerjakan tugasmu! 😂"],
          ['🪄 Mantra Penebal Dompet', "Dompetku tebal, rezekiku lancar, hoki selalu datang tanpa dikira! 💰✨"],
          ['🪄 Mantra Anti Baper', "Kalbu tenang, hati lapang, baper minggat ke planet lain! 🪐"],
          ['🪄 Mantra Pemanggil Jodoh', "Jodoh jodoh datanglah, jangan main petak umpet terus! 💕"],
          ['🪄 Mantra Kebal Hujan Tanpa Jas', "Awan tunda dulu, aku belum sampai rumah! 🌧️"],
          ['🪄 Mantra Pemanggil WiFi', "Sinyal sinyal turunlah, kuota jangan habis sekarang! 📶"],
          ['🪄 Mantra Semangat Senin', "Senin bukan musuh, Senin adalah awal kemenangan! 💪🔥"],
          ['🪄 Mantra Pengubah Deadline', "Deadline jadi dateline... eh tetap saja. Semangat! 😆"],
          ['🪄 Mantra Kebal Rayuan Diskon', "Dompet aman, keranjang belanja kosong, niat belanja batal! 🛒"]
        ];
        const m0 = pick(M);
        return panel.sendInteractive(sock, m.chat, {
          title: m0[0],
          text: `*${m0[1]}*\n\n_Bacakan 3 kali sambil menahan tawa!_ 🪄`,
          buttons: [
            { id: `${cfg.prefix[0]}mantra`, text: '🪄 Mantra Lain' },
            { id: `${cfg.prefix[0]}kerangajaib`, text: '🐚 Kerang Ajaib' },
            { id: `${cfg.prefix[0]}jayus`, text: '😂 Jayus' }
          ]
        }, m.raw);
      }
    },




};

module.exports = { category: 'tools', commands };
