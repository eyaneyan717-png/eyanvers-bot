'use strict';
/* ============================================================================
 * UJI MEDIA — memastikan perintah yang bergantung pada MEDIA benar-benar jalan.
 *
 * Latar belakang (laporan pemilik 2026-12-26): ".addstik nggak jalan walau
 * aku balas stiker". Penyebabnya `m.quoted.type` berisi 'stickerMessage', bukan
 * 'sticker'. Uji ini memakai bentuk pesan yang SAMA dengan lib/serialize.js,
 * jadi kesalahan seperti itu langsung ketahuan.
 *
 * Jalankan: node uji-media.js
 * ========================================================================== */
process.env.SESSION_DIR = process.env.SESSION_DIR || './.sesi-uji-media';

const fs = require('fs');
const path = require('path');
const cfg = require('./config');

let lulus = 0; let gagal = 0;
const baris = [];
const cek = (nama, ok, ket) => { ok ? lulus++ : gagal++; baris.push(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

/* ------------------------------ media uji -------------------------------- */
let webpUji; let jpgUji;
async function siapkanMedia() {
  const sharp = require('sharp');
  webpUji = await sharp({ create: { width: 320, height: 320, channels: 4, background: { r: 210, g: 70, b: 130, alpha: 1 } } }).webp().toBuffer();
  jpgUji = await sharp({ create: { width: 420, height: 420, channels: 3, background: { r: 40, g: 130, b: 205 } } }).jpeg().toBuffer();
}

/** pesan tiruan: sama bentuknya dengan hasil serialize */
function konteks(nama, opsi = {}) {
  const keluar = [];
  const quoted = opsi.jenis ? {
    type: opsi.jenis, content: { mimetype: '' }, id: 'QUOTED-ID', sender: '6287777@s.whatsapp.net',
    download: async () => (opsi.jenis === 'stickerMessage' ? webpUji : jpgUji),
  } : null;
  const m = {
    chat: '6281234@s.whatsapp.net', sender: '6289999@s.whatsapp.net', isGroup: !!opsi.grup,
    command: nama, prefix: '.', args: opsi.args || [], arg: (opsi.args || []).join(' '),
    text: '.' + nama, type: 'extendedTextMessage', content: {},
    mentions: [], mentionedJid: [], quoted, pushName: 'Penguji',
    reply: async (t) => { keluar.push({ jenis: 'teks', isi: String(t) }); return { key: { id: 'x' } }; },
    react: async (e) => { keluar.push({ jenis: 'reaksi', isi: String(e) }); },
    download: async () => jpgUji,
    raw: { key: { id: 'x' } },
  };
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    sendMessage: async (chat, isi) => {
      const jenis = isi.react ? 'reaksi' : isi.song ? 'audio' : Object.keys(isi)[0];
      const { teksDari } = require('./tools/periksa-ui');
      if (isi.react) keluar.push({ jenis: 'reaksi', isi: isi.react.text });
      else keluar.push({
        jenis, isi, teks: teksDari(isi),
        ukuran: (isi.image || isi.video || isi.audio || (isi.song && isi.song.audio) || isi.sticker || isi.document || Buffer.alloc(0)).length,
      });
      return { key: { id: 'y' } };
    },
    groupMetadata: async () => ({ subject: 'Grup Uji', participants: [{ id: '6280000@s.whatsapp.net', admin: 'admin' }] }),
  };
  return { sock, m, keluar };
}

async function jalankan(nama, opsi) {
  /* stub Spotify: uji perilaku API tanpa membakar kuota asli */
require('./tools/stub-spotify').pasang({ tier: 'business' });

const registry = require('./commands');
  const cmd = registry.get(nama);
  if (!cmd) return { galat: new Error('perintah tidak terdaftar'), keluar: [] };
  const { sock, m, keluar } = konteks(nama, opsi);
  try {
    await cmd.run({
      sock, m, args: m.args, arg: m.arg, text: m.text,
      db: require('./lib/database'), registry, cfg,
      games: require('./lib/games'), tools: require('./lib/tools'), ai: require('./lib/ai'),
    });
  } catch (e) { return { galat: e, keluar }; }
  return { galat: null, keluar };
}

const teksDari = (keluar) => keluar.map((k) => (k.jenis === 'teks' ? k.isi : (k.teks || ''))).filter(Boolean).join('\n');
const adaJenis = (keluar, jenis) => keluar.some((k) => k.jenis === jenis && k.ukuran > 100);

(async () => {
  await siapkanMedia();
  const P = (cfg.prefix && cfg.prefix[0]) || '.';

  /* ------------------------------ 1. STIKER ------------------------------ */
  let r = await jalankan('addstik', { jenis: 'stickerMessage' });
  cek('addstik — balas stiker tersimpan', /STIKER DISIMPAN/.test(teksDari(r.keluar)), r.galat ? r.galat.message : teksDari(r.keluar).split('\n')[0]);

  r = await jalankan('addstik', { jenis: 'imageMessage' });
  cek('addstik — foto dikonversi jadi stiker', /STIKER DISIMPAN/.test(teksDari(r.keluar)), teksDari(r.keluar).split('\n')[0]);

  r = await jalankan('addstik', {});
  cek('addstik — tanpa balasan memberi petunjuk', /Balas \*stiker\*/.test(teksDari(r.keluar)), teksDari(r.keluar).split('\n')[1] || '');

  r = await jalankan('stikku', {});
  cek('stikku — daftar pack', /PACK STIKER KAMU/.test(teksDari(r.keluar)), teksDari(r.keluar).split('\n')[0]);

  r = await jalankan('kirimstik', { args: ['1'] });
  cek('kirimstik — mengirim stiker webp', adaJenis(r.keluar, 'sticker'), r.galat ? r.galat.message : '');

  /* stikreact: reaksi emoji + stiker dikirim sebagai balasan.
     (Reaksi WhatsApp hanya menerima emoji — stiker TIDAK bisa jadi reaksi.) */
  r = await jalankan('stikreact', { args: ['1', '😭'], jenis: 'imageMessage' });
  const adaReaksi = r.keluar.some((k) => k.jenis === 'reaksi');
  cek('stikreact — reaksi emoji + stiker terkirim',
    adaReaksi && adaJenis(r.keluar, 'sticker'),
    (adaReaksi ? 'reaksi 😭 terpasang, ' : 'reaksi gagal, ') + (adaJenis(r.keluar, 'sticker') ? 'stiker terkirim' : 'stiker tidak terkirim'));

  r = await jalankan('hapusstik', { args: ['all'] });
  cek('hapusstik all — pack kosong', /dihapus|kosong/i.test(teksDari(r.keluar)), teksDari(r.keluar).split('\n')[0]);

  /* --------------------------- 2. MEDIA LAINNYA -------------------------- */
  r = await jalankan('swgcall', { jenis: 'imageMessage', grup: true });
  cek('swgcall — foto jadi sambutan grup', /disimpan/i.test(teksDari(r.keluar)), teksDari(r.keluar).split('\n')[0]);

  r = await jalankan('seticon', { jenis: 'imageMessage' });
  cek('seticon — pasang ikon profil', /disimpan/i.test(teksDari(r.keluar)), teksDari(r.keluar).split('\n')[0]);

  r = await jalankan('jpg2png', { jenis: 'imageMessage' });
  cek('jpg2png — hasil PNG', adaJenis(r.keluar, 'image'), r.galat ? r.galat.message : '');

  r = await jalankan('trigger', { jenis: 'imageMessage' });
  cek('trigger — efek gambar', adaJenis(r.keluar, 'image'), r.galat ? r.galat.message : '');

  r = await jalankan('faviconico', { jenis: 'imageMessage' });
  cek('faviconico — file .ico', adaJenis(r.keluar, 'document'), r.galat ? r.galat.message : '');

  /* ------------------------ 3. SPOTIFY LIVE (jaringan) -------------------- */
  r = await jalankan('spotifylive', { args: ['melukis', 'senja'] });
  /* kartu sekarang AIRich: isinya bisa berupa kartu rich (relayMessage) atau
     teks + gambar biasa kalau perangkat tidak mendukung. Dua-duanya diterima. */
  const teksKartu = r.keluar.map((k) => String(k.teks || k.isi.caption || k.isi.text || k.isi || '')).join('\n');
  const kartu = r.keluar.find((k) => k.jenis === 'image');
  /* kartu sekarang AIRich: grid sampul + tabel lagu (bukan teks bernomor) */
  cek('spotifylive — kartu daftar lagu',
    /spotify/i.test(teksKartu) && /Never Gonna Give You Up/i.test(teksKartu) && /Rick Astley/i.test(teksKartu),
    kartu ? `${Math.round(kartu.ukuran / 1024)} KB sampul` : 'kartu teks + tabel');

  r = await jalankan('spotifylive', { args: ['1'] });
  const audio = r.keluar.find((k) => k.jenis === 'audio');
  const thumbLagu = audio && (audio.isi.song ? audio.isi.song.artwork : audio.isi.jpegThumbnail);
  cek('spotifylive — audio 30 dtk + thumbnail',
    !!(audio && audio.ukuran > 200000 && thumbLagu && thumbLagu.length > 1000),
    audio ? `${Math.round(audio.ukuran / 1024)} KB audio, thumb ${Math.round((thumbLagu || Buffer.alloc(0)).length / 1024)} KB` : (r.galat ? r.galat.message : 'tidak ada audio'));

  /* ----------------------------- bersih-bersih --------------------------- */
  try { fs.rmSync(path.join(cfg.paths.root, 'data', 'stikerku'), { recursive: true, force: true }); } catch (_) {}
  try { fs.rmSync(path.join(cfg.paths.root, 'data', 'ikon'), { recursive: true, force: true }); } catch (_) {}
  try { fs.rmSync(path.join(cfg.paths.root, 'assets', 'welcome'), { recursive: true, force: true }); } catch (_) {}

  console.log(baris.join('\n'));
  console.log(`\n===== ${lulus} lulus, ${gagal} gagal =====`);
  process.exit(gagal ? 1 : 0);
})();
