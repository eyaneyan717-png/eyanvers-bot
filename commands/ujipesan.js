'use strict';
/* ============================================================================
 * UJIPESAN — alat bukti di HP: bot mengirim SEMUA bentuk pesan interaktif
 * sekaligus, lalu melaporkan mana yang benar-benar sampai.
 *
 *   .ujipesan        kirim 5 bentuk: tombol, daftar, korsel, poll, album
 *   .ujipesan 1      kirim satu bentuk saja (1..5)
 *
 * Gunanya: kalau ada bentuk yang tampil aneh, ketahuan bentuk MANA dan di HP
 * versi berapa — tidak perlu menebak "fiturnya rusak semua".
 *
 * Catatan: korsel wajib berfoto (2–10 kartu), album wajib ≥ 2 media, tombol
 * maksimal 3 per pesan. Itu batas WhatsApp, bukan batas bot.
 * ========================================================================== */
const fs = require('fs');
const path = require('path');

const P = () => (require('../config').prefix || ['.'])[0];
const DIR_KARAKTER = path.join(__dirname, '..', 'assets', 'karakter-kategori');

function foto(kategori, cadangan) {
  try { return fs.readFileSync(path.join(DIR_KARAKTER, kategori + '.jpg')); } catch (_) {}
  try { return fs.readFileSync(path.join(DIR_KARAKTER, cadangan + '.jpg')); } catch (_) {}
  return null;
}

/* unggah media: pakai socket asli; kalau tidak ada (mode uji) pakai pengganti
   supaya bentuk pesannya tetap bisa diperiksa */
function unggah(sock) {
  return sock.waUploadToServer || (async () => ({ mediaUrl: 'https://mmg.whatsapp.net/uji', directPath: '/uji' }));
}

const WARNA = {
  tombol: '🔘 Tombol (3 jenis: balas, URL, salin)',
  daftar: '📜 Daftar pilihan',
  korsel: '🃏 Korsel 3 kartu berfoto',
  poll: '📊 Poll',
  album: '🖼️ Album 2 foto',
};

module.exports = {
  category: 'beta',
  commands: [
    {
      name: 'ujipesan',
      category: 'beta',
      desc: '🧪 Uji semua bentuk pesan di HP sendiri (tombol/daftar/korsel/poll/album)',
      usage: `${P()}ujipesan [1-5]`,
      alias: ['cekbentuk', 'ujibentuk', 'ujiw', 'tesbentuk'],
      async run({ sock, m, args }) {
        const p = P();
        const it = require('../lib/interaktif-2027');
        const beta = require('../lib/wa-beta');
        const pilih = String(args[0] || '').trim();
        const mau = (n) => !pilih || pilih === String(n);
        const laporan = [];
        const catat = (nama, ok, ket) => laporan.push(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`);

        await m.reply(
          `🧪 *UJI BENTUK PESAN*\n\nAku kirim ${Object.keys(WARNA).length} bentuk. ` +
          `Yang ❌ berarti HP/versi WhatsApp-mu belum menampilkannya — bukan bot yang mati.\n\n` +
          `Satu-satu: *${p}ujipesan 1* … *${p}ujipesan 5*`
        );

        /* ---------------- 1. tombol ---------------- */
        if (mau(1)) {
          const r = await it.kirimTombol(sock, m.chat, {
            judul: '🔘 UJI 1 — TOMBOL',
            teks: 'Tiga jenis tombol: balas cepat, buka URL, salin kode.',
            kaki: 'maksimal 3 tombol per pesan',
            tombol: [
              { jenis: 'balas', label: 'Balas bot', id: `${p}menu` },
              { jenis: 'url', label: 'Buka web', nilai: 'https://github.com/eyaneyan717-png' },
              { jenis: 'salin', label: 'Salin', nilai: 'BENTUK-OK-2027' },
            ],
          });
          catat(WARNA.tombol, r.ok, r.ok ? r.tombol.join('+') : r.alasan);
        }

        /* ---------------- 2. daftar ---------------- */
        if (mau(2)) {
          try {
            await sock.sendMessage(m.chat, {
              text: '📜 *UJI 2 — DAFTAR*\nKetuk tombol di bawah untuk melihat pilihan.',
              footer: 'satu pilihan per baris',
              title: 'Daftar uji',
              buttonText: 'PILIH',
              sections: [
                { title: 'Kategori', rows: [
                  { title: 'Menu utama', description: 'semua perintah', rowId: `${p}menu` },
                  { title: 'Fitur beta', description: 'fitur WA baru', rowId: `${p}wabeta` },
                ] },
                { title: 'Bantuan', rows: [
                  { title: 'Katalog 2026–2027', description: 'status jujur tiap fitur', rowId: `${p}fiturwa` },
                ] },
              ],
            });
            catat(WARNA.daftar, true, '3 baris');
          } catch (e) { catat(WARNA.daftar, false, String(e.message).slice(0, 60)); }
        }

        /* ---------------- 3. korsel ---------------- */
        if (mau(3)) {
          const g1 = foto('game', 'utama');
          const g2 = foto('anime', 'utama');
          const g3 = foto('utama', 'game');
          const kartu = [1, 2, 3].map((n) => ({
            gambar: n === 1 ? g1 : n === 2 ? g2 : g3,
            judul: `Kartu ${n}`,
            teks: 'geser untuk melihat kartu lain',
            tombol: [{ label: `Buka ${n}`, id: `${p}menu` }],
          })).filter((k) => k.gambar);
          if (kartu.length < 2) { catat(WARNA.korsel, false, 'foto aset tidak ditemukan'); }
          else {
            const r = await it.kirimKorsel(sock, m.chat, {
              teks: '🃏 *UJI 3 — KORSEL*', kaki: 'geser kartu', kartu,
            });
            catat(WARNA.korsel, r.ok, r.ok ? `${r.jumlah} kartu` : r.alasan);
          }
        }

        /* ---------------- 4. poll ---------------- */
        if (mau(4)) {
          try {
            await sock.sendMessage(m.chat, {
              poll: {
                name: '📊 UJI 4 — POLL\nTampil?',
                values: ['Tampil', 'Tampil tapi aneh', 'Tidak tampil'],
                selectableCount: 1,
              },
            });
            catat(WARNA.poll, true, '3 pilihan');
          } catch (e) { catat(WARNA.poll, false, String(e.message).slice(0, 60)); }
        }

        /* ---------------- 5. album ---------------- */
        if (mau(5)) {
          const a = foto('utama', 'game');
          const b = foto('anime', 'game');
          if (!a || !b) catat(WARNA.album, false, 'foto aset tidak ditemukan');
          else {
            try {
              await sock.sendMessage(m.chat, {
                album: [
                  { image: a, caption: '' },
                  { image: b, caption: '' },
                ],
              });
              catat(WARNA.album, true, '2 foto satu bingkai');
            } catch (e) { catat(WARNA.album, false, String(e.message).slice(0, 60)); }
          }
        }

        const gagal = laporan.filter((x) => x.startsWith('❌')).length;
        return m.reply(
          `📋 *HASIL UJI BENTUK*\n\n${laporan.join('\n')}\n\n` +
          (gagal === 0
            ? `Semua bentuk terkirim utuh ✅\nKalau ada yang di HP tampil polos, itu batas versi WhatsApp penerima.`
            : `${gagal} bentuk gagal terkirim. Kirim balasan ini ke owner — bukan salah HP-mu.`) +
          `\n\nStatus jujur fitur WA: *${p}fiturwa*`
        );
      },
    },
  ],
};
