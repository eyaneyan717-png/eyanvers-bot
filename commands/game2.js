'use strict';
/* ================= GAME BARU: CHESS, LUDO, ULAR TANGGA, UNO ================= */
const cfg = require('../config');
const games2 = require('../lib/games2');

module.exports = {
  category: 'game',
  commands: {
    chess: {
      name: 'chess', desc: '♟️ Catur aturan normal + analisis Eyan Engine', usage: 'chess @user / chess e2e4 / chess O-O / chess analisis',
      alias: ['catur'],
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
      name: 'ludo', desc: '🎲 Ludo multiplayer + power-up', usage: 'ludo @user [@user2] / ludo roll / ludo move 1',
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
      name: 'ut', desc: '🐍🪜 Ular Tangga + power-up', usage: 'ut @user [@user2] / ut roll / ut pow rocket',
      alias: ['ular', 'ulartangga', 'snakes'],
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
      name: 'uno', desc: '🃏 UNO (klasik / flip / no mercy)', usage: 'uno start [flip|nomercy] / uno play r5 / uno draw',
      async run({ sock, m, args, arg }) {
        const s = games2.uno.get(m.chat);
        const sub = (args[0] || '').toLowerCase();

        if (s && s.started && !s.done) {
          if (sub === 'play' || sub === 'main') return s.play(m.sender, args.slice(1));
          if (sub === 'draw' || sub === 'ambil') return s.draw(m.sender);
          if (sub === 'pass' || sub === 'lewati') return s.pass(m.sender);
          if (sub === 'hand' || sub === 'kartu') return s.hand(m.sender);
          if (sub === 'warna' || sub === 'color') return s.warna(m.sender, args[1]);
          if (sub === 'status' || sub === 'meja') return s.send({ text: s.turnText() }, [s.current.jid]);
          if (sub === 'leave') {
            s.players = s.players.filter(p => p.jid !== m.sender);
            return m.reply('👋 Kamu keluar dari game UNO.');
          }
          return m.reply(games2.unoHelp(s.mode));
        }

        if (sub === 'start') {
          // lobby sudah ada & belum mulai -> jangan buat ulang (pemain lain hilang!)
          if (s && !s.started) {
            return m.reply(`🃏 *LOBBY UNO SUDAH DIBUKA* (${s.players.length} pemain)\n\n` +
              `Gabung: *uno join*\nMulai: *uno mulai*\nBatal: *stopgame*`);
          }
          const mode = /flip/i.test(arg) ? 'flip' : /no ?mercy|nomercy|mercy/i.test(arg) ? 'nomercy' : 'classic';
          const g = games2.uno.start(m.chat, mode, sock);
          g.join(m.sender, m.pushName || 'Pemain 1');
          return sock.sendMessage(m.chat, {
            text: `🃏 *UNO ${mode.toUpperCase()} — LOBBY* 🃏\n\n👤 ${m.pushName || 'Host'} (host)\n\nGabung: *uno join*\nMulai: *uno mulai* (min 2, maks 6)\nBatal: *stopgame*\n\n📖 *uno help* untuk aturan`,
            mentions: [m.sender]
          }, { quoted: m.raw });
        }
        if (sub === 'join' || sub === 'gabung') {
          if (!s || s.started) return m.reply('Tidak ada lobby UNO yang dibuka! *uno start*');
          const err = s.join(m.sender, m.pushName || 'Pemain');
          if (err) return m.reply(err);
          return sock.sendMessage(m.chat, {
            text: `✅ @${m.sender.split('@')[0]} gabung! (${s.players.length} pemain)\nMulai: *uno mulai*`,
            mentions: [m.sender]
          }, { quoted: m.raw });
        }
        if (sub === 'mulai' || sub === 'go') {
          if (!s || s.started) return m.reply('Tidak ada lobby UNO!');
          if (s.players.length < 2) return m.reply('Minimal 2 pemain!');
          return s.begin();
        }
        if (sub === 'help' || sub === 'aturan') return m.reply(games2.unoHelp('all'));
        return m.reply(`🃏 *UNO ${cfg.botName}*\n\n` +
          `▶️ *uno start* — UNO klasik\n` +
          `🔄 *uno start flip* — UNO FLIP (sisi terang/gelap)\n` +
          `😈 *uno start nomercy* — UNO NO MERCY (stacking + eliminasi)\n\n` +
          `Gabung: *uno join* | Mulai: *uno mulai* | Aturan: *uno help*`);
      }
    },

    unohelp: {
      name: 'unohelp', desc: 'Aturan lengkap semua variasi UNO', usage: 'unohelp',
      hidden: true,
      async run({ m }) {
        await m.reply(games2.unoHelp('all'));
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
