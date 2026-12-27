'use strict';
/* ============ MULTIPLAYER: main bareng di grup (wasit: bot) ============ */
const arena = require('../lib/arena-multi');
const { isOwner } = require('../lib/utils');

/* Tombol lobi — maksimal 3 (batas WhatsApp). "Tutup Lobi" hanya muncul
   untuk host / owner; pemain lain tidak melihat tombol yang pasti ditolak. */
async function tombolLobi(sock, chat, l, cfg, m) {
  const p = cfg.prefix[0];
  const hostAtauOwner = m && (l.host === m.sender || isOwner(m.sender, cfg));
  const tombol = [];
  if (l.status === 'buka') {
    tombol.push({ label: '🤝 Masuk', id: `${p}masuk` });
    tombol.push({ label: '▶️ Gas', id: `${p}gas` });
    if (hostAtauOwner) tombol.push({ label: '🔒 Tutup Lobi', id: `${p}tutup` });
    else tombol.push({ label: '🚪 Mundur', id: `${p}mundur` });
  } else {
    tombol.push({ label: '🎲 Lempar', id: `${p}lempar` });
    tombol.push({ label: '🗺️ Papan', id: `${p}mp papan` });
    if (hostAtauOwner) tombol.push({ label: '🔒 Tutup Lobi', id: `${p}tutup` });
    else tombol.push({ label: '👥 Status', id: `${p}mp` });
  }
  try {
    return await require('../lib/interaktif-2027').kirimTombol(sock, chat, {
      judul: `${l.mesin.emoji || '🎮'} ${String(l.mesin.nama || '').toUpperCase()}`,
      teks: `${l.pemain.length}/${l.mesin.maks} pemain${l.status === 'buka'
        ? ' · menunggu pemain' : ' · sedang jalan'}\n${l.pemain.map((x, i) => `${i + 1}. ${x.nama}`).join(' · ')}`,
      kaki: `${cfg.botName} • wasit: bot`,
      tombol: tombol.slice(0, 3),
    });
  } catch (_) { return { ok: false }; }
}

let n = 0;
function namaUnik() { n += 1; return 'P' + n; }

module.exports = {
  category: 'game',
  commands: [
    {
      name: 'main',
      desc: '👥 Buka lobi multiplayer (ular / ludo) — main bareng di grup',
      usage: 'main ular / main ludo',
      alias: ['buatgame', 'lobby'],
      async run({ sock, m, args, cfg }) {
        const p = cfg.prefix[0];
        const game = (args[0] || '').toLowerCase();
        if (!game) {
          return m.reply(
            '👥 *MULTIPLAYER — MAIN BARENG*\n\n' +
            'Game yang bisa rame-rame:\n' +
            `• *${p}main ular* — 2–4 pemain, dadu, tangga & ular\n` +
            `• *${p}main ludo*  — 2–4 pemain, 4 bidak, bisa makan bidak lawan\n\n` +
            `Cara: *${p}main <game>* → temanmu *${p}masuk* → host *${p}gas*\n` +
            `Giliran? ketik *${p}lempar*.\n\n` +
            'Bot jadi wasit: dadu, tangkapan bidak, dan pemenang dihitung di server.'
          );
        }
        const hasil = arena.buka(m.chat, m.sender, game);
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        /* kartu + TOMBOL: Masuk · Gas · Tutup Lobi (host/owner) */
        const lewatTombol = await tombolLobi(sock, m.chat, l, cfg, m);
        if (lewatTombol && lewatTombol.ok) return;
        return sock.sendMessage(m.chat, {
          text:
            `${l.mesin.emoji} *LOBI ${l.mesin.nama.toUpperCase()} DIBUKA*\n\n` +
            `Host: *${m.pushName || 'kamu'}*\n` +
            `Pemain (${l.pemain.length}/${l.mesin.maks}): ${l.pemain.map((x) => x.nama).join(', ')}\n\n` +
            `• Teman lain ketik *${p}masuk* untuk ikut\n` +
            `• Host ketik *${p}gas* kalau sudah cukup (min ${l.mesin.min} pemain)\n` +
            `• Batalkan: *${p}mp batal*`,
        }, { quoted: m.raw });
      },
    },
    {
      name: 'masuk',
      desc: '🤝 Gabung lobi multiplayer yang sedang dibuka',
      usage: 'masuk',
      async run({ sock, m, args, cfg }) {
        const p = cfg.prefix[0];
        const hasil = arena.masuk(m.chat, m.sender, m.pushName || namaUnik());
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        await m.reply(
          `✅ *${m.pushName || 'Kamu'}* ikut main *${l.mesin.nama}*\n\n` +
          `Pemain (${l.pemain.length}/${l.mesin.maks}): ${l.pemain.map((x) => x.nama).join(', ')}\n` +
          `Host mulai dengan *${p}gas* · host bisa menutup lobi dengan *${p}tutup*.`
        );
        return tombolLobi(sock, m.chat, l, cfg, m);
      },
    },
    {
      name: 'gas',
      desc: '▶️ Mulai game multiplayer (khusus host)',
      usage: 'gas',
      alias: ['mulaimulti'],
      async run({ sock, m, args, cfg }) {
        const l0 = arena.ambil(m.chat);
        const p = cfg.prefix[0];
        if (!l0) return m.reply('Belum ada lobi. Buka dulu: *' + p + 'main ular*');
        const hasil = arena.mulai(m.chat, m.sender);
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        return sock.sendMessage(m.chat, {
          text:
            `🎮 *${l.mesin.nama.toUpperCase()} DIMULAI!*\n\n` +
            l.pemain.map((x, i) => `${i + 1}. ${x.nama}`).join('\n') +
            `\n\n🎯 Giliran pertama: *${l.pemain[l.giliran].nama}*\n` +
            `Ketik *${p}lempar* untuk melempar dadu.\n` +
            `Lihat papan: *${p}mp papan*`,
        }, { quoted: m.raw });
      },
    },
    {
      name: 'lempar',
      desc: '🎲 Lempar dadu / gerakkan bidak (sesuai giliran)',
      usage: 'lempar / lempar <nomor bidak> (ludo)',
      async run({ sock, m, args, cfg }) {
        const p = cfg.prefix[0];
        const bidak = args[0] ? Number(args[0]) - 1 : undefined;
        const hasil = arena.lempar(m.chat, m.sender, { bidak });
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        const l = hasil.lobi;
        const h = hasil.hasil;

        if (h.selesai) {
          return sock.sendMessage(m.chat, {
            text:
              `🏆 *${l.pemain[h.pemenang].nama} MENANG!* 🏆\n\n` +
              `🎲 dadu terakhir: ${hasil.dadu}\n` +
              h.log.map((x) => '• ' + x).join('\n') +
              `\n\nMain lagi? *${p}main ${l.game}*`,
          }, { quoted: m.raw });
        }

        const giliran = l.pemain[l.giliran] ? l.pemain[l.giliran].nama : '-';
        return sock.sendMessage(m.chat, {
          text:
            `🎲 *${l.pemain[l.riwayat.length ? l.riwayat.length - 1 : 0].nama}* lempar *${hasil.dadu}*\n` +
            h.log.map((x) => '• ' + x).join('\n') +
            (h.lemparLagi ? '\n🎉 dapat 6, lempar lagi!' : '') +
            `\n\n➡️ Giliran: *${giliran}*\nKetik *${p}lempar* · papan: *${p}mp papan*`,
        }, { quoted: m.raw });
      },
    },
    {
      name: 'tutup',
      desc: '🔒 Tutup lobi multiplayer (host / owner)',
      usage: 'tutup',
      alias: ['tutuplobi', 'tutupmp', 'bubarkan'],
      async run({ sock, m, cfg }) {
        const p = cfg.prefix[0];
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
        const p = cfg.prefix[0];
        const hasil = arena.mundur(m.chat, m.sender);
        if (hasil.error) return m.reply('❌ ' + hasil.error);
        if (hasil.batal) return m.reply('🚪 Lobi bubar karena tidak ada pemain lagi.');
        const l = hasil.lobi;
        return m.reply(`🚪 Kamu keluar. Sisa pemain: ${l.pemain.map((x) => x.nama).join(', ')}\nBuka lagi: *${p}main ${l.game}*`);
      },
    },
    {
      name: 'multiplayer',
      desc: '👥 Status lobi multiplayer + papan + bantuan',
      usage: 'mp / mp papan / mp batal',
      alias: ['mp'],
      async run({ sock, m, args, cfg }) {
        const p = cfg.prefix[0];
        const sub = (args[0] || '').toLowerCase();
        const l = arena.ambil(m.chat);

        if (sub === 'mulai' || sub === 'gas') {
          const r = arena.mulai(m.chat, m.sender);
          if (r.error) return m.reply('❌ ' + r.error);
          const g = r.lobi;
          return m.reply(`🎮 *${g.mesin.nama.toUpperCase()} DIMULAI!*\n\n` +
            g.pemain.map((x, i) => `${i + 1}. ${x.nama}`).join('\n') +
            `\n\n🎯 Giliran pertama: *${g.pemain[g.giliran].nama}*\nKetik *${p}lempar*.`);
        }
        if (sub === 'batal') {
          const hasil = arena.batal(m.chat);
          return m.reply(hasil.error ? '❌ ' + hasil.error : '🛑 Lobi dibatalkan.');
        }
        if (!l) {
          return m.reply(
            '👥 *MULTIPLAYER*\n\nBelum ada lobi di chat ini.\n\n' +
            `• *${p}main ular* — 2–4 pemain\n• *${p}main ludo* — 2–4 pemain\n\n` +
            `Setelah itu: *${p}masuk* → *${p}gas* → *${p}lempar*`
          );
        }
        if (sub === 'papan') {
          if (l.status !== 'jalan') return m.reply('Papan muncul setelah game dimulai (*' + p + 'gas*).');
          const html = arena.papanHtml(l);
          return sock.sendMessage(m.chat, {
            document: Buffer.from(html),
            mimetype: 'text/html',
            fileName: `papan-${l.game}.html`,
            caption: `🗺️ Papan *${l.mesin.nama}* · ${l.pemain.length} pemain · giliran *${l.pemain[l.giliran] ? l.pemain[l.giliran].nama : '-'}*`,
          }, { quoted: m.raw });
        }

        const sisa = arena.sisaDetik(l);
        let teks = `${l.mesin.emoji} *${l.mesin.nama.toUpperCase()}* — ${l.status === 'jalan' ? 'sedang jalan' : 'menunggu pemain'}\n\n`;
        teks += `Host: ${l.pemain.find((x) => x.id === l.host)?.nama || '-'}\n`;
        teks += `Pemain (${l.pemain.length}/${l.mesin.maks}):\n`;
        l.pemain.forEach((x, i) => {
          const tanda = l.status === 'jalan' && l.giliran === i ? ' ← giliran' : '';
          teks += `${i + 1}. ${x.nama}${tanda}\n`;
        });
        if (l.status === 'buka') teks += `\n⏳ Lobi batal sendiri dalam ${sisa}s.\n*${p}masuk* untuk ikut · *${p}gas* untuk mulai · *${p}tutup* menutup lobi`;
        else teks += `\n*${p}lempar* saat giliranmu · *${p}mp papan* lihat papan · *${p}tutup* menutup lobi`;
        await m.reply(teks);
        return tombolLobi(sock, m.chat, l, cfg, m);
      },
    },
  ],
};
