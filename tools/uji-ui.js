'use strict';
/* ============================================================================
 * UJI UI — membuktikan lib/wa-ui.js membangun pesan interaktif yang BENAR.
 * Setiap isi pesan dibangun ulang jadi protobuf, lalu diperiksa bentuknya:
 * tombol (nativeFlow), daftar (listMessage), korsel (carouselMessage),
 * poll, dan cadangan teks saat format ditolak.
 * Jalankan: node tools/uji-ui.js
 * ========================================================================== */
const sharp = require('sharp');
const waUI = require('../lib/wa-ui');
const { rekamSocket, semuaBentuk, JID } = require('./periksa-ui');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

(async () => {
  /* ---------- 1. tombol ---------- */
  {
    const s = rekamSocket();
    const ok = await waUI.tombol(s, JID, {
      judul: 'Uji tombol', teks: 'badan',
      tombol: [
        { teks: 'Balas', id: '.ping' },
        { teks: 'Tautan', url: 'https://example.com' },
      ],
    });
    const b = (await semuaBentuk(s))[0];
    const nama = b.tombol.map((x) => x.name).join(',');
    cek('tombol terkirim (quick_reply + cta_url)', ok && b.jenis === 'tombol' && nama === 'quick_reply,cta_url', `${b.jenis}: ${nama}`);
    cek('label tombol ikut terkirim', b.tombol.every((x) => x.display_text), b.tombol.map((x) => x.display_text).join('/'));
  }

  /* ---------- 2. daftar ---------- */
  {
    const s = rekamSocket();
    const ok = await waUI.daftar(s, JID, {
      judul: 'Uji daftar', teks: 'pilih', tombolDaftar: 'Buka',
      bagian: [{ judul: 'Menu', baris: [{ judul: 'Satu', ket: 'baris 1', id: '.satu' }, { judul: 'Dua', ket: 'baris 2', id: '.dua' }] }],
    });
    const b = (await semuaBentuk(s))[0];
    const baris = b.rows || [];
    cek('daftar terkirim (listMessage, 2 baris)', ok && b.jenis === 'daftar' && baris.length === 2, `${b.jenis}: ${baris.length} baris`);
    cek('baris daftar memakai rowId', baris[0]?.rowId === '.satu', String(baris[0]?.rowId));
  }

  /* ---------- 3. korsel ---------- */
  {
    const g = [];
    for (const w of ['#25D366', '#128C7E', '#075E54']) g.push(await sharp({ create: { width: 240, height: 160, channels: 3, background: w } }).jpeg().toBuffer());
    const s = rekamSocket();
    const ok = await waUI.korsel(s, JID, {
      judul: 'Uji korsel', teks: 'geser',
      kartu: g.map((gambar, i) => ({ judul: 'Kartu ' + (i + 1), teks: 'isi', gambar, tombol: { teks: 'Pilih', id: '.p' + (i + 1) } })),
    });
    const b = (await semuaBentuk(s))[0];
    cek('korsel terkirim (3 kartu)', ok && b.jenis === 'korsel' && b.jumlah === 3, `${b.jenis}: ${b.jumlah} kartu`);
    cek('tiap kartu bergambar + bertombol', b.bergambar === 3 && b.tombol.every((t) => t.length === 1), `${b.bergambar} gambar`);
  }

  /* ---------- 4. poll ---------- */
  {
    const s = rekamSocket();
    const ok = await waUI.poll(s, JID, { judul: 'Uji poll', pilihan: ['A', 'B', 'C'] });
    const b = (await semuaBentuk(s))[0];
    cek('poll terkirim (3 pilihan)', ok && b.jenis === 'poll' && b.pilihan.length === 3, b.pilihan.join('/'));
  }

  /* ---------- 5. lagu (song) ---------- */
  {
    const audio = Buffer.alloc(3000, 2);
    const art = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#1db954' } }).jpeg().toBuffer();
    const s = rekamSocket();
    const ok = await waUI.lagu(s, JID, { audio, sampul: art, judulLagu: 'Judul', artis: 'Artis', url: 'https://open.spotify.com/track/x' });
    const b = (await semuaBentuk(s))[0];
    cek('lagu terkirim dengan kartu sampul', ok && b.jenis === 'lagu' && b.kartu?.title === 'Judul', b.kartu?.title || '-');
  }

  /* ---------- 6. cadangan ---------- */
  {
    let teks = '';
    const s = {
      user: { id: '1@s.whatsapp.net' },
      async sendMessage(jid, isi) {
        if (isi.text && !isi.nativeFlow && !isi.buttons && !isi.sections && !isi.cards && !isi.album && !isi.poll) { teks = isi.text; return { key: {} }; }
        throw new Error('format ditolak');
      },
    };
    const ok = await waUI.korsel(s, JID, {
      judul: 'K', teks: 'isi',
      kartu: [{ judul: 'Lagu A', teks: 'Artis A', tombol: { teks: 'Putar', id: '.spotifylive 1' } }, { judul: 'Lagu B', teks: 'Artis B', tombol: { teks: 'Putar', id: '.spotifylive 2' } }],
    });
    cek('format ditolak → jatuh ke teks, isi tetap ada', ok === false && /Lagu A/.test(teks) && /\.spotifylive 1/.test(teks), teks.split('\n')[1] || '-');
  }

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
