'use strict';
/* ============================================================
   💎 EYANVERS IDE NICHE KREATIF — 10 fitur unik anti-mainstream
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');
const db = require('../lib/database');
const reminder = require('../lib/reminder');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const tanggalStr = () => new Date().toISOString().slice(0, 10);

const AKROSTIK = {
  A: 'Angin berbisik namamu di setiap senja',
  B: 'Bintang malam ini menjadi saksi perasaanku',
  C: 'Cahaya matamu menerangi hari-hariku',
  D: 'Dan aku selalu merindukanmu',
  E: 'Esok akan lebih indah bersamamu',
  F: 'Fajar membawa kabar baik untukmu',
  G: 'Gemintang menuliskan kisah kita',
  H: 'Hati ini selalu untukmu',
  I: 'Indahnya dunia saat kamu tersenyum',
  J: 'Jalan kita akan selalu berjodoh',
  K: 'Kusimpan namamu di relung hati',
  L: 'Langit menjadi saksi bisu kita',
  M: 'Melodi hatiku bernada namamu',
  N: 'Namamu terukir indah di sanubariku',
  O: 'Ombak laut membisikkan rinduku',
  P: 'Pelangi hari ini hadir untukmu',
  Q: 'Qalam hatiku menulis namamu',
  R: 'Rinduku tak pernah padam untukmu',
  S: 'Senja dan kamu, dua hal favoritku',
  T: 'Takdir telah menuliskan kisah kita',
  U: 'Udara pagi membawa pesan rindu',
  V: 'Variasi warna hidupku karenamu',
  W: 'Waktu berhenti saat kamu tersenyum',
  X: 'X-tra bahagia selalu bersamamu',
  Y: 'Yang kumau hanyalah dirimu',
  Z: 'Zaman berubah, cintaku tetap sama'
};

const LEGENDA = [
  ['🌊 Nyai Roro Kidul', 'Pantai Selatan, Jawa', 'Ratu penguasa laut selatan yang legendaris. Konon ia menjaga kedamaian samudra dan sering muncul berbalut kebaya hijau di tepi pantai. Wisatawan dilarang mengenakan pakaian hijau di pantai selatan sebagai tanda hormat.'],
  ['🧱 Malin Kundang', 'Pantai Air Manis, Sumatera Barat', 'Anak durhaka yang dikutuk menjadi batu oleh ibunya setelah menyangkal asal-usulnya. Batu Malin Kundang masih bisa dilihat hingga hari ini di pantai — pengingat untuk tidak melupakan jasa orang tua.'],
  ['⛰️ Sangkuriang & Tangkuban Perahu', 'Bandung, Jawa Barat', 'Sangkuriang jatuh cinta pada Dayang Sumbi tanpa tahu itu ibunya. Ketika permintaan mustahilnya terpenuhi, ia menendang perahunya sendiri — perahu itu berubah menjadi Gunung Tangkuban Perahu.'],
  ['👸 Roro Jonggrang', 'Prambanan, Jawa Tengah', 'Putri cantik yang meminta 1000 candi dalam semalam untuk menghindari pernikahan. Ketika hampir berhasil, ia digagalkan dengan tipuan fajar — dan dikutuk menjadi arca ke-1000.'],
  ['💧 Danau Toba', 'Sumatera Utara', 'Seorang anak ikan ajaib yang dikutuk menjadi manusia berjanji merahasiakan asalnya. Janji itu dilanggar, dan banjir dahsyat melahap desa — menyisakan Danau Toba dengan Pulau Samosir di tengahnya.'],
  ['🎭 Leak (Leyak)', 'Bali', 'Praktik ilmu hitam legendaris Bali: makhluk yang bisa terbang memisahkan kepala dari tubuh. Konon para dukun Leak muncul di malam hari — masyarakat Bali memiliki ritual penolak yang sakral.'],
  ['👻 Kuntilanak', 'Nusantara', 'Hantu perempuan berambut panjang dengan tawa khas yang mendengung. Konon ia tinggal di pohon bambu besar dan muncul saat malam bulan purnama. Menghadap ke bawah katanya bisa menghindari tatapannya.'],
  ['🪙 Tuyul', 'Nusantara', 'Makhluk kecil berkepala plontos yang dipelihara untuk mencuri uang. Konon tuyul hanya bisa mengambil uang yang tidak dizakati — dan bisa dimanfaatkan orang jahat untuk pesugihan.'],
  ['🔫 Si Pitung', 'Betawi, Jakarta', 'Jagoan Betawi yang merampok orang kaya Belanda untuk dibagikan ke rakyat kecil. Ia licik dan kebal — sampai akhirnya tertangkap karena pengkhianatan. Kisahnya jadi legenda perlawanan Jakarta.'],
  ['🪨 Batu Menangis', 'Kalimantan Barat', 'Seorang gadis sombong yang menyangkal ibunya yang miskin. Ia menangis batu — air matanya menjadi batu yang menangis, pengingat abadi tentang kesombongan.'],
  ['🌸 Banyuwangi (Blambangan)', 'Jawa Timur', 'Asal nama Banyuwangi: "bau yang wangi". Kisah Dewi Kilisani yang difitnah suaminya — ketika kebenaran terungkap, ia menghilang meninggalkan aroma wangi di sepanjang sungai.'],
  ['🐟 Putri Duyung', 'Laut Nusantara', 'Peri laut yang konon muncul di purnama penuh di perairan Indonesia timur. Nelayan yang baik hati katanya pernah diberi mutiara ajaib oleh putri duyung sebagai tanda terima kasih.']
];

const KAMUS = [
  ['Ayem', 'Tenang, damai, tenteram', 'Setelah semua urusan selesai, hatinya kembali ayem.'],
  ['Guyub', 'Rukun, harmonis, hidup bersama dengan damai', 'Warga desa itu hidup sangat guyub — saling membantu tanpa diminta.'],
  ['Takzim', 'Penuh hormat dan penghormatan', 'Ia menyapa gurunya dengan sikap takzim.'],
  ['Tentrem', 'Damai, tenteram, tanpa kekhawatiran', 'Malam di kampung terasa begitu tentrem.'],
  ['Sumarah', 'Pasrah, ikhlas menerima ketentuan Tuhan', 'Setelah berusaha maksimal, ia bersikap sumarah.'],
  ['Sangu', 'Bekal (makanan/uang) untuk perjalanan', 'Ibu membekali sangu nasi untuk di jalan.'],
  ['Guyon', 'Bercanda, bersenda gurau', 'Mereka guyon sampai lupa waktu.'],
  ['Wibawa', 'Kewibawaan, kharisma yang disegani', 'Pidatonya penuh wibawa — semua orang terdiam.'],
  ['Grapyak', 'Ramah, murah senang, bersahabat', 'Penduduk lokal sangat grapyak pada wisatawan.'],
  ['Marem', 'Puas, tenang, terpenuhi rasanya', 'Makan sate sepuluh tusuk — marem.'],
  ['Sugih', 'Kaya, berlimpah harta', 'Ia sugih tapi tetap rendah hati.'],
  ['Laras', 'Selaras, serasi, seirama', 'Suara dan iramanya laras sempurna.']
];

const BERITA_TAHUN = ['2045', '2048', '2052', '2056', '2060', '2065', '2070', '2077'];
const BERITA_TEMPAT = ['Jakarta', 'Bandung', 'Surabaya', 'Medan', 'Makassar', 'Bali', 'Papua', 'Bekasi', 'Depok', 'Jogja', 'Cirebon', 'Pekanbaru'];
const BERITA_ISI = [
  'Warga Temukan Bakso Raksasa Sebesar Mobil di Tengah Jalan',
  'Robot Tukang Sate Mogok Kerja Massal, Menuntut Libur Sebulan',
  'Ojek Terbang Resmi Beroperasi, Tarif Naik 2 Kali Lipat Kalau Hujan',
  'Kucing Jalanan Terpilih Jadi Walikota, Program Pertama: Wajib Tidur 20 Jam',
  'Sinyal 10G Bikin HP Bisa Telepati, Kebutuhan Kuota Turun Drastis',
  'Hujan Turun dalam Bentuk Permen, Anak-anak Paling Bahagia',
  'Kecerdasan Buatan Menolak Jadi Presiden: "Saya Mau Libur Dulu"',
  'Gaji Naik 1000%, Tapi Harga Es Teh Naik 2000%',
  'Menara Eiffel Resmi Dipindah ke Cirebon Demi Pariwisata',
  'Jam Kerja Resmi Jadi 2 Jam Sehari, Produktivitas Naik 400%',
  'Dinosaurus Kembali dari Kepunahan tapi Herbivora dan Ramah Anak',
  'Nasi Padang Diakui UNESCO sebagai Warisan Kuliner Galaksi',
  'Malam Jadi Siang Selama Seminggu, Warga Bingung Jam Berapa Tidur',
  'Semua Sepeda Motor Bisa Ngobrol, Keluhannya Bikin Ngakak',
  'Uang Digital Diganti Sistem Tukar Jasa: "Aku Follow Kamu, Kamu Follow Aku"'
];

const commands = {
    museumpatahhati: {
      name: 'museumpatahhati', desc: '🏚️ Museum Patah Hati — galeri kisah cinta yang berakhir (anonim)!', usage: 'museumpatahhati / museumpatahhati titip <kisah>',
      alias: ['museum', 'kisahpatahhati'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.museumPH = d.museumPH || [
          { kisah: 'Aku menunggu 3 tahun, ternyata dia menunggu orang lain.', tgl: '2024-08-17', oleh: 'Anonim' },
          { kisah: 'Chat terakhirnya cuma "maaf". Sejak itu centang dua tidak pernah biru lagi.', tgl: '2025-01-01', oleh: 'Anonim' },
          { kisah: 'Kami berjanji ke Bandung bareng. Aku ke Bandung sendirian — dan itu justru perjalanan terbaikku.', tgl: '2025-06-30', oleh: 'Anonim' }
        ];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'titip' && arg.replace(/^titip\s*/i, '').length > 5) {
          const kisah = arg.replace(/^titip\s*/i, '');
          if (d.museumPH.length >= 60) d.museumPH.shift();
          d.museumPH.push({ kisah, tgl: tanggalStr(), oleh: 'Anonim' });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🏚️ KISAH TITIPAN DITERIMA',
            text: `Kisahmu telah menjadi salah satu pameran di Museum Patah Hati.\n\n"${kisah}"\n\n_Terima kasih sudah berbagi. Semoga lekas pulih hatinya._ 🤍`,
            buttons: [
              { id: `${cfg.prefix[0]}museumpatahhati`, text: '🏚️ Kunjungi Pameran' },
              { id: `${cfg.prefix[0]}afirmasi`, text: '✨ Afirmasi' }
            ]
          }, m.raw);
        }
        const k = pick(d.museumPH);
        return panel.sendInteractive(sock, m.chat, {
          title: `🏚️ MUSEUM PATAH HATI (Pameran #${d.museumPH.indexOf(k) + 1})`,
          text: `*"${k.kisah}"*\n\n📅 Dititipkan: ${k.tgl} • ${k.oleh}\n\n_Total koleksi: ${d.museumPH.length} kisah_ 🤍`,
          buttons: [
            { id: `${cfg.prefix[0]}museumpatahhati`, text: '➡️ Pameran Berikutnya' },
            { id: `${cfg.prefix[0]}museumpatahhati titip `, text: '📝 Titip Kisahmu' },
            { id: `${cfg.prefix[0]}renungan`, text: '🌙 Renungan' }
          ]
        }, m.raw);
      }
    },

    suratmasadepan: {
      name: 'suratmasadepan', desc: '✉️ Surat untuk Masa Depan — tulis surat, terima kembali via DM nanti!', usage: 'suratmasadepan <hari 1-365> <isi surat>',
      alias: ['suratwaktu', 'letterfuture'],
      async run({ sock, m, args, arg, db: database }) {
        const hari = parseInt(args[0], 10);
        const isi = args.slice(1).join(' ');
        if (!Number.isFinite(hari) || hari < 1 || hari > 365 || !isi) {
          return panel.sendInteractive(sock, m.chat, {
            title: '✉️ SURAT UNTUK MASA DEPAN',
            text: `Tulis surat untuk dirimu di masa depan! Bot akan *mengirimnya kembali ke DM-mu* setelah waktu yang kamu tentukan.\n\nContoh: *${cfg.prefix[0]}suratmasadepan 30 Semoga sebulan lagi aku sudah lebih kuat!*\n\nMin 1 hari, maksimal 365 hari. 🕰️`,
            buttons: [
              { id: `${cfg.prefix[0]}suratmasadepan 7 Aku ingin seminggu lagi sudah move on.`, text: '📅 7 Hari Lagi' },
              { id: `${cfg.prefix[0]}suratmasadepan 30 Semoga sebulan lagi aku lebih baik!`, text: '🗓️ 30 Hari Lagi' }
            ]
          }, m.raw);
        }
        const u = database.user(m.sender);
        u.suratKirim = u.suratKirim || [];
        if (u.suratKirim.length >= 10) return m.reply('Maksimal 10 surat tertunda! Tunggu suratmu tiba dulu. ✉️');
        reminder.add(sock, {
          chat: m.sender,
          text: `✉️ *SURAT DARI MASA LALU TIBA!*\n\n_Dikirim ${hari} hari lalu..._\n\n"${isi}"\n\n— Dirimu yang dulu 🤍`,
          at: Date.now() + hari * 86400000,
          setBy: m.sender
        });
        u.suratKirim.push({ isi: isi.slice(0, 100), hari, tgl: tanggalStr() });
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: '✉️ SURAT TERKIRIM KE MASA DEPAN!',
          text: `Suratmu akan tiba di *DM* dalam *${hari} hari*!\n\n*"${isi.slice(0, 100)}${isi.length > 100 ? '...' : ''}"*\n\n_Jangan lupa isi harimu dengan hal baik — suratmu pasti senang membacanya._ 🕰️`,
          buttons: [
            { id: `${cfg.prefix[0]}suratmasadepan 90 Surat tiga bulan untukku yang lebih hebat!`, text: '📮 Kirim Surat Lagi' },
            { id: `${cfg.prefix[0]}kapsulwaktu`, text: '🕰️ Time Capsule' }
          ]
        }, m.raw);
      }
    },

    kapsulwaktu: {
      name: 'kapsulwaktu', desc: '🕰️ Time Capsule Grup — kumpulkan pesan, buka di tanggal spesial!', usage: 'kapsulwaktu / kapsulwaktu isi <pesan> / kapsulwaktu tutup <dd-mm-yyyy>',
      alias: ['timecapsule', 'kapsul'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.kapsul = d.kapsul || {};
        const K = d.kapsul[m.chat] || { pesan: [], buka: null, terkunci: false };
        d.kapsul[m.chat] = K;
        const sub = (args[0] || '').toLowerCase();
        if (K.terkunci) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🕰️ KAPSUL TERKUNCI',
            text: `Kapsul waktu grup ini terkunci sampai *${K.buka}*!\n\n📦 Berisi *${K.pesan.length}* pesan misterius...\n\n_Isi kapsul akan otomatis terbuka di tanggal itu!_`,
            buttons: [{ id: `${cfg.prefix[0]}kapsulwaktu`, text: '🔄 Cek Status' }]
          }, m.raw);
        }
        if (sub === 'isi' && arg.replace(/^isi\s*/i, '')) {
          if (K.pesan.length >= 30) return m.reply('Kapsul penuh (maks 30 pesan)! Tutup dulu kapsulnya.');
          K.pesan.push({ dari: m.pushName || 'Anonim', pesan: arg.replace(/^isi\s*/i, ''), tgl: tanggalStr() });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🕰️ PESAN MASUK KAPSUL (${K.pesan.length}/30)`,
            text: `Pesanmu tersimpan dalam kapsul waktu! 📦\n\n_Ajak member lain ikut mengisi — makin ramai makin seru saat dibuka!_`,
            buttons: [
              { id: `${cfg.prefix[0]}kapsulwaktu isi `, text: '📝 Isi Pesan' },
              { id: `${cfg.prefix[0]}kapsulwaktu tutup 31-12-2026`, text: '🔒 Tutup 31 Des 2026' }
            ]
          }, m.raw);
        }
        if (sub === 'tutup' && args[1]) {
          const mt = args[1].match(/(\d{1,2})-(\d{1,2})-(\d{4})/);
          if (!mt) return m.reply('Format tanggal: *dd-mm-yyyy*\nContoh: *kapsulwaktu tutup 31-12-2026*');
          const tglBuka = Date.UTC(+mt[3], +mt[2] - 1, +mt[1]);
          if (tglBuka <= Date.now()) return m.reply('Tanggal buka harus di masa depan!');
          if (!K.pesan.length) return m.reply('Kapsul masih kosong! Isi dulu: *kapsulwaktu isi <pesan>*');
          K.terkunci = true;
          K.buka = `${mt[1]}-${mt[2]}-${mt[3]}`;
          database.save();
          const isiKapsul = K.pesan.map((p, i) => `${i + 1}. ${p.dari}: "${p.pesan}"`).join('\n');
          reminder.add(sock, {
            chat: m.chat,
            text: `🕰️ *KAPSUL WAKTU TERBUKA!*\n\n📦 Isi kapsul yang dititipkan ${K.pesan.length} pesan:\n\n${isiKapsul}\n\n— Dari masa lalu, untuk kalian semua 🤍`,
            at: tglBuka,
            setBy: m.sender
          });
          return panel.sendInteractive(sock, m.chat, {
            title: `🕰️ KAPSUL TERKUNCI!`,
            text: `Kapsul berisi *${K.pesan.length} pesan* akan terbuka otomatis di grup ini pada *${K.buka}*!\n\n_Sampai jumpa di masa depan..._ 📦✨`,
            buttons: [{ id: `${cfg.prefix[0]}kapsulwaktu`, text: '🔄 Status Kapsul' }]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🕰️ KAPSUL WAKTU GRUP (${K.pesan.length}/30 pesan)`,
          text: `Simpan pesan untuk masa depan grup! Saat tanggal tiba, kapsul *terbuka otomatis* dan semua pesan terungkap! 📦\n\n1️⃣ Isi pesan: *kapsulwaktu isi <pesan>*\n2️⃣ Tutup: *kapsulwaktu tutup 31-12-2026*`,
          buttons: [
            { id: `${cfg.prefix[0]}kapsulwaktu isi `, text: '📝 Isi Pesan' },
            { id: `${cfg.prefix[0]}kapsulwaktu tutup 31-12-2026`, text: '🔒 Tutup 31 Des 2026' },
            { id: `${cfg.prefix[0]}suratmasadepan`, text: '✉️ Surat Masa Depan' }
          ]
        }, m.raw);
      }
    },

    legenda: {
      name: 'legenda', desc: '🗺️ Legenda Nusantara — cerita rakyat & misteri dari seluruh Indonesia!', usage: 'legenda / legenda <nama>',
      alias: ['folknusantara', 'ceritarakyat'],
      async run({ sock, m, args, db: database }) {
        const cari = (args.join(' ') || '').toLowerCase();
        const l = cari ? LEGENDA.find(x => x[0].toLowerCase().includes(cari) || x[1].toLowerCase().includes(cari)) : pick(LEGENDA);
        if (!l) return m.reply('Legenda tidak ditemukan. Pilih dari daftar menu!');
        return panel.sendInteractive(sock, m.chat, {
          title: `🗺️ LEGENDA: ${l[0]}`,
          text: `📍 *${l[1]}*\n\n${l[2]}\n\n_Cerita rakyat turun-temurun — warisan budaya Nusantara._ 🇮🇩`,
          buttons: [
            { id: `${cfg.prefix[0]}legenda`, text: '➡️ Legenda Lain' },
            { id: `${cfg.prefix[0]}horror`, text: '👻 Cerita Horor' },
            {
              type: 'select', title: '🗺️ Pilih Legenda',
              rows: LEGENDA.map(x => ({ id: `${cfg.prefix[0]}legenda ${x[0].replace(/[^\w\s]/g, '').split(' ')[1] || x[0].split(' ')[1] || ''}`, title: x[0], description: x[1] }))
            }
          ]
        }, m.raw);
      }
    },

    akrostik: {
      name: 'akrostik', desc: '📜 Puisi Akrostik — baris puisi dari huruf pertama namamu!', usage: 'akrostik <nama>',
      alias: ['puisiakrostik', 'namaakrostik'],
      async run({ sock, m, args }) {
        const nama = (args.join(' ') || m.pushName || 'KAMU').toUpperCase().replace(/[^A-Z]/g, '');
        if (!nama) return m.reply(`Contoh: *${cfg.prefix[0]}akrostik EYAN*`);
        const baris = nama.split('').map(h => AKROSTIK[h] || `${h}... kata itu hanya untukmu`);
        return panel.sendInteractive(sock, m.chat, {
          title: `📜 AKROSTIK: ${nama}`,
          text: `*Puisi khusus untuk ${nama}:*\n\n${baris.join('\n')}\n\n_Huruf pertama setiap baris membentuk namamu._ ✨`,
          buttons: [
            { id: `${cfg.prefix[0]}akrostik ${nama}`, text: '🔄 Buat Ulang' },
            { id: `${cfg.prefix[0]}puisi`, text: '📜 Puisi Lain' },
            { id: `${cfg.prefix[0]}gombal`, text: '💕 Gombalan' }
          ]
        }, m.raw);
      }
    },

    beritamasa: {
      name: 'beritamasa', desc: '📰 Berita dari Masa Depan — headline absurd tahun 2045+!', usage: 'beritamasa',
      alias: ['beritafuture', 'beritaaneh'],
      async run({ sock, m }) {
        const t = pick(BERITA_TAHUN);
        const tmp = pick(BERITA_TEMPAT);
        return panel.sendInteractive(sock, m.chat, {
          title: `📰 BERITA ${t}`,
          text: `*BREAKING NEWS — ${tmp}*\n\n🗞️ *${pick(BERITA_ISI)}*\n\n📡 _Dilaporkan langsung dari masa depan oleh wartawan waktu._ 🤖`,
          buttons: [
            { id: `${cfg.prefix[0]}beritamasa`, text: '📰 Berita Lain' },
            { id: `${cfg.prefix[0]}meme`, text: '😂 Meme' },
            { id: `${cfg.prefix[0]}jayus`, text: '😂 Lelucon' }
          ]
        }, m.raw);
      }
    },

    janji: {
      name: 'janji', desc: '🤝 Janji Digital — kontrak dua orang, dicek otomatis oleh bot!', usage: 'janji @user <hari> <isi janji>',
      alias: ['janjidigital', 'kontrak'],
      async run({ sock, m, args, arg, db: database }) {
        const men = m.mentions && (m.mentions || [])[0];
        const hari = parseInt(args.find(a => /^\d+$/.test(a)), 10);
        const isi = arg.replace(/@\d+/g, '').replace(/\b\d+\b/, '').trim();
        if (!men || !Number.isFinite(hari) || hari < 1 || hari > 365 || !isi) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🤝 JANJI DIGITAL',
            text: `Buat janji resmi dengan temanmu! Bot akan *mengingatkan kalian berdua* di tanggal yang ditentukan.\n\nContoh: *${cfg.prefix[0]}janji @teman 7 Aku janji tidak telat lagi!*\n\n_Melanggar janji = kena semprot bot! 😤_`,
            buttons: [{ id: `${cfg.prefix[0]}suratmasadepan`, text: '✉️ Surat Masa Depan' }]
          }, m.raw);
        }
        const nama1 = m.pushName || 'Kamu';
        const nama2 = '@' + men.split('@')[0];
        reminder.add(sock, {
          chat: m.chat,
          text: `🤝 *CEK JANJI DIGITAL!*\n\n${nama1} & ${nama2} berjanji ${hari} hari lalu:\n\n*"${isi}"*\n\nApakah janji ini ditepati? Tag mereka dan mintai pertanggungjawaban! 😤⚖️`,
          at: Date.now() + hari * 86400000,
          setBy: m.sender
        });
        return panel.sendInteractive(sock, m.chat, {
          title: '🤝 JANJI DIRESMIKAN!',
          text: `*${nama1}* & *${nama2}* berjanji:\n\n"${isi}"\n\n📅 Dicek otomatis dalam *${hari} hari*!\n\n_Kontrak ini tercatat di buku janji bot._ 📜`,
          buttons: [
            { id: `${cfg.prefix[0]}janji`, text: '📜 Buat Janji Lain' },
            { id: `${cfg.prefix[0]}kapsulwaktu`, text: '🕰️ Time Capsule' }
          ],
          mentions: [men]
        }, m.raw);
      }
    },

    soundtrack: {
      name: 'soundtrack', desc: '🎵 Soundtrack Hidupmu — daftar lagu fiktif khusus untukmu!', usage: 'soundtrack',
      alias: ['playlistku', 'soundtrackhidup'],
      async run({ sock, m, args, db: database }) {
        const nama = (args.join(' ') || m.pushName || 'Kamu').toUpperCase();
        const seed = nama.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
        const JUDUL = ['Senja di Ujung Rindu', 'Langit Ketujuh', 'Pulang ke Hati', 'Nada Terakhir Hari Ini', 'Kilometer Selanjutnya', 'Buku Harian Angin', 'Melodi yang Kamu Tinggalkan', 'Pagi untuk Pemenang', 'Ombak Kecil di Dada', 'Jalan Pulang Paling Indah', 'Selamat Malam, Mimpi Baik', 'Tawa Terakhir di Musim Hujan'];
        const ARTIS = ['Band Senja', 'Orkestra Hati', 'The Purnama', 'Enam Sore', 'Kuartet Embun', 'Laras & Teman'];
        const list = [];
        for (let i = 0; i < 5; i++) {
          list.push(`${i + 1}. *${JUDUL[(seed + i * 3) % JUDUL.length]}* — ${ARTIS[(seed + i * 2) % ARTIS.length]} (${2 + ((seed + i) % 4)}:${String(10 + ((seed + i * 7) % 49)).padStart(2, '0')})`);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🎵 SOUNDTRACK: ${nama}`,
          text: `Playlist kehidupan *${nama}*:\n\n${list.join('\n')}\n\n🎧 _Diproduksi khusus oleh EYANVERS Records — berdasarkan getaran jiwamu._`,
          buttons: [
            { id: `${cfg.prefix[0]}soundtrack ${nama}`, text: '🔄 Playlist Lain' },
            { id: `${cfg.prefix[0]}play lagu santai`, text: '▶️ Putar Musik' },
            { id: `${cfg.prefix[0]}akrostik ${nama}`, text: '📜 Puisi Namamu' }
          ]
        }, m.raw);
      }
    },

    kamus: {
      name: 'kamus', desc: '📖 Kata Hari Ini — kata-kata indah bahasa Indonesia yang jarang dipakai!', usage: 'kamus / kamus <kata>',
      alias: ['katahariini', 'kamuskuno'],
      async run({ sock, m, args }) {
        const cari = (args[0] || '').toLowerCase();
        const k = cari ? KAMUS.find(x => x[0].toLowerCase() === cari) : pick(KAMUS);
        if (!k) {
          return panel.sendInteractive(sock, m.chat, {
            title: '📖 KAMUS KATA INDAH',
            text: `Kata tidak ditemukan.\n\nKoleksi: ${KAMUS.map(x => x[0]).join(', ')}`,
            buttons: [{
              type: 'select', title: '📖 Pilih Kata',
              rows: KAMUS.map(x => ({ id: `${cfg.prefix[0]}kamus ${x[0].toLowerCase()}`, title: x[0], description: x[1] }))
            }]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `📖 KATA HARI INI: ${k[0].toUpperCase()}`,
          text: `*Arti:* ${k[1]}\n\n*Contoh penggunaan:*\n"${k[2]}"\n\n_Bahasa Indonesia itu kaya — mari lestarikan kata-kata indahnya!_ 🇮🇩`,
          buttons: [
            { id: `${cfg.prefix[0]}kamus`, text: '📖 Kata Lain' },
            { id: `${cfg.prefix[0]}akrostik`, text: '📜 Akrostik' },
            { id: `${cfg.prefix[0]}puisi`, text: '📜 Puisi' }
          ]
        }, m.raw);
      }
    },

    bukutamu: {
      name: 'bukutamu', desc: '📕 Buku Tamu Grup — tanda tangan & pesan kenangan untuk grup ini!', usage: 'bukutamu / bukutamu tandatangan <pesan>',
      alias: ['bukutamugrup', 'daftartamu'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.bukuTamu = d.bukuTamu || {};
        const B = d.bukuTamu[m.chat] || [];
        d.bukuTamu[m.chat] = B;
        const sub = (args[0] || '').toLowerCase();
        if ((sub === 'tandatangan' || sub === 'tt') && arg.replace(/^(tandatangan|tt)\s*/i, '')) {
          if (B.some(x => x.id === m.sender)) return m.reply('Kamu sudah menandatangani buku tamu grup ini! ✍️');
          if (B.length >= 50) return m.reply('Buku tamu penuh (maks 50 tanda tangan)!');
          B.push({ id: m.sender, nama: m.pushName || 'Anonim', pesan: arg.replace(/^(tandatangan|tt)\s*/i, ''), tgl: tanggalStr() });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '✍️ TANDA TANGAN TERCATAT!',
            text: `Terima kasih, *${m.pushName || 'Anonim'}*!\n\n"_${arg.replace(/^(tandatangan|tt)\s*/i, '')}_"\n\n📕 Tanda tangan ke-*${B.length}* di buku tamu grup ini.`,
            buttons: [
              { id: `${cfg.prefix[0]}bukutamu`, text: '📕 Lihat Buku Tamu' },
              { id: `${cfg.prefix[0]}piagam`, text: '📜 Piagam' }
            ]
          }, m.raw);
        }
        const isi = B.length
          ? B.slice(-8).map((x, i) => `✍️ *${x.nama}* (${x.tgl})\n"_${x.pesan}_"`).join('\n\n')
          : 'Belum ada tanda tangan. Jadilah yang pertama! ✍️';
        return panel.sendInteractive(sock, m.chat, {
          title: `📕 BUKU TAMU GRUP (${B.length}/50)`,
          text: isi,
          buttons: [
            { id: `${cfg.prefix[0]}bukutamu tandatangan Halo dari aku! Grup ini seru banget!`, text: '✍️ Tanda Tangan' },
            { id: `${cfg.prefix[0]}kapsulwaktu`, text: '🕰️ Time Capsule' },
            { id: `${cfg.prefix[0]}absen`, text: '📋 Absen' }
          ],
          mentions: B.slice(-8).map(x => x.id)
        }, m.raw);
      }
    }
};

module.exports = { category: '🌟 Fitur Spesial', commands };
