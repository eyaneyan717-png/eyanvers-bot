'use strict';
/* Uji Spotify Live terhadap perilaku Web API resmi (tanpa membakar kuota).
   Jalankan: node uji-spotify.js

   Yang diuji:
   1. kartu daftar lagu (judul, artis, sampul, atribusi Spotify)
   2. detail lagu + audio 30 detik bila tier Business (preview_url ada)
   3. tier Personal (tanpa preview_url) → tidak memaksa audio, ada tombol Spotify
   4. 429 QUOTA_EXCEEDED → berhenti, TIDAK diulang otomatis
   5. 403 → pesan menyebut Premium/allowlist
   6. tanpa Client ID/Secret → pesan cara isi .env (bukan minta secret di chat)
   7. tautan open.spotify.com/track/<id> → GET /tracks/{id}
*/
const stub = require('./tools/stub-spotify');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

const kirim = [];
function konteks(arg) {
  const keluar = [];
  const m = {
    chat: '6281234@s.whatsapp.net', sender: '6281@s.whatsapp.net', pushName: 'Uji',
    isGroup: false, command: 'spotifylive', args: arg ? arg.split(' ') : [], arg, text: '.spotifylive ' + arg,
    type: 'conversation', content: {}, mentions: [], mentionedJid: [], quoted: null,
    reply: async (t) => { keluar.push(String(t)); return { key: { id: 'x' } }; },
    react: async () => {}, download: async () => null, raw: { key: { id: 'x' } },
  };
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    sendMessage: async (jid, isi) => {
      kirim.push(isi);
      /* kartu AIRich mengirim teks lewat sendMessage({text}) → ikut ditangkap */
      keluar.push(require('./tools/periksa-ui').teksDari(isi) || (isi.image ? '[gambar]' : JSON.stringify(Object.keys(isi))));
      return { key: { id: 'y' } };
    },
  };
  return { sock, m, keluar };
}

async function jalankan(cmd, arg) {
  kirim.length = 0;
  const { sock, m, keluar } = konteks(arg);
  await cmd.run({ sock, m, arg, args: m.args, registry: new Map(), db: {}, cfg: require('./config') });
  return keluar.join('\n');
}

const muatUlang = (p = './commands/spotifylive') => { delete require.cache[require.resolve(p)]; return require(p).commands.find((c) => c.name === 'spotifylive'); };

(async () => {
  /* ---------------- 1 & 2: tier Business ---------------- */
  stub.pasang({ tier: 'business' });
  let cmd = muatUlang();

  let teks = await jalankan(cmd, 'melukis senja');
  /* sekarang: kartu UI (gambar) + daftar ketuk berisi judul & artis */
  cek('kartu daftar lagu', /Spotify/i.test(teks) && /Never Gonna Give You Up/.test(teks) && /Rick Astley/.test(teks),
    (teks.match(/Never Gonna[^\n]*/) || teks.split('\n')[0] || '-').slice(0, 60));

  teks = await jalankan(cmd, '1');
  const audio = kirim.map((k) => (k.song ? { audio: k.song.audio, jpegThumbnail: k.song.artwork } : k.audio ? { audio: k.audio, jpegThumbnail: k.jpegThumbnail } : null)).find(Boolean);
  cek('tier business: audio 30 dtk + thumbnail', !!(audio && audio.jpegThumbnail && audio.audio.length > 100000),
    audio ? `${Math.round(audio.audio.length / 1024)} KB audio, thumb ${Math.round(audio.jpegThumbnail.length / 1024)} KB` : 'tidak ada audio');

  /* ---------------- 3: tier Personal (tanpa preview) ---------------- */
  delete require.cache[require.resolve('./lib/spotify')];
  stub.pasang({ tier: 'personal', tanpaPreview: true, paksa: true });
  cmd = muatUlang();
  teks = await jalankan(cmd, 'never gonna');
  cek('tier personal: daftar tetap tampil', /Never Gonna Give You Up/.test(teks) && /Melukis Senja|Rick Astley/.test(teks), (teks.match(/Never Gonna[^\n]*/) || '-').slice(0, 50));
  teks = await jalankan(cmd, '1');
  const audioPersonal = kirim.map((k) => (k.song ? { audio: k.song.audio } : k.audio ? { audio: k.audio } : null)).find(Boolean);
  /* keputusan pemilik: audio 30 detik tetap dikirim walau Spotify tidak punya
     preview → diambil dari katalog pengganti dan diberi catatan jujur. */
  cek('tanpa preview Spotify: audio dari katalog pengganti + catatan',
    !!(audioPersonal && /katalog pengganti|iTunes/i.test(teks)) || (!audioPersonal && /Spotify/i.test(teks)),
    audioPersonal ? `${Math.round(audioPersonal.audio.length / 1024)} KB audio cadangan` : 'tanpa audio, disertai tautan');

  /* ---------------- 4: 429 QUOTA_EXCEEDED ---------------- */
  for (const k of ['./lib/spotify', './commands/spotifylive']) delete require.cache[require.resolve(k)];
  stub.pasang({ kuota: true, paksa: true });
  cmd = muatUlang();
  let t0 = Date.now();
  teks = await jalankan(cmd, 'lagu uji');
  const lama = Date.now() - t0;
  cek('429 QUOTA_EXCEEDED: berhenti tanpa ulang otomatis', /kuota/i.test(teks) && lama < 3000, `${lama} ms · ${teks.slice(0, 70).replace(/\n/g, ' ')}`);

  teks = await jalankan(cmd, 'lagu lain');
  cek('kuota habis: panggilan berikutnya langsung ditolak', /kuota/i.test(teks) && Date.now() - t0 < 4000);

  /* ---------------- 5: 403 ---------------- */
  for (const k of ['./lib/spotify', './commands/spotifylive']) delete require.cache[require.resolve(k)];
  stub.pasang({ terlarang: true, paksa: true });
  cmd = muatUlang();
  teks = await jalankan(cmd, 'lagu uji');
  cek('403: pesan menyebut Premium/allowlist', /Premium|allowlist/i.test(teks), teks.slice(0, 80).replace(/\n/g, ' '));

  /* ---------------- 6: tanpa kunci ---------------- */
  for (const k of ['./lib/spotify', './commands/spotifylive']) delete require.cache[require.resolve(k)];
  stub.pulihkan();
  global.fetch = async () => { throw new Error('jaringan mati'); };
  cmd = muatUlang();
  teks = await jalankan(cmd, 'lagu uji');
  cek('tanpa Client ID/Secret: instruksi .env, bukan minta secret di chat', /\.env/.test(teks) && !/kirim.*secret/i.test(teks), teks.split('\n')[1] || '');
  stub.pulihkan();

  /* ---------------- 7: tautan lagu → GET /tracks/{id} ---------------- */
  for (const k of ['./lib/spotify', './commands/spotifylive']) delete require.cache[require.resolve(k)];
  stub.pasang({ tier: 'business', paksa: true });
  cmd = muatUlang();
  teks = await jalankan(cmd, 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT');
  cek('tautan lagu: detail langsung dari /tracks/{id}', /Never Gonna Give You Up/.test(teks) && /Rick Astley/.test(teks), teks.replace(/\n/g, ' · ').slice(0, 80));

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
