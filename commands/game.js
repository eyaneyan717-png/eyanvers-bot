'use strict';
/* ================= GAME CENTER (MULTIPLAYER) ================= */
const cfg = require('../config');
const games = require('../lib/games');
const panel = require('../lib/panel');
const { tanggal } = require('../lib/utils');

const TAP_LABELS = ['A', 'B', 'C', 'D'];
const tambangSessions = new Map(); // sesi tambang per chat
const hiloSessions = new Map();    // sesi hilo per chat
const mathSessions = new Map();    // sesi math cepat per chat
const rpgSessions = new Map();     // sesi RPG petualangan per chat
const kilatSessions = new Map();   // sesi kuis kilat per chat
const belajarSessions = new Map(); // sesi flashcard belajar per chat
const angkaSessions = new Map();   // sesi tebak angka per chat
const kataSessions = new Map();    // sesi susun kata per chat
const kepribadianSessions = new Map(); // sesi kuis kepribadian
const duelSessions = new Map();   // sesi adu otak 1v1
const balapSessions = new Map();  // sesi balapan tap
const tinjuSessions = new Map();  // sesi tinju 1v1
const detektifSessions = new Map(); // sesi detektif grup
const raidSessions = new Map();   // sesi raid boss co-op
const penaltiSessions = new Map(); // sesi penalti
const bowlingSessions = new Map(); // sesi bowling
const turnamenSessions = new Map(); // sesi turnamen
const ceritaSessions = new Map();  // sesi cerita interaktif
const hurufSessions = new Map();   // sesi tebak huruf
const simonSessions = new Map();   // sesi simon says
const lelangSessions = new Map();  // sesi lelang per chat
const panahanSessions = new Map(); // sesi panahan
const panjatSessions = new Map();  // sesi panjat tebing
const fitnesSessions = new Map();  // sesi fitnes tap
const bolaSessions = new Map();    // sesi manajer bola
const survalSessions = new Map();  // sesi survival
const pokerSessions = new Map();   // sesi poker draw
const diceSessions = new Map();    // sesi poker dice
const petbtSessions = new Map();   // sesi pet battle
const mancingDuelSessions = new Map(); // sesi adu mancing

/** kuis pilihan ganda interaktif — tap A/B/C/D */
async function runTapQuiz(sock, m, args, setName, cmdName, title) {
  const sub = (args[0] || '').toLowerCase();
  const letter = sub === 'jawab' ? (args[1] || '').toLowerCase() : sub;
  if (['a', 'b', 'c', 'd'].includes(letter)) {
    const out = games.answerTap(sock, m.chat, m.sender, letter);
    await sock.sendMessage(m.chat, { text: out, mentions: [m.sender] }, { quoted: m.raw });
    return panel.sendInteractive(sock, m.chat, {
      title: '🎮 MAIN LAGI?',
      text: 'Ketuk untuk lanjut 👇',
      buttons: [
        { id: `${cfg.prefix[0]}${cmdName} lagi`, text: '▶️ Soal Berikutnya' },
        { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' },
        { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' }
      ]
    }, m.raw);
  }
  const s = games.startTap(m.chat, setName, m.sender, m.pushName);
  if (!s) return m.reply('Masih ada kuis berjalan! *stopgame* dulu.');
  const q = s.question;
  const body = `*${q.q}*\n\n` + q.o.map((o, i) => `*${TAP_LABELS[i]}.* ${o}`).join('\n') +
    `\n\n🎯 Ketuk jawabanmu di bawah!`;
  if (q.img) {
    await sock.sendMessage(m.chat, {
      image: { url: q.img },
      caption: `🏳️ *${title}*\n\n${body}`,
      mentions: [m.sender]
    }, { quoted: m.raw });
  } else {
    await m.reply(`🎮 *${title}*\n\n${body}`);
  }
  return panel.sendInteractive(sock, m.chat, {
    title: `🎮 ${title}`,
    text: 'Ketuk jawabanmu! 👇',
    buttons: [
      ...q.o.map((o, i) => ({
        id: `${cfg.prefix[0]}${cmdName} ${TAP_LABELS[i]}`,
        text: `${TAP_LABELS[i]}. ${o.slice(0, 20)}`
      })),
      { id: `${cfg.prefix[0]}${cmdName} lagi`, text: '🔄 Soal Lain' }
    ]
  }, m.raw);
}

/** panel bantuan untuk kuis ketik */
async function quizHelpPanel(sock, m, cmdName) {
  return panel.sendInteractive(sock, m.chat, {
    title: '🎮 PANEL KUIS',
    text: 'Butuh bantuan? Ketuk tombol 👇',
    buttons: [
      { id: `${cfg.prefix[0]}${cmdName} bantuan`, text: '💡 Bantuan' },
      { id: `${cfg.prefix[0]}${cmdName} menyerah`, text: '🏳️ Menyerah' },
      { id: `${cfg.prefix[0]}${cmdName} baru`, text: '⏭️ Soal Baru' },
      { id: `${cfg.prefix[0]}stopgame`, text: '🛑 Stop' }
    ]
  }, m.raw);
}

/** kuis jawab-ketik dengan panel bantuan tap */
async function runTypedQuiz(sock, m, args, type, cmdName, icon, title) {
  const sub = (args[0] || '').toLowerCase();
  if (['bantuan', 'hint'].includes(sub)) {
    const ok = await games.hint(sock, m.chat);
    return ok ? null : m.reply('Tidak ada kuis berjalan di sini.');
  }
  if (['menyerah', 'pasrah', 'reveal'].includes(sub)) {
    const out = games.quizReveal(sock, m.chat);
    return m.reply(out || 'Tidak ada kuis berjalan di sini.');
  }
  if (['baru', 'next', 'lagi'].includes(sub)) games.stop(m.chat);
  const s = games.startQuiz(m.chat, type, m.sender, m.pushName);
  if (!s) return m.reply('Masih ada kuis berjalan! *stopgame* dulu.');
  await m.reply(`${icon} *${title}*\n\n${s.question.q}\n\n💡 Ketik jawabanmu langsung!`);
  return quizHelpPanel(sock, m, cmdName);
}

module.exports = {
  category: 'game',
  commands: {
    tebakbom: {
      name: 'tebakbom',
      desc: '💣 Tebak Bom — pilih kotak aman, hindari 2 bom!',
      usage: 'tebakbom  (lalu balas angka 1-9)',
      alias: ['bombgame', 'caribom'],
      async run({ sock, m, db: database }) {
        const sesiLama = games.get ? games.get(m.chat) : null;
        if (sesiLama) return m.reply(`⚠️ Masih ada permainan berjalan. Ketik *${cfg.prefix[0]}stopgame* dulu.`);
        // pakai sesi games agar balasan angka diproses & bisa dihentikan .stopgame
        const s = games.startQuiz(m.chat, 'tebakkalimat', m.sender, m.pushName || 'Pemain');
        if (!s) return m.reply('⚠️ Gagal memulai permainan baru.');
        // susun papan 9 kotak, 2 bom
        const kotak = Array.from({ length: 9 }, (_, i) => ({ no: i + 1, bom: false, buka: false }));
        const idxBom = new Set();
        while (idxBom.size < 2) idxBom.add(Math.floor(Math.random() * 9));
        idxBom.forEach(i => { kotak[i].bom = true; });
        s.soalOnline = { jenis: 'bom', kotak, skor: 0 };
        s.question = {
          q: '💣 *TEBAK BOM*\n━━━━━━━━━━━━━━━━\n\n' +
             '1️⃣ 2️⃣ 3️⃣\n4️⃣ 5️⃣ 6️⃣\n7️⃣ 8️⃣ 9️⃣\n\n' +
             '⚠️ Ada *2 bom* di antara 9 kotak.\n',
          a: 'bom'
        };
        games.sessions.set(m.chat, s);
        await m.reply(
          '💣 *TEBAK BOM*\n━━━━━━━━━━━━━━━━\n\n' +
          '1️⃣ 2️⃣ 3️⃣\n4️⃣ 5️⃣ 6️⃣\n7️⃣ 8️⃣ 9️⃣\n\n' +
          '⚠️ Ada *2 bom* di antara 9 kotak.\n' +
          '💡 Balas angka *1–9* untuk membuka kotak.\n' +
          '⏱️ 60 detik · setiap kotak aman = $200'
        );
      }
    },

    lengkapikalimat: {
      name: 'lengkapikalimat',
      desc: '✍️ Lengkapi kalimat yang hurufnya hilang',
      usage: 'lengkapikalimat',
      alias: ['lengkapi', 'lengkapikata', 'fillblank'],
      async run({ sock, m }) {
        /* memakai SESI lib/games agar jawaban benar-benar dicek (checkAnswer).
           Dulu versi ini menyimpan sendiri di database -> soal terkirim tapi
           jawaban tidak pernah dinilai. Sekarang type 'tebakkalimat' supaya
           masuk jalur penilaian yang sudah ada. */
        const sesiLama = games.get ? games.get(m.chat) : null;
        if (sesiLama) return m.reply(`⚠️ Masih ada permainan berjalan. Ketik *${cfg.prefix[0]}stopgame* dulu.`);
        const s = games.startQuiz(m.chat, 'tebakkalimat', m.sender, m.pushName || 'Pemain');
        if (!s) return m.reply(`⚠️ Gagal memulai. Coba *${cfg.prefix[0]}stopgame* lalu ulangi.`);
        await m.reply(
          `${s.question.q}\n\n` +
          `💡 Ketik jawabanmu langsung (tanpa titik).\n` +
          `⏱️ Waktu 60 detik · hadiah uang di dompet.`
        );
      }
    },

    siapasp: {
      name: 'siapasp', desc: 'Game Who\'s The Spy multiplayer', usage: 'siapasp',
      alias: ['spy', 'whospy', 'siapaspy'],
      async run({ sock, m }) {
        await games.spyStart(sock, m.chat, { host: m.sender, hostName: m.pushName || 'Host' });
      }
    },

    werewolf: {
      name: 'werewolf', desc: 'Game Werewolf multiplayer', usage: 'werewolf',
      alias: ['werewolfgame'],
      async run({ sock, m }) {
        await games.wwStart(sock, m.chat, m.sender, m.pushName || 'Host');
      }
    },

    join: {
      name: 'join', desc: '🤝 Gabung game yang sedang dibuka / (owner) bot join grup via link', usage: 'join / join <link grup>',
      async run({ sock, m, arg }) {
        const s = games.get(m.chat);
        if (s) {
          if (s.type === 'spy') return games.spyJoin(sock, m.chat, m.sender, m.pushName || 'Pemain');
          if (s.type === 'ww') return games.wwJoin(sock, m.chat, m.sender, m.pushName || 'Pemain');
          return m.reply('Game di sini bukan game lobby (join).');
        }
        // owner: join grup via link
        const isOwner = String(m.sender).includes(cfg.ownerNumber);
        const link = (arg || '').match(/https?:\/\/chat\.whatsapp\.com\/[\w-]+/)?.[0];
        if (!link) return m.reply('Tidak ada game yang dibuka. Mulai dengan *.siapasp* atau *.werewolf*!\n\n👑 Owner: *join <link grup>* untuk undang bot.');
        if (!isOwner) return m.reply('👑 Hanya owner yang bisa mengundang bot ke grup!');
        try {
          const code = link.split('/').pop();
          await sock.groupAcceptInvite(code);
          await m.reply('✅ Berhasil join grup!');
        } catch (e) {
          await m.reply('Gagal join 😵 ' + e.message);
        }
      }
    },

    mulai: {
      name: 'mulai', desc: 'Mulai game (setelah join)', usage: 'mulai', hidden: true,
      /* FIX "DIAM": dulu fungsi ini hanya menangani type 'spy'/'ww'. Untuk tipe
         lain (quiz/mcq/family/cak) dan untuk sesi yang sudah 'playing',
         fungsinya berakhir TANPA balasan — user mengetik .mulai lalu bot diam
         total, dikira rusak. Sekarang SETIAP kondisi dijawab jelas. */
      async run({ sock, m }) {
        const s = games.get(m.chat);
        if (!s) return m.reply('Tidak ada game yang dibuka!\n\nBuka lobby dulu: *' + cfg.prefix[0] + 'siapasp* (Siapa Spy) atau *' + cfg.prefix[0] + 'werewolf*.');
        if (s.host && s.host !== m.sender && !m.isOwner) return m.reply('Hanya host yang bisa memulai!');

        if (s.type === 'spy' || s.type === 'ww') {
          if (s.state !== 'join') return m.reply('⚠️ Game ini sudah berjalan. Ketik *' + cfg.prefix[0] + 'stopgame* untuk mengakhiri.');
          const jalan = s.type === 'spy' ? await games.spyBegin(sock, m.chat) : await games.wwBegin(sock, m.chat);
          if (!jalan) return m.reply('⚠️ Game belum bisa dimulai. Pastikan pemain sudah cukup (minimal 4) lalu coba *' + cfg.prefix[0] + 'mulai* lagi.');
          return;
        }

        /* quiz / mcq / family / cak: berjalan otomatis sejak dibuat,
           tidak butuh perintah mulai. */
        const namaGame = { quiz: 'kuis', mcq: 'kuis pilihan ganda', family: 'Family 100', cak: 'Cak Lontong' }[s.type] || s.type;
        return m.reply('ℹ️ *' + String(namaGame).toUpperCase() + '* sudah berjalan otomatis — tidak perlu *' + cfg.prefix[0] + 'mulai*.\n\n' +
          'Langsung jawab pertanyaannya, atau *' + cfg.prefix[0] + 'stopgame* untuk mengakhiri.');
      }
    },

    vote: {
      name: 'vote', desc: 'Voting (Siapa Spy)', usage: 'vote @user', hidden: true,
      async run({ sock, m }) {
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!target) return m.reply('Tag orang yang kamu curigai: *vote @user*');
        await games.spyVote(sock, m.chat, m.sender, target);
      }
    },

    hasilvote: {
      name: 'hasilvote', desc: 'Akhir voting Siapa Spy', usage: 'hasilvote', hidden: true,
      /* FIX: spyReveal() mengembalikan undefined bila tidak ada sesi Siapa Spy,
         dan dulu bot tidak mengirim apa pun. Sekarang dijawab jelas. */
      async run({ sock, m }) {
        const s = games.get(m.chat);
        if (!s || s.type !== 'spy') return m.reply('🕵️ Tidak ada permainan *Siapa Spy* yang berjalan.\n\nBuka dulu: *' + cfg.prefix[0] + 'siapasp*');
        if (s.state !== 'voting') return m.reply('⏳ Voting belum dimulai. Selesaikan dulu deskripsi kata, lalu ketik *' + cfg.prefix[0] + 'hasilvote*.');
        await games.spyReveal(sock, m.chat, null);
      }
    },

    stopgame: {
      name: 'stopgame', desc: 'Hentikan game di chat ini', usage: 'stopgame',
      alias: ['endgame'],
      async run({ sock, m }) {
        const games2 = require('../lib/games2');
        const s = games.stop(m.chat);
        const s2 = games2.stopAll(m.chat);
        // bersihkan SEMUA sesi modul game
        let n = 0;
        for (const map of [rpgSessions, kilatSessions, belajarSessions, tambangSessions, angkaSessions, kataSessions, kepribadianSessions, duelSessions, balapSessions, tinjuSessions, detektifSessions, raidSessions, penaltiSessions, bowlingSessions, turnamenSessions, ceritaSessions, hurufSessions, simonSessions, lelangSessions]) {
          if (map.delete(m.chat)) n++;
        }
        try { require('./menu')._stopFitur(m.chat); } catch (_) {}
        await m.reply(s || s2 || n ? '🛑 Game dihentikan, semua sesi dibersihkan.' : 'Tidak ada game berjalan di sini.');
      }
    },

    ww: {
      name: 'ww', desc: 'Aksi Werewolf (kill/see/guard/vote/hasil)', usage: 'ww kill|see|guard|vote @user',
      hidden: true,
      async run({ sock, m, args }) {
        const s = games.get(m.chat);
        const action = (args[0] || '').toLowerCase();
        const target = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!s || s.type !== 'ww') return m.reply('Tidak ada game Werewolf berjalan. Mulai: *.werewolf*');
        if (['kill', 'see', 'guard'].includes(action)) {
          if (!target) return m.reply(`Contoh: *ww ${action} @user*`);
          return games.wwAction(sock, m.chat, m.sender, action, target);
        }
        if (action === 'vote') {
          if (!target) return m.reply('Contoh: *ww vote @user*');
          return games.wwVote(sock, m.chat, m.sender, target);
        }
        if (action === 'hasil') return games.wwResolveVote(sock, m.chat, null);
        if (action === 'stat' || action === 'status') {
          const alive = [...s.players.entries()].filter(([, p]) => p.alive);
          return m.reply(`🐺 *STATUS WEREWOLF*\n🌙 Malam ke-${s.nightCount} • Fase: ${s.phase}\n👥 Hidup (${alive.length}): ${alive.map(([j]) => '@' + j.split('@')[0]).join(', ')}`,
            { mentions: alive.map(([j]) => j) });
        }
        return m.reply(`Gunakan:\n*ww kill @user* (werewolf)\n*ww see @user* (seer)\n*ww guard @user* (guardian)\n*ww vote @user* (siang)\n*ww hasil* / *ww status*`);
      }
    },

    ttt: {
      name: 'ttt', desc: 'TicTacToe 2 pemain', usage: 'ttt @user / ttt 1-9',
      alias: ['tictactoe', 'xo'],
      async run({ sock, m, args }) {
        const num = parseInt(args[0], 10);
        if (num >= 1 && num <= 9) {
          // BUG YANG DIPERBAIKI: dulu `.ttt 5` tanpa game berjalan tidak dibalas
          // sama sekali (fungsi internal hanya `return false`).
          const aktif = games.sessions && games.sessions.get && games.sessions.get(m.chat);
          if (!aktif || aktif.type !== 'ttt') {
            return m.reply(`❌ Belum ada game TicTacToe di chat ini.\n\nMulai: *${cfg.prefix[0]}ttt @teman*`);
          }
          return games.tttMove(sock, m.chat, m.sender, num - 1);
        }
        const opponent = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!opponent || opponent === m.sender) return m.reply('Tantang temanmu: *ttt @user*');
        const s = games.tttStart(m.chat, m.sender, opponent, m.pushName || 'P1', 'P2 (' + opponent.split('@')[0] + ')');
        if (!s) return m.reply('Masih ada game berjalan! *stopgame* dulu.');
        await sock.sendMessage(m.chat, {
          text: `🎮 *TICTACTOE*\n❌ @${m.sender.split('@')[0]} vs ⭕ @${opponent.split('@')[0]}\n\n${games._tttRender(s.board)}\n\nGiliran: *${s.names[0]}* — pilih angka 1-9\nBatal: *stopgame*`,
          mentions: [m.sender, opponent]
        }, { quoted: m.raw });
        games._tttButtons(sock, m.chat, s.board);
      }
    },

    suit: {
      name: 'suit', desc: 'Suit vs bot / teman', usage: 'suit batu|gunting|kertas / suit @user',
      async run({ sock, m, args }) {
        const move = (args[0] || '').toLowerCase();
        const opponent = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (opponent && opponent !== m.sender) {
          const s = games.suitStart(m.chat, m.sender, opponent, m.pushName || 'P1', 'P2');
          if (!s) return m.reply('Masih ada game berjalan!');
          return sock.sendMessage(m.chat, {
            text: `✊ *SUIT!*\n@${m.sender.split('@')[0]} vs @${opponent.split('@')[0]}\n\nKirim pilihanmu: *batu / gunting / kertas* (private-ish, keduanya kirim di sini)`,
            mentions: [m.sender, opponent]
          }, { quoted: m.raw });
        }
        if (!['batu', 'gunting', 'kertas'].includes(move)) {
          const panel = require('../lib/panel');
          return panel.sendInteractive(sock, m.chat, {
            title: '✊ SUIT — BATU GUNTING KERTAS',
            text: `Pilih tanganmu! 🤚\nLawan: Bot 🤖`,
            buttons: [
              { id: `${cfg.prefix[0]}suit batu`, text: '✊ Batu' },
              { id: `${cfg.prefix[0]}suit gunting`, text: '✌️ Gunting' },
              { id: `${cfg.prefix[0]}suit kertas`, text: '🖐️ Kertas' }
            ]
          }, m.raw);
        }
        const botMove = ['batu', 'gunting', 'kertas'][Math.floor(Math.random() * 3)];
        const emoji = { batu: '✊', gunting: '✌️', kertas: '🖐️' };
        let res;
        if (move === botMove) res = `🤝 SERI! Kamu ${emoji[move]} vs bot ${emoji[botMove]}`;
        else if ((move === 'batu' && botMove === 'gunting') || (move === 'gunting' && botMove === 'kertas') || (move === 'kertas' && botMove === 'batu')) {
          res = `🏆 KAMU MENANG! ${emoji[move]} vs bot ${emoji[botMove]}\n+50 💰`;
          games._addMoney(m.chat, m.sender, 50);
        } else res = `😤 BOT MENANG! ${emoji[move]} vs bot ${emoji[botMove]}`;
        await m.reply(res);
      }
    },











    family100: {
      name: 'family100', desc: '👨‍👩‍👧‍👦 Family 100 versi chat', usage: 'family100',
      async run({ sock, m, args }) {
        const sub = (args[0] || '').toLowerCase();
        if (['bantuan', 'hint'].includes(sub)) {
          const ok = await games.hint(sock, m.chat);
          return ok ? null : m.reply('Tidak ada kuis berjalan di sini.');
        }
        if (['menyerah', 'pasrah', 'reveal'].includes(sub)) {
          const out = games.quizReveal(sock, m.chat);
          return m.reply(out || 'Tidak ada game berjalan di sini.');
        }
        if (['baru', 'next', 'lagi'].includes(sub)) games.stop(m.chat);
        const s = games.startFamily(m.chat, m.sender, m.pushName);
        if (!s) return m.reply('Masih ada game berjalan!');
        await m.reply(`👨‍👩‍👧‍👦 *FAMILY 100*\n\n${s.question.q}\n\nKetik jawabanmu satu-satu! 3 jawaban benar = menang.`);
        return quizHelpPanel(sock, m, 'family100');
      }
    },

    caklontong: {
      name: 'caklontong', desc: '😂 Kuis cak lontong receh', usage: 'caklontong',
      async run({ sock, m, args }) {
        const sub = (args[0] || '').toLowerCase();
        if (['bantuan', 'hint'].includes(sub)) {
          const ok = await games.hint(sock, m.chat);
          return ok ? null : m.reply('Tidak ada kuis berjalan di sini.');
        }
        if (['menyerah', 'pasrah', 'reveal'].includes(sub)) {
          const out = games.quizReveal(sock, m.chat);
          return m.reply(out || 'Tidak ada game berjalan di sini.');
        }
        if (['baru', 'next', 'lagi'].includes(sub)) games.stop(m.chat);
        const s = games.startCaklontong(m.chat, m.sender, m.pushName);
        if (!s) return m.reply('Masih ada game berjalan!');
        await m.reply(`😂 *CAK LONTONG*\n\n${s.question.q}\n\nJawaban receh tapi bener!`);
        return quizHelpPanel(sock, m, 'caklontong');
      }
    },

    hint: {
      name: 'hint', desc: 'Petunjuk untuk kuis yang berjalan', usage: 'hint', hidden: true,
      async run({ sock, m }) {
        const ok = await games.hint(sock, m.chat);
        if (!ok) m.reply('Tidak ada kuis berjalan di sini.');
      }
    },

    asahotak: {
      name: 'asahotak', desc: '🧠 Asah otak & logika', usage: 'asahotak',
      alias: ['asah', 'logika'],
      async run({ sock, m, args }) {
        await runTypedQuiz(sock, m, args, 'asahotak', 'asahotak', '🧠', 'ASAH OTAK');
      }
    },

    tekateki: {
      name: 'tekateki', desc: '🐾 Teka-teki lucu', usage: 'tekateki',
      alias: ['teka', 'riddle'],
      async run({ sock, m, args }) {
        await runTypedQuiz(sock, m, args, 'tekateki', 'tekateki', '🐾', 'TEKA-TEKI');
      }
    },





    kuispg: {
      name: 'kuispg', desc: '❓ Kuis pilihan ganda TAP A/B/C/D', usage: 'kuispg / kuispg jawab A',
      alias: ['kuis', 'mcq', 'pilihanganda'],
      async run({ sock, m, args }) {
        await runTapQuiz(sock, m, args, 'umum', 'kuispg', '❓ KUIS PILIHAN GANDA');
      }
    },

    bom: {
      name: 'bom', desc: '💣 Bom waktu — pilih kabel yang benar!', usage: 'bom',
      async run({ sock, m, args, db }) {
        const KABEL = ['merah', 'kuning', 'hijau', 'biru', 'putih'];
        const LABEL = { merah: '🔴 Merah', kuning: '🟡 Kuning', hijau: '🟢 Hijau', biru: '🔵 Biru', putih: '⚪ Putih' };
        const sub = (args[0] || '').toLowerCase();
        if (KABEL.includes(sub)) {
          const g = games.get(m.chat);
          if (!g || g.type !== 'bom') return m.reply('Tidak ada bom aktif! Mulai: *bom*');
          const u = db.user(m.sender);
          if (g.safe === sub) {
            u.money += g.reward; u.menang = (u.menang || 0) + 1; db.save();
            games.stop(m.chat);
            return m.reply(`✅ *BOM TERTAKLUKKAN!* 🔧\nKabel ${LABEL[sub]} adalah pilihan yang benar!\n+${g.reward} 💰 untuk @${m.sender.split('@')[0]}\n\nMain lagi? *bom*`, { mentions: [m.sender] })
              .catch(() => m.reply(`✅ *BOM TERTAKLUKKAN!* +${g.reward} 💰`));
          }
          u.money = Math.max(0, u.money - 50); db.save();
          games.stop(m.chat);
          return m.reply(`💥 *DUARRR!* Kabel ${LABEL[sub]} salah!\nKabel yang benar: ${LABEL[g.safe]}\n-50 💰\n\nCoba lagi? *bom*`);
        }
        if (games.get(m.chat)) return m.reply('Masih ada game berjalan! *stopgame* dulu.');
        const safe = KABEL[Math.floor(Math.random() * KABEL.length)];
        games.sessions.set(m.chat, { type: 'bom', chat: m.chat, safe, reward: 200, created: Date.now() });
        await m.reply(`💣 *BOM WAKTU!* ⏱️\n\nTerdengar detakan cepat... ada *5 kabel* warna!\nHanya SATU kabel yang benar mematikan bom.\n\n🔧 Benar = +200 💰 | 💥 Salah = -50 💰\n\n*Pilih kabelmu dengan tenang...*`);
        return panel.sendInteractive(sock, m.chat, {
          title: '💣 POTONG KABEL',
          text: 'Waktu terus berjalan... pilih sekarang! ⏱️',
          buttons: KABEL.map(k => ({ id: `${cfg.prefix[0]}bom ${k}`, text: LABEL[k] }))
        }, m.raw);
      }
    },

    kerangajaib: {
      name: 'kerangajaib', desc: '🐚 Kerang Ajaib menjawab pertanyaanmu', usage: 'kerangajaib <tanya>',
      alias: ['kerang', 'magicconch'],
      async run({ sock, m, arg, args }) {
        const jawab = [
          'Tentu saja iya.', 'Tidak.', 'Sudah pasti!', 'Jangan tanya lagi.',
          'Ya, tapi nanti.', 'Sangat mungkin.', 'Lupakan saja.', 'Bintang bilang: YA!',
          'Hmm... tidak yakin.', 'Itu rahasia.', 'Menurutku tidak.', 'Semua tanda mengatakan iya!',
          'Tanyakan lagi besok.', 'Jawabannya ada di hatimu.'
        ];
        const pertanyaan = arg;
        if (!pertanyaan) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🐚 KERANG AJAIB',
            text: 'Tanyakan apa saja pada Kerang Ajaib... 🔮\n\nContoh: *kerangajaib apakah aku akan kaya?*',
            buttons: [
              { id: `${cfg.prefix[0]}kerangajaib apakah aku akan kaya?`, text: '💰 Aku kaya?' },
              { id: `${cfg.prefix[0]}kerangajaib apakah dia suka aku?`, text: '💘 Dia suka aku?' },
              { id: `${cfg.prefix[0]}kerangajaib apakah aku jenius?`, text: '🧠 Aku jenius?' }
            ]
          }, m.raw);
        }
        await m.reply(`🐚 *KERANG AJAIB*\n\n❓ *${pertanyaan}*\n\n🔮 *${jawab[Math.floor(Math.random() * jawab.length)]}*`);
      }
    },

    dadu: {
      name: 'dadu', desc: '🎲 Dadu besar/kecil — taruhan seru', usage: 'dadu <besar|kecil> <bet>',
      alias: ['dice', 'lempardadu'],
      async run({ sock, m, args, db }) {
        const DICE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
        const sub = (args[0] || '').toLowerCase();
        if (['besar', 'kecil'].includes(sub)) {
          const u = db.user(m.sender);
          const bet = Math.min(Math.max(parseInt(args[1], 10) || 100, 10), u.money);
          if (bet <= 0 || u.money < bet) return m.reply('Uangmu tidak cukup! Claim *.daily* dulu.');
          const d1 = 1 + Math.floor(Math.random() * 6);
          const d2 = 1 + Math.floor(Math.random() * 6);
          const total = d1 + d2;
          const menang = (total >= 7 && sub === 'besar') || (total <= 6 && sub === 'kecil');
          u.money += menang ? bet : -bet;
          if (menang) u.menang = (u.menang || 0) + 1;
          db.save();
          await m.reply(`🎲 *LEMPAR DADU!*\n\n${DICE[d1 - 1]} ${DICE[d2 - 1]} = *${total}*\n\n` +
            (menang ? `🏆 *MENANG!* +${bet} 💰 (tebakan: ${sub})` : `💸 *KALAH!* -${bet} 💰 (tebakan: ${sub})`) +
            `\nSaldo: $${u.money.toLocaleString('id-ID')}`);
          return panel.sendInteractive(sock, m.chat, {
            title: '🎲 DADU — LAGI?',
            text: 'Besar (7-12) atau Kecil (2-6)? Ketuk 👇',
            buttons: [
              { id: `${cfg.prefix[0]}dadu besar ${bet}`, text: '⬆️ Besar' },
              { id: `${cfg.prefix[0]}dadu kecil ${bet}`, text: '⬇️ Kecil' },
              { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🎲 DADU BESAR/KECIL',
          text: 'Tebak total 2 dadu!\n⬆️ Besar = 7-12 | ⬇️ Kecil = 2-6\nBet default: $100\n\nMenang = +bet 💰',
          buttons: [
            { id: `${cfg.prefix[0]}dadu besar 100`, text: '⬆️ Besar $100' },
            { id: `${cfg.prefix[0]}dadu kecil 100`, text: '⬇️ Kecil $100' },
            { id: `${cfg.prefix[0]}dadu besar 500`, text: '💰 Besar $500' },
            { id: `${cfg.prefix[0]}dadu kecil 500`, text: '💰 Kecil $500' }
          ]
        }, m.raw);
      }
    },

    gamehtml: {
      name: 'gamehtml', desc: '🕹️ Arcade HTML dimainkan di dalam chat — Tap Flight, Puzzle 8, Memory Match', usage: 'gamehtml',
      alias: ['arcade', 'gamefile'],
      async run({ sock, m }) {
        const fs = require('fs');
        const path = require('path');
        const hg = require('../lib/htmlgame');
        const file = path.join(__dirname, '..', 'assets', 'games', 'eyanvers-arcade.html');
        let html;
        try { html = fs.readFileSync(file, 'utf8'); }
        catch (_) { return m.reply('😵 File arcade HTML belum tersedia. Coba perbarui bot terlebih dahulu.'); }
        // Inline dulu: game tampil sebagai WebView di bubble chat, langsung dimainkan.
        const hasil = await hg.kirimGame(sock, m.chat, html, {
          title: 'EYΛNVERS ARCADE',
          namaFile: 'Eyanvers-Arcade.html',
          quoted: m.raw,
          caption: '🕹️ *EYΛNVERS ARCADE — WHATSAPP EDITION*\n\nBuka dokumen ini di browser untuk memainkan Tap Flight, Puzzle 8, dan Memory Match. File mandiri tanpa link atau aset eksternal.\n\n' +
            hg.CATATAN_DITERUSKAN + '\n\nℹ️ Skor hanya lokal untuk hiburan, tidak masuk ke saldo bot.'
        });
        if (hasil.cara === 'gagal') {
          return m.reply('😵 Arcade gagal dikirim. Coba lagi sebentar lagi atau perbarui WhatsApp-mu.');
        }
        // Kartu inline tidak punya caption, jadi keterangan "Diteruskan" dikirim
        // sebagai teks pendamping. Matikan dengan env GAME_TANPA_CATATAN=1.
        if (hasil.cara === 'inline' && process.env.GAME_TANPA_CATATAN !== '1') {
          await m.reply(hg.CATATAN_DITERUSKAN).catch(() => {});
        }
        return hasil;
      }
    },

    gamecenter: {
      name: 'gamecenter', desc: '🎮 Game Center — seluruh katalog game dalam satu pesan + tombol game unggulan', usage: 'gamecenter [kata pencarian]',
      alias: ['games', 'maingame'],
      async run({ sock, m, args = [] }) {
        const kuis = [
          { title: '❓ Kuis Pilihan Ganda', description: 'Tap A/B/C/D • +150 💰', id: `${cfg.prefix[0]}kuispg` },
          { title: '🟩 Wordle', description: 'Tebak kata 5 huruf', id: `${cfg.prefix[0]}wordle` },
          { title: '🎵 Lanjutkan Lirik', description: 'Lengkapi lirik lagu', id: `${cfg.prefix[0]}lanjutkanlirik` },
          { title: '🐾 Teka-Teki', description: 'Riddle lucu', id: `${cfg.prefix[0]}tekateki` },
          { title: '🦸 Siapakah Aku', description: 'Tebak karakter', id: `${cfg.prefix[0]}siapaaku` },
          { title: '🧠 Asah Otak', description: 'Logika & teka-teki', id: `${cfg.prefix[0]}asahotak` },
          { title: '🔤 Susun Kata', description: 'Susun huruf acak', id: `${cfg.prefix[0]}susunkata` },
          { title: '🐄 Sapi & Kambing', description: 'Tebak 4 digit rahasia', id: `${cfg.prefix[0]}sapikambing` }
        ];
        const seru = [
          { title: '🎯 Tembak Target', description: 'Uji ketepatan', id: `${cfg.prefix[0]}tembak` },
          { title: '😂 Cak Lontong', description: 'Kuis receh', id: `${cfg.prefix[0]}caklontong` },
          { title: '👨‍👩‍👧‍👦 Family 100', description: 'Kuis keluarga', id: `${cfg.prefix[0]}family100` },
          { title: '💣 Bom Waktu', description: 'Pilih kabel yang benar!', id: `${cfg.prefix[0]}bom` },
          { title: '🎯 Truth or Dare', description: 'Truth atau Dare?', id: `${cfg.prefix[0]}truth` },
          { title: '🐚 Kerang Ajaib', description: 'Tanya apa saja', id: `${cfg.prefix[0]}kerangajaib` },
          { title: '🎲 Dadu Besar/Kecil', description: 'Taruhan dadu seru', id: `${cfg.prefix[0]}dadu` },
          { title: '✊ Suit', description: 'Batu Gunting Kertas', id: `${cfg.prefix[0]}suit` },
          { title: '🎰 Slot', description: 'Mesin slot', id: `${cfg.prefix[0]}slot 100` },
          { title: '🃏 Blackjack', description: 'Main kartu 21', id: `${cfg.prefix[0]}blackjack 100` }
        ];
        const papan = [
          { title: '❌⭕ TicTacToe', description: 'Papan tap vs teman', id: `${cfg.prefix[0]}ttt` },
          { title: '♟️ Catur Eyan Engine', description: 'Vs AI • tap petak', id: `${cfg.prefix[0]}chess` },
          { title: '🎲 Ludo', description: 'Papan tap + power-up', id: `${cfg.prefix[0]}ludo` },
          { title: '🐍 Ular Tangga', description: 'Papan tap + power-up', id: `${cfg.prefix[0]}ut` },
          { title: '🃏 UNO', description: 'Lawan bot atau multiplayer', id: `${cfg.prefix[0]}uno` },
          { title: '🕵️ Siapa Spy', description: 'Multiplayer seru', id: `${cfg.prefix[0]}siapasp` },
          { title: '🐺 Werewolf', description: 'Multiplayer malam', id: `${cfg.prefix[0]}werewolf` },
          { title: '🎮 Mabar Online', description: 'Cari tim main bareng', id: `${cfg.prefix[0]}mabar` },
          { title: '⛏️ Tambang Emas', description: 'Buka kotak hindari bom', id: `${cfg.prefix[0]}tambang` },
          { title: '🎣 Mancing', description: 'Dapat ikan & uang', id: `${cfg.prefix[0]}mancing` },
          { title: '🃏 Hi-Lo', description: 'Tebak kartu berikutnya', id: `${cfg.prefix[0]}hilo` },
          { title: '🎡 Roulette', description: 'Kasino tap', id: `${cfg.prefix[0]}roulette` },
          { title: '🧮 Math Cepat', description: 'Hitung & tap', id: `${cfg.prefix[0]}math` },
          { title: '🌍 Tebak Ibu Kota', description: 'Geografi dunia', id: `${cfg.prefix[0]}ibukota` },
          { title: '🔀 Anagram', description: 'Susun huruf acak', id: `${cfg.prefix[0]}anagram` }
        ];
        const htmlArcade = [
          { title: '🕹️ HTML Arcade', description: 'Tap Flight • Puzzle 8 • Memory Match', id: `${cfg.prefix[0]}gamehtml` }
        ];
        const prefix = cfg.prefix[0];
        const namaDariId = id => String(id || '').replace(/^[.!#/]/, '').trim().split(/\s+/)[0];
        // Registry dideduplikasi; jangan membuang game hanya karena urutan alfabetnya melewati halaman pertama.
        const registry = [...new Map([...require('./index').values()].map(c => [c.name, c])).values()];
        const SUDAH = new Set([...kuis, ...seru, ...papan, ...htmlArcade].map(r => namaDariId(r.id)));
        const sisa = registry
          .filter(c => c.category === 'game' && !c.hidden && !SUDAH.has(c.name) && c.name !== 'gamecenter' && c.name !== 'join' && c.name !== 'stopgame')
          .sort((a, b) => a.name.localeCompare(b.name))
          .map(c => {
            const description = String(c.desc || 'Main game').replace(/[\n*_~`]/g, ' ').replace(/\s+/g, ' ').trim();
            const nama = description.split(/\s+[—–|]\s*/)[0] || description;
            return {
              title: `${nama} · ${prefix}${c.name}`.slice(0, 60),
              description: description.slice(0, 100) || 'Main game',
              id: `${prefix}${c.name}`
            };
          });
        // ---- KATALOG SATU PESAN (tanpa kategori berlapis, tanpa paginasi) ----
        // Batas WhatsApp hanya 10 opsi per menu interaktif, sedangkan registry punya
        // 170+ perintah. Jadi seluruh katalog ditulis sebagai TEKS dalam satu pesan
        // dan menu 10 tombol hanya memuat game unggulan.
        const garis = r => {
          // Katalog hanya menampilkan perintah dasar (tanpa taruhan contoh seperti
          // ".blackjack 100") supaya mudah diketik ulang.
          const perintah = String(r.id || '').trim().split(/\s+/)[0];
          const ket = String(r.description || r.title || 'Main game').replace(/\s+/g, ' ').trim();
          return `• *${perintah}* — ${ket.slice(0, 90)}`;
        };
        const bagian = [
          { judul: '🕹️ *HTML ARCADE — MAIN DI CHAT*', catatan: 'Ketuk, langsung main tanpa unduh file.', rows: htmlArcade },
          { judul: `🧠 *GAME KUIS* (${kuis.length})`, rows: kuis },
          { judul: `🎉 *GAME SERU* (${seru.length})`, rows: seru },
          { judul: `🎲 *PAPAN & MULTIPLAYER* (${papan.length})`, rows: papan },
          { judul: `🕹️ *GAME LAINNYA* (${sisa.length})`, rows: sisa }
        ];
        const kata = (Array.isArray(args) ? args.join(' ') : '').trim().toLowerCase();
        const semuaBaris = bagian.flatMap(b => b.rows.map(r => ({ ...r, __bagian: b.judul })));
        const jumlahKatalog = new Set(semuaBaris.map(r => namaDariId(r.id))).size;

        let judulPesan = `🎮 *GAME CENTER — EYΛNVERS*`;
        let isiPesan;
        if (kata) {
          const alias = { lainnya: 'game lainnya', all: 'game lainnya', semua: 'game lainnya' };
          const kunci = alias[kata] || kata;
          const cocok = semuaBaris.filter(r =>
            String(r.id).toLowerCase().includes(kunci) ||
            String(r.description || '').toLowerCase().includes(kunci) ||
            String(r.title || '').toLowerCase().includes(kunci));
          if (!cocok.length) {
            return m.reply(`🔍 Tidak ada game yang cocok dengan *${kata}*. Ketik *${prefix}gamecenter* untuk melihat semua game.`);
          }
          judulPesan = `🔍 *HASIL PENCARIAN: ${kata}* — ${cocok.length} game`;
          isiPesan = cocok.map(garis).join('\n') + `\n\nSemua game: *${prefix}gamecenter*`;
        } else {
          isiPesan = bagian.map(b =>
            `${b.judul}\n${b.catatan ? b.catatan + '\n' : ''}${b.rows.map(garis).join('\n')}`
          ).join('\n\n') +
            `\n\n━━━━━━━━━━━━━━━\n` +
            `🔎 Cari game: *${prefix}gamecenter <kata>* — contoh *${prefix}gamecenter kartu*\n` +
            `🏃 Sonic: *${prefix}sonic* • 💳 Saldo: *${prefix}balance* • 🖼️ Stiker audio: *${prefix}stcaudio*\n` +
            `Total ${jumlahKatalog} perintah game, semua tertulis di atas.`;
        }

        const homeRows = [
          { title: '🕹️ HTML Arcade', description: 'Tap Flight • Puzzle 8 • Memory Match — main di chat', id: `${prefix}gamehtml` },
          { title: '♟️ Catur', description: 'Catur vs AI, tap petak', id: `${prefix}chess` },
          { title: '🎲 Ludo', description: 'Papan tap + power-up', id: `${prefix}ludo` },
          { title: '🐍 Ular Tangga', description: 'Papan tap + power-up', id: `${prefix}ut` },
          { title: '🃏 UNO', description: 'Lawan bot atau multiplayer', id: `${prefix}uno` },
          { title: '❌⭕ TicTacToe', description: 'Papan tap, main bareng', id: `${prefix}ttt` },
          { title: '🏃 Sonic Ring Runner', description: 'Lari, lompat, kumpulkan ring', id: `${prefix}sonic` },
          { title: '🧠 Kuis Pilihan Ganda', description: 'Tap A/B/C/D • +150 💰', id: `${prefix}kuispg` },
          { title: '🟩 Wordle', description: 'Tebak kata 5 huruf', id: `${prefix}wordle` },
          { title: '🐺 Werewolf', description: 'Multiplayer malam', id: `${prefix}werewolf` }
        ];

        if (kata) return m.reply(`${judulPesan}

${isiPesan}`);

        // Katalog ditulis sebagai pesan TEKS tersendiri: batas bodi menu interaktif
        // jauh lebih kecil daripada batas teks, jadi 170+ perintah tidak dipaksa
        // masuk ke bodi tombol. Hasilnya tetap satu daftar utuh, tanpa halaman.
        await m.reply(`${judulPesan}

${isiPesan}`);
        return panel.sendInteractive(sock, m.chat, {
          title: '🎮 GAME CENTER — EYΛNVERS',
          text: `*${jumlahKatalog} perintah game* ada di pesan di atas.\n\n` +
            `🕹️ HTML Arcade (*${prefix}gamehtml*) dimainkan langsung di chat — tanpa unduh.\n` +
            `♟️ Papan: *${prefix}ttt*, *${prefix}chess*, *${prefix}ludo*, *${prefix}ut*, *${prefix}uno*.\n` +
            `🏃 Sonic: *${prefix}sonic* • 💳 Saldo: *${prefix}balance*.\n\n` +
            `ℹ️ Pesan bot (termasuk kartu game) bisa tampil dengan label *Diteruskan*. Itu jalur pengiriman bot, bukan pesan yang diteruskan orang lain.\n\n` +
            `Ketuk game unggulan di bawah, atau ketik perintah dari daftar.`,
          buttons: [{ type: 'select', title: '🎮 Game Center', rows: homeRows }]
        }, m.raw);
      }
    },

    mancing: {
      name: 'mancing', desc: '🎣 Mancing ikan — dapat uang & harta!', usage: 'mancing',
      alias: ['fishing', 'pancing'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        u.items = u.items || {};
        const pakaiUmpan = (u.items.umpan || 0) > 0;
        const biaya = pakaiUmpan ? 0 : 50;
        if (u.money < biaya) return m.reply('Uang tidak cukup untuk sewa alat pancing ($50)! *.daily* dulu.');
        if (pakaiUmpan) u.items.umpan--; else u.money -= 50;
        const IKAN = [
          { n: '🐟 Ikan Teri', v: 20, w: 35 }, { n: '🐠 Ikan Mas', v: 60, w: 28 },
          { n: '🐡 Ikan Buntal', v: 90, w: 17 }, { n: '🦀 Kepiting', v: 130, w: 10 },
          { n: '🐙 Gurita', v: 200, w: 6 }, { n: '🦈 Hiu Putih', v: 400, w: 3 }, { n: '🐋 Paus Emas LEGENDA', v: 1000, w: 1 }
        ];
        const total = IKAN.reduce((a, b) => a + b.w, 0);
        let r = Math.random() * total, ikan = IKAN[0];
        for (const i of IKAN) { r -= i.w; if (r <= 0) { ikan = i; break; } }
        u.money += ikan.v; u.menang = (u.menang || 0) + 1;
        u.akuarium = u.akuarium || {};
        u.akuarium[ikan.n] = (u.akuarium[ikan.n] || 0) + 1;
        db.save();
        await m.reply(`🎣 *STRIKE!* 🎉\n\nKamu mendapat: *${ikan.n}*\n💰 +${ikan.v} | 💳 Saldo: $${u.money.toLocaleString('id-ID')}\n${pakaiUmpan ? '🪱 Sisa umpan: ' + u.items.umpan : '💵 Sewa alat: $50 (beli umpan di *.toko* lebih hemat!)'}`);
        return panel.sendInteractive(sock, m.chat, {
          title: '🎣 MANCING LAGI?',
          text: 'Ketuk untuk lempar kail lagi 👇',
          buttons: [
            { id: `${cfg.prefix[0]}mancing`, text: '🎣 Mancing Lagi' },
            { id: `${cfg.prefix[0]}toko`, text: '🏪 Beli Umpan' },
            { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' }
          ]
        }, m.raw);
      }
    },

    hilo: {
      name: 'hilo', desc: '🃏 Hi-Lo — tebak kartu berikutnya lebih tinggi/rendah!', usage: 'hilo [bet] / hilo hi|lo|cash',
      alias: ['hilow'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
        const SUITS = ['♠️', '♥️', '♦️', '♣️'];
        const draw = () => ({ r: RANKS[Math.floor(Math.random() * 13)], s: SUITS[Math.floor(Math.random() * 4)], v: Math.floor(Math.random() * 13) });
        const show = c => `${c.r}${c.s}`;
        const u = db.user(m.sender);
        let s = hiloSessions.get(m.chat);
        if (s && Date.now() - s.at > 300000) { hiloSessions.delete(m.chat); s = null; }
        const againButtons = (streak) => ([
          { id: `${cfg.prefix[0]}hilo hi`, text: '📈 Lebih Tinggi' },
          { id: `${cfg.prefix[0]}hilo lo`, text: '📉 Lebih Rendah' },
          { id: `${cfg.prefix[0]}hilo cash`, text: `💰 Cash Out${streak ? ` (${streak} streak)` : ''}` }
        ]);
        if (sub === 'hi' || sub === 'lo') {
          if (!s) return m.reply('Tidak ada sesi Hi-Lo! Mulai: *hilo 100*');
          const next = draw();
          const old = s.card;
          const win = sub === 'hi' ? next.v > old.v : next.v < old.v;
          const seri = next.v === old.v;
          if (seri) {
            s.card = next;
            await m.reply(`🃏 ${show(old)} → *${show(next)}*\n🤝 *SERI!* Uang tetap. Lanjut?`);
            return panel.sendInteractive(sock, m.chat, { title: '🃏 HI-LO', text: `Kartu sekarang: *${show(s.card)}* | Streak: ${s.streak}`, buttons: againButtons(s.streak) }, m.raw);
          }
          if (win) {
            s.streak++;
            const mult = 1 + s.streak * 0.5;
            const hadiah = Math.floor(s.bet * mult);
            u.money += hadiah; s.card = next; s.at = Date.now();
            u.menang = (u.menang || 0) + 1; db.save();
            await m.reply(`🃏 ${show(old)} → *${show(next)}*\n🏆 *BENAR!* +${hadiah} 💰 (streak ${s.streak}, x${mult.toFixed(1)})`);
            return panel.sendInteractive(sock, m.chat, { title: '🃏 HI-LO — LANJUT?', text: `Kartu sekarang: *${show(s.card)}*\nCash out sekarang atau lanjut naikkan multiplier!`, buttons: againButtons(s.streak) }, m.raw);
          }
          u.money = Math.max(0, u.money - s.bet);
          hiloSessions.delete(m.chat); db.save();
          return m.reply(`🃏 ${show(old)} → *${show(next)}*\n💸 *SALAH!* -${s.bet} 💰\n\nMain lagi? *hilo ${s.bet}*`);
        }
        if (sub === 'cash' || sub === 'cashout') {
          if (!s) return m.reply('Tidak ada sesi Hi-Lo!');
          hiloSessions.delete(m.chat);
          return m.reply(`💰 *CASH OUT!* Streak ${s.streak} terkunci.\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`);
        }
        if (s) return m.reply('Masih ada sesi Hi-Lo! *hilo hi/lo* atau *hilo cash*.');
        const bet = Math.min(Math.max(parseInt(args[0], 10) || 100, 10), u.money);
        if (u.money < 10) return m.reply('Uang tidak cukup! *.daily* dulu.');
        s = { card: draw(), bet, streak: 0, at: Date.now() };
        hiloSessions.set(m.chat, s);
        return panel.sendInteractive(sock, m.chat, {
          title: '🃏 HI-LO',
          text: `Kartu sekarang: *${show(s.card)}*\nTaruhan: *$${bet}*\n\nKartu berikutnya lebih tinggi atau rendah? 👇`,
          buttons: againButtons(0)
        }, m.raw);
      }
    },

    roulette: {
      name: 'roulette', desc: '🎡 Roulette kasino — merah/hitam/genap/ganjil!', usage: 'roulette [merah|hitam|genap|ganjil] [bet]',
      alias: ['kasino'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const pilih = (args[0] || '').toLowerCase();
        const OPSI = ['merah', 'hitam', 'genap', 'ganjil'];
        const LABEL = { merah: '🔴 Merah', hitam: '⚫ Hitam', genap: '🟢 Genap', ganjil: '🟣 Ganjil' };
        const u = db.user(m.sender);
        if (!OPSI.includes(pilih)) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎡 ROULETTE',
            text: 'Pilih taruhanmu (x2 bayaran)!\n0 = bandar menang semua 👇',
            buttons: [
              { id: `${cfg.prefix[0]}roulette merah 100`, text: '🔴 Merah $100' },
              { id: `${cfg.prefix[0]}roulette hitam 100`, text: '⚫ Hitam $100' },
              { id: `${cfg.prefix[0]}roulette genap 100`, text: '🟢 Genap $100' },
              { id: `${cfg.prefix[0]}roulette ganjil 100`, text: '🟣 Ganjil $100' }
            ]
          }, m.raw);
        }
        const bet = Math.min(Math.max(parseInt(args[1], 10) || 100, 10), u.money);
        if (u.money < 10) return m.reply('Uang tidak cukup! *.daily* dulu.');
        const REDS = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
        const n = Math.floor(Math.random() * 37);
        const warna = n === 0 ? 'hijau' : (REDS.includes(n) ? 'merah' : 'hitam');
        const menang = n !== 0 && ((pilih === 'merah' && warna === 'merah') || (pilih === 'hitam' && warna === 'hitam') ||
          (pilih === 'genap' && n % 2 === 0) || (pilih === 'ganjil' && n % 2 === 1));
        u.money += menang ? bet : -bet;
        if (menang) u.menang = (u.menang || 0) + 1;
        db.save();
        await m.reply(`🎡 *ROULETTE*\n\n🎯 Bola jatuh di: *${n} ${warna === 'merah' ? '🔴' : warna === 'hitam' ? '⚫' : '🟢'}*\nTaruhan: ${LABEL[pilih]} $${bet}\n\n` +
          (menang ? `🏆 *MENANG!* +${bet} 💰` : `💸 *KALAH!* -${bet} 💰`) +
          `\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`);
        return panel.sendInteractive(sock, m.chat, {
          title: '🎡 ROULETTE — LAGI?',
          text: 'Pasang taruhan berikutnya 👇',
          buttons: [
            { id: `${cfg.prefix[0]}roulette ${pilih} ${bet}`, text: `🔁 Ulangi ${LABEL[pilih]}` },
            { id: `${cfg.prefix[0]}roulette`, text: '🎡 Ganti Taruhan' },
            { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' }
          ]
        }, m.raw);
      }
    },

    math: {
      name: 'math', desc: '🧮 Math cepat — hitung & tap A/B/C/D!', usage: 'math / math jawab A',
      alias: ['matematika', 'hitungcepat'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const letter = sub === 'jawab' ? (args[1] || '').toLowerCase() : sub;
        const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
        const cur = mathSessions.get(m.chat);
        if (['a', 'b', 'c', 'd'].includes(letter)) {
          if (!cur || Date.now() - cur.at > 120000) { mathSessions.delete(m.chat); return m.reply('Tidak ada soal aktif! Mulai: *math*'); }
          const idx = 'abcd'.indexOf(letter);
          const u = db.user(m.sender);
          mathSessions.delete(m.chat);
          if (idx === cur.answer) {
            u.money += 75; u.menang = (u.menang || 0) + 1; db.save();
            await m.reply(`🎉 *BENAR!* Jawabannya *${cur.sol}*\n+75 💰`);
          } else {
            await m.reply(`😔 *SALAH!* Jawaban benar: *${'ABCD'[cur.answer]}. ${cur.sol}*`);
          }
          return panel.sendInteractive(sock, m.chat, {
            title: '🧮 MATH CEPAT — LAGI?',
            text: 'Ketuk untuk soal berikutnya 👇',
            buttons: [
              { id: `${cfg.prefix[0]}math`, text: '▶️ Soal Berikutnya' },
              { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' },
              { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' }
            ]
          }, m.raw);
        }
        if (cur && Date.now() - cur.at <= 120000) return m.reply('Masih ada soal aktif! Jawab dulu ya.');
        const ops = [
          () => { const a = rand(12, 89), b = rand(12, 89); return { q: `${a} + ${b} = ?`, ans: a + b }; },
          () => { const a = rand(30, 99), b = rand(5, a - 5); return { q: `${a} − ${b} = ?`, ans: a - b }; },
          () => { const a = rand(3, 14), b = rand(3, 14); return { q: `${a} × ${b} = ?`, ans: a * b }; },
          () => { const b = rand(2, 12), ans = rand(3, 12); return { q: `${b * ans} ÷ ${b} = ?`, ans }; },
          () => { const a = rand(5, 20); return { q: `${a}² = ?`, ans: a * a }; }
        ];
        const gen = ops[Math.floor(Math.random() * ops.length)]();
        const optsSet = new Set([gen.ans]);
        while (optsSet.size < 4) { const v = gen.ans + rand(-18, 18); if (v >= 0 && v !== gen.ans) optsSet.add(v); }
        const o = [...optsSet].sort(() => Math.random() - 0.5);
        mathSessions.set(m.chat, { answer: o.indexOf(gen.ans), sol: gen.ans, at: Date.now() });
        return panel.sendInteractive(sock, m.chat, {
          title: '🧮 MATH CEPAT',
          text: `Berapa hasil dari:\n\n*${gen.q}*\n\n🎯 Ketuk jawabanmu 👇`,
          buttons: [
            ...o.map((v, i) => ({ id: `${cfg.prefix[0]}math jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${v}` })),
            { id: `${cfg.prefix[0]}stopgame`, text: '🏳️ Lewat' }
          ]
        }, m.raw);
      }
    },

    ibukota: {
      name: 'ibukota', desc: '🌍 Tebak ibu kota negara (TAP A/B/C/D)', usage: 'ibukota / ibukota jawab A',
      alias: ['geografi', 'ibukotadunia'],
      async run({ sock, m, args }) {
        await runTapQuiz(sock, m, args, 'ibukota', 'ibukota', '🌍 TEBAK IBU KOTA');
      }
    },



    petualangan: {
      name: 'petualangan', desc: '⚔️ RPG Petualangan — jelajah, lawan monster, kumpulkan harta!', usage: 'petualangan [mulai|serang|lanjut|kabur|minum|beli|status|selesai]',
      alias: ['rpg', 'adventure', 'dungeon'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = rpgSessions.get(m.chat);
        if (S && Date.now() - S.at > 900000) { rpgSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const stat = x => `❤️ HP: ${x.hp}/${x.maxHp} | ⚔️ ATK: ${x.atk} | 🛡️ Lv.${x.level}\n💰 Emas: ${x.gold} | 🧪 Potion: ${x.potions} | 🏠 Ruangan: ${x.room}`;
        const gameOver = async (alasan) => {
          const dapat = Math.floor(S.gold / 2);
          u.money += dapat; u.kalah = (u.kalah || 0) + 1; db.save();
          rpgSessions.delete(m.chat);
          return m.reply(`💀 *PETUALANGAN BERAKHIR!* ${alasan}\n\n${stat(S)}\nEmas diselamatkan: +$${dapat} 💰\n\nCoba lagi? *petualangan*`);
        };
        const roomPanel = () => panel.sendInteractive(sock, m.chat, {
          title: `⚔️ RUANGAN ${S.room}`,
          text: stat(S) + '\n\nMau apa sekarang? 👇',
          buttons: S.monster
            ? [
                { id: `${cfg.prefix[0]}petualangan serang`, text: `⚔️ Serang ${S.monster.name.split(' ')[0]}` },
                { id: `${cfg.prefix[0]}petualangan minum`, text: '🧪 Minum Potion' },
                { id: `${cfg.prefix[0]}petualangan kabur`, text: '🏃 Kabur' }
              ]
            : [
                { id: `${cfg.prefix[0]}petualangan lanjut`, text: '🚪 Ruangan Berikutnya' },
                { id: `${cfg.prefix[0]}petualangan minum`, text: '🧪 Minum Potion' },
                { id: `${cfg.prefix[0]}petualangan status`, text: '📊 Status' },
                { id: `${cfg.prefix[0]}petualangan selesai`, text: '🏁 Selesai & Ambil Emas' }
              ]
        }, m.raw);
        const MONS = [
          { name: '🐺 Serigala Liar', hp: 45, atk: 10, gold: 80, exp: 20 },
          { name: '🧟 Zombi Rimba', hp: 60, atk: 12, gold: 120, exp: 30 },
          { name: '👹 Raksasa Batu', hp: 75, atk: 15, gold: 180, exp: 45 },
          { name: '💀 Penyihir Gelap', hp: 55, atk: 22, gold: 200, exp: 50 },
          { name: '🐉 Naga Muda', hp: 95, atk: 18, gold: 280, exp: 70 }
        ];
        const cekLevel = () => {
          let up = false;
          while (S.exp >= S.level * 50) { S.exp -= S.level * 50; S.level++; S.atk += 3; S.maxHp += 15; S.hp = S.maxHp; up = true; }
          return up;
        };

        if (!S) {
          if (sub !== 'mulai') {
            return panel.sendInteractive(sock, m.chat, {
              title: '⚔️ PETUALANGAN RPG',
              text: 'Pilih kelas petualanganmu!\n🗡️ Ksatria: HP 100, ATK 15\n🏹 Pemanah: HP 80, ATK 20\n🧙 Penyihir: HP 70, ATK 25\n\nJelajahi ruangan, lawan monster, bawa pulang emas! 💰',
              buttons: [
                { id: `${cfg.prefix[0]}petualangan mulai ksatria`, text: '🗡️ Ksatria' },
                { id: `${cfg.prefix[0]}petualangan mulai pemanah`, text: '🏹 Pemanah' },
                { id: `${cfg.prefix[0]}petualangan mulai penyihir`, text: '🧙 Penyihir' }
              ]
            }, m.raw);
          }
          const K = { ksatria: { hp: 100, atk: 15 }, pemanah: { hp: 80, atk: 20 }, penyihir: { hp: 70, atk: 25 } }[(args[1] || '').toLowerCase()];
          if (!K) return m.reply('Pilih kelas: *ksatria / pemanah / penyihir*');
          S = { hp: K.hp, maxHp: K.hp, atk: K.atk, gold: 0, exp: 0, level: 1, potions: 2, room: 0, monster: null, at: Date.now() };
          rpgSessions.set(m.chat, S);
          await m.reply(`⚔️ *PETUALANGAN DIMULAI!*\n\n${stat(S)}\n\nKamu berdiri di mulut gua gelap... 🌑`);
          return roomPanel();
        }

        if (sub === 'status') { S.at = Date.now(); return m.reply(`⚔️ *STATUS PETUALANGAN*\n\n${stat(S)}`); }

        if (sub === 'selesai') {
          u.money += S.gold; u.menang = (u.menang || 0) + 1; db.save();
          rpgSessions.delete(m.chat);
          return m.reply(`🏆 *PETUALANGAN SELESAI!*\n\n${stat(S)}\nEmas dikonversi: *+$${S.gold}* 💰\n\nSampai jumpa, petualang! ⚔️`);
        }

        if (sub === 'minum') {
          if (!S.potions) return m.reply('Potion habis! Beli di pedagang atau cari mata air 🏞️');
          S.potions--; S.hp = Math.min(S.maxHp, S.hp + 40); S.at = Date.now();
          await m.reply(`🧪 *POTION TERPAKAI!* HP pulih: ${S.hp}/${S.maxHp} ❤️`);
          return roomPanel();
        }

        if (sub === 'beli') {
          if (S.gold < 50) return m.reply('Emas tidak cukup! (butuh 50)');
          S.gold -= 50; S.potions++; S.at = Date.now();
          await m.reply(`🛒 *POTION DIBELI!* (-50 emas)\n🧪 Potion: ${S.potions}`);
          return roomPanel();
        }

        if (sub === 'serang' && S.monster) {
          const dmgTo = Math.floor(S.atk * (0.7 + Math.random() * 0.6));
          const dmgFrom = Math.floor(S.monster.atk * (0.6 + Math.random() * 0.7));
          S.monster.hp -= dmgTo;
          S.hp -= dmgFrom;
          S.at = Date.now();
          if (S.monster.hp <= 0) {
            S.gold += S.monster.gold; S.exp += S.monster.exp;
            const nama = S.monster.name;
            const naik = cekLevel();
            S.monster = null;
            db.save();
            await m.reply(`⚔️ *${nama} DIKALAHKAN!*\n\n+${S.gold} emas total | +EXP\n${naik ? `\n🎉 *NAIK LEVEL ${S.level}!* ATK ${S.atk} | HP ${S.maxHp}\n` : ''}${stat(S)}`);
            return roomPanel();
          }
          if (S.hp <= 0) return gameOver('Kamu dikalahkan ' + S.monster.name + '!');
          await m.reply(`⚔️ *BENTROKAN!*\n\nKamu memberi *${dmgTo}* damage ke ${S.monster.name}\n${S.monster.name} memberi *${dmgFrom}* damage kepadamu!\n\n❤️ HP-mu: ${S.hp}/${S.maxHp} | Musuh: ${Math.max(0, S.monster.hp)} HP`);
          return roomPanel();
        }

        if (sub === 'kabur' && S.monster) {
          S.at = Date.now();
          if (Math.random() < 0.6) {
            const nama = S.monster.name;
            S.monster = null;
            await m.reply(`🏃 *BERHASIL KABUR* dari ${nama}!`);
            return roomPanel();
          }
          const dmgFrom = Math.floor(S.monster.atk * 0.8);
          S.hp -= dmgFrom;
          if (S.hp <= 0) return gameOver('Kamu tumbang saat mencoba kabur!');
          await m.reply(`🏃 *GAGAL KABUR!* ${S.monster.name} menyerangmu *${dmgFrom}* damage!\n❤️ HP: ${S.hp}/${S.maxHp}`);
          return roomPanel();
        }

        if (sub === 'lanjut' && !S.monster) {
          S.room++; S.at = Date.now();
          const r = Math.random();
          if (r < 0.45) {
            const mon = { ...MONS[Math.floor(Math.random() * MONS.length)] };
            S.monster = mon;
            await m.reply(`🚪 *RUANGAN ${S.room}*\n\n⚠️ *${mon.name}* muncul!\n❤️ ${mon.hp} HP | ⚔️ ATK ${mon.atk}\n\nApa yang kamu lakukan?!`);
            return roomPanel();
          }
          if (r < 0.68) {
            const g = 50 + Math.floor(Math.random() * 201);
            S.gold += g;
            await m.reply(`🚪 *RUANGAN ${S.room}*\n\n💎 *PETI HARTA!* +${g} emas!`);
            return roomPanel();
          }
          if (r < 0.80) {
            const d = 10 + Math.floor(Math.random() * 21);
            S.hp -= d;
            if (S.hp <= 0) return gameOver('Kamu terkena jebakan mematikan!');
            await m.reply(`🚪 *RUANGAN ${S.room}*\n\n🪤 *JEBAKAN!* -${d} HP\n❤️ HP: ${S.hp}/${S.maxHp}`);
            return roomPanel();
          }
          if (r < 0.93) {
            S.hp = S.maxHp;
            await m.reply(`🚪 *RUANGAN ${S.room}*\n\n🏞️ *MATA AIR AJAIB!* HP pulih penuh! (${S.hp}/${S.maxHp})`);
            return roomPanel();
          }
          await m.reply(`🚪 *RUANGAN ${S.room}*\n\n🧑‍🌾 *PEDAGANG MISTERIUS!*\n"Beli potion? Cuma 50 emas!"`);
          return panel.sendInteractive(sock, m.chat, {
            title: '🧑‍🌾 PEDAGANG',
            text: stat(S) + '\n\n🧪 Potion: 50 emas',
            buttons: [
              { id: `${cfg.prefix[0]}petualangan beli`, text: '🛒 Beli Potion (50)' },
              { id: `${cfg.prefix[0]}petualangan lanjut`, text: '🚶 Lewati' }
            ]
          }, m.raw);
        }
        return m.reply('Ketik *petualangan* untuk memulai petualangan baru!');
      }
    },

    rodahoki: {
      name: 'rodahoki', desc: '🎡 Roda keberuntungan — spin & menangkan hadiah!', usage: 'rodahoki',
      alias: ['spinwheel', 'wheel', 'rodahadiah'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        u.items = u.items || {};
        const COOLDOWN = 30 * 60 * 1000;
        const sisa = (u.lastWheel || 0) + COOLDOWN - Date.now();
        if (sisa > 0) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎡 RODA HOKI',
            text: `Roda masih di-charge! ⏳ Tunggu *${Math.ceil(sisa / 60000)} menit* lagi.`,
            buttons: [
              { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' },
              { id: `${cfg.prefix[0]}kotamisteri`, text: '📦 Kotak Misteri' }
            ]
          }, m.raw);
        }
        const HADIAH = [
          { t: '💰 $100', w: 28, f: () => { u.money += 100; } },
          { t: '💰 $250', w: 20, f: () => { u.money += 250; } },
          { t: '🪱 Umpan x2', w: 15, f: () => { u.items.umpan = (u.items.umpan || 0) + 2; } },
          { t: '💰 $500', w: 13, f: () => { u.money += 500; } },
          { t: '🧪 Potion x1', w: 10, f: () => { u.items.potion = (u.items.potion || 0) + 1; } },
          { t: '💰 $1.000', w: 8, f: () => { u.money += 1000; } },
          { t: '💎 $2.500', w: 4, f: () => { u.money += 2500; } },
          { t: '👑 JACKPOT $10.000!', w: 2, f: () => { u.money += 10000; } }
        ];
        const totalW = HADIAH.reduce((a, b) => a + b.w, 0);
        let roll = Math.random() * totalW, menang = HADIAH[0];
        for (const h of HADIAH) { roll -= h.w; if (roll <= 0) { menang = h; break; } }
        u.lastWheel = Date.now();
        menang.f();
        u.menang = (u.menang || 0) + 1;
        db.save();
        await m.reply(`🎡 *RODA BERPUTAR...*\n\n._._._._._._._._._\n\n🎉 *${menang.t}*\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nSpin lagi dalam 30 menit! ⏳`);
        return panel.sendInteractive(sock, m.chat, {
          title: '🎡 RODA HOKI',
          text: 'Ketuk tombol lain untuk hiburan 👇',
          buttons: [
            { id: `${cfg.prefix[0]}kotamisteri`, text: '📦 Kotak Misteri' },
            { id: `${cfg.prefix[0]}tantanganhari`, text: '🎯 Misi Harian' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
          ]
        }, m.raw);
      }
    },

    kuiskilat: {
      name: 'kuiskilat', desc: '⚡ Kuis Kilat — 10 soal beruntun, kumpulkan skor maksimal!', usage: 'kuiskilat / kuiskilat jawab A',
      alias: ['speedquiz', 'kuisberuntun'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const letter = sub === 'jawab' ? (args[1] || '').toLowerCase() : sub;
        const S = kilatSessions.get(m.chat);
        if (['a', 'b', 'c', 'd'].includes(letter)) {
          if (!S || Date.now() - S.at > 300000) { kilatSessions.delete(m.chat); return m.reply('Tidak ada sesi kuis kilat! Mulai: *kuiskilat*'); }
          const idx = 'abcd'.indexOf(letter);
          const q = S.soal[S.idx];
          const benar = idx === q.a;
          if (benar) S.skor++;
          S.idx++; S.at = Date.now();
          const u = db.user(m.sender);
          if (S.idx >= 10) {
            const hadiah = S.skor * 100 + (S.skor === 10 ? 2000 : 0);
            u.money += hadiah;
            if (S.skor >= 7) u.menang = (u.menang || 0) + 1;
            db.save();
            kilatSessions.delete(m.chat);
            const waktu = Math.round((Date.now() - S.mulai) / 1000);
            return panel.sendInteractive(sock, m.chat, {
              title: `⚡ KUIS KILAT SELESAI — ${S.skor}/10`,
              text: `🏆 Skor: *${S.skor}/10* (${waktu} detik)\n💰 Hadiah: *$${hadiah}*\n${S.skor === 10 ? '👑 SEMPURNA! Bonus $2.000!' : S.skor >= 7 ? '🔥 Hebat! Skor tinggi!' : '💪 Ayo coba lagi!'}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
              buttons: [
                { id: `${cfg.prefix[0]}kuiskilat`, text: '🔄 Main Lagi' },
                { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' },
                { id: `${cfg.prefix[0]}papan`, text: '📊 Papan' }
              ]
            }, m.raw);
          }
          const next = S.soal[S.idx];
          await m.reply(benar
            ? `✅ *BENAR!* ${'ABCD'[q.a]}. ${q.o[q.a]}\nSkor: ${S.skor} | Soal ${S.idx + 1}/10`
            : `❌ *SALAH!* Jawaban: *${'ABCD'[q.a]}. ${q.o[q.a]}*\nSkor: ${S.skor} | Soal ${S.idx + 1}/10`);
          return panel.sendInteractive(sock, m.chat, {
            title: `⚡ SOAL ${S.idx + 1}/10 (Skor ${S.skor})`,
            text: `*${next.q}*\n\n` + next.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
            buttons: [
              ...next.o.map((o, i) => ({ id: `${cfg.prefix[0]}kuiskilat jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 20)}` })),
              { id: `${cfg.prefix[0]}stopgame`, text: '🏳️ Stop' }
            ]
          }, m.raw);
        }
        if (S && Date.now() - S.at <= 300000) return m.reply('Masih ada sesi kuis kilat! Jawab dulu ya.');
        // bangun 10 soal acak dari semua set tap
        const semuaSoal = [];
        const pool = games.tapQuestions();
        if (pool.length < 10) return m.reply('Gagal memuat soal 😵');
        while (semuaSoal.length < 10) {
          const q = pool[Math.floor(Math.random() * pool.length)];
          if (!semuaSoal.includes(q)) semuaSoal.push(q);
        }
        const sesi = { soal: semuaSoal, idx: 0, skor: 0, mulai: Date.now(), at: Date.now() };
        kilatSessions.set(m.chat, sesi);
        const q0 = sesi.soal[0];
        return panel.sendInteractive(sock, m.chat, {
          title: '⚡ KUIS KILAT — SOAL 1/10',
          text: `10 soal beruntun! Skor maksimal = hadiah maksimal 💰\n(+ $100/soal • 10/10 = bonus $2.000)\n\n*${q0.q}*\n\n` + q0.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
          buttons: [
            ...q0.o.map((o, i) => ({ id: `${cfg.prefix[0]}kuiskilat jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 20)}` })),
            { id: `${cfg.prefix[0]}stopgame`, text: '🏳️ Stop' }
          ]
        }, m.raw);
      }
    },

    belajar: {
      name: 'belajar', desc: '📚 Belajar bahasa Inggris — flashcard tap A/B/C/D!', usage: 'belajar / belajar jawab A',
      alias: ['flashcard', 'english', 'belajaringgris'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const letter = sub === 'jawab' ? (args[1] || '').toLowerCase() : sub;
        const WORDS = [
          ['Apple', 'Apel'], ['Book', 'Buku'], ['Cat', 'Kucing'], ['Dog', 'Anjing'], ['House', 'Rumah'],
          ['Water', 'Air'], ['Fire', 'Api'], ['Friend', 'Teman'], ['School', 'Sekolah'], ['Teacher', 'Guru'],
          ['Student', 'Siswa'], ['Money', 'Uang'], ['Happy', 'Bahagia'], ['Sad', 'Sedih'], ['Fast', 'Cepat'],
          ['Slow', 'Lambat'], ['Big', 'Besar'], ['Small', 'Kecil'], ['Eat', 'Makan'], ['Sleep', 'Tidur'],
          ['Run', 'Berlari'], ['Read', 'Membaca'], ['Write', 'Menulis'], ['Love', 'Cinta'], ['Sun', 'Matahari'],
          ['Moon', 'Bulan'], ['Star', 'Bintang'], ['Rain', 'Hujan'], ['Mountain', 'Gunung'], ['Ocean', 'Samudra']
        ];
        const S = belajarSessions.get(m.chat);
        if (['a', 'b', 'c', 'd'].includes(letter)) {
          if (!S) return m.reply('Tidak ada sesi belajar! Mulai: *belajar*');
          const q = S.soal;
          const benar = 'abcd'.indexOf(letter) === q.a;
          const u = db.user(m.sender);
          if (benar) { S.streak++; u.money += 50; db.save(); }
          else S.streak = 0;
          const pesan = benar
            ? `✅ *BENAR!* ${q.o[q.a]}\n🔥 Streak: ${S.streak} | +$50 💰`
            : `❌ *SALAH!* Jawaban: *${q.o[q.a]}* (${q.q})\nStreak terputus!`;
          // soal baru
          const [en, idn] = WORDS[Math.floor(Math.random() * WORDS.length)];
          const optsSet = new Set([idn]);
          while (optsSet.size < 4) optsSet.add(WORDS[Math.floor(Math.random() * WORDS.length)][1]);
          const o = [...optsSet].sort(() => Math.random() - 0.5);
          S.soal = { q: en, o, a: o.indexOf(idn) };
          await m.reply(pesan);
          return panel.sendInteractive(sock, m.chat, {
            title: `📚 APA ARTI "${S.soal.q}"?`,
            text: `🔥 Streak: ${S.streak} | Jawaban benar +$50\n\nKetuk artinya 👇`,
            buttons: [
              ...S.soal.o.map((o2, i) => ({ id: `${cfg.prefix[0]}belajar jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o2}` })),
              { id: `${cfg.prefix[0]}stopgame`, text: '🏁 Selesai' }
            ]
          }, m.raw);
        }
        const [en, idn] = WORDS[Math.floor(Math.random() * WORDS.length)];
        const optsSet = new Set([idn]);
        while (optsSet.size < 4) optsSet.add(WORDS[Math.floor(Math.random() * WORDS.length)][1]);
        const o = [...optsSet].sort(() => Math.random() - 0.5);
        belajarSessions.set(m.chat, { soal: { q: en, o, a: o.indexOf(idn) }, streak: (S ? S.streak : 0) });
        return panel.sendInteractive(sock, m.chat, {
          title: `📚 APA ARTI "${en}"?`,
          text: 'Belajar bahasa Inggris sambil dapat uang! 🔥 Streak beruntun = bangga!\n\nKetuk artinya 👇',
          buttons: [
            ...o.map((o2, i) => ({ id: `${cfg.prefix[0]}belajar jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o2}` })),
            { id: `${cfg.prefix[0]}stopgame`, text: '🏁 Selesai' }
          ]
        }, m.raw);
      }
    },

    lanjutkanlirik: {
      name: 'lanjutkanlirik', desc: '🎵 Lanjutkan lirik lagu berikutnya (TAP A/B/C/D)', usage: 'lanjutkanlirik / lanjutkanlirik jawab A',
      alias: ['liriklanjut', 'lirikberikutnya'],
      async run({ sock, m, args }) {
        await runTapQuiz(sock, m, args, 'lanjut', 'lanjutkanlirik', '🎵 LANJUTKAN LIRIK');
      }
    },

    tambang: {
      name: 'tambang', desc: '🕳️ TAMBANG — Minesweeper tap 5x5! Bongkar peti, hindari bom, cash out kapan saja!', usage: 'tambang [mulai <bet> / <A1-E5> / bongkar / cash]',
      alias: ['minesweeper', 'mines', 'tambangemas'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = tambangSessions.get(m.chat);
        if (S && Date.now() - S.at > 600000) { tambangSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const HURUF = 'ABCDE';
        const gridText = () => {
          let t = '```\n  1  2  3  4  5\n';
          for (let r = 0; r < 5; r++) {
            t += HURUF[r] + ' ';
            for (let c = 0; c < 5; c++) {
              const i = r * 5 + c;
              t += (S.revealed.has(i) ? (S.mines.has(i) ? '💥' : '💰') : '⬜') + ' ';
            }
            t += '\n';
          }
          return t + '```';
        };
        const rowsUnrevealed = () => {
          const rows = [];
          for (let i = 0; i < 25; i++) {
            if (!S.revealed.has(i)) {
              const rc = HURUF[Math.floor(i / 5)] + ((i % 5) + 1);
              rows.push({ id: `${cfg.prefix[0]}tambang ${rc}`, title: `Kotak ${rc}`, description: 'Bongkar kotak ini' });
            }
          }
          return rows;
        };
        const hadiahNow = () => Math.floor(S.bet * (1 + S.revealed.size * 0.15));

        if (!S) {
          const bet = parseInt(args[1], 10) || 100;
          if (sub === 'mulai' || !sub) {
            if (bet < 10 || bet > u.money) return m.reply('Bet minimal $10 dan tidak boleh melebihi saldo! 💸');
            const mines = new Set();
            while (mines.size < 5) mines.add(Math.floor(Math.random() * 25));
            S = { bet, mines, revealed: new Set(), at: Date.now() };
            tambangSessions.set(m.chat, S);
            u.money -= bet;
            db.save();
            await m.reply(`🕳️ *TAMBANG DIMULAI!*\nBet: $${bet} 💰\n5 bom tersembunyi di 25 kotak!\n\nBongkar kotak — makin banyak peti aman, makin besar hadiah! 💎\n*Bisa cash out kapan saja!*`);
          } else return m.reply(`Gunakan: *tambang mulai <bet>*\nContoh: *tambang mulai 200*`);
        } else {
          const rc = sub.toUpperCase();
          if (/^[A-E][1-5]$/.test(rc)) {
            const i = (HURUF.indexOf(rc[0])) * 5 + (parseInt(rc[1], 10) - 1);
            if (S.revealed.has(i)) return m.reply('Kotak itu sudah dibongkar!');
            S.at = Date.now();
            if (S.mines.has(i)) {
              S.revealed.add(i);
              tambangSessions.delete(m.chat);
              return panel.sendInteractive(sock, m.chat, {
                title: '💥 BOOM! KENA BOM!',
                text: `${gridText()}\nKamu membongkar kotak *${rc}* yang berisi BOM!\n💸 Bet $${S.bet} hangus!\n\nCoba lagi? Lady Luck menunggu! 🍀`,
                buttons: [
                  { id: `${cfg.prefix[0]}tambang mulai ${S.bet}`, text: '🔄 Main Lagi' },
                  { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
                ]
              }, m.raw);
            }
            S.revealed.add(i);
            if (S.revealed.size === 20) {
              const hadiah = hadiahNow();
              u.money += hadiah;
              u.menang = (u.menang || 0) + 1;
              db.save();
              tambangSessions.delete(m.chat);
              return panel.sendInteractive(sock, m.chat, {
                title: '👑 TAMBAH SEMPURNA!',
                text: `${gridText()}\nKamu membongkar SEMUA peti aman!\n💰 Hadiah: *$${hadiah}*\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
                buttons: [{ id: `${cfg.prefix[0]}tambang mulai ${S.bet}`, text: '🔄 Main Lagi' }, { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }]
              }, m.raw);
            }
            return panel.sendInteractive(sock, m.chat, {
              title: `💎 AMAN! (${S.revealed.size}/20 peti)`,
              text: `${gridText()}\nKotak *${rc}* berisi PETI EMAS! 💰\nHadiah jika cash out sekarang: *$${hadiahNow()}*`,
              buttons: [
                ...rowsUnrevealed().slice(0, 8).map(r => ({ id: r.id, text: r.title })),
                { id: `${cfg.prefix[0]}tambang cash`, text: `💰 Cash Out ($${hadiahNow()})` }
              ]
            }, m.raw);
          }
          if (sub === 'cash') {
            const hadiah = hadiahNow();
            u.money += hadiah;
            u.menang = (u.menang || 0) + 1;
            db.save();
            tambangSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: '💰 CASH OUT BERHASIL!',
              text: `${gridText()}\nPeti dibongkar: ${S.revealed.size}\n💰 Hadiah: *$${hadiah}*\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nKeputusan tepat! 🧠`,
              buttons: [{ id: `${cfg.prefix[0]}tambang mulai ${S.bet}`, text: '🔄 Main Lagi' }, { id: `${cfg.prefix[0]}rodahoki`, text: '🎡 Roda Hoki' }]
            }, m.raw);
          }
          return panel.sendInteractive(sock, m.chat, {
            title: '🕳️ TAMBANG — PILIH KOTAK',
            text: `${gridText()}\nBet: $${S.bet} | Peti: ${S.revealed.size} | Cash out: *$${hadiahNow()}*`,
            buttons: [
              ...rowsUnrevealed().slice(0, 8).map(r => ({ id: r.id, text: r.title })),
              { id: `${cfg.prefix[0]}tambang cash`, text: `💰 Cash Out` }
            ]
          }, m.raw);
        }
        if (!tambangSessions.has(m.chat)) return;
        return panel.sendInteractive(sock, m.chat, {
          title: '🕳️ TAMBANG — PILIH KOTAK',
          text: `${gridText()}\nBet: $${S.bet} | Peti: 0 | Cash out: *$${S.bet}*\nKetuk kotak untuk bongkar 👇`,
          buttons: [
            ...rowsUnrevealed().slice(0, 8).map(r => ({ id: r.id, text: r.title })),
            { id: `${cfg.prefix[0]}tambang cash`, text: '💰 Cash Out' }
          ]
        }, m.raw);
      }
    },



    susunkata: {
      name: 'susunkata', desc: '🧩 Susun kata yang teracak — ketik jawabannya!', usage: 'susunkata / susunkata jawab <kata> / susunkata hint',
      alias: ['wordscramble', 'ttskata', 'acakkata'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = kataSessions.get(m.chat);
        if (S && S.mode === 'susun' && Date.now() - S.at > 180000) { kataSessions.delete(m.chat); S = null; }
        const gamesLib = require('../lib/games');
        const u = db.user(m.sender);
        const acak = w => w.split('').sort(() => Math.random() - 0.5).join('');
        const soalBaru = () => {
          const k = gamesLib.KATA_ACAL[Math.floor(Math.random() * gamesLib.KATA_ACAL.length)];
          return { kata: k.kata, petunjuk: k.petunjuk, teracak: acak(k.kata), hint: false, at: Date.now() };
        };
        if (sub === 'hint' && S) {
          S.hint = true; S.at = Date.now();
          return m.reply(`💡 *PETUNJUK:* ${S.petunjuk}\nHuruf pertama: *${S.kata[0]}* (${S.kata.length} huruf)`);
        }
        /* ==================================================================
         * BUG YANG DIPERBAIKI — "jawaban susunkata tidak dibalas bot".
         * Dulu HANYA bentuk *.susunkata jawab <kata>* yang diterima.
         * User yang menjawab polos ("mobil") mendapat DIAM total karena
         * perintah ini memakai sesi sendiri (kataSessions), bukan sesi
         * lib/games, sehingga jalur jawaban-tanpa-prefix tidak mengenalnya.
         * Sekarang jawaban polos juga dinilai.
         * ================================================================== */
        if (S && sub && sub !== 'jawab' && sub !== 'hint' && sub !== 'skip') {
          const jawaban = args.join(' ').toUpperCase().replace(/[^A-Z]/g, '');
          if (jawaban && jawaban === S.kata) {
            const hadiah = S.hint ? 60 : 120;
            u.money += hadiah; u.menang = (u.menang || 0) + 1; db.save();
            kataSessions.set(m.chat, soalBaru());
            const next = kataSessions.get(m.chat);
            try { require('../lib/games').sessions.set(m.chat, { type: 'susunkata', chat: m.chat, question: { q: next.teracak, a: next.kata }, player: m.sender, created: Date.now() }); } catch (_) {}
            await m.reply(`🎉 *BENAR!* ${jawaban}\n+*$${hadiah}* ${S.hint ? '(pakai hint)' : '(tanpa hint!)'} 💰`);
            return panel.sendInteractive(sock, m.chat, {
              title: '🧩 SUSUN KATA — LAGI!',
              text: `Susun huruf ini jadi kata:\n\n*${next.teracak.split('').join(' ')}*\n(${next.kata.length} huruf)\n\nKetik jawabanmu langsung, minta 💡 Hint, atau lewati!`,
              buttons: [
                { id: `${cfg.prefix[0]}susunkata hint`, text: '💡 Petunjuk' },
                { id: `${cfg.prefix[0]}susunkata skip`, text: '⏭️ Soal Lain' },
                { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
              ]
            }, m.raw);
          }
          /* bukan jawaban benar: beri tahu, tapi jangan diam */
          if (jawaban === S.kata.toUpperCase()) return; // (sudah ditangani di atas)
          await m.reply(`❌ *SALAH!* Coba lagi, atau ketik *${cfg.prefix[0]}susunkata hint* untuk petunjuk.`);
          return;
        }
        if (sub === 'jawab' && S) {
          const jwb = (args[1] || '').toUpperCase().replace(/[^A-Z]/g, '');
          if (jwb === S.kata) {
            const hadiah = S.hint ? 60 : 120;
            u.money += hadiah; u.menang = (u.menang || 0) + 1; db.save();
            kataSessions.set(m.chat, soalBaru());
            const next = kataSessions.get(m.chat);
            await m.reply(`🎉 *BENAR!* ${jwb}\n+*$${hadiah}* ${S.hint ? '(pakai hint)' : '(tanpa hint!)'} 💰`);
            return panel.sendInteractive(sock, m.chat, {
              title: '🧩 SUSUN KATA — LAGI!',
              text: `Susun huruf ini jadi kata:\n\n*${next.teracak.split('').join(' ')}*\n(${next.kata.length} huruf)\n\nKetik *susunkata jawab <kata>* atau minta 💡 Hint!`,
              buttons: [
                { id: `${cfg.prefix[0]}susunkata hint`, text: '💡 Petunjuk' },
                { id: `${cfg.prefix[0]}susunkata skip`, text: '⏭️ Soal Lain' },
                { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
              ]
            }, m.raw);
          }
          return m.reply(`❌ *SALAH!* Coba lagi atau minta 💡 Petunjuk!`);
        }
        if (sub === 'skip' || !S || S.mode !== 'susun') {
          kataSessions.set(m.chat, soalBaru());
          S = kataSessions.get(m.chat);
        }
        try { require('../lib/games').sessions.set(m.chat, { type: 'susunkata', chat: m.chat, question: { q: S.teracak, a: S.kata }, player: m.sender, created: Date.now() }); } catch (_) {}
        /* daftarkan ke lib/games supaya jalur jawaban-tanpa-prefix tahu ada
           permainan berjalan di chat ini (tanpa ini jawaban polos diabaikan
           oleh index.js karena games.get() mengembalikan null). */
        try {
          const gLib = require('../lib/games');
          gLib.sessions.set(m.chat, { type: 'susunkata', chat: m.chat, question: { q: S.teracak, a: S.kata }, player: m.sender, created: Date.now() });
        } catch (_) {}
        return panel.sendInteractive(sock, m.chat, {
          title: '🧩 SUSUN KATA',
          text: `Susun huruf ini jadi kata:\n\n*${S.teracak.split('').join(' ')}*\n(${S.kata.length} huruf)\n\nKetik *susunkata jawab <kata>* atau minta petunjuk 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}susunkata hint`, text: '💡 Petunjuk' },
            { id: `${cfg.prefix[0]}susunkata skip`, text: '⏭️ Soal Lain' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
          ]
        }, m.raw);
      }
    },

    siapaaku: {
      name: 'siapaaku', desc: '❓ Siapakah Aku? Tebak dari deskripsi (TAP A/B/C/D)', usage: 'siapaaku / siapaaku jawab A',
      alias: ['whoami', 'siapakahaku'],
      async run({ sock, m, args }) {
        await runTapQuiz(sock, m, args, 'siapaaku', 'siapaaku', '❓ SIAPIAKU');
      }
    },

    kepribadian: {
      name: 'kepribadian', desc: '🧠 Kuis Kepribadian — 5 soal tap, temukan tipe jiwamu!', usage: 'kepribadian / kepribadian jawab A',
      alias: ['personality', 'tipkepribadian', 'teskepribadian'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const letter = sub === 'jawab' ? (args[1] || '').toLowerCase() : sub;
        const SOAL = [
          { q: '🎉 Di pesta, kamu...', o: ['Menyapa semua orang', 'Ngobrol dekat teman', 'Mengatur acara', 'Duduk tenang menikmati'], skor: ['s', 'm', 'k', 'p'] },
          { q: '📋 Saat kerja kelompok, kamu...', o: ['Memotivasi tim', 'Menyusun detail', 'Mengambil keputusan', 'Mendukung dari belakang'], skor: ['s', 'm', 'k', 'p'] },
          { q: '😰 Saat stres, kamu...', o: ['Cerita ke orang', 'Menyendiri mikir', 'Langsung cari solusi', 'Tidur / santai'], skor: ['s', 'm', 'k', 'p'] },
          { q: '🎁 Kamu paling senang...', o: ['Berkumpul bareng', 'Hobi sempurna', 'Meraih target', 'Waktu tenang'], skor: ['s', 'm', 'k', 'p'] },
          { q: '🚀 Impianmu...', o: ['Punya banyak teman', 'Karya sempurna', 'Jadi pemimpin', 'Hidup damai'], skor: ['s', 'm', 'k', 'p'] }
        ];
        const TIPE = {
          s: { nama: '☀️ SANGUINIS — Jiwa Ceria', desc: 'Kamu energik, ramah, dan menular! Kamu cahaya di setiap ruangan. ✨' },
          m: { nama: '🌙 MELANKOLIS — Jiwa Sempurna', desc: 'Kamu detail, kreatif, dan penuh perhatian. Karyamu selalu berkualitas! 🎨' },
          k: { nama: '🔥 KOLERIS — Jiwa Pemimpin', desc: 'Kamu tegas, visioner, dan penuh aksi. Lahir untuk memimpin! 👑' },
          p: { nama: '🌊 PLEGMATIS — Jiwa Damai', desc: 'Kamu tenang, bijaksana, dan bisa diandalkan. Ketenanganmu menular. 🍃' }
        };
        const S = kepribadianSessions.get(m.chat);
        if (['a', 'b', 'c', 'd'].includes(letter)) {
          if (!S || Date.now() - S.at > 300000) { kepribadianSessions.delete(m.chat); return m.reply('Mulai dulu: *kepribadian*'); }
          const idx = 'abcd'.indexOf(letter);
          const kunci = SOAL[S.idx].skor[idx];
          S.hasil[kunci] = (S.hasil[kunci] || 0) + 1;
          S.idx++; S.at = Date.now();
          if (S.idx >= 5) {
            const juara = Object.entries(S.hasil).sort((a, b) => b[1] - a[1])[0][0];
            const t = TIPE[juara];
            kepribadianSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `🧠 HASIL: ${t.nama}`,
              text: `${t.desc}\n\n📊 Detail:\n${Object.entries(S.hasil).map(([k, v]) => `${TIPE[k].nama.split(' ')[0]} ${'█'.repeat(v)}${'░'.repeat(5 - v)} ${v}`).join('\n')}\n\nBagikan ke temanmu! 💕`,
              buttons: [
                { id: `${cfg.prefix[0]}kepribadian`, text: '🔄 Ulangi Kuis' },
                { id: `${cfg.prefix[0]}cocok`, text: '💕 Uji Kecocokan' },
                { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
              ]
            }, m.raw);
          }
          const q = SOAL[S.idx];
          return panel.sendInteractive(sock, m.chat, {
            title: `🧠 KUIS KEPRIBADIAN — ${S.idx + 1}/5`,
            text: `*${q.q}*\n\n` + q.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
            buttons: q.o.map((o, i) => ({ id: `${cfg.prefix[0]}kepribadian jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 20)}` }))
          }, m.raw);
        }
        kepribadianSessions.set(m.chat, { idx: 0, hasil: { s: 0, m: 0, k: 0, p: 0 }, at: Date.now() });
        const q0 = SOAL[0];
        return panel.sendInteractive(sock, m.chat, {
          title: '🧠 KUIS KEPRIBADIAN — 1/5',
          text: `Temukan tipe jiwamu dalam 5 pertanyaan! 🌟\n\n*${q0.q}*\n\n` + q0.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
          buttons: q0.o.map((o, i) => ({ id: `${cfg.prefix[0]}kepribadian jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 20)}` }))
        }, m.raw);
      }
    },

    cocok: {
      name: 'cocok', desc: '💕 Uji Kecocokan dua orang — seru bareng teman!', usage: 'cocok @user1 @user2',
      alias: ['jodoh', 'kecocokan', 'compat'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const men = m.mentions && m.mentions.length >= 2 ? m.mentions.slice(0, 2) : null;
        if (!men) return m.reply(`Tag 2 orang! Contoh: *${cfg.prefix[0]}cocok @Budi @Siti* 💕`);
        const [a, b] = men;
        if (a === b) return m.reply('Harus dua orang berbeda 😅');
        // hash stabil tapi seru
        const seedStr = [a, b].sort().join('|');
        let h = 0;
        for (const ch of seedStr) h = (h * 31 + ch.charCodeAt(0)) % 1000000;
        const persen = 40 + (h % 61); // 40-100
        const label = persen >= 95 ? '💞 JODOH DUNIA AKHIRAT!' : persen >= 85 ? '💕 Sangat Serasi!' : persen >= 70 ? '😊 Cocok Banget!' : persen >= 55 ? '🙂 Lumayan Cocok!' : persen >= 45 ? '🤔 Perlu Usaha!' : '😹 Berantem Terus Tapi Sayang!';
        const detail = [
          ['💬 Komunikasi', 50 + (h % 50)],
          ['🎯 Kecocokan Hobi', 40 + ((h >> 2) % 60)],
          ['❤️ Chemistry', 45 + ((h >> 4) % 55)],
          ['🔮 Masa Depan', 50 + ((h >> 6) % 50)]
        ];
        return panel.sendInteractive(sock, m.chat, {
          title: `💕 HASIL KECOCOKAN ${persen}%`,
          text: `@${a.split('@')[0]} ❤️ @${b.split('@')[0]}\n\n*${label}*\n\n${detail.map(([k, v]) => `${k}: ${'█'.repeat(Math.round(v / 10))}${'░'.repeat(10 - Math.round(v / 10))} ${v}%`).join('\n')}\n\n_Note: cuma buat seru-seruan ya! 😆_`,
          buttons: [
            { id: `${cfg.prefix[0]}cocok @${a.split('@')[0]} @${b.split('@')[0]}`, text: '🔄 Hitung Ulang' },
            { id: `${cfg.prefix[0]}kepribadian`, text: '🧠 Kuis Kepribadian' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
          ],
          mentions: men
        }, m.raw);
      }
    },

    aduotak: {
      name: 'aduotak', desc: '⚔️ Adu Otak 1v1 — tantang teman, jawab 5 soal, pemenang bawa taruhan!', usage: 'aduotak @teman / aduotak terima|tolak|jawab A',
      alias: ['duel', 'adu', 'duelquiz'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const letter = sub === 'jawab' ? (args[1] || '').toLowerCase() : '';
        let S = duelSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { duelSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const nama = j => j.split('@')[0];

        if (sub === 'terima' && S && S.stage === 'tantang' && m.sender === S.p2) {
          if (u.money < 100 || db.user(S.p1).money < 100) return m.reply('Saldo salah satu tidak cukup ($100)! 💸');
          u.money -= 100; db.user(S.p1).money -= 100; db.save();
          S.stage = 'main'; S.idx = 0; S.s1 = 0; S.s2 = 0; S.giliran = S.p1; S.at = Date.now();
          const pool = require('../lib/games').tapQuestions();
          S.soal = [...pool].sort(() => Math.random() - 0.5).slice(0, 5);
          const q = S.soal[0];
          return panel.sendInteractive(sock, m.chat, {
            title: '⚔️ ADU OTAK DIMULAI!',
            text: `💰 Taruhan: $200 (100/100)\n${nama(S.p1)} vs ${nama(S.p2)}\n\nGiliran: *${nama(S.p1)}* menjawab dulu!\n\n*${q.q}*\n\n` + q.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
            buttons: q.o.map((o, i) => ({ id: `${cfg.prefix[0]}aduotak jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
          }, m.raw);
        }
        if (sub === 'tolak' && S && S.stage === 'tantang' && m.sender === S.p2) {
          duelSessions.delete(m.chat);
          return m.reply(`❌ Tantangan ditolak oleh ${nama(S.p2)}.`);
        }
        if (['a', 'b', 'c', 'd'].includes(letter) && S && S.stage === 'main') {
          if (m.sender !== S.giliran) return m.reply('Belum giliranmu! ⏳');
          const q = S.soal[S.idx];
          const benar = 'abcd'.indexOf(letter) === q.a;
          if (benar) { if (S.giliran === S.p1) S.s1++; else S.s2++; }
          S.at = Date.now();
          if (S.giliran === S.p2) {
            // kedua pemain sudah jawab soal ini → next
            S.idx++;
            S.giliran = S.p1;
            if (S.idx >= 5) {
              const menang = S.s1 === S.s2 ? null : (S.s1 > S.s2 ? S.p1 : S.p2);
              const db2 = db;
              if (menang) { db2.user(menang).money += 200; db2.user(menang).menang = (db2.user(menang).menang || 0) + 1; }
              else { db2.user(S.p1).money += 100; db2.user(S.p2).money += 100; }
              db2.save();
              duelSessions.delete(m.chat);
              return panel.sendInteractive(sock, m.chat, {
                title: menang ? `🏆 ${nama(menang)} MENANG!` : '🤝 SERI!',
                text: `Skor: ${nama(S.p1)} ${S.s1} — ${S.s2} ${nama(S.p2)}\n${benar ? `✅ ${nama(m.sender)} benar di soal terakhir!` : `❌ Soal terakhir salah`}\n💰 ${menang ? `+$200 untuk ${nama(menang)}!` : 'Taruhan dikembalikan!'}`,
                buttons: [
                  { id: `${cfg.prefix[0]}aduotak @${nama(S.p2)}`, text: '🔄 Tantang Ulang' },
                  { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
                ]
              }, m.raw);
            }
            S.giliran = S.p1;
          } else {
            S.giliran = S.p2;
          }
          const nextQ = S.soal[Math.min(S.idx, 4)];
          await m.reply(benar ? `✅ *BENAR!* ${nama(m.sender)} +1 skor!` : `❌ *SALAH!* Jawaban: ${nextQ && S.soal[S.idx - 1] ? S.soal[S.idx - 1].o[S.soal[S.idx - 1].a] : ''}`);
          if (S.giliran === S.p2 && S.idx < 5) {
            // giliran p2 jawab soal yang sama — tampilkan soal yang sama
            const qSame = S.soal[S.idx];
            return panel.sendInteractive(sock, m.chat, {
              title: `⚔️ GILIRAN ${nama(S.p2)} — Soal ${S.idx + 1}/5`,
              text: `Skor: ${nama(S.p1)} ${S.s1} — ${S.s2} ${nama(S.p2)}\n\n*${qSame.q}*\n\n` + qSame.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
              buttons: qSame.o.map((o, i) => ({ id: `${cfg.prefix[0]}aduotak jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
            }, m.raw);
          }
          const qN = S.soal[S.idx];
          return panel.sendInteractive(sock, m.chat, {
            title: `⚔️ GILIRAN ${nama(S.p1)} — Soal ${S.idx + 1}/5`,
            text: `Skor: ${nama(S.p1)} ${S.s1} — ${S.s2} ${nama(S.p2)}\n\n*${qN.q}*\n\n` + qN.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
            buttons: qN.o.map((o, i) => ({ id: `${cfg.prefix[0]}aduotak jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
          }, m.raw);
        }
        const men = m.mentions && (m.mentions || [])[0];
        if (!men) return m.reply(`Tag temanmu untuk ditantang!\nContoh: *${cfg.prefix[0]}aduotak @teman* ⚔️\n\n💰 Taruhan $100/orang, pemenang bawa $200!`);
        if (men === m.sender) return m.reply('Tidak bisa melawan diri sendiri! 😅');
        if (S) return m.reply('Masih ada duel berlangsung! Selesaikan dulu.');
        duelSessions.set(m.chat, { p1: m.sender, p2: men, stage: 'tantang', at: Date.now() });
        return panel.sendInteractive(sock, m.chat, {
          title: '⚔️ TANTANGAN ADU OTAK!',
          text: `${nama(m.sender)} menantang *${nama(men)}*!\n💰 Taruhan: $100/orang\n🧠 5 soal — skor tertinggi menang!\n\n${nama(men)}, terima tantangan?`,
          buttons: [
            { id: `${cfg.prefix[0]}aduotak terima`, text: '⚔️ Terima Tantangan!' },
            { id: `${cfg.prefix[0]}aduotak tolak`, text: '❌ Tolak' }
          ]
        }, m.raw);
      }
    },

    balapan: {
      name: 'balapan', desc: '🏁 Balapan Tap — adu cepat jari! Gabung, maju, menangkan taruhan!', usage: 'balapan / balapan gabung|mulai|maju',
      alias: ['race', 'balap', 'adulari'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = balapSessions.get(m.chat);
        if (S && Date.now() - S.at > 600000) { balapSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const nama = j => j.split('@')[0];
        const TRACK = 15;
        const render = () => Object.entries(S.players).map(([jid, pos]) => {
          const bar = '·'.repeat(Math.max(0, pos)) + '🏎️' + '·'.repeat(Math.max(0, TRACK - pos)) + '🏁';
          return `*${nama(jid)}*\n\`${bar}\` ${pos}/${TRACK}`;
        }).join('\n\n');

        if (sub === 'gabung') {
          if (S && S.started) return m.reply('Balapan sudah dimulai!');
          if (!S) { balapSessions.set(m.chat, S = { players: {}, pot: 0, started: false, at: Date.now() }); }
          if (S.players[m.sender]) return m.reply('Kamu sudah ikut!');
          if (Object.keys(S.players).length >= 6) return m.reply('Penuh! Maksimal 6 pembalap.');
          if (u.money < 50) return m.reply('Butuh $50 untuk ikut balapan! 💸');
          u.money -= 50; S.pot += 50; S.players[m.sender] = 0; S.at = Date.now(); db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🏁 BALAPAN TAP',
            text: `✅ ${nama(m.sender)} gabung! (${Object.keys(S.players).length}/6)\n💰 Taruhan: $50/orang | Total hadiah: $${S.pot}\n\nKumpulkan pembalap lalu mulai!`,
            buttons: [
              { id: `${cfg.prefix[0]}balapan gabung`, text: '🏁 Gabung ($50)' },
              { id: `${cfg.prefix[0]}balapan mulai`, text: '🚀 Mulai Balapan!' },
              { id: `${cfg.prefix[0]}balapan batal`, text: '❌ Batal' }
            ]
          }, m.raw);
        }
        if (sub === 'batal' && S && !S.started) {
          for (const jid of Object.keys(S.players)) db.user(jid).money += 50;
          db.save();
          balapSessions.delete(m.chat);
          return m.reply('❌ Balapan dibatalkan, taruhan dikembalikan.');
        }
        if (sub === 'mulai') {
          if (!S || S.started) return m.reply('Tidak ada balapan yang bisa dimulai! *balapan* dulu.');
          if (Object.keys(S.players).length < 2) return m.reply('Minimal 2 pembalap!');
          S.started = true; S.at = Date.now();
          return panel.sendInteractive(sock, m.chat, {
            title: '🏁 BALAPAN DIMULAI!',
            text: render() + '\n\nSiapa cepat jari-nya dia menang! 🏎️💨\nKetuk [🏃 MAJU!] untuk lari!',
            buttons: [
              { id: `${cfg.prefix[0]}balapan maju`, text: '🏃 MAJU!' },
              { id: `${cfg.prefix[0]}balapan hasil`, text: '📊 Posisi' }
            ]
          }, m.raw);
        }
        if (sub === 'maju' && S && S.started) {
          if (S.players[m.sender] === undefined) return m.reply('Kamu tidak ikut balapan ini!');
          const langkah = 1 + Math.floor(Math.random() * 2);
          S.players[m.sender] = Math.min(TRACK, S.players[m.sender] + langkah);
          S.at = Date.now();
          if (S.players[m.sender] >= TRACK) {
            u.money += S.pot; u.menang = (u.menang || 0) + 1; db.save();
            balapSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `🏆 ${nama(m.sender)} MENANG BALAPAN!`,
              text: `${render()}\n\n💰 Hadiah: *$${S.pot}* untuk ${nama(m.sender)}!\n🔥 Kecepatan jari luar biasa!`,
              buttons: [{ id: `${cfg.prefix[0]}balapan gabung`, text: '🔄 Balapan Baru' }, { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }]
            }, m.raw);
          }
          return panel.sendInteractive(sock, m.chat, {
            title: `🏎️ ${nama(m.sender)} MAJU ${langkah} LANGKAH!`,
            text: render() + '\n\nTerus ketuk [🏃 MAJU]!',
            buttons: [
              { id: `${cfg.prefix[0]}balapan maju`, text: '🏃 MAJU!' },
              { id: `${cfg.prefix[0]}balapan hasil`, text: '📊 Posisi' }
            ]
          }, m.raw);
        }
        if (S && S.started) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🏁 POSISI BALAPAN',
            text: render(),
            buttons: [{ id: `${cfg.prefix[0]}balapan maju`, text: '🏃 MAJU!' }]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🏁 BALAPAN TAP',
          text: 'Balapan adu cepat jari! 🏎️💨\nGabung $50, siapa cepat sampai garis finish dia menang!\nMaksimal 6 pembalap.',
          buttons: [
            { id: `${cfg.prefix[0]}balapan gabung`, text: '🏁 Gabung Balapan ($50)' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
          ]
        }, m.raw);
      }
    },

    tinju: {
      name: 'tinju', desc: '🥊 Tinju Tap 1v1 — tantang teman, pukul, bertahan, menang!', usage: 'tinju @teman / tinju terima|pukul|bertahan|hindar',
      alias: ['boxing', 'adutinju'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = tinjuSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { tinjuSessions.delete(m.chat); S = null; }
        const nama = j => j.split('@')[0];
        const aksiPanel = () => panel.sendInteractive(sock, m.chat, {
          title: `🥊 TINJU — GILIRAN ${nama(S.turn)}`,
          text: `❤️ ${nama(S.p1)}: ${Math.max(0, S.hp1)} HP\n❤️ ${nama(S.p2)}: ${Math.max(0, S.hp2)} HP\n\n🥊 Pukul: damage 10-20\n🛡️ Bertahan: damage diterima -50%\n💨 Hindar: 60% bebas damage`,
          buttons: [
            { id: `${cfg.prefix[0]}tinju pukul`, text: '🥊 Pukul!' },
            { id: `${cfg.prefix[0]}tinju bertahan`, text: '🛡️ Bertahan' },
            { id: `${cfg.prefix[0]}tinju hindar`, text: '💨 Hindar' }
          ]
        }, m.raw);

        if (sub === 'terima' && S && S.stage === 'tantang' && m.sender === S.p2) {
          S.stage = 'main'; S.hp1 = 100; S.hp2 = 100; S.turn = S.p1; S.guard = null; S.at = Date.now();
          await m.reply(`🥊 *TINJU DIMULAI!*\n${nama(S.p1)} vs ${nama(S.p2)}\nMasing-masing 100 HP!`);
          return aksiPanel();
        }
        if (sub === 'tolak' && S && S.stage === 'tantang' && m.sender === S.p2) {
          tinjuSessions.delete(m.chat);
          return m.reply('❌ Tantangan tinju ditolak.');
        }
        if (['pukul', 'bertahan', 'hindar'].includes(sub) && S && S.stage === 'main') {
          if (m.sender !== S.turn) return m.reply('Belum giliranmu! ⏳');
          const lawan = m.sender === S.p1 ? S.p2 : S.p1;
          S.guard = sub === 'bertahan' ? m.sender : null;
          let pesan = '';
          if (sub === 'pukul') {
            const dmg = 10 + Math.floor(Math.random() * 11);
            const dilindungi = S.guard === lawan;
            const final = dilindungi ? Math.ceil(dmg / 2) : dmg;
            if (m.sender === S.p1) S.hp2 -= final; else S.hp1 -= final;
            pesan = `🥊 ${nama(m.sender)} mukul ${nama(lawan)} *${final}* damage!${dilindungi ? ' (diblokir 🛡️)' : ''}`;
          } else if (sub === 'bertahan') {
            pesan = `🛡️ ${nama(m.sender)} bersiap bertahan!`;
          } else {
            pesan = `💨 ${nama(m.sender)} bersiap menghindar!`;
          }
          S.at = Date.now();
          // cek kalah
          const kalah = (m.sender === S.p1 ? S.hp2 : S.hp1) <= 0;
          if (kalah) {
            const u = db.user(m.sender);
            u.money += 150; u.menang = (u.menang || 0) + 1; db.save();
            tinjuSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `🏆 ${nama(m.sender)} MENANG TINJU!`,
              text: `${pesan}\n\n❤️ ${nama(S.p1)}: ${Math.max(0, S.hp1)} HP\n❤️ ${nama(S.p2)}: ${Math.max(0, S.hp2)} HP\n\n💰 +$150 untuk sang juara!`,
              buttons: [{ id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }, { id: `${cfg.prefix[0]}tinju @${nama(lawan)}`, text: '🔄 Tanding Ulang' }]
            }, m.raw);
          }
          // giliran lawan + hindar check
          S.turn = lawan;
          await m.reply(pesan);
          // jika lawan sebelumnya hindar & kena pukul... hindar dievaluasi saat diserang: modif — hindar 60% bebas saat diserang berikutnya
          return aksiPanel();
        }
        const men = m.mentions && (m.mentions || [])[0];
        if (!men) return m.reply(`Tag lawanmu!\nContoh: *${cfg.prefix[0]}tinju @teman* 🥊`);
        if (men === m.sender) return m.reply('Tidak bisa melawan diri sendiri! 😅');
        if (S) return m.reply('Masih ada pertandingan tinju!');
        tinjuSessions.set(m.chat, { p1: m.sender, p2: men, stage: 'tantang', at: Date.now() });
        return panel.sendInteractive(sock, m.chat, {
          title: '🥊 TANTANGAN TINJU!',
          text: `${nama(m.sender)} menantang *${nama(men)}* beradu tinju!\n❤️ 100 HP masing-masing\n💰 Pemenang dapat $150!`,
          buttons: [
            { id: `${cfg.prefix[0]}tinju terima`, text: '🥊 Terima!' },
            { id: `${cfg.prefix[0]}tinju tolak`, text: '❌ Tolak' }
          ]
        }, m.raw);
      }
    },

    penalti: {
      name: 'penalti', desc: '⚽ Penalti Tap — 5 tendangan melawan kiper!', usage: 'penalti / penalti tendang kiri|tengah|kanan',
      alias: ['sepakbola', 'shootout'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const arah = sub === 'tendang' ? (args[1] || '').toLowerCase() : sub;
        let S = penaltiSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { penaltiSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const ARAH = ['kiri', 'tengah', 'kanan'];
        const tendangPanel = () => panel.sendInteractive(sock, m.chat, {
          title: `⚽ TENDANGAN ${S.n}/5 — Skor: ${S.gol} GOL`,
          text: `Pilih arah tendanganmu! Kiper sudah bersiap 🧤\n(Kiper menebak arah secara acak)`,
          buttons: [
            { id: `${cfg.prefix[0]}penalti tendang kiri`, text: '⬅️ Kiri' },
            { id: `${cfg.prefix[0]}penalti tendang tengah`, text: '⬆️ Tengah' },
            { id: `${cfg.prefix[0]}penalti tendang kanan`, text: '➡️ Kanan' }
          ]
        }, m.raw);
        if (['kiri', 'tengah', 'kanan'].includes(arah)) {
          if (!S) return m.reply('Mulai dulu: *penalti*');
          S.at = Date.now();
          const kiper = ARAH[Math.floor(Math.random() * 3)];
          const gol = arah !== kiper;
          if (gol) S.gol++;
          S.n++;
          if (S.n > 5) {
            const hadiah = S.gol * 80 + (S.gol === 5 ? 500 : 0);
            u.money += hadiah;
            if (S.gol >= 4) u.menang = (u.menang || 0) + 1;
            db.save();
            penaltiSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `⚽ SELESAI — ${S.gol}/5 GOL!`,
              text: `${gol ? `✅ Gol terakhir!` : `❌ Tendangan terakhir diblok kiper (kiper ke ${kiper})`}\n\n💰 Hadiah: *$${hadiah}*\n${S.gol === 5 ? '🏆 SEMPURNA! Bonus $500!' : S.gol >= 4 ? '🔥 Striker hebat!' : '💪 Latihan lagi ya!'}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
              buttons: [{ id: `${cfg.prefix[0]}penalti`, text: '🔄 Main Lagi' }, { id: `${cfg.prefix[0]}bowling`, text: '🎳 Bowling' }]
            }, m.raw);
          }
          await m.reply(gol
            ? `⚽ *GOOOOL!* 🎉 Kiper lompat ke ${kiper}!`
            : `🧤 *DIBLOKIR!* Kiper menebak ${kiper} dengan tepat!`);
          return tendangPanel();
        }
        S = { n: 1, gol: 0, at: Date.now() };
        penaltiSessions.set(m.chat, S);
        return tendangPanel();
      }
    },

    bowling: {
      name: 'bowling', desc: '🎳 Bowling Tap — 5 lemparan, berapa pin yang jatuh?', usage: 'bowling / bowling lempar',
      alias: ['bowlingtap'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = bowlingSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { bowlingSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const lemparPanel = () => panel.sendInteractive(sock, m.chat, {
          title: `🎳 LEMPARAN ${S.n}/5 — Pin: ${S.pin}`,
          text: 'Atur tenaga lalu lempar! 🎳\nStrike = 10 pin | Spare = 5 pin | Biasa = 1-4 pin',
          buttons: [
            { id: `${cfg.prefix[0]}bowling lempar`, text: '🎳 LEMPAR!' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
          ]
        }, m.raw);
        if (sub === 'lempar') {
          if (!S) return m.reply('Mulai dulu: *bowling*');
          S.at = Date.now();
          const r = Math.random();
          const hasil = r < 0.2 ? { pin: 10, label: 'STRIKE! 🎳💥' } : r < 0.55 ? { pin: 5, label: 'SPARE! 🎳' } : { pin: 1 + Math.floor(Math.random() * 4), label: '🎳 Lumayan!' };
          S.pin += hasil.pin;
          S.n++;
          if (S.n > 5) {
            const hadiah = S.pin * 15 + (S.pin >= 40 ? 300 : 0);
            u.money += hadiah;
            if (S.pin >= 35) u.menang = (u.menang || 0) + 1;
            db.save();
            bowlingSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `🎳 SELESAI — ${S.pin} PIN!`,
              text: `${hasil.label}\n\nTotal pin: *${S.pin}*\n💰 Hadiah: *$${hadiah}*\n${S.pin >= 40 ? '🏆 Skor fantastis!' : ''}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
              buttons: [{ id: `${cfg.prefix[0]}bowling`, text: '🔄 Main Lagi' }, { id: `${cfg.prefix[0]}penalti`, text: '⚽ Penalti' }]
            }, m.raw);
          }
          await m.reply(`${hasil.label} +${hasil.pin} pin!`);
          return lemparPanel();
        }
        S = { n: 1, pin: 0, at: Date.now() };
        bowlingSessions.set(m.chat, S);
        return lemparPanel();
      }
    },

    detektif: {
      name: 'detektif', desc: '🕵️ Detektif Grup — temukan penjahat di antara kita!', usage: 'detektif / detektif gabung|mulai|vote <no>|hasil',
      alias: ['amongus', 'penjahat'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = detektifSessions.get(m.chat);
        if (S && Date.now() - S.at > 420000) { detektifSessions.delete(m.chat); S = null; }
        const nama = j => j.split('@')[0];
        const hasilVote = () => {
          const hitung = {};
          Object.values(S.votes).forEach(v => hitung[v] = (hitung[v] || 0) + 1);
          return Object.entries(hitung).sort((a, b) => b[1] - a[1]);
        };

        if (sub === 'gabung') {
          if (!S) detektifSessions.set(m.chat, S = { players: [], penjahat: null, phase: 'join', votes: {}, at: Date.now() });
          if (S.phase !== 'join') return m.reply('Permainan sudah dimulai!');
          if (S.players.includes(m.sender)) return m.reply('Kamu sudah ikut!');
          if (S.players.length >= 8) return m.reply('Penuh! Maksimal 8 pemain.');
          S.players.push(m.sender); S.at = Date.now();
          return panel.sendInteractive(sock, m.chat, {
            title: '🕵️ DETEKTIF GRUP',
            text: `Pemain (${S.players.length}):\n${S.players.map((j, i) => `${i + 1}. ${nama(j)}`).join('\n')}\n\nMinimal 3 pemain untuk mulai!`,
            buttons: [
              { id: `${cfg.prefix[0]}detektif gabung`, text: '🕵️ Gabung' },
              { id: `${cfg.prefix[0]}detektif mulai`, text: '🚀 Mulai!' },
              { id: `${cfg.prefix[0]}detektif batal`, text: '❌ Batal' }
            ]
          }, m.raw);
        }
        if (sub === 'batal' && S && S.phase === 'join') { detektifSessions.delete(m.chat); return m.reply('❌ Permainan dibatalkan.'); }
        if (sub === 'mulai' && S && S.phase === 'join') {
          if (S.players.length < 3) return m.reply('Minimal 3 pemain!');
          S.penjahat = S.players[Math.floor(Math.random() * S.players.length)];
          S.phase = 'vote'; S.at = Date.now();
          sock.sendMessage(S.penjahat, { text: '🕵️‍♂️ *KAMU PENJAHATNYA!*\nJangan sampai ketahuan! Berpura-puralah jadi warga biasa. 😈' }).catch(() => {});
          return panel.sendInteractive(sock, m.chat, {
            title: '🕵️ SIAPA PENJAHATNYA?',
            text: `Salah satu dari ${S.players.length} pemain adalah *PENJAHAT*! 😱\nSatu orang diam-diam tahu identitasnya...\n\nVote siapa yang mencurigakan! (1 vote/orang, bisa lihat hasil)`,
            buttons: [
              {
                type: 'select', title: '🗳️ Vote Mencurigakan',
                rows: S.players.map((j, i) => ({ id: `${cfg.prefix[0]}detektif vote ${i}`, title: `${i + 1}. ${nama(j)}`, description: 'Vote orang ini!' }))
              },
              { id: `${cfg.prefix[0]}detektif hasil`, text: '📊 Hasil Vote' }
            ]
          }, m.raw);
        }
        if (sub === 'vote' && S && S.phase === 'vote') {
          const idx = parseInt(args[1], 10);
          if (!S.players[idx]) return m.reply('Vote tidak valid!');
          S.votes[m.sender] = S.players[idx];
          S.at = Date.now();
          await m.reply(`🗳️ Vote-mu tercatat untuk *${nama(S.players[idx])}*!\n\nVote lain: ketik *detektif vote <no>* atau lihat *detektif hasil*`);
          if (Object.keys(S.votes).length >= S.players.length) {
            // semua vote → hasil
          } else return;
        }
        if (sub === 'hasil' || (S && S.phase === 'vote' && Object.keys(S.votes).length >= S.players.length)) {
          if (!S || S.phase !== 'vote') return m.reply('Tidak ada permainan aktif.');
          const top = hasilVote();
          const terpilih = top[0] ? top[0][0] : null;
          const menangPolisi = terpilih === S.penjahat;
          const u = db.user(m.sender);
          if (menangPolisi) {
            const benarVote = Object.entries(S.votes).filter(([, v]) => v === terpilih).map(([k]) => k);
            benarVote.forEach(j => { db.user(j).money += 120; db.user(j).menang = (db.user(j).menang || 0) + 1; });
            db.save();
          } else {
            db.user(S.penjahat).money += 300;
            db.user(S.penjahat).menang = (db.user(S.penjahat).menang || 0) + 1;
            db.save();
          }
          const votesStr = top.map(([j, n]) => `${nama(j)}: ${'🔴'.repeat(n)}`).join('\n');
          detektifSessions.delete(m.chat);
          return panel.sendInteractive(sock, m.chat, {
            title: menangPolisi ? '👮 POLISI MENANG!' : '😈 PENJAHAT MENANG!',
            text: `Hasil vote:\n${votesStr}\n\n🕵️ Penjahatnya adalah *${nama(S.penjahat)}*!\n${menangPolisi ? `💰 +$120 untuk detektif yang benar!` : `💰 +$300 untuk penjahat yang licik!`}`,
            buttons: [
              { id: `${cfg.prefix[0]}detektif gabung`, text: '🔄 Main Lagi' },
              { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
            ]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🕵️ DETEKTIF GRUP',
          text: 'Permainan sosial untuk grup! 🕵️\nSatu orang jadi penjahat rahasia — temukan lewat voting!\nMinimal 3 pemain.',
          buttons: [
            { id: `${cfg.prefix[0]}detektif gabung`, text: '🕵️ Gabung Permainan' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
          ]
        }, m.raw);
      }
    },

    raidboss: {
      name: 'raidboss', desc: '⚔️ Raid Boss Co-op — satu grup lawan boss bareng!', usage: 'raidboss / raidboss serang',
      alias: ['bossraid', 'raid'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = raidSessions.get(m.chat);
        if (S && Date.now() - S.at > 600000) { raidSessions.delete(m.chat); S = null; }
        const nama = j => j.split('@')[0];
        const BOSS = [
          { name: '🐉 NAGA API', hp: 400, hadiah: 250 },
          { name: '👹 RAJA IBLIS', hp: 500, hadiah: 350 },
          { name: '🦴 TENGKORAK RAKSASA', hp: 300, hadiah: 200 },
          { name: '🦑 KRAKEN LAUT', hp: 450, hadiah: 300 },
          { name: '🌩️ DEWA PETIR', hp: 550, hadiah: 400 }
        ];
        const bar = x => {
          const p = Math.max(0, Math.round(x.hp / x.maxHp * 20));
          return '█'.repeat(p) + '░'.repeat(20 - p);
        };

        if (!S) {
          const b = { ...BOSS[Math.floor(Math.random() * BOSS.length)] };
          b.maxHp = b.hp;
          S = { boss: b, damage: {}, at: Date.now() };
          raidSessions.set(m.chat, S);
          return panel.sendInteractive(sock, m.chat, {
            title: `⚔️ RAID BOSS — ${S.boss.name}`,
            text: `*${S.boss.name}* muncul! 😱\n❤️ HP: ${S.boss.hp}\n\`${bar(S.boss)}\`\n\n⚔️ Serang bareng-bareng! Semua penyerang dapat hadiah!\n💰 Hadiah base: $${S.boss.hadiah} + bonus damage!`,
            buttons: [
              { id: `${cfg.prefix[0]}raidboss serang`, text: '⚔️ SERANG!' },
              { id: `${cfg.prefix[0]}raidboss status`, text: '📊 Status' }
            ]
          }, m.raw);
        }
        if (sub === 'status') {
          const dmg = Object.entries(S.damage).sort((a, b) => b[1] - a[1]);
          return panel.sendInteractive(sock, m.chat, {
            title: `⚔️ STATUS RAID — ${S.boss.name}`,
            text: `❤️ HP: ${S.boss.hp}/${S.boss.maxHp}\n\`${bar(S.boss)}\`\n\nTop penyerang:\n${dmg.slice(0, 5).map(([j, d], i) => `${['🥇', '🥈', '🥉', '4.', '5.'][i]} ${nama(j)}: ${d} damage`).join('\n') || 'Belum ada penyerang!'}`,
            buttons: [{ id: `${cfg.prefix[0]}raidboss serang`, text: '⚔️ SERANG!' }]
          }, m.raw);
        }
        if (sub === 'serang') {
          S.at = Date.now();
          const dmg = 5 + Math.floor(Math.random() * 21);
          S.boss.hp -= dmg;
          S.damage[m.sender] = (S.damage[m.sender] || 0) + dmg;
          if (S.boss.hp <= 0) {
            const kontributor = Object.entries(S.damage);
            kontributor.forEach(([j, d]) => {
              const u = db.user(j);
              u.money += S.boss.hadiah + Math.floor(d / 2);
              u.menang = (u.menang || 0) + 1;
            });
            db.save();
            raidSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `🏆 ${S.boss.name} DIKALAHKAN!`,
              text: `⚔️ Serangan terakhir: ${nama(m.sender)} (${dmg} damage)!\n\nHadiah semua penyerang:\n${kontributor.map(([j, d]) => `• ${nama(j)}: +$${S.boss.hadiah + Math.floor(d / 2)} (${d} dmg)`).join('\n')}\n\n🎉 Kerja sama yang luar biasa!`,
              buttons: [
                { id: `${cfg.prefix[0]}raidboss`, text: '⚔️ Boss Baru!' },
                { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
              ]
            }, m.raw);
          }
          return panel.sendInteractive(sock, m.chat, {
            title: `⚔️ SERANGAN ${nama(m.sender)}!`,
            text: `💥 *${dmg}* damage ke ${S.boss.name}!\n\n❤️ HP: ${S.boss.hp}/${S.boss.maxHp}\n\`${bar(S.boss)}\`\n\nTotal damage-mu: ${S.damage[m.sender]}`,
            buttons: [
              { id: `${cfg.prefix[0]}raidboss serang`, text: '⚔️ SERANG LAGI!' },
              { id: `${cfg.prefix[0]}raidboss status`, text: '📊 Status' }
            ]
          }, m.raw);
        }
        return m.reply('Ketik *raidboss* untuk memulai!');
      }
    },

    turnamen: {
      name: 'turnamen', desc: '🏆 Turnamen Mini — 4 pemain, duel 3 soal, juara bawa semua taruhan!', usage: 'turnamen / turnamen gabung|mulai|jawab A',
      alias: ['tournament', 'trofi'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const letter = sub === 'jawab' ? (args[1] || '').toLowerCase() : '';
        let S = turnamenSessions.get(m.chat);
        if (S && Date.now() - S.at > 420000) { turnamenSessions.delete(m.chat); S = null; }
        const nama = j => j.split('@')[0];
        const soalBaru = () => require('../lib/games').tapQuestions()[Math.floor(Math.random() * require('../lib/games').tapQuestions().length)];

        if (sub === 'gabung') {
          if (!S) turnamenSessions.set(m.chat, S = { pemain: [], fase: 'daftar', pot: 0, at: Date.now() });
          if (S.fase !== 'daftar') return m.reply('Turnamen sudah dimulai!');
          if (S.pemain.includes(m.sender)) return m.reply('Kamu sudah daftar!');
          if (S.pemain.length >= 4) return m.reply('Slot penuh! (4 pemain)');
          const u = db.user(m.sender);
          if (u.money < 100) return m.reply('Butuh $100 untuk daftar! 💸');
          u.money -= 100; S.pemain.push(m.sender); S.pot += 100; S.at = Date.now(); db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🏆 TURNAMEN MINI',
            text: `Pemain (${S.pemain.length}/4):\n${S.pemain.map((j, i) => `${i + 1}. ${nama(j)}`).join('\n')}\n💰 Total hadiah: $${S.pot}\n\n⚔️ Format: Semifinal 1 vs 2 & 3 vs 4 (3 soal) → Final!`,
            buttons: [
              { id: `${cfg.prefix[0]}turnamen gabung`, text: '🏆 Daftar ($100)' },
              { id: `${cfg.prefix[0]}turnamen mulai`, text: '🚀 Mulai!' },
              { id: `${cfg.prefix[0]}turnamen batal`, text: '❌ Batal' }
            ]
          }, m.raw);
        }
        if (sub === 'batal' && S && S.fase === 'daftar') {
          S.pemain.forEach(j => db.user(j).money += 100);
          db.save(); turnamenSessions.delete(m.chat);
          return m.reply('❌ Turnamen dibatalkan, taruhan dikembalikan.');
        }
        if (sub === 'mulai' && S && S.fase === 'daftar') {
          if (S.pemain.length < 2) return m.reply('Minimal 2 pemain!');
          // bye jika 3 pemain
          const [a, b, c, d] = S.pemain;
          S.pasangan = S.pemain.length === 4 ? [[a, b], [c, d]] : [[a, b]];
          S.match = 0; S.idx = 0; S.skor = [0, 0]; S.giliran = 0;
          S.soal = soalBaru();
          S.fase = 'main'; S.at = Date.now();
          return panel.sendInteractive(sock, m.chat, {
            title: `🏆 SEMIFINAL ${S.match + 1}: ${nama(S.pasangan[0][0])} vs ${nama(S.pasangan[0][1])}`,
            text: `Giliran *${nama(S.pasangan[S.match][0])}* — Soal 1/3\nSkor: 0 — 0\n\n*${S.soal.q}*\n\n` + S.soal.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
            buttons: S.soal.o.map((o, i) => ({ id: `${cfg.prefix[0]}turnamen jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
          }, m.raw);
        }
        if (['a', 'b', 'c', 'd'].includes(letter) && S && S.fase === 'main') {
          const gilir = S.pasangan[S.match][S.giliran];
          if (m.sender !== gilir) return m.reply('Belum giliranmu! ⏳');
          const benar = 'abcd'.indexOf(letter) === S.soal.a;
          if (benar) S.skor[S.giliran]++;
          S.at = Date.now();
          const namaGilir = nama(gilir);
          if (S.giliran === 0) {
            S.giliran = 1;
            await m.reply(benar ? `✅ ${namaGilir} benar!` : `❌ ${namaGilir} salah!`);
            return panel.sendInteractive(sock, m.chat, {
              title: `🏆 GILIRAN ${nama(S.pasangan[S.match][1])} — Soal ${S.idx + 1}/3`,
              text: `Skor: ${nama(S.pasangan[S.match][0])} ${S.skor[0]} — ${S.skor[1]} ${nama(S.pasangan[S.match][1])}\n\n*${S.soal.q}*\n\n` + S.soal.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
              buttons: S.soal.o.map((o, i) => ({ id: `${cfg.prefix[0]}turnamen jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
            }, m.raw);
          }
          // kedua sudah jawab → next soal / next match
          S.giliran = 0; S.idx++;
          await m.reply(benar ? `✅ ${namaGilir} benar!` : `❌ ${namaGilir} salah!`);
          if (S.idx < 3) {
            S.soal = soalBaru();
            return panel.sendInteractive(sock, m.chat, {
              title: `🏆 SOAL ${S.idx + 1}/3`,
              text: `Skor: ${nama(S.pasangan[S.match][0])} ${S.skor[0]} — ${S.skor[1]} ${nama(S.pasangan[S.match][1])}\nGiliran *${nama(S.pasangan[S.match][0])}*\n\n*${S.soal.q}*\n\n` + S.soal.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
              buttons: S.soal.o.map((o, i) => ({ id: `${cfg.prefix[0]}turnamen jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
            }, m.raw);
          }
          // match selesai
          const menangIdx = S.skor[0] >= S.skor[1] ? 0 : 1;
          const pemenang = S.pasangan[S.match][menangIdx];
          S.juara = S.juara || [];
          S.juara.push(pemenang);
          if (S.match + 1 < S.pasangan.length) {
            S.match++; S.idx = 0; S.skor = [0, 0]; S.soal = soalBaru();
            return panel.sendInteractive(sock, m.chat, {
              title: `🏆 ${nama(pemenang)} lolos final!`,
              text: `Next: *${nama(S.pasangan[S.match][0])}* vs *${nama(S.pasangan[S.match][1])}*\nGiliran ${nama(S.pasangan[S.match][0])} — Soal 1/3\n\n*${S.soal.q}*\n\n` + S.soal.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
              buttons: S.soal.o.map((o, i) => ({ id: `${cfg.prefix[0]}turnamen jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
            }, m.raw);
          }
          if (S.juara.length === 1 && S.pasangan.length === 1) {
            // langsung juara (2 pemain)
            const juara = S.juara[0];
            db.user(juara).money += S.pot; db.user(juara).menang = (db.user(juara).menang || 0) + 1; db.save();
            turnamenSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `🏆 JUARA: ${nama(juara)}!`,
              text: `Skor akhir: ${S.skor[0]} — ${S.skor[1]}\n💰 Hadiah: *$${S.pot}*!`,
              buttons: [{ id: `${cfg.prefix[0]}turnamen gabung`, text: '🔄 Turnamen Baru' }, { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }]
            }, m.raw);
          }
          // FINAL
          S.pasangan = [S.juara];
          S.juara = [];
          S.match = 0; S.idx = 0; S.skor = [0, 0]; S.soal = soalBaru();
          return panel.sendInteractive(sock, m.chat, {
            title: `🏆 FINAL: ${nama(S.pasangan[0][0])} vs ${nama(S.pasangan[0][1])}!`,
            text: `Giliran *${nama(S.pasangan[0][0])}* — Soal 1/3\n\n*${S.soal.q}*\n\n` + S.soal.o.map((o, i) => `*${'ABCD'[i]}.* ${o}`).join('\n'),
            buttons: S.soal.o.map((o, i) => ({ id: `${cfg.prefix[0]}turnamen jawab ${'abcd'[i]}`, text: `${'ABCD'[i]}. ${o.slice(0, 18)}` }))
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🏆 TURNAMEN MINI',
          text: 'Turnamen 4 pemain! ⚔️\n💰 Daftar $100/orang\nFormat: Semifinal (3 soal) → Final (3 soal)\n👑 Juara bawa SEMUA taruhan!',
          buttons: [
            { id: `${cfg.prefix[0]}turnamen gabung`, text: '🏆 Daftar Turnamen ($100)' },
            { id: `${cfg.prefix[0]}aduotak`, text: '⚔️ Adu Otak 1v1' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
          ]
        }, m.raw);
      }
    },

    cerita: {
      name: 'cerita', desc: '📖 Cerita Interaktif — pilih jalan ceritamu, tentukan endingmu!', usage: 'cerita / cerita pilih <no>',
      alias: ['visualnovel', 'story', 'dongeng'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const CERITA = [
          {
            judul: '🏝️ PETUALANGAN PULAU MISTERIUS',
            nodes: {
              start: { text: 'Kamu terdampar di pulau tak berpenghuni. 🌴 Ada gua gelap di utara dan bangkai kapal di selatan.', pilihan: [['🧭 Masuk Gua', 'gua'], ['🚢 Periksa Kapal', 'kapal']] },
              gua: { text: 'Di dalam gua, ada peti harta karun 💎 dan... suara mengerikan dari kegelapan!', pilihan: [['💎 Ambil Peti', 'peti'], ['🚪 Keluar Gua', 'keluar']] },
              kapal: { text: 'Di bangkai kapal ada radio darurat! 📻 Tapi juga ada peta harta karun.', pilihan: [['📻 Panggil Bantuan', 'bantuan'], ['🗺️ Ikuti Peta', 'peta']] },
              peti: { text: 'Kamu membuka peti... berisi EMAS BATANGAN! 💰💰 Tapi gua mulai runtuh! Kamu berlari keluar dan... helikopter penyelamat melihat emasmu! 🚁', ending: '🏆 ENDING: KAYA RAYA! (+$500)' },
              keluar: { text: 'Kamu keluar dengan selamat. 🌅 Tidak kaya, tapi hidup adalah harta terbesar.', ending: '😌 ENDING: SELAMAT (+$100)' },
              bantuan: { text: 'Bantuan datang dalam 2 jam! 🚁 Kamu selamat dan jadi berita utama! 📰', ending: '🎉 ENDING: SELEBRITI! (+$300)' },
              peta: { text: 'Peta membawamu ke air terjun tersembunyi... ada kota kuno emas! 🏛️ Tapi kamu memilih pulang dengan satu cendera mata legendaris.', ending: '✨ ENDING: PENJELAJAH LEGENDA! (+$400)' }
            }
          },
          {
            judul: '🏚️ RUMAH TUA DI UJUNG JALAN',
            nodes: {
              start: { text: 'Malam hujan, kamu harus berteduh di rumah tua. 🌧️ Pintu terbuka sedikit. Ada lilin menyala di jendela... dan suara piano. 🎹', pilihan: [['🚪 Masuk', 'masuk'], ['🏃 Lari Pergi', 'lari']] },
              masuk: { text: 'Di ruang tengah ada piano tua yang bermain sendiri! 🎹 Ada tangga ke loteng dan pintu ke ruang bawah tanah.', pilihan: [['⬆️ Naik Loteng', 'loteng'], ['⬇️ Ke Ruang Bawah', 'bawah']] },
              lari: { text: 'Kamu berlari... dan tersandung harta karun yang terkubur di halaman! 💰', ending: '💰 ENDING: HOKI TAK TERDUGA! (+$250)' },
              loteng: { text: 'Di loteng ada kucing tua yang bisa bicara! 🐱 "Terima kasih sudah datang," katanya. "Ini hadiahmu." Ia memberikan kalung berlian! 💎', ending: '🐱 ENDING: TEMAN SIHIR! (+$450)' },
              bawah: { text: 'Ruang bawah tanah penuh buku sihir! 📚 Kamu menemukan ramuan keberuntungan yang abadi. 🍀', ending: '🍀 ENDING: MAGIS! (+$350)' }
            }
          },
          {
            judul: '🚀 MISI KE PLANET MERAH',
            nodes: {
              start: { text: 'Tahun 2087, kamu astronot di pesawat ke Mars. 🚀 Tiba-tiba meteor menghantam! Pilihanmu menentukan takdir awak.', pilihan: [['🔧 Perbaiki Pesawat', 'perbaik'], ['🛸 Evakuasi Kapsul', 'evak']] },
              perbaik: { text: 'Kamu berhasil memperbaiki mesin! 🔧 Tapi bahan bakar tinggal sedikit — mendarat darurat di bulan atau terus ke Mars?', pilihan: [['🌙 Mendarat di Bulan', 'bulan'], ['🔴 Terus ke Mars', 'mars']] },
              evak: { text: 'Kapsul evakuasi membawamu ke stasiun luar angkasa terdekat. 🛰️ Kamu disambut sebagai pahlawan!', ending: '🦸 ENDING: PAHLAWAN ANGKASA! (+$300)' },
              bulan: { text: 'Di bulan kamu menemukan kristal alien! 👽 Kristalnya dijual triliunan rupiah!', ending: '💎 ENDING: PENEMU KRISTAL! (+$500)' },
              mars: { text: 'Kamu manusia pertama yang mendarat di Mars! 🏆 Seluruh dunia mengenang namamu!', ending: '🌟 ENDING: LEGENDA MARS! (+$400)' }
            }
          }
        ];
        const hadiah = t => parseInt((t.match(/\+\$(\d+)/) || [0, 100])[1], 10);

        if (sub === 'pilih') {
          const S = ceritaSessions.get(m.chat);
          if (!S) return m.reply('Mulai cerita dulu: *cerita*');
          const c = CERITA[S.no];
          const tujuan = args[1];
          const node = c.nodes[tujuan];
          if (!node) return m.reply('Pilihan tidak valid!');
          if (node.ending) {
            const u = db.user(m.sender);
            const duit = hadiah(node.ending);
            u.money += duit; u.menang = (u.menang || 0) + 1; db.save();
            ceritaSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: node.ending.split('(+')[0].trim(),
              text: node.text + `\n\n*${node.ending}*\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
              buttons: [
                { id: `${cfg.prefix[0]}cerita ${S.no}`, text: '🔄 Main Lagi' },
                { id: `${cfg.prefix[0]}cerita`, text: '📖 Cerita Lain' },
                { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
              ]
            }, m.raw);
          }
          ceritaSessions.set(m.chat, { ...S, node: tujuan });
          return panel.sendInteractive(sock, m.chat, {
            title: `📖 ${c.judul}`,
            text: node.text + '\n\nApa yang kamu pilih? 👇',
            buttons: node.pilihan.map(([t, to]) => ({ id: `${cfg.prefix[0]}cerita pilih ${to}`, text: t }))
          }, m.raw);
        }
        const no = parseInt(args[0], 10);
        if (no >= 1 && no <= CERITA.length) {
          const c = CERITA[no - 1];
          ceritaSessions.set(m.chat, { no: no - 1, node: 'start' });
          return panel.sendInteractive(sock, m.chat, {
            title: `📖 ${c.judul}`,
            text: c.nodes.start.text + '\n\nApa yang kamu pilih? 👇',
            buttons: c.nodes.start.pilihan.map(([t, to]) => ({ id: `${cfg.prefix[0]}cerita pilih ${to}`, text: t }))
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '📖 CERITA INTERAKTIF',
          text: 'Pilih cerita — setiap keputusanmu menentukan ENDING! 🌟\nBerani coba semuanya?',
          buttons: [
            { id: `${cfg.prefix[0]}cerita 1`, text: '🏝️ Pulau Misterius' },
            { id: `${cfg.prefix[0]}cerita 2`, text: '🏚️ Rumah Tua' },
            { id: `${cfg.prefix[0]}cerita 3`, text: '🚀 Planet Merah' }
          ]
        }, m.raw);
      }
    },



    simon: {
      name: 'simon', desc: '🧠 Simon Says — ingat urutan emoji, tap berurutan!', usage: 'simon / simon tap <emoji> / simon ulang',
      alias: ['simonsays', 'ingaturutan'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = simonSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { simonSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const EMO = ['🍎', '🌙', '⭐', '🔥', '💎', '🌸'];
        if (sub === 'ulang' && S) {
          S.at = Date.now();
          return panel.sendInteractive(sock, m.chat, {
            title: `🧠 LEVEL ${S.level} — INGAT INI!`,
            text: `*${S.urutan.join(' ')}*\n\nTonton baik-baik... lalu tap berurutan! 👇`,
            buttons: EMO.map(e => ({ id: `${cfg.prefix[0]}simon tap ${e}`, text: e }))
          }, m.raw);
        }
        if (sub === 'tap' && S) {
          const e = args[1];
          S.at = Date.now();
          if (e !== S.urutan[S.jawab.length]) {
            const hadiah = Math.max(30, (S.level - 1) * 40);
            u.money += hadiah;
            if (S.level >= 5) u.menang = (u.menang || 0) + 1;
            db.save();
            simonSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: '💥 SALAH URUTAN!',
              text: `Kamu sampai *Level ${S.level}*\nUrutan benar: *${S.urutan.join(' ')}*\n💰 Hadiah: *$${hadiah}*\n\nOtot ingatanmu perlu dilatih lagi! 🧠`,
              buttons: [{ id: `${cfg.prefix[0]}simon`, text: '🔄 Main Lagi' }, { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }]
            }, m.raw);
          }
          S.jawab.push(e);
          if (S.jawab.length === S.urutan.length) {
            // level naik!
            S.level++;
            S.urutan.push(EMO[Math.floor(Math.random() * EMO.length)]);
            S.jawab = [];
            const hadiah = S.level * 25;
            u.money += hadiah; db.save();
            S.at = Date.now();
            return panel.sendInteractive(sock, m.chat, {
              title: `🎉 LEVEL ${S.level - 1} SELESAI! (+$${hadiah})`,
              text: `Hafalkan urutan baru (makin panjang!):\n\n*${S.urutan.join(' ')}*\n\nTap berurutan saat siap! 👇`,
              buttons: [...EMO.map(e => ({ id: `${cfg.prefix[0]}simon tap ${e}`, text: e })), { id: `${cfg.prefix[0]}simon ulang`, text: '🔁 Lihat Lagi' }]
            }, m.raw);
          }
          return panel.sendInteractive(sock, m.chat, {
            title: `🧠 LEVEL ${S.level} — ${S.jawab.length}/${S.urutan.length} benar`,
            text: `Urutan: *${S.urutan.join(' ')}*\nProgres-mu: ${S.jawab.join(' ')} ✅\n\nLanjutkan! 👇`,
            buttons: EMO.map(e => ({ id: `${cfg.prefix[0]}simon tap ${e}`, text: e }))
          }, m.raw);
        }
        const urutan = [EMO[Math.floor(Math.random() * EMO.length)], EMO[Math.floor(Math.random() * EMO.length)]];
        simonSessions.set(m.chat, { urutan, jawab: [], level: 1, at: Date.now() });
        return panel.sendInteractive(sock, m.chat, {
          title: '🧠 SIMON SAYS — LEVEL 1',
          text: `Hafalkan urutan emoji ini!\n\n*${urutan.join(' ')}*\n\nLalu tap berurutan 👇 (salah urutan = game over)`,
          buttons: [...EMO.map(e => ({ id: `${cfg.prefix[0]}simon tap ${e}`, text: e })), { id: `${cfg.prefix[0]}simon ulang`, text: '🔁 Lihat Lagi' }]
        }, m.raw);
      }
    },



    kebun: {
      name: 'kebun', desc: '🌾 Berkebun Tap — tanam, siram, panen, jual!', usage: 'kebun / kebun tanam <jagung|tomat|cabai> / kebun siram / kebun panen',
      alias: ['farm', 'berkebun', 'tanam'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        u.kebun = u.kebun || null;
        const TANAMAN = {
          jagung: { nama: '🌽 Jagung', modal: 50, hasil: [100, 220] },
          tomat: { nama: '🍅 Tomat', modal: 80, hasil: [150, 320] },
          cabai: { nama: '🌶️ Cabai', modal: 120, hasil: [220, 500] }
        };
        const kebunPanel = () => panel.sendInteractive(sock, m.chat, {
          title: '🌾 KEBUNMU',
          text: u.kebun
            ? `${TANAMAN[u.kebun.jenis].nama}\n💧 Tumbuh: ${'🟩'.repeat(u.kebun.tumbuh)}${'⬜'.repeat(3 - u.kebun.tumbuh)} (butuh 3 siraman)\n${u.kebun.tumbuh >= 3 ? '✅ Siap panen!' : 'Siram agar tumbuh! 💧'}`
            : 'Kebunmu kosong! Tanam dulu 👇',
          buttons: u.kebun
            ? (u.kebun.tumbuh >= 3
              ? [{ id: `${cfg.prefix[0]}kebun panen`, text: '🌾 PANEN!' }, { id: `${cfg.prefix[0]}kebun`, text: '🔄 Refresh' }]
              : [{ id: `${cfg.prefix[0]}kebun siram`, text: '💧 Siram!' }, { id: `${cfg.prefix[0]}kebun`, text: '🔄 Status' }])
            : [
                { id: `${cfg.prefix[0]}kebun tanam jagung`, text: '🌽 Tanam Jagung ($50)' },
                { id: `${cfg.prefix[0]}kebun tanam tomat`, text: '🍅 Tanam Tomat ($80)' },
                { id: `${cfg.prefix[0]}kebun tanam cabai`, text: '🌶️ Tanam Cabai ($120)' }
              ]
        }, m.raw);
        if (sub === 'tanam') {
          const j = (args[1] || '').toLowerCase();
          const t = TANAMAN[j];
          if (!t) return m.reply('Pilih: jagung / tomat / cabai! 🌾');
          if (u.kebun) return m.reply('Tanamanmu masih tumbuh! Panen dulu.');
          if (u.money < t.modal) return m.reply(`Butuh $${t.modal} untuk benih! 💸`);
          u.money -= t.modal;
          u.kebun = { jenis: j, tumbuh: 0 };
          db.save();
          await m.reply(`🌱 *${t.nama} ditanam!* (-$${t.modal})\nSiram 3x untuk panen! 💧`);
          return kebunPanel();
        }
        if (sub === 'siram') {
          if (!u.kebun) return m.reply('Belum ada tanaman! *kebun tanam <jenis>*');
          if (u.kebun.tumbuh >= 3) return m.reply('Sudah siap panen! 🌾');
          u.kebun.tumbuh++;
          db.save();
          await m.reply(`💧 *Disiram!* Tumbuh: ${u.kebun.tumbuh}/3 ${u.kebun.tumbuh >= 3 ? '— SIAP PANEN! 🌾' : ''}`);
          return kebunPanel();
        }
        if (sub === 'panen') {
          if (!u.kebun || u.kebun.tumbuh < 3) return m.reply('Belum siap panen! Siram dulu 💧');
          const t = TANAMAN[u.kebun.jenis];
          const hasil = t.hasil[0] + Math.floor(Math.random() * (t.hasil[1] - t.hasil[0] + 1));
          u.money += hasil;
          u.menang = (u.menang || 0) + 1;
          u.kebun = null;
          db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🌾 PANEN BERHASIL! +$${hasil}`,
            text: `${t.nama} laku terjual! 💰\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nTanam lagi? 🌱`,
            buttons: [
              { id: `${cfg.prefix[0]}kebun tanam cabai`, text: '🌶️ Tanam Cabai (untung besar)' },
              { id: `${cfg.prefix[0]}mancing`, text: '🎣 Mancing' },
              { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
            ]
          }, m.raw);
        }
        return kebunPanel();
      }
    },

    lelang: {
      name: 'lelang', desc: '💰 Lelang Tap — lelang barangmu, yang lain bid +$50!', usage: 'lelang / lelang mulai <harga> <barang> / lelang bid / lelang tutup',
      alias: ['auction', 'lelangbarang'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = lelangSessions.get(m.chat);
        if (S && Date.now() - S.at > 180000) {
          // auto tutup
          const pemenang = S.tertinggi;
          if (pemenang) { db.user(pemenang).money -= S.harga; db.user(S.penjual).money += S.harga; db.save();
            sock.sendMessage(m.chat, { text: `💰 *LELANG OTOMATIS TUTUP!*\n${S.barang} → ${pemenang.split('@')[0]} seharga $${S.harga}!` }).catch(() => {}); }
          lelangSessions.delete(m.chat); S = null;
        }
        const nama = j => j.split('@')[0];
        const lelangPanel = () => panel.sendInteractive(sock, m.chat, {
          title: `💰 LELANG: ${S.barang}`,
          text: `Penjual: ${nama(S.penjual)}\n🏷️ Harga sekarang: *$${S.harga}*\n👑 Tertinggi: ${S.tertinggi ? nama(S.tertinggi) : '— belum ada bid —'}\n⏳ Tersisa: ${Math.max(0, Math.ceil((S.at + 180000 - Date.now()) / 60000))} menit\n\nBid naik +$50 setiap kali!`,
          buttons: [
            { id: `${cfg.prefix[0]}lelang bid`, text: `💰 Bid +$50 ($${S.harga + 50})` },
            { id: `${cfg.prefix[0]}lelang tutup`, text: '🔨 Tutup Lelang' },
            { id: `${cfg.prefix[0]}lelang`, text: '🔄 Refresh' }
          ]
        }, m.raw);
        if (sub === 'mulai') {
          if (S) return m.reply('Masih ada lelang berlangsung!');
          const harga = parseInt(args[1], 10);
          const barang = args.slice(2).join(' ');
          if (!harga || harga < 10 || !barang) return m.reply(`Contoh: *${cfg.prefix[0]}lelang mulai 200 Kartu Naruto Legendaris*`);
          S = { penjual: m.sender, harga, barang, tertinggi: null, at: Date.now() };
          lelangSessions.set(m.chat, S);
          return lelangPanel();
        }
        if (sub === 'bid') {
          if (!S) return m.reply('Tidak ada lelang aktif! Mulai: *lelang mulai <harga> <barang>*');
          if (m.sender === S.penjual) return m.reply('Penjual tidak bisa bid sendiri! 😅');
          if (m.sender === S.tertinggi) return m.reply('Kamu sudah tertinggi! 👑');
          const u = db.user(m.sender);
          if (u.money < S.harga + 50) return m.reply(`Butuh minimal $${S.harga + 50}! 💸`);
          S.harga += 50; S.tertinggi = m.sender; S.at = Date.now();
          await m.reply(`💰 *BID!* ${nama(m.sender)} → $${S.harga} 👑`);
          return lelangPanel();
        }
        if (sub === 'tutup') {
          if (!S) return m.reply('Tidak ada lelang aktif!');
          if (m.sender !== S.penjual) return m.reply('Hanya penjual yang bisa menutup!');
          const pemenang = S.tertinggi;
          if (pemenang) {
            db.user(pemenang).money -= S.harga;
            db.user(S.penjual).money += S.harga;
            db.save();
          }
          const hasil = pemenang
            ? `🔨 *LELANG DITUTUP!*\n${S.barang} → *${nama(pemenang)}* seharga *$${S.harga}*!\n💰 Penjual menerima $${S.harga}`
            : `🔨 Lelang ditutup tanpa bid. Barang kembali ke penjual.`;
          lelangSessions.delete(m.chat);
          return m.reply(hasil);
        }
        if (S) return lelangPanel();
        return panel.sendInteractive(sock, m.chat, {
          title: '💰 LELANG TAP',
          text: 'Lelang barangmu ke seluruh grup! 🏷️\n• Penjual set harga awal\n• Semua orang bid +$50\n• 3 menit tanpa bid = ditutup otomatis\n\nContoh: *lelang mulai 200 Kartu Naruto*',
          buttons: [
            { id: `${cfg.prefix[0]}kartu koleksi`, text: '🎴 Cek Koleksi' },
            { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
          ]
        }, m.raw);
      }
    },

    absen: {
      name: 'absen', desc: '📋 Presensi Grup — tap HADIR tiap hari, kumpulkan poin!', usage: 'absen / absen papan',
      alias: ['presensi', 'hadir', 'checkin'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        const d = db.load();
        d.absenTop = d.absenTop || {};
        if (sub === 'papan') {
          const urut = Object.entries(d.absenTop).sort((a, b) => b[1] - a[1]).slice(0, 8);
          return panel.sendInteractive(sock, m.chat, {
            title: '📋 PAPAN KEHADIRAN',
            text: urut.map(([j, n], i) => `${['🥇', '🥈', '🥉', '4.', '5.', '6.', '7.', '8.'][i]} ${j.split('@')[0]}: ${n} hari`).join('\n') || 'Belum ada data!',
            buttons: [{ id: `${cfg.prefix[0]}absen`, text: '✅ Absen Sekarang' }, { id: `${cfg.prefix[0]}papan`, text: '🏆 Papan Umum' }]
          }, m.raw);
        }
        const hariIni = tanggal();
        if (u.lastAbsen === hariIni) {
          return panel.sendInteractive(sock, m.chat, {
            title: '📋 SUDAH ABSEN HARI INI',
            text: `✅ Kamu sudah presensi hari ini!\n🔥 Streak absen: ${u.streakAbsen || 0} hari\n🏆 Total hadir: ${d.absenTop[m.sender] || 0} hari\n\nSampai jumpa besok! 👋`,
            buttons: [
              { id: `${cfg.prefix[0]}absen papan`, text: '📋 Papan Kehadiran' },
              { id: `${cfg.prefix[0]}bonus`, text: '🎁 Bonus Harian' }
            ]
          }, m.raw);
        }
        u.streakAbsen = (u.lastAbsen && u.streakAbsen) ? u.streakAbsen + 1 : 1;
        u.lastAbsen = hariIni;
        const hadiah = 50 + u.streakAbsen * 20;
        u.money += hadiah;
        d.absenTop[m.sender] = (d.absenTop[m.sender] || 0) + 1;
        db.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `✅ HADIR! (+$${hadiah})`,
          text: `📋 Presensi hari ini: *${hariIni}*\n🔥 Streak: *${u.streakAbsen} hari* berturut-turut!\n🏆 Total hadir: ${d.absenTop[m.sender]} hari\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nMakin rajin makin besar bonus! 💪`,
          buttons: [
            { id: `${cfg.prefix[0]}absen papan`, text: '📋 Papan Kehadiran' },
            { id: `${cfg.prefix[0]}daily`, text: '🎁 Klaim Daily' },
            { id: `${cfg.prefix[0]}menu`, text: '📋 Menu' }
          ]
        }, m.raw);
      }
    },

    panahan: {
      name: 'panahan', desc: '🏹 Panahan Tap — 5 anak panah, bidik target, kumpulkan poin!', usage: 'panahan / panahan bidik bullseye|ring|meleset',
      alias: ['archery', 'panah'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const arah = sub === 'bidik' ? (args[1] || '').toLowerCase() : sub;
        let S = panahanSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { panahanSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const bidikPanel = () => panel.sendInteractive(sock, m.chat, {
          title: `🏹 PANAH ${S.n}/5 — Skor: ${S.skor}`,
          text: 'Bidik target-mu! 🎯\n🎯 Bullseye: 25% — +$120\n⭕ Ring: 45% — +$50\n🏹 Meleset: 30% — $0\n\nPilih bidikan 👇',
          buttons: [
            { id: `${cfg.prefix[0]}panahan bidik bullseye`, text: '🎯 Bidik Bullseye' },
            { id: `${cfg.prefix[0]}panahan bidik ring`, text: '⭕ Bidik Ring' },
            { id: `${cfg.prefix[0]}panahan bidik meleset`, text: '🏹 Asal Lepas' }
          ]
        }, m.raw);
        if (['bullseye', 'ring', 'meleset'].includes(arah)) {
          if (!S) return m.reply('Mulai dulu: *panahan*');
          S.at = Date.now();
          const r = Math.random();
          // bullseye lebih sulit, ring lebih mudah
          const hasil = arah === 'bullseye' ? (r < 0.35 ? 'bull' : r < 0.75 ? 'ring' : 'miss')
            : arah === 'ring' ? (r < 0.15 ? 'bull' : r < 0.7 ? 'ring' : 'miss')
            : (r < 0.1 ? 'bull' : r < 0.35 ? 'ring' : 'miss');
          const poin = hasil === 'bull' ? 120 : hasil === 'ring' ? 50 : 0;
          S.skor += poin;
          S.n++;
          const label = hasil === 'bull' ? '🎯 *BULLSEYE!* +$120' : hasil === 'ring' ? '⭕ *KENA RING!* +$50' : '🏹 *MELESET!* +$0';
          if (S.n > 5) {
            u.money += S.skor;
            if (S.skor >= 250) u.menang = (u.menang || 0) + 1;
            db.save();
            panahanSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `🏹 SELESAI — SKOR ${S.skor}!`,
              text: `${label}\n\nTotal skor: *$${S.skor}*\n${S.skor >= 400 ? '🏆 Pemanah legendaris!' : S.skor >= 250 ? '🔥 Bidikan bagus!' : '💪 Terus berlatih!'}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
              buttons: [{ id: `${cfg.prefix[0]}panahan`, text: '🔄 Main Lagi' }, { id: `${cfg.prefix[0]}penalti`, text: '⚽ Penalti' }]
            }, m.raw);
          }
          await m.reply(label);
          return bidikPanel();
        }
        panahanSessions.set(m.chat, S = { n: 1, skor: 0, at: Date.now() });
        return bidikPanel();
      }
    },

    panjat: {
      name: 'panjat', desc: '🧗 Panjat Tebing Tap — panjat setinggi mungkin, cash out sebelum jatuh!', usage: 'panjat / panjat naik|turun',
      alias: ['climbing', 'panjattebing'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = panjatSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { panjatSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const hadiahNow = () => Math.floor(S.tinggi * 15);
        const naikPanel = () => panel.sendInteractive(sock, m.chat, {
          title: `🧗 TINGGI: ${S.tinggi}m — Hadiah: $${hadiahNow()}`,
          text: `Kamu berada di ketinggian *${S.tinggi} meter*! 🏔️\n⚠️ Risiko jatuh: 15% per panjatan\n💰 Hadiah saat ini: *$${hadiahNow()}*\n\nNaik lagi atau amankan hadiah? 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}panjat naik`, text: '🧗 PANJAT LAGI!' },
            { id: `${cfg.prefix[0]}panjat turun`, text: '💰 TURUN & AMANKAN' }
          ]
        }, m.raw);
        if (sub === 'naik') {
          if (!S) return m.reply('Mulai dulu: *panjat*');
          S.at = Date.now();
          if (Math.random() < 0.15) {
            const dapat = Math.floor(S.tinggi * 7);
            u.money += dapat;
            db.save();
            panjatSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: '😱 JATUH DARI TEBING!',
              text: `Kamu tergelincir dari ${S.tinggi}m! 🪨\nTapi ada penyelamat: +$${dapat} (setengah hadiah)\n\nCoba lagi? 💪`,
              buttons: [{ id: `${cfg.prefix[0]}panjat`, text: '🔄 Panjat Lagi' }, { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }]
            }, m.raw);
          }
          S.tinggi += 5 + Math.floor(Math.random() * 16);
          return naikPanel();
        }
        if (sub === 'turun') {
          if (!S) return m.reply('Tidak ada sesi panjat!');
          const dapat = hadiahNow();
          u.money += dapat;
          if (S.tinggi >= 100) u.menang = (u.menang || 0) + 1;
          db.save();
          panjatSessions.delete(m.chat);
          return panel.sendInteractive(sock, m.chat, {
            title: `💰 TURUN SELAMAT! +$${dapat}`,
            text: `Tinggi akhir: *${S.tinggi}m* 🏔️\nHadiah diamankan: *$${dapat}*\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nKeputusan bijak! 🧠`,
            buttons: [{ id: `${cfg.prefix[0]}panjat`, text: '🔄 Panjat Lagi' }, { id: `${cfg.prefix[0]}tambang`, text: '🕳️ Tambang' }]
          }, m.raw);
        }
        panjatSessions.set(m.chat, S = { tinggi: 0, at: Date.now() });
        return naikPanel();
      }
    },

    fitnes: {
      name: 'fitnes', desc: '💪 Fitnes Harian Tap — push-up, sit-up, lari! Tap cepat, bonus harian!', usage: 'fitnes / fitnes pushup|situp|lari',
      alias: ['olahraga', 'gym', 'pushup'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        const MODE = { pushup: { nama: '💪 PUSH-UP', butuh: 5 }, situp: { nama: '🤸 SIT-UP', butuh: 5 }, lari: { nama: '🏃 LARI', butuh: 5 } };
        if (MODE[sub]) {
          let S = fitnesSessions.get(m.chat);
          if (!S || S.mode !== sub || Date.now() - S.at > 60000) S = { mode: sub, hit: 0, at: Date.now() };
          S.hit++;
          S.at = Date.now();
          fitnesSessions.set(m.chat, S);
          if (S.hit >= MODE[sub].butuh) {
            fitnesSessions.delete(m.chat);
            const key = 'fitnes_' + sub;
            const sudah = u[key] === tanggal();
            const hadiah = sudah ? 20 : 100;
            u[key] = tanggal();
            u.money += hadiah;
            db.save();
            return panel.sendInteractive(sock, m.chat, {
              title: `🎉 ${MODE[sub].nama} SELESAI! (+$${hadiah})`,
              text: `${MODE[sub].butuh}x ${MODE[sub].nama} tuntas! ${sudah ? '(bonus kecil — sudah hari ini)' : '(bonus penuh harian!)'}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}\n\nSehat + cuan! 💪🔥`,
              buttons: [
                { id: `${cfg.prefix[0]}fitnes situp`, text: '🤸 Sit-up Sekarang' },
                { id: `${cfg.prefix[0]}fitnes lari`, text: '🏃 Lari Sekarang' },
                { id: `${cfg.prefix[0]}bonus`, text: '🎁 Bonus Lain' }
              ]
            }, m.raw);
          }
          return panel.sendInteractive(sock, m.chat, {
            title: `${MODE[sub].nama} — ${S.hit}/${MODE[sub].butuh}`,
            text: 'Tap terus! Jangan berhenti! 🔥',
            buttons: [{ id: `${cfg.prefix[0]}fitnes ${sub}`, text: `${MODE[sub].nama} (${S.hit}/${MODE[sub].butuh})` }]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '💪 FITNES HARIAN',
          text: 'Olahraga tap! Selesaikan 5x tap untuk bonus! 🏆\n💰 Bonus penuh $100/hari/mode\n\nPilih olahraga 👇',
          buttons: [
            { id: `${cfg.prefix[0]}fitnes pushup`, text: '💪 Push-up (5x tap)' },
            { id: `${cfg.prefix[0]}fitnes situp`, text: '🤸 Sit-up (5x tap)' },
            { id: `${cfg.prefix[0]}fitnes lari`, text: '🏃 Lari (5x tap)' }
          ]
        }, m.raw);
      }
    },

    akuarium: {
      name: 'akuarium', desc: '🐠 Akuarium — koleksi ikan hasil mancingmu!', usage: 'akuarium',
      alias: ['aquarium', 'kolamikan', 'koleksiikan'],
      async run({ sock, m, db }) {
        const panel = require('../lib/panel');
        const u = db.user(m.sender);
        u.akuarium = u.akuarium || {};
        const entries = Object.entries(u.akuarium).filter(([, c]) => c > 0);
        if (!entries.length) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🐠 AKUARIUMMU KOSONG',
            text: 'Ayo mancing untuk mengisi akuarium! 🎣\nSetiap ikan yang tertangkap akan dikoleksi di sini.',
            buttons: [
              { id: `${cfg.prefix[0]}mancing`, text: '🎣 Mancing Sekarang!' },
              { id: `${cfg.prefix[0]}kebun`, text: '🌾 Berkebun' }
            ]
          }, m.raw);
        }
        const total = entries.reduce((a, [, c]) => a + c, 0);
        const spesies = entries.length;
        return panel.sendInteractive(sock, m.chat, {
          title: `🐠 AKUARIUMMU — ${spesies} spesies`,
          text: entries.map(([n, c]) => `🐟 ${n} ${c > 1 ? `x${c}` : ''}`).join('\n') + `\n\n📊 Total ikan: *${total}*\n🏆 Target: kumpulkan semua spesies!`,
          buttons: [
            { id: `${cfg.prefix[0]}mancing`, text: '🎣 Mancing Lagi!' },
            { id: `${cfg.prefix[0]}prestasi`, text: '🏆 Prestasi' },
            { id: `${cfg.prefix[0]}inventaris`, text: '🎒 Inventaris' }
          ]
        }, m.raw);
      }
    },

    managerbola: {
      name: 'managerbola', desc: '⚽ Manajer Bola — pilih klub, jalani 5 laga, rebut juara liga!', usage: 'managerbola / managerbola pilih <1-5> / managerbola main',
      alias: ['manajerbola', 'sepakbolamanager', 'ligamini'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = bolaSessions.get(m.chat);
        if (S && Date.now() - S.at > 600000) { bolaSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const KLUB = [
          { nama: '🔴 Setan Merah', power: 82 }, { nama: '🔵 Singa Biru', power: 85 },
          { nama: '⚪ El Real', power: 88 }, { nama: '🟢 Raksasa Hijau', power: 78 }, { nama: '🟡 Kuning Emas', power: 75 }
        ];
        const pilih = parseInt(sub === 'pilih' ? (args[1] || '') : sub, 10);
        if (pilih >= 1 && pilih <= 5 && (!S || S.match > 0)) {
          if (S && S.match < 5) return m.reply('Musim sudah berjalan! Lanjut: *managerbola main*');
          S = { klub: KLUB[pilih - 1], match: 0, poin: 0, gol: 0, bobol: 0, at: Date.now() };
          bolaSessions.set(m.chat, S);
          return panel.sendInteractive(sock, m.chat, {
            title: `⚽ MUSIM DIMULAI! ${S.klub.nama}`,
            text: `Kekuatan tim: ${S.klub.power} ⭐\n5 laga menuju juara liga! 🏆\n\nMenang +3 poin • Seri +1 • Kalah 0`,
            buttons: [
              { id: `${cfg.prefix[0]}managerbola main`, text: '⚽ MAIN LAGA 1!' },
              { id: `${cfg.prefix[0]}managerbola klasemen`, text: '📊 Status' }
            ]
          }, m.raw);
        }
        if (sub === 'main' && S && S.match < 5) {
          S.match++; S.at = Date.now();
          const lawan = KLUB.filter(k => k !== S.klub)[Math.floor(Math.random() * 4)];
          const kekuatanKita = S.klub.power + Math.floor(Math.random() * 30);
          const kekuatanLawan = lawan.power + Math.floor(Math.random() * 30);
          const golKita = Math.floor(Math.random() * 4);
          const golLawan = Math.floor(Math.random() * 4);
          // kekuatan memengaruhi hasil
          let hasil, poin;
          if (kekuatanKita > kekuatanLawan + 10) { hasil = 'MENANG'; poin = 3; }
          else if (kekuatanKita >= kekuatanLawan - 5) { hasil = 'SERI'; poin = 1; }
          else { hasil = 'KALAH'; poin = 0; }
          const gK = hasil === 'MENANG' ? Math.max(golKita, golLawan + 1) : hasil === 'KALAH' ? Math.min(golKita, golLawan) : golKita;
          const gL = hasil === 'MENANG' ? Math.min(golLawan, gK - 1) : hasil === 'KALAH' ? Math.max(golLawan, golKita + 1) : gK;
          S.poin += poin;
          S.gol += gK;
          S.bobol += gL;
          const EMO = { MENANG: '🎉', SERI: '🤝', KALAH: '😢' };
          const akhir = S.match >= 5;
          if (akhir) {
            const juara = S.poin >= 12;
            const hadiah = S.poin * 200 + (juara ? 2000 : 0);
            u.money += hadiah;
            if (juara) u.menang = (u.menang || 0) + 1;
            db.save();
            bolaSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `${juara ? '🏆 JUARA LIGA!' : '⚽ MUSIM SELESAI'} — ${S.poin} poin`,
              text: `Hasil akhir: ${gK}-${gL} vs ${lawan.nama} ${EMO[hasil]}\n\n📊 Klasemen akhir:\nPoin: *${S.poin}* | Gol: ${S.gol}-${S.bobol}\n💰 Hadiah: *$${hadiah}*\n${juara ? '👑 KAMU JUARA LIGA!' : '💪 Musim depan pasti lebih baik!'}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
              buttons: [
                { id: `${cfg.prefix[0]}managerbola`, text: '🔄 Musim Baru' },
                { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
              ]
            }, m.raw);
          }
          await m.reply(`${EMO[hasil]} *${hasil} ${gK}-${gL}* vs ${lawan.nama}!\n🏆 Poin: ${S.poin} | Laga ${S.match}/5`);
          return panel.sendInteractive(sock, m.chat, {
            title: `⚽ LAGA ${S.match}/5 — ${S.poin} POIN`,
            text: `vs ${lawan.nama}: ${EMO[hasil]} ${gK}-${gL}\n📊 Total gol: ${S.gol}-${S.bobol}\n\nLaga berikutnya menunggu! 👇`,
            buttons: [
              { id: `${cfg.prefix[0]}managerbola main`, text: `⚽ MAIN LAGA ${S.match + 1}!` },
              { id: `${cfg.prefix[0]}managerbola klasemen`, text: '📊 Status' }
            ]
          }, m.raw);
        }
        if (sub === 'klasemen' && S) {
          return m.reply(`⚽ *STATUS MUSIM*\nKlub: ${S.klub.nama}\nLaga: ${S.match}/5 | Poin: ${S.poin}\nGol: ${S.gol}-${S.bobol}`);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '⚽ MANAJER BOLA',
          text: 'Pilih klubmu & rebut juara liga! 🏆\n5 laga • Menang +3 poin • Juara = hadiah besar!',
          buttons: [{
            type: 'select', title: '⚽ Pilih Klub',
            rows: KLUB.map((k, i) => ({ id: `${cfg.prefix[0]}managerbola pilih ${i + 1}`, title: k.nama, description: `Kekuatan ${k.power} ⭐` }))
          }]
        }, m.raw);
      }
    },

    survival: {
      name: 'survival', desc: '🧟 Survival — bertahan dari gelombang monster, seberapa jauh kamu?', usage: 'survival / survival serang|heal|kabur',
      alias: ['bertahan', 'gelombang', 'survive'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = survalSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { survalSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const MONS = ['🧟 Zombi', '👻 Hantu', '🧌 Raksasa', '🕷️ Laba-laba Raksasa', '💀 Kerangka', '👹 Iblis'];
        const aksiPanel = () => panel.sendInteractive(sock, m.chat, {
          title: `🧟 GELOMBANG ${S.wave} — ${S.monster}`,
          text: `❤️ HP-mu: ${S.hp}\n💀 HP monster: ${S.mhp}\n\n${S.wave > 1 ? `Bertahan sampai gelombang ${S.wave}! ` : ''}Semakin jauh, semakin besar hadiah! 💰`,
          buttons: [
            { id: `${cfg.prefix[0]}survival serang`, text: '⚔️ Serang!' },
            { id: `${cfg.prefix[0]}survival heal`, text: '🧪 Heal (+25 HP)' },
            { id: `${cfg.prefix[0]}survival kabur`, text: '🏃 Kabur & Amankan' }
          ]
        }, m.raw);
        if (['serang', 'heal', 'kabur'].includes(sub)) {
          if (!S) return m.reply('Mulai dulu: *survival* 🧟');
          S.at = Date.now();
          if (sub === 'kabur') {
            const hadiah = (S.wave - 1) * 150;
            u.money += hadiah;
            if (S.wave >= 5) u.menang = (u.menang || 0) + 1;
            db.save();
            survalSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `🏃 BERHASIL KABUR! +$${hadiah}`,
              text: `Bertahan sampai gelombang *${S.wave}*\n💰 Hadiah diamankan: *$${hadiah}*\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
              buttons: [{ id: `${cfg.prefix[0]}survival`, text: '🔄 Main Lagi' }, { id: `${cfg.prefix[0]}petualangan`, text: '⚔️ RPG' }]
            }, m.raw);
          }
          if (sub === 'heal') {
            u.items = u.items || {};
            if ((u.items.potion || 0) < 1) return m.reply('Potion habis! Beli di *toko* atau serang saja! ⚔️');
            u.items.potion--;
            S.hp = Math.min(100, S.hp + 25);
            db.save();
            await m.reply(`🧪 *HEAL!* HP: ${S.hp}/100`);
            return aksiPanel();
          }
          // serang
          const dmg = 15 + Math.floor(Math.random() * 21);
          const dmgDiterima = 8 + Math.floor(Math.random() * 15) + S.wave * 2;
          S.mhp -= dmg;
          S.hp -= dmgDiterima;
          if (S.mhp <= 0) {
            const hadiah = S.wave * 150;
            u.money += hadiah;
            u.menang = (u.menang || 0) + 1;
            S.wave++;
            S.monster = MONS[Math.floor(Math.random() * MONS.length)];
            S.mhp = 30 + S.wave * 12;
            S.hp = Math.min(100, S.hp + 15);
            db.save();
            await m.reply(`⚔️ *${S.monster} (gelombang sebelumnya) DIKALAHKAN!* +$${hadiah}\n\nGelombang ${S.wave} datang: *${S.monster}* (${S.mhp} HP) 😱`);
            return aksiPanel();
          }
          if (S.hp <= 0) {
            const hadiah = Math.floor((S.wave - 1) * 75);
            u.money += hadiah;
            db.save();
            survalSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: '💀 GAME OVER!',
              text: `Kamu tumbang di gelombang *${S.wave}*!\n💰 Hadiah penyelamatan: *$${hadiah}*\n\nCoba bertahan lebih lama! 💪`,
              buttons: [{ id: `${cfg.prefix[0]}survival`, text: '🔄 Coba Lagi' }, { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }]
            }, m.raw);
          }
          await m.reply(`⚔️ *BENTROKAN!*\nKamu serang *${dmg}* damage!\n${S.monster} serang *${dmgDiterima}* damage!\n\n❤️ HP-mu: ${S.hp}/100 | 💀 Musuh: ${S.mhp}`);
          return aksiPanel();
        }
        S = { wave: 1, hp: 100, monster: MONS[0], mhp: 42, at: Date.now() };
        survalSessions.set(m.chat, S);
        await m.reply(`🧟 *SURVIVAL DIMULAI!*\n\nMonster pertama: *${S.monster}* (${S.mhp} HP)\n❤️ HP-mu: 100\n\nBertahan sebanyak mungkin gelombang! 💀`);
        return aksiPanel();
      }
    },

    poker: {
      name: 'poker', desc: '🃏 Poker Draw vs Dealer — taruhan, tukar kartu, adu tangan!', usage: 'poker / poker tukar 1,3 / poker call',
      alias: ['drawpoker', 'kartupoker'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = pokerSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { pokerSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const SUIT = ['♠', '♥', '♦', '♣'];
        const RANK = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
        const kartuStr = h => h.map((k, i) => `*${i + 1}.* ${k}`).join('  ');
        const buatKartu = () => {
          const deck = [];
          for (const r of RANK) for (const s2 of SUIT) deck.push(r + s2);
          for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [deck[i], deck[j]] = [deck[j], deck[i]]; }
          return deck;
        };
        const evaluasi = h => {
          const ranks = h.map(k => RANK.indexOf(k.slice(0, -1))).sort((a, b) => a - b);
          const suits = h.map(k => k.slice(-1));
          const flush = new Set(suits).size === 1;
          const straight = ranks.every((r, i) => i === 0 || r === ranks[i - 1] + 1);
          const counts = {};
          ranks.forEach(r => counts[r] = (counts[r] || 0) + 1);
          const grup = Object.values(counts).sort((a, b) => b - a);
          if (straight && flush) return [9, 'Straight Flush!'];
          if (grup[0] === 4) return [8, 'Four of a Kind!'];
          if (grup[0] === 3 && grup[1] === 2) return [7, 'Full House!'];
          if (flush) return [6, 'Flush!'];
          if (straight) return [5, 'Straight!'];
          if (grup[0] === 3) return [4, 'Three of a Kind!'];
          if (grup[0] === 2 && grup[1] === 2) return [3, 'Two Pair!'];
          if (grup[0] === 2) return [2, 'One Pair!'];
          return [1, 'High Card'];
        };
        const BAYAR = [0, 1, 2, 3, 5, 8, 12, 20, 50, 100];

        if (sub === 'deal' || (!S && !sub)) {
          if (u.money < 100) return m.reply('Butuh $100 untuk taruhan! 💸');
          u.money -= 100;
          const deck = buatKartu();
          S = { tangan: deck.splice(0, 5), dealer: deck.splice(0, 5), deck, fase: 'tukar', at: Date.now() };
          pokerSessions.set(m.chat, S);
          db.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🃏 POKER DRAW — TARUHAN $100',
            text: `Kartumu:\n${kartuStr(S.tangan)}\n\nDealer menyimpan kartunya... 🤫\nTukar kartu (maks 5) atau langsung call!`,
            buttons: [
              { id: `${cfg.prefix[0]}poker tukar 1,2,3,4,5`, text: '🔄 Tukar Semua' },
              { id: `${cfg.prefix[0]}poker tukar 1,3`, text: '🔄 Tukar 1 & 3' },
              { id: `${cfg.prefix[0]}poker call`, text: '✅ Call (Tanpa Tukar)' }
            ]
          }, m.raw);
        }
        if (S && S.fase === 'tukar' && sub === 'tukar') {
          const idxs = (args[1] || '').split(',').map(x => parseInt(x, 10) - 1).filter(x => x >= 0 && x < 5);
          idxs.forEach(x => { S.tangan[x] = S.deck.pop(); });
          S.at = Date.now();
          await m.reply(`🔄 Kartu ditukar: ${idxs.map(x => x + 1).join(', ') || 'tidak ada'}\n\nKartu baru:\n${kartuStr(S.tangan)}`);
          // lanjut showdown
        }
        if (S && (sub === 'call' || sub === 'tukar')) {
          // dealer tukar 2 kartu terburuk sederhana (acak saja 0-2)
          const nTukar = Math.floor(Math.random() * 3);
          for (let i = 0; i < nTukar; i++) S.dealer[Math.floor(Math.random() * 5)] = S.deck.pop();
          const [nilaiKu, namaKu] = evaluasi(S.tangan);
          const [nilaiDealer, namaDealer] = evaluasi(S.dealer);
          const menang = nilaiKu > nilaiDealer;
          const seri = nilaiKu === nilaiDealer;
          const menangUang = menang ? 100 + 100 * BAYAR[nilaiKu] : seri ? 100 : 0;
          u.money += menangUang;
          if (menang) u.menang = (u.menang || 0) + 1;
          db.save();
          pokerSessions.delete(m.chat);
          return panel.sendInteractive(sock, m.chat, {
            title: menang ? `🎉 MENANG! ${namaKu}` : seri ? `🤝 SERI! ${namaKu}` : `😔 KALAH — Dealer ${namaDealer}`,
            text: `Kartumu:\n${kartuStr(S.tangan)}\n→ *${namaKu}*\n\nKartu Dealer:\n${kartuStr(S.dealer)}\n→ *${namaDealer}*\n\n💰 ${menang ? `Menang +$${menangUang}!` : seri ? 'Taruhan kembali' : 'Taruhan hangus'}\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
            buttons: [
              { id: `${cfg.prefix[0]}poker deal`, text: '🔄 Main Lagi ($100)' },
              { id: `${cfg.prefix[0]}blackjack`, text: '🃏 Blackjack' },
              { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }
            ]
          }, m.raw);
        }
        return m.reply('Mulai: *poker* atau *poker deal* 🃏');
      }
    },

    pokerdice: {
      name: 'pokerdice', desc: '🎲 Poker Dadu — lempar 5 dadu, kumpulkan kombinasi terbaik!', usage: 'pokerdice / pokerdice ulang 1,3 / pokerdice simpan',
      alias: ['dadupoker', 'yatzy'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = diceSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { diceSessions.delete(m.chat); S = null; }
        const u = db.user(m.sender);
        const FACE = ['A', 'K', 'Q', 'J', '10', '9'];
        const lempar = () => FACE[Math.floor(Math.random() * FACE.length)];
        const tampil = d => d.map((x, i) => `*${i + 1}.* 🎲 ${x}`).join('  ');
        const skor = d => {
          const c = {};
          d.forEach(x => c[x] = (c[x] || 0) + 1);
          const g = Object.values(c).sort((a, b) => b - a);
          const urut = [...new Set(d.map(x => FACE.indexOf(x)))].sort((a, b) => a - b);
          const straight = urut.length === 5 && (urut[4] - urut[0] === 4);
          if (g[0] === 5) return [500, 'FIVE OF A KIND!'];
          if (straight) return [300, 'STRAIGHT!'];
          if (g[0] === 4) return [250, 'FOUR OF A KIND!'];
          if (g[0] === 3 && g[1] === 2) return [150, 'FULL HOUSE!'];
          if (g[0] === 3) return [80, 'THREE OF A KIND!'];
          if (g[0] === 2 && g[1] === 2) return [50, 'TWO PAIR!'];
          if (g[0] === 2) return [20, 'ONE PAIR!'];
          return [5, 'High Card'];
        };
        const panelMain = () => panel.sendInteractive(sock, m.chat, {
          title: `🎲 POKER DADU — Lemparan ${S.roll}/3`,
          text: `${tampil(S.dice)}\n\nSisa lemparan: ${3 - S.roll}\nKombinasi sekarang: ${skor(S.dice)[1]} (${skor(S.dice)[0]} poin)\n\nUlang dadu tertentu atau simpan! 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}pokerdice ulang 1,2`, text: '🔄 Ulang 1 & 2' },
            { id: `${cfg.prefix[0]}pokerdice ulang 3,4,5`, text: '🔄 Ulang 3, 4, 5' },
            { id: `${cfg.prefix[0]}pokerdice ulang 1,2,3,4,5`, text: '🔄 Ulang Semua' },
            { id: `${cfg.prefix[0]}pokerdice simpan`, text: '✅ Simpan Skor!' }
          ]
        }, m.raw);
        if (S && sub === 'ulang' && S.roll < 3) {
          const idxs = (args[1] || '').split(',').map(x => parseInt(x, 10) - 1).filter(x => x >= 0 && x < 5);
          idxs.forEach(x => S.dice[x] = lempar());
          S.roll++; S.at = Date.now();
          return panelMain();
        }
        if (S && sub === 'simpan') {
          const [poin, nama] = skor(S.dice);
          const hadiah = poin;
          u.money += hadiah;
          if (poin >= 150) u.menang = (u.menang || 0) + 1;
          db.save();
          diceSessions.delete(m.chat);
          return panel.sendInteractive(sock, m.chat, {
            title: `🎲 SKOR: ${nama} (+$${hadiah})`,
            text: `${tampil(S.dice)}\n\n🏆 *${nama}* = *${poin} poin*\n💰 Hadiah: *$${hadiah}*\n💳 Saldo: $${u.money.toLocaleString('id-ID')}`,
            buttons: [{ id: `${cfg.prefix[0]}pokerdice`, text: '🔄 Main Lagi' }, { id: `${cfg.prefix[0]}dadu`, text: '🎲 Dadu Biasa' }]
          }, m.raw);
        }
        S = { dice: [lempar(), lempar(), lempar(), lempar(), lempar()], roll: 1, at: Date.now() };
        diceSessions.set(m.chat, S);
        return panelMain();
      }
    },

    petbattle: {
      name: 'petbattle', desc: '🐾 Adu Pet 1v1 — peliharaanmu bertarung!', usage: 'petbattle @teman / petbattle terima|serang|heal|hindar',
      alias: ['adupet', 'petwar'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = petbtSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { petbtSessions.delete(m.chat); S = null; }
        const nama = j => j.split('@')[0];
        const petOf = j => {
          const u = db.user(j);
          u.pet = u.pet || { name: 'Mochi', level: 1, exp: 0, kenyang: 70, senang: 70 };
          return { nama: u.pet.name, level: u.pet.level || 1, hp: 50 + (u.pet.level || 1) * 10, atk: 8 + (u.pet.level || 1) * 2 };
        };
        const aksiPanel = () => panel.sendInteractive(sock, m.chat, {
          title: `🐾 ADU PET — GILIRAN ${nama(S.turn)}`,
          text: `${S.p1.nama} (Lv.${S.p1.level}) ❤️ ${Math.max(0, S.hp1)}\n${S.p2.nama} (Lv.${S.p2.level}) ❤️ ${Math.max(0, S.hp2)}\n\nApa yang dilakukan pet-mu? 👇`,
          buttons: [
            { id: `${cfg.prefix[0]}petbattle serang`, text: '🐾 Serang!' },
            { id: `${cfg.prefix[0]}petbattle heal`, text: '💚 Heal (+20)' },
            { id: `${cfg.prefix[0]}petbattle hindar`, text: '💨 Hindar' }
          ]
        }, m.raw);
        if (sub === 'terima' && S && S.stage === 'tantang' && m.sender === S.j2) {
          S.stage = 'main';
          S.hp1 = S.p1.hp; S.hp2 = S.p2.hp;
          S.turn = S.j1; S.at = Date.now();
          await m.reply(`🐾 *ADU PET DIMULAI!*\n${S.p1.nama} vs ${S.p2.nama}!`);
          return aksiPanel();
        }
        if (sub === 'tolak' && S && S.stage === 'tantang' && m.sender === S.j2) {
          petbtSessions.delete(m.chat);
          return m.reply('Tantangan adu pet ditolak.');
        }
        if (['serang', 'heal', 'hindar'].includes(sub) && S && S.stage === 'main') {
          if (m.sender !== S.turn) return m.reply('Belum giliranmu! ⏳');
          S.at = Date.now();
          const lawan = m.sender === S.j1 ? S.j2 : S.j1;
          const petKu = m.sender === S.j1 ? S.p1 : S.p2;
          const petLawan = m.sender === S.j1 ? S.p2 : S.p1;
          let pesan;
          if (sub === 'serang') {
            const dmg = petKu.atk + Math.floor(Math.random() * 10);
            if (m.sender === S.j1) S.hp2 -= dmg; else S.hp1 -= dmg;
            pesan = `🐾 *${petKu.nama}* menyerang *${petLawan.nama}* — ${dmg} damage!`;
          } else if (sub === 'heal') {
            if (m.sender === S.j1) S.hp1 = Math.min(S.p1.hp, S.hp1 + 20); else S.hp2 = Math.min(S.p2.hp, S.hp2 + 20);
            pesan = `💚 *${petKu.nama}* heal +20 HP!`;
          } else {
            S.guard = m.sender;
            pesan = `💨 *${petKu.nama}* bersiap menghindar!`;
          }
          const kalah = (m.sender === S.j1 ? S.hp2 : S.hp1) <= 0;
          if (kalah) {
            const u = db.user(m.sender);
            u.money += 150;
            u.pet.exp = (u.pet.exp || 0) + 20;
            if (u.pet.exp >= u.pet.level * 50) { u.pet.exp = 0; u.pet.level++; }
            u.menang = (u.menang || 0) + 1;
            db.save();
            petbtSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: `🏆 ${petKu.nama} MENANG!`,
              text: `${pesan}\n\n💰 +$150 untuk ${nama(m.sender)}!\n🐾 ${petKu.nama} dapat +20 EXP (Lv.${u.pet.level})`,
              buttons: [{ id: `${cfg.prefix[0]}pet`, text: '🐾 Rawat Pet' }, { id: `${cfg.prefix[0]}gamecenter`, text: '🎮 Game Lain' }]
            }, m.raw);
          }
          S.turn = lawan;
          await m.reply(pesan);
          return aksiPanel();
        }
        const men = m.mentions && (m.mentions || [])[0];
        if (!men) return m.reply(`Tag lawanmu untuk adu pet!\nContoh: *${cfg.prefix[0]}petbattle @teman* 🐾`);
        if (men === m.sender) return m.reply('Tidak bisa lawan diri sendiri!');
        if (S) return m.reply('Masih ada adu pet berlangsung!');
        const p1 = petOf(m.sender), p2 = petOf(men);
        petbtSessions.set(m.chat, { j1: m.sender, j2: men, p1, p2, stage: 'tantang', at: Date.now() });
        return panel.sendInteractive(sock, m.chat, {
          title: '🐾 TANTANGAN ADU PET!',
          text: `${p1.nama} (Lv.${p1.level}) vs ${p2.nama} (Lv.${p2.level})!\n\n${nama(men)}, terima tantangan?`,
          buttons: [
            { id: `${cfg.prefix[0]}petbattle terima`, text: '🐾 Terima!' },
            { id: `${cfg.prefix[0]}petbattle tolak`, text: '❌ Tolak' }
          ]
        }, m.raw);
      }
    },

    adumancing: {
      name: 'adumancing', desc: '🎣 Adu Mancing 1v1 — tangkapan terbesar menang taruhan!', usage: 'adumancing @teman / adumancing terima|lempar|hitung',
      alias: ['duelmancing', 'mancingbattle'],
      async run({ sock, m, args, db }) {
        const panel = require('../lib/panel');
        const sub = (args[0] || '').toLowerCase();
        let S = mancingDuelSessions.get(m.chat);
        if (S && Date.now() - S.at > 300000) { mancingDuelSessions.delete(m.chat); S = null; }
        const nama = j => j.split('@')[0];
        const IKAN = [
          { n: '🐟 Ikan Mas', v: 50, w: 30 }, { n: '🐠 Nemo', v: 120, w: 25 }, { n: '🐡 Buntal', v: 200, w: 18 },
          { n: '🦈 Hiu Kecil', v: 350, w: 12 }, { n: '🐋 Paus Mini', v: 600, w: 8 }, { n: '🐲 Naga Laut', v: 1000, w: 4 }, { n: '👑 Ikan Legendaris', v: 2000, w: 1 }
        ];
        const lemparPanah = () => {
          const total = IKAN.reduce((a, b) => a + b.w, 0);
          let r = Math.random() * total;
          for (const i of IKAN) { r -= i.w; if (r <= 0) return i; }
          return IKAN[0];
        };
        if (sub === 'terima' && S && S.stage === 'tantang' && m.sender === S.j2) {
          S.stage = 'main';
          S.ikan = { [S.j1]: [], [S.j2]: [] };
          S.gilir = S.j1;
          S.at = Date.now();
          await m.reply(`🎣 *ADU MANCING DIMULAI!*\nMasing-masing 3 kali lempar!`);
          return panel.sendInteractive(sock, m.chat, {
            title: `🎣 GILIRAN ${nama(S.gilir)} — Lemparan 1/3`,
            text: 'Lempar kail-mu! 🎣',
            buttons: [{ id: `${cfg.prefix[0]}adumancing lempar`, text: '🎣 LEMPAR KAIL!' }]
          }, m.raw);
        }
        if (sub === 'tolak' && S && S.stage === 'tantang' && m.sender === S.j2) {
          mancingDuelSessions.delete(m.chat);
          return m.reply('Tantangan adu mancing ditolak.');
        }
        if (sub === 'lempar' && S && S.stage === 'main') {
          if (m.sender !== S.gilir) return m.reply('Belum giliranmu! ⏳');
          const ikan = lemparPanah();
          S.ikan[m.sender].push(ikan);
          S.at = Date.now();
          const totalLempar = S.ikan[m.sender].length;
          await m.reply(`🎣 *DAPAT!* ${ikan.n} — $${ikan.v}! (${totalLempar}/3 lemparan)`);
          if (totalLempar >= 3) {
            if (S.gilir === S.j1) {
              S.gilir = S.j2;
              return panel.sendInteractive(sock, m.chat, {
                title: `🎣 GILIRAN ${nama(S.j2)} — Lemparan 1/3`,
                text: `${nama(S.j1)} sudah selesai! Sekarang giliranmu 🎣`,
                buttons: [{ id: `${cfg.prefix[0]}adumancing lempar`, text: '🎣 LEMPAR KAIL!' }]
              }, m.raw);
            }
            // duel selesai
            const t1 = S.ikan[S.j1].reduce((a, b) => a + b.v, 0);
            const t2 = S.ikan[S.j2].reduce((a, b) => a + b.v, 0);
            const menang = t1 === t2 ? null : (t1 > t2 ? S.j1 : S.j2);
            const u = db.user(m.sender);
            if (menang) { db.user(menang).money += 200; db.user(menang).menang = (db.user(menang).menang || 0) + 1; }
            else { db.user(S.j1).money += 100; db.user(S.j2).money += 100; }
            db.save();
            mancingDuelSessions.delete(m.chat);
            return panel.sendInteractive(sock, m.chat, {
              title: menang ? `🏆 ${nama(menang)} MENANG ADU MANCING!` : '🤝 SERI!',
              text: `${nama(S.j1)}: ${S.ikan[S.j1].map(i => i.n).join(', ')} = *$${t1}*\n${nama(S.j2)}: ${S.ikan[S.j2].map(i => i.n).join(', ')} = *$${t2}*\n\n💰 ${menang ? '+$200 untuk pemenang!' : 'Taruhan dibagi!'}`,
              buttons: [{ id: `${cfg.prefix[0]}mancing`, text: '🎣 Mancing Biasa' }, { id: `${cfg.prefix[0]}adumancing @${nama(S.j1)}`, text: '🔄 Tanding Ulang' }]
            }, m.raw);
          }
          return panel.sendInteractive(sock, m.chat, {
            title: `🎣 GILIRAN ${nama(S.gilir)} — Lemparan ${totalLempar + 1}/3`,
            text: `Dapat: ${S.ikan[S.gilir].map(i => i.n).join(', ')}\nLempar lagi! 👇`,
            buttons: [{ id: `${cfg.prefix[0]}adumancing lempar`, text: '🎣 LEMPAR KAIL!' }]
          }, m.raw);
        }
        const men = m.mentions && (m.mentions || [])[0];
        if (!men) return m.reply(`Tag lawan mancing!\nContoh: *${cfg.prefix[0]}adumancing @teman* 🎣\n💰 Taruhan $100/orang, tangkapan terbesar menang!`);
        if (men === m.sender) return m.reply('Tidak bisa lawan diri sendiri!');
        if (S) return m.reply('Masih ada adu mancing!');
        const u = db.user(m.sender);
        const u2 = db.user(men);
        if (u.money < 100 || u2.money < 100) return m.reply('Kedua pemain butuh $100! 💸');
        u.money -= 100; u2.money -= 100; db.save();
        mancingDuelSessions.set(m.chat, { j1: m.sender, j2: men, stage: 'tantang', at: Date.now() });
        return panel.sendInteractive(sock, m.chat, {
          title: '🎣 TANTANGAN ADU MANCING!',
          text: `${nama(m.sender)} menantang *${nama(men)}*!\n💰 Taruhan: $100/orang\n3 lemparan masing-masing — tangkapan terbesar menang!`,
          buttons: [
            { id: `${cfg.prefix[0]}adumancing terima`, text: '🎣 Terima!' },
            { id: `${cfg.prefix[0]}adumancing tolak`, text: '❌ Tolak' }
          ]
        }, m.raw);
      }
    },

    lagudaerah: {
      name: 'lagudaerah', desc: '🎵 Tebak Lagu Daerah (TAP A/B/C/D)', usage: 'lagudaerah / lagudaerah jawab A',
      alias: ['lagunusantara', 'daerahtempat'],
      async run({ sock, m, args }) {
        await runTapQuiz(sock, m, args, 'lagudaerah', 'lagudaerah', '🎵 LAGU DAERAH');
      }
    },

    blackjack: {
      name: 'blackjack', desc: '🃏 Blackjack 21 vs dealer (taruhan)', usage: 'blackjack <bet> / hit / stand / double',
      alias: ['bj', '21'],
      async run({ sock, m, args, db: database }) {
        const sub = (args[0] || '').toLowerCase();
        const s = global.__bjGames && global.__bjGames.get(m.chat);
        if (s && !s.done && s.jid === m.sender) {
          if (sub === 'hit') return s.hit();
          if (sub === 'stand') return s.stand();
          if (sub === 'double' || sub === 'doubledown') return s.doubleDown();
        }
        if (['hit', 'stand', 'double'].includes(sub)) return m.reply('Tidak ada game blackjack berjalan! Mulai: *blackjack 100*');
        const bet = parseInt(args[0], 10) || 100;
        const u = database.user(m.sender);
        if (u.money < bet) return m.reply(`Uang tidak cukup! Saldo: $${u.money}\nClaim *.daily* dulu ya!`);
        const { BlackjackGame } = games;
        const g = new BlackjackGame(m.chat, m.sender, m.pushName || 'Pemain', bet, sock, database);
        global.__bjGames = global.__bjGames || new Map();
        global.__bjGames.set(m.chat, g);
        if (!(await g.kirimPapan())) await m.reply(g.text());
      }
    },

    slot: {
      name: 'slot', desc: 'Mesin slot (bet uang)', alias: ['judi'], usage: 'slot <jumlah>',
      async run({ sock, m, args, db }) {
        const u = db.user(m.sender);
        const bet = Math.min(Math.max(parseInt(args[0], 10) || 100, 10), u.money);
        if (bet <= 0 || u.money < bet) return m.reply('Uangmu tidak cukup! Claim *.daily* dulu.');
        const icons = ['🍒', '🍋', '🍊', '🍇', '🔔', '💎', '7️⃣'];
        const spin = () => Array(3).fill().map(() => icons[Math.floor(Math.random() * icons.length)]);
        const [a, b, c] = spin();
        let mult = 0;
        if (a === b && b === c) mult = a === '💎' ? 10 : a === '7️⃣' ? 8 : 5;
        else if (a === b || b === c || a === c) mult = 1.5;
        const win = Math.floor(bet * mult);
        u.money += win - bet;
        if (win > bet) u.menang = (u.menang || 0) + 1;
        db.save();
        await m.reply(`🎰 *SLOT MACHINE* 🎰\n\n[ ${a} | ${b} | ${c} ]\n\n` +
          (mult >= 5 ? `🎉 *JACKPOT x${mult}!* +${win} 💰` :
            mult > 0 ? `✨ Menang! +${win} 💰` : `💸 Kalah... -${bet} 💰`) +
          `\nSaldo: $${u.money.toLocaleString('id-ID')}`);
        // tombol spin interaktif
        try {
          const panel = require('../lib/panel');
          await panel.sendInteractive(sock, m.chat, {
            title: '🎰 SLOT — MAIN LAGI?',
            text: 'Ketuk untuk spin lagi! 👇',
            buttons: [
              { id: `${cfg.prefix[0]}slot 100`, text: '🎰 Spin $100' },
              { id: `${cfg.prefix[0]}slot 500`, text: '💰 Spin $500' },
              { id: `${cfg.prefix[0]}slot 1000`, text: '💎 Spin $1000' },
              { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' }
            ]
          }, m.raw);
        } catch (_) {}
      }
    },


  }
};
