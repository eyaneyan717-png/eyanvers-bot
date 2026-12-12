'use strict';
/* ============================================================
   ➕ EYANVERS PLUS — 21 fitur pelengkap lintas kategori
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');
const db = require('../lib/database');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const tanggalStr = () => new Date().toISOString().slice(0, 10);

const commands = {
    /* ===== TOOLS ===== */
    pendeklink: {
      name: 'pendeklink', desc: '🔗 Pendekkan Link — URL panjang jadi pendek!', usage: 'pendeklink <url>',
      category: 'tools',
      alias: ['tautanpendek', 'shortlink'],
      async run({ sock, m, args }) {
        const url = args[0];
        if (!url || !/^https?:\/\//i.test(url)) return m.reply(`Masukkan URL!\nContoh: *${cfg.prefix[0]}pendeklink https://contoh.com/panjang-sekali*`);
        try {
          const r = await fetch(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(url)}`);
          const pendek = await r.text();
          return panel.sendInteractive(sock, m.chat, {
            title: '🔗 LINK DIPENDEKKAN',
            text: `*${pendek.startsWith('http') ? pendek : 'Gagal memendekkan link'}*\n\nDari: ${url.slice(0, 50)}...`,
            buttons: [
              { id: `${cfg.prefix[0]}buatqr ${pendek}`, text: '📱 Jadi QR' },
              { id: `${cfg.prefix[0]}pendeklink ${url}`, text: '🔄 Ulangi' }
            ]
          }, m.raw);
        } catch {
          return m.reply('⚠️ Gagal memendekkan link (butuh koneksi internet).');
        }
      }
    },

    buatqr: {
      name: 'buatqr', desc: '📱 Buat QR Code — teks/URL jadi gambar QR!', usage: 'buatqr <teks atau url>',
      category: 'tools',
      alias: ['qrcode', 'qrgenerator'],
      async run({ sock, m, args, arg }) {
        if (!arg) return m.reply(`Masukkan teks atau URL!\nContoh: *${cfg.prefix[0]}buatqr https://wa.me/6285783678277*`);
        try {
          const img = `https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent(arg)}`;
          await sock.sendMessage(m.chat, { image: { url: img }, caption: `📱 *QR CODE*\n\n"${arg.slice(0, 60)}"\n\n_Scan untuk membuka!_` }, { quoted: m.raw });
        } catch {
          return m.reply('⚠️ Gagal membuat QR (butuh koneksi internet).');
        }
      }
    },

    cekdomain: {
      name: 'cekdomain', desc: '🌐 Cek Domain — apakah nama domain tersedia?', usage: 'cekdomain <nama>.com',
      category: 'tools',
      alias: ['ceknama', 'domain'],
      async run({ sock, m, args }) {
        const domain = (args[0] || '').toLowerCase();
        if (!domain || !domain.includes('.')) return m.reply(`Masukkan domain!\nContoh: *${cfg.prefix[0]}cekdomain eyanvers.com*`);
        const dns = require('dns').promises;
        try {
          await dns.resolve(domain);
          return panel.sendInteractive(sock, m.chat, {
            title: `🌐 ${domain.toUpperCase()} SUDAH TERPAKAI`,
            text: `Domain *${domain}* sudah terdaftar/digunakan. 😅\n\nCoba nama lain!`,
            buttons: [{ id: `${cfg.prefix[0]}cekdomain ${domain.split('.')[0]}.my.id`, text: '🔄 Coba .my.id' }]
          }, m.raw);
        } catch {
          return panel.sendInteractive(sock, m.chat, {
            title: `🎉 ${domain.toUpperCase()} MUNGKIN TERSEDIA!`,
            text: `Domain *${domain}* tidak ditemukan di DNS — kemungkinan besar masih *tersedia* untuk didaftarkan! 🚀\n\n_Cek di penyedia domain untuk memastikan._`,
            buttons: [{ id: `${cfg.prefix[0]}buatqr https://niagahoster.com`, text: '📱 QR Pendaftaran' }]
          }, m.raw);
        }
      }
    },

    biner: {
      name: 'biner', desc: '💻 Konversi Biner — teks↔biner & desimal↔biner!', usage: 'biner <teks> / biner angka <angka>',
      category: 'tools',
      alias: ['binerku', 'binary'],
      async run({ sock, m, args, arg }) {
        const sub = (args[0] || '').toLowerCase();
        if (!arg) return m.reply(`Contoh:\n*${cfg.prefix[0]}biner halo* → teks ke biner\n*${cfg.prefix[0]}biner angka 42* → desimal ke biner\n*${cfg.prefix[0]}biner decode 01101000 01101001* → biner ke teks`);
        if (sub === 'angka' && args[1]) {
          const n = parseInt(args[1], 10);
          return m.reply(`🔢 *${n}* = *${n.toString(2)}* (biner)`);
        }
        if (sub === 'decode') {
          const hasil = args.slice(1).join(' ').trim().split(/\s+/).map(b => String.fromCharCode(parseInt(b, 2))).join('');
          return m.reply(`💻 Biner → Teks:\n*${hasil}*`);
        }
        const biner = arg.split('').map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join(' ');
        return panel.sendInteractive(sock, m.chat, {
          title: '💻 TEKS → BINER',
          text: `*${biner}*\n\nPanjang: ${arg.length} karakter = ${arg.length * 8} bit`,
          buttons: [
            { id: `${cfg.prefix[0]}biner decode ${biner}`, text: '🔄 Balikkan' },
            { id: `${cfg.prefix[0]}morse ${arg}`, text: '📡 Morse' }
          ]
        }, m.raw);
      }
    },

    umur: {
      name: 'umur', desc: '🎂 Kalkulator Umur — umur tepat & hari lahir berikutnya!', usage: 'umur <tanggal lahir dd-mm-yyyy>',
      category: 'tools',
      alias: ['cekumur', 'usia'],
      async run({ sock, m, args }) {
        const mt = (args[0] || '').match(/(\d{1,2})-(\d{1,2})-(\d{4})/);
        if (!mt) return m.reply(`Masukkan tanggal lahir!\nContoh: *${cfg.prefix[0]}umur 17-08-1945*`);
        const lahir = new Date(+mt[3], +mt[2] - 1, +mt[1]);
        const kini = new Date();
        let tahun = kini.getFullYear() - lahir.getFullYear();
        let bulan = kini.getMonth() - lahir.getMonth();
        let hari = kini.getDate() - lahir.getDate();
        if (hari < 0) { bulan--; hari += 30; }
        if (bulan < 0) { tahun--; bulan += 12; }
        const totalHari = Math.floor((kini - lahir) / 86400000);
        const ultah = new Date(kini.getFullYear(), lahir.getMonth(), lahir.getDate());
        if (ultah < kini) ultah.setFullYear(kini.getFullYear() + 1);
        const menuju = Math.ceil((ultah - kini) / 86400000);
        return panel.sendInteractive(sock, m.chat, {
          title: `🎂 UMURMU: ${tahun} TAHUN`,
          text: `📅 Lahir: ${mt[1]}-${mt[2]}-${mt[3]}\n\n⏱️ Tepatnya: *${tahun} tahun ${bulan} bulan ${hari} hari*\n📅 Sudah hidup: *${totalHari.toLocaleString('id-ID')} hari* (${Math.floor(totalHari / 7)} minggu)\n🎉 Ulang tahun berikutnya dalam *${menuju} hari*!`,
          buttons: [
            { id: `${cfg.prefix[0]}weton ${mt[1]}-${mt[2]}-${mt[3]}`, text: '🌙 Weton Lahir' },
            { id: `${cfg.prefix[0]}ultah ${mt[1]}-${mt[2]}`, text: '🎂 Simpan Ultah' }
          ]
        }, m.raw);
      }
    },

    terbilang: {
      name: 'terbilang', desc: '🔡 Angka Terbilang — ubah angka jadi kalimat Indonesia!', usage: 'terbilang <angka>',
      category: 'tools',
      alias: ['angkaterbilang', 'bilang'],
      async run({ sock, m, args }) {
        const n = parseInt((args[0] || '').replace(/\./g, ''), 10);
        if (!Number.isFinite(n)) return m.reply(`Masukkan angka!\nContoh: *${cfg.prefix[0]}terbilang 1250000*`);
        const satuan = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];
        function keKata(x) {
          x = Math.abs(x);
          if (x < 12) return satuan[x];
          if (x < 20) return keKata(x - 10) + ' belas';
          if (x < 100) return keKata(Math.floor(x / 10)) + ' puluh ' + keKata(x % 10);
          if (x < 200) return 'seratus ' + keKata(x % 100);
          if (x < 1000) return keKata(Math.floor(x / 100)) + ' ratus ' + keKata(x % 100);
          if (x < 2000) return 'seribu ' + keKata(x % 1000);
          if (x < 1000000) return keKata(Math.floor(x / 1000)) + ' ribu ' + keKata(x % 1000);
          if (x < 1000000000) return keKata(Math.floor(x / 1000000)) + ' juta ' + keKata(x % 1000000);
          if (x < 1000000000000) return keKata(Math.floor(x / 1000000000)) + ' miliar ' + keKata(x % 1000000000);
          return keKata(Math.floor(x / 1000000000000)) + ' triliun ' + keKata(x % 1000000000000);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🔡 ANGKA TERBILANG',
          text: `*${n.toLocaleString('id-ID')}*\n\n_"${keKata(n).replace(/\s+/g, ' ').trim()}"_`,
          buttons: [
            { id: `${cfg.prefix[0]}terbilang ${n}`, text: '🔄 Ulangi' },
            { id: `${cfg.prefix[0]}romawi ${n}`, text: '🏛️ Ke Romawi' }
          ]
        }, m.raw);
      }
    },

    romawi: {
      name: 'romawi', desc: '🏛️ Angka Romawi — konversi angka ↔ romawi!', usage: 'romawi <angka> / romawi decode <romawi>',
      category: 'tools',
      alias: ['angkaromawi', 'romanus'],
      async run({ sock, m, args }) {
        const sub = (args[0] || '').toLowerCase();
        function keRomawi(n) {
          const T = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
          let s = '';
          for (const [v, r] of T) while (n >= v) { s += r; n -= v; }
          return s;
        }
        function dariRomawi(s) {
          const V = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
          let total = 0;
          s = s.toUpperCase();
          for (let i = 0; i < s.length; i++) {
            const a = V[s[i]] || 0, b = V[s[i + 1]] || 0;
            total += a < b ? -a : a;
          }
          return total;
        }
        if (sub === 'decode' && args[1]) {
          return m.reply(`🏛️ *${args[1].toUpperCase()}* = *${dariRomawi(args[1])}*`);
        }
        const n = parseInt(args[0], 10);
        if (!Number.isFinite(n) || n < 1 || n > 3999) return m.reply(`Masukkan angka 1-3999!\nContoh: *${cfg.prefix[0]}romawi 2026*\nDecode: *${cfg.prefix[0]}romawi decode MMXXVI*`);
        return panel.sendInteractive(sock, m.chat, {
          title: '🏛️ ANGKA ROMAWI',
          text: `*${n}* = *${keRomawi(n)}*`,
          buttons: [
            { id: `${cfg.prefix[0]}romawi decode ${keRomawi(n)}`, text: '🔄 Balikkan' },
            { id: `${cfg.prefix[0]}terbilang ${n}`, text: '🔡 Terbilang' }
          ]
        }, m.raw);
      }
    },

    /* ===== EKONOMI ===== */
    arisan: {
      name: 'arisan', desc: '🎉 Arisan Grup — patungan $50, pemenang diundi tiap minggu!', usage: 'arisan / arisan ikut / arisan undi',
      category: 'ekonomi',
      alias: ['arisanbulanan', 'arisangrup'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.arisan = d.arisan || {};
        const A = d.arisan[m.chat] || { anggota: [], terakhir: 0 };
        d.arisan[m.chat] = A;
        const sub = (args[0] || '').toLowerCase();
        const u = database.user(m.sender);
        if (sub === 'ikut') {
          if (A.anggota.some(x => x.id === m.sender)) return m.reply('Kamu sudah ikut arisan! 🎉');
          if (u.money < 50) return m.reply('Iuran arisan *$50*. Saldomu kurang!');
          u.money -= 50;
          A.anggota.push({ id: m.sender, nama: m.pushName || 'Anonim' });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🎉 KAMU IKUT ARISAN! (${A.anggota.length} orang)`,
            text: `Iuran $50 terbayar! 💰\nTotal kas: *$${A.anggota.length * 50}*\n\n_Pengundian bisa dilakukan setiap 7 hari._`,
            buttons: [
              { id: `${cfg.prefix[0]}arisan`, text: '📋 Status Arisan' },
              { id: `${cfg.prefix[0]}arisan undi`, text: '🎲 Undi Sekarang' }
            ]
          }, m.raw);
        }
        if (sub === 'undi') {
          if (A.anggota.length < 2) return m.reply('Minimal 2 orang untuk mengundi!');
          const sisa = (A.terakhir || 0) + 7 * 86400000 - Date.now();
          if (sisa > 0) return m.reply(`Undian berikutnya dalam *${Math.ceil(sisa / 86400000)} hari*! ⏳`);
          const menang = pick(A.anggota);
          const kas = A.anggota.length * 50;
          const wm = database.user(menang.id);
          wm.money += kas;
          A.terakhir = Date.now();
          A.anggota = [];
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🎊 PEMENANG ARISAN: ${menang.nama}!`,
            text: `🏆 *${menang.nama}* membawa pulang kas arisan *$${kas}!* 🎉\n\n_Arisan baru dimulai — ikut lagi dengan *arisan ikut*!_`,
            buttons: [
              { id: `${cfg.prefix[0]}arisan ikut`, text: '🎉 Ikut Arisan Baru' },
              { id: `${cfg.prefix[0]}transfer`, text: '💸 Transfer' }
            ],
            mentions: [menang.id]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🎉 ARISAN GRUP (${A.anggota.length} orang)`,
          text: `💰 Iuran: *$50/orang* | Kas: *$${A.anggota.length * 50}*\n👥 Anggota: ${A.anggota.map(x => x.nama).join(', ') || 'belum ada'}\n\n🎲 Undian setiap 7 hari — pemenang bawa pulang seluruh kas!`,
          buttons: [
            { id: `${cfg.prefix[0]}arisan ikut`, text: '🎉 Ikut ($50)' },
            { id: `${cfg.prefix[0]}arisan undi`, text: '🎲 Undi!' },
            { id: `${cfg.prefix[0]}bonusgrup`, text: '🎁 Bonus Grup' }
          ]
        }, m.raw);
      }
    },

    sedekah: {
      name: 'sedekah', desc: '🤲 Sedekah — berbagi rezeki, dapat pahala poin & keberuntungan!', usage: 'sedekah <jumlah>',
      category: 'ekonomi',
      alias: ['sedekahku', 'donasivirtual'],
      async run({ sock, m, args, db: database }) {
        const u = database.user(m.sender);
        const n = parseInt(args[0], 10);
        if (!Number.isFinite(n) || n < 10) return m.reply(`Sedekah minimal $10!\nContoh: *${cfg.prefix[0]}sedekah 100*\n\n🤲 Sedekah tidak mengurangi keberkahan — malah menambah!`);
        if (u.money < n) return m.reply('Saldomu tidak cukup untuk sedekah sebanyak itu.');
        u.money -= n;
        u.pahala = (u.pahala || 0) + Math.floor(n / 10);
        u.hokiSedekah = Date.now();
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `🤲 TERIMA KASIH, SEDEKAH $${n} DITERIMA!`,
          text: `Kamu telah berbagi *$${n}* 💝\n⭐ Pahala poin: *${u.pahala}*\n🍀 Bonus keberuntungan aktif 1 jam!\n\n_"Sedekah tidak pernah membuat seseorang miskin."_`,
          buttons: [
            { id: `${cfg.prefix[0]}sedekah 50`, text: '🤲 Sedekah Lagi' },
            { id: `${cfg.prefix[0]}doa`, text: '🤲 Doa' },
            { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' }
          ]
        }, m.raw);
      }
    },

    /* ===== GRUP ===== */
    setfotogrup: {
      name: 'setfotogrup', desc: '🖼️ Ganti Foto Profil Grup (admin) — reply foto baru!', usage: 'setfotogrup (reply foto)',
      category: 'grup',
      alias: ['fotogrup', 'setppgrup'],
      async run({ sock, m }) {
        const quoted = m.quoted;
        const img = quoted && (quoted.imageMessage || quoted.message?.imageMessage);
        if (!img) return m.reply('Reply/kirim foto dengan caption *setfotogrup* untuk mengganti foto grup!');
        try {
          const stream = await quoted.download ? await quoted.download() : null;
          await sock.updateProfilePicture(m.chat, stream || (await quoted.downloadMessage ? await quoted.downloadMessage() : null));
          return m.reply('✅ Foto profil grup berhasil diganti!');
        } catch (e) {
          return m.reply('⚠️ Gagal mengganti foto. Pastikan:\n1. Reply foto (bukan stiker)\n2. Bot adalah admin grup');
        }
      }
    },

    /* ===== FUN ===== */
    panggilan: {
      name: 'panggilan', desc: '💌 Nama Panggilan — generate panggilan sayang dari namamu!', usage: 'panggilan <nama>',
      category: 'fun',
      alias: ['panggilanku', 'namapanggilan'],
      async run({ sock, m, args }) {
        const nama = (args.join(' ') || m.pushName || 'Kamu');
        const A = nama.slice(0, Math.ceil(nama.length / 2));
        const B = nama.slice(Math.ceil(nama.length / 2));
        const akhiran = ['bubu', 'beb', 'cint', 'sayang', 'cewekku', 'cowokku', 'yang', 'kets', 'dede', 'kakak', 'bojo', 'ray'];
        const variasi = [
          `${A}${pick(akhiran)}`,
          `${nama}chan`,
          `${nama}kun`,
          `B${nama.slice(1)}`,
          `${nama}${pick(['2000', '07', 'zz', 'x', 'kecil'])}`,
          `${nama} ${pick(['Cantik', 'Ganteng', 'Kesayangan', 'Juara', 'Bintang'])}`,
          `M${nama.slice(1)}`
        ];
        return panel.sendInteractive(sock, m.chat, {
          title: `💌 PANGGILAN UNTUK ${nama.toUpperCase()}`,
          text: `Panggilan pilihan untuk *${nama}*:\n\n${variasi.map((v, i) => `${i + 1}. *${v}*`).join('\n')}\n\n_Pilih yang paling cocok!_ 💕`,
          buttons: [
            { id: `${cfg.prefix[0]}panggilan ${nama}`, text: '🔄 Generate Lagi' },
            { id: `${cfg.prefix[0]}akronim ${nama}`, text: '🔤 Akronim' },
            { id: `${cfg.prefix[0]}gombal`, text: '💕 Gombalan' }
          ]
        }, m.raw);
      }
    },

    shio: {
      name: 'shio', desc: '🐉 Shio Tionghoa — ramalan 12 shio harianmu!', usage: 'shio / shio <nama shio>',
      category: 'fun',
      alias: ['shiochina', 'chinazodiac'],
      async run({ sock, m, args }) {
        const SHIO = [
          ['🐀 Tikus', 'Cerdik & gesit', 'Peluang kecil jadi besar hari ini — perhatikan detail!'],
          ['🐂 Kerbau', 'Tekun & kuat', 'Hasil kerja kerasmu mulai terlihat. Jangan berhenti sekarang!'],
          ['🐅 Maca', 'Berani & karismatik', 'Energi kepemimpinanmu bersinar. Ambil inisiatif!'],
          ['🐇 Kelinci', 'Lembut & beruntung', 'Hari penuh kelembutan — seseorang akan baik padamu.'],
          ['🐉 Naga', 'Besar & berwibawa', 'Rezeki besar sedang menghampiri. Siapkan dirimu!'],
          ['🐍 Ular', 'Bijaksana & misterius', 'Intuisimu tajam hari ini. Ikuti kata hati.'],
          ['🐎 Kuda', 'Bebas & penuh semangat', 'Petualangan baru menanti. Gas!'],
          ['🐑 Kambing', 'Kreatif & tenang', 'Karya senimu akan dihargai. Tunjukkan!'],
          ['🐒 Monyet', 'Lucu & pintar', 'Masalah rumit bisa selesai dengan candaanmu.'],
          ['🐓 Ayam', 'Teliti & percaya diri', 'Kerapianmu membawa keberuntungan hari ini.'],
          ['🐕 Anjing', 'Setia & jujur', 'Kebaikanmu akan dibalas oleh seseorang.'],
          ['🐖 Babi', 'Murah hati & hoki', 'Rezeki nomplok menghampiri — bagikan sebagian! 🎉']
        ];
        const cari = (args.join(' ') || '').toLowerCase();
        const s = cari ? SHIO.find(x => x[0].toLowerCase().includes(cari) || x[2].toLowerCase().includes(cari)) : pick(SHIO);
        if (!s) return m.reply('Shio tidak ditemukan! Pilih: Tikus, Kerbau, Maca, Kelinci, Naga, Ular, Kuda, Kambing, Monyet, Ayam, Anjing, Babi.');
        return panel.sendInteractive(sock, m.chat, {
          title: `🐉 SHIO HARI INI: ${s[0]}`,
          text: `✨ Sifat: *${s[1]}*\n\n${s[2]}`,
          buttons: [
            { id: `${cfg.prefix[0]}shio`, text: '🔄 Shio Lain' },
            { id: `${cfg.prefix[0]}zodiak`, text: '🔮 Zodiak' },
            { id: `${cfg.prefix[0]}ramal`, text: '🔮 Ramalan' }
          ]
        }, m.raw);
      }
    },

    galeripuisi: {
      name: 'galeripuisi', desc: '🖼️ Galeri Puisi Grup — kumpulkan puisi member, tap untuk apresiasi!', usage: 'galeripuisi / galeripuisi kirim <judul>|<isi puisi>',
      category: 'fun',
      alias: ['galerikata', 'puisigrup'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.galeriPuisi = d.galeriPuisi || {};
        const G = d.galeriPuisi[m.chat] || [];
        d.galeriPuisi[m.chat] = G;
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'kirim' && arg.replace(/^kirim\s*/i, '').includes('|')) {
          const [judul, ...isi] = arg.replace(/^kirim\s*/i, '').split('|');
          if (G.length >= 40) G.shift();
          G.push({ oleh: m.pushName || 'Pujangga', judul: judul.trim(), isi: isi.join('|').trim(), tgl: tanggalStr(), suka: [] });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🖼️ PUISI MASUK GALERI: ${judul.trim()}`,
            text: `*${judul.trim()}*\n${isi.join('|').trim()}\n\n— ${m.pushName || 'Pujangga'} ✍️\n\n_Puisimu kini dipamerkan di galeri grup!_`,
            buttons: [
              { id: `${cfg.prefix[0]}galeripuisi`, text: '🖼️ Lihat Galeri' },
              { id: `${cfg.prefix[0]}puisi`, text: '📜 Inspirasi' }
            ]
          }, m.raw);
        }
        const p = G.length ? G[G.length - 1] : null;
        if (!p) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🖼️ GALERI PUISI GRUP',
            text: 'Galeri masih kosong! Kirim puisi pertamamu:\n\n*galeripuisi kirim Judul | baris 1 | baris 2 | baris 3*',
            buttons: [{ id: `${cfg.prefix[0]}puisi`, text: '📜 Inspirasi Puisi' }]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🖼️ GALERI PUISI (${G.length} karya)`,
          text: `*${p.judul}*\n${p.isi}\n\n— ${p.oleh}, ${p.tgl} • ❤️ ${p.suka.length} suka`,
          buttons: [
            { id: `${cfg.prefix[0]}galeripuisi suka`, text: '❤️ Suka!' },
            { id: `${cfg.prefix[0]}galeripuisi`, text: '➡️ Puisi Lain' },
            { id: `${cfg.prefix[0]}galeripuisi kirim `, text: '✍️ Kirim Puisimu' }
          ]
        }, m.raw);
      }
    },

    akronim: {
      name: 'akronim', desc: '🔤 Akronim Nama — kepanjangan kreatif dari namamu!', usage: 'akronim <nama>',
      category: 'fun',
      alias: ['akronimku', 'kepanjangan'],
      async run({ sock, m, args }) {
        const nama = (args.join(' ') || m.pushName || 'KAMU').toUpperCase().replace(/[^A-Z ]/g, '');
        const K = {
          A: ['Anggun', 'Ambisius', 'Ajaib', 'Adil'], B: ['Bahagia', 'Berani', 'Bijaksana', 'Bersinar'],
          C: ['Ceria', 'Cerdas', 'Cantik', 'Cekatan'], D: ['Dahsyat', 'Dermawan', 'Diandalkan', 'Dreamer'],
          E: ['Elegan', 'Energik', 'Ekstra', 'Emas'], F: ['Fantastis', 'Fenomenal', 'Favorit', 'Fun'],
          G: ['Gemilang', 'Ganteng', 'Gercep', 'Gaul'], H: ['Hebat', 'Hoki', 'Humble', 'Handal'],
          I: ['Istimewa', 'Inspiratif', 'Ikhlash', 'Indah'], J: ['Juara', 'Jenius', 'Jujur', 'Jempolan'],
          K: ['Keren', 'Kuat', 'Kreatif', 'Kece'], L: ['Luar biasa', 'Lucu', 'Loyal', 'Legendaris'],
          M: ['Memukau', 'Mantap', 'Menginspirasi', 'Menawan'], N: ['Nikmat', 'Narsis', 'Ngehits', 'Nurut'],
          O: ['Oke punya', 'Outstanding', 'Optimis', 'Ori'], P: ['Pemenang', 'Pintar', 'Peduli', 'Perfect'],
          Q: ['Qul', 'Queen', 'Quality', 'Quirky'], R: ['Ramah', 'Rajin', 'Rejeki', 'Romantis'],
          S: ['Spesial', 'Sabar', 'Super', 'Setia'], T: ['Terbaik', 'Tangguh', 'Top', 'Tulus'],
          U: ['Untung', 'Unggul', 'Unik', 'Upgrade'], V: ['Viral', 'Valid', 'Vibes', 'Victory'],
          W: ['Wonderful', 'Wangun', 'Wibawa', 'Win'], X: ['Xtra', 'Xcellent', 'Xciting', 'XoXo'],
          Y: ['Yes', 'Youthful', 'Yummy', 'Yuhuu'], Z: ['Zuper', 'Zahra', 'Zaman now', 'Zona juara']
        };
        const hasil = nama.split('').map(h => h === ' ' ? ' ' : `${h} = ${pick(K[h] || ['...'])}`).join('\n');
        return panel.sendInteractive(sock, m.chat, {
          title: `🔤 AKRONIM: ${nama}`,
          text: hasil + `\n\n_Itulah makna di balik namamu!_ ✨`,
          buttons: [
            { id: `${cfg.prefix[0]}akronim ${nama}`, text: '🔄 Versi Lain' },
            { id: `${cfg.prefix[0]}artinama ${nama}`, text: '📖 Arti Nama' },
            { id: `${cfg.prefix[0]}akrostik ${nama}`, text: '📜 Akrostik' }
          ]
        }, m.raw);
      }
    },

    kapannikah: {
      name: 'kapannikah', desc: '💍 Kapan Nikah? — jawaban legendaris untuk pertanyaan keluarga!', usage: 'kapannikah',
      category: 'fun',
      alias: ['kapannikahku', 'prediksinikah'],
      async run({ sock, m, args }) {
        const men = m.mentions && (m.mentions || [])[0];
        const target = men ? '@' + men.split('@')[0] : m.pushName || 'kamu';
        const tahun = new Date().getFullYear() + 1 + Math.floor(Math.random() * 8);
        const bulan = pick(['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember']);
        const tempat = pick(['taman bunga', 'pantai senja', 'gunung', 'gedung megah', 'rumah nenek', 'stadion', 'perpustakaan', 'pasar malam']);
        const anak = Math.floor(Math.random() * 4);
        return panel.sendInteractive(sock, m.chat, {
          title: `💍 RAMALAN NIKAH ${target.toUpperCase()}`,
          text: `📅 Pernikahan akan berlangsung: *${bulan} ${tahun}*\n📍 Di ${tempat}\n👶 Dikaruniai *${anak}* anak\n💘 Jodohnya: *${pick(['seseorang yang sudah lama dekat', 'teman masa kecil', 'orang yang belum kamu kenal', 'kenalan dari grup chat', 'anak dari teman orang tuamu'])}*\n\n_Konon katanya..._ 😂💍`,
          buttons: [
            { id: `${cfg.prefix[0]}kapannikah`, text: '🔄 Ramal Ulang' },
            { id: `${cfg.prefix[0]}cocok`, text: '💘 Uji Kecocokan' },
            { id: `${cfg.prefix[0]}ramal`, text: '🔮 Ramalan' }
          ],
          mentions: men ? [men] : []
        }, m.raw);
      }
    },

    /* ===== KUIS EDUKASI ===== */











};

module.exports = { category: 'tools', commands };
