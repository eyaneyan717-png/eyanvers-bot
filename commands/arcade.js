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
      desc: '🐍 Ular tangga HTML mini — papan kanonik Chutes & Ladders, lawan bot',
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
            cara: 'Ketuk *Lempar dadu*, bot main sebagai lawan. Mulai di luar papan, harus tepat di 100.',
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
      desc: '🎲 Ludo HTML mini — 4 bidak, aturan standar (bonus 6/makan/rumah)',
      usage: '.ludo | .ludo bantuan',
      alias: ['ludomini', 'ludobubble'],
      async run({ sock, m, args }) {
        const sub = String(args[0] || '').toLowerCase();
        if (sub === 'bantuan' || sub === 'help' || sub === 'aturan') {
          return m.reply(
            `🎲 *LUDO MINI* — cara main\n` +
            `• *.ludo* — papan HTML mini di dalam chat\n\n` +
            `*Aturan:* dadu 6 untuk keluar markas · bonus lemparan dari 6/makan/sampai rumah · ` +
            `tiga dadu 6 berturut = hangus · tidak menumpuk bidak sendiri · harus tepat untuk finish · ` +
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
      desc: '🧱 Tetris HTML mini — 7-bag, hold, ghost, skor resmi',
      usage: '.tetris',
      alias: ['blok', 'blokjatuh'],
      async run({ sock, m }) {
        await m.react('🧱');
        return kirimMini(sock, m, halamanTetris({ nama: namaPanggil(m) }), {
          title: '🧱 *TETRIS* — papan mini',
          namaFile: 'Eyanvers-Tetris.html',
          caption: '🧱 Tetris 10×20. Buka di browser kalau kartu tidak tampil.',
          judul: '🧱 *TETRIS*',
          cara: 'Tombol ◀ ▶ geser, ⟳ putar (wall kick), ⇩ turun, ⤓ jatuh, 📦 hold. Kecepatan naik tiap 10 baris.',
        });
      }
    },

    /* ---------------------------------- DINO ---------------------------------- */
    dino: {
      name: 'dino',
      category: 'game',
      desc: '🦖 Dino Runner HTML mini — lompat & tunduk, kaktus + burung',
      usage: '.dino',
      alias: ['dinorun', 'trex'],
      async run({ sock, m }) {
        await m.react('🦖');
        return kirimMini(sock, m, halamanDino({ nama: namaPanggil(m) }), {
          title: '🦖 *DINO RUN* — mini app',
          namaFile: 'Eyanvers-Dino.html',
          caption: '🦖 Dino run. Buka di browser kalau kartu tidak tampil.',
          judul: '🦖 *DINO RUN*',
          cara: 'Ketuk *LOMPAT* untuk kaktus, tahan *TUNDUK* untuk burung. Makin lama makin cepat.',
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
      desc: '🏠 Monopoli mini — papan standar 40 kotak, 22 jalan, sewa resmi',
      usage: '.monopoli | .monopoli bantuan',
      alias: ['monopoly', 'monopolimini'],
      async run({ sock, m, args }) {
        const sub = String(args[0] || '').toLowerCase();
        if (sub === 'bantuan' || sub === 'help' || sub === 'aturan') {
          return m.reply(
            `🏠 *MONOPOLI MINI* — cara main\n` +
            `• *.monopoli* — papan **standar 40 kotak** di dalam chat\n\n` +
            `*Aturan (Monopoli Hasbro):* uang awal 1.500 · lempar 2 dadu · lewat START +200 · ` +
            `kotak kosong boleh dibeli · sewa resmi: grup warna lengkap = 2×, stasiun 25/50/100/200, ` +
            `perusahaan 4×/10× dadu · rumah dibangun merata, hotel setelah 4 rumah · ` +
            `dadu kembar = lempar lagi, 3× kembar berturut = masuk penjara · ` +
            `penjara: dadu kembar (maks 3 giliran) atau denda 50 · uang minus = aset dijual lalu bangkrut.\n` +
            `Lelang & gadai hanya ada di arena: *main monopoli*.`
          );
        }
        await m.react('🏠');
        return kirimMini(sock, m, halamanMonopoli({ nama: namaPanggil(m) }), {
          title: '🏠 *MONOPOLI MINI* — papan standar 40 kotak',
          namaFile: 'Eyanvers-Monopoli.html',
          caption: '🏠 Papan monopoli mini. Buka di browser kalau kartu tidak tampil.',
          judul: '🏠 *MONOPOLI MINI*',
          cara: 'Ketuk *Lempar dadu*, beli jalan, bangun rumah kalau satu grup warna lengkap.',
        });
      }
    },
  },
};
