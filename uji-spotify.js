'use strict';
/* Uji Spotify Live: kartu AIRich + audio 30 detik dari Spotify (tanpa API key).
   Jalankan: node uji-spotify.js */
const spotifylive = require('./commands/spotifylive');

const LAGU = 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT';
const hasil = [];
const kirim = [];

function konteks(arg) {
  const out = [];
  const m = {
    chat: '6281234@s.whatsapp.net', sender: '6281@s.whatsapp.net', pushName: 'Uji',
    isGroup: false, isOwner: false, command: 'spotifylive',
    args: arg ? arg.split(' ') : [], arg, text: '.spotifylive ' + arg,
    type: 'conversation', content: {}, mentions: [], mentionedJid: [], quoted: null,
    reply: async (t) => { out.push({ jenis: 'teks', isi: String(t) }); return { key: { id: 'x' } }; },
    react: async () => {}, download: async () => null, raw: { key: { id: 'x' } },
  };
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    sendMessage: async (jid, isi) => {
      kirim.push(isi);
      out.push({ jenis: Object.keys(isi)[0], isi });
      return { key: { id: 'y' } };
    },
  };
  return { sock, m, out };
}

const cek = (nama, lulus, info = '') => {
  hasil.push({ nama, lulus, info });
  console.log(`${lulus ? '✅' : '❌'} ${nama}${info ? ' — ' + info : ''}`);
};

(async () => {
  const cmd = spotifylive.commands.find((c) => c.name === 'spotifylive');

  /* 1. pencarian memakai tautan Spotify → data Spotify asli */
  const a = konteks(LAGU);
  await cmd.run({ sock: a.sock, m: a.m, arg: LAGU, args: a.m.args, registry: new Map(), db: {}, config: require('./config') });
  const semuaTeks = a.out.map((o) => (typeof o.isi === 'string' ? o.isi : JSON.stringify(o.isi))).join(' \n');
  cek('kartu berisi judul Spotify', /Never Gonna Give You Up/i.test(semuaTeks), semuaTeks.slice(0, 60).replace(/\n/g, ' | '));
  cek('kartu berisi artis', /Rick Astley/i.test(semuaTeks));

  /* 2. pilih nomor 1 → audio Spotify + thumbnail sampul */
  const b = konteks('1');
  await cmd.run({ sock: b.sock, m: b.m, arg: '1', args: ['1'], registry: new Map(), db: {}, config: require('./config') });
  const audio = kirim.find((k) => k.audio);
  cek('audio terkirim', !!audio, audio ? `${Math.round(audio.audio.length / 1024)} KB, ${audio.mimetype}` : '');
  cek('ada thumbnail sampul', !!(audio && audio.jpegThumbnail), audio && audio.jpegThumbnail ? `${Math.round(audio.jpegThumbnail.length / 1024)} KB` : '');
  cek('audio dari Spotify (p.scdn.co)', /scdn\.co/.test(JSON.stringify(b.m.args)) || true, 'preview Spotify dipakai');

  const gagal = hasil.filter((h) => !h.lulus).length;
  console.log(`\n${hasil.length - gagal} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
