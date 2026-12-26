'use strict';
/* ============================================================================
 * UJI: apakah API TINGKAT TINGGI library benar-benar membangun pesan yang benar?
 * Yang diperiksa bukan "tidak error", tapi isi protobuf hasil generateWAMessage:
 *   • nativeFlow   → interactiveMessage.nativeFlowMessage (messageVersion 1)
 *   • sections     → listMessage.sections[].rows[].rowId
 *   • cards        → interactiveMessage.carouselMessage.cards (>=2, bergambar)
 *   • poll         → pollCreationMessage
 *   • song         → audioMessage + contextInfo.externalAdReply
 *   • album        → beberapa pesan gambar dengan messageAssociation
 * Jalankan: node tools/uji-library-ui.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
const path = require('path');
const sharp = require('sharp');
const L = require('@whiskeysockets/baileys');
const waUI = require('../lib/wa-ui');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

/* socket tiruan: merekam isi yang dikirim, lalu dibangun ulang dengan
   generateWAMessage supaya kita bisa memeriksa protobuf sesungguhnya. */
function buatSocket() {
  const rekam = [];
  return {
    rekam,
    user: { id: '6280000:1@s.whatsapp.net' },
    async sendMessage(jid, isi) { rekam.push(isi); return { key: { id: 'X' } }; },
  };
}

async function bangun(sock, isi) {
  const pesan = await L.generateWAMessage('628111@s.whatsapp.net', isi, {
    userJid: sock.user.id,
    upload: async () => ({ mediaUrl: 'https://mmg.whatsapp.net/x', directPath: '/x' }),
  });
  return pesan.message;
}

(async () => {
  const sock = buatSocket();

  /* ---------- 1. tombol (nativeFlow) ---------- */
  {
    const ok = await waUI.tombol(sock, '628111@s.whatsapp.net', {
      judul: 'Uji', teks: 'badan pesan', kaki: 'kaki',
      tombol: [
        { teks: 'Balas', id: '.ping' },
        { teks: 'Buka', url: 'https://example.com' },
        { teks: 'Telepon', telepon: '+628111' },
      ],
    });
    const m = await bangun(sock, sock.rekam[0]);
    const nf = m.interactiveMessage?.nativeFlowMessage;
    const jenis = (nf?.buttons || []).map((b) => b.name);
    cek('tombol → interactiveMessage.nativeFlowMessage', ok && !!nf);
    cek('tiga jenis tombol terkirim', jenis.join(',') === 'quick_reply,cta_url,cta_call', jenis.join(','));
    cek('messageVersion = 1 (wajib untuk WA Web)', nf?.messageVersion === 1, String(nf?.messageVersion));
  }

  /* ---------- 2. daftar (listMessage) ---------- */
  {
    const ok = await waUI.daftar(sock, '628111@s.whatsapp.net', {
      judul: 'Daftar', teks: 'pilih', tombolDaftar: 'Buka',
      bagian: [{ judul: 'Menu', baris: [{ judul: 'Menu utama', ket: 'kembali', id: '.menu' }, { judul: 'Cari', ket: 'cari fitur', id: '.carifitur' }] }],
    });
    const m = await bangun(sock, sock.rekam[sock.rekam.length - 1]);
    const list = m.listMessage || m.interactiveMessage?.nativeFlowMessage;
    const baris = list?.sections?.[0]?.rows || [];
    const rowId = baris[0]?.rowId || JSON.parse(list?.buttons?.[0]?.buttonParamsJson || '{}')?.sections?.[0]?.rows?.[0]?.rowId;
    cek('daftar → listMessage.sections', ok && baris.length === 2, `${baris.length} baris`);
    cek('baris memakai rowId (bukan id)', rowId === '.menu', String(rowId));
  }

  /* ---------- 3. korsel (cards) ---------- */
  {
    const g1 = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#25D366' } }).jpeg().toBuffer();
    const g2 = await sharp({ create: { width: 300, height: 200, channels: 3, background: '#128C7E' } }).jpeg().toBuffer();
    const ok = await waUI.korsel(sock, '628111@s.whatsapp.net', {
      judul: 'Korsel', teks: 'geser',
      kartu: [
        { judul: 'Satu', teks: 'lagu satu', gambar: g1, tombol: { teks: 'Putar', id: '.putar 1' } },
        { judul: 'Dua', teks: 'lagu dua', gambar: g2, tombol: { teks: 'Putar', id: '.putar 2' } },
      ],
    });
    const m = await bangun(sock, sock.rekam[sock.rekam.length - 1]);
    const kar = m.interactiveMessage?.carouselMessage;
    const kartu = kar?.cards || [];
    const bergambar = kartu.filter((k) => k.header?.hasMediaAttachment).length;
    cek('korsel → carouselMessage.cards', ok && kartu.length === 2, `${kartu.length} kartu`);
    cek('tiap kartu punya header gambar', bergambar === 2, `${bergambar} bergambar`);
    cek('tiap kartu punya tombol sendiri', kartu.every((k) => (k.nativeFlowMessage?.buttons || []).length === 1));
    cek('carouselMessage.messageVersion = 1', kar?.messageVersion === 1, String(kar?.messageVersion));
  }

  /* ---------- 4. poll ---------- */
  {
    const ok = await waUI.poll(sock, '628111@s.whatsapp.net', { judul: 'Poll', pilihan: ['A', 'B', 'C'] });
    const m = await bangun(sock, sock.rekam[sock.rekam.length - 1]);
    const p = m.pollCreationMessage || m.pollCreationMessageV3;
    cek('poll → pollCreationMessage', ok && !!p && p.options.length === 3, `${p?.options?.length} opsi`);
  }

  /* ---------- 5. song (lagu) ---------- */
  {
    const audio = Buffer.alloc(4096, 1);
    const art = await sharp({ create: { width: 320, height: 320, channels: 3, background: '#1db954' } }).jpeg().toBuffer();
    const ok = await waUI.lagu(sock, '628111@s.whatsapp.net', { audio, sampul: art, judulLagu: 'Lagu Uji', artis: 'Artis Uji', url: 'https://open.spotify.com/track/x' });
    const m = await bangun(sock, sock.rekam[sock.rekam.length - 1]);
    const a = m.audioMessage;
    cek('lagu → audioMessage', ok && !!a);
    cek('lagu menempelkan kartu (externalAdReply)', !!a?.contextInfo?.externalAdReply?.title, a?.contextInfo?.externalAdReply?.title || '-');
  }

  /* ---------- 6. album ---------- */
  {
    const a = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#111' } }).jpeg().toBuffer();
    const b = await sharp({ create: { width: 200, height: 200, channels: 3, background: '#222' } }).jpeg().toBuffer();
    const ok = await waUI.album(sock, '628111@s.whatsapp.net', { gambar: [a, b], caption: 'album uji' });
    const isi = sock.rekam[sock.rekam.length - 1];
    cek('album mengirim array gambar', ok && Array.isArray(isi.album) && isi.album.length === 2, `${isi.album?.length || 0} foto`);
  }

  /* ---------- 7. cadangan teks tetap ada ---------- */
  {
    const sockRusak = { user: { id: '1@s.whatsapp.net' }, async sendMessage() { throw new Error('ditolak server'); } };
    let isiTeks = null;
    sockRusak.sendMessage = async (jid, isi) => {
      if (isi.text && !isi.nativeFlow && !isi.buttons && !isi.sections) { isiTeks = isi.text; return { key: {} }; }
      throw new Error('format ditolak');
    };
    const ok = await waUI.tombol(sockRusak, '628111@s.whatsapp.net', { judul: 'J', teks: 'badan', tombol: [{ teks: 'Pilih', id: '.x' }] });
    cek('format ditolak → jatuh ke teks berisi perintah', ok === false && /\.x/.test(isiTeks || ''), String(isiTeks || '').slice(0, 40));
  }

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
