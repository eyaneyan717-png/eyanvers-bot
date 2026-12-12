/* ============ GAME 6: SILANGKATA (TTS), ANAGRAM, TEMBAK ============ */
const TTS_SETS = [
  { tema: 'Buah & Sayur', petunjuk: [
    { no: 1, a: 'Menyilang', q: 'Buah kuning raja hutan', j: 'DURIAN' },
    { no: 2, a: 'Menurun', q: 'Sayur panjang hijau untuk lalapan', j: 'TIMUN' },
    { no: 3, a: 'Menyilang', q: 'Buah merah kecil bijinya di luar', j: 'STROBERI' },
    { no: 4, a: 'Menurun', q: 'Umbi oranye kelinci suka', j: 'WORTEL' },
    { no: 5, a: 'Menyilang', q: 'Buah tropis berduri tapi manis', j: 'NENAS' },
    { no: 6, a: 'Menurun', q: 'Sayur hijau Popeye favorit', j: 'BAYAM' },
  ]},
  { tema: 'Alat & Benda', petunjuk: [
    { no: 1, a: 'Menyilang', q: 'Alat tulis untuk menghapus', j: 'PENGHAPUS' },
    { no: 2, a: 'Menurun', q: 'Wadah minum dari logam tahan panas', j: 'TERMOS' },
    { no: 3, a: 'Menyilang', q: 'Alat memotong kertas', j: 'GUNTING' },
    { no: 4, a: 'Menurun', q: 'Sumber cahaya saat mati lampu', j: 'LILIN' },
    { no: 5, a: 'Menyilang', q: 'Alat menunjuk arah utara', j: 'KOMPAS' },
    { no: 6, a: 'Menurun', q: 'Alat memasak nasi listrik', j: 'MAGICOM' },
  ]},
  { tema: 'Sains', petunjuk: [
    { no: 1, a: 'Menyilang', q: 'Planet terdekat matahari', j: 'MERKURIUS' },
    { no: 2, a: 'Menurun', q: 'Hewan mamalia terbesar di laut', j: 'PAUS' },
    { no: 3, a: 'Menyilang', q: 'Alat mengukur suhu tubuh', j: 'TERMOMETER' },
    { no: 4, a: 'Menurun', q: 'Proses tumbuhan membuat makanan', j: 'FOTOSINTESIS' },
    { no: 5, a: 'Menyilang', q: 'Zat yang kita hirup untuk hidup', j: 'OKSIGEN' },
    { no: 6, a: 'Menurun', q: 'Planet dengan cincin terkenal', j: 'SATURNUS' },
  ]},
  { tema: 'Indonesia', petunjuk: [
    { no: 1, a: 'Menyilang', q: 'Ibu kota Jawa Timur', j: 'SURABAYA' },
    { no: 2, a: 'Menurun', q: 'Tari dari Bali dengan gerakan mata', j: 'KECAK' },
    { no: 3, a: 'Menyilang', q: 'Alat musik pukul bilah kayu khas Betawi', j: 'GAMBANG' },
    { no: 4, a: 'Menurun', q: 'Gunung tertinggi di Jawa', j: 'SEMERU' },
    { no: 5, a: 'Menyilang', q: 'Makanan khas Padang bersantan pedas', j: 'RENDANG' },
    { no: 6, a: 'Menurun', q: 'Danau vulkanik terbesar di Sumatra', j: 'TOBA' },
  ]},
];
const ANAGRAM_KATA = ['KOMPUTER', 'JENDELA', 'PELAJARAN', 'KUPU-KUPU', 'PELANGI', 'BINTANG', 'SAHABAT', 'KESEHATAN', 'PERPUSTAKAAN', 'LEMBARAN', 'PETUALANGAN', 'KEAJAIBAN', 'MATAHARI', 'BULAN', 'GEMBIRA', 'SUASANA', 'KEHIDUPAN', 'PERMAINAN', 'KEINDAHAN', 'SEMANGAT'];
const acak = (s) => { const a = s.split(''); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a.join(''); };
const ttsState = new Map(), anaState = new Map(), tembakState = new Map();

module.exports = {
  category: 'game',
  commands: [
    {
      name: 'silangkata', desc: '🔤 Teka teki silang — jawab petunjuknya!', usage: 'silangkata / silangkata jawab 1 durian / silangkata petunjuk',
      alias: ['katasilang', 'tekatekisilang'],
      async run({ sock, m, args, arg, db, cfg }) {
        const s = ttsState.get(m.chat) || { set: Math.floor(Math.random() * TTS_SETS.length), benar: new Set() };
        ttsState.set(m.chat, s);
        const set = TTS_SETS[s.set];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'jawab') {
          const no = parseInt(args[1]); const jwb = args.slice(2).join(' ').toUpperCase().trim();
          const cl = set.petunjuk.find(p => p.no === no);
          if (!cl) return m.reply('Nomor petunjuk tidak ada. Lihat daftar: *' + cfg.prefix[0] + 'silangkata*');
          if (s.benar.has(no)) return m.reply('Petunjuk ' + no + ' sudah terjawab ✅');
          if (jwb === cl.j) {
            s.benar.add(no);
            if (s.benar.size >= set.petunjuk.length) {
              db.user(m.sender).money += 150; db.saveNow(); ttsState.delete(m.chat);
              return sock.sendMessage(m.chat, { text: '🎉 *SILANGKATA SELESAI!* Semua petunjuk terjawab!\n💰 +$150\n\nKetik *' + cfg.prefix[0] + 'silangkata* untuk teka teki baru.' }, { quoted: m.raw });
            }
            return m.reply('✅ Benar! (' + s.benar.size + '/' + set.petunjuk.length + ' terjawab)');
          }
          return m.reply('❌ Kurang tepat. Coba lagi!');
        }
        if (sub === 'petunjuk') {
          const belum = set.petunjuk.filter(p => !s.benar.has(p.no));
          if (!belum.length) return m.reply('Semua sudah terjawab!');
          const cl = belum[0];
          return m.reply('💡 *Petunjuk no ' + cl.no + ':* Huruf pertama = *' + cl.j[0] + '*, panjang ' + cl.j.length + ' huruf');
        }
        let teks = '🔤 *SILANGKATA — ' + set.tema + '*\n\n';
        for (const p of set.petunjuk) {
          teks += (s.benar.has(p.no) ? '✅' : '⬜') + ' *No ' + p.no + ' (' + p.a + '):* ' + p.q + (s.benar.has(p.no) ? ' → ' + p.j : '') + '\n';
        }
        teks += '\n✍️ Jawab: *' + cfg.prefix[0] + 'silangkata jawab <nomor> <kata>*\n💡 Bantuan: *' + cfg.prefix[0] + 'silangkata petunjuk*\n💰 Hadiah: *$150* jika tuntas!';
        return sock.sendMessage(m.chat, { text: teks }, { quoted: m.raw });
      }
    },
    {
      name: 'anagram', desc: '🔀 Susun huruf acak jadi kata benar!', usage: 'anagram / anagram jawab pelangi / anagram petunjuk',
      alias: ['anagramkata', 'susunhuruf'],
      async run({ sock, m, args, arg, db, cfg }) {
        let s = anaState.get(m.chat);
        if (!s || (args[0] || '').toLowerCase() === 'baru') {
          const kata = ANAGRAM_KATA[Math.floor(Math.random() * ANAGRAM_KATA.length)];
          let ac = acak(kata); let guard = 0;
          while (ac === kata && guard++ < 10) ac = acak(kata);
          s = { kata, acak: ac, sisa: 6 };
          anaState.set(m.chat, s);
          return sock.sendMessage(m.chat, { text: '🔀 *ANAGRAM*\n\nSusun huruf ini jadi kata yang benar:\n*『 ' + s.acak.split('').join(' ') + ' 』*\n(' + kata.length + ' huruf)\n\n✍️ *' + cfg.prefix[0] + 'anagram jawab <kata>*\n💡 *' + cfg.prefix[0] + 'anagram petunjuk* | 🔄 *' + cfg.prefix[0] + 'anagram baru*' }, { quoted: m.raw });
        }
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'petunjuk') return m.reply('💡 Huruf pertama: *' + s.kata[0] + '*, terakhir: *' + s.kata[s.kata.length - 1] + '*');
        if (sub === 'jawab') {
          const jwb = args.slice(1).join(' ').toUpperCase().trim();
          if (jwb === s.kata) {
            db.user(m.sender).money += 60; db.saveNow(); anaState.delete(m.chat);
            return sock.sendMessage(m.chat, { text: '🎉 *BENAR!* Kata itu: *' + s.kata + '*\n💰 +$60\n\nKetik *' + cfg.prefix[0] + 'anagram* untuk kata baru.' }, { quoted: m.raw });
          }
          s.sisa--;
          if (s.sisa <= 0) { anaState.delete(m.chat); return m.reply('💀 Kesempatan habis! Jawaban: *' + s.kata + '*\nKetik *' + cfg.prefix[0] + 'anagram* untuk coba lagi.'); }
          return m.reply('❌ Salah! Sisa ' + s.sisa + ' kesempatan.');
        }
        return m.reply('Susun hurufnya: *' + s.acak + '*\n✍️ *' + cfg.prefix[0] + 'anagram jawab <kata>* (sisa ' + s.sisa + ')');
      }
    },
    {
      name: 'tembak', desc: '🎯 Tembak target — uji ketepatanmu!', usage: 'tembak / tembak 3',
      alias: ['tembaktembak', 'shootinggallery'],
      async run({ sock, m, args, arg, db, cfg }) {
        let s = tembakState.get(m.chat);
        if (!s || (args[0] || '').toLowerCase() === 'baru') {
          s = { ronde: 0, skor: 0, target: Math.floor(Math.random() * 5) + 1 };
          tembakState.set(m.chat, s);
          return sock.sendMessage(m.chat, { text: '🎯 *TEMBAK TARGET*\n\nTarget muncul di posisi berikut:\n\n1️⃣  2️⃣  3️⃣  4️⃣  5️⃣\n\nTembak posisi mana?\n🔫 *' + cfg.prefix[0] + 'tembak <angka 1-5>*\n5 ronde — bidik yang tepat!' }, { quoted: m.raw });
        }
        const n = parseInt(args[0]);
        if (!n || n < 1 || n > 5) return m.reply('Pilih posisi 1-5: *' + cfg.prefix[0] + 'tembak 3*');
        s.ronde++;
        const kena = n === s.target;
        if (kena) s.skor++;
        let teks = (kena ? '💥 *KENA!!* Tepat sasaran!' : '💨 *MELESET!* Target ada di posisi ' + s.target) + '\n\nSkor: ' + s.skor + '/' + s.ronde;
        if (s.ronde >= 5) {
          const hadiah = s.skor * 30;
          if (hadiah > 0) { db.user(m.sender).money += hadiah; db.saveNow(); }
          teks += '\n\n🏁 *RONDE SELESAI!*\n🎯 Akurasi: ' + Math.round(s.skor / 5 * 100) + '%\n💰 Hadiah: *$' + hadiah + '*\n\nKetik *' + cfg.prefix[0] + 'tembak baru* untuk main lagi!';
          tembakState.delete(m.chat);
        } else {
          s.target = Math.floor(Math.random() * 5) + 1;
          teks += '\n\n🎯 Target baru muncul:\n1️⃣  2️⃣  3️⃣  4️⃣  5️⃣\n🔫 *' + cfg.prefix[0] + 'tembak <angka>* (ronde ' + (s.ronde + 1) + '/5)';
        }
        return sock.sendMessage(m.chat, { text: teks }, { quoted: m.raw });
      }
    },
  ]
};
