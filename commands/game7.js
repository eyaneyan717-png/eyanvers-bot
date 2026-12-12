/* ============ GAME 7: HAFALAN (SIMON), KETIK CEPAT, GASING ============ */
const SEQ_EMOJI = ['🍎', '🌙', '⭐', '🚗', '🐱', '🌳', '⚽', '🎈'];
const FRASA = [
  'aku suka makan bakso pedas', 'hari ini cuaca cerah sekali', 'jangan lupa minum air putih',
  'belajar yang rajin ya adik-adik', 'kucingku tidur di atas sofa', 'nasi goreng enak tanpa kecap',
  'aku ingin jalan-jalan ke bali', 'buku ini sangat menarik sekali', 'musik mengiringi sore yang tenang',
  'semut berbaris menuju sarangnya', 'kopi hangat di pagi hari', 'ayo semangat mengejar mimpi',
];
const hafState = new Map(), ketikState = new Map();
const GASING = {
  bambu: { nama: 'Bambu', emoji: '🎋', putar: 0.7, tahan: 0.6, bonus: 1.2 },
  kayu: { nama: 'Kayu', emoji: '🪵', putar: 0.8, tahan: 0.75, bonus: 1.1 },
  besi: { nama: 'Besi', emoji: '⚙️', putar: 0.9, tahan: 0.95, bonus: 1.0 },
  berlian: { nama: 'Berlian', emoji: '💎', putar: 1.1, tahan: 1.1, bonus: 0.8 },
};

module.exports = {
  category: 'game',
  commands: [
    {
      name: 'hafalan', desc: '🧠 Hafalkan urutan emoji (Simon memory)!', usage: 'hafalan / hafalan jawab 🍎🌙⭐',
      alias: ['hafalku', 'simonmemory'],
      async run({ sock, m, args, db, cfg }) {
        const s = hafState.get(m.chat) || { level: 1 };
        hafState.set(m.chat, s);
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'baru') { s.level = 1; }
        if (sub === 'jawab') {
          const jwb = args.slice(1).join('').replace(/\s+/g, '');
          if (!s.seq) return m.reply('Mulai dulu: *' + cfg.prefix[0] + 'hafalan*');
          if (jwb === s.seq.join('')) {
            const hadiah = s.level * 15;
            db.user(m.sender).money += hadiah; db.saveNow();
            s.level++;
            s.seq = Array.from({ length: Math.min(s.level + 2, 10) }, () => SEQ_EMOJI[Math.floor(Math.random() * SEQ_EMOJI.length)]);
            return sock.sendMessage(m.chat, { text: '🎉 *TEPAT!* Level ' + (s.level - 1) + ' takluk! 💰 +$' + hadiah + '\n\n🧠 *LEVEL ' + s.level + '* — Hafalkan urutan ini:\n\n' + s.seq.join(' ') + '\n\n✍️ *' + cfg.prefix[0] + 'hafalan jawab ' + s.seq.slice(0, 2).join('') + '...* (ketik persis urutannya)' }, { quoted: m.raw });
          }
          return m.reply('❌ Salah! Urutan yang benar: *' + s.seq.join(' ') + '*\nMulai dari awal: *' + cfg.prefix[0] + 'hafalan baru*');
        }
        s.seq = Array.from({ length: Math.min(s.level + 2, 10) }, () => SEQ_EMOJI[Math.floor(Math.random() * SEQ_EMOJI.length)]);
        return sock.sendMessage(m.chat, { text: '🧠 *HAFALAN — Level ' + s.level + '*\n\nIngat urutan emoji ini:\n\n' + s.seq.join(' ') + '\n\n✍️ *' + cfg.prefix[0] + 'hafalan jawab <emoji urut>*\nHadiah: *$' + (s.level * 15) + '* / level' }, { quoted: m.raw });
      }
    },
    {
      name: 'ketikcepat', desc: '⌨️ Balapan ketik — seberapa cepat jarimu?', usage: 'ketikcepat / ketikcepat <teks persis>',
      alias: ['ketik', 'ketikbalap'],
      async run({ sock, m, args, arg, db, cfg }) {
        let s = ketikState.get(m.chat);
        const sub = (args[0] || '').toLowerCase();
        if (!s || sub === 'baru') {
          s = { target: FRASA[Math.floor(Math.random() * FRASA.length)], t0: Date.now() };
          ketikState.set(m.chat, s);
          return sock.sendMessage(m.chat, { text: '⌨️ *BALAPAN KETIK*\n\nKetik persis kalimat ini secepat mungkin:\n\n*「 ' + s.target + ' 」*\n\n⏱️ Timer berjalan... *' + cfg.prefix[0] + 'ketikcepat <teks>*' }, { quoted: m.raw });
        }
        const teks = String(arg || '').trim().toLowerCase();
        if (!teks) return m.reply('Ketik persis kalimatnya: *' + cfg.prefix[0] + 'ketikcepat ' + s.target + '*');
        if (teks !== s.target.toLowerCase()) return m.reply('❌ Belum persis! Ketik persis ya:\n*「 ' + s.target + ' 」*');
        const detik = Math.max(0.5, (Date.now() - s.t0) / 1000);
        const kata = s.target.split(' ').length;
        const wpm = Math.round(kata / (detik / 60));
        const hadiah = Math.min(100, Math.max(10, Math.round(wpm / 2)));
        db.user(m.sender).money += hadiah; db.saveNow();
        ketikState.delete(m.chat);
        const pred = wpm > 80 ? '⚡ KILAT!' : wpm > 50 ? '🏃 Cepat!' : wpm > 30 ? '🚶 Santai' : '🐢 Pelan tapi pasti';
        return sock.sendMessage(m.chat, { text: '✅ *SELESAI!* ' + pred + '\n\n⏱️ Waktu: ' + detik.toFixed(1) + ' detik\n⌨️ Kecepatan: *' + wpm + ' WPM*\n💰 +$' + hadiah + '\n\nKetik *' + cfg.prefix[0] + 'ketikcepat baru* untuk tantangan lain.' }, { quoted: m.raw });
      }
    },
    {
      name: 'gasing', desc: '🪀 Adu gasing klasik — pilih gasingmu & menangkan taruhan!', usage: 'gasing bambu 50 / gasing list',
      alias: ['adugasing', 'putargasing'],
      async run({ sock, m, args, arg, db, cfg }) {
        const jenis = (args[0] || '').toLowerCase();
        if (!jenis || jenis === 'list') {
          return m.reply('🪀 *Jenis Gasing:*\n' + Object.entries(GASING).map(([k, g]) => g.emoji + ' *' + k + '* — putar ' + g.putar + ', tahan ' + g.tahan + (g.bonus > 1 ? ' (bonus taruhan ' + g.bonus + 'x)' : '')).join('\n') + '\n\nMain: *' + cfg.prefix[0] + 'gasing bambu 50*');
        }
        const g = GASING[jenis];
        if (!g) return m.reply('Jenis gasing tidak ada. *gasing list*');
        const bet = Math.min(Math.max(parseInt(args[1]) || 50, 10), 500);
        const u = db.user(m.sender);
        if (u.money < bet) return m.reply('Saldomu tidak cukup untuk taruhan $' + bet);
        u.money -= bet;
        const musuh = Object.values(GASING)[Math.floor(Math.random() * 4)];
        let daya = g.putar, dayaM = musuh.putar, log = '';
        for (let r = 1; r <= 4; r++) {
          daya -= 0.1 + Math.random() * 0.22 * musuh.tahan;
          dayaM -= 0.1 + Math.random() * 0.22 * g.tahan;
          log += '\n🔄 Ronde ' + r + ': ' + g.emoji + ' ' + Math.max(0, daya).toFixed(2) + ' vs ' + musuh.emoji + ' ' + Math.max(0, dayaM).toFixed(2);
          if (daya <= 0 || dayaM <= 0) break;
        }
        const menang = daya > dayaM;
        const seri = daya === dayaM;
        const menang$ = Math.round(bet * g.bonus);
        if (menang) u.money += menang$ * 2;
        if (seri) u.money += bet;
        db.saveNow();
        const teks = '🪀 *ADU GASING*\n\n' + g.emoji + ' *Kamu (' + g.nama + ')* vs ' + musuh.emoji + ' *Bot (' + musuh.nama + ')*\n' + log + '\n\n' + (seri ? '🤝 *SERI!* Taruhan dikembalikan.' : menang ? '🏆 *KAMU MENANG!* 💰 +' + menang$ : '💥 *Kamu kalah...* gasingmu tumbang duluan.') + '\n💰 Saldomu: $' + db.user(m.sender).money;
        return sock.sendMessage(m.chat, { text: teks }, { quoted: m.raw });
      }
    },
  ]
};
