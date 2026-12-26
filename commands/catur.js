'use strict';
/* ============================================================================
 * .CATUR — catur yang DIHIDUPKAN LAGI, bukan dihapus.
 *
 * Kenapa dulu dipensiunkan? Lihat lib/game-center.js: generasi game lama
 * dibuang karena papannya huruf di chat ("RNBQKBNR") dan aturannya salah.
 * Owner (putaran 45): *"kenapa game lama di hapus kayak catur bukan nya di
 * sempurna dengan html mini"* → jadi catur dibawa kembali dengan dua cara main:
 *
 *   1. `.catur`            → PAPAN HTML MINI (bisa diketuk) yang dibuka dari
 *                            kartu chat. Aturan & AI-nya sama dengan versi chat
 *                            (lib/chess.js + lib/catur-ai.js).
 *   2. `.catur e2e4`       → main lewat chat: papan dikirim sebagai GAMBAR PNG
 *                            (lib/catur-gambar.js), bot membalas dengan
 *                            langkahnya sendiri.
 *   3. `.catur papan`      → lihat papan; `.catur baru`; `.catur bantuan`.
 *
 * Perintah lama `chess`/`catur` (commands/game2.js) tetap dipensiunkan; yang
 * ini penulisan baru dengan aturan yang sudah diaudit (audit-papan.js,
 * audit-visual.js) — bukan menghidupkan kode lama yang bermasalah.
 * ========================================================================== */
const { ChessBoard } = require('../lib/chess');
const { papanPng } = require('../lib/catur-gambar');
const { langkahTerbaik } = require('../lib/catur-ai');
const { halamanCatur } = require('../lib/catur-html');
const hg = require('../lib/htmlgame');

const state = new Map();          // chat -> { papan, flip, selesai }

const NAMA_KOTAK = (i) => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));

function ambil(chat) {
  if (!state.has(chat)) state.set(chat, { papan: new ChessBoard(), flip: false, selesai: false });
  return state.get(chat);
}

function teksStatus(s) {
  const p = s.papan;
  const st = p.status();
  if (st === 'checkmate') return p.turn === 'w' ? '♚ *SKAKMAT* — bot menang. Ketik .catur baru.' : '🏆 *SKAKMAT* — kamu menang!';
  if (st === 'stalemate') return '🤝 *REMIS* (stalemate) — tidak ada langkah sah.';
  if (st === 'insufficient') return '🤝 *REMIS* — materi tidak cukup untuk skakmat.';
  if (p.inCheck()) return p.turn === 'w' ? '⚠️ Rajamu sedang diskak!' : '⚠️ Raja bot sedang diskak!';
  return p.turn === 'w' ? '🎯 Giliranmu (putih).' : '🤖 Giliran bot.';
}

async function kirimPapan(sock, m, s, judul) {
  const p = s.papan;
  const terakhir = p.moves[p.moves.length - 1];
  const png = await papanPng(p.board, {
    flip: s.flip,
    langkah: terakhir ? { dari: terakhir.from, ke: terakhir.to } : null,
    judul: judul || ('CATUR • giliran ' + (p.turn === 'w' ? 'PUTIH' : 'HITAM')),
  });
  if (!png) return m.reply('⚠️ Papan gagal digambar. Coba lagi, atau main lewat papan mini: *.catur*');
  const riwayat = p.moves.map((x) => x.uci).join(' ');
  return sock.sendMessage(m.chat, {
    image: png,
    mimetype: 'image/png',
    caption: `♟️ *CATUR* — ${teksStatus(s).replace(/\*/g, '')}\n` +
      `📜 ${riwayat || '(belum ada langkah)'}\n` +
      `➡️ Langkah: *.catur e2e4* · papan mini: *.catur online*`,
  }, { quoted: m.raw });
}

/** "e2e4" | "e2 e4" | "e7e8q" | "e2-e4" → {from, to, promo} */
function uraiLangkah(teks) {
  const bersih = String(teks || '').toLowerCase().replace(/[\s\-–]+/g, '');
  const m = /^([a-h][1-8])([a-h][1-8])([qrbn])?$/.exec(bersih);
  if (!m) return null;
  const from = ('abcdefgh'.indexOf(m[1][0])) + (8 - Number(m[1][1])) * 8;
  const to = ('abcdefgh'.indexOf(m[2][0])) + (8 - Number(m[2][1])) * 8;
  return { from, to, promo: (m[3] || 'q').toUpperCase() };
}

/* langkah bot dengan kedalaman 2 (≈0,3 detik) */
function botJalan(s) {
  const l = langkahTerbaik(s.papan, 2);
  if (!l) return false;
  const r = s.papan.move(l.from, l.to, l.promo || 'Q');
  return !!r.ok;
}

module.exports = {
  category: 'game',
  commands: {
    catur: {
      name: 'catur',
      category: 'game',
      desc: '♟️ Catur aturan resmi — papan HTML mini (bisa diketuk) atau main lewat chat',
      usage: '.catur | .catur online | .catur e2e4 | .catur papan | .catur baru | .catur bantuan',
      alias: ['chessmini', 'caturmini', 'maincatur'],
      async run({ sock, m, args, arg }) {
        const sub = String(args[0] || '').toLowerCase();

        /* ---- papan mini HTML (interaktif) ---- */
        if (!sub || sub === 'online' || sub === 'mini' || sub === 'html') {
          await m.react('♟️');
          const nama = String(m.pushName || 'pemain').split(' ')[0];
          const html = halamanCatur({ judul: 'CATUR • mini app', nama });
          const hasil = await hg.kirimGame(sock, m.chat, html, {
            title: '♟️ *CATUR* — papan interaktif',
            namaFile: 'Eyanvers-Catur.html',
            quoted: m.raw,
            caption: '♟️ Papan catur mini (bisa diketuk). Buka file ini di browser untuk memainkan.',
          });
          if (hasil.cara === 'gagal') {
            return m.reply(
              '⚠️ Papan HTML tidak bisa dikirim sekarang (jaringan/library).\n' +
              'Main lewat chat saja: *.catur baru* lalu *.catur e2e4*'
            );
          }
          return m.reply(
            `♟️ *CATUR* — papan ${hasil.cara === 'inline' ? 'dimainkan di dalam chat' : 'dikirim sebagai file HTML'}\n` +
            `Ketuk bidak putih, lalu ketuk kotak tujuan. Bot main sebagai hitam.\n` +
            `Aturan lengkap: skak, castling, en passant, promosi.\n\n` +
            (hasil.cara === 'inline' ? hg.CATATAN_DITERUSKAN + '\n\n' : '') +
            `Mau main lewat chat? *.catur baru* → *.catur e2e4*`
          );
        }

        const s = ambil(m.chat);

        if (sub === 'bantuan' || sub === 'help' || sub === 'aturan') {
          return m.reply(
            `♟️ *CARA MAIN CATUR*\n` +
            `• *.catur* — papan HTML mini (bisa diketuk, langsung di chat)\n` +
            `• *.catur baru* — mulai partai baru (kamu putih)\n` +
            `• *.catur e2e4* — langkah lewat chat (format asal+tujuan)\n` +
            `• *.catur papan* — lihat papan terakhir\n` +
            `• *.catur balik* — papan diputar (main sebagai hitam dari bawah)\n` +
            `• *.catur batal* — batalkan langkah terakhir\n\n` +
            `*Aturan:* skak/skakmat, castling (O-O / O-O-O otomatis lewat e1g1 / e1c1), ` +
            `en passant, promosi (*e7e8q* = menteri, bisa r/b/n), stalemate & materi tidak cukup = remis.`
          );
        }

        if (sub === 'baru' || sub === 'new' || sub === 'reset' || sub === 'mulai') {
          state.set(m.chat, { papan: new ChessBoard(), flip: false, selesai: false });
          return kirimPapan(sock, m, state.get(m.chat), 'CATUR • partai baru');
        }

        if (sub === 'papan' || sub === 'status' || sub === 'lihat') {
          return kirimPapan(sock, m, s);
        }

        if (sub === 'balik' || sub === 'flip') {
          s.flip = !s.flip;
          return kirimPapan(sock, m, s);
        }

        if (sub === 'batal' || sub === 'undo') {
          let n = 0;
          for (let i = 0; i < 2 && s.papan.history.length; i++) {
            const h = s.papan.history.pop();
            s.papan.board = h.board; s.papan.turn = h.turn;
            s.papan.castling = h.castling; s.papan.ep = h.ep; s.papan.halfmove = h.halfmove;
            s.papan.moves.pop();
            n++;
          }
          if (!n) return m.reply('Belum ada langkah yang bisa dibatalkan.');
          return kirimPapan(sock, m, s, 'CATUR • langkah dibatalkan');
        }

        /* ---- langkah lewat chat ---- */
        const langkah = uraiLangkah(arg || sub);
        if (!langkah) {
          return m.reply(
            `❓ Format langkah tidak dikenali: *${String(arg || sub).slice(0, 20)}*\n` +
            `Contoh: *.catur e2e4* · promosi: *.catur e7e8q*\n` +
            `Papan mini: *.catur online* — atau *.catur bantuan*`
          );
        }
        if (s.papan.turn !== 'w') return m.reply('⏳ Tunggu bot menyelesaikan langkahnya.');
        const hasil = s.papan.move(langkah.from, langkah.to, langkah.promo);
        if (!hasil.ok) {
          return m.reply(`🚫 ${hasil.error}\nCoba lagi: *.catur papan* untuk lihat posisi.`);
        }
        if (!s.papan.status()) botJalan(s);
        return kirimPapan(sock, m, s, 'CATUR • setelah ' + hasil.uci);
      }
    }
  }
};
