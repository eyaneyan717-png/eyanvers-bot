'use strict';
/* ============================================================
   🎲 EYANVERS GAME 5 — 8 game strategi & puzzle klasik
   ============================================================ */
const cfg = require('../config');
const panel = require('../lib/panel');
const db = require('../lib/database');

const pick = arr => arr[Math.floor(Math.random() * arr.length)];

/* ================= GOMOKU ================= */
function gomokuNew() {
  return { g: Array.from({ length: 8 }, () => Array(8).fill(0)), done: false };
}
function gomokuRender(S) {
  const H = '  A B C D E F G H';
  const rows = S.g.map((r, i) => (i + 1) + ' ' + r.map(v => v === 1 ? '⚫' : v === 2 ? '⚪' : '➕').join(' ')).join('\n');
  return `\`\`\`\n${H}\n${rows}\n\`\`\``;
}
function gomokuCek(S, pemain) {
  const arah = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) {
    for (const [dr, dc] of arah) {
      let n = 0;
      for (let k = 0; k < 5; k++) {
        const nr = r + dr * k, nc = c + dc * k;
        if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && S.g[nr][nc] === pemain) n++;
      }
      if (n === 5) return true;
    }
  }
  return false;
}

/* ================= SUDOKU 4x4 ================= */
function sudokuNew() {
  const dasar = [[1, 2, 3, 4], [3, 4, 1, 2], [2, 1, 4, 3], [4, 3, 2, 1]];
  const solusi = dasar.map(r => [...r]);
  const p = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) solusi[r][c] = p[solusi[r][c] - 1];
  const soal = solusi.map(r => [...r]);
  const kosong = [];
  while (kosong.length < 6) {
    const r = Math.floor(Math.random() * 4), c = Math.floor(Math.random() * 4);
    if (soal[r][c] !== 0 && !kosong.some(x => x[0] === r && x[1] === c)) { soal[r][c] = 0; kosong.push([r, c]); }
  }
  return { soal, solusi, done: false };
}
function sudokuRender(S) {
  const bar = '------+-----';
  const rows = S.soal.map((r, i) => r.map(v => v || '.').join('  ') + (i === 1 ? '\n' + bar : '')).join('\n');
  return `\`\`\`\n   A B   C D\n${rows}\n\`\`\``;
}

/* ================= SAPi KAMBING ================= */
function skBaru() {
  const d = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5).slice(0, 4);
  return { secret: d.join(''), tries: [], done: false };
}
function skCek(tebak, secret) {
  let sapi = 0, kambing = 0;
  for (let i = 0; i < 4; i++) {
    if (tebak[i] === secret[i]) sapi++;
    else if (secret.includes(tebak[i])) kambing++;
  }
  return { sapi, kambing };
}

/* ================= KAPAL PERANG ================= */
function kpBaru() {
  const kosong = () => Array.from({ length: 4 }, () => Array(4).fill(0));
  const bot = kosong();
  const penempatan = (g) => {
    const len = pick([2, 3]);
    if (Math.random() < 0.5) {
      const r = Math.floor(Math.random() * 4), c = Math.floor(Math.random() * (5 - len));
      for (let i = 0; i < len; i++) g[r][c + i] = 1;
    } else {
      const r = Math.floor(Math.random() * (5 - len)), c = Math.floor(Math.random() * 4);
      for (let i = 0; i < len; i++) g[r + i][c] = 1;
    }
  };
  penempatan(bot);
  penempatan(bot);
  return { bot, tembakanPemain: kosong(), tembakanBot: kosong(), hpBot: 5, hpPemain: 5, done: false };
}
function kpRender(S) {
  const simbol = (g, reveal) => g.map((r, i) => (i + 1) + ' ' + r.map(v => v === 2 ? '💥' : v === 1 && reveal ? '🚢' : v === 1 ? '➕' : '🌊').join(' ')).join('\n');
  return `*Lautmu (lawan menembak):*\n\`\`\`\n  A B C D\n${simbol(S.tembakanBot, true)}\n\`\`\`\n*Wilayah musuh (kamu menembak):*\n\`\`\`\n  A B C D\n${simbol(S.tembakanPemain, false)}\n\`\`\``;
}

/* ================= CARi KATA ================= */
const TEMA_KATA = {
  HEWAN: ['KUCING', 'ANJING', 'GAJAH', 'ULAR', 'BURUNG', 'KELINCI', 'MACAN', 'BUAYA', 'MONYET', 'LALAT'],
  BUAH: ['APEL', 'MANGGA', 'SEMANGKA', 'JERUK', 'NANAS', 'ANGGUR', 'DURIAN', 'PEPAYA', 'MELON', 'SALAK'],
  KOTA: ['JAKARTA', 'BANDUNG', 'SURABAYA', 'MEDAN', 'MAKASSAR', 'SEMARANG', 'MALANG', 'PADANG', 'BENGKULU', 'ACEH'],
  WARNA: ['MERAH', 'BIRU', 'HIJAU', 'KUNING', 'UNGU', 'ORANYE', 'PINK', 'COKLAT', 'HITAM', 'PUTIH']
};
function ckBaru() {
  const tema = pick(Object.keys(TEMA_KATA));
  const kata = [...TEMA_KATA[tema]].filter(w => w.length <= 6).sort(() => Math.random() - 0.5).slice(0, 5);
  const G = Array.from({ length: 6 }, () => Array(6).fill(null));
  const posisi = {};
  for (const k of kata) {
    let placed = false;
    for (let t = 0; t < 60 && !placed; t++) {
      const hor = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (hor ? 6 : 7 - k.length));
      const c = Math.floor(Math.random() * (hor ? 7 - k.length : 6));
      let ok = true;
      for (let i = 0; i < k.length; i++) {
        const cell = hor ? G[r][c + i] : G[r + i][c];
        if (cell && cell !== k[i]) { ok = false; break; }
      }
      if (ok) {
        for (let i = 0; i < k.length; i++) { if (hor) G[r][c + i] = k[i]; else G[r + i][c] = k[i]; }
        posisi[k] = true;
        placed = true;
      }
    }
    if (!placed) posisi[k] = false;
  }
  const huruf = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) if (!G[r][c]) G[r][c] = huruf[Math.floor(Math.random() * 26)];
  return { tema, G, target: kata.filter(k => posisi[k]), ketemu: [] };
}
function ckRender(S) {
  return `*Tema: ${S.tema}*\n\`\`\`\n${S.G.map(r => r.join(' ')).join('\n')}\n\`\`\`\n🔍 Cari kata: *${S.target.join(', ')}*\nKetik: *${cfg.prefix[0]}carikata <KATA>*\nKetemu: ${S.ketemu.length}/${S.target.length}`;
}

const commands = {
    gomoku: {
      name: 'gomoku', desc: '⚫ Gomoku — 5 berturut-turut melawan bot! (tap posisi A1-H8)', usage: 'gomoku / gomoku <posisi> contoh: gomoku d4',
      category: 'game',
      alias: ['gobak', 'fiveinarow'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.gomoku = d.gomoku || {};
        let S = d.gomoku[m.chat];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'baru' || !S) {
          S = gomokuNew();
          d.gomoku[m.chat] = S;
          database.save();
        } else {
          const mt = sub.match(/^([a-h])([1-8])$/);
          if (!mt || S.done) return m.reply('Posisi tidak valid! Contoh: *gomoku d4* (atau *gomoku baru*)');
          const c = mt[1].charCodeAt(0) - 97, r = +mt[2] - 1;
          if (S.g[r][c]) return m.reply('Kotak sudah terisi!');
          S.g[r][c] = 1;
          if (gomokuCek(S, 1)) {
            S.done = true;
            const u = database.user(m.sender);
            u.money += 150;
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: '⚫ KAMU MENANG GOMOKU! +$150',
              text: gomokuRender(S),
              buttons: [{ id: `${cfg.prefix[0]}gomoku baru`, text: '🔄 Main Lagi' }]
            }, m.raw);
          }
          const kosong = [];
          for (let rr = 0; rr < 8; rr++) for (let cc = 0; cc < 8; cc++) if (!S.g[rr][cc]) kosong.push([rr, cc]);
          if (!kosong.length) {
            S.done = true;
            database.save();
            return m.reply('SERI! Papan penuh.');
          }
          const dekat = kosong.filter(([rr, cc]) => {
            for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
              const nr = rr + dr, nc = cc + dc;
              if (nr >= 0 && nr < 8 && nc >= 0 && nc < 8 && S.g[nr][nc]) return true;
            }
            return false;
          });
          const [br, bc] = pick(dekat.length ? dekat : kosong);
          S.g[br][bc] = 2;
          if (gomokuCek(S, 2)) {
            S.done = true;
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: '⚪ BOT MENANG!',
              text: gomokuRender(S),
              buttons: [{ id: `${cfg.prefix[0]}gomoku baru`, text: '🔄 Main Lagi' }]
            }, m.raw);
          }
          database.save();
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `⚫ GOMOKU (Kamu ⚫ vs Bot ⚪)`,
          text: gomokuRender(S) + '\n\nKetik *gomoku <posisi>* — contoh *gomoku d4*. 5 berturut-turut = menang!',
          buttons: [
            { id: `${cfg.prefix[0]}gomoku baru`, text: '🔄 Baru' },
            { id: `${cfg.prefix[0]}2048`, text: '🔢 2048' }
          ]
        }, m.raw);
      }
    },

    bingo: {
      name: 'bingo', desc: '🎱 Bingo — kartu 5x5, panggil angka, raih BINGO!', usage: 'bingo / bingo panggil',
      category: 'game',
      alias: ['bingokartu', 'bingo5'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.bingo = d.bingo || {};
        let S = d.bingo[m.chat];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'baru' || !S) {
          const angka = Array.from({ length: 25 }, (_, i) => i + 1).sort(() => Math.random() - 0.5);
          S = { kartu: Array.from({ length: 5 }, (_, r) => angka.slice(r * 5, r * 5 + 5)), called: [], done: false };
          d.bingo[m.chat] = S;
          database.save();
        } else if (sub === 'panggil' && !S.done) {
          const sisa = Array.from({ length: 25 }, (_, i) => i + 1).filter(x => !S.called.includes(x));
          if (!sisa.length) return m.reply('Semua angka sudah dipanggil!');
          S.called.push(pick(sisa));
          const cekBingo = () => {
            const t = (r, c) => S.called.includes(S.kartu[r][c]);
            for (let i = 0; i < 5; i++) {
              if ([0, 1, 2, 3, 4].every(j => t(i, j))) return true;
              if ([0, 1, 2, 3, 4].every(j => t(j, i))) return true;
            }
            return [0, 1, 2, 3, 4].every(i => t(i, i)) || [0, 1, 2, 3, 4].every(i => t(i, 4 - i));
          };
          if (cekBingo()) {
            S.done = true;
            const u = database.user(m.sender);
            u.money += 200;
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: '🎉 BINGO! +$200',
              text: `Angka terakhir: *${S.called[S.called.length - 1]}*\n\n${bingoRender(S)}`,
              buttons: [{ id: `${cfg.prefix[0]}bingo baru`, text: '🔄 Main Lagi' }]
            }, m.raw);
          }
          database.save();
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🎱 BINGO (${S.called.length} angka dipanggil)`,
          text: bingoRender(S) + `\n\nAngka dipanggil: ${S.called.join(', ') || '-'}\n\n_Tap *Panggil* untuk angka berikutnya!_`,
          buttons: [
            { id: `${cfg.prefix[0]}bingo panggil`, text: '🎱 Panggil Angka' },
            { id: `${cfg.prefix[0]}bingo baru`, text: '🔄 Kartu Baru' }
          ]
        }, m.raw);
      }
    },

    sudoku: {
      name: 'sudoku', desc: '🔢 Sudoku Mini 4x4 — isi kotak kosong!', usage: 'sudoku / sudoku <posisi> <angka> contoh: sudoku a1 3',
      category: 'game',
      alias: ['sudoku4', 'angka4'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.sudoku = d.sudoku || {};
        let S = d.sudoku[m.chat];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'baru' || !S) {
          S = sudokuNew();
          d.sudoku[m.chat] = S;
          database.save();
        } else {
          const mt = sub.match(/^([a-d])([1-4])$/);
          const angka = parseInt(args[1], 10);
          if (!mt || ![1, 2, 3, 4].includes(angka)) return m.reply('Format: *sudoku <posisi> <angka>*\nContoh: *sudoku a1 3*\nPosisi: A-D kolom, 1-4 baris.');
          const c = mt[1].charCodeAt(0) - 97, r = +mt[2] - 1;
          if (S.solusi[r][c] === S.soal[r][c] && S.soal[r][c] !== 0) return m.reply('Kotak itu sudah terisi dari awal!');
          if (S.solusi[r][c] === angka) {
            S.soal[r][c] = angka;
            const selesai = S.soal.every((row, ri) => row.every((v, ci) => v === S.solusi[ri][ci]));
            if (selesai) {
              S.done = true;
              const u = database.user(m.sender);
              u.money += 120;
              database.save();
              return panel.sendInteractive(sock, m.chat, {
                title: '🔢 SUDOKU SELESAI! +$120',
                text: sudokuRender(S),
                buttons: [{ id: `${cfg.prefix[0]}sudoku baru`, text: '🔄 Soal Baru' }]
              }, m.raw);
            }
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: '✅ BENAR!',
              text: sudokuRender(S),
              buttons: [{ id: `${cfg.prefix[0]}sudoku`, text: '🔢 Lanjut' }]
            }, m.raw);
          }
          return m.reply(`❌ Salah! Coba angka lain untuk posisi ${mt[1].toUpperCase()}${mt[2]}.`);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🔢 SUDOKU MINI 4x4',
          text: sudokuRender(S) + '\n\nIsi kotak kosong (.) — setiap baris/kolom/kotak 2x2 berisi angka 1-4!\nKetik: *sudoku <posisi> <angka>*',
          buttons: [
            { id: `${cfg.prefix[0]}sudoku baru`, text: '🔄 Soal Baru' },
            { id: `${cfg.prefix[0]}game24`, text: '🎯 Game 24' }
          ]
        }, m.raw);
      }
    },

    game24: {
      name: 'game24', desc: '🎯 Game 24 — susun 4 angka jadi hasil 24!', usage: 'game24 / game24 <ekspresi> contoh: game24 (6+2)*3',
      category: 'game',
      alias: ['game24jam', 'matematika24'],
      async run({ sock, m, args, arg, db: database }) {
        const d = database.load();
        d.game24 = d.game24 || {};
        let S = d.game24[m.chat];
        if (!S || S.done) {
          S = { angka: Array.from({ length: 4 }, () => 1 + Math.floor(Math.random() * 9)), done: false };
          d.game24[m.chat] = S;
          database.save();
        } else if (arg) {
          const bersih = arg.replace(/\s/g, '');
          if (!/^[0-9+\-*/()]+$/.test(bersih)) return m.reply('Hanya boleh angka dan + - * / ( ) !');
          const dipakai = (bersih.match(/\d/g) || []).sort().join('');
          const harus = [...S.angka].sort().join('');
          if (dipakai !== harus) return m.reply(`Gunakan tepat 4 angka: *${S.angka.join(', ')}*!`);
          let hasil;
          try { hasil = Function('"use strict";return (' + bersih + ')')(); } catch { return m.reply('Ekspresi tidak valid!'); }
          if (Math.abs(hasil - 24) < 0.001) {
            S.done = true;
            const u = database.user(m.sender);
            u.money += 100;
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: '🎯 BENAR = 24! +$100',
              text: `*${bersih}* = ${hasil}\n\n_Luar biasa! Coba soal berikutnya!_`,
              buttons: [{ id: `${cfg.prefix[0]}game24`, text: '🔄 Soal Baru' }]
            }, m.raw);
          }
          return m.reply(`*${bersih}* = ${hasil}\n❌ Belum 24! Coba lagi.`);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🎯 GAME 24',
          text: `Angka: *${S.angka.join(', ')}*\n\nSusun operasi + - * / ( ) agar hasilnya *24*!\nContoh format: *${cfg.prefix[0]}game24 (8-2)*4*\n\n_Harus pakai keempat angka!_`,
          buttons: [
            { id: `${cfg.prefix[0]}game24`, text: '🔄 Angka Baru' },
            { id: `${cfg.prefix[0]}math`, text: '🧮 Math Kilat' }
          ]
        }, m.raw);
      }
    },

    carikata: {
      name: 'carikata', desc: '🔍 Cari Kata — temukan kata tersembunyi di kotak huruf!', usage: 'carikata / carikata <kata>',
      category: 'game',
      alias: ['carikataku', 'wordsearch'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.carikata = d.carikata || {};
        let S = d.carikata[m.chat];
        const kata = (args[0] || '').toUpperCase();
        if (!S || (kata === 'BARU')) {
          S = ckBaru();
          d.carikata[m.chat] = S;
          database.save();
        } else if (kata && /^[A-Z]+$/.test(kata)) {
          if (S.ketemu.includes(kata)) return m.reply('Kata itu sudah ketemu!');
          if (S.target.includes(kata)) {
            S.ketemu.push(kata);
            const u = database.user(m.sender);
            u.money += 25;
            database.save();
            if (S.ketemu.length === S.target.length) {
              return panel.sendInteractive(sock, m.chat, {
                title: '🏆 SEMUA KATA KETEMU! +$125',
                text: ckRender(S),
                buttons: [{ id: `${cfg.prefix[0]}carikata baru`, text: '🔄 Kotak Baru' }]
              }, m.raw);
            }
            return panel.sendInteractive(sock, m.chat, {
              title: `✅ ${kata} KETEMU! +$25`,
              text: ckRender(S),
              buttons: [{ id: `${cfg.prefix[0]}carikata baru`, text: '🔄 Kotak Baru' }]
            }, m.raw);
          }
          return m.reply(`❌ *${kata}* tidak ada di kotak. Cari lagi!`);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: `🔍 CARI KATA`,
          text: ckRender(S),
          buttons: [
            { id: `${cfg.prefix[0]}carikata baru`, text: '🔄 Kotak Baru' },
            { id: `${cfg.prefix[0]}wordle`, text: '🟩 Wordle' }
          ]
        }, m.raw);
      }
    },

    sapikambing: {
      name: 'sapikambing', desc: '🐄 Sapi & Kambing — tebak 4 digit rahasia bot! (Bulls & Cows)', usage: 'sapikambing / sapikambing <4 digit>',
      category: 'game',
      alias: ['sapikambingku', 'bullscows'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.skGame = d.skGame || {};
        let S = d.skGame[m.chat];
        const tebak = args[0] || '';
        if (!S || S.done) {
          S = skBaru();
          d.skGame[m.chat] = S;
          database.save();
        } else if (/^\d{4}$/.test(tebak)) {
          if (new Set(tebak).size !== 4) return m.reply('Digit harus unik semua! Contoh: 1234');
          const { sapi, kambing } = skCek(tebak, S.secret);
          S.tries.push(`${tebak} → 🐄${sapi} 🐐${kambing}`);
          if (sapi === 4) {
            S.done = true;
            const u = database.user(m.sender);
            const bonus = Math.max(60, 200 - (S.tries.length - 1) * 20);
            u.money += bonus;
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: `🐄 BENAR: ${S.secret}! +$${bonus}`,
              text: `Tebakan: *${S.tries.length}/8*\n${S.tries.join('\n')}`,
              buttons: [{ id: `${cfg.prefix[0]}sapikambing`, text: '🔄 Main Lagi' }]
            }, m.raw);
          }
          if (S.tries.length >= 8) {
            S.done = true;
            database.save();
            return m.reply(`😵 Kesempatan habis! Angka rahasia: *${S.secret}*\n\nKetik *sapikambing* untuk main lagi.`);
          }
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: `🐄 ${tebak} → 🐄${sapi} tepat posisi, 🐐${kambing} salah posisi`,
            text: `Riwayat:\n${S.tries.join('\n')}\n\n_Tebakan ${S.tries.length}/8. 🐄 = digit benar di posisi benar. 🐐 = digit benar tapi salah posisi._`,
            buttons: [{ id: `${cfg.prefix[0]}sapikambing`, text: '🔄 Status' }]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🐄 SAPi & KAMBING',
          text: `Bot menyimpan *4 digit rahasia* (semua unik). Tebak dalam 8 kesempatan!\n\n🐄 = digit benar posisi benar\n🐐 = digit benar posisi salah\n\nRiwayat: ${S.tries.join('\n') || '-'}\nKetik: *${cfg.prefix[0]}sapikambing 1234*`,
          buttons: [
            { id: `${cfg.prefix[0]}sapikambing`, text: '🔄 Baru' },
            { id: `${cfg.prefix[0]}game24`, text: '🎯 Game 24' }
          ]
        }, m.raw);
      }
    },

    kapalperang: {
      name: 'kapalperang', desc: '🚢 Kapal Perang — hancurkan armada bot! (tap A1-D4)', usage: 'kapalperang / kapalperang <posisi> contoh: kapalperang b2',
      category: 'game',
      alias: ['kapalterbang', 'battleship'],
      async run({ sock, m, args, db: database }) {
        const d = database.load();
        d.kapalperang = d.kapalperang || {};
        let S = d.kapalperang[m.chat];
        const sub = (args[0] || '').toLowerCase();
        if (sub === 'baru' || !S) {
          S = kpBaru();
          d.kapalperang[m.chat] = S;
          database.save();
        } else {
          const mt = sub.match(/^([a-d])([1-4])$/);
          if (!mt || S.done) return m.reply('Posisi tidak valid! Contoh: *kapalperang b2*');
          const c = mt[1].charCodeAt(0) - 97, r = +mt[2] - 1;
          if (S.tembakanPemain[r][c]) return m.reply('Sudah pernah ditembak ke situ!');
          const kena = S.bot[r][c] === 1;
          S.tembakanPemain[r][c] = 2;
          if (kena) S.hpBot--;
          if (S.hpBot <= 0) {
            S.done = true;
            const u = database.user(m.sender);
            u.money += 180;
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: '🏆 ARMADA MUSUH HANCUR! +$180',
              text: kpRender(S),
              buttons: [{ id: `${cfg.prefix[0]}kapalperang baru`, text: '🔄 Main Lagi' }]
            }, m.raw);
          }
          let bc, br2;
          do {
            br2 = Math.floor(Math.random() * 4); bc = Math.floor(Math.random() * 4);
          } while (S.tembakanBot[br2][bc]);
          S.tembakanBot[br2][bc] = 2;
          S.hpPemain--;
          if (S.hpPemain <= 0) {
            S.done = true;
            database.save();
            return panel.sendInteractive(sock, m.chat, {
              title: '💥 KAMU KALAH! Armadamu hancur.',
              text: kpRender(S),
              buttons: [{ id: `${cfg.prefix[0]}kapalperang baru`, text: '🔄 Main Lagi' }]
            }, m.raw);
          }
          database.save();
          return panel.sendInteractive(sock, m.chat, {
            title: kena ? `💥 KENA! (+ musuh menembak ${String.fromCharCode(97 + bc).toUpperCase()}${br2 + 1})` : `🌊 Meleset... (musuh menembak ${String.fromCharCode(97 + bc).toUpperCase()}${br2 + 1})`,
            text: kpRender(S) + `\n\n❤️ HP-mu: ${S.hpPemain} | ❤️ HP musuh: ${S.hpBot}`,
            buttons: [{ id: `${cfg.prefix[0]}kapalperang baru`, text: '🔄 Baru' }]
          }, m.raw);
        }
        return panel.sendInteractive(sock, m.chat, {
          title: '🚢 KAPAL PERANG (vs Bot)',
          text: kpRender(S) + `\n\n❤️ HP-mu: ${S.hpPemain} | ❤️ HP musuh: ${S.hpBot}\nTembak: *kapalperang <posisi>* contoh *kapalperang a1*`,
          buttons: [
            { id: `${cfg.prefix[0]}kapalperang baru`, text: '🔄 Baru' },
            { id: `${cfg.prefix[0]}bom`, text: '💣 Bom Waktu' }
          ]
        }, m.raw);
      }
    },

    gosok: {
      name: 'gosok', desc: '🎟️ Kartu Gosok — beli $50, gosok 3 simbol, menang instan!', usage: 'gosok / gosok beli',
      category: 'game',
      alias: ['gosokdulu', 'scratch'],
      async run({ sock, m, args, db: database }) {
        const sub = (args[0] || 'beli').toLowerCase();
        if (sub !== 'beli') {
          return panel.sendInteractive(sock, m.chat, {
            title: '🎟️ KARTU GOSOK',
            text: 'Beli kartu *$50*, gosok 3 simbol — kalau *3 sama*, menang instan!\n\n💎💎💎 = $500\n7️⃣7️⃣7️⃣ = $300\n🔔🔔🔔 = $150\n🍒🍒🍒 = $100\n🍋🍋🍋 = $75\nCampuran = $15 hiburan!',
            buttons: [
              { id: `${cfg.prefix[0]}gosok beli`, text: '🎟️ Beli & Gosok ($50)' },
              { id: `${cfg.prefix[0]}lotre`, text: '🎟️ Lotre' }
            ]
          }, m.raw);
        }
        const u = database.user(m.sender);
        if (u.money < 50) return m.reply('Kartu gosok $50. Saldomu tidak cukup!');
        u.money -= 50;
        const S = ['💎', '7️⃣', '🔔', '🍒', '🍋'];
        const w = [3, 5, 12, 30, 50];
        const acak = () => { let x = Math.random() * 100; for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return S[i]; } return S[4]; };
        const hasil = [acak(), acak(), acak()];
        const menang = hasil[0] === hasil[1] && hasil[1] === hasil[2];
        const hadiah = menang ? ({ '💎': 500, '7️⃣': 300, '🔔': 150, '🍒': 100, '🍋': 75 }[hasil[0]]) : 15;
        u.money += hadiah;
        database.save();
        return panel.sendInteractive(sock, m.chat, {
          title: menang ? `🎉 KARTU GOSOK: ${hasil.join('')} MENANG $${hadiah}!` : `🎟️ ${hasil.join('')} — hiburan $${hadiah}`,
          text: menang
            ? `Tiga simbol sama! *$${hadiah}* masuk ke saldo! 💰`
            : `Belum jackpot... dapat hiburan *$${hadiah}*. Coba lagi? 🍀`,
          buttons: [
            { id: `${cfg.prefix[0]}gosok beli`, text: '🎟️ Gosok Lagi!' },
            { id: `${cfg.prefix[0]}balance`, text: '💳 Saldo' }
          ]
        }, m.raw);
      }
    }
};

function bingoRender(S) {
  return `\`\`\`\n${S.kartu.map((r, i) => r.map(v => S.called.includes(v) ? '✅' : String(v).padStart(2)).join('  ')).join('\n')}\n\`\`\``;
}

module.exports = { category: 'game', commands };
