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
      return { detik: 2, ogg: 2048, webp: 4096, id: 'mock-sticker' };
    };
    {
      const bytes = Buffer.from('audio-direct');
      const { m, out } = buatM({ type: 'audioMessage', mimetype: 'audio/ogg; codecs=opus', bytes });
      await cmd.run({ sock: { marker: 'direct' }, m });
      const call = panggilan.at(-1);
      cek('pesan audio langsung -> buffer dikirim ke pembuat stiker', !!call && call.buf.equals(bytes));
      cek('socket, chat, MIME, dan batas 10 detik diteruskan', !!call && call.sock.marker === 'direct' && call.jid === m.chat && call.opsi.mimetype.includes('ogg') && call.opsi.maxDetik === 10);
      cek('balasan sukses dan reaksi 🔊', out.reply.length === 1 && /STIKER AUDIO BERHASIL/i.test(out.reply[0]) && out.react.includes('🔊'));
    }
    {
      const bytes = Buffer.from('audio-quoted');
      const quoted = { type: 'documentMessage', content: { mimetype: 'audio/mpeg', fileName: 'voice.mp3' }, download: async () => bytes };
      const { m, out } = buatM({ type: 'conversation', mimetype: '', quoted, bytes: Buffer.from('wrong') });
      await cmd.run({ sock: {}, m });
      cek('reply dokumen audio MP3 -> quoted.download dipakai', panggilan.at(-1)?.buf.equals(bytes));
      cek('MIME dan nama file MP3 diteruskan ke konverter', panggilan.at(-1)?.opsi.mimetype === 'audio/mpeg' && panggilan.at(-1)?.opsi.fileName === 'voice.mp3');
      cek('reply audio mendapat konfirmasi sukses', out.reply.length === 1 && /STIKER AUDIO BERHASIL/i.test(out.reply[0]));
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

  console.log('\n' + (gagal === 0 ? '✅ SEMUA LULUS' : '❌ GAGAL: ' + gagal + ' butir'));
  process.exit(gagal === 0 ? 0 : 1);
})().catch((e) => { console.error('FATAL', e.stack.slice(0, 700)); process.exit(1); });
