'use strict';
/* ============================================================================
 * WA-BARU — fitur WhatsApp terbaru yang BISA dipakai bot (Des 2026)
 *
 * Semua di sini memakai kemampuan asli library (kage-baileys 26.12.86),
 * bukan tiruan gambar/poster:
 *
 *   .ujipesan            kirim SEMUA format interaktif ke chat sendiri, supaya
 *                        kelihatan format mana yang tampil di HP-mu
 *   .album <url> ...     beberapa foto dalam SATU album (mediaAlbum)
 *   .statusgrup <teks>   posting status grup (group status) — balas foto juga bisa
 *   .bisnis              lihat profil bisnis bot
 *   .bisnis set <teks>   ubah deskripsi / website / email profil bisnis
 *
 * Catatan jujur soal "centang biru": lencana terverifikasi (centang hijau/biru
 * di profil) HANYA diberikan Meta lewat WhatsApp Business API resmi. Library
 * apa pun tidak bisa memasangnya — yang bisa dilakukan bot: profil bisnis,
 * katalog produk, dan centang biru "pesan dibaca" (perintah .ceklisbiru).
 * ========================================================================== */
const cfg = require('../config');
const waUI = require('../lib/wa-ui');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

/* gambar contoh untuk uji format (dibuat saat itu juga, tanpa file di repo) */
async function contohGambar(warna, teks) {
  try {
    const sharp = require('sharp');
    const svg = `<svg width="480" height="300" xmlns="http://www.w3.org/2000/svg">
      <rect width="480" height="300" fill="${warna}"/>
      <text x="240" y="165" font-family="sans-serif" font-size="40" fill="#ffffff"
            text-anchor="middle">${teks}</text></svg>`;
    return await sharp(Buffer.from(svg)).jpeg({ quality: 80 }).toBuffer();
  } catch (_) { return null; }
}

async function unduhGambar(url) {
  try {
    const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 200) return null;
    const sharp = require('sharp');
    return await sharp(buf).resize(1080, 1080, { fit: 'inside' }).jpeg({ quality: 82 }).toBuffer();
  } catch (_) { return null; }
}

module.exports = {
  category: 'info',
  commands: {
    /* ------------------------------------------------------------------ */
    ujipesan: {
      name: 'ujipesan',
      category: 'info',
      desc: '🧪 Kirim semua format pesan interaktif ke chat sendiri (cek mana yang tampil di HP)',
      usage: `${P()}ujipesan [tombol|daftar|korsel|poll|album|status]`,
      alias: ['ujiformat', 'tesformat', 'ujibutton'],
      async run({ sock, m, arg }) {
        const pilih = String(arg || '').trim().toLowerCase();
        const mau = (nama) => !pilih || pilih === nama;
        const dikirim = [];

        if (mau('tombol')) {
          const ok = await waUI.tombol(sock, m.chat, {
            judul: '🧪 Uji tombol',
            teks: 'Kalau kamu melihat tiga tombol di bawah, format tombol jalan.\n' +
              '• Tombol 1 = balasan cepat\n• Tombol 2 = membuka tautan\n• Tombol 3 = menelepon owner',
            tombol: [
              { teks: '✅ Balasan', id: `${P()}ujipesan` },
              { teks: '🌐 Tautan', url: 'https://github.com/eyaneyan717-png/eyanvers-bot' },
              { teks: '📞 Telepon', telepon: '+' + String(cfg.ownerNumber || '').replace(/[^0-9]/g, '') },
            ],
            kaki: 'uji tombol',
          }, { quoted: m.raw });
          dikirim.push(`tombol : ${ok ? 'terkirim' : 'gagal → teks'}`);
        }

        if (mau('daftar')) {
          const ok = await waUI.daftar(sock, m.chat, {
            judul: '🧪 Uji daftar',
            teks: 'Ketuk tombol di bawah untuk membuka daftar pilihan.',
            tombolDaftar: 'Buka daftar',
            bagian: [{
              judul: 'Contoh menu',
              baris: [
                { judul: 'Menu utama', ket: 'kembali ke menu', id: `${P()}menu` },
                { judul: 'Cari fitur', ket: 'cari perintah', id: `${P()}carifitur stiker` },
                { judul: 'Kategori', ket: 'semua kategori', id: `${P()}fiturkategori` },
              ],
            }],
            kaki: 'uji daftar',
          }, { quoted: m.raw });
          dikirim.push(`daftar : ${ok ? 'terkirim' : 'gagal → teks'}`);
        }

        if (mau('korsel')) {
          const kartu = [];
          for (const [warna, teks] of [['#25D366', 'Kartu 1'], ['#128C7E', 'Kartu 2'], ['#075E54', 'Kartu 3']]) {
            const gambar = await contohGambar(warna, teks);
            if (gambar) kartu.push({ judul: teks, teks: 'Geser untuk kartu lain', gambar, tombol: { teks: 'Pilih', id: `${P()}ujipesan` } });
          }
          const ok = await waUI.korsel(sock, m.chat, {
            judul: '🧪 Uji korsel',
            teks: 'Kalau kartu bisa digeser, format korsel tampil di HP-mu.',
            kartu, kaki: 'uji korsel',
          }, { quoted: m.raw });
          dikirim.push(`korsel : ${ok ? 'terkirim' : `gagal (${kartu.length} kartu bergambar) → cadangan`}`);
        }

        if (mau('poll')) {
          const ok = await waUI.poll(sock, m.chat, {
            judul: '🧪 Uji poll (abaikan saja)',
            pilihan: ['Format ini jalan', 'Tidak muncul', 'Muncul tapi aneh'],
          }, { quoted: m.raw });
          dikirim.push(`poll   : ${ok ? 'terkirim' : 'gagal → teks'}`);
        }

        if (mau('album')) {
          const a = await contohGambar('#0b7285', 'Album 1');
          const b = await contohGambar('#5f3dc4', 'Album 2');
          const ok = a && b ? await waUI.album(sock, m.chat, { gambar: [a, b], caption: '🧪 Uji album — dua foto dalam satu bingkai' }, { quoted: m.raw }) : false;
          dikirim.push(`album  : ${ok ? 'terkirim' : 'gagal'}`);
        }

        if (pilih === 'status') {
          const j = waUI.jejakTerakhir();
          return m.reply(`🧪 *JEJAK FORMAT TERAKHIR*\n${'─'.repeat(22)}\n` +
            (j.length ? j.map((x) => `${x.ok ? '✅' : '❌'} ${x.apa}${x.galat ? ' — ' + x.galat : ''}`).join('\n') : '(belum ada)'));
        }

        if (!dikirim.length) {
          return m.reply(`🧪 *UJI PESAN INTERAKTIF*\n${'─'.repeat(22)}\n` +
            `• *${P()}ujipesan* — semua format\n` +
            `• *${P()}ujipesan korsel* — hanya korsel\n` +
            `• *${P()}ujipesan status* — jejak hasil terakhir\n\n` +
            `Pakai ini untuk memastikan format mana yang tampil di HP-mu.`);
        }

        return m.reply(`🧪 *HASIL UJI*\n${'─'.repeat(22)}\n${dikirim.join('\n')}\n\n` +
          `_Kalau ada yang tidak muncul, kirim *${P()}ujipesan status* — jejaknya membantu._`);
      },
    },

    /* ------------------------------------------------------------------ */
    album: {
      name: 'album',
      category: 'media',
      desc: '🖼️ Kirim beberapa foto sekaligus dalam SATU album WhatsApp',
      usage: `${P()}album <url1> <url2> ... (2–10 foto)`,
      alias: ['albumfoto', 'mediaalbum'],
      async run({ sock, m, args }) {
        const url = (args || []).filter((a) => /^https?:\/\//i.test(String(a))).slice(0, 10);
        if (url.length < 2) {
          return m.reply(`🖼️ *ALBUM*\n${'─'.repeat(20)}\n` +
            `Kirim 2–10 tautan gambar:\n*${P()}album https://a.jpg https://b.jpg*\n\n` +
            `_Foto tampil rapi dalam satu bingkai album (fitur WhatsApp baru), bukan satu-satu._`);
        }
        await m.react('🖼️').catch(() => {});
        const gambar = [];
        for (const u of url) {
          const g = await unduhGambar(u);
          if (g) gambar.push(g);
        }
        if (gambar.length < 2) return m.reply('❌ Gagal mengunduh gambar (minimal 2 foto). Coba tautan lain.');
        const ok = await waUI.album(sock, m.chat, { gambar, caption: `🖼️ Album ${gambar.length} foto` }, { quoted: m.raw });
        if (!ok) return m.reply('❌ Album gagal dikirim — server WhatsApp menolak format ini. Coba lagi nanti.');
        return true;
      },
    },

    /* ------------------------------------------------------------------ */
    statusgrup: {
      name: 'statusgrup',
      category: 'grup',
      desc: '📣 Posting status grup (group status) — teks atau foto',
      usage: `${P()}statusgrup <teks>  |  balas foto dengan ${P()}statusgrup`,
      alias: ['gcstatus', 'statusgc'],
      admin: true,
      async run({ sock, m, arg }) {
        if (!m.isGroup) return m.reply('📣 Perintah ini hanya untuk grup.');
        const teks = String(arg || '').trim();
        /* ada foto yang dibalas? kirim sebagai status bergambar */
        let foto = null;
        try { foto = await m.download(); } catch (_) {}
        const jenisFoto = foto && foto.length > 1000 ? foto : null;

        if (!teks && !jenisFoto) {
          return m.reply(`📣 *STATUS GRUP*\n${'─'.repeat(20)}\n` +
            `• *${P()}statusgrup Halo semua* — status teks\n` +
            `• balas foto dengan *${P()}statusgrup* — status foto\n\n` +
            `_Status grup hanya terlihat anggota grup dan hilang 24 jam._`);
        }

        try {
          const isi = jenisFoto
            ? { image: jenisFoto, caption: teks || '', groupStatus: true }
            : { text: teks, groupStatus: true };
          const hasil = await sock.sendMessage(m.chat, isi, { quoted: m.raw });
          if (!hasil) throw new Error('ditolak');
          await m.react('📣').catch(() => {});
          return true;
        } catch (e) {
          return m.reply(`❌ Status grup gagal dikirim (${String((e && e.message) || e).slice(0, 80)}).\n` +
            `Kemungkinan akun bot belum dapat fitur status grup dari WhatsApp.`);
        }
      },
    },

    /* ------------------------------------------------------------------ */
    bisnis: {
      name: 'bisnis',
      category: 'info',
      desc: '🏪 Profil bisnis bot: lihat & ubah deskripsi/website/email (bukan centang biru)',
      usage: `${P()}bisnis  |  ${P()}bisnis set <teks>  |  ${P()}bisnis web <url>  |  ${P()}bisnis email <email>`,
      alias: ['profilbisnis', 'business'],
      owner: true,
      async run({ sock, m, args }) {
        const sub = String((args || [])[0] || '').toLowerCase();
        const sisa = String(arg_teks(args));
        const jid = String((sock.user && (sock.user.id || sock.user.jid)) || '').split(':')[0];

        if (!sub || sub === 'lihat' || sub === 'info') {
          let profil = null;
          try {
            if (typeof sock.getBusinessProfile === 'function') profil = await sock.getBusinessProfile(jid);
          } catch (_) {}
          const isi = profil && profil.description ? profil : null;
          return m.reply(`🏪 *PROFIL BISNIS BOT*\n${'─'.repeat(22)}\n` +
            `Nama    : ${cfg.botName}\n` +
            `Kategori: ${(isi && (isi.category || isi.category_name)) || 'belum diatur'}\n` +
            `Deskripsi: ${(isi && isi.description) || '(kosong)'}\n` +
            `Website : ${(isi && isi.website) || '-'}\n` +
            `Email   : ${(isi && isi.email) || '-'}\n` +
            `Alamat  : ${(isi && isi.address) || '-'}\n\n` +
            `Ubah: *${P()}bisnis set <deskripsi>* • *${P()}bisnis web <url>* • *${P()}bisnis email <a@b>*\n\n` +
            `⚠️ *Centang terverifikasi* (badge di profil) hanya diberikan Meta lewat\n` +
            `WhatsApp Business API resmi — tidak bisa dipasang library apa pun.\n` +
            `Yang BISA: profil bisnis ini, katalog produk, dan centang biru pesan\n` +
            `dibaca (*${P()}ceklisbiru on*).`);
        }

        if (typeof sock.updateBusinessProfile !== 'function') {
          return m.reply('❌ Library ini tidak punya updateBusinessProfile.');
        }
        const ubah = {};
        if (sub === 'set' || sub === 'deskripsi') ubah.description = sisa.slice(0, 256);
        else if (sub === 'web' || sub === 'website') ubah.websites = [sisa.slice(0, 120)];
        else if (sub === 'email') ubah.email = sisa.slice(0, 120);
        else if (sub === 'alamat') ubah.address = sisa.slice(0, 200);
        else return m.reply(`Format: *${P()}bisnis set <deskripsi>* / *web <url>* / *email <email>* / *alamat <teks>*`);

        const kosong = Object.values(ubah)[0];
        if (!kosong) return m.reply('❌ Isinya masih kosong.');
        try {
          await sock.updateBusinessProfile(ubah);
          return m.reply('✅ Profil bisnis diperbarui.\n_Cek: buka profil WhatsApp bot._');
        } catch (e) {
          return m.reply(`❌ Gagal memperbarui profil bisnis (${String((e && e.message) || e).slice(0, 100)}).\n` +
            `_Fitur ini hanya jalan untuk akun WhatsApp Business._`);
        }
      },
    },
  },
};

function arg_teks(args) {
  return (args || []).slice(1).join(' ').trim();
}
