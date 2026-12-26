/* ============ NICHE 6: INTERAKTIF KREATIF JILID 2 (ANTI KUIS TEBAK) ============ */
const panel = require('../lib/panel');
const cfg = require('../config');

const pancoState = new Map();
const taliState = new Map();
const karungState = new Map();
const congklakState = new Map();
const flappyState = new Map();
const biliarState = new Map();
const sirkusState = new Map();
const maskotState = new Map();

function meter(kamu, bot, max) {
  const k = Math.min(kamu, max), b = Math.min(bot, max);
  return '💪 Kamu: ' + '█'.repeat(k) + '░'.repeat(max - k) + ' (' + kamu + ')\n🤖 Bot: ' + '█'.repeat(b) + '░'.repeat(max - b) + ' (' + bot + ')';
}

/* ===== CONGKLAK ===== */
function congklakBaru() { return { p: Array(16).fill(7), skBot: 0, skKamu: 0, giliran: 'kamu' }; }
function congklakRender(C) {
  const bar = (arr) => arr.map(x => String(x).padStart(2)).join('  ');
  return '🕳️ *CONGKLAK*\n\n     Bot:  ' + bar([6, 5, 4, 3, 2, 1, 0].map(i => C.p[i])) + '  → 🏺 ' + C.skBot + '\n🏺 Kamu: ' + C.skKamu + '  ←  ' + bar([8, 9, 10, 11, 12, 13, 14].map(i => C.p[i])) + '     (1-7)\n';
}
function congklakSapu(C) {
  let sBot = 0, sKamu = 0;
  for (let i = 0; i <= 6; i++) { sBot += C.p[i]; C.p[i] = 0; }
  for (let i = 8; i <= 14; i++) { sKamu += C.p[i]; C.p[i] = 0; }
  C.skBot += sBot; C.skKamu += sKamu;
}
function congklakMain(C, idx, side) {
  let stones = C.p[idx];
  C.p[idx] = 0;
  let pos = idx;
  const storeLawan = side === 'kamu' ? 7 : 15;
  const storeSendiri = side === 'kamu' ? 15 : 7;
  while (stones > 0) {
    pos = (pos + 1) % 16;
    if (pos === storeLawan) continue;
    C.p[pos]++; stones--;
  }
  let bonus = false, capture = 0;
  if (pos === storeSendiri) bonus = true;
  else if (C.p[pos] === 1 && ((side === 'kamu' && pos >= 8 && pos <= 14) || (side === 'bot' && pos >= 0 && pos <= 6))) {
    const opp = 14 - pos;
    if (C.p[opp] > 0) { capture = C.p[opp] + 1; C.p[opp] = 0; C.p[pos] = 0; if (side === 'kamu') C.skKamu += capture; else C.skBot += capture; }
  }
  return { bonus, capture };
}
function congklakBotTurn(C) {
  let pesan = '';
  let lanjut = true;
  while (lanjut) {
    lanjut = false;
    let pilih = -1;
    for (let i = 0; i <= 6; i++) { if (C.p[i] > 0 && (i + C.p[i]) % 16 === 7) { pilih = i; break; } }
    if (pilih < 0) { let mx = 0; for (let i = 0; i <= 6; i++) if (C.p[i] > mx) { mx = C.p[i]; pilih = i; } }
    if (pilih < 0) return pesan;
    const r = congklakMain(C, pilih, 'bot');
    pesan += '\n🤖 Bot mengambil lubang ' + (pilih + 1) + ' (' + (r.capture ? 'menangkap ' + r.capture + ' biji!' : r.bonus ? 'bonus giliran!' : 'selesai') + ')';
    if (r.bonus) lanjut = true;
  }
  return pesan;
}
function congklakCekAkhir(C, sock, m, db, cfg2) {
  const sKamu = [8, 9, 10, 11, 12, 13, 14].reduce((a, i) => a + C.p[i], 0);
  const sBot = [0, 1, 2, 3, 4, 5, 6].reduce((a, i) => a + C.p[i], 0);
  if (sKamu === 0 || sBot === 0) {
    congklakSapu(C);
    const menang = C.skKamu > C.skBot;
    const seri = C.skKamu === C.skBot;
    if (menang) { db.user(m.sender).money += 150; db.saveNow(); }
    congklakState.delete(m.chat);
    return { akhir: true, teks: (seri ? '🤝 *SERI!*' : menang ? '🏆 *KAMU MENANG CONGKLAK!* 💰 +$150' : '💀 *Kamu kalah...*') + '\n\nSkor akhir: Kamu ' + C.skKamu + ' — Bot ' + C.skBot + '\n\nKetik *' + cfg2.prefix[0] + 'congklak* untuk main lagi!' };
  }
  return { akhir: false };
}

function taliMeter(mom) {
  const pos = Math.max(-10, Math.min(10, mom));
  const tengah = 10 + pos;
  const bar = Array(21).fill('·');
  for (let i = 0; i < 21; i++) bar[i] = i < tengah ? '🟦' : i > tengah ? '🟥' : '🪢';
  return '🟦 Kamu ← ' + bar.join('') + ' → 🟥 Lawan\nMomentum: ' + (mom > 0 ? '+' : '') + mom + ' (target +10 / -10)';
}
function lintasan(pos) {
  const track = Array(7).fill('▫️');
  track[pos] = '🏃';
  track[6] = '🏁';
  return '🏁 Lintasan:\n' + track.join(' ') + '\nPosisi: ' + pos + '/6';
}


module.exports = {
  category: 'game',
  commands: [
    {
      name: 'panco', desc: '🏋️ Adu panco — tap genjot sampai menang!', usage: 'panco / panco genjot',
      alias: ['adupanco', 'gulatlengan'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = pancoState.get(m.chat);
        if (!st || sub === 'baru') {
          st = { kamu: 0, bot: 0 };
          pancoState.set(m.chat, st);
          return panel.sendInteractive(sock, m.chat, {
            title: '🏋️ PANCO!', text: '🏋️ *Adu Panco!*\n\nTap *GENJOT* sebanyak-banyaknya!\nSiapa yang lebih dulu mencapai 15 kekuatan, dialah pemenangnya!\n\n' + meter(0, 0, 15),
            buttons: [{ id: cfg.prefix[0] + 'panco genjot', text: '💪 GENJOT!' }, { id: cfg.prefix[0] + 'menu game', text: '🎮 Game Lain' }]
          }, m.raw);
        }
        if (sub !== 'genjot') return m.reply('Ketik *' + cfg.prefix[0] + 'panco genjot* untuk menggenjot!');
        const crit = Math.random() < 0.15;
        st.kamu += crit ? 2 : 1;
        st.bot += Math.floor(Math.random() * 3);
        if (st.kamu >= 15 || st.bot >= 15) {
          const menang = st.kamu >= 15 && st.kamu >= st.bot;
          if (menang) { db.user(m.sender).money += 80; db.saveNow(); }
          pancoState.delete(m.chat);
          return sock.sendMessage(m.chat, { text: (menang ? '🏆 *KAMU MENANG PANCO!* 💰 +$80' : '💀 *Kamu kalah panco...* Tanganmu terpeleset!') + '\n\n💪 Kekuatan akhir: Kamu ' + st.kamu + ' — Bot ' + st.bot + (crit ? '\n💥 Critical genjot terakhir!' : '') }, { quoted: m.raw });
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🏋️ PANCO — ' + st.kamu + ' vs ' + st.bot,
          text: (crit ? '💥 *CRITICAL GENJOT!* +2 kekuatan!\n\n' : '') + meter(st.kamu, st.bot, 15),
          buttons: [{ id: cfg.prefix[0] + 'panco genjot', text: '💪 GENJOT!' }, { id: cfg.prefix[0] + 'panco baru', text: '🔄 Ulang' }]
        }, m.raw);
      }
    },
    {
      name: 'tariktambang', desc: '🪢 Tarik tambang — tap TARIK rebutan tali!', usage: 'tariktambang / tariktambang tarik',
      alias: ['adutali', 'tariktali'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = taliState.get(m.chat);
        if (!st || sub === 'baru') {
          st = { momentum: 0 };
          taliState.set(m.chat, st);
          return panel.sendInteractive(sock, m.chat, {
            title: '🪢 TARIK TAMBANG', text: '🪢 *Tarik Tambang!*\n\nTap *TARIK!* rebut tengah tali.\nMomentum mencapai +10 = MENANG, -10 = KALAH!\n\n' + taliMeter(0),
            buttons: [{ id: cfg.prefix[0] + 'tariktambang tarik', text: '🪢 TARIK!' }, { id: cfg.prefix[0] + 'menu game', text: '🎮 Game Lain' }]
          }, m.raw);
        }
        if (sub !== 'tarik') return m.reply('Ketik *' + cfg.prefix[0] + 'tariktambang tarik*!');
        const tarikan = Math.floor(Math.random() * 6) - 2;
        st.momentum += tarikan;
        if (st.momentum >= 10 || st.momentum <= -10) {
          const menang = st.momentum >= 10;
          if (menang) { db.user(m.sender).money += 90; db.saveNow(); }
          taliState.delete(m.chat);
          return sock.sendMessage(m.chat, { text: menang ? '🏆 *TIM KAMU MENANG TARIK TAMBANG!* 🎉\n💰 +$90\n\n🪢 Lawan tersungkur ke tanah!' : '💀 *Tim kamu kalah...* Terseret ke depan!\n\n🪢 Coba lagi, kompak itu kuncinya!' }, { quoted: m.raw });
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🪢 TARIK TAMBANG',
          text: (tarikan > 0 ? '💪 Kamu menarik kuat! (+' + tarikan + ')' : tarikan < 0 ? '😱 Terseret lawan! (' + tarikan + ')' : '🤝 Saling mengunci!') + '\n\n' + taliMeter(st.momentum),
          buttons: [{ id: cfg.prefix[0] + 'tariktambang tarik', text: '🪢 TARIK!' }, { id: cfg.prefix[0] + 'tariktambang baru', text: '🔄 Ulang' }]
        }, m.raw);
      }
    },
    {
      name: 'balapkarung', desc: '🏃 Balap karung — tap lompat tanpa jatuh!', usage: 'balapkarung / balapkarung lompat',
      alias: ['lombakarung', 'karungbalap'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = karungState.get(m.chat);
        if (!st || sub === 'baru') {
          st = { posisi: 0 };
          karungState.set(m.chat, st);
          return panel.sendInteractive(sock, m.chat, {
            title: '🏃 BALAP KARUNG', text: '🏃 *Balap Karung!*\n\nTap *LOMPAT!* 6 kali sampai garis finis 🏁\nTapi hati-hati — bisa terjatuh!\n\n' + lintasan(0),
            buttons: [{ id: cfg.prefix[0] + 'balapkarung lompat', text: '🏃 LOMPAT!' }, { id: cfg.prefix[0] + 'menu game', text: '🎮 Game Lain' }]
          }, m.raw);
        }
        if (sub !== 'lompat') return m.reply('Ketik *' + cfg.prefix[0] + 'balapkarung lompat*!');
        const lompat = Math.floor(Math.random() * 100) + 1;
        if (lompat >= 42) {
          st.posisi++;
          if (st.posisi >= 6) {
            db.user(m.sender).money += 90; db.saveNow();
            karungState.delete(m.chat);
            return sock.sendMessage(m.chat, { text: '🏁 *SAMPAI GARIS FINIS!* 🏆\n💰 +$90\n\n🏃 Kamu melompat dengan anggun tanpa jatuh!' }, { quoted: m.raw });
          }
          return panel.sendInteractive(sock, m.chat, {
            title: '🏃 BALAP KARUNG',
            text: '✅ Lompatan bagus! (presisi ' + lompat + '%)\n\n' + lintasan(st.posisi),
            buttons: [{ id: cfg.prefix[0] + 'balapkarung lompat', text: '🏃 LOMPAT!' }, { id: cfg.prefix[0] + 'balapkarung baru', text: '🔄 Ulang' }]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🏃 BALAP KARUNG',
          text: '💥 *TERJATUH!* Tersandung karung (presisi ' + lompat + '%)\n\n' + lintasan(st.posisi) + '\n(kehilangan giliran)',
          buttons: [{ id: cfg.prefix[0] + 'balapkarung lompat', text: '🏃 COBA LAGI!' }, { id: cfg.prefix[0] + 'balapkarung baru', text: '🔄 Ulang' }]
        }, m.raw);
      }
    },
    {
      name: 'congklak', desc: '🕳️ Congklak klasik vs bot — adu strategi biji!', usage: 'congklak / congklak 1-7',
      alias: ['dakon', 'maincongklak'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let C = congklakState.get(m.chat);
        if (!C || sub === 'baru') {
          C = congklakBaru();
          congklakState.set(m.chat, C);
          return sock.sendMessage(m.chat, { text: congklakRender(C) + '\n▶️ Pilih lubang *1-7* untuk mulai menabur biji!\n*congklak <nomor>*\n\nAturan: biji berputar searah jarum jam, mampir di lumbung sendiri = bonus giliran, jatuh di lubang kosong sendiri = tangkap lawan!' }, { quoted: m.raw });
        }
        const n = parseInt(sub);
        if (!n || n < 1 || n > 7) return m.reply('Pilih lubang 1-7!');
        if (C.giliran !== 'kamu') return m.reply('Sabar, giliran bot!');
        const idx = 7 + n;
        if (C.p[idx] <= 0) return m.reply('Lubang ' + n + ' kosong! Pilih yang lain.');
        const r = congklakMain(C, idx, 'kamu');
        let teks = (r.capture ? '🎉 *Menangkap ' + r.capture + ' biji!* ' : r.bonus ? '✨ *BONUS giliran!* Biji mampir di lumbungmu.' : 'Biji ditabur.');
        if (!r.bonus) teks += congklakBotTurn(C);
        const akhir = congklakCekAkhir(C, sock, m, db, cfg);
        if (akhir.akhir) return sock.sendMessage(m.chat, { text: akhir.teks }, { quoted: m.raw });
        C.giliran = 'kamu';
        return sock.sendMessage(m.chat, { text: teks + '\n\n' + congklakRender(C) + (r.bonus ? '\n✨ Giliranmu lagi! *congklak <1-7>*' : '\n▶️ Giliranmu! *congklak <1-7>*') }, { quoted: m.raw });
      }
    },

    {
      name: 'flappy', desc: '🐦 Flappy tap — terbang melewati pipa!', usage: 'flappy / flappy tap',
      alias: ['flappybird', 'burungterbang'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = flappyState.get(m.chat);
        if (!st || sub === 'baru') {
          st = { jarak: 0, nyawa: 3 };
          flappyState.set(m.chat, st);
          return panel.sendInteractive(sock, m.chat, {
            title: '🐦 FLAPPY TAP', text: '🐦 *Flappy Tap!*\n\nTap *KEPAK!* untuk terbang melewati pipa.\nNyawa: ❤️❤️❤️\n\n🐦 .... 🟩....',
            buttons: [{ id: cfg.prefix[0] + 'flappy tap', text: '🐦 KEPAK!' }, { id: cfg.prefix[0] + 'menu game', text: '🎮 Game Lain' }]
          }, m.raw);
        }
        if (sub !== 'tap') return m.reply('Ketik *' + cfg.prefix[0] + 'flappy tap*!');
        st.jarak++;
        const gap = Math.floor(Math.random() * 5) + 1;
        const hampir = Math.random() < 0.22;
        if (hampir) {
          st.nyawa--;
          if (st.nyawa <= 0) {
            const hadiah = st.jarak * 10;
            db.user(m.sender).money += hadiah; db.saveNow();
            flappyState.delete(m.chat);
            return sock.sendMessage(m.chat, { text: '💥 *NYAWA HABIS!*\n\n🐦 Terbang sejauh ' + st.jarak + ' pipa!\n💰 +$' + hadiah + '\n\nKetik *' + cfg.prefix[0] + 'flappy baru* untuk coba lagi!' }, { quoted: m.raw });
          }
          return panel.sendInteractive(sock, m.chat, {
            title: '🐦 FLAPPY — ' + st.jarak + ' pipa',
            text: '😱 *PIPANYA MENYENGGOL!* ❤️ sisa ' + '❤️'.repeat(st.nyawa) + '\n\n🐦 ' + '·'.repeat(Math.max(0, gap - 1)) + '🐦 ' + '·'.repeat(6 - gap) + '🟩\nJarak: ' + st.jarak + ' pipa',
            buttons: [{ id: cfg.prefix[0] + 'flappy tap', text: '🐦 KEPAK LAGI!' }, { id: cfg.prefix[0] + 'flappy baru', text: '🔄 Ulang' }]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🐦 FLAPPY — ' + st.jarak + ' pipa',
          text: (st.jarak % 5 === 0 ? '🌟 *Milestone ' + st.jarak + ' pipa!* Mantap!\n\n' : '✅ Lancar!\n\n') + '🐦 ' + '·'.repeat(Math.max(0, gap - 1)) + '🐦 ' + '·'.repeat(6 - gap) + '🟩\nJarak: ' + st.jarak + ' | ❤️ ' + '❤️'.repeat(st.nyawa),
          buttons: [{ id: cfg.prefix[0] + 'flappy tap', text: '🐦 KEPAK!' }, { id: cfg.prefix[0] + 'flappy baru', text: '🔄 Ulang' }]
        }, m.raw);
      }
    },
    {
      /* Nama `biliar` DILEPAS (putaran 48): perintah biliar sekarang punya meja
         HTML mini (commands/arcade.js + lib/game-biliar.js) yang benar-benar
         punya fisika & lubang. Versi tebak "sudut 1-5 / tenaga 1-5" ini tetap
         tersimpan di repo sebagai `biliarlama` (pensiun). */
      name: 'biliarlama', alias: [],
      desc: '🎱 Biliar tebak sudut (versi lama, dipensiunkan)', usage: 'biliarlama <sudut 1-5> <tenaga 1-5>',
      alias: ['billiard', 'pool8'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        let st = biliarState.get(m.chat);
        if (!st || sub === 'baru') {
          st = { skor: 0, tembakan: 0, sudut: Math.floor(Math.random() * 5) + 1, tenaga: Math.floor(Math.random() * 5) + 1 };
          biliarState.set(m.chat, st);
          return sock.sendMessage(m.chat, { text: '🎱 *BIILIAR 8-BALL*\n\nLubang ada di sudut rahasia! Atur:\n*⣿ biliar <sudut 1-5> <tenaga 1-5>*\n\nSudut & tenaga yang tepat = BOLA MASUK! 🎯\n5 tembakan per game.' }, { quoted: m.raw });
        }
        const sudut = parseInt(args[0]), tenaga = parseInt(args[1]);
        if (!sudut || !tenaga || sudut < 1 || sudut > 5 || tenaga < 1 || tenaga > 5) return m.reply('Format: *biliar <sudut 1-5> <tenaga 1-5>*');
        st.tembakan++;
        const selisih = Math.abs(sudut - st.sudut) + Math.abs(tenaga - st.tenaga);
        let hasil;
        if (selisih === 0) { st.skor += 2; hasil = '🎯 *STRIKE!* Tepat sasaran! +2'; }
        else if (selisih <= 1) { st.skor += 1; hasil = '✅ *BOLA MASUK!* +1'; }
        else if (selisih <= 2) { hasil = '😬 Nyaris! Bola memantul keluar.'; }
        else { hasil = '💨 Meleset jauh! Bola tidak bergerak.'; }
        if (st.tembakan >= 5) {
          const hadiah = st.skor * 30;
          if (hadiah > 0) { db.user(m.sender).money += hadiah; db.saveNow(); }
          biliarState.delete(m.chat);
          return sock.sendMessage(m.chat, { text: hasil + '\n\n🎱 *GAME SELESAI!*\n🎯 Skor: ' + st.skor + ' | 💰 +$' + hadiah + '\n\nKetik *' + cfg.prefix[0] + 'biliar baru* untuk frame berikutnya!' }, { quoted: m.raw });
        }
        st.sudut = Math.floor(Math.random() * 5) + 1; st.tenaga = Math.floor(Math.random() * 5) + 1;
        return sock.sendMessage(m.chat, { text: hasil + '\n\n🎱 Tembakan ' + st.tembakan + '/5 | Skor: ' + st.skor + '\n▶️ *biliar <sudut 1-5> <tenaga 1-5>*' }, { quoted: m.raw });
      }
    },
    {
      name: 'startup', desc: '💻 Startup tycoon — bangun startup dari nol sampai unicorn!', usage: 'startup / startup mulai game / startup iklan|fitur|pitching',
      alias: ['startupku', 'bisnistekno'], category: 'game',
      async run({ sock, m, args, arg, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        const S = u.startup = u.startup || { ide: '', users: 0, uang: 500, valuasi: 1000, level: 1 };
        const LEVEL = ['🌱 Ide', '🚀 MVP', '📈 Growing', '🦄 Unicorn', '👑 Decacorn'];
        if (sub === 'mulai') {
          const ide = (args[1] || '').toLowerCase();
          const ideValid = { makanan: '🍔 Foodtech', game: '🎮 Game Studio', edukasi: '📚 Edutech', kesehatan: '💊 Healthtech' };
          if (!ideValid[ide]) return m.reply('Pilih ide: *makanan / game / edukasi / kesehatan*');
          S.ide = ideValid[ide]; S.users = 10; S.uang = 500; S.valuasi = 1000; S.level = 1;
          db.saveNow();
          return sock.sendMessage(m.chat, { text: '💻 *STARTUP LAUNCHED!*\n\n' + S.ide + '\n👥 Users: 10 | 💰 Modal: $500 | 📊 Valuasi: $1.000\n\n▶️ *startup iklan* / *startup fitur* / *startup pitching*' }, { quoted: m.raw });
        }
        if (!S.ide) return m.reply('💻 *STARTUP TYCOON*\n\nMulai dulu: *' + cfg.prefix[0] + 'startup mulai <makanan|game|edukasi|kesehatan>*');
        if (sub === 'iklan') {
          if (S.uang < 100) return m.reply('Butuh $100 untuk pasang iklan!');
          S.uang -= 100;
          const tambah = 20 + Math.floor(Math.random() * 60);
          S.users += tambah; db.saveNow();
          return sock.sendMessage(m.chat, { text: '📣 *Iklan dipasang!* 📈\n\n👥 +' + tambah + ' users (total ' + S.users + ')\n💰 Sisa uang: $' + S.uang }, { quoted: m.raw });
        }
        if (sub === 'fitur') {
          const bug = Math.random() < 0.25;
          if (bug) {
            const hilang = Math.floor(S.users * 0.15);
            S.users = Math.max(0, S.users - hilang); db.saveNow();
            return sock.sendMessage(m.chat, { text: '🐛 *BUG DI PRODUKSI!* 💥\n\n👥 -' + hilang + ' users kabur (total ' + S.users + ')\n\n_Hati-hati, test dulu sebelum deploy!_' }, { quoted: m.raw });
          }
          const tambah = 40 + Math.floor(Math.random() * 100);
          S.users += tambah; db.saveNow();
          return sock.sendMessage(m.chat, { text: '🚀 *Fitur baru sukses!* 🎉\n\n👥 +' + tambah + ' users (total ' + S.users + ')\n📊 Valuasi naik jadi $' + (S.valuasi = Math.round(S.valuasi * 1.2)).toLocaleString('en-US') }, { quoted: m.raw });
        }
        if (sub === 'pitching') {
          if (S.users < 50) return m.reply('VC tidak tertarik... Butuh minimal 50 users untuk pitching!');
          const sukses = Math.random() < 0.65;
          if (sukses) {
            const dana = 500 + S.users * 3;
            S.uang += dana; S.valuasi = Math.round(S.valuasi * 2.5); db.saveNow();
            return sock.sendMessage(m.chat, { text: '💼 *VC DEAL!* 💰\n\n💵 Pendanaan: +$' + dana.toLocaleString('en-US') + '\n📊 Valuasi: $' + S.valuasi.toLocaleString('en-US') + '\n\n🚀 Startupmu melesat!' }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, { text: '😔 *VC menolak...* "Kembangkan dulu user base-nya."\n\n👥 Users: ' + S.users + ' — coba lagi setelah lebih besar!' }, { quoted: m.raw });
        }
        const lvl = S.users >= 10000 ? 4 : S.users >= 2000 ? 3 : S.users >= 500 ? 2 : 1;
        S.level = lvl; db.saveNow();
        return panel.sendInteractive(sock, m.chat, {
          title: '💻 STARTUPKU — ' + LEVEL[lvl],
          text: '💻 *' + (S.ide || 'Belum mulai') + '*\n\n🏷️ Level: ' + LEVEL[lvl] + '\n👥 Users: ' + S.users.toLocaleString('en-US') + '\n💰 Uang: $' + S.uang.toLocaleString('en-US') + '\n📊 Valuasi: $' + S.valuasi.toLocaleString('en-US') + (lvl >= 3 ? '\n\n🦄 *UNICORN!* Kerja bagus!' : ''),
          buttons: [
            { id: cfg.prefix[0] + 'startup iklan', text: '📣 Pasang Iklan ($100)' },
            { id: cfg.prefix[0] + 'startup fitur', text: '🚀 Rilis Fitur' },
            { id: cfg.prefix[0] + 'startup pitching', text: '💼 Pitching VC' },
          ]
        }, m.raw);
      }
    },
    {
      name: 'band', desc: '🎸 Bentuk band, latihan, dan manggung!', usage: 'band / band buat NamaBand / band rekrut vokalis / band manggung',
      alias: ['grupband', 'bermusik'], category: 'game',
      async run({ sock, m, args, arg, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        const u = db.user(m.sender);
        const B = u.band = u.band = u.band || { nama: '', personel: [], fans: 0, skill: 1, uang: 0 };
        const PERAN = ['vokalis', 'gitaris', 'drummer', 'bassis'];
        if (sub === 'buat') {
          const nama = args.slice(1).join(' ');
          if (!nama) return m.reply('Beri nama band! Contoh: *band buat Dewa 19*');
          B.nama = nama.slice(0, 24); B.personel = []; B.fans = 0; B.skill = 1; B.uang = 0;
          db.saveNow();
          return sock.sendMessage(m.chat, { text: '🎸 *BAND DIBENTUK: ' + B.nama + '!*\n\nRekrut personel dulu:\n*band rekrut vokalis / gitaris / drummer / bassis*' }, { quoted: m.raw });
        }
        if (sub === 'rekrut') {
          const peran = (args[1] || '').toLowerCase();
          if (!PERAN.includes(peran)) return m.reply('Peran: vokalis, gitaris, drummer, bassis');
          if (!B.nama) return m.reply('Buat band dulu: *band buat <nama>*');
          if (B.personel.includes(peran)) return m.reply(peran + ' sudah bergabung!');
          if (B.personel.length >= 4) return m.reply('Band sudah lengkap!');
          B.personel.push(peran); db.saveNow();
          return sock.sendMessage(m.chat, { text: '🤟 *' + peran.toUpperCase() + ' bergabung ke ' + B.nama + '!*\n\n👥 Personel (' + B.personel.length + '/4): ' + B.personel.join(', ')} , { quoted: m.raw });
        }
        if (sub === 'latihan') {
          if (!B.nama || B.personel.length < 2) return m.reply('Butuh minimal 2 personel untuk latihan!');
          B.skill++; db.saveNow();
          return sock.sendMessage(m.chat, { text: '🎵 *Latihan selesai!* 📈\n\n🎸 Skill band: ' + B.skill + '\n_Semakin tinggi skill, semakin ramai penonton!_' }, { quoted: m.raw });
        }
        if (sub === 'manggung') {
          if (!B.nama || B.personel.length < 3) return m.reply('Butuh minimal 3 personel untuk manggung!');
          const sukses = Math.random() < 0.75;
          if (sukses) {
            const bayaran = B.skill * 40 + B.fans * 2 + Math.floor(Math.random() * 60);
            const fansBaru = 5 + Math.floor(Math.random() * 15) * B.skill;
            B.uang += bayaran; B.fans += fansBaru; db.saveNow();
            return sock.sendMessage(m.chat, { text: '🎤 *KONSER SUKSES!* 🎉\n\n💰 Bayaran: +$' + bayaran + '\n👥 Fans baru: +' + fansBaru + ' (total ' + B.fans + ')\n🎸 ' + B.nama + ' makin terkenal!' }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, { text: '😅 *Sound system error!* Konser berantakan...\n\n_Penonton kecewa. Coba latihan dulu biar skill naik!_' }, { quoted: m.raw });
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🎸 BANDKU' + (B.nama ? ' — ' + B.nama : ''),
          text: '🎸 *' + (B.nama || 'Belum punya band') + '*\n\n👥 Personel: ' + (B.personel.length ? B.personel.join(', ') : 'belum ada') + '\n🎵 Skill: ' + B.skill + '\n👥 Fans: ' + B.fans + '\n💰 Uang: $' + B.uang,
          buttons: [
            { id: cfg.prefix[0] + 'band rekrut vokalis', text: '🎤 Rekrut Vokalis' },
            { id: cfg.prefix[0] + 'band latihan', text: '🎵 Latihan' },
            { id: cfg.prefix[0] + 'band manggung', text: '🎤 Manggung!' },
          ]
        }, m.raw);
      }
    },
    {
      name: 'maskot', desc: '🎨 Ciptakan maskot unik untuk grupmu!', usage: 'maskot acak / maskot buat rubah | keren | merah | ceria',
      alias: ['maskotgrup', 'buamaskot'], category: 'fun',
      async run({ sock, m, args, arg, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        const BADAN = [['🦊', 'Rubah'], ['🐻', 'Beruang'], ['🐼', 'Panda'], ['🐸', 'Katak'], ['🦁', 'Singa'], ['🐱', 'Kucing'], ['🦉', 'Burung Hantu'], ['🐰', 'Kelinci']];
        const MATA = ['👀', '✨', '😎', '🤓', '🥰', '😴'];
        const WARNA = ['Merah', 'Biru', 'Hijau', 'Kuning', 'Ungu', 'Oranye', 'Hitam', 'Putih'];
        const SIFAT = ['Ceria', 'Keren', 'Kalem', 'Jenaka', 'Berani', 'Misterius', 'Ramah', 'Kocak'];
        const NAMA = ['Mochiko', 'Bintang', 'Kocak', 'Si Ganteng', 'Jago', 'Si Manis', 'Kapten', 'Si Petir'];
        if (sub === 'acak' || sub === 'buat') {
          let badan, mata, warna, sifat;
          if (sub === 'buat' && arg.includes('|')) {
            const parts = arg.split('|').map(x => x.trim().toLowerCase());
            badan = BADAN.find(b => b[1].toLowerCase() === (parts[1] || '').toLowerCase()) || BADAN[Math.floor(Math.random() * BADAN.length)];
            mata = MATA[Math.floor(Math.random() * MATA.length)];
            warna = WARNA.find(w => w.toLowerCase() === (parts[2] || '').toLowerCase()) || WARNA[Math.floor(Math.random() * WARNA.length)];
            sifat = SIFAT.find(s => s.toLowerCase() === (parts[3] || '').toLowerCase()) || SIFAT[Math.floor(Math.random() * SIFAT.length)];
          } else {
            badan = BADAN[Math.floor(Math.random() * BADAN.length)];
            mata = MATA[Math.floor(Math.random() * MATA.length)];
            warna = WARNA[Math.floor(Math.random() * WARNA.length)];
            sifat = SIFAT[Math.floor(Math.random() * SIFAT.length)];
          }
          const namaMaskot = NAMA[Math.floor(Math.random() * NAMA.length)];
          return sock.sendMessage(m.chat, { text: '🎨 *MASKOT BARU!*\n\n' + badan[0] + ' ' + mata + '\n\n📛 Nama: *' + namaMaskot + '*\n🐾 Jenis: ' + badan[1] + '\n🎨 Warna: ' + warna + '\n💫 Sifat: ' + sifat + '\n\n_Pakai sebagai maskot grup! Logo bisa digambar sendiri~ ✨_' }, { quoted: m.raw });
        }
        return m.reply('🎨 *MASKOT GENERATOR*\n\n*maskot acak* — maskot random\n*maskot buat <badan> | <warna> | <sifat>*\nContoh: *maskot buat rubah | merah | ceria*\n\nBadan: ' + BADAN.map(b => b[1]).join(', '));
      }
    },
    {
      name: 'kembangapi', desc: '🎆 Pesta kembang api — luncurkan & dedikasikan!', usage: 'kembangapi / kembangapi untuk @user | selamat!',
      alias: ['pestaapi', 'fireworks'], category: 'fun',
      async run({ sock, m, args, arg, mentions, db, cfg }) {
        const ART = [
          '    ✨\n   ✨🎆✨\n  ✨✨✨✨✨\n   ✨🎆✨\n    ✨',
          '  🎇\n ✨🌟✨\n✨🌟🎆🌟✨\n ✨🌟✨\n  🎇',
          '   🎆\n  ✨✨✨\n ✨🔥🎆🔥✨\n  ✨✨✨\n   🎆',
          ' ✨\n✨✨✨\n ✨🎉✨\n✨✨✨\n ✨',
          '  🌟\n ✨🎆✨\n✨🌟🌟🌟✨\n ✨🎆✨\n  🌟',
          '   🎇\n  ✨✨✨\n ✨🔥🌟🔥✨\n✨✨✨✨✨\n   🎇',
        ];
        const BENTUK = ['Bintang', 'Naga', 'Bunga Sakura', 'Hati', 'Garuda', 'Pelangi', 'Kupu-Kupu', 'Api Unggun'];
        const art = ART[Math.floor(Math.random() * ART.length)];
        const bentuk = BENTUK[Math.floor(Math.random() * BENTUK.length)];
        const ment = (mentions || [])[0];
        let pesan = args.length ? String(arg).replace(/untuk\s+@\S+\s*\|?/i, '').trim() : '';
        if (ment) {
          const nama = '@' + String(ment).split('@')[0];
          return sock.sendMessage(m.chat, { text: '🎆 *PESTA KEMBANG API* 🎆\n\n' + art + '\n\n🎆 Kembang api berbentuk *' + bentuk + '*!\n💌 *Untuk ' + nama + '*: ' + (pesan || 'Selamat! Semoga bahagia selalu! ✨'), mentions: [ment] }, { quoted: m.raw });
        }
        return sock.sendMessage(m.chat, { text: '🎆 *PESTA KEMBANG API* 🎆\n\n' + art + '\n\n🎆 Kembang api berbentuk *' + bentuk + '*!\n' + (pesan ? '💌 ' + pesan : '\n_Dedikasikan: *kembangapi untuk @user | pesan*_') }, { quoted: m.raw });
      }
    },
    {
      name: 'sirkus', desc: '🎪 Sirkus malam — pilih pertunjukan, kumpulkan tepuk tangan!', usage: 'sirkus / sirkus badut|singa|akrobat|api',
      alias: ['pertunjukansirkus', 'sirkusmalam'], category: 'game',
      async run({ sock, m, args, db, cfg }) {
        const sub = (args[0] || '').toLowerCase();
        const AKSI = {
          badut: ['🤡 Badut Penghibur', 'risiko rendah', 15],
          singa: ['🦁 Penjinak Singa', 'risiko tinggi', 45],
          akrobat: ['🤸 Akrobat Udara', 'risiko sedang', 30],
          api: ['🔥 Pemadam Api', 'risiko sangat tinggi', 60],
        };
        let st = sirkusState.get(m.chat);
        if (!st || sub === 'baru') {
          st = { tepuk: 0, aksi: 0 };
          sirkusState.set(m.chat, st);
        }
        if (AKSI[sub]) {
          const a = AKSI[sub];
          st.aksi++;
          const roll = Math.random() * 100;
          const sukses = roll > 35;
          const besar = roll > 85;
          let teks;
          if (besar) {
            const bonus = a[2] * 3;
            st.tepuk += bonus;
            teks = '🌟 *PERTUNJUKAN LUAR BIASA!!* ' + a[0] + '\n👏 Tepuk tangan meriah! +' + bonus + ' tepuk';
          } else if (sukses) {
            st.tepuk += a[2];
            teks = '👏 *Sukses!* ' + a[0] + '\nPenonton bertepuk tangan! +' + a[2] + ' tepuk';
          } else {
            teks = '😱 *GAGAL!* ' + a[0] + ' berantakan!\n_Penonton kaget..._';
          }
          if (st.aksi >= 4) {
            const hadiah = Math.round(st.tepuk / 2);
            if (hadiah > 0) { db.user(m.sender).money += hadiah; db.saveNow(); }
            sirkusState.delete(m.chat);
            return sock.sendMessage(m.chat, { text: teks + '\n\n🎪 *PERTUNJUKAN SELESAI!*\n👏 Total tepuk tangan: ' + st.tepuk + '\n💰 +$' + hadiah + '\n\nKetik *' + cfg.prefix[0] + 'sirkus baru* untuk show berikutnya!' }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, { text: teks + '\n\n🎪 Pertunjukan ' + st.aksi + '/4 | 👏 Tepuk: ' + st.tepuk + '\n\nPilih aksi berikutnya: *badut / singa / akrobat / api*' }, { quoted: m.raw });
        }
        return sock.sendMessage(m.chat, { text: '🎪 *SIRKUS MALAM* 🎪\n\nPilih pertunjukanmu (4 aksi per show):\n\n' + Object.entries(AKSI).map(([k, a]) => '• *' + k + '* — ' + a[0] + ' (' + a[1] + ', +' + a[2] + ' tepuk)').join('\n') + '\n\n_Tepuk tangan ditukar jadi uang di akhir show!_' }, { quoted: m.raw });
      }
    },
  ]
};
