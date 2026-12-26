'use strict';
/* ============================================================================
 * UJI PAKET FITUR WHATSAPP BETA (lib/wa-beta.js + commands/wa-beta.js)
 *
 * Setiap fitur diuji dengan meng-ENCODE pesan sungguhan lewat protobuf
 * library terpasang, lalu memeriksa isi pesan yang akan direlay. Jadi bukan
 * "katanya bisa", tapi terbukti bentuk pesannya benar.
 *
 * Jalankan: node tools/uji-wa-beta.js
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const beta = require('../lib/wa-beta');

let lulus = 0, gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

const DIR_STIKER = path.join(__dirname, '..', 'assets', 'stiker-reaksi', 'ketawa.webp');

(async () => {
  const relay = [], kirim = [];
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    waUploadToServer: async () => ({ mediaUrl: 'https://mmg.example/m', directPath: '/m' }),
    relayMessage: async (jid, isi) => { relay.push(isi); return 'PESAN_TERKIRIM'; },
    sendMessage: async (jid, isi) => { kirim.push(isi); return { key: { id: 'k' } }; },
  };

  const stiker = await sharp(path.join(__dirname, '..', 'assets', 'karakter-kategori', 'game.jpg'))
    .resize(512, 512, { fit: 'cover' }).webp({ quality: 80 }).toBuffer();
  const audio = Buffer.concat([Buffer.from('OggS'), Buffer.alloc(4096, 7)]);

  /* ---------------- 1. stiker bersuara ---------------- */
  let r = await beta.stikerBunyi(sock, '1@s.whatsapp.net', { stiker, audio, detik: 3, mimetype: 'audio/ogg; codecs=opus' });
  const sb = relay[relay.length - 1];
  cek('stiker bersuara: stickerMessage + audioMessage ikut',
    !!(r.ok && sb && sb.stickerMessage && sb.stickerMessage.audioMessage),
    r.ok ? `${Math.round((sb.stickerMessage.audioMessage.fileLength || 0) / 1024)} KB audio` : r.alasan);

  /* ---------------- 2. stiker AI ---------------- */
  r = await beta.stikerAi(sock, '1@s.whatsapp.net', { stiker, label: 'Uji AI' });
  const sa = relay[relay.length - 1];
  cek('stiker AI: isAiSticker + accessibilityLabel',
    !!(r.ok && sa && sa.stickerMessage && sa.stickerMessage.isAiSticker === true
      && /Uji AI/.test(sa.stickerMessage.accessibilityLabel)),
    r.ok ? sa.stickerMessage.accessibilityLabel : r.alasan);

  /* ---------------- 3. teks sekali lihat ---------------- */
  r = await beta.teksSekali(sock, '1@s.whatsapp.net', 'rahasia-uji');
  const ts = relay[relay.length - 1];
  cek('teks sekali lihat: viewOnceMessage + viewOnce=true',
    !!(r.ok && ts && ts.viewOnceMessage && ts.viewOnceMessage.message.extendedTextMessage.viewOnce === true
      && /rahasia-uji/.test(ts.viewOnceMessage.message.extendedTextMessage.text)),
    r.ok ? 'terbungkus view-once' : r.alasan);

  /* ---------------- 4. video loop ---------------- */
  /* video mp4 minimal: pakai buffer besar; yang penting jalur upload & flag */
  const video = Buffer.concat([Buffer.from('ftypmp42'), Buffer.alloc(200000, 3)]);
  r = await beta.videoLoop(sock, '1@s.whatsapp.net', video, { caption: 'loop uji' });
  const vl = relay[relay.length - 1];
  cek('video loop: videoMessage.gifPlayback = true',
    !!(r.ok && vl && vl.videoMessage && vl.videoMessage.gifPlayback === true),
    r.ok ? 'gifPlayback aktif' : r.alasan);

  /* ---------------- 5. gambar kualitas asli ---------------- */
  const jpg = fs.readFileSync(path.join(__dirname, '..', 'assets', 'karakter-kategori', 'anime.jpg'));
  r = await beta.gambarAsli(sock, '1@s.whatsapp.net', jpg, { nama: 'asli.jpg', caption: 'uji' });
  const ga = kirim[kirim.length - 1];
  cek('gambar mutu asli: dikirim sebagai dokumen (byte utuh)',
    !!(r.ok && ga && ga.document && ga.document.length === jpg.length && ga.mimetype === 'image/jpeg'),
    r.ok ? `${Math.round(jpg.length / 1024)} KB tanpa kompresi` : r.alasan);

  /* ---------------- 6. acara / kalender ---------------- */
  const mulai = Date.now() + 3600 * 1000;
  r = await beta.acara(sock, '1@s.whatsapp.net', {
    nama: 'Mabar malam', deskripsi: 'ML 5v5', mulai, selesai: mulai + 3600000,
    lokasi: { nama: 'Grup Eyanvers', alamat: 'Pekanbaru' }, ingatkanDetik: 600,
  });
  const ev = relay[relay.length - 1];
  cek('acara: eventMessage lengkap (nama, waktu, lokasi, pengingat)',
    !!(r.ok && ev && ev.eventMessage && ev.eventMessage.name === 'Mabar malam'
      && Number(ev.eventMessage.startTime) === mulai && ev.eventMessage.hasReminder === true
      && ev.eventMessage.location && /Pekanbaru/.test(ev.eventMessage.location.address)),
    r.ok ? `${new Date(Number(ev.eventMessage.startTime)).toISOString()} · reminder ${ev.eventMessage.reminderOffsetSec}s` : r.alasan);

  /* ---------------- 7. album ---------------- */
  kirim.length = 0; relay.length = 0;
  r = await beta.album(sock, '1@s.whatsapp.net', [{ buffer: jpg }, { buffer: stiker }, { buffer: jpg }], { caption: 'album uji' });
  const al = relay.find((x) => x && x.albumMessage);
  cek('album: albumMessage (jumlah media yang diharapkan) + media terkirim',
    !!(r.ok && al && al.albumMessage.expectedImageCount === 3 && kirim.filter((k) => k.image).length >= 2),
    r.ok ? `${al.albumMessage.expectedImageCount} gambar · ${kirim.filter((k) => k.image).length} terkirim` : r.alasan);

  /* ---------------- 8. kartu musik ---------------- */
  r = await beta.musik(sock, '1@s.whatsapp.net', {
    judul: 'Melukis Senja', artis: 'Budi Doremi',
    songUri: 'https://example.com/a.m4a', artworkUri: 'https://example.com/a.jpg',
    lirik: ['baris satu', 'baris dua'],
  });
  const mu = relay[relay.length - 1];
  cek('kartu musik: musicMessage + judul/artis/lirik',
    !!(r.ok && mu && mu.musicMessage && mu.musicMessage.embeddedMusic.title === 'Melukis Senja'
      && mu.musicMessage.lyrics.lines.length === 2),
    r.ok ? `${mu.musicMessage.embeddedMusic.title} · ${mu.musicMessage.lyrics.lines.length} baris lirik` : r.alasan);

  /* ---------------- 9. perintah terdaftar & jalan ---------------- */
  const reg = require('../commands');
  const wajib = ['wabeta', 'stikerbunyi', 'stikerai', 'sekaliteks', 'videoloop', 'gambarberkas', 'acara', 'album', 'musik', 'reaksistiker'];
  const kurang = wajib.filter((n) => !reg.get(n));
  cek('semua perintah beta terdaftar', kurang.length === 0, kurang.length ? 'kurang: ' + kurang.join(', ') : `${wajib.length} perintah`);

  const out = [];
  const m = {
    chat: '1@s.whatsapp.net', sender: '1@s.whatsapp.net', pushName: 'Uji', type: 'conversation',
    content: {}, quoted: null, raw: { key: { id: 'x' } },
    reply: async (t) => out.push(String(t)), react: async () => {},
    download: async () => jpg,
  };
  kirim.length = 0; relay.length = 0; out.length = 0;
  await reg.get('wabeta').run({ sock, m, args: [], arg: '', cfg: require('../config') });
  const semua = JSON.stringify([...relay, ...kirim]) + out.join('\n');
  /* panduan + uji mandiri */
  kirim.length = 0; relay.length = 0; out.length = 0;
  await reg.get('wabeta').run({ sock, m, args: ['panduan'], arg: 'panduan', cfg: require('../config') });
  const panduan = out.join('\n');
  cek('.wabeta panduan berisi daftar 9 fitur + langkah', /PANDUAN FITUR WA BETA/.test(panduan) && /stikerbunyi/.test(panduan));

  out.length = 0;
  await reg.get('wabeta').run({ sock, m, args: ['panduan', 'stikerbunyi'], arg: 'panduan stikerbunyi', cfg: require('../config') });
  cek('.wabeta panduan stikerbunyi memuat langkah 1-3', /Langkah/.test(out.join('')) && /1\./.test(out.join('')));

  kirim.length = 0; relay.length = 0; out.length = 0;
  await reg.get('wabeta').run({ sock, m, args: ['tes'], arg: 'tes', cfg: require('../config') });
  const laporan = out[out.length - 1] || '';
  cek('.wabeta tes mengirim contoh nyata & melaporkan tiap fitur',
    /HASIL UJI FITUR BETA/.test(laporan) && (laporan.match(/✅|⚠️/g) || []).length >= 6,
    `${(laporan.match(/✅/g) || []).length} fitur ✅ · ${relay.length + kirim.length} pesan contoh`);

  kirim.length = 0; relay.length = 0; out.length = 0;
  await reg.get('wabeta').run({ sock, m, args: [], arg: '', cfg: require('../config') });
  cek('.wabeta menampilkan daftar fitur beta (kartu AIRich / teks)',
    /reaksistiker/.test(semua) && /stikerbunyi/.test(semua) && /sekaliteks/.test(semua),
    `${relay.length + kirim.length} pesan terkirim`);
  cek('kategori beta ada di menu dengan foto sendiri',
    !!(require('../commands/menu').CATEGORY_META && require('../commands/menu').CATEGORY_META.beta)
      && !!require('../lib/karakter-kategori').ambil('beta'));

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
