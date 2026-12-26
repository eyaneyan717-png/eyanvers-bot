'use strict';
/* ================= GAME BARU: CHESS, LUDO, ULAR TANGGA, UNO ================= */
const cfg = require('../config');
const games2 = require('../lib/games2');

module.exports = {
  category: 'game',
  commands: {
    chess: {
      name: 'chess', desc: '♟️ Catur aturan normal + analisis Eyan Engine', usage: 'chess @user / chess e2e4 / chess O-O / chess analisis',
      /* alias 'catur' DILEPAS (putaran 45): nama itu sekarang dipakai perintah
         baru commands/catur.js yang memakai papan HTML mini. */
      alias: [],
      async run({ sock, m, args, arg }) {
        const s = games2.chess.get(m.chat);
        const sub = (args[0] || '').toLowerCase();

        if (s && !s.done) {
          if (s.players.includes(m.sender)) {
            if (sub === 'resign' || sub === 'menyerah') return s.resign(m.sender);
            if (sub === 'draw' || sub === 'remis') return s.offerDraw(m.sender);
            if (sub === 'analisis' || sub === 'analysis') return m.reply('📊 Analisis akan otomatis dikirim saat game selesai!');
            if (sub === 'status' || sub === 'papan') return s.status();
            if (sub === 'help' || sub === 'aturan') return m.reply(games2.chessHelp());
            return s.move(m.sender, args.join(' '));
          }
          return m.reply('Game catur sedang berjalan di chat ini! Tunggu selesai atau *stopgame*.');
        }

        if (sub === 'help' || sub === 'aturan') return m.reply(games2.chessHelp());
        if (sub === 'analisis' || sub === 'analysis') {
          return m.reply('📊 Belum ada game yang bisa dianalisis.\nMain dulu: *chess @user* — analisis Eyan Engine otomatis dikirim di akhir game!');
        }
        const opponent = (m.mentions || [])[0] || (m.quoted && m.quoted.sender);
        if (!opponent || opponent === m.sender) return m.reply(`♟️ *CHESS — ATURAN NORMAL*\n\nTantang teman: *chess @user*\nAturan: *chess help*\n\n🎲 *chess e2e4* • Rokade: *chess O-O* • Promosi: *chess e7e8q*\n📊 Di akhir game: otomatis dapat *analisis Eyan Engine*!`);
        const g = games2.chess.start(m.chat, m.sender, opponent, m.pushName || 'Putih', 'Hitam', sock);
        await sock.sendMessage(m.chat, {
          text: `♟️ *CHESS DIMULAI — ATURAN NORMAL!*\n⚪ Putih: @${m.sender.split('@')[0]}\n⚫ Hitam: @${opponent.split('@')[0]}\n\n🎮 *Main TAP-TAP di panel bawah!*\n📋 Pilih Bidak → pilih tujuan → selesai!\n(atau ketik *chess e2e4*)\n\n🔬 Akhir game = analisis Eyan Engine otomatis!`,
          mentions: [m.sender, opponent]
        }, { quoted: m.raw });
        await g.openPanel();
      }
    },

    ludo: {
      /* Nama `ludo` DILEPAS (putaran 46): perintah ludo baru memakai nama itu
         dan dimainkan sebagai papan HTML mini. Kode lama tetap di repo. */
      name: 'ludolama', alias: [],
      desc: '🎲 Ludo multiplayer + power-up (versi lama, dipensiunkan)', usage: 'ludolama @user [@user2]',
      async run({ sock, m, args }) {
        const s = games2.ludo.get(m.chat);
        const sub = (args[0] || '').toLowerCase();

        if (s && !s.done) {
          if (s.players.some(p => p.jid === m.sender) || s.current.jid === m.sender) {
            if (sub === 'roll' || sub === 'dadu') return s.roll(m.sender);
            if (sub === 'move' || sub === 'jalan') return s.doMove(m.sender, args[1]);
            if (sub === 'pow' || sub === 'power') return s.power(m.sender, args[1], args.slice(2));
            if (sub === 'status' || sub === 'papan') return s.send({ text: s.statusText() }, [s.current.jid]);
            return m.reply(`🎲 *LUDO*\n*roll* — lempar dadu\n*move <1-4>* — gerakkan pion\n*pow <nama>* — pakai power-up\n*status* — lihat papan`);
          }
          return m.reply('Game ludo sedang berjalan! Tunggu atau *stopgame*.');
        }

        const mentions = (m.mentions || []).concat(m.quoted ? [m.quoted.sender] : []);
        const players = [m.sender, ...mentions.filter(j => j !== m.sender)].slice(0, 4);
        if (players.length < 2) return m.reply(`🎲 *LUDO + POWER-UP*\n\nMulai: *ludo @user1 @user2* (2-4 pemain)\n\n🔥 Power-up:\n🔥 turbo — maju +6\n🛡️ shield — kebal 3 giliran\n💣 bomb — hancurkan pion lawan\n🎲 lucky — dadu ulang`);
        const g = games2.ludo.start(m.chat, players, sock);
        await sock.sendMessage(m.chat, {
          text: `🎲 *LUDO DIMULAI!* 🎲\n` + g.state.map((p, i) => `${p.color.emoji} ${p.name} @${p.jid.split('@')[0]}`).join('\n') +
            `\n\n🎮 *Main TAP-TAP di panel bawah!*\n🎲 Lempar Dadu → 📋 Pilih Pion → ⚙️ Power-up!`,
          mentions: players
        }, { quoted: m.raw });
        await g.openPanel();
      }
    },

    ut: {
      /* Nama `ut`/`ular` DILEPAS (putaran 46) — ular tangga sekarang punya
         papan HTML mini sendiri di commands/arcade.js. Kode lama tetap ada. */
      name: 'utlama', alias: [],
      desc: '🐍🪜 Ular Tangga + power-up (versi lama, dipensiunkan)', usage: 'utlama @user [@user2]',
      async run({ sock, m, args }) {
        const s = games2.ut.get(m.chat);
        const sub = (args[0] || '').toLowerCase();

        if (s && !s.done) {
          if (s.players.some(p => p.jid === m.sender)) {
            if (sub === 'roll' || sub === 'dadu') return s.roll(m.sender);
            if (sub === 'pow' || sub === 'power') return s.power(m.sender, args[1]);
            if (sub === 'status' || sub === 'papan') return s.send({ text: s.statusText() }, [s.current.jid]);
            return m.reply(`🐍🪜 *ULAR TANGGA*\n*roll* — lempar dadu\n*pow <nama>* — power-up\n*status* — papan`);
          }
          return m.reply('Game ular tangga sedang berjalan!');
        }

        const mentions = (m.mentions || []).concat(m.quoted ? [m.quoted.sender] : []);
        const players = [m.sender, ...mentions.filter(j => j !== m.sender)].slice(0, 4);
        if (players.length < 2) return m.reply(`🐍🪜 *ULAR TANGGA + POWER-UP*\n\nMulai: *ut @user1 @user2* (2-4 pemain)\n\n🚀 rocket — +15\n🪜 tangga mini — +10\n🛡️ anti-snake — kebal ular sekali\n🎲 reroll — dadu ulang`);
        const g = games2.ut.start(m.chat, players, sock);
        await sock.sendMessage(m.chat, {
          text: `🐍🪜 *ULAR TANGGA DIMULAI!* 🐍🪜\n` + players.map((j, i) => `${['🔴', '🟡', '🟢', '🔵'][i]} @${j.split('@')[0]}`).join('\n') +
            `\n\n🎮 *Main TAP-TAP di panel bawah!*\n🎲 Lempar Dadu → 🚀 Power-up seru!`,
          mentions: players
        }, { quoted: m.raw });
        await g.openPanel();
      }
    },

    uno: {
      name: 'uno', desc: '🃏 UNO — lawan bot atau multiplayer (klasik/flip/no mercy)',
      usage: 'uno start bot | uno start | uno join | uno mulai | uno play 3 | uno draw',
      async run({ sock, m, args, arg }) {
        const s = games2.uno.get(m.chat);
        const sub = (args[0] || '').toLowerCase();
        const aktif = s && s.started && !s.done;
        /* Di chat pribadi (DM) tidak ada orang lain yang bisa *uno join*, jadi
           lobby akan menggantung selamanya dan kartu tidak pernah dibagi.
           Di DM kita langsung buat meja lawan bot. */
        const diDM = !m.isGroup || !/@g\.us$/i.test(String(m.chat));

        // ---------- game berjalan ----------
        if (aktif) {
          if (['play', 'main', 'buang'].includes(sub)) return s.play(m.sender, args.slice(1));
          if (['draw', 'ambil', 'tarik'].includes(sub)) return s.draw(m.sender);
          if (['pass', 'lewati', 'skip'].includes(sub)) return s.pass(m.sender);
          if (['hand', 'kartu', 'tanganku'].includes(sub)) return s.hand(m.sender);
          if (['warna', 'color', 'colour'].includes(sub)) return s.warna(m.sender, args[1]);
          if (['privasi', 'privacy', 'kartudimana'].includes(sub)) return s.setPrivasi(m.sender, args[1]);
          if (['meja', 'table', 'buangan', 'keluar'].includes(sub)) return s.kirimMeja(m.chat);
          if (['status', 'papan'].includes(sub)) return sock.sendMessage(m.chat, { text: s.turnText() });
          if (['leave', 'keluar'].includes(sub)) {
            s.players = s.players.filter(p => p.jid !== m.sender);
            if (!s.players.length) { s.batal(); games2.uno.start(m.chat, s.mode, sock, { bot: 0 }); }
            return m.reply('👋 Kamu keluar dari meja UNO.');
          }
          if (['stop', 'batal', 'selesai'].includes(sub)) {
            s.batal();
            return m.reply('🏳️ Game UNO dihentikan. mulai lagi: *uno start bot*');
          }
          return m.reply(`🃏 *Game UNO sedang berjalan.*\n\n${s.turnText()}\n\n` +
            `👉 Paling cepat: ketuk *poll tombol* di atas (kartu yang bisa dimainkan, ambil, lewati).\n` +
            `Perintah manual: *uno play <nomor>* • *uno draw* • *uno pass* • *uno hand* • *uno meja* (gambar meja)`);
        }

        /* .uno mulai / .uno go — mulai permainan dari lobby.
           BUG YANG DIPERBAIKI: dulu *mulai* ikut tertangkap cabang "buat game
           baru", jadi lobby tidak pernah benar-benar dimulai dan kartu tidak
           pernah dibagi. Sekarang *mulai* ditangani lebih dulu. */
        if (['mulai', 'go', 'gas', 'begin', 'startgame'].includes(sub)) {
          if (!s || s.started) {
            const gc = games2.uno.start(m.chat, mode, sock, { bot: 1, sulit });
            gc.join(m.sender, m.pushName || 'Kamu'); gc.tambahBot(1);
            return gc.begin();
          }
          if (s.players.length < 2) {
            if (diDM) { s.tambahBot(1); return s.begin(); }
            return m.reply('Minimal 2 pemain — atau main lawan bot: *uno start bot*');
          }
          return s.begin();
        }

        // ---------- buat game baru ----------
        const mintaBot = /\bbot\b|\bsolo\b|\bsingle\b|\blawan bot\b|vs ?bot/i.test(arg || '') || sub === 'bot' || sub === 'solo';
        const mode = /flip/i.test(arg || '') ? 'flip' : /no ?mercy|nomercy|mercy/i.test(arg || '') ? 'nomercy' : 'classic';
        const angka = (String(arg || '').match(/\b([1-3])\b/) || [])[1];
        const sulit = /pro|susah|hard/i.test(arg || '') ? 'pro' : /mudah|easy/i.test(arg || '') ? 'mudah' : 'normal';

        if (sub === 'start' || sub === 'bot' || sub === 'solo' || (!sub && !s)) {
          if (mintaBot || sub === 'bot' || sub === 'solo' || diDM) {
            if (s) s.batal();
            const g = games2.uno.start(m.chat, mode, sock, { bot: Number(angka) || 1, sulit });
            g.join(m.sender, m.pushName || 'Kamu');
            g.tambahBot(Number(angka) || 1);
            await sock.sendMessage(m.chat, {
              text: `🃏 *UNO ${mode.toUpperCase()} — LAWAN BOT* 🤖\n\n👤 ${m.pushName || 'Kamu'}\n${g.players.filter(p => p.bot).map(p => `${p.name}`).join('\n')}\n\nTingkat: *${sulit}*${diDM ? '\n📍 Di chat pribadi otomatis lawan bot. Multiplayer: main di grup.' : ''}\n\nMulai sekarang…`,
              mentions: [m.sender]
            }, { quoted: m.raw });
            return g.begin();
          }
          if (s && !s.started) {
            return m.reply(`🃏 *LOBBY UNO SUDAH DIBUKA* (${s.players.length} pemain)\n\nGabung: *uno join*\nMulai: *uno mulai*\nBatal: *stopgame*`);
          }
          const g = games2.uno.start(m.chat, mode, sock);
          g.join(m.sender, m.pushName || 'Pemain 1');
          return sock.sendMessage(m.chat, {
            text: `🃏 *UNO ${mode.toUpperCase()} — LOBBY* 🃏\n\n👤 ${m.pushName || 'Host'} (host)\n\n` +
              `Gabung: *uno join*\nMulai: *uno mulai* (min 2, maks 6)\n` +
              `Main sendirian: *uno start bot*\nBatal: *stopgame*\n\n📖 *uno help* untuk aturan`,
            mentions: [m.sender]
          }, { quoted: m.raw });
        }

        if (['join', 'gabung'].includes(sub)) {
          if (diDM) {
            /* sendirian di DM: jangan biarkan lobby kosong, langsung isi bot */
            if (!s || s.started) { const gc = games2.uno.start(m.chat, mode, sock, { bot: 1, sulit }); gc.join(m.sender, m.pushName || 'Kamu'); gc.tambahBot(1); return gc.begin(); }
            if (!s.players.some(p => p.jid === m.sender)) s.join(m.sender, m.pushName || 'Kamu');
            s.tambahBot(1);
            return s.begin();
          }
          if (!s || s.started) return m.reply('Tidak ada lobby UNO. Buat dulu: *uno start*');
          const err = s.join(m.sender, m.pushName || 'Pemain');
          if (err) return m.reply(err);
          return sock.sendMessage(m.chat, {
            text: `✅ @${String(m.sender).split('@')[0]} gabung! (${s.players.length} pemain)\nMulai: *uno mulai*`,
            mentions: [m.sender]
          }, { quoted: m.raw });
        }

        if (['help', 'aturan', 'cara'].includes(sub)) return m.reply(games2.unoHelp('all'));
        if (['status', 'meja'].includes(sub)) return m.reply(s ? s.turnText() : 'Belum ada game UNO di chat ini.');

        return m.reply(`🃏 *UNO ${cfg.botName}* 🃏\n\n` +
          `🤖 *uno start bot* — lawan 1 bot (langsung main, tanpa nunggu orang)\n` +
          `🤖 *uno start bot 2 pro* — 2 bot, tingkat pro\n` +
          `👥 *uno start* — lobby multiplayer (lalu *uno join*, *uno mulai*)\n` +
          `   ℹ️ Di chat pribadi *uno start* langsung jadi meja lawan bot.\n\n` +
          `🌸 Varian: tambahkan *flip* atau *nomercy*\n` +
          `   contoh: *uno start bot flip*\n\n` +
          `📖 Aturan: *uno help*`);
      }
    },

    cpick: {
      name: 'cpick', desc: 'Pilih bidak catur (menu interaktif)', usage: 'cpick <petak>', hidden: true,
      async run({ sock, m, args }) {
        const s = games2.chess.get(m.chat);
        if (!s || s.done) return m.reply('Tidak ada game catur berjalan!');
        if (m.sender !== s.turnJid) return m.reply('Belum giliranmu!');
        const sq = (args[0] || '').toLowerCase();
        const rows = s.targetsMenu(sq);
        if (!rows.length) return m.reply('Petak itu tidak punya langkah legal!');
        const panel = require('../lib/panel');
        await panel.sendInteractive(sock, m.chat, {
          title: `♟️ ${sq.toUpperCase()} — Pilih Tujuan`,
          text: `Ketuk langkah yang kamu mau! 👇`,
          buttons: [{ type: 'select', title: `⭐ Langkah dari ${sq}`, rows }]
        }, m.raw);
      }
    },

    cmove: {
      name: 'cmove', desc: 'Gerakkan bidak catur (dari menu)', usage: 'cmove e2e4', hidden: true,
      async run({ sock, m, args }) {
        const s = games2.chess.get(m.chat);
        if (!s || s.done) return m.reply('Tidak ada game catur berjalan!');
        await s.move(m.sender, (args[0] || ''));
      }
    },

    /* ===== GAME ARCADE (gambar + tombol) ===== */
    slash: {
      name: 'slash', desc: '⚔ Kuro Slash — tebas & parry, ULTIMATE bar, ada BEST', usage: 'slash | slash tebas | slash parry | slash stop',
      alias: ['kuroslash', 'kuro'],
      async run({ sock, m, args }) {
        const arcade = require('../lib/arcade');
        const aksi = (args[0] || '').toLowerCase();
        if (!aksi || aksi === 'mulai' || aksi === 'start') return arcade.slashMulai(sock, m);
        return arcade.slashAksi(sock, m, aksi);
      }
    },

    dash: {
      name: 'dash', desc: '⚡ Speedy Dash — boost & jump, RING/SCORE/BEST', usage: 'dash | dash boost | dash jump | dash stop',
      alias: ['speedydash', 'speedy'],
      async run({ sock, m, args }) {
        const arcade = require('../lib/arcade');
        const aksi = (args[0] || '').toLowerCase();
        if (!aksi || aksi === 'mulai' || aksi === 'start') return arcade.dashMulai(sock, m);
        return arcade.dashAksi(sock, m, aksi);
      }
    },

    tower: {
      name: 'tower', desc: '🧱 Stack Tower — tumpuk blok setinggi mungkin (PERFECT)', usage: 'tower | tower taruh | tower stop',
      alias: ['stacktower', 'stack'],
      async run({ sock, m, args }) {
        const arcade = require('../lib/arcade');
        const aksi = (args[0] || '').toLowerCase();
        if (!aksi || aksi === 'mulai' || aksi === 'start') return arcade.towerMulai(sock, m);
        return arcade.towerAksi(sock, m, aksi);
      }
    },

    /* ===== ARCADE 2 ===== */
    sonic: {
      name: 'sonic', desc: '🏃 Sonic Ring Runner — lari, lompat, spin hancurkan robot', usage: 'sonic | sonic lari/lompat/spin/stop',
      alias: ['sonicrun', 'ringrunner'],
      async run({ sock, m, args }) {
        const a = require('../lib/arcade2');
        const sub = (args[0] || '').toLowerCase();
        if (!sub || sub === 'mulai') return a.sonicMulai(sock, m);
        return a.sonicAksi(sock, m, sub);
      }
    },

    boom: {
      name: 'boom', desc: '💥 Boom — cari peti aman di grid 5x5, cash out sebelum kena bom', usage: 'boom | boom A1 | boom cash',
      alias: ['miniboom'],
      async run({ sock, m, args }) {
        const a = require('../lib/arcade2');
        const sub = (args[0] || '').toLowerCase();
        if (!sub || sub === 'mulai') return a.boomMulai(sock, m);
        return a.boomAksi(sock, m, sub);
      }
    },

    minesweeper: {
      name: 'minesweeper', desc: '💣 Minesweeper klasik — buka kotak aman, angka = jumlah ranjau sekitar', usage: 'minesweeper | minesweeper B2', 
      hidden: true,
      async run({ sock, m, args }) {
        const a = require('../lib/arcade2');
        const sub = (args[0] || '').toLowerCase();
        if (!sub || sub === 'mulai') return a.mineMulai(sock, m);
        return a.mineAksi(sock, m, sub);
      }
    },

    samurai: {
      name: 'samurai', desc: '⚔ Samurai Attack — hindari tebasan, pilih arah tepat', usage: 'samurai | samurai kiri/tengah/kanan',
      alias: ['samuraiattack'],
      async run({ sock, m, args }) {
        const a = require('../lib/arcade2');
        const sub = (args[0] || '').toLowerCase();
        if (!sub || sub === 'mulai') return a.samuraiMulai(sock, m);
        return a.samuraiAksi(sock, m, sub);
      }
    },

    hamster: {
      name: 'hamster', desc: '🐹 Hamster Run — kejar koin, lompati kandang, gali bonus', usage: 'hamster | hamster kejar/lompat/gali',
      alias: ['hamsterrun', 'hamtaro'],
      async run({ sock, m, args }) {
        const a = require('../lib/arcade2');
        const sub = (args[0] || '').toLowerCase();
        if (!sub || sub === 'mulai') return a.hamsterMulai(sock, m);
        return a.hamsterAksi(sock, m, sub);
      }
    },

    '2048arcade': {
      name: '2048arcade', desc: '🔢 2048 (versi gambar) — gabungkan angka lewat tombol, ada BEST', usage: '2048arcade | 2048arcade kiri/atas/kanan/bawah',
      alias: ['duakosong', 'game2048arcade'],
      async run({ sock, m, args }) {
        const a = require('../lib/arcade2');
        const sub = (args[0] || '').toLowerCase();
        if (!sub || sub === 'mulai') return a.duaMulai(sock, m);
        return a.duaAksi(sock, m, sub);
      }
    },

    panel: {
      name: 'panel', desc: 'Refresh panel game interaktif', usage: 'panel refresh', hidden: true,
      async run({ sock, m }) {
        const c = games2.chess.get(m.chat);
        const l = games2.ludo.get(m.chat);
        const u = games2.ut.get(m.chat);
        const g = (c && !c.done && c) || (l && !l.done && l) || (u && !u.done && u);
        if (!g) return m.reply('Tidak ada game berjalan di sini.');
        await g.sendControls();
      }
    }
  }
};
