'use strict';
/* ============================================================================
 * ARCADE HTML MINI — ular tangga, ludo, tetris, dino.
 *
 * Semuanya dulu DIPENSIUNKAN (lihat lib/game-center.js) karena versi lamanya
 * hanya teks di chat: "P1: 34, P2: 12" tanpa papan, tanpa dadu, tanpa rasa
 * main. Owner (putaran 45–46): *"kenapa game lama dihapus kayak catur, bukan
 * nya di sempurna dengan html mini"* dan *"game center seperti Ludo dan ular
 * tangga dll"*. Jadi sekarang tiap game punya halaman HTML mini yang
 * dimainkan DI DALAM bubble chat (lib/game-ular.js, lib/game-ludo.js,
 * lib/game-tetris.js, lib/game-dino.js), dikirim lewat lib/htmlgame.js.
 *
 * Perintah lama (`ludo`, `ut`) tetap ada di repo tapi dipensiunkan; nama
 * perintahnya dilepas supaya tidak bentrok — sama seperti `chess` → `catur`.
 * ========================================================================== */
const hg = require('../lib/htmlgame');
const { halamanUlar, tujuan, papanTeks } = require('../lib/game-ular');
const { halamanLudo } = require('../lib/game-ludo');
const { halamanTetris } = require('../lib/game-tetris');
const { halamanDino } = require('../lib/game-dino');
const { halamanBiliar } = require('../lib/game-biliar');
const { halamanMonopoli } = require('../lib/game-monopoli');

const stateUlar = new Map();   // chat -> { p1, p2, giliran, selesai }

function namaPanggil(m) {
  return String(m.pushName || 'pemain').split(' ')[0];
}

async function kirimMini(sock, m, html, opsi) {
  const hasil = await hg.kirimGame(sock, m.chat, html, {
    title: opsi.title,
    namaFile: opsi.namaFile,
    quoted: m.raw,
    caption: opsi.caption,
  });
  if (hasil.cara === 'inline') {
    return m.reply(
      `${opsi.judul} — dimainkan *di dalam chat*.\n` +
      `${opsi.cara || ''}\n\n` + hg.CATATAN_DITERUSKAN
    );
  }
  if (hasil.cara === 'dokumen') {
    return m.reply(
      `⚠️ Kartu interaktif tidak bisa dikirim sekarang (jaringan/library), jadi ${opsi.judul.toLowerCase()} ` +
      `dikirim sebagai file HTML — buka di browser untuk memainkan.`
    );
  }
  return m.reply(
    `⚠️ ${opsi.judul} gagal dikirim (${String(hasil.error || '').slice(0, 60)}). Coba lagi sebentar lagi.`
  );
}

module.exports = {
  category: 'game',
  commands: {
    /* ------------------------------- ULAR TANGGA ------------------------------- */
    ular: {
      name: 'ular',
      category: 'game',
      desc: '🐍 Ular tangga HTML mini — papan 10×10, dadu, lawan bot',
      usage: '.ular | .ular dadu (main lewat chat) | .ular baru | .ular papan',
      alias: ['ulartangga', 'tangga', 'snakes'],
      async run({ sock, m, args }) {
        const sub = String(args[0] || '').toLowerCase();
        const nama = namaPanggil(m);

        if (!sub || sub === 'mini' || sub === 'html' || sub === 'online') {
          await m.react('🐍');
          return kirimMini(sock, m, halamanUlar({ nama }), {
            title: '🐍 *ULAR TANGGA* — papan mini',
            namaFile: 'Eyanvers-UlarTangga.html',
            caption: '🐍 Papan ular tangga. Buka di browser kalau kartu tidak tampil.',
            judul: '🐍 *ULAR TANGGA*',
            cara: 'Ketuk *Lempar dadu*, bot main sebagai lawan. Harus tepat di 100.',
          });
        }

        if (sub === 'bantuan' || sub === 'help' || sub === 'aturan') {
          return m.reply(
            `🐍 *ULAR TANGGA* — cara main\n` +
            `• *.ular* — papan HTML mini (bisa diketuk, langsung di chat)\n` +
            `• *.ular dadu* — main lewat chat (tanpa papan)\n` +
            `• *.ular baru* — mulai dari awal\n` +
            `• *.ular papan* — lihat papan versi chat\n\n` +
            `*Aturan:* dadu 1–6 · harus tepat di 100 (kelebihan = diam) · 🪜 naik tangga · 🐍 kena ular.`
          );
        }

        /* ---- mode chat ---- */
        let s = stateUlar.get(m.chat);
        if (sub === 'baru' || sub === 'reset' || !s) {
          s = { p1: 1, p2: 1, giliran: 0, selesai: false };
          stateUlar.set(m.chat, s);
          if (sub === 'baru' || sub === 'reset') {
            return m.reply(
              `🐍 *ULAR TANGGA BARU*\n\n${papanTeks(s.p1, s.p2)}\n\n` +
              `Giliran kamu — ketik *.ular dadu*`
            );
          }
        }
        if (s.selesai) {
          stateUlar.delete(m.chat);
          return m.reply('Game sebelumnya sudah selesai. Ketik *.ular dadu* untuk mulai lagi.');
        }
        if (sub === 'papan' || sub === 'lihat') {
          return m.reply(
            `🐍 *PAPAN* — kamu ${s.p1} · bot ${s.p2}\n\n${papanTeks(s.p1, s.p2)}\n\n` +
            `Ketik *.ular dadu* untuk melempar.`
          );
        }

        /* lempar dadu untuk pemain, lalu bot */
        const mata = 1 + Math.floor(Math.random() * 6);
        const t = tujuan(s.p1, mata);
        let teks = `🎲 Kamu dapat *${mata}*`;
        if (t.jenis === 'lewat') teks += ` — perlu tepat ${100 - s.p1} lagi, diam dulu.`;
        else {
          s.p1 = t.pos;
          teks += ` → kotak *${t.dari}*`;
          if (t.jenis === 'naik') teks += ` 🪜 naik tangga ke *${t.pos}*`;
          if (t.jenis === 'turun') teks += ` 🐍 kena ular turun ke *${t.pos}*`;
        }
        if (s.p1 >= 100) {
          s.selesai = true;
          return m.reply(`${teks}\n\n🏆 *KAMU MENANG!* Ketik *.ular baru* untuk main lagi.`);
        }
        const mBot = 1 + Math.floor(Math.random() * 6);
        const tb = tujuan(s.p2, mBot);
        let teksBot = `🤖 Bot dapat *${mBot}*`;
        if (tb.jenis === 'lewat') teksBot += ' — tidak bergerak.';
        else {
          s.p2 = tb.pos;
          teksBot += ` → *${tb.pos}*`;
          if (tb.jenis === 'naik') teksBot += ' 🪜';
          if (tb.jenis === 'turun') teksBot += ` 🐍`;
        }
        if (s.p2 >= 100) {
          s.selesai = true;
          return m.reply(`${teks}\n${teksBot}\n\n🤖 *Bot menang.* Ketik *.ular baru* untuk coba lagi.`);
        }
        return m.reply(
          `${teks}\n${teksBot}\n\n` +
          `📍 Kamu *${s.p1}* · Bot *${s.p2}*\n` +
          `${papanTeks(s.p1, s.p2)}\n\n` +
          `Ketik *.ular dadu* lagi · papan mini: *.ular*`
        );
      }
    },

    /* ---------------------------------- LUDO ---------------------------------- */
    ludo: {
      name: 'ludo',
      category: 'game',
      desc: '🎲 Ludo HTML mini — papan 15×15, 4 bidak, lawan bot',
      usage: '.ludo | .ludo bantuan',
      alias: ['ludomini', 'ludobubble'],
      async run({ sock, m, args }) {
        const sub = String(args[0] || '').toLowerCase();
        if (sub === 'bantuan' || sub === 'help' || sub === 'aturan') {
          return m.reply(
            `🎲 *LUDO MINI* — cara main\n` +
            `• *.ludo* — papan HTML mini di dalam chat\n\n` +
            `*Aturan:* dadu 6 untuk keluar markas · jalan searah jarum jam · harus tepat untuk finish · ` +
            `mendarat di bidak lawan = lawan pulang (kecuali kotak ★) · dadu 6 atau makan = lempar lagi · ` +
            `4 bidak finish = menang.`
          );
        }
        await m.react('🎲');
        return kirimMini(sock, m, halamanLudo({ nama: namaPanggil(m) }), {
          title: '🎲 *LUDO* — papan mini',
          namaFile: 'Eyanvers-Ludo.html',
          caption: '🎲 Papan ludo. Buka di browser kalau kartu tidak tampil.',
          judul: '🎲 *LUDO*',
          cara: 'Ketuk *Lempar dadu*, lalu ketuk bidak bertanda hijau. Bot main sebagai lawan.',
        });
      }
    },

    /* --------------------------------- TETRIS --------------------------------- */
    tetris: {
      name: 'tetris',
      category: 'game',
      desc: '🧱 Tetris HTML mini — papan 10×20, tombol ketuk',
      usage: '.tetris',
      alias: ['blok', 'blokjatuh'],
      async run({ sock, m }) {
        await m.react('🧱');
        return kirimMini(sock, m, halamanTetris({ nama: namaPanggil(m) }), {
          title: '🧱 *TETRIS* — papan mini',
          namaFile: 'Eyanvers-Tetris.html',
          caption: '🧱 Tetris 10×20. Buka di browser kalau kartu tidak tampil.',
          judul: '🧱 *TETRIS*',
          cara: 'Tombol ◀ ▶ geser, ⟳ putar, ⤓ jatuhkan. Kecepatan naik tiap 10 baris.',
        });
      }
    },

    /* ---------------------------------- DINO ---------------------------------- */
    dino: {
      name: 'dino',
      category: 'game',
      desc: '🦖 Dino run HTML mini — ketuk untuk lompat',
      usage: '.dino',
      alias: ['dinorun', 'trex'],
      async run({ sock, m }) {
        await m.react('🦖');
        return kirimMini(sock, m, halamanDino({ nama: namaPanggil(m) }), {
          title: '🦖 *DINO RUN* — mini app',
          namaFile: 'Eyanvers-Dino.html',
          caption: '🦖 Dino run. Buka di browser kalau kartu tidak tampil.',
          judul: '🦖 *DINO RUN*',
          cara: 'Ketuk *LOMPAT* saat kaktus mendekat. Makin lama makin cepat.',
        });
      }
    },

    /* -------------------------------- BILIAR -------------------------------- */
    biliar: {
      name: 'biliar',
      category: 'game',
      desc: '🎱 Biliar 8-ball BCA (15 bola) — bidik, atur kekuatan, lawan bot',
      usage: '.biliar | .biliar bantuan',
      alias: ['billiard', 'bilyar', 'billiardmini'],
      async run({ sock, m, args }) {
        const sub = String(args[0] || '').toLowerCase();
        if (sub === 'bantuan' || sub === 'help' || sub === 'aturan') {
          return m.reply(
            `🎱 *BILIAR MINI* — cara main\n` +
            `• *.biliar* — meja biliar di dalam chat\n\n` +
            `*Aturan (8-ball BCA):* 15 bola + bola putih di rack resmi. Ketuk meja untuk ` +
            `membidik, atur kekuatan, lalu *TEMBAK*.\n` +
            `• Break sah = ada bola masuk atau ≥4 bola kena bantalan.\n` +
            `• Meja *terbuka* setelah break — grup (padat 1–7 / strip 9–15) ditentukan saat bola sah pertamamu masuk.\n` +
            `• Masuk bola grup sendiri = lanjut menembak; bola lawan masuk = giliran pindah.\n` +
            `• Foul (putih masuk / tidak menyentuh bola / bola pertama bukan grupmu) → lawan dapat *bola di tangan*.\n` +
            `• Bola 8 hanya sah setelah bola grupmu habis. Terlalu awal = kalah; masuk saat break = dikembalikan.`
          );
        }
        await m.react('🎱');
        return kirimMini(sock, m, halamanBiliar({ nama: namaPanggil(m) }), {
          title: '🎱 *BILIAR* — meja mini',
          namaFile: 'Eyanvers-Biliar.html',
          caption: '🎱 Meja biliar. Buka di browser kalau kartu tidak tampil.',
          judul: '🎱 *BILIAR*',
          cara: 'Ketuk meja untuk bidik, atur kekuatan, lalu *TEMBAK*. Grup ditentukan setelah break; bola 8 terakhir.',
        });
      }
    },

    /* ------------------------------- MONOPOLI ------------------------------- */
    monopoli: {
      name: 'monopoli',
      category: 'game',
      desc: '🏠 Monopoli mini HTML mini — 20 kotak, beli jalan, lawan bot',
      usage: '.monopoli | .monopoli bantuan',
      alias: ['monopoly', 'monopolimini'],
      async run({ sock, m, args }) {
        const sub = String(args[0] || '').toLowerCase();
        if (sub === 'bantuan' || sub === 'help' || sub === 'aturan') {
          return m.reply(
            `🏠 *MONOPOLI MINI* — cara main\n` +
            `• *.monopoli* — papan 20 kotak di dalam chat\n\n` +
            `*Aturan:* uang awal 1.500 · lempar 2 dadu · lewat START +200 · ` +
            `kotak kosong boleh dibeli · mendarat di milik lawan bayar sewa (10% harga, 2× kalau satu ` +
            `pemilik punya ≥2 jalan segrup) · PENJARA = 1 giliran terlewat · PAJAK −75 · ` +
            `KESEMPATAN acak · uang minus = bangkrut = kalah.`
          );
        }
        await m.react('🏠');
        return kirimMini(sock, m, halamanMonopoli({ nama: namaPanggil(m) }), {
          title: '🏠 *MONOPOLI MINI* — papan 20 kotak',
          namaFile: 'Eyanvers-Monopoli.html',
          caption: '🏠 Papan monopoli mini. Buka di browser kalau kartu tidak tampil.',
          judul: '🏠 *MONOPOLI MINI*',
          cara: 'Ketuk *Lempar dadu*, beli jalan yang kosong, bayar sewa kalau mendarat di milik bot.',
        });
      }
    },
  },
};
