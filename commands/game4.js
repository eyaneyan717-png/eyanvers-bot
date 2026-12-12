'use strict';
/* ============================================================
   🧩 EYANVERS GAME BARU — Wordle, Sambung Kata, 2048, Refleks
   Semua state disimpan di database (aman antar restart).
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');
const db = require('../lib/database');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

/* ============ WORDLE ============ */
const KATA5 = ['RUMAH', 'PINTU', 'KELAS', 'SAYUR', 'JAMUR', 'GARIS', 'BENIH', 'BULAN', 'KURSI', 'LAMPU', 'GAJAH', 'MACAN', 'SEMUT', 'LALAT', 'TEMPE', 'BAKSO', 'GARAM', 'MELON', 'GELAP', 'BENAR', 'SALAH', 'CEPAT', 'PAGI?', 'SENJA'].filter(k => k.length === 5 && /^[A-Z]+$/.test(k));

function wordleFeedback(tebakan, kata) {
  const res = [];
  const sisa = kata.split('');
  for (let i = 0; i < 5; i++) {
    if (tebakan[i] === kata[i]) { res.push('🟩'); sisa[sisa.indexOf(tebakan[i])] = null; }
    else res.push(null);
  }
  for (let i = 0; i < 5; i++) {
    if (res[i] === null) {
      const j = sisa.indexOf(tebakan[i]);
      if (j >= 0) { res[i] = '🟨'; sisa[j] = null; } else res[i] = '⬛';
    }
  }
  return res.join('');
}

/* ============ 2048 ============ */
function g2048New() {
  const g = Array.from({ length: 4 }, () => Array(4).fill(0));
  for (let n = 0; n < 2; n++) { const [r, c] = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)]; g[r][c] = Math.random() < 0.9 ? 2 : 4; }
  return { g, score: 0, over: false, win: false };
}
function g2048Slide(row) {
  const a = row.filter(x => x);
  for (let i = 0; i < a.length - 1; i++) {
    if (a[i] === a[i + 1]) { a[i] *= 2; a.splice(i + 1, 1); }
  }
  while (a.length < 4) a.push(0);
  return a;
}
function g2048Move(S, dir) {
  const before = JSON.stringify(S.g);
  let moved = false;
  const rot = (g, n) => {
    let o = g.map(r => [...r]);
    for (let k = 0; k < n; k++) {
      const t = Array.from({ length: 4 }, (_, i) => Array.from({ length: 4 }, (_, j) => o[3 - j][i]));
      o = t;
    }
    return o;
  };
  const nRot = { left: 0, up: 1, right: 2, down: 3 }[dir];
  let g = rot(S.g, nRot).map(r => g2048Slide(r));
  let sc = 0;
  g = g.map(r => r.map((v, i) => { return v; }));
  // hitung skor dari merge: bandingkan total sebelum/sesudah slide kasar
  const totalBefore = S.g.flat().reduce((a, b) => a + b, 0);
  g = rot(g, (4 - nRot) % 4);
  const totalAfter = g.flat().reduce((a, b) => a + b, 0);
  // tambah tile bila bergerak
  if (JSON.stringify(g) !== before) {
    const kosong = [];
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) if (!g[r][c]) kosong.push([r, c]);
    if (kosong.length) {
      const [r, c] = pick(kosong);
      g[r][c] = Math.random() < 0.9 ? 2 : 4;
    }
    S.g = g;
    S.score += Math.max(0, totalAfter - totalBefore);
    moved = true;
    if (g.flat().includes(2048)) S.win = true;
    if (!g.flat().includes(0) && !g2048CanMove(g)) S.over = true;
  }
  return moved;
}
function g2048CanMove(g) {
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
    if (!g[r][c]) return true;
    if (c < 3 && g[r][c] === g[r][c + 1]) return true;
    if (r < 3 && g[r][c] === g[r + 1][c]) return true;
  }
  return false;
}
function g2048Render(S) {
  const angka = S.g.map(r => r.map(v => v ? String(v).padStart(4) : ' ···').join(' │')).join('\n──────┼───────┼───────┼──────\n');
  return `*Skor: ${S.score}*\n\`\`\`\n${angka}\n\`\`\``;
}

const commands = {
    wordle: {
      name: 'wordle', desc: '🟩 Wordle — tebak kata 5 huruf dalam 6 percobaan!', usage: 'wordle / wordle <kata5>',
      alias: ['wordleindo', 'kata5'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.wordleSesi = d.wordleSesi || {};
        const kata = (args[0] || '').toUpperCase();
        let S = d.wordleSesi[m.chat];
        if (!kata || kata === 'BARU') {
          S = { kata: pick(KATA5), tries: [], done: false };
          d.wordleSesi[m.chat] = S;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🟩 WORDLE INDONESIA',
            text: `Tebak kata *5 huruf* dalam 6 percobaan!\n\n🟩 = huruf benar di posisi benar\n🟨 = huruf ada tapi posisi salah\n⬛ = huruf tidak ada\n\nKetik: *${cfg.prefix[0]}wordle <kata>*\nContoh: *${cfg.prefix[0]}wordle RUMAH*`,
            buttons: [
              { id: `${cfg.prefix[0]}wordle baru`, text: '🔄 Main Baru' },
              { id: `${cfg.prefix[0]}wordle hint`, text: '💡 Petunjuk' }
            ]
          }, m.raw);
        }
        if (!S || S.done) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🟩 WORDLE',
            text: 'Tidak ada permainan berjalan. Mulai yang baru!',
            buttons: [{ id: `${cfg.prefix[0]}wordle baru`, text: '▶️ Mulai Main' }]
          }, m.raw);
        }
        if (kata === 'HINT') {
          return m.reply(`💡 Petunjuk: kata dimulai dengan huruf *${S.kata[0]}* dan berjumlah 5 huruf.`);
        }
        if (!/^[A-Z]{5}$/.test(kata)) return m.reply('Kata harus 5 huruf (A-Z)!\nContoh: *' + cfg.prefix[0] + 'wordle RUMAH*');
        S.tries.push(kata);
        const rows = S.tries.map(t => `${wordleFeedback(t, S.kata)} ${t}`).join('\n');
        if (kata === S.kata) {
          S.done = true;
          const u = database.user(m.sender);
          const bonus = Math.max(50, 250 - (S.tries.length - 1) * 40);
          u.money += bonus;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🟩 BENAR! +$${bonus}`,
            text: `${rows}\n\n🎉 Kata hari ini: *${S.kata}*\nTebakan: *${S.tries.length}/6*\n💵 Bonus: $${bonus}`,
            buttons: [
              { id: `${cfg.prefix[0]}wordle baru`, text: '🔄 Main Lagi' },
              { id: `${cfg.prefix[0]}2048`, text: '🔢 2048' }
            ]
          }, m.raw);
        }
        if (S.tries.length >= 6) {
          S.done = true;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `⬛ KALAH! Kata: ${S.kata}`,
            text: `${rows}\n\nYah, kesempatan habis! Kata yang benar: *${S.kata}*`,
            buttons: [{ id: `${cfg.prefix[0]}wordle baru`, text: '🔄 Coba Lagi' }]
          }, m.raw);
        }
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: `🟩 WORDLE (${S.tries.length}/6)`,
          text: rows,
          buttons: [
            { id: `${cfg.prefix[0]}wordle hint`, text: '💡 Petunjuk' },
            { id: `${cfg.prefix[0]}wordle baru`, text: '🔄 Baru' }
          ]
        }, m.raw);
      }
    },

    sambungkata: {
      name: 'sambungkata', desc: '🔗 Sambung Kata — multiplayer! Kata harus mulai dari huruf terakhir!', usage: 'sambungkata mulai|gabung|<kata>|selesai',
      alias: ['katasambung', 'chainkata'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.skSesi = d.skSesi || {};
        let S = d.skSesi[m.chat];
        const sub = (args[0] || '').toLowerCase();
        const nama = m.pushName || m.sender.split('@')[0];
        const batal = () => { delete d.skSesi[m.chat]; database.save(); };
        if (sub === 'selesai') { batal(); return m.reply('🏁 Permainan Sambung Kata dihentikan.'); }
        if (sub === 'gabung') {
          if (!S) return m.reply('Belum ada permainan. Ketik *sambungkata mulai* dulu!');
          if (S.mulai) return m.reply('Permainan sudah dimulai!');
          if (S.peserta.some(p => p.id === m.sender)) return m.reply('Kamu sudah gabung!');
          if (S.peserta.length >= 6) return m.reply('Penuh! Maksimal 6 pemain.');
          S.peserta.push({ id: m.sender, nama });
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🔗 SAMBUNG KATA (${S.peserta.length}/6)`,
            text: `Pemain:\n${S.peserta.map((p, i) => `${i + 1}. ${p.nama}`).join('\n')}\n\nKetik *sambungkata mulai* bila siap!`,
            buttons: [
              { id: `${cfg.prefix[0]}sambungkata gabung`, text: '➕ Gabung' },
              { id: `${cfg.prefix[0]}sambungkata mulai`, text: '▶️ Mulai!' },
              { id: `${cfg.prefix[0]}sambungkata selesai`, text: '🛑 Batal' }
            ]
          }, m.raw);
        }
        if (sub === 'mulai') {
          if (S && S.mulai) return m.reply('Sudah dimulai! Lanjutkan dengan *sambungkata <kata>*');
          if (!S) {
            S = { peserta: [{ id: m.sender, nama }], mulai: false, giliran: 0, terakhir: '', dipakai: [], poin: {} };
            d.skSesi[m.chat] = S;
          }
          if (S.peserta.length < 2) {
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: '🔗 SAMBUNG KATA',
              text: `Pemain baru: *${nama}*\n\nTunggu minimal 2 pemain, lalu tap Mulai!`,
              buttons: [
                { id: `${cfg.prefix[0]}sambungkata gabung`, text: '➕ Gabung' },
                { id: `${cfg.prefix[0]}sambungkata mulai`, text: '▶️ Mulai!' }
              ]
            }, m.raw);
          }
          S.mulai = true;
          S.giliran = 0;
          S.terakhir = '';
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: '🔗 SAMBUNG KATA DIMULAI!',
            text: `Pemain: ${S.peserta.map(p => p.nama).join(', ')}\n\n🎯 Giliran *${S.peserta[0].nama}* — kirim kata pertama (min 3 huruf)!\nKetik: *${cfg.prefix[0]}sambungkata <kata>*\n\nAturan: kata berikutnya harus diawali huruf terakhir kata sebelumnya!`,
            mentions: [S.peserta[0].id]
          }, m.raw);
        }
        if (!S || !S.mulai) {
          return panel.sendInteractive(sock, m.chat, {
            title: '🔗 SAMBUNG KATA',
            text: `Permainan kata multiplayer!\n\n1️⃣ *sambungkata mulai* — buka room\n2️⃣ Teman tap *Gabung*\n3️⃣ Kirim kata bergiliran dari huruf terakhir!\n\n+ $10 per kata valid! 💰`,
            buttons: [
              { id: `${cfg.prefix[0]}sambungkata mulai`, text: '▶️ Mulai Room' },
              { id: `${cfg.prefix[0]}sambungkata gabung`, text: '➕ Gabung' }
            ]
          }, m.raw);
        }
        const kata = (args[0] || '').toUpperCase();
        if (!/^[A-Z]{3,}$/.test(kata)) return m.reply('Kirim kata minimal 3 huruf!\nKetik: *' + cfg.prefix[0] + 'sambungkata <kata>*');
        const gilir = S.peserta[S.giliran];
        if (gilir.id !== m.sender) return m.reply(`⏳ Belum giliranmu! Sekarang giliran *${gilir.nama}*.`);
        if (S.dipakai.includes(kata)) return m.reply(`❌ Kata *${kata}* sudah dipakai!`);
        if (S.terakhir && kata[0] !== S.terakhir) return m.reply(`❌ Kata harus diawali huruf *${S.terakhir}* (huruf terakhir kata sebelumnya)!`);
        S.dipakai.push(kata);
        S.terakhir = kata[kata.length - 1];
        S.poin[m.sender] = (S.poin[m.sender] || 0) + 10;
        const u = database.user(m.sender);
        u.money += 10;
        S.giliran = (S.giliran + 1) % S.peserta.length;
        database.save();
        const berikut = S.peserta[S.giliran];
        return panel.sendInteractive(sock, m.chat, {
          title: `🔗 ${kata} ✅ +$10`,
          text: `Kata terpakai: ${S.dipakai.join(' → ')}\n\n🎯 Huruf berikutnya: *${S.terakhir}*\n⏭️ Giliran: *${berikut.nama}*\n\n💰 Poin: ${S.peserta.map(p => `${p.nama}: ${S.poin[p.id] || 0}`).join(' | ')}`,
          buttons: [{ id: `${cfg.prefix[0]}sambungkata selesai`, text: '🏁 Selesai' }],
          mentions: [berikut.id]
        }, m.raw);
      }
    },

    '2048': {
      name: '2048', desc: '🔢 2048 — geser & gabungkan angka lewat TAP!', usage: '2048 / 2048 up|down|left|right / 2048 baru',
      alias: ['g2048', 'puzzle2048'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.g2048 = d.g2048 || {};
        const sub = (args[0] || '').toLowerCase();
        let S = d.g2048[m.chat];
        if (sub === 'baru' || !S) {
          S = g2048New();
          d.g2048[m.chat] = S;
          database.save();
        } else if (['up', 'down', 'left', 'right'].includes(sub)) {
          if (S.over) return m.reply('Permainan sudah berakhir! Ketik *2048 baru*');
          g2048Move(S, sub);
          database.save();
          if (S.win) {
            const u = database.user(m.sender);
            u.money += 500;
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: '🎉 2048 TERCAPAI! +$500',
              text: g2048Render(S),
              buttons: [
                { id: `${cfg.prefix[0]}2048 baru`, text: '🔄 Main Lagi' },
                { id: `${cfg.prefix[0]}wordle`, text: '🟩 Wordle' }
              ]
            }, m.raw);
          }
          if (S.over) {
            return panel.sendInteractive(sock, m.chat, {
              title: `🔢 2048 — SKOR AKHIR ${S.score}`,
              text: g2048Render(S) + '\n\nTidak ada langkah tersisa! 😵',
              buttons: [{ id: `${cfg.prefix[0]}2048 baru`, text: '🔄 Main Lagi' }]
            }, m.raw);
          }
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🔢 2048 (Skor: ${S.score})`,
          text: g2048Render(S) + '\n\n_Geser angka, gabungkan yang sama!_',
          buttons: [
            { id: `${cfg.prefix[0]}2048 up`, text: '⬆️ Atas' },
            { id: `${cfg.prefix[0]}2048 left`, text: '⬅️ Kiri' },
            { id: `${cfg.prefix[0]}2048 right`, text: '➡️ Kanan' },
            { id: `${cfg.prefix[0]}2048 down`, text: '⬇️ Bawah' },
            { id: `${cfg.prefix[0]}2048 baru`, text: '🔄 Baru' }
          ]
        }, m.raw);
      }
    },

    refleks: {
      name: 'refleks', desc: '⚡ Uji Refleks — tap tombol secepat mungkin!', usage: 'refleks / refleks tap',
      alias: ['ujirefleks', 'reflek'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.refleksSesi = d.refleksSesi || {};
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'tap') {
          const mulai = d.refleksSesi[m.chat];
          if (!mulai) return m.reply('Belum ada tes! Ketik *refleks* dulu lalu tap tombolnya!');
          const ms = Date.now() - mulai;
          delete d.refleksSesi[m.chat];
          const rating = ms < 300 ? '⚡ SUPER CEPAT!' : ms < 600 ? '🏃 CEPAT!' : ms < 1000 ? '🐢 SEDANG' : '🐌 LAMBAT';
          const u = database.user(m.sender);
          if (!u.refleksTercepat || ms < u.refleksTercepat) u.refleksTercepat = ms;
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `⚡ REFLEKSMU: ${ms}ms`,
            text: `Hasil: *${ms} ms* — ${rating}\n🏅 Rekor tercepatmu: *${u.refleksTercepat} ms*`,
            buttons: [
              { id: `${cfg.prefix[0]}refleks`, text: '🔄 Tes Lagi' },
              { id: `${cfg.prefix[0]}2048`, text: '🔢 2048' }
            ]
          }, m.raw);
        }
        d.refleksSesi[m.chat] = Date.now();
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: '⚡ TES REFLEKS',
          text: 'Bersiap... begitu kamu siap, *TAP TOMBOL di bawah secepat mungkin!* 🏁\n\n_(Waktu mulai sekarang — makin cepat makin bagus!)_',
          buttons: [
            { id: `${cfg.prefix[0]}refleks tap`, text: '🔴 TAP SEKARANG!' },
            { id: `${cfg.prefix[0]}refleks tap`, text: '🔴 TAP JUGA!' }
          ]
        }, m.raw);
      }
    }
};

module.exports = { category: '🌟 Fitur Spesial', commands };
