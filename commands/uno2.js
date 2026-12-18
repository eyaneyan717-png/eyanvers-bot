'use strict';
/* ============================================================================
 * `.uno` BARU — lobby di grup, main kartu lewat DM
 *
 * Alur:
 *   GRUP : .uno start            -> buat lobby (varian klasik)
 *          .uno start flip       -> lobby UNO FLIP! (112 kartu, 2 sisi)
 *          .uno start nomercy    -> lobby UNO Show 'em NO MERCY (168 kartu)
 *          .uno start bot        -> langsung lawan 1 bot (normal)
 *          .uno start bot 2 easy -> 2 bot, tingkat mudah
 *          .uno start flip bot 3 -> UNO Flip lawan 3 bot
 *          .uno varian           -> lihat 3 varian (dengan gambar)
 *          .uno join             -> teman gabung
 *          .uno mulai            -> host memulai (kartu dibagi ke DM)
 *   DM   : .uno kartu            -> lihat kartu
 *          .uno p merah5         -> mainkan kartu (nama kartu, bukan nomor)
 *          .uno p +4 biru        -> wild +4 + pilih warna sekaligus
 *          .uno p merah7 lawan 2 -> No Mercy: tukar tangan dengan pemain #2
 *          .uno warna biru       -> pilih warna setelah main wild
 *          .uno d                -> ambil 1 kartu
 *          .uno lewati           -> lewati giliran (setelah ambil)
 *          .uno                 -> panduan singkat
 *   GRUP : .uno (.uno status)    -> keadaan meja (tanpa membuka kartu siapa pun)
 *          .uno stack on/off     -> house rule stacking (default OFF, aturan resmi)
 *          .uno stop             -> hentikan game di grup ini
 * ========================================================================== */
const cfg = require('../config');
const { Uno2 } = require('../lib/uno2');
const unog = require('../lib/uno-gambar');   // gambar varian (klasik/flip/nomercy)

/* chat grup -> { game, host } */
const sesi = new Map();

function diGrup(jid) { return /@g\.us$/i.test(String(jid || '')); }

function cariSesiPemain(jid) {
  for (const [chat, s] of sesi) {
    if (s.game && !s.game.selesai && s.game.pemain.some(p => p.jid === jid && !p.bot)) return { chat, sesi: s };
  }
  return null;
}

function stopUno(chat) {
  const s = sesi.get(chat);
  if (!s) return false;
  try { s.game.batal(); } catch (_) {}
  sesi.delete(chat);
  return true;
}

/** dipakai .stopgame supaya game UNO baru ikut berhenti */
function stopSemuaUno() {
  let n = 0;
  for (const chat of [...sesi.keys()]) if (stopUno(chat)) n++;
  return n;
}

const P = () => cfg.prefix[0];

const PANDUAN =
  `🃏 *CARA MAIN UNO* (aturan resmi + main lewat DM)\n` +
  `━━━━━━━━━━━━━━━━━━━━\n\n` +
  `*Di grup ini:*\n` +
  `• *${P()}uno start* — buat lobby (teman: *${P()}uno join*)\n` +
  `• *${P()}uno mulai* — host membagikan kartu\n` +
  `• *${P()}uno start bot* — langsung lawan bot\n` +
  `• *${P()}uno start bot 2 easy* — 2 bot, tingkat mudah\n\n` +
  `*Pilih varian* (tambahkan di belakang start):\n` +
  `• *${P()}uno start* — UNO klasik 108 kartu\n` +
  `• *${P()}uno start flip* — *UNO FLIP!* 112 kartu dua sisi (Terang/Gelap)\n` +
  `• *${P()}uno start nomercy* — *UNO Show 'em NO MERCY* 168 kartu\n` +
  `  Contoh lawan bot: *${P()}uno start flip bot 2*, *${P()}uno start nomercy bot*\n\n` +
  `*Di DM bot (rahasia, lawan tidak lihat):*\n` +
  `• *${P()}uno kartu* — lihat kartu tanganmu\n` +
  `• *${P()}uno p merah5* — mainkan kartu merah 5\n` +
  `• *${P()}uno p biru +2* / *${P()}uno p hijau skip* / *${P()}uno p balik kuning*\n` +
  `• *${P()}uno p wild* lalu *${P()}uno warna biru*\n` +
  `• *${P()}uno p +4 biru* — wild +4 sekaligus pilih warna\n` +
  `• *${P()}uno d* — ambil kartu\n` +
  `• *${P()}uno lewati* — lewati giliran\n\n` +
  `*Aturan yang dipakai:*\n` +
  `• cocokkan *warna* atau *angka/simbol*\n` +
  `• *+4 hanya boleh* kalau kamu tidak punya kartu warna aktif (resmi)\n` +
  `• *+2/skip/balik* = lawan ambil/kehilangan giliran; balik di 2 pemain = skip\n` +
  `• sisa 1 kartu *wajib bilang UNO* — ketik \`uno p merah5 uno\`\n` +
  `• stacking *tidak* aktif di klasik (bukan aturan resmi) — host bisa *${P()}uno stack on*\n\n` +
  `*Lihat gambar varian:* *${P()}uno varian*\n` +
  `*Lihat kartu meja:* *${P()}uno meja*\n\n` +
  `*Kartu khusus per varian:*\n` +
  `• *FLIP* — kartu *flip* membalik sisi semua kartu. Terang: *draw one*, *wild draw 2*.\n` +
  `  Gelap: *draw five*, *skip semua*, *wild draw color* (tarik sampai dapat warna).\n` +
  `  Wild draw 2 / draw color cuma boleh kalau tanganmu tak punya warna aktif.\n` +
  `• *NO MERCY* — *+2 +4 +6 +10*, *wild reverse +4*, *roulette warna*, *buang semua*,\n` +
  `  *skip semua*, *7* tukar tangan (*uno p merah7 lawan 2*), *0* serahkan tangan.\n` +
  `  Kartu tarik boleh *ditumpuk* (nilai >= kartu terakhir) — gagal tangkis = ambil semua.\n` +
  `  Tangan sampai *25 kartu = gugur*; pemain terakhir yang bertahan menang.`;

module.exports = {
  category: 'game',
  commands: {
    uno: {
      name: 'uno',
      category: 'game',
      /* generasi ke-2: menang atas implementasi lama saat registry menggabungkan
         perintah bernama sama (lihat skor di commands/index.js) */
      baru: true,
      desc: '🃏 UNO aturan resmi (klasik / FLIP! / No Mercy) — lobby di grup, kartu di DM',
      usage: 'uno start [flip|nomercy]|join|mulai|status|stop  •  di DM: uno p merah5 / uno d',
      alias: ['unobaru', 'unocard'],
      async run({ sock, m, args }) {
        const teks = String((args || []).join(' ') || '').trim();
        const kata = teks.toLowerCase().split(/\s+/).filter(Boolean);
        const sub = kata[0] || '';
        const kirim = async (jid, isi) => {
          if (!jid) return null;
          /* `isi` teks biasa, atau { image, caption } untuk gambar tangan */
          const pesan = (typeof isi === 'string' || isi === undefined) ? { text: String(isi || '') } : isi;
          try { return await sock.sendMessage(jid, pesan); } catch (_) { return null; }
        };

        /* ================= AKSI DI DM ================= */
        if (!diGrup(m.chat)) {
          const ketemu = cariSesiPemain(m.sender);
          if (!ketemu) {
            return m.reply(`🃏 Belum ada permainan UNO yang kamu ikuti.\n\nGame dibuat *di grup*: ketik *${P()}uno start* di grup, lalu *${P()}uno join*.\n\n${PANDUAN}`);
          }
          const g = ketemu.sesi.game;
          const game = {
            p: () => g.mainkan(m.sender, kata.slice(1).join(' '), null),
            main: () => g.mainkan(m.sender, kata.slice(1).join(' '), null),
            mainkan: () => g.mainkan(m.sender, kata.slice(1).join(' '), null),
            d: () => g.ambil(m.sender),
            ambil: () => g.ambil(m.sender),
            draw: () => g.ambil(m.sender),
            warna: () => g.pilihWarna(m.sender, kata[1] || ''),
            kartu: async () => { await g.kirimKartu(g.pemain.find(p => p.jid === m.sender), 'kamu minta'); return { ok: true, diam: true }; },
            hand: async () => { await g.kirimKartu(g.pemain.find(p => p.jid === m.sender), 'kamu minta'); return { ok: true, diam: true }; },
            lewati: () => g.lewati(m.sender),
            pass: () => g.lewati(m.sender),
            skip: () => g.lewati(m.sender),
            uno: async () => {
              const p = g.pemain.find(x => x.jid === m.sender);
              p._uno = true;
              return { ok: true, alasan: '🔥 Siap! Sekarang mainkan kartumu: *uno p <kartu>* (penalti UNO dilewati).' };
            },
            status: async () => ({ ok: true, alasan: g.rekap() })
          };
          const aksi = game[sub];
          let hasil;
          if (aksi) hasil = await aksi();
          else if (sub) hasil = await g.mainkan(m.sender, teks, null);   // boleh langsung "uno merah5"
          else hasil = { ok: false, alasan: PANDUAN };

          if (hasil && hasil.diam) return true;
          if (hasil && hasil.ok) {
            if (hasil.pesan) await m.reply(hasil.pesan);
            return true;
          }
          return m.reply(`⚠️ ${(hasil && hasil.alasan) || 'Perintah tidak dikenal.'}`);
        }

        /* ================= LALU lintas GRUP ================= */
        const s = sesi.get(m.chat);

        if (!sub || sub === 'status' || sub === 'help' || sub === 'panduan') {
          if (s && s.game.mulaiBerjalan && !s.game.selesai) {
            return m.reply(`🃏 *UNO — ${m.chat.split('@')[0]}*\n\n${s.game.rekap()}\n\n_Kartu hanya di DM. Ketik *${P()}uno kartu* di DM untuk melihat kartumu._`);
          }
          if (s) {
            return m.reply(
              `🃏 *LOBBY UNO*\n\n` +
              `👥 Pemain (${s.game.pemain.length}): ${s.game.pemain.map(p => p.nama).join(', ') || '-'}\n` +
              `👑 Host: @${String(s.host).split('@')[0]}\n\n` +
              `• *${P()}uno join* — ikut main\n• *${P()}uno mulai* — mulai sekarang (host)\n• *${P()}uno stop* — batal`,
              { mentions: [s.host] }
            );
          }
          return m.reply(PANDUAN);
        }

        if (sub === 'start' || sub === 'buat' || sub === 'create') {
          if (s && s.game.mulaiBerjalan && !s.game.selesai) {
            return m.reply(`⚠️ Sudah ada permainan UNO berjalan di grup ini. Ketik *${P()}uno status* atau *${P()}uno stop*.`);
          }
          if (sesi.has(m.chat)) sesi.delete(m.chat);
          const mode = /\bflip\b/i.test(teks) ? 'flip'
            : /(nomercy|no\s*mercy|nomerci|tanpa\s*ampun)/i.test(teks) ? 'nomercy'
              : 'classic';
          /* banner varian dikirim lebih dulu supaya pemain lihat kartunya */
          await unog.kirim(sock, m.chat, mode, { quoted: m.raw });
          const g = new Uno2({ chat: m.chat, sock, kirim, tunda: 1400, mode });
          g.tambahPemain(m.sender, m.pushName || String(m.sender).split('@')[0]);
          const pakaiBot = /bot/i.test(teks);
          const sulit = /(easy|mudah)/i.test(teks) ? 'easy' : /(master|sulit|hard)/i.test(teks) ? 'master' : 'normal';
          const jmlBot = Math.max(1, Math.min(4, parseInt((teks.match(/\b([1-4])\b/) || [])[1], 10) || 1));
          if (pakaiBot) {
            g.tambahBot(jmlBot, sulit);
            sesi.set(m.chat, { game: g, host: m.sender });
            await g.mulai();
            return true;
          }
          sesi.set(m.chat, { game: g, host: m.sender });
          const namaVarian = mode === 'flip' ? 'UNO FLIP! (112 kartu, dua sisi)'
            : mode === 'nomercy' ? "UNO Show 'em NO MERCY (168 kartu)"
              : 'UNO klasik (108 kartu)';
          return m.reply(
            `🃏 *LOBBY UNO DIBUKA* — ${namaVarian}\n\n` +
            `👑 Host: @${String(m.sender).split('@')[0]}\n` +
            `👥 Pemain: 1 (kamu)\n\n` +
            `Ajak teman: mereka ketik *${P()}uno join* di grup ini.\n` +
            `Sudah cukup? Ketik *${P()}uno mulai*.\n` +
            `Mau lawan bot: *${P()}uno start bot* (bisa *start bot 2 easy*).`,
            { mentions: [m.sender] }
          );
        }

        if (sub === 'join' || sub === 'gabung') {
          if (!s) return m.reply(`Belum ada lobby. Buat dulu: *${P()}uno start*`);
          const r = s.game.tambahPemain(m.sender, m.pushName || String(m.sender).split('@')[0]);
          if (!r.ok) return m.reply(`⚠️ ${r.alasan}`);
          return m.reply(
            `✅ @${String(m.sender).split('@')[0]} ikut main!\n\n` +
            `👥 Pemain (${s.game.pemain.length}): ${s.game.pemain.map(p => p.nama).join(', ')}\n` +
            (s.game.pemain.length >= 2 ? `Host bisa mulai: *${P()}uno mulai*` : `Butuh minimal 2 pemain.`),
            { mentions: [m.sender] }
          );
        }

        if (sub === 'mulai' || sub === 'startgame' || sub === 'go') {
          if (!s) return m.reply(`Belum ada lobby. Buat dulu: *${P()}uno start*`);
          if (String(m.sender) !== String(s.host) && !m.isOwner) return m.reply('👑 Hanya host yang bisa memulai. Host: @' + String(s.host).split('@')[0], { mentions: [s.host] });
          if (s.game.mulaiBerjalan) return m.reply('Permainan sudah berjalan.');
          const r = await s.game.mulai();
          if (!r.ok) return m.reply(`⚠️ ${r.alasan}`);
          return true;
        }

        if (sub === 'varian' || sub === 'variant' || sub === 'gambar' || sub === 'pilihan') {
          /* tampilkan 3 varian sekaligus, masing-masing dengan gambarnya */
          const daftarVarian = unog.semua();
          let terkirim = 0;
          for (const v of daftarVarian) {
            const ok = await unog.kirim(sock, m.chat, v.mode, { quoted: m.raw });
            if (ok) terkirim++;
            else await m.reply(unog.caption(v.mode));
          }
          if (!terkirim) {
            return m.reply(
              `🎴 *3 VARIAN UNO*\n\n` +
              daftarVarian.map(v => unog.caption(v.mode)).join('\n\n') +
              `\n\n_Gambar varian belum tersedia di server — teks di atas tetap bisa dipakai._`
            );
          }
          return m.reply(
            `🎴 *3 VARIAN UNO* — gambar dikirim di atas 👆\n\n` +
            `• *${P()}uno start* — klasik 108 kartu\n` +
            `• *${P()}uno start flip* — FLIP! 112 kartu dua sisi\n` +
            `• *${P()}uno start nomercy* — Show 'em NO MERCY 168 kartu\n\n` +
            `Tambah *bot* di belakang untuk lawan bot: *${P()}uno start flip bot 2*`
          );
        }

        if (sub === 'meja' || sub === 'table' || sub === 'papan') {
          const sMeja = sesi.get(m.chat) || (cariSesiPemain(m.sender) || {}).sesi;
          if (!sMeja || !sMeja.game || !sMeja.game.mulaiBerjalan || sMeja.game.selesai) {
            return m.reply(`🎴 Belum ada permainan berjalan. Mulai: *${P()}uno start* (atau *start flip* / *start nomercy*).`);
          }
          const g = sMeja.game;
          const jumlah = Math.max(1, Math.min(5, parseInt(/(\d+)/.test(String(kata[1] || '')) ? String(kata[1]) : '3', 10) || 3));
          const cap =
            `🎴 *MEJA ${g.mode === 'flip' ? 'UNO FLIP' : g.mode === 'nomercy' ? 'NO MERCY' : 'UNO'}*` +
            (g.mode === 'flip' ? ` • sisi *${g.sisi.toUpperCase()}*` : '') + '\n' +
            `Kartu teratas: *${g.tampil(g.top)}* • warna *${g.namaWarna(g.warnaAktif)}*\n\n` +
            g.rekap();
          const gambar = await g.gambarMeja(jumlah);
          if (gambar) {
            try {
              await sock.sendMessage(m.chat, { image: gambar, caption: cap }, { quoted: m.raw });
              return true;
            } catch (_) { /* jatuh ke teks */ }
          }
          return m.reply(cap);
        }

        if (sub === 'stack') {
          if (!s) return m.reply('Belum ada permainan.');
          if (String(m.sender) !== String(s.host) && !m.isOwner) return m.reply('👑 Hanya host yang bisa mengubah aturan stacking.');
          const on = /^(on|1|ya|aktif)$/i.test(kata[1] || '');
          s.game.stack = on;
          return m.reply(on
            ? '⚙️ *Stacking AKTIF* (house rule): +2 bisa ditangkis +2, +4 ditangkis +4.'
            : '⚙️ *Stacking NONAKTIF* — sesuai aturan resmi Mattel.');
        }

        if (sub === 'stop' || sub === 'batal' || sub === 'end') {
          if (!s) return m.reply('Tidak ada permainan UNO di grup ini.');
          if (String(m.sender) !== String(s.host) && !m.isOwner) return m.reply('👑 Hanya host atau owner yang bisa menghentikan game.');
          stopUno(m.chat);
          return m.reply('🛑 Permainan UNO dihentikan.');
        }

        /* aksi kartu yang salah tempat */
        if (['p', 'd', 'kartu', 'hand', 'warna', 'lewati', 'pass', 'ambil'].includes(sub)) {
          return m.reply(`🔒 Aksi kartu dilakukan lewat *DM bot*, bukan di grup — supaya lawan tidak melihat kartumu.\n\nBuka DM, lalu ketik:\n• *${P()}uno kartu* — lihat kartu\n• *${P()}uno p merah5* — mainkan kartu\n• *${P()}uno d* — ambil kartu`);
        }

        return m.reply(PANDUAN);
      }
    }
  },
  _unoSesi: sesi,
  stopUno,
  stopSemuaUno
};
