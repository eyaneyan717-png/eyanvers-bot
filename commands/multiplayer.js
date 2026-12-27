'use strict';
/* ============================================================================
 * MULTIPLAYER — main bareng di grup, bot jadi wasit (rombakan putaran 54)
 *
 * Pemilik bot: *"Game nya disempurnakan ikutin konsepnya dan rombak semua game
 * multiplayer."* Semua game yang bisa rame-rame sekarang lewat SATU jalan:
 *
 *   main <game>        buka lobi (ular · ludo · catur · uno · tictactoe · suit · biliar ·
 *                       monopoli · 4sejajar · kapal · reversi · dam)
 *   masuk              pemain lain gabung (2–4 orang sesuai game)
 *   gas                host memulai, giliran diundi
 *   lempar [bidak]     ular & ludo
 *   gerak e2e4         catur (O-O / O-O-O / nyerah)
 *   mp kartu merah5    uno (mp ambil · mp warna biru · mp uno)
 *   mp pilih 5         tictactoe (mp pilih batu|gunting|kertas untuk suit)
 *   mp papan           kirim papan HTML
 *   lagi               main ulang dengan pemain yang sama
 *   tutup / mundur     tutup lobi (host/owner) / keluar
 *
 * Aturan tombol: maksimal 3 per kartu, TIDAK ADA POLL (permintaan pemilik bot),
 * selalu ada jalan teks bernomor sebagai cadangan.
 * ========================================================================== */

const arena = require('../lib/arena-multi');
const { isOwner } = require('../lib/utils');

const P = (cfg) => cfg.prefix[0];
const DAFTAR_GAME = () => Object.values(arena.MESIN)
  .map((m) => `• *${m.emoji} ${m.id}* — ${m.nama} (${m.min}–${m.maks} pemain)`)
  .join('\n');

/* --------------------------- tombol (maks 3) --------------------------- */
async function kirimTombol(sock, chat, cfg, { judul, teks, tombol }) {
  try {
    return await require('../lib/interaktif-2027').kirimTombol(sock, chat, {
      judul, teks, kaki: `${cfg.botName} • wasit: bot`,
      tombol: (tombol || []).slice(0, 3),
    });
  } catch (e) {
    return { ok: false, galat: String((e && e.message) || e) };
  }
}

/** tombol sesuai keadaan lobi + game yang sedang jalan */
async function tombolLobi(sock, chat, l, cfg, m) {
  const p = P(cfg);
  const hostAtauOwner = m && (l.host === m.sender || isOwner(m.sender, cfg));
  const tombol = [];
  if (l.status === 'buka') {
    tombol.push({ label: '🤝 Masuk', id: `${p}masuk` });
    tombol.push({ label: '▶️ Gas', id: `${p}gas` });
    tombol.push(hostAtauOwner
      ? { label: '🔒 Tutup Lobi', id: `${p}tutup` }
      : { label: '🚪 Mundur', id: `${p}mundur` });
  } else if (l.status === 'jalan') {
    const aksiUtama = (l.game === 'catur' || l.game === 'biliar') ? { label: '🗺️ Papan', id: `${p}mp papan` }
      : l.game === 'connect4' ? { label: '🔴 Jatuhkan', id: `${p}mp jatuh` }
        : l.game === 'battleship' ? { label: '🚢 Tembak', id: `${p}mp tembak` }
          : l.game === 'reversi' ? { label: '⚫ Pasang', id: `${p}mp pasang` }
            : l.game === 'dam' ? { label: '⛀ Gerak', id: `${p}mp gerak` }
      : l.game === 'uno' ? { label: '🃏 Ambil', id: `${p}mp ambil` }
        : l.game === 'tictactoe' || l.game === 'suit' ? { label: '🎯 Pilih', id: `${p}mp pilih` }
          : { label: '🎲 Lempar', id: `${p}lempar` };
    tombol.push(aksiUtama);
    tombol.push({ label: '📊 Status', id: `${p}mp` });
    tombol.push(hostAtauOwner
      ? { label: '🔒 Tutup', id: `${p}tutup` }
      : { label: '🗺️ Papan', id: `${p}mp papan` });
  } else {
    tombol.push({ label: '🔁 Lagi', id: `${p}lagi` });
    tombol.push({ label: '👥 Daftar', id: `${p}main` });
  }
  const giliran = l.status === 'jalan' && l.pemain[l.giliran] ? l.pemain[l.giliran].nama : null;
  return kirimTombol(sock, m.chat, cfg, {
    judul: `${l.mesin.emoji} ${String(l.mesin.nama).toUpperCase()}`,
    teks: `${l.pemain.length}/${l.mesin.maks} pemain` +
      (l.status === 'buka' ? ' · menunggu pemain' : l.status === 'jalan' ? ` · giliran ${giliran}` : ' · selesai') +
      `\n${l.pemain.map((x, i) => `${i + 1}. ${x.nama}`).join(' · ')}` +
      (l.status === 'buka' && l.mesin.aturan
        ? `\n\n📜 Aturan ${l.mesin.nama}:\n${l.mesin.aturan.map((x) => '• ' + x).join('\n')}`
        : ''),
    tombol,
  });
}

/* --------------------- info rahasia (kartu tangan UNO) --------------------- */
async function kirimPribadi(sock, m, l) {
  if (!l || l.mesin.id !== 'uno' || l.status !== 'jalan') return { terkirim: 0, gagal: 0 };
  let terkirim = 0; let gagal = 0;
  for (let i = 0; i < l.pemain.length; i++) {
    const teks = arena.pribadi(l, i);
    if (!teks) continue;
    try {
      await sock.sendMessage(l.pemain[i].id, { text: teks });
      terkirim += 1;
    } catch (_) {
      gagal += 1;
    }
  }
  return { terkirim, gagal };
}

/** bayar hadiah koin + catat menang/kalah */
function bayarHadiah(l, db) {
  const hadiah = arena.hadiah(l);
  const daftar = [];
  try {
    for (const [jid, koin] of Object.entries(hadiah)) {
      const u = db.user(jid);
      u.money = (Number(u.money) || 0) + koin;
      if (l.pemenang != null && l.pemain[l.pemenang] && l.pemain[l.pemenang].id === jid) {
        u.menang = (Number(u.menang) || 0) + 1;
      } else {
        u.kalah = (Number(u.kalah) || 0) + 1;
      }
      daftar.push(`+${koin} 💰 → ${(l.pemain.find((p) => p.id === jid) || {}).nama || jid.split('@')[0]}`);
    }
    db.save();
  } catch (e) {
    daftar.push('(hadiah gagal dicatat: ' + String((e && e.message) || e).slice(0, 60) + ')');
  }
  return daftar;
}

function teksSelesai(l, daftarHadiah) {
  const p = l.pemain;
  if (l.pemenang != null) {
    return `🏆 *${p[l.pemenang].nama} MENANG!* 🏆\n\n` +
      `Game: ${l.mesin.emoji} ${l.mesin.nama} · ${l.pemain.length} pemain · ${l.putaran} langkah\n` +
      `Hadiah:\n${daftarHadiah.map((x) => '• ' + x).join('\n')}\n\n` +
      'Main lagi dengan orang yang sama: *lagi* · daftar game: *main*';
  }
  return `🤝 *SERI* — ${l.mesin.emoji} ${l.mesin.nama}\n\n` +
    `Hadiah:\n${daftarHadiah.map((x) => '• ' + x).join('\n')}\n\n` +
    'Main lagi: *lagi* · daftar game: *main*';
}

/* ================================ PERINTAH ================================ */
module.exports = {
  category: 'game',
  commands: [
    {
      name: 'main',
      desc: '👥 Buka lobi multiplayer (12 game: ular · ludo · catur · uno · tictactoe · suit · biliar · monopoli · 4sejajar · kapal · reversi · dam)',
      usage: 'main ular / main catur / main uno',
      alias: ['buatgame', 'lobby'],
      async run({ sock, m, args, cfg }) {
        const p = P(cfg);
        const game = (args[0] || '').toLowerCase();
        if (!game) {
          const teks =
            '👥 *MULTIPLAYER — MAIN BARENG*\n\n' +
            'Satu konsep untuk semua game rame-rame (bot jadi wasit):\n' +
            DAFTAR_GAME() + '\n\n' +
            `Cara: *${p}main <game>* → temanmu *${p}masuk* → host *${p}gas*\n` +
            `Aksi sesuai game: *${p}lempar* (ular/ludo) · *${p}gerak e2e4* (catur) · *${p}mp kartu merah5* (uno) · *${p}mp pilih 5* (tictactoe/suit)\n` +
            `Papan: *${p}mp papan* · Status: *${p}mp* · Ulang: *${p}lagi*\n\n` +
            'Semua aturan dihitung bot — tidak ada dadu/kartu di HP pemain, dan tidak ada poll.';
          return m.reply(teks);
        }
        const hasil = arena.buka(m.chat, m.sender, game, { namaHost: m.pushName || 'Host' });
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        const lewatTombol = await tombolLobi(sock, m.chat, l, cfg, m);
        if (lewatTombol && lewatTombol.ok) return;
        return sock.sendMessage(m.chat, {
          text:
            `${l.mesin.emoji} *LOBI ${String(l.mesin.nama).toUpperCase()} DIBUKA*\n\n` +
            `Host: *${m.pushName || 'kamu'}*\n` +
            `Pemain (${l.pemain.length}/${l.mesin.maks}): ${l.pemain.map((x) => x.nama).join(', ')}\n\n` +
            `• Teman lain ketik *${p}masuk* untuk ikut\n` +
            `• Host ketik *${p}gas* kalau sudah cukup (min ${l.mesin.min} pemain)\n` +
            `• Batalkan: *${p}mp batal* · tutup: *${p}tutup*\n\n` +
            `📜 Aturan ${l.mesin.nama}:\n${(l.mesin.aturan || []).map((x) => '• ' + x).join('\n')}`,
        }, { quoted: m.raw });
      },
    },

    {
      name: 'masuk',
      desc: '🤝 Gabung lobi multiplayer yang sedang dibuka',
      usage: 'masuk',
      async run({ sock, m, cfg }) {
        const p = P(cfg);
        const hasil = arena.masuk(m.chat, m.sender, m.pushName || `Pemain`);
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        await m.reply(
          `✅ *${m.pushName || 'Kamu'}* ikut main *${l.mesin.nama}*\n\n` +
          `Pemain (${l.pemain.length}/${l.mesin.maks}): ${l.pemain.map((x) => x.nama).join(', ')}\n` +
          `Host mulai dengan *${p}gas* · keluar: *${p}mundur*`
        );
        return tombolLobi(sock, m.chat, l, cfg, m);
      },
    },

    {
      name: 'gas',
      desc: '▶️ Mulai game multiplayer (khusus host)',
      usage: 'gas',
      alias: ['mulaimulti'],
      async run({ sock, m, cfg }) {
        const p = P(cfg);
        const l0 = arena.ambil(m.chat);
        if (!l0) return m.reply('Belum ada lobi. Buka dulu: *' + p + 'main ular*');
        const hasil = arena.mulai(m.chat, m.sender, { owner: isOwner(m.sender, cfg) });
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        const priv = await kirimPribadi(sock, m, l);
        const catatanPriv = l.mesin.id === 'uno'
          ? (priv.terkirim ? `\n🖐️ Kartu tangan dikirim ke DM (${priv.terkirim} pemain).` +
            (priv.gagal ? ` ⚠️ ${priv.gagal} pemain tidak bisa di-DM — buka chat pribadi ke bot.` : '')
            : '\n⚠️ Kartu gagal dikirim ke DM — minta pemain membuka chat pribadi ke bot, lalu *' + p + 'mp kartu*.')
          : '';
        const kartu = await tombolLobi(sock, m.chat, l, cfg, m);
        return sock.sendMessage(m.chat, {
          text:
            `🎮 *${String(l.mesin.nama).toUpperCase()} DIMULAI!*\n\n` +
            l.pemain.map((x, i) => `${i + 1}. ${x.nama}`).join('\n') +
            `\n\n🎯 Giliran pertama: *${l.pemain[l.giliran].nama}*` +
            `\n⏳ Batas tiap giliran: ${arena.DETIK_GILIRAN}s (lewat = dilewati otomatis)` +
            catatanPriv + '\n\n' +
            l.mesin.ringkas(l.state, l.pemain, l.giliran) +
            `\n\nPapan: *${p}mp papan*` +
            (kartu && kartu.ok ? '' : '\n\n(ketuk tombol di pesan lobi untuk aksi cepat)'),
        }, { quoted: m.raw });
      },
    },

    {
      name: 'lempar',
      desc: '🎲 Lempar dadu / gerakkan bidak (ular & ludo)',
      usage: 'lempar / lempar 2 (pilih bidak)',
      async run({ sock, m, args, cfg }) {
        const p = P(cfg);
        const bidak = args[0] ? Number(args[0]) - 1 : undefined;
        const hasil = arena.aksi(m.chat, m.sender, { jenis: 'lempar', bidak });
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        if (hasil.galat) {
          return m.reply('⚠️ ' + (hasil.hasil.log || []).join('\n') + `\nGiliran masih *${l.pemain[l.giliran].nama}*.`);
        }
        const h = hasil.hasil;
        const kepala = `🎲 *${hasil.pemain.nama}* lempar **${hasil.dadu}**`;
        const badan = (h.log || []).map((x) => '• ' + x).join('\n');
        if (l.status === 'selesai') {
          const daftar = bayarHadiah(l, require('../lib/database'));
          return sock.sendMessage(m.chat, { text: `${kepala}\n${badan}\n\n${teksSelesai(l, daftar)}` }, { quoted: m.raw });
        }
        const giliran = l.pemain[l.giliran];
        if (l.mesin.id === 'monopoli') {
          return sock.sendMessage(m.chat, {
            text: `${kepala}\n${badan}\n\n` + l.mesin.ringkas(l.state, l.pemain, l.giliran),
          }, { quoted: m.raw });
        }
        return sock.sendMessage(m.chat, {
          text: `${kepala}\n${badan}` +
            (h.lemparLagi ? '\n🎉 dapat 6 — lempar lagi!' : '') +
            `\n\n➡️ Giliran: *${giliran ? giliran.nama : '-'}* (sisa ${arena.sisaGiliran(l)}s)` +
            `\nKetik *${p}lempar* · papan: *${p}mp papan*`,
        }, { quoted: m.raw });
      },
    },

    {
      name: 'gerak',
      desc: '♟️ Langkah catur di arena (gerak e2e4 / O-O / nyerah)',
      usage: 'gerak e2e4',
      alias: ['langkah', 'mov'],
      async run({ sock, m, args, cfg }) {
        const p = P(cfg);
        const nilai = (args || []).join(' ').trim();
        if (!nilai) return m.reply('✍️ Contoh: *gerak e2e4* · promosi: *gerak e7e8q* · rokade: *gerak O-O* · menyerah: *nyerah*');
        const hasil = arena.aksi(m.chat, m.sender, { jenis: 'gerak', nilai });
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        if (hasil.galat) {
          return m.reply('⚠️ ' + (hasil.hasil.log || []).join('\n') + `\nGiliran masih *${l.pemain[l.giliran].nama}*.`);
        }
        const h = hasil.hasil;
        if (l.status === 'selesai') {
          const daftar = bayarHadiah(l, require('../lib/database'));
          return sock.sendMessage(m.chat, {
            text: `♟️ ${(h.log || []).join('\n')}\n\n${teksSelesai(l, daftar)}`,
          }, { quoted: m.raw });
        }
        return sock.sendMessage(m.chat, {
          text: `♟️ *${hasil.pemain.nama}*: ${(h.log || []).join('\n')}\n\n` +
            l.mesin.ringkas(l.state, l.pemain, l.giliran) +
            `\n\nPapan: *${p}mp papan*`,
        }, { quoted: m.raw });
      },
    },

    {
      name: 'lagi',
      desc: '🔁 Main ulang di lobi yang sama (pemain tetap)',
      usage: 'lagi',
      alias: ['rematch', 'ulangi'],
      async run({ sock, m, cfg }) {
        const p = P(cfg);
        const l0 = arena.ambil(m.chat);
        if (!l0) return m.reply('Tidak ada lobi di chat ini. Buka baru: *' + p + 'main ular*');
        if (l0.status !== 'selesai') return m.reply('Game masih jalan. Selesaikan dulu ya.');
        if (l0.host !== m.sender && !isOwner(m.sender, cfg)) {
          return m.reply('Hanya *host* atau owner yang bisa memulai main ulang.');
        }
        l0.status = 'buka';
        l0.state = null;
        l0.pemenang = null;
        l0.seri = false;
        l0.dibuat = Date.now();
        const hasil = arena.mulai(m.chat, m.sender, { owner: true });
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        await kirimPribadi(sock, m, l);
        return sock.sendMessage(m.chat, {
          text: `🔁 *MAIN ULANG — ${String(l.mesin.nama).toUpperCase()}*\n\n` +
            l.mesin.ringkas(l.state, l.pemain, l.giliran) +
            `\n\nPapan: *${p}mp papan*`,
        }, { quoted: m.raw });
      },
    },

    {
      name: 'nyerah',
      desc: '🏳️ Menyerah di game arena yang sedang jalan',
      usage: 'nyerah',
      async run({ m, cfg }) {
        const p = P(cfg);
        const l = arena.ambil(m.chat);
        if (!l || l.status !== 'jalan') return m.reply('Tidak ada game yang sedang jalan.');
        const hasil = arena.aksi(m.chat, m.sender, { jenis: 'gerak', nilai: 'nyerah' });
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        if (hasil.galat) return m.reply('⚠️ Menyerah hanya berlaku di catur. Untuk game lain, host bisa menutup lobi: *' + p + 'tutup*.');
        const daftar = bayarHadiah(hasil.lobi, require('../lib/database'));
        return m.reply(teksSelesai(hasil.lobi, daftar));
      },
    },

    {
      name: 'tutup',
      desc: '🔒 Tutup lobi multiplayer (host / owner)',
      usage: 'tutup',
      alias: ['tutuplobi', 'tutupmp', 'bubarkan'],
      async run({ sock, m, cfg }) {
        const p = P(cfg);
        const owner = isOwner(m.sender, cfg);
        const hasil = arena.tutup(m.chat, m.sender, { owner });
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        return m.reply(
          `🔒 *LOBI ${String(l.mesin.nama).toUpperCase()} DITUTUP*\n\n` +
          `${hasil.jumlah} pemain dikeluarkan.\n` +
          `Buka lagi kapan saja: *${p}main ${l.game}*`
        );
      },
    },

    {
      name: 'mundur',
      desc: '🚪 Keluar dari lobi multiplayer',
      usage: 'mundur',
      async run({ m, cfg }) {
        const p = P(cfg);
        const hasil = arena.mundur(m.chat, m.sender);
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        if (hasil.batal) return m.reply('🚪 Lobi bubar karena tidak ada pemain lagi.');
        const l = hasil.lobi;
        if (hasil.bubar) {
          return m.reply(`🚪 Kamu keluar. Sisa pemain kurang dari batas minimum, game *${l.mesin.nama}* dihentikan.`);
        }
        return m.reply(`🚪 Kamu keluar. Sisa pemain: ${l.pemain.map((x) => x.nama).join(', ')}\nBuka lagi: *${p}main ${l.game}*`);
      },
    },

    {
      name: 'multiplayer',
      desc: '👥 Status lobi + papan + aksi per game (mp / mp papan / mp kartu / mp pilih)',
      usage: 'mp · mp papan · mp kartu merah5 · mp ambil · mp warna biru · mp uno · mp pilih 5 · mp lewati · mp batal',
      alias: ['mp'],
      async run({ sock, m, args, cfg }) {
        const p = P(cfg);
        const sub = String(args[0] || '').toLowerCase();
        const sisa = args.slice(1).join(' ');

        /* ---- sub perintah umum ---- */
        if (sub === 'mulai' || sub === 'gas') {
          const r = arena.mulai(m.chat, m.sender, { owner: isOwner(m.sender, cfg) });
          if (r.error) return m.reply('❌ ' + r.error);
          await kirimPribadi(sock, m, r.lobi);
          return m.reply(`🎮 *${String(r.lobi.mesin.nama).toUpperCase()} DIMULAI!*\n\n` +
            r.lobi.mesin.ringkas(r.lobi.state, r.lobi.pemain, r.lobi.giliran));
        }
        if (sub === 'batal') {
          const hasil = arena.batal(m.chat);
          return m.reply(hasil.error ? '❌ ' + hasil.error : '🛑 Lobi dibatalkan.');
        }

        const l = arena.ambil(m.chat);
        if (!l) {
          return m.reply(
            '👥 *MULTIPLAYER* — belum ada lobi di chat ini.\n\n' + DAFTAR_GAME() +
            `\n\nGame arena: ular · ludo · catur · uno · tictactoe · suit · biliar · monopoli ·\n` +
            `4sejajar · kapal · reversi · dam\n` +
            `\nBuka lobi: *${p}main <game>*\nSetelah itu: *${p}masuk* → *${p}gas*\n` +
            `Aksi per game: *lempar* (ular/ludo/monopoli) · *gerak e2e4* (catur) · *mp kartu merah5* (uno) · ` +
            `*mp pilih 5* (tictactoe/suit) · *mp tembak 30 7* (biliar) · *mp beli/lewat/bangun/tawar* (monopoli)\n` +
            `*mp jatuh 4* (4sejajar) · *mp tembak B7* (kapal) · *mp pasang d3* (reversi) · *mp gerak c3-d4* (dam)`
          );
        }

        if (sub === 'papan') {
          if (l.status === 'buka') return m.reply('Papan muncul setelah game dimulai (*' + p + 'gas*).');
          const html = arena.papanHtml(l);
          return sock.sendMessage(m.chat, {
            document: Buffer.from(html),
            mimetype: 'text/html',
            fileName: `papan-${l.game}.html`,
            caption: `🗺️ Papan *${l.mesin.nama}* · ${l.pemain.length} pemain · giliran *${l.pemain[l.giliran] ? l.pemain[l.giliran].nama : '-'}*` +
              (l.status === 'selesai' ? '\n(game sudah selesai)' : ''),
          }, { quoted: m.raw });
        }

        if (sub === 'lewati') {
          const r = arena.lewatkan(l, 'dilewati oleh pemain');
          if (r.error) return m.reply('❌ ' + r.error);
          return m.reply((r.log || []).join('\n') + `\n\nGiliran: *${l.pemain[l.giliran] ? l.pemain[l.giliran].nama : '-'}*`);
        }

        /* ---- aksi khas game ---- */
        const AKSI_UNO = ['kartu', 'main', 'ambil', 'warna', 'uno'];
        const AKSI_PILIH = ['pilih', 'kotak'];

        if (AKSI_UNO.includes(sub)) {
          if (l.mesin.id !== 'uno') return m.reply('❌ Aksi itu untuk *UNO*. Game sekarang: ' + l.mesin.nama + '.');
          if (l.status !== 'jalan') return m.reply('Game belum jalan — host ketik *' + p + 'gas*.');
          const hasil = arena.aksi(m.chat, m.sender, { jenis, nilai: sisa });
          if (hasil.error) return m.reply('❌ ' + hasil.error);
          const ll = hasil.lobi;
          if (hasil.galat) return m.reply('⚠️ ' + (hasil.hasil.log || []).join('\n'));
          const priv = await kirimPribadi(sock, m, ll);
          if (ll.status === 'selesai') {
            const daftar = bayarHadiah(ll, require('../lib/database'));
            const sisaKartu = ll.pemain.map((x, i) => `• ${x.nama}: ${ll.state.tangan[i].length} kartu`).join('\n');
            return sock.sendMessage(m.chat, {
              text: `🃏 ${(hasil.hasil.log || []).join('\n')}\n${sisaKartu}\n\n${teksSelesai(ll, daftar)}`,
            }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, {
            text: `🃏 *${hasil.pemain.nama}*: ${(hasil.hasil.log || []).join('\n')}\n\n` +
              ll.mesin.ringkas(ll.state, ll.pemain, ll.giliran) +
              (priv.terkirim ? '\n\n🖐️ kartu terbaru sudah dikirim ke DM.' : '\n\n⚠️ kartu DM gagal terkirim.') +
              `\nPapan: *${p}mp papan*`,
          }, { quoted: m.raw });
        }

        if (AKSI_PILIH.includes(sub)) {
          if (!['tictactoe', 'suit'].includes(l.mesin.id)) {
            return m.reply('❌ Aksi itu untuk *tictactoe* / *suit*. Game sekarang: ' + l.mesin.nama + '.');
          }
          if (l.status !== 'jalan') return m.reply('Game belum jalan — host ketik *' + p + 'gas*.');
          const hasil = arena.aksi(m.chat, m.sender, { jenis: 'pilih', nilai: sisa });
          if (hasil.error) return m.reply('❌ ' + hasil.error);
          const ll = hasil.lobi;
          if (hasil.galat) return m.reply('⚠️ ' + (hasil.hasil.log || []).join('\n'));
          if (ll.status === 'selesai') {
            const daftar = bayarHadiah(ll, require('../lib/database'));
            return sock.sendMessage(m.chat, {
              text: `🎯 ${(hasil.hasil.log || []).join('\n')}\n\n${teksSelesai(ll, daftar)}`,
            }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, {
            text: `🎯 ${(hasil.hasil.log || []).join('\n')}\n\n` +
              ll.mesin.ringkas(ll.state, ll.pemain, ll.giliran) +
              `\n\nPapan: *${p}mp papan*`,
          }, { quoted: m.raw });
        }

        /* ---- aksi papan generik (4 sejajar / tembak kapal / reversi / dam) ---- */
        const AKSI_PAPAN = { jatuh: 'connect4', tembak: 'battleship', pasang: 'reversi', gerak: 'dam' };
        if (AKSI_PAPAN[sub]) {
          if (l.mesin.id !== AKSI_PAPAN[sub]) {
            return m.reply('❌ *' + sub + '* untuk *' + l.mesin.nama + '*? Bukan. Game sekarang: ' +
              l.mesin.nama + ' → ' + arena.caraMain(l) + '.');
          }
          if (l.status === 'selesai') {
            return m.reply('🏁 Game *' + l.mesin.nama + '* sudah selesai. Main lagi: *' + p + 'lagi* · ganti game: *' + p + 'main <game>*');
          }
          if (l.status !== 'jalan') return m.reply('Game belum jalan — host ketik *' + p + 'gas*.');
          const hasil = arena.aksi(m.chat, m.sender, { jenis: sub, nilai: sisa });
          if (hasil.error) return m.reply('❌ ' + hasil.error);
          const ll = hasil.lobi;
          if (hasil.galat) return m.reply('⚠️ ' + (hasil.hasil.log || []).join('\n'));
          if (ll.status === 'selesai') {
            const daftar = bayarHadiah(ll, require('../lib/database'));
            return sock.sendMessage(m.chat, {
              text: `${ll.mesin.emoji} ${(hasil.hasil.log || []).join('\n')}\n\n${teksSelesai(ll, daftar)}`,
            }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, {
            text: `${ll.mesin.emoji} ${(hasil.hasil.log || []).join('\n')}\n\n` +
              ll.mesin.ringkas(ll.state, ll.pemain, ll.giliran) +
              `\n\nPapan: *${p}mp papan*`,
          }, { quoted: m.raw });
        }

        /* ---- biliar: taruh bola putih (setelah foul) ---- */
        if (sub === 'taruh') {
          if (l.mesin.id !== 'biliar') return m.reply('❌ *taruh* hanya untuk biliar.');
          if (l.status !== 'jalan') return m.reply('Game belum jalan — host ketik *' + p + 'gas*.');
          const hasil = arena.aksi(m.chat, m.sender, { jenis: 'taruh', nilai: sisa });
          if (hasil.error) return m.reply('❌ ' + hasil.error);
          return m.reply('✋ ' + (hasil.hasil.log || []).join('\n') +
            '\nSekarang: *' + p + 'mp tembak <sudut> <kekuatan>*');
        }

        /* ---- biliar: tembak ---- */
        if (sub === 'tembak') {
          if (l.mesin.id !== 'biliar') return m.reply('❌ *tembak* hanya untuk biliar. Game sekarang: ' + l.mesin.nama + '.');
          if (l.status !== 'jalan') return m.reply('Game belum jalan — host ketik *' + p + 'gas*.');
          const hasil = arena.aksi(m.chat, m.sender, { jenis: 'tembak', nilai: sisa });
          if (hasil.error) return m.reply('❌ ' + hasil.error);
          const ll = hasil.lobi;
          if (hasil.galat) return m.reply('⚠️ ' + (hasil.hasil.log || []).join('\n'));
          if (ll.status === 'selesai') {
            const daftar = bayarHadiah(ll, require('../lib/database'));
            return sock.sendMessage(m.chat, {
              text: `🎱 ${(hasil.hasil.log || []).join('\n')}\n\n${teksSelesai(ll, daftar)}`,
            }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, {
            text: `🎱 *${hasil.pemain.nama}*: ${(hasil.hasil.log || []).join('\n')}\n\n` +
              ll.mesin.ringkas(ll.state, ll.pemain, ll.giliran) + `\n\nPapan: *${p}mp papan*`,
          }, { quoted: m.raw });
        }

        /* ---- monopoli: beli / lewat / tawar / bangun / jual / gadai / tebus / bayar ---- */
        if (['beli', 'lewat', 'tawar', 'bangun', 'jual', 'gadai', 'tebus', 'bayar', 'bangkrut'].includes(sub)) {
          if (l.mesin.id !== 'monopoli') return m.reply('❌ Aksi itu untuk monopoli. Game sekarang: ' + l.mesin.nama + '.');
          if (l.status === 'selesai') {
            return m.reply('🏁 Game *' + l.mesin.nama + '* sudah selesai. Main lagi: *' + p + 'lagi* · ganti game: *' + p + 'main <game>*');
          }
          if (l.status !== 'jalan') return m.reply('Game belum jalan — host ketik *' + p + 'gas*.');
          const hasil = arena.aksi(m.chat, m.sender, { jenis: sub, nilai: sisa });
          if (hasil.error) return m.reply('❌ ' + hasil.error);
          const ll = hasil.lobi;
          if (hasil.galat) return m.reply('⚠️ ' + (hasil.hasil.log || []).join('\n'));
          if (ll.status === 'selesai') {
            const daftar = bayarHadiah(ll, require('../lib/database'));
            return sock.sendMessage(m.chat, {
              text: `🏘️ ${(hasil.hasil.log || []).join('\n')}\n\n${teksSelesai(ll, daftar)}`,
            }, { quoted: m.raw });
          }
          return sock.sendMessage(m.chat, {
            text: `🏘️ ${(hasil.hasil.log || []).join('\n')}\n\n` +
              ll.mesin.ringkas(ll.state, ll.pemain, ll.giliran),
          }, { quoted: m.raw });
        }

        /* ---- default: status + tombol ---- */
        await m.reply(arena.teksStatus(l));
        return tombolLobi(sock, m.chat, l, cfg, m);
      },
    },
  ],
};
