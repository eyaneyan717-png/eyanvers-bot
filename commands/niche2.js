'use strict';
/* ============================================================
   🌙 EYANVERS IDE NICHE KREATIF II — 10 fitur unik gelombang 2
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');
const db = require('../lib/database');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const tanggalStr = () => new Date().toISOString().slice(0, 10);
const jamSekarang = () => new Date().getHours();

const PANTUN = [
  'Kalau ada jarum yang patah,\nJangan disimpan di dalam saku,\nKalau ada teman yang tersakiti,\nJangan disimpan di dalam hatiku',
  'Pergi ke pasar membeli duku,\nDuku dibeli untuk buah hati,\nKalau kamu sedang berduku,\nAku siap jadi tempat berlindung sejati',
  'Buah mangga manis rasanya,\nDimakan siang di atas kursi,\nKalau kamu merasa sendirianya,\nIngat ada aku yang selalu abadi',
  'Jalan-jalan ke kota Kediri,\nPulangnya bawa oleh-oleh,\nSenyummu itu obat penawar duniawi,\nMembuat hati ini selalu tenang dan tenteram',
  'Anak gajah minum air tebu,\nAir tebu diminum di tepi telaga,\nAku rela jadi pengikutmu,\nAsalkan kamu bahagia selamanya',
  'Beli ketan di warung Mak Enyak,\nDimakan bersama kopi hangat,\nKalau kamu sedang gelisah,\nDatang padaku, kita selesaikan pelan-pelan',
  'Buah naga merah warnanya,\nDibuat jus sangat menyegarkan,\nAku selalu mendoakanmu setiap waktunya,\nSemoga semua cita-citamu cepat terwujud',
  'Naik delman sambil bernyanyi,\nNyanyian merdu sampai ke desa,\nTerima kasih sudah menjadi teman sejati,\nSemoga persahabatan kita tak pernah sirna',
  'Pohon beringin rindang sekali,\nTempat berteduh di siang bolong,\nKalau hidupmu terasa sepi,\nPanggil saja aku, aku datang walau jauh beton',
  'Makan sate enak sekali,\nDitambah bumbu kacang istimewa,\nKamu itu teman paling berarti,\nSemoga Tuhan selalu menjaga kita',
  'Perahu berlayar ke pulau seberang,\nPulangnya membawa mutiara,\nKalau kamu sedang kehilangan arah,\nMari kita jalan bersama-sama',
  'Hujan turun di sore hari,\nBunyi petir sangat menggelegar,\nAku bangga punya teman seperti dirimu ini,\nSemoga kita berteman sampai menua'
];

const CUACA = [
  ['☀️ Cerah Berbunga', 'Langit hatimu biru sempurna, bunga-bunga bermekaran di setiap sudut. Hari ini, cinta sedang berpihak padamu.', 'Sempatkan menghubungi orang terkasih — energimu sedang hangat!'],
  ['🌧️ Hujan Kenangan', 'Gerimis mengenang datang perlahan. Setiap tetes membawa wajah-wajah lama yang pernah singgah.', 'Dengarkan lagu favoritmu — biarkan kenangan lewat dengan manis.'],
  ['⛅ Mendung Rindu', 'Awan tipis menutupi hati, tidak hujan tapi tidak juga cerah. Ada sesuatu yang kurang hari ini.', 'Kirim pesan pada seseorang yang kamu rindukan.'],
  ['⛈️ Badai Semangat', 'Petir menyambar-nyambar — energimu luar biasa! Tidak ada yang bisa menghentikanmu hari ini.', 'Waktunya mengerjakan hal yang selama ini kamu tunda!'],
  ['🌈 Pelangi Harapan', 'Setelah hujan semalam, pelangi besar muncul di hatimu. Semua akan baik-baik saja.', 'Buat rencana baru — semesta sedang mendukungmu.'],
  ['❄️ Salju Kesendirian', 'Sunyi dan putih. Hari ini hatimu ingin ditemani, bukan disuruh kuat.', 'Rawat dirimu sendiri dulu hari ini — itu bukan egois.'],
  ['🔥 Panas Cemburu', 'Suhu hatimu naik drastis! Ada sedikit api kecil yang perlu didinginkan.', 'Tarik napas dalam-dalam sebelum mengambil keputusan.'],
  ['🌙 Tenang Berbintang', 'Malam yang damai penuh bintang. Hatimu tenang, pikiranmu jernih.', 'Sempatkan berterima kasih untuk 3 hal hari ini.']
];

const REINKARNASI = [
  ['👑 Raja Majapahit', 'Abad ke-14, Jawa Timur', 'Kamu memimpin kerajaan besar dengan kebijaksanaan. Bekal untukmu sekarang: jiwa pemimpin alami.'],
  ['⛵ Pedagang Samudra Pasai', 'Abad ke-13, Aceh', 'Kamu berlayar antar pulau membawa rempah dan cerita. Bekal untukmu sekarang: kemampuan bergaul dengan siapa pun.'],
  ['💃 Penari Keraton Solo', 'Abad ke-19, Jawa Tengah', 'Gerakmu membius seluruh istana. Bekal untukmu sekarang: rasa seni yang tinggi.'],
  ['⚔️ Pendekar Siliwangi', 'Abad ke-15, Jawa Barat', 'Kamu membela yang lemah di kaki gunung. Bekal untukmu sekarang: keberanian membela kebenaran.'],
  ['🎣 Nelayan Banda', 'Abad ke-16, Maluku', 'Laut adalah rumahmu, mutiara adalah rezekimu. Bekal untukmu sekarang: kesabaran menunggu waktu terbaik.'],
  ['🌸 Permaisuri Sriwijaya', 'Abad ke-8, Sumatera', 'Kamu mendampingi penguasa jalur sutra maritim. Bekal untukmu sekarang: pesona dan diplomasi.'],
  ['🧘 Biksu Borobudur', 'Abad ke-8, Jawa Tengah', 'Kamu mengukir doa di batu yang abadi. Bekal untukmu sekarang: ketenangan batin.'],
  ['🕌 Murid Wali Songo', 'Abad ke-15, Jawa', 'Kamu menyebarkan kebaikan lewat wayang dan tembang. Bekal untukmu sekarang: kemampuan menasehati dengan lembut.'],
  ['🧳 Pedagang Gujarat di Aceh', 'Abad ke-13, Aceh', 'Kamu membawa rempah dan kain dari negeri jauh. Bekal untukmu sekarang: jiwa petualang dan adaptasi.'],
  ['🔫 Jagoan Betawi', 'Abad ke-19, Batavia', 'Kamu membela wong cilik dengan jurus silatmu. Bekal untukmu sekarang: solidaritas dan humor.'],
  ['🐚 Putri Laut Banda', 'Abad ke-16, Maluku', 'Kamu dikenal penyu laut karena kebaikanmu pada nelayan. Bekal untukmu sekarang: kasih sayang tanpa syarat.'],
  ['🔥 Pandai Besi Majapahit', 'Abad ke-13, Jawa', 'Kamu menempa keris pusaka kerajaan. Bekal untukmu sekarang: ketelitian dan kreativitas tangan.']
];

const HUKUMAN = [
  'Wajib traktir semua member es teh hari ini 🧋',
  'Dipanggil "Yang Mulia" oleh semua member selama 24 jam 👑',
  'Harus mengirim 5 pujian tulus untuk member lain 💐',
  'Wajib menulis pantun permintaan maaf 📜',
  'Menjadi MC grup selama 1 hari 🎤',
  'Wajib update status WA paling memalukan (yang aman ya) 😂',
  'Membacakan doa/dzikir untuk grup malam ini 🤲',
  'Wajib memberi 3 alasan kenapa grup ini luar biasa ✨'
];

const KATA_RAHASIA = ['PETUALANG', 'KEBEBASAN', 'PERSAHABATAN', 'KEBERANIAN', 'KEINDAHAN', 'SEMANGAT', 'KEAJAIBAN', 'KETULUSAN', 'PERJUANGAN', 'KEBAHAGIAAN', 'KEBIJAKSANAAN', 'CITA_CITA'];

function caesarEncrypt(text, shift) {
  return text.split('').map(c => {
    const code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCharCode(((code - 65 + shift) % 26) + 65);
    return c;
  }).join('');
}

const commands = {
    kronik: {
      name: 'kronik', desc: '📜 Kronik Grup — timeline kenangan bersejarah grup ini!', usage: 'kronik / kronik catat <momen>',
      alias: ['kronikgrup', 'timelinegrup'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.kronik = d.kronik || {};
        const K = d.kronik[m.chat] || [];
        d.kronik[m.chat] = K;
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'catat' && arg.replace(/^catat\s*/i, '')) {
          if (K.length >= 50) K.shift();
          K.push({ oleh: m.pushName || 'Anonim', momen: arg.replace(/^catat\s*/i, ''), tgl: tanggalStr() });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '📜 MOMEN TERCATAT DI KRONIK!',
            text: `"_${arg.replace(/^catat\s*/i, '')}_"\n— ${m.pushName || 'Anonim'}, ${tanggalStr()}\n\n_Ini akan menjadi sejarah grup kita!_ 🏛️`,
            buttons: [
              { id: `${cfg.prefix[0]}kronik`, text: '📜 Lihat Kronik' },
              { id: `${cfg.prefix[0]}bukutamu`, text: '📕 Buku Tamu' }
            ]
          }, m.raw);
        }
        const isi = K.length
          ? K.slice(-8).reverse().map((x, i) => `📅 *${x.tgl}* — ${x.oleh}\n${x.momen}`).join('\n\n')
          : 'Kronik masih kosong. Catat momen pertama! 📜';
        return panel.sendInteractive(sock, m.chat, {
          title: `📜 KRONIK GRUP (${K.length} momen)`,
          text: isi,
          buttons: [
            { id: `${cfg.prefix[0]}kronik catat `, text: '✍️ Catat Momen' },
            { id: `${cfg.prefix[0]}kapsulwaktu`, text: '🕰️ Time Capsule' },
            { id: `${cfg.prefix[0]}bukutamu`, text: '📕 Buku Tamu' }
          ]
        }, m.raw);
      }
    },

    ruangrahasia: {
      name: 'ruangrahasia', desc: '💌 Ruang Rahasia 1 Menit — bisikan anonim yang musnah otomatis!', usage: 'ruangrahasia <isi rahasia>',
      alias: ['rahasia1menit', 'ruangsepi'],
      async run({ sock, m, args, arg }) {
        const isi = arg || '';
        if (!isi) {
          return panel.sendInteractive(sock, m.chat, {
            title: '💌 RUANG RAHASIA',
            text: 'Tulis rahasia atau perasaanmu — dikirim *secara anonim* dan *musnah permanen dalam 60 detik!* 💨\n\nContoh: *' + cfg.prefix[0] + 'ruangrahasia Aku sebenarnya kangen banget...*\n\n_Tidak ada yang tahu siapa pengirimnya. Tidak ada yang tersisa._',
            buttons: [{ id: `${cfg.prefix[0]}ruangrahasia Aku menulis ini sambil tersenyum tipis.`, text: '💌 Contoh Kirim' }]
          }, m.raw);
        }
        const pesan = await sock.sendMessage(m.chat, {
          text: `💌 *RAHASIA ANONIM*\n\n"${isi}"\n\n_💨 Pesan ini akan musnah permanen dalam 60 detik..._`
        });
        setTimeout(async () => {
          try {
            await sock.sendMessage(m.chat, { delete: pesan.key });
            await sock.sendMessage(m.chat, { text: '💨 *Rahasia telah musnah selamanya.* Tidak ada yang tersisa... kecuali perasaan yang membacanya.' });
          } catch (_) {}
        }, 60 * 1000);
        return {};
      }
    },

    petisi: {
      name: 'petisi', desc: '✊ Petisi Digital — buat petisi, kumpulkan tanda tangan member!', usage: 'petisi / petisi buat <judul> / petisi setuju',
      alias: ['petisidigital', 'tandatanganpetisi'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.petisi = d.petisi || {};
        const P = d.petisi[m.chat];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'buat' && arg.replace(/^buat\s*/i, '')) {
          d.petisi[m.chat] = { judul: arg.replace(/^buat\s*/i, ''), ttd: [{ id: m.sender, nama: m.pushName || 'Anonim' }], oleh: m.pushName || 'Anonim', tgl: tanggalStr() };
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '✊ PETISI DIBUAT!',
            text: `*"${arg.replace(/^buat\s*/i, '')}"*\n\nOleh: ${m.pushName || 'Anonim'} • ${tanggalStr()}\n✍️ Tanda tangan: *1*\n\n_Ajak member lain menandatangani!_`,
            buttons: [
              { id: `${cfg.prefix[0]}petisi setuju`, text: '✍️ Saya Setuju!' },
              { id: `${cfg.prefix[0]}petisi`, text: '📋 Lihat Petisi' }
            ]
          }, m.raw);
        }
        if (!P) {
          return panel.sendInteractive(sock, m.chat, {
            title: '✊ PETISI DIGITAL',
            text: 'Buat petisi untuk grupmu! Kumpulkan tanda tangan sebanyak-banyaknya.\n\nContoh: *' + cfg.prefix[0] + 'petisi buat Wajib libur dari tugas grup selama sehari!*',
            buttons: [{ id: `${cfg.prefix[0]}petisi buat Wajib ada hari bebas tugas untuk semua member!`, text: '✊ Buat Contoh' }]
          }, m.raw);
        }
        if (sub === 'setuju') {
          if (P.ttd.some(x => x.id === m.sender)) return m.reply('Kamu sudah menandatangani petisi ini! ✊');
          P.ttd.push({ id: m.sender, nama: m.pushName || 'Anonim' });
          database.save();
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `✊ PETISI (${P.ttd.length} tanda tangan)`,
          text: `*"${P.judul}"*\n\nOleh: ${P.oleh} • ${P.tgl}\n✍️ Pendukung: *${P.ttd.length}* orang\n${P.ttd.slice(-6).map(x => '• ' + x.nama).join('\n')}`,
          buttons: [
            { id: `${cfg.prefix[0]}petisi setuju`, text: '✍️ Saya Setuju!' },
            { id: `${cfg.prefix[0]}petisi buat `, text: '✊ Petisi Baru' }
          ],
          mentions: P.ttd.slice(-6).map(x => x.id)
        }, m.raw);
      }
    },

    cuacahati: {
      name: 'cuacahati', desc: '🌦️ Ramalan Cuaca Hati — prakiraan emosional harianmu!', usage: 'cuacahati',
      alias: ['cuacahari', 'prakiraanhati'],
      async run({ sock, m }) {
        const c = pick(CUACA);
        return panel.sendInteractive(sock, m.chat, {
          title: `🌦️ CUACA HATI HARI INI: ${c[0]}`,
          text: `${c[1]}\n\n💡 *Saran:* ${c[2]}`,
          buttons: [
            { id: `${cfg.prefix[0]}cuacahati`, text: '🔄 Cek Ulang' },
            { id: `${cfg.prefix[0]}mood`, text: '😊 Catat Mood' },
            { id: `${cfg.prefix[0]}afirmasi`, text: '✨ Afirmasi' }
          ]
        }, m.raw);
      }
    },

    duelpantun: {
      name: 'duelpantun', desc: '📜 Duel Pantun — duel pantun seru, pemenang dipilih grup!', usage: 'duelpantun @user / duelpantun vote a|b / duelpantun selesai',
      alias: ['adupantun', 'pantunbattle'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.duelPantun = d.duelPantun || {};
        const S = d.duelPantun[m.chat];
        const sub = (args[0] || '').toLowerCase();
        const men = m.mentions && (m.mentions || [])[0];
        if (sub === 'selesai' && S) {
          const vA = S.votes.a.length;
          const vB = S.votes.b.length;
          const menang = vA === vB ? null : (vA > vB ? S.p1 : S.p2);
          if (menang) {
            const u = database.user(menang.id);
            u.money += 50;
            database.save();
          }
          delete d.duelPantun[m.chat];
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `📜 HASIL DUEL: ${vA} vs ${vB}`,
            text: menang
              ? `🏆 Pemenang: *${menang.nama}* (+$50)!\n\n_Pantunnya paling memikat hati juri (grup)!_`
              : `🤝 Seri! Keduanya sama-sama memikat. Hadiah hiburan untuk semua!`,
            buttons: [
              { id: `${cfg.prefix[0]}duelpantun`, text: '📜 Duel Baru' },
              { id: `${cfg.prefix[0]}pantun`, text: '🎭 Pantun Random' }
            ],
            mentions: [S.p1.id, S.p2.id]
          }, m.raw);
        }
        if (S && (sub === 'vote' || sub === 'a' || sub === 'b')) {
          const p = (sub === 'vote' ? (args[1] || '') : sub).toLowerCase();
          if (!['a', 'b'].includes(p)) return m.reply('Vote: *duelpantun vote a* atau *vote b*');
          for (const k of ['a', 'b']) S.votes[k] = S.votes[k].filter(id => id !== m.sender);
          S.votes[p].push(m.sender);
          database.save();
          return m.reply(`🗳️ Vote kamu untuk *Pantun ${p.toUpperCase()}*! Sementara: A=${S.votes.a.length} vs B=${S.votes.b.length}`);
        }
        if (men) {
          d.duelPantun[m.chat] = {
            p1: { id: m.sender, nama: m.pushName || 'Pemain 1' },
            p2: { id: men, nama: '@' + men.split('@')[0] },
            votes: { a: [], b: [] }
          };
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '📜 TANTANGAN DUEL PANTUN!',
            text: `*${m.pushName || 'Pemain 1'}* menantang *@${men.split('@')[0]}* berduel pantun!\n\n_Ketik *duelpantun terima* untuk memulai duel!_`,
            buttons: [
              { id: `${cfg.prefix[0]}duelpantun terima`, text: '⚔️ Terima Tantangan!' },
              { id: `${cfg.prefix[0]}duelpantun selesai`, text: '❌ Batal' }
            ],
            mentions: [men]
          }, m.raw);
        }
        if (S && sub === 'terima') {
          const pantunA = pick(PANTUN);
          const pantunB = pick(PANTUN);
          S.pantunA = pantunA;
          S.pantunB = pantunB;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '📜 DUEL PANTUN DIMULAI!',
            text: `*PANTUN A — ${S.p1.nama}:*\n${pantunA}\n\n*PANTUN B — ${S.p2.nama}:*\n${pantunB}\n\n🗳️ *Vote pantun terbaik di bawah!*\nSementara: A=${S.votes.a.length} vs B=${S.votes.b.length}`,
            buttons: [
              { id: `${cfg.prefix[0]}duelpantun vote a`, text: '🅰️ Pantun A!' },
              { id: `${cfg.prefix[0]}duelpantun vote b`, text: '🅱️ Pantun B!' },
              { id: `${cfg.prefix[0]}duelpantun selesai`, text: '🏆 Hitung Suara' }
            ],
            mentions: [S.p1.id, S.p2.id]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '📜 DUEL PANTUN',
          text: 'Tantang teman berduel pantun! Bot membuatkan pantun untuk keduanya, lalu *grup memilih yang terbaik!* 🏆\n\nPemenang dapat *$50!*',
          buttons: [{ id: `${cfg.prefix[0]}pantun`, text: '🎭 Pantun Random' }]
        }, m.raw);
      }
    },

    pohonharapan: {
      name: 'pohonharapan', desc: '🌳 Pohon Harapan — gantung harapanmu, pohon tumbuh bersama grup!', usage: 'pohonharapan / pohonharapan <harapan>',
      alias: ['pohonimpian', 'wish'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.pohon = d.pohon || {};
        const W = d.pohon[m.chat] || [];
        d.pohon[m.chat] = W;
        if (arg) {
          if (W.length >= 30) W.shift();
          W.push({ dari: m.pushName || 'Anonim', harapan: arg, tgl: tanggalStr() });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🍃 HARAPAN TERTANCAP DI POHON! (${W.length})`,
            text: `"_${arg}_"\n— ${m.pushName || 'Anonim'}\n\n_Pohon harapan grup tumbuh subur! Semoga terkabul._ 🌳✨`,
            buttons: [
              { id: `${cfg.prefix[0]}pohonharapan`, text: '🌳 Lihat Pohon' },
              { id: `${cfg.prefix[0]}cuacahati`, text: '🌦️ Cuaca Hati' }
            ]
          }, m.raw);
        }
        const daun = '🍃'.repeat(Math.min(12, Math.max(1, Math.ceil(W.length / 2))));
        const tampil = W.length
          ? W.slice(-6).reverse().map(x => `🍃 *${x.dari}* (${x.tgl})\n"${x.harapan}"`).join('\n\n')
          : 'Pohon masih gundul... gantung harapan pertama! 🌱';
        return panel.sendInteractive(sock, m.chat, {
          title: `🌳 POHON HARAPAN (${W.length} harapan)`,
          text: `${daun}\n${tampil}`,
          buttons: [
            { id: `${cfg.prefix[0]}pohonharapan `, text: '🍃 Gantung Harapan' },
            { id: `${cfg.prefix[0]}doa`, text: '🤲 Doa' }
          ]
        }, m.raw);
      }
    },

    pengadilan: {
      name: 'pengadilan', desc: '⚖️ Pengadilan Grup — sidang seru, member jadi juri!', usage: 'pengadilan @user <tuduhan> / pengadilan vote ya|tidak / pengadilan putusan',
      alias: ['sidanggrup', 'mahkamah'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.sidang = d.sidang || {};
        const S = d.sidang[m.chat];
        const sub = (args[0] || '').toLowerCase();
        const men = m.mentions && (m.mentions || [])[0];
        if (sub === 'putusan' && S) {
          const ya = S.votes.ya.length;
          const tidak = S.votes.tidak.length;
          const bersalah = ya > tidak;
          delete d.sidang[m.chat];
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `⚖️ PUTUSAN: ${bersalah ? 'BERSALAH!' : 'BEBAS!'} (${ya} vs ${tidak})`,
            text: bersalah
              ? `Tersangka *${S.tersangka}* dinyatakan *BERSALAH* atas tuduhan: "${S.tuduhan}"\n\n🔨 *Hukuman:* ${pick(HUKUMAN)}`
              : `Tersangka *${S.tersangka}* dinyatakan *BEBAS* dari tuduhan: "${S.tuduhan}"\n\n🕊️ _Keadilan ditegakkan! Tersangka wajib dipuji 3 kali sebagai gantinya._`,
            buttons: [
              { id: `${cfg.prefix[0]}pengadilan`, text: '⚖️ Sidang Baru' },
              { id: `${cfg.prefix[0]}detektif`, text: '🕵️ Detektif' }
            ],
            mentions: [S.idTersangka]
          }, m.raw);
        }
        if (S && (sub === 'vote' || sub === 'ya' || sub === 'tidak')) {
          const p = (sub === 'vote' ? (args[1] || '') : sub).toLowerCase();
          if (!['ya', 'tidak'].includes(p)) return m.reply('Vote: *pengadilan vote ya* (bersalah) atau *vote tidak* (bebas)');
          for (const k of ['ya', 'tidak']) S.votes[k] = S.votes[k].filter(id => id !== m.sender);
          S.votes[p].push(m.sender);
          database.save();
          return m.reply(`🗳️ Vote: *${p === 'ya' ? 'BERSALAH' : 'BEBAS'}*! Sementara: ${S.votes.ya.length} bersalah vs ${S.votes.tidak.length} bebas`);
        }
        if (men && args.length > 1) {
          const tuduhan = arg.replace(/@\d+/g, '').trim();
          d.sidang[m.chat] = {
            idTersangka: men,
            tersangka: '@' + men.split('@')[0],
            tuduhan: tuduhan || 'ketahuan menyimpan snack sendirian',
            votes: { ya: [], tidak: [] }
          };
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '⚖️ SIDANG DIMULAI!',
            text: `*Hakim:* ${m.pushName || 'Anonim'}\n*Tersangka:* @${men.split('@')[0]}\n*Tuduhan:* "${tuduhan}"\n\nPara juri (member grup), tentukan nasib tersangka! 👇`,
            buttons: [
              { id: `${cfg.prefix[0]}pengadilan vote ya`, text: '🔴 BERSALAH!' },
              { id: `${cfg.prefix[0]}pengadilan vote tidak`, text: '🟢 BEBAS!' },
              { id: `${cfg.prefix[0]}pengadilan putusan`, text: '🔨 Baca Putusan' }
            ],
            mentions: [men]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '⚖️ PENGADILAN GRUP',
          text: 'Bawa seseorang ke "pengadilan" untuk tuduhan kocak! Member lain jadi juri.\n\nContoh: *' + cfg.prefix[0] + 'pengadilan @teman ketahuan makan snack sendirian!*\n\n_Semua untuk seru-seruan!_ 😂',
          buttons: [{ id: `${cfg.prefix[0]}detektif`, text: '🕵️ Main Detektif' }]
        }, m.raw);
      }
    },

    bisikanmalam: {
      name: 'bisikanmalam', desc: '🕯️ Bisikan Malam — pesan anonim puisi, hanya muncul pukul 20.00–04.00!', usage: 'bisikanmalam / bisikanmalam <isi>',
      alias: ['bisikan', 'malamhari'],
      async run({ sock, m, args, arg, db: database }) {
        const jam = jamSekarang();
        const malam = jam >= 20 || jam < 4;
        const d = database.load();
        d.bisikan = d.bisikan || [
          { isi: 'Ada rindu yang tidak sempat tersampaikan malam ini...', tgl: '2026-12-01' },
          { isi: 'Bintang paling terang malam ini mungkin sedang tersenyum untukmu.', tgl: '2026-12-05' }
        ];
        if (!malam) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🕯️ BISIKAN MALAM',
            text: `Matahari masih terlalu tinggi... ☀️\n\nBisikan hanya muncul antara *20.00 – 04.00*.\n\n_Kembali lagi saat malam tiba — ada rahasia yang menunggu untuk dibisikkan._ 🌙`,
            buttons: [
              { id: `${cfg.prefix[0]}renungan`, text: '🌙 Renungan' },
              { id: `${cfg.prefix[0]}cuacahati`, text: '🌦️ Cuaca Hati' }
            ]
          }, m.raw);
        }
        if (arg) {
          if (d.bisikan.length >= 50) d.bisikan.shift();
          d.bisikan.push({ isi: arg, tgl: tanggalStr() });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🕯️ BISIKANMU TERLEPAS KE MALAM',
            text: `"_${arg}_"\n\n_Bisikanmu kini menjadi bagian dari malam ini..._ 🌌`,
            buttons: [{ id: `${cfg.prefix[0]}bisikanmalam`, text: '🕯️ Bisikan Lain' }]
          }, m.raw);
        }
        const b = pick(d.bisikan);
        return panel.sendInteractive(sock, m.chat, {
          title: '🕯️ BISIKAN MALAM INI',
          text: `"_${b.isi}_"\n\n— Bisikan anonim, ${b.tgl} 🌌\n\n_Kirim bisikanmu: *bisikanmalam <isi>*_`,
          buttons: [
            { id: `${cfg.prefix[0]}bisikanmalam`, text: '🕯️ Bisikan Lain' },
            { id: `${cfg.prefix[0]}ruangrahasia`, text: '💌 Ruang Rahasia' },
            { id: `${cfg.prefix[0]}puisi`, text: '📜 Puisi' }
          ]
        }, m.raw);
      }
    },

    koderahasia: {
      name: 'koderahasia', desc: '🔐 Kode Rahasia Harian — pecahkan sandi hari ini!', usage: 'koderahasia / koderahasia <jawaban>',
      alias: ['sandirahasia', 'cipher'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        const tgl = tanggalStr();
        const seed = tgl.split('-').reduce((a, x) => a + parseInt(x, 10), 0);
        const kata = KATA_RAHASIA[seed % KATA_RAHASIA.length];
        const shift = (seed % 12) + 1;
        const sandi = caesarEncrypt(kata, shift);
        {
          const jawab = (args[0] || '').toUpperCase().replace(/[^A-Z]/g, '');
          if (jawab === 'PETUNJUK') {
            return m.reply(`💡 Petunjuk: kata ini dimulai dengan huruf *${kata[0]}*, berjumlah ${kata.length} huruf, dan berhubungan dengan hal positif!`);
          }
          if (jawab) {
            const u = database.user(m.sender);
            u.kodeRahasia = u.kodeRahasia || {};
            if (u.kodeRahasia[tgl]) return m.reply('Kamu sudah memecahkan kode rahasia hari ini! ✅');
            if (jawab === kata) {
              u.kodeRahasia[tgl] = true;
              u.money += 100;
              database.save();
              return panel.sendInteractive(sock, m.chat, {
                title: '🔐 KODE TERPECAHKAN! +$100',
                text: `Jawaban: *${kata}* ✅\nSandi: ${sandi} (geser ${shift})\n💵 Bonus: $100\n\n_Kode baru hadir setiap hari!_`,
                buttons: [
                  { id: `${cfg.prefix[0]}koderahasia`, text: '🔐 Info Kode' },
                  { id: `${cfg.prefix[0]}wordle`, text: '🟩 Wordle' }
                ]
              }, m.raw);
            }
            return m.reply(`❌ Salah! Sandi hari ini: *${sandi}*\nCoba lagi atau minta petunjuk!`);
          }
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🔐 KODE RAHASIA HARI INI`,
          text: `Sandi Caesar hari ini:\n\n*${sandi}*\n\n🔍 Ini adalah kata *${kata.length} huruf* yang dienkripsi dengan *geser huruf ${shift}*\n(A→geser ${shift}, dst)\n\nKetik: *${cfg.prefix[0]}koderahasia <jawaban>*\nHadiah: *$100!* 💰`,
          buttons: [
            { id: `${cfg.prefix[0]}koderahasia petunjuk`, text: '💡 Petunjuk' },
            { id: `${cfg.prefix[0]}hash`, text: '#️⃣ Hash' }
          ]
        }, m.raw);
      }
    },

    reinkarnasi: {
      name: 'reinkarnasi', desc: '🔮 Siapa Kamu di Masa Lalu? — kehidupan lampau versimu!', usage: 'reinkarnasi',
      alias: ['masalaluku', 'kehidupanlalu'],
      async run({ sock, m }) {
        const r = pick(REINKARNASI);
        return panel.sendInteractive(sock, m.chat, {
          title: `🔮 MASA LALUMU: ${r[0]}`,
          text: `*Era:* ${r[1]}\n\n${r[2]}\n\n_Reinkarnasi versi seru — siapa tahu ada benang merahnya!_ ✨`,
          buttons: [
            { id: `${cfg.prefix[0]}reinkarnasi`, text: '🔄 Lihat Lagi' },
            { id: `${cfg.prefix[0]}cekkhodam`, text: '🔮 Cek Khodam' },
            { id: `${cfg.prefix[0]}primbon`, text: '📜 Primbon' }
          ]
        }, m.raw);
      }
    }
};

module.exports = { category: '🌟 Fitur Spesial', commands };
