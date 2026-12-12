'use strict';
/* ============================================================
   🎪 EYANVERS HIBURAN EKSTRA — 22 fitur interaktif populer
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');
const db = require('../lib/database');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

const commands = {
    bagaimana: {
      name: 'bagaimana', desc: '🤔 Bagaimana...? — jawaban random penuh hikmah & canda!', usage: 'bagaimana <pertanyaan>',
      alias: ['gimana', 'howabout'],
      async run({ sock, m, arg }) {
        const J = ['Secara teknis... mungkin. Secara emosional? Siap-siap. 🎢', 'Sangat bisa! Asal jangan tanya caranya 😌', 'Peluangnya 50:50 — ya atau tidak 😅', 'Menurut sains: tidak. Menurut vibes: GAS! 🚀', 'Jawabannya ada di dalam hatimu... tapi dompetmu mungkin tahu jawaban lain 💸', 'Bisa banget! ...kalau bintangnya sejajar ✨', 'Hmm, coba tanya lagi besok. Hari ini semesta lagi sibuk 🌌', 'Jawaban singkat: ya. Jawaban panjang: yaaaaa 😆', 'Itu pertanyaan bagus! Sayangnya jawabannya rahasia 🤫', 'Semua bisa diusahakan... kecuali balikan sama mantan 🙃'];
        return panel.sendInteractive(sock, m.chat, {
          title: '🤔 PERTANYAANMU',
          text: `*"${arg || 'Bagaimana caranya jadi kaya?'}"*\n\n💡 *Jawaban:* ${pick(J)}`,
          buttons: [
            { id: `${cfg.prefix[0]}bagaimana`, text: '🔄 Tanya Lagi' },
            { id: `${cfg.prefix[0]}bagaimana`, text: '❓ Kenapa?' },
            { id: `${cfg.prefix[0]}rate ${arg || ''}`, text: '📊 Hitung Peluang' }
          ]
        }, m.raw);
      }
    },

    jayus: {
      name: 'jayus', desc: '😂 Lelucon Jayus — dijamin garing bikin senyum!', usage: 'jayus',
      alias: ['garing', 'lelucon', 'jokes'],
      async run({ sock, m }) {
        const J = ['Apa bedanya kucing dan huruf T? Kalau kucing meong, kalau T te... 🐱', 'Kenapa buku pelajaran sedih? Karena banyak dibaca tapi sedikit dipahami 📚', 'Apa persamaan janda dan WiFi? Sama-sama bikin orang berjuang dapat sinyal 📶', 'Kalau kamu jadi kelereng, kamu akan jadi... kelereng yang paling aku cari 🤣', 'Apa bahasa Inggrisnya air terjun? Water fall... jatuh cinta sama kamu 🌊', 'Kenapa pensil patah? Karena dipaksa terus, kayak hati ini ✏️', 'Aku punya 2 mata, 1 hidung, 1 mulut... dan 1 kamu yang aku suka 😜', 'Cara paling cepat jadi kaya? ...Menikah sama orang kaya 💍', 'Apa bedanya kamu sama PR? Kalau PR dikerjain, kamu yang ngerjain aku 📝', 'Kalau kamu jadi tugas kuliah, kamu akan jadi tugas yang tak pernah selesai 🎓'];
        return panel.sendInteractive(sock, m.chat, {
          title: '😂 LELUCON JAYUS',
          text: pick(J),
          buttons: [
            { id: `${cfg.prefix[0]}jayus`, text: '😂 Lagi!' },
            { id: `${cfg.prefix[0]}gombal`, text: '💕 Gombalan' },
            { id: `${cfg.prefix[0]}meme`, text: '🤣 Meme' }
          ]
        }, m.raw);
      }
    },

    mimpi: {
      name: 'mimpi', desc: '🌙 Tafsir Mimpi — arti mimpi versi seru!', usage: 'mimpi <deskripsi mimpi>',
      alias: ['tafsir', 'artimimpi'],
      async run({ sock, m, arg }) {
        const T = ['Pertanda rezeki nomplok dalam waktu dekat! 💰', 'Artinya kamu akan bertemu orang penting 🤝', 'Konon ini tanda perubahan besar akan datang 🌱', 'Kabarnya ini firasat baik untuk urusan asmara 💕', 'Dikatakan sebagai teguran untuk lebih istirahat 😴', 'Katanya sih tanda hajatmu akan terkabul 🤲', 'Mitosnya: ada yang kangen sama kamu 💌', 'Pertanda kamu harus lebih berani ambil keputusan 🚀', 'Artinya masalah yang membelitmu akan selesai 🕊️', 'Konon ini tanda keberuntungan minggu ini 🍀'];
        return panel.sendInteractive(sock, m.chat, {
          title: '🌙 TAFSIR MIMPI',
          text: `*Mimpi:* "${arg || 'Bertemu ular besar'}"\n\n🔮 *Tafsir:* ${pick(T)}\n\n_(hiburan semata ya~)_`,
          buttons: [
            { id: `${cfg.prefix[0]}mimpi`, text: '🔄 Tafsir Lain' },
            { id: `${cfg.prefix[0]}ramal`, text: '🔮 Ramalan' },
            { id: `${cfg.prefix[0]}tarot`, text: '🎴 Kartu Tarot' }
          ]
        }, m.raw);
      }
    },

    ramal: {
      name: 'ramal', desc: '🔮 Ramalan Harian — nasibmu hari ini!', usage: 'ramal',
      alias: ['ramalan', 'nasib', 'fortune'],
      async run({ sock, m }) {
        const R = [
          ['💰 Rezeki', 'Mengalir deras! Ada kejutan manis dari arah tak terduga'],
          ['💕 Asmara', 'Bunga-bunga bermekaran! Waktunya PDKT serius'],
          ['💼 Karier', 'Pintu kesempatan terbuka lebar — jangan ragu!'],
          ['🏥 Kesehatan', 'Energimu penuh! Manfaatkan untuk olahraga'],
          ['📚 Belajar', 'Otakmu lagi encer banget — cocok hal sulit'],
          ['🎲 Keberuntungan', 'Hoki tingkat dewa! Coba hal baru hari ini']
        ];
        const kategori = R.map(([k, v]) => `${k}: ${v}`).join('\n');
        return panel.sendInteractive(sock, m.chat, {
          title: `🔮 RAMALAN HARI INI`,
          text: `${kategori}\n\n⭐ *Angka hoki:* ${Math.floor(Math.random() * 90) + 10}\n🎨 *Warna hoki:* ${pick(['Merah 🔴', 'Biru 🔵', 'Hijau 🟢', 'Kuning 🟡', 'Ungu 🟣'])}`,
          buttons: [
            { id: `${cfg.prefix[0]}ramal`, text: '🔄 Ramal Ulang' },
            { id: `${cfg.prefix[0]}rodahoki`, text: '🍀 Cek Hoki' },
            { id: `${cfg.prefix[0]}weton`, text: '🌙 Weton' }
          ]
        }, m.raw);
      }
    },

    primbon: {
      name: 'primbon', desc: '📜 Primbon Nama — ramalan dari nama & tanggal lahirmu!', usage: 'primbon <nama> [tanggal lahir dd-mm-yyyy]',
      alias: ['primbonjawa', 'ramalnama'],
      async run({ sock, m, args }) {
        const nama = args[0] || m.pushName || 'Kamu';
        const tgl = args[1] || '';
        const sifat = ['Berwibawa & pemberani', 'Lembut & penyayang', 'Kreatif & penuh ide', 'Tegas & adil', 'Ceria & menular', 'Bijaksana & dewasa', 'Petualang sejati', 'Setia & dapat diandalkan'];
        const rezeki = ['Mengalir dari banyak pintu', 'Datang lewat kerja keras', 'Ada di tangan orang dermawan', 'Naik drastis di usia matang', 'Cukup & berkah selalu'];
        const cocok = ['Senin & Kamis', 'Selasa & Jumat', 'Rabu & Sabtu', 'Minggu & Pahing'];
        return panel.sendInteractive(sock, m.chat, {
          title: `📜 PRIMBON: ${nama.toUpperCase()}`,
          text: `👤 Nama: *${nama}*${tgl ? `\n📅 Lahir: *${tgl}*` : ''}\n\n🔮 Sifat dasar: *${pick(sifat)}*\n💰 Jalan rezeki: *${pick(rezeki)}*\n📅 Hari keberuntungan: *${pick(cocok)}*\n\n_(primbon = hiburan tradisional ya~)_`,
          buttons: [
            { id: `${cfg.prefix[0]}weton`, text: '🌙 Cek Weton' },
            { id: `${cfg.prefix[0]}artinama ${nama}`, text: '📖 Arti Nama' },
            { id: `${cfg.prefix[0]}primbon ${nama}`, text: '🧬 Cek Sifat' }
          ]
        }, m.raw);
      }
    },

    afirmasi: {
      name: 'afirmasi', desc: '✨ Afirmasi Harian — kalimat positif untukmu!', usage: 'afirmasi',
      alias: ['katakata', 'semangat', 'positif'],
      async run({ sock, m }) {
        const A = ['Kamu lebih kuat dari yang kamu kira. 💪', 'Hari ini adalah halaman baru yang kosong — tulis kisah terbaikmu. 📖', 'Setiap langkah kecilmu adalah kemajuan. 🌱', 'Kamu layak bahagia, tanpa syarat. 🌸', 'Batas terbesarmu adalah yang kamu buat sendiri. Hancurkan! 🚀', 'Kamu tidak harus sempurna untuk luar biasa. ✨', 'Hari berat membentuk orang hebat. Kamu sedang dalam proses. 🔥', 'Senyummu adalah kekuatanmu. Bagikan hari ini. 😊', 'Kamu adalah alasan seseorang tersenyum hari ini. 💌', 'Tidak ada yang bisa menghentikanmu kecuali dirimu. ⚡'];
        return panel.sendInteractive(sock, m.chat, {
          title: '✨ AFIRMASI HARI INI',
          text: pick(A),
          buttons: [
            { id: `${cfg.prefix[0]}afirmasi`, text: '✨ Lagi!' },
            { id: `${cfg.prefix[0]}renungan`, text: '🌙 Renungan' },
            { id: `${cfg.prefix[0]}puisi`, text: '📜 Puisi' }
          ]
        }, m.raw);
      }
    },

    resep: {
      name: 'resep', desc: '🍳 Resep Masakan Random — ide masak hari ini!', usage: 'resep',
      alias: ['resepku', 'masakapa', 'ide'],
      async run({ sock, m }) {
        const R = [
          ['🍳 Nasi Goreng Spesial', 'Nasi, telur, bawang, kecap, cabai, ayam suwir.\nTumis bawang → masukkan telur orak-arik → nasi + kecap → aduk rata. 15 menit!'],
          ['🍜 Mie Goreng Jawa', 'Mie kuning, kol, wortel, telur, bawang putih, kecap manis.\nRebus mie → tumis bumbu → semua bahan → sajikan dengan kerupuk!'],
          ['🥘 Ayam Bumbu Rujak', 'Ayam, cabai merah, gula merah, terasi, jeruk limau.\nHaluskan bumbu → ungkep ayam → masak sampai meresap. Pedas manis nikmat!'],
          ['🥪 Telur Dadar Crispy', 'Telur, daun bawang, tepung maizena, garam.\nKocok semua → goreng dengan api besar → lipat. Renyah di luar, lembut dalam!'],
          ['🍧 Es Buah Segar', 'Semangka, melon, pepaya, susu kental, sirup coco pandan.\nPotong dadu → campur → tambah es batu. Cuaca panas? SOLVED!'],
          ['🍝 Spaghetti Aglio Olio', 'Spaghetti, bawang putih, cabai kering, minyak zaitun, keju.\nTumis bawang + cabai → campur pasta → keju parut. 10 menit!'],
          ['🍛 Rendang Kilat', 'Daging, santan, bumbu rendang instan, daun jeruk.\nMasak santan + bumbu → masukkan daging → kecilkan api 45 menit. Mantap!'],
          ['🧁 Pancake Coklat', 'Tepung, telur, susu, coklat bubuk, madu.\nCampur adonan → panggang teflon → siram madu + pisang. Sarapan sempurna!']
        ];
        const r = pick(R);
        return panel.sendInteractive(sock, m.chat, {
          title: `🍳 ${r[0]}`,
          text: `*Bahan & Cara:*\n${r[1]}\n\n⏱️ _Selamat memasak!_`,
          buttons: [
            { id: `${cfg.prefix[0]}resep`, text: '🍳 Resep Lain' },
            { id: `${cfg.prefix[0]}makananapa`, text: '🍽️ Makan Apa?' },
            { id: `${cfg.prefix[0]}toko`, text: '🛒 Toko' }
          ]
        }, m.raw);
      }
    },

    makananapa: {
      name: 'makananapa', desc: '🍽️ Makan Apa Hari Ini? — spinner keputusan perut!', usage: 'makananapa',
      alias: ['menumakan', 'makanapa', 'makan'],
      async run({ sock, m }) {
        const M = ['🍜 Mie Ayam', '🍕 Pizza', '🍔 Burger', '🍱 Bento', '🥘 Rendang', '🍚 Nasi Padang', '🥟 Dimsum', '🍢 Sate', '🌭 Sosis Bakar', '🥗 Salad', '🌮 Taco', '🍣 Sushi', '🍗 Ayam Geprek', '🍥 Bakso', '🥙 Kebab'];
        return panel.sendInteractive(sock, m.chat, {
          title: '🍽️ SPINNER PERUT',
          text: `*Pilihan perutmu hari ini:* ${pick(M)}\n\n_Spinner berputar... keputusan di tangan semesta!_ 🎡`,
          buttons: [
            { id: `${cfg.prefix[0]}makananapa`, text: '🔄 Putar Lagi!' },
            { id: `${cfg.prefix[0]}resep`, text: '🍳 Resep Masak' },
            { id: `${cfg.prefix[0]}toko`, text: '🛒 Belanja' }
          ]
        }, m.raw);
      }
    },

    lifehack: {
      name: 'lifehack', desc: '💡 Life Hacks — tips hidup cerdas yang jarang diketahui!', usage: 'lifehack',
      alias: ['hackhidup', 'tipscerdas'],
      async run({ sock, m }) {
        const L = ['Simpan pisang terpisah dari buah lain — pisang melepaskan gas yang mempercepat kematangan buah lain 🍌', 'Kalau HP jatuh ke air, masukkan ke beras — beras menyerap kelembapan 📱', 'Taruh sendok logam di mulut botol saat menuang supaya tidak tumpah 🥄', 'Bekukan sampo dalam wadah es batu untuk sampo sekali pakai saat traveling 🧴', 'Gunakan penjepit kertas untuk menahan paku saat memukul — jari aman! 📎', 'Simpan stroberi dalam toples kaca — tahan 2x lebih lama dari plastik 🍓', 'Kalau sepatu sempit, pakai kaus kaki tebal + hair dryer 5 menit 👟', 'Gulung pakaian saat packing — muat 30% lebih banyak dan tidak kusut 🧳', 'Tetesan sampo berlebih? Campur dengan air di telapak tangan dulu 🚿', 'HP lowbat mode pesawat = isi daya lebih cepat saat dicolok ✈️'];
        return panel.sendInteractive(sock, m.chat, {
          title: '💡 LIFE HACK',
          text: pick(L),
          buttons: [
            { id: `${cfg.prefix[0]}lifehack`, text: '💡 Lagi!' },
            { id: `${cfg.prefix[0]}lifehack`, text: '📌 Tips Harian' },
            { id: `${cfg.prefix[0]}fakta`, text: '🧠 Fakta' }
          ]
        }, m.raw);
      }
    },

    drakor: {
      name: 'drakor', desc: '🇰🇷 Rekomendasi Drakor — drama Korea pilihan!', usage: 'drakor',
      alias: ['drakorindo', 'drama'],
      async run({ sock, m }) {
        const D = [
          ['📺 Crash Landing on You', 'Romantis-Komedi', 'Pewaris kaya terdampar di Korea Utara — kisah cinta lintas batas yang legendaris!'],
          ['🖤 Itaewon Class', 'Drama-Bisnis', 'Perjuangan mantan narapidana membangun restoran melawan konglomerat. Membara!'],
          ['👻 Hotel Del Luna', 'Fantasi-Romantis', 'Hotel untuk arwah dengan pemilik cantik misterius. Visualnya luar biasa!'],
          ['💼 Vincenzo', 'Kriminal-Komedi', 'Pengacara mafia Italia pulang ke Korea — balas dendam dengan gaya. Kocak & seru!'],
          ['🧟 All of Us Are Dead', 'Thriller-Zombi', 'Siswa terjebak sekolah saat wabah zombi. Deg-degan tiap episode!'],
          ['💕 Hometown Cha-Cha-Cha', 'Romantis-Komedi', 'Dokter gigi kota pindah ke desa pesisir. Healing banget!'],
          ['🏫 Extraordinary Attorney Woo', 'Drama-Hukum', 'Pengacara autis dengan genius luar biasa. Mengharukan & cerdas!'],
          ['👑 Kingdom', 'Sejarah-Zombi', 'Zombi di era Joseon! Aksi & politik kerajaan yang epik.']
        ];
        const d = pick(D);
        return panel.sendInteractive(sock, m.chat, {
          title: d[0],
          text: `🎭 Genre: *${d[1]}*\n\n${d[2]}\n\n_Selamat menonton!_ 🍿`,
          buttons: [
            { id: `${cfg.prefix[0]}drakor`, text: '🔄 Rekomendasi Lain' },
            { id: `${cfg.prefix[0]}anime`, text: '🎌 Anime' },
            { id: `${cfg.prefix[0]}siapaaku`, text: '🦸 Siapakah Aku' }
          ]
        }, m.raw);
      }
    },

    tarot: {
      name: 'tarot', desc: '🎴 Kartu Tarot Harian — pesan kartu untukmu!', usage: 'tarot',
      alias: ['kartutarot', 'tarothari'],
      async run({ sock, m }) {
        const K = [
          ['☀️ The Sun', 'Kebahagiaan & keberhasilan!', 'Semuanya berjalan cerah. Nikmati hasil kerja kerasmu.'],
          ['🌙 The Moon', 'Intuisi & misterius', 'Dengarkan kata hatimu. Jangan terburu-buru mengambil keputusan.'],
          ['⭐ The Star', 'Harapan & inspirasi', 'Harapanmu akan terwujud. Tetap berjalan di jalurmu.'],
          ['🎡 Wheel of Fortune', 'Perubahan nasib', 'Roda berputar — perubahan besar menuju yang lebih baik!'],
          ['💪 Strength', 'Keberanian & ketahanan', 'Kekuatanmu lebih besar dari masalahmu. Percaya itu!'],
          ['🌍 The World', 'Kesempurnaan & pencapaian', 'Satu siklus selesai dengan indah. Bersiaplah untuk bab baru!'],
          ['🔮 The Magician', 'Kreativitas & kekuasaan', 'Semua alat sudah di tanganmu. Wujudkan mimpimu!'],
          ['❤️ The Lovers', 'Cinta & harmoni', 'Pilihan hati akan membawa kebahagiaan. Ikuti kata hati.']
        ];
        const k = pick(K);
        return panel.sendInteractive(sock, m.chat, {
          title: `🎴 KARTU TERBUKA: ${k[0]}`,
          text: `*${k[1]}*\n\n${k[2]}\n\n_Sebarkan energi positif!_ ✨`,
          buttons: [
            { id: `${cfg.prefix[0]}tarot`, text: '🎴 Tarik Kartu Lain' },
            { id: `${cfg.prefix[0]}ramal`, text: '🔮 Ramalan' },
            { id: `${cfg.prefix[0]}rodahoki`, text: '🍀 Hoki' }
          ]
        }, m.raw);
      }
    },

    weton: {
      name: 'weton', desc: '🌙 Weton Jawa — hitung pasaran & karakter lahir!', usage: 'weton [hari-pasaran / tanggal dd-mm-yyyy]',
      alias: ['wetonjawa', 'pasaran'],
      async run({ sock, m, args }) {
        const HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
        const PASARAN = ['Legi', 'Pahing', 'Pon', 'Wage', 'Kliwon'];
        const KARAKTER = ['Bertangan dingin, semua urusan lancar', 'Berjiwa pemimpin, disegani banyak orang', 'Penuh kasih sayang, mudah bergaul', 'Tegas & adil, penolong sejati', 'Bijaksana, dihormati kawan & lawan'];
        let hari, pasaran;
        const input = (args[0] || '').toLowerCase();
        const tglMatch = input.match(/(\d{1,2})-(\d{1,2})-(\d{4})/);
        if (tglMatch) {
          const dObj = new Date(Date.UTC(+tglMatch[3], +tglMatch[2] - 1, +tglMatch[1]));
          hari = HARI[dObj.getUTCDay()];
          const days = Math.floor((dObj - Date.UTC(2000, 0, 1)) / 86400000);
          pasaran = PASARAN[((days % 5) + 5 + 2) % 5];
        } else if (input && HARI.some(h => input.includes(h.toLowerCase()))) {
          hari = HARI.find(h => input.includes(h.toLowerCase()));
          pasaran = PASARAN[Math.floor(Math.random() * 5)];
        } else {
          hari = HARI[new Date().getDay()];
          pasaran = PASARAN[Math.floor(Math.random() * 5)];
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🌙 WETON: ${hari.toUpperCase()} ${pasaran.toUpperCase()}`,
          text: `📅 Hari: *${hari}* | 🌾 Pasaran: *${pasaran}*\n\n🔮 Karakter: *${pick(KARAKTER)}*\n💪 Neptu: *${['Minggu:5','Senin:4','Selasa:3','Rabu:7','Kamis:8','Jumat:6','Sabtu:9'].find(x => x.startsWith(hari))?.split(':')[1]} + ${['Legi:5','Pahing:9','Pon:7','Wage:4','Kliwon:8'].find(x => x.startsWith(pasaran))?.split(':')[1]}*\n\n_(primbon = hiburan tradisional)_`,
          buttons: [
            { id: `${cfg.prefix[0]}weton`, text: '🔄 Hitung Ulang' },
            { id: `${cfg.prefix[0]}primbon`, text: '📜 Primbon' },
            { id: `${cfg.prefix[0]}ramal`, text: '🔮 Ramalan' }
          ]
        }, m.raw);
      }
    },

    doa: {
      name: 'doa', desc: '🤲 Doa Harian — kumpulan doa pilihan hari ini!', usage: 'doa',
      alias: ['doaharian', 'doapagi'],
      async run({ sock, m }) {
        const D = [
          ['🌅 Doa Pagi', "Allahumma innii as-aluka ilman naafian, wa rizqan thayyiban, wa amalan mutaqabbalan.", "Ya Allah, sesungguhnya aku memohon ilmu yang bermanfaat, rezeki yang baik, dan amal yang diterima."],
          ['🛡️ Doa Mohon Perlindungan', "Allahumma innii a uudzuka minal hammi wal hazan, wal ajzi wal kasal.", "Ya Allah, aku berlindung kepada-Mu dari kegelisahan, kesedihan, kelemahan, dan kemalasan."],
          ['💰 Doa Rezeki', "Allahumma akfinii bi halaalika an haraamika, wa aghniniy bi fadhlika an man siwaak.", "Ya Allah, cukupkanlah aku dengan yang halal dan jauhkan dari yang haram, dan perkayalah aku dengan karunia-Mu."],
          ['🏠 Doa Rumah', "Allahumma innii as-aluka khayrahaa, wa khayra man sakanahaa, wa a uudzubika min syarrihaa.", "Ya Allah, aku memohon kebaikan rumah ini dan penghuninya, dan berlindung dari keburukannya."],
          ['❤️ Doa Kebaikan', "Rabbanaa aatina fid-dunyaa hasanah wa fil-aakhirati hasanah wa qinaa adzaaban-naar.", "Ya Tuhan kami, berilah kami kebaikan di dunia dan di akhirat, dan peliharalah kami dari siksa neraka."]
        ];
        const d = pick(D);
        return panel.sendInteractive(sock, m.chat, {
          title: `🤲 ${d[0]}`,
          text: `*Arab:*\n${d[1]}\n\n*Artinya:*\n${d[2]}\n\n_Āmīn ya rabbal 'ālamīn 🤲_`,
          buttons: [
            { id: `${cfg.prefix[0]}doa`, text: '🤲 Doa Lain' },
            { id: `${cfg.prefix[0]}renungan`, text: '🌙 Renungan' },
            { id: `${cfg.prefix[0]}adzan`, text: '🕌 Jadwal Shalat' }
          ]
        }, m.raw);
      }
    },

    renungan: {
      name: 'renungan', desc: '🌙 Renungan Malam — refleksi singkat sebelum tidur!', usage: 'renungan',
      alias: ['renunganhari', 'refleksi'],
      async run({ sock, m }) {
        const R = ['Hari ini mungkin berat, tapi kamu sudah berhasil melewatinya. Itu hebat. 🌙', 'Tidak semua yang hilang itu kerugian — sebagian adalah perlindungan. 🤲', 'Kamu tidak harus memaafkan hari ini. Tapi jangan bawa marah ke tempat tidur. 😴', 'Orang yang paling kuat sering kali menangis paling diam-diam. Kamu tidak sendirian. 💙', 'Bersyukur untuk 3 hal hari ini, sekecil apa pun. Lihat bagaimana hatimu berubah. 🙏', 'Bukan besok yang harus kamu takuti, tapi kemarin yang tidak kamu ambil pelajarannya. 📖', 'Tidur adalah cara semesta mengatakan: "Sudah cukup untuk hari ini, lanjutkan besok." 🌌', 'Hati yang tenang adalah pencapaian terbesar. Jaga tidurmu, jaga hatimu. 🕊️'];
        return panel.sendInteractive(sock, m.chat, {
          title: '🌙 RENUNGAN MALAM',
          text: pick(R),
          buttons: [
            { id: `${cfg.prefix[0]}renungan`, text: '🌙 Lagi' },
            { id: `${cfg.prefix[0]}doa`, text: '🤲 Doa' },
            { id: `${cfg.prefix[0]}afirmasi`, text: '✨ Afirmasi' }
          ]
        }, m.raw);
      }
    },

    puisi: {
      name: 'puisi', desc: '📜 Puisi Pendek — keindahan kata untukmu!', usage: 'puisi',
      alias: ['puisicinta', 'sajak'],
      async run({ sock, m }) {
        const P = [
          ['🌸 Bunga di Ujung Jalan', 'Aku menemukan bunga di ujung jalan,\ntidak seorang pun menanamnya,\nmungkin ia tumbuh dari doa-doa\nyang pernah kita lupakan.'],
          ['🌙 Senja dan Kamu', 'Senja turun perlahan seperti maaf,\nmewarnai langit dengan rindu.\nDan aku, berdiri di sini,\nmasih menghitung hari untuk bertemu.'],
          ['🌧️ Hujan Bulan Juni', 'Hujan ini tidak membawa kabar darimu,\nhanya bau tanah yang akrab,\ndan kenangan yang menolak pergi.'],
          ['⭐ Bintang Kecil', 'Kau bilang kau hanya bintang kecil,\ntapi bahkan bintang kecil pun\nmampu menerangi gelapnya seseorang.'],
          ['📚 Perpustakaan Hati', 'Di perpustakaan hatiku,\nhalaman paling sering dibaca\nadalah namamu.']
        ];
        const p = pick(P);
        return panel.sendInteractive(sock, m.chat, {
          title: `📜 ${p[0]}`,
          text: `*${p[1]}*`,
          buttons: [
            { id: `${cfg.prefix[0]}puisi`, text: '📜 Puisi Lain' },
            { id: `${cfg.prefix[0]}pantun`, text: '🎭 Pantun' },
            { id: `${cfg.prefix[0]}animequote`, text: '💫 Quote' }
          ]
        }, m.raw);
      }
    },

    horror: {
      name: 'horror', desc: '👻 Cerita Horor Pendek — siapkan mental!', usage: 'horror',
      alias: ['ceritahoror', 'seram', 'mistis'],
      async run({ sock, m }) {
        const H = [
          ['📱 Chat dari Nomor Lama', 'Pukul 2 pagi, HP-ku bergetar. Pesan dari nomor ibuku: "Jangan pulang." Padahal, ibuku sudah tiada 3 tahun lalu. Dan yang paling aneh... nomornya sudah lama tidak aktif.'],
          ['🪞 Cermin Kamar Mandi', 'Setiap kali aku mandi malam, aku selalu menutup cermin. Suatu malam aku lupa. Pagi harinya, aku menemukan bekas telapak tangan kecil... di sisi dalam cermin.'],
          ['🛏️ Teman Baru', "Anakku selalu bilang dia punya teman bernama 'Roro'. Aku mengizinkannya bermain di kamar. Sampai suatu hari aku tanya, 'Roro main di mana?' Anakku menjawab: 'Dia selalu berdiri di belakang Ibu.'"],
          ['📞 Telepon Hotel', 'Resepsionis menelepon kamar 307: "Maaf, tamu di kamar Anda lupa kopernya." Aku menjawab: "Saya tidak punya koper." Hening. Lalu: "Yang lupa kopernya... tamu yang menginap sebelum Anda, 10 tahun lalu."'],
          ['🚶 Jalan Pulang', 'Setiap malam aku pulang lewat gang belakang. Semalam, dari kejauhan aku melihat seseorang berjalan persis seperti gerakku. Aku berhenti, dia berhenti. Aku melambai... dan dia membalas lambaian itu dari kejauhan.']
        ];
        const h = pick(H);
        return panel.sendInteractive(sock, m.chat, {
          title: `👻 ${h[0]}`,
          text: `${h[1]}\n\n_Jangan baca sendirian..._ 🕯️`,
          buttons: [
            { id: `${cfg.prefix[0]}horror`, text: '👻 Cerita Lain' },
            { id: `${cfg.prefix[0]}asahotak`, text: '🧠 Asah Otak' },
            { id: `${cfg.prefix[0]}mimpi`, text: '🌙 Tafsir Mimpi' }
          ]
        }, m.raw);
      }
    },

    cekkhodam: {
      name: 'cekkhodam', desc: '🔮 Cek Khodam — siapa pendamping gaibmu? (tren viral!)', usage: 'cekkhodam [@user]',
      alias: ['khodam', 'cekkhodammu'],
      async run({ sock, m, db: database }) {
        const K = [
          ['🐅 Macan Putih', 'Berwibawa & pemberani', 'Pelindung sejati — energimu kuat, orang di sekitarmu merasa aman.'],
          ['🐉 Naga Biru', 'Bijaksana & dingin', 'Pemikir dalam — keputusanmu sering tepat walau orang meragukan.'],
          ['🦅 Garuda Emas', 'Ambisius & bebas', 'Jiwamu tidak bisa dikurung — terbanglah setinggi mungkin!'],
          ['👳 Semar', 'Lucu & penuh hikmah', 'Kecerdasanmu tersembunyi di balik candaan. Orang bijak sejati!'],
          ['👹 Buto Ijo', 'Kuat & meledak-ledak', 'Energimu luar biasa — asal diarahkan ke hal positif!'],
          ['🐴 Kuda Pegasus', 'Cepat & petualang', 'Tidak betah diam — dunia ini terlalu luas untuk hanya menonton.'],
          ['🦅 Rajawali Perak', 'Tajam & fokus', 'Pandanganmu jauh ke depan — kesuksesan tinggal menunggu waktu.'],
          ['🐊 Siluman Buaya', 'Sabar & licik', 'Strategimu rahasia — orang baru tahu ketika kamu sudah menang.'],
          ['🐆 Harimau Kumbang', 'Misterius & karismatik', 'Kehadiranmu terasa tanpa perlu bersuara.'],
          ['🪨 Eyang Karang', 'Teguh & dapat diandalkan', 'Batu karang bagi orang-orang terdekatmu.'],
          ['🐲 Naga Emas', 'Beruntung & mewah', 'Rezeki sepertinya selalu tahu jalan ke rumahmu.'],
          ['🐿️ Bajing Laut', 'Ceria & lincah', 'Pembawa suasana — tanpamu, kumpul jadi sepi!']
        ];
        const men = m.mentions && (m.mentions || [])[0];
        const target = men ? '@' + men.split('@')[0] : m.pushName || 'kamu';
        const k = pick(K);
        const kekuatan = 40 + Math.floor(Math.random() * 61);
        return panel.sendInteractive(sock, m.chat, {
          title: `🔮 KHODAM ${target.toUpperCase()}`,
          text: `Khodam terpendam: *${k[0]}*\n⚡ Kekuatan: *${kekuatan}%*\n💫 Sifat: *${k[1]}*\n\n${k[2]}\n\n_(Tren viral — hiburan semata ya~)_`,
          buttons: [
            { id: `${cfg.prefix[0]}cekkhodam`, text: '🔮 Cek Lagi' },
            { id: `${cfg.prefix[0]}primbon`, text: '📜 Primbon' },
            { id: `${cfg.prefix[0]}tarot`, text: '🎴 Tarot' }
          ],
          mentions: men ? [men] : []
        }, m.raw);
      }
    },

    nonton: {
      name: 'nonton', desc: '🎬 Rekomendasi Film — ide tontonan seru untuk malam ini!', usage: 'nonton',
      alias: ['rekomendasifilm', 'filmbagus'],
      async run({ sock, m }) {
        const F = [
          ['🎬 Laskar Pelangi (2008)', 'Drama Indonesia', 'Perjuangan anak-anak Belitung menuntut ilmu. Mengharukan & penuh inspirasi!'],
          ['👻 Pengabdi Setan 2 (2022)', 'Horor Indonesia', 'Horor terbaik Indonesia — menegangkan sampai detik terakhir!'],
          ['💥 The Raid (2011)', 'Aksi Indonesia', 'Aksi bela diri paling intens sepanjang masa. Indonesia banget!'],
          ['💕 Dilan 1990 (2018)', 'Romansa Indonesia', 'Romansa 90-an yang bikin baper se-Indonesia. "Jangan rindu, berat..."'],
          ['🏔️ 5 cm (2012)', 'Petualangan Indonesia', 'Persahabatan, pendakian Semeru, dan makna mimpi. Wajib tonton!'],
          ['🚀 Interstellar (2014)', 'Sci-Fi', 'Perjalanan lintas galaksi demi keluarga. Sains + emosi level dewa!'],
          ['🌀 Inception (2010)', 'Thriller Sci-Fi', 'Mimpi dalam mimpi. Otakmu akan diputar sampai kredit bergulir!'],
          ['🎭 Parasite (2019)', 'Thriller Korea', 'Film pertama non-Inggris peraih Oscar Best Picture. Tajam & tak terduga!'],
          ['🦁 The Lion King (1994)', 'Animasi', 'Kisah Simba yang tak lekang oleh waktu. Nostalgia level maksimal!'],
          ['⚰️ Habibie & Ainun (2012)', 'Romansa Sejarah', 'Cinta sejati Presiden Habibie. Siapkan tisu!'],
          ['🧙 Harry Potter (2001-2011)', 'Fantasi', 'Sihir, persahabatan, dan pertarungan kebaikan vs kegelapan.'],
          ['🌊 Tenggelamnya Kapal Van Der Wijck (2013)', 'Drama Sejarah', 'Cinta tragis di tanah Minang. Epik & menyentuh!']
        ];
        const f = pick(F);
        return panel.sendInteractive(sock, m.chat, {
          title: f[0],
          text: `🎭 Genre: *${f[1]}*\n\n${f[2]}\n\n_Selamat menonton!_ 🍿`,
          buttons: [
            { id: `${cfg.prefix[0]}nonton`, text: '🔄 Film Lain' },
            { id: `${cfg.prefix[0]}drakor`, text: '🇰🇷 Drakor' },
            { id: `${cfg.prefix[0]}anime`, text: '🎌 Anime' }
          ]
        }, m.raw);
      }
    },

    ucapan: {
      name: 'ucapan', desc: '🎊 Generator Ucapan — ulang tahun, wisuda, selamat & lainnya!', usage: 'ucapan <ultah|wisuda|nikah|lulus|semangat|lebaran> [@user]',
      alias: ['ucapanhari', 'kartuucapan'],
      async run({ sock, m, args, db: database }) {
        const jenis = (args[0] || 'ultah').toLowerCase();
        const men = m.mentions && (m.mentions || [])[0];
        const target = men ? '@' + men.split('@')[0] : (args[1] || m.pushName || 'kamu');
        const U = {
          ultah: ['🎉 SELAMAT ULANG TAHUN!', `Selamat ulang tahun, *${target}*! 🎂\nSemoga panjang umur, sehat selalu, rezeki lancar, dan semua cita-citamu terwujud! Hari ini harimu — rayakan dengan bahagia! 🎁🎈`],
          wisuda: ['🎓 SELAMAT WISUDA!', `Selamat, *${target}*! 🎓✨\nSemua begadang, tugas, dan perjuangan akhirnya berbuah manis. Dunia menunggumu — terbang setinggi mungkin! 🚀`],
          nikah: ['💍 SELAMAT MENIKAH!', `Selamat menempuh hidup baru, *${target}*! 💍\nSemoga menjadi keluarga sakinah, mawaddah, warahmah. Bahagia selalu sampai Jannah! 🤲❤️`],
          lulus: ['📚 SELAMAT LULUS!', `Selamat, *${target}*! 🌟\nKerja kerasmu membuahkan hasil! Saatnya melangkah ke babak baru dengan percaya diri! 💪`],
          semangat: ['💪 SEMANGAT!', `*${target}*, kamu bisa! 💪🔥\nTidak ada badai yang selamanya, dan tidak ada masalah yang lebih besar dari kekuatanmu. Aku percaya padamu! 🌈`],
          lebaran: ['🌙 SELAMAT HARI RAYA!', `Taqabbalallahu minna wa minkum, *${target}* 🌙\nMohon maaf lahir dan batin. Semoga kita semua kembali fitri dan penuh berkah! 🤲✨`]
        };
        const u = U[jenis] || U.ultah;
        return panel.sendInteractive(sock, m.chat, {
          title: u[0],
          text: u[1],
          buttons: [
            { id: `${cfg.prefix[0]}ucapan semangat`, text: '💪 Ucapan Semangat' },
            { id: `${cfg.prefix[0]}ucapan ultah`, text: '🎂 Ucapan Ultah' },
            { id: `${cfg.prefix[0]}piagam`, text: '📜 Buat Piagam' }
          ],
          mentions: men ? [men] : []
        }, m.raw);
      }
    }
};

module.exports = { category: '🌟 Fitur Spesial', commands };
