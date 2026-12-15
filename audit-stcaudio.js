/* =====================================================================
 * AUDIT .stcaudio — file audio/voice note -> WhatsApp audio sticker.
 *
 * Jalankan: AUDIT_MODE=1 node audit-stcaudio.js
 * Membuat nada uji lokal sebentar; tidak mengunggah/kirim ke WhatsApp.
 * ===================================================================== */
process.env.AUDIT_MODE = '1';

const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const execFileP = promisify(execFile);
const cfg = require('./config');
const audioLib = require('./lib/stiker-audio');
const tools = require('./lib/tools');
const FF = (() => { try { return require('ffmpeg-static'); } catch (_) { return 'ffmpeg'; } })();
let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

function buatM({ type = 'audioMessage', mimetype = 'audio/ogg; codecs=opus', quoted = null, bytes = Buffer.from('mock-audio') } = {}) {
  const out = { reply: [], react: [] };
  const m = {
    sender: '628111@s.whatsapp.net',
    chat: '120363000000000000@g.us', type, mimetype,
    content: { mimetype }, quoted,
    raw: { key: { id: 'mock-command' } },
    download: async () => bytes,
    react: async (emoji) => { out.react.push(emoji); },
    reply: async (text) => { out.reply.push(String(text)); }
  };
  return { m, out };
}

(async () => {
  console.log('== 1. REGISTRY & INPUT GUIDE ==');
  const reg = require('./commands');
  const cmd = reg.get('stcaudio');
  cek('.stcaudio terdaftar dalam kategori sticker', !!cmd && cmd.name === 'stcaudio' && cmd.category === 'sticker' && typeof cmd.run === 'function');
  cek('tidak menimpa .saudio (video bersuara)', !!reg.get('saudio') && reg.get('saudio').name === 'saudio');
  cek('MIME generik dapat memakai ekstensi nama file', audioLib.ekstensiAudio('application/octet-stream', 'voice.mp3') === 'mp3');
  {
    const { m, out } = buatM({ type: 'imageMessage', mimetype: 'image/jpeg' });
    await cmd.run({ sock: {}, m });
    cek('tanpa audio -> panduan .stcaudio, bukan proses media salah', out.reply.length === 1 && /voice note|audio/i.test(out.reply[0]) && /stcaudio/.test(out.reply[0]));
  }

  console.log('\n== 2. COMMAND DOWNLOAD ROUTING (MOCK) ==');
  const asli = audioLib.kirimStikerAudioDariAudio;
  const panggilan = [];
  try {
    audioLib.kirimStikerAudioDariAudio = async (sock, jid, buf, opsi) => {
      panggilan.push({ sock, jid, buf, opsi });
      return { cara: 'sound-sticker', detik: 2, ogg: 2048, webp: 4096, id: 'mock-sticker' };
    };
    {
      const bytes = Buffer.from('audio-direct');
      const { m, out } = buatM({ type: 'audioMessage', mimetype: 'audio/ogg; codecs=opus', bytes });
      await cmd.run({ sock: { marker: 'direct' }, m });
      const call = panggilan.at(-1);
      cek('pesan audio langsung -> buffer dikirim ke pembuat stiker', !!call && call.buf.equals(bytes));
      cek('socket, chat, MIME, dan batas 10 detik diteruskan', !!call && call.sock.marker === 'direct' && call.jid === m.chat && call.opsi.mimetype.includes('ogg') && call.opsi.maxDetik === 10);
      cek('balasan sukses dan reaksi 🔊', out.reply.length === 1 && /STIKER BERSUARA|STIKER \+ SUARA/i.test(out.reply[0]) && out.react.includes('🔊'));
    }
    {
      const bytes = Buffer.from('audio-quoted');
      const quoted = { type: 'documentMessage', content: { mimetype: 'audio/mpeg', fileName: 'voice.mp3' }, download: async () => bytes };
      const { m, out } = buatM({ type: 'conversation', mimetype: '', quoted, bytes: Buffer.from('wrong') });
      await cmd.run({ sock: {}, m });
      cek('reply dokumen audio MP3 -> quoted.download dipakai', panggilan.at(-1)?.buf.equals(bytes));
      cek('MIME dan nama file MP3 diteruskan ke konverter', panggilan.at(-1)?.opsi.mimetype === 'audio/mpeg' && panggilan.at(-1)?.opsi.fileName === 'voice.mp3');
      cek('reply audio mendapat konfirmasi sukses', out.reply.length === 1 && /STIKER BERSUARA|STIKER \+ SUARA/i.test(out.reply[0]));
    }
    {
      const { m, out } = buatM({ type: 'audioMessage', bytes: Buffer.alloc(20 * 1024 * 1024 + 1) });
      await cmd.run({ sock: {}, m });
      cek('file >20 MB ditolak sebelum konversi', panggilan.length === 2 && /20 MB/.test(out.reply[0] || ''));
    }
    {
      audioLib.kirimStikerAudioDariAudio = async () => { throw new Error('mock conversion failure'); };
      const { m, out } = buatM();
      await cmd.run({ sock: {}, m });
      cek('gagal konversi -> balasan error yang jelas', /Gagal membuat stiker audio.*mock conversion failure/i.test(out.reply[0] || ''));
    }
  } finally {
    audioLib.kirimStikerAudioDariAudio = asli;
  }


  /* ===== 2b. ALUR DUA LANGKAH: STIKER DULU, AUDIO DITEMPELKAN ===== */
  console.log('\n== 2b. TANAM SUARA KE STIKER (STIKER DULU, AUDIO MENYUSUL) ==');
  {
    const asliDariStiker = audioLib.kirimStikerAudioDariStiker;
    const tanam = [];
    audioLib.kirimStikerAudioDariStiker = async (sock, jid, stiker, audio, opsi) => {
      tanam.push({ jid, stiker, audio, opsi });
      return { cara: 'sound-sticker', detik: 10, ogg: 20480, webp: stiker.length };
    };
    try {
      /* langkah 1: kirim stiker -> disimpan, TIDAK dibuatkan stiker baru */
      const stikerBuf = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBPVP8 '), Buffer.alloc(400, 7)]);
      const { m: m1, out: o1 } = buatM({ type: 'stickerMessage', bytes: stikerBuf });
      await cmd.run({ sock: {}, m: m1 });
      cek('stiker disimpan dulu, bukan langsung dijadikan stiker baru', o1.reply.length === 1 ? /STIKER DISIMPAN/i.test(o1.reply[0]) : false, String(o1.reply[0] || '').split('\n')[0].slice(0, 46));
      cek('bot minta audio sebagai langkah kedua', /audio/i.test(o1.reply[0] || '') && /10 detik/i.test(o1.reply[0] || ''));
      cek('tidak ada pemanggilan pembuat stiker saat langkah 1', tanam.length === 0);

      /* langkah 2: kirim audio -> ditempelkan ke stiker tadi */
      const audioBuf = Buffer.from('audio-uji-dua-langkah');
      const { m: m2, out: o2 } = buatM({ type: 'audioMessage', mimetype: 'audio/ogg; codecs=opus', bytes: audioBuf });
      await cmd.run({ sock: {}, m: m2 });
      cek('audio ditempelkan ke stiker yang disimpan', tanam.length === 1 && tanam[0].stiker.equals(stikerBuf) && tanam[0].audio.equals(audioBuf));
      cek('batas 10 detik dipakai saat menempel', tanam[0] && tanam[0].opsi.maxDetik === 10);
      cek('balasan menyebut suara ditempelkan ke stiker', /DITEMPELKAN KE STIKERMU/i.test(o2.reply[0] || ''), String(o2.reply[0] || '').split('\n')[0].slice(0, 46));

      /* stiker dihapus dari simpanan setelah dipakai */
      const { m: m3, out: o3 } = buatM({ type: 'audioMessage', bytes: audioBuf });
      const asliDariAudio = audioLib.kirimStikerAudioDariAudio;
      let lewatVisualizer = 0;
      audioLib.kirimStikerAudioDariAudio = async () => { lewatVisualizer++; return { cara: 'sound-sticker', detik: 3, ogg: 4096, webp: 8192 }; };
      await cmd.run({ sock: {}, m: m3 });
      audioLib.kirimStikerAudioDariAudio = asliDariAudio;
      cek('setelah dipakai, audio berikutnya kembali ke visualizer', lewatVisualizer === 1 && tanam.length === 1, 'visualizer=' + lewatVisualizer);
      cek('stiker tanpa audio tetap aman (tidak error)', /STIKER/i.test(String(o3.reply[0] || '')));
    } finally {
      audioLib.kirimStikerAudioDariStiker = asliDariStiker;
    }
  }

  console.log('\n== 3. KONVERSI AUDIO OFFLINE (FFMPEG) ==');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-stcaudio-'));
  try {
    const src = path.join(dir, 'tone.ogg');
    await execFileP(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=440:duration=1.6', '-c:a', 'libopus', '-b:a', '48k', '-ar', '48000', '-ac', '1', '-f', 'ogg', src], { timeout: 30000 });
    const audio = fs.readFileSync(src);
    const hasil = await audioLib.buatVisualizerMp4(audio, { mimetype: 'audio/ogg; codecs=opus', maxDetik: 8 });
    cek('audio -> MP4 visualizer persegi dibuat', Buffer.isBuffer(hasil.video) && hasil.video.length > 1000 && hasil.video.toString('ascii', 4, 8) === 'ftyp');
    cek('MP4 hasil visualizer memiliki stream audio', await audioLib.punyaAudio(hasil.video, 'mp4'));
    const ogg = await audioLib.buatAudioOgg(hasil.video, 8);
    cek('audio sticker hasil ekstraksi berupa Ogg/Opus', ogg.length > 512 && ogg.subarray(0, 4).toString() === 'OggS');
    const mp3Path = path.join(dir, 'tone.mp3');
    await execFileP(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=660:duration=1.2', '-c:a', 'libmp3lame', '-b:a', '64k', '-ar', '44100', mp3Path], { timeout: 30000 });
    const mp3 = await audioLib.buatVisualizerMp4(fs.readFileSync(mp3Path), { mimetype: 'audio/mpeg', maxDetik: 8 });
    cek('audio MP3 -> visualizer MP4 dengan suara', mp3.video.length > 1000 && await audioLib.punyaAudio(mp3.video, 'mp4'));
    const m4aPath = path.join(dir, 'tone.m4a');
    await execFileP(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=880:duration=1.2', '-c:a', 'aac', '-b:a', '64k', '-ar', '44100', m4aPath], { timeout: 30000 });
    const m4a = await audioLib.buatVisualizerMp4(fs.readFileSync(m4aPath), { mimetype: 'audio/mp4', maxDetik: 8 });
    cek('audio M4A/AAC -> visualizer MP4 dengan suara', m4a.video.length > 1000 && await audioLib.punyaAudio(m4a.video, 'mp4'));
    const webp = await tools.videoToSticker(hasil.video);
    cek('visualizer menjadi WebP animasi <=500 KB', webp.length > 1024 && webp.length <= 500 * 1024 && webp.subarray(0, 4).toString() === 'RIFF' && webp.subarray(8, 12).toString() === 'WEBP', webp.length + ' bytes');
  } finally {
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch (_) {}
  }

  /* ============ 4. WIRE SOUND STICKER (JALUR RESMI BAILEYS) ============
   * Ini uji yang membuktikan "audio benar-benar menempel di stiker":
   * pesan yang dihasilkan harus berbentuk
   *   audioStickerMessage → message → stickerMessage → audioMessage
   */
  console.log('\n== 4. SOUND STICKER: SUARA NEMPEL DI STIKER ==');
  {
    const B = require('@whiskeysockets/baileys');
    cek('Baileys terpasang mendukung sound sticker', audioLib.SOUND_STICKER_DIDUKUNG === true, require('@whiskeysockets/baileys/package.json').version);
    cek('StickerMessage punya field audioMessage (26)', B.proto.Message.StickerMessage.prototype.hasOwnProperty('audioMessage'));
    cek('Message punya pembungkus audioStickerMessage (134)', B.proto.Message.prototype.hasOwnProperty('audioStickerMessage'));
    cek('batas ukuran suara 1 MB & 30 detik', audioLib.SOUND_MAX_BYTES === 1000000 && audioLib.SOUND_MAX_DETIK === 30);
    cek('MP3 ditolak sebagai suara stiker (WA hanya Ogg/Opus & MP4)', audioLib.oggOpusValid(Buffer.from('ID3 mp3 palsu')) === false);

    const dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-wire-'));
    try {
      const src = path.join(dir2, 'nada.ogg');
      await execFileP(FF, ['-y', '-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=frequency=520:duration=2', '-c:a', 'libopus', '-b:a', '48k', '-ar', '48000', '-ac', '1', '-f', 'ogg', src], { timeout: 30000 });
      const ogg = fs.readFileSync(src);
      cek('audio uji sah sebagai Ogg/Opus', audioLib.oggOpusValid(ogg) === true, ogg.length + ' byte');

      /* bangun isi pesan seperti WhatsApp Web (upload palsu, tanpa jaringan) */
      const upload = async () => ({ mediaUrl: 'https://mmg.whatsapp.net/uji.enc', directPath: '/v/uji.enc', meta_hmac: Buffer.from('h'), fileEncSha256: undefined, fileSha256: undefined, objectId: 'uji' });
      const webp = await tools.videoToSticker(await audioLib.buatVisualizerMp4(ogg, { mimetype: 'audio/ogg; codecs=opus', maxDetik: 3 }).then(r => r.video));
      const isi = await B.generateWAMessageContent({ sticker: webp, sound: ogg }, { upload });
      const stiker = isi && isi.audioStickerMessage && isi.audioStickerMessage.message && isi.audioStickerMessage.message.stickerMessage;
      cek('pesan dibungkus audioStickerMessage (bukan stiker biasa)', !!stiker, Object.keys(isi || {}).join(','));
      cek('stiker membawa audioMessage (suara menempel)', !!(stiker && stiker.audioMessage));
      cek('audio memakai Ogg/Opus + durasi terisi', !!(stiker && stiker.audioMessage && /ogg/.test(String(stiker.audioMessage.mimetype)) && stiker.audioMessage.seconds > 0), stiker && stiker.audioMessage ? stiker.audioMessage.mimetype + ' ' + stiker.audioMessage.seconds + 's' : '-');
      cek('audio punya url & mediaKey (benar-benar diunggah)', !!(stiker && stiker.audioMessage && stiker.audioMessage.url && stiker.audioMessage.mediaKey));

      /* jalur kirim sungguhan (sock palsu): harus SATU pesan berisi sticker+sound */
      const panggilan = [];
      const sockPalsu = { sendMessage: async (jid, isi2, opsi2) => { panggilan.push({ jid, isi: isi2, opsi: opsi2 }); return { key: { id: 'x' } }; } };
      const hasil = await audioLib.kirimStikerAudio(sockPalsu, '628111@s.whatsapp.net', await audioLib.buatVisualizerMp4(ogg, { mimetype: 'audio/ogg; codecs=opus', maxDetik: 3 }).then(r => r.video), { maxDetik: 3 });
      const p = panggilan[0] || {};
      cek('hanya SATU pesan terkirim (stiker + suara sekaligus)', panggilan.length === 1, panggilan.length + ' pesan');
      cek('payload berisi sticker & sound', !!(p.isi && p.isi.sticker && p.isi.sound && audioLib.oggOpusValid(p.isi.sound)));
      cek('hasil melaporkan cara "sound-sticker"', hasil.cara === 'sound-sticker', hasil.cara + ' • ' + Math.round(hasil.ogg / 1024) + ' KB');

    /* tempel suara ke stiker yang sudah ada: satu pesan {sticker, sound} */
    const webpAsli = await tools.videoToSticker(await audioLib.buatVisualizerMp4(ogg, { mimetype: 'audio/ogg; codecs=opus', maxDetik: 1 }).then(r => r.video));
    cek('stiker WebP dikenali (bukan gambar lain)', audioLib.webpValid(webpAsli) === true);
    const panggilan2 = [];
    const sock2 = { sendMessage: async (jid, isi) => { panggilan2.push(isi); return { key: { id: 'y' } }; } };
    const hasil2 = await audioLib.kirimStikerAudioDariStiker(sock2, '628111@s.whatsapp.net', webpAsli, ogg, { mimetype: 'audio/ogg; codecs=opus', maxDetik: 10 });
    cek('tanam suara: SATU pesan { sticker, sound }', panggilan2.length === 1 && !!(panggilan2[0].sticker && panggilan2[0].sound) && audioLib.oggOpusValid(panggilan2[0].sound), hasil2.cara);
    /* wire-nya juga harus sound sticker, bukan stiker bisu */
    const isiTanam = await B.generateWAMessageContent({ sticker: webpAsli, sound: ogg }, { upload });
    cek('stiker pemain + audio = audioStickerMessage', !!(isiTanam.audioStickerMessage && isiTanam.audioStickerMessage.message.stickerMessage.audioMessage));

    } finally {
      try { fs.rmSync(dir2, { recursive: true, force: true }); } catch (_) {}
    }
  }

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e.stack.slice(0, 700)); process.exit(1); });
