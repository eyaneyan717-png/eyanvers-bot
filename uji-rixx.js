'use strict';
/* Uji tiga fitur gaya Rixx tanpa WhatsApp: spotifylive, stikerku, mabar dino. */
/* stub Spotify: uji perilaku API tanpa membakar kuota asli */
require('./tools/stub-spotify').pasang({ tier: 'business' });

const r = require('./commands');
const cfg = require('./config');
const fs = require('fs');
const path = require('path');

let lulus = 0, gagal = 0;
const cek = (ok, nama, ket = '') => {
  console.log((ok ? '✅' : '❌') + ' ' + nama + (ket ? ' — ' + ket : ''));
  ok ? lulus++ : gagal++;
};

function buatCtx(sender = '628111@s.whatsapp.net', chat = 'uji@g.us') {
  const keluar = [];
  const m = {
    chat, sender, pushName: 'Uji', raw: {}, quoted: null, type: 'text', content: {},
    react: async () => {}, reply: async (t) => keluar.push({ jenis: 'teks', t: String(t) }),
    download: async () => null,
  };
  const sock = {
    sendMessage: async (c, isi) => {
      const { teksDari } = require('./tools/periksa-ui');
      const isiTeks = teksDari(isi);
      if (isi.image) keluar.push({ jenis: 'gambar', caption: String(isi.caption || ''), url: isi.image.url, ukuran: (isi.image.length || 0), t: isiTeks });
      else if (isi.song) keluar.push({ jenis: 'audio', ukuran: isi.song.audio.length || 0, nama: isi.song.title, isi, t: isiTeks });
      else if (isi.audio) keluar.push({ jenis: 'audio', ukuran: isi.audio.length || 0, nama: isi.fileName, isi, t: isiTeks });
      else if (isi.sticker) keluar.push({ jenis: 'stiker', ukuran: isi.sticker.length || 0, t: isiTeks });
      else keluar.push({ jenis: 'teks', t: isiTeks || String(isi.text || '') });
      return {};
    },
  };
  return { m, sock, keluar };
}

(async () => {
  /* ---------------- 1. spotifylive ---------------- */
  {
    const { m, sock, keluar } = buatCtx();
    await r.get('spotifylive').run({ sock, m, args: ['melukis', 'senja'], arg: 'melukis senja', cfg });
    /* kartu sekarang AIRich: terima bentuk kartu rich, teks, atau gambar */
    const teks = keluar.map((k) => k.caption || k.t || '').join('\n');
    const kartu = keluar.find((k) => k.jenis === 'gambar');
    cek(/spotify/i.test(teks) && /(Never Gonna|Melukis)/i.test(teks), 'spotifylive cari lagu', kartu ? 'kartu album + daftar lagu' : 'korsel kartu lagu');

    const { m: m2, sock: s2, keluar: k2 } = buatCtx();
    await r.get('spotifylive').run({ sock: s2, m: m2, args: ['1'], arg: '1', cfg });
    const audio = k2.find((k) => k.jenis === 'audio');
    const thumb = audio && (audio.isi.song ? audio.isi.song.artwork : audio.isi.jpegThumbnail);
    cek(!!audio && audio.ukuran > 200000 && !!thumb, 'spotifylive putar lagu',
      audio ? Math.round(audio.ukuran / 1024) + ' KB audio + thumbnail sampul' : 'tidak ada audio');
  }

  /* ---------------- 2. stikerku ---------------- */
  {
    const { m, sock, keluar } = buatCtx('628222@s.whatsapp.net');
    /* stiker palsu: webp kecil */
    const { execFileSync } = require('child_process');
    const ff = require('ffmpeg-static');
    const tmp = path.join(cfg.paths.tmp, 'uji-stik.png');
    fs.mkdirSync(cfg.paths.tmp, { recursive: true });
    execFileSync(ff, ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=orange:s=200x200', '-frames:v', '1', tmp]);
    const buf = fs.readFileSync(tmp);
    m.type = 'sticker'; m.quoted = null; m.download = async () => buf;
    await r.get('addstik').run({ sock, m, args: [], arg: '', cfg });
    const simpan = keluar.find((k) => /STIKER DISIMPAN/.test(k.t));
    cek(!!simpan, 'addstik simpan stiker');

    const { m: m3, sock: s3, keluar: k3 } = buatCtx('628222@s.whatsapp.net');
    await r.get('stikku').run({ sock: s3, m: m3, args: [], cfg });
    const daftar = k3.find((k) => /PACK STIKER KAMU/.test(k.t));
    cek(!!daftar, 'stikku lihat pack', daftar ? 'ada preview + daftar' : '');

    const { m: m4, sock: s4, keluar: k4 } = buatCtx('628222@s.whatsapp.net');
    await r.get('kirimstik').run({ sock: s4, m: m4, args: ['1'], arg: '1', cfg });
    const stik = k4.find((k) => k.jenis === 'stiker');
    cek(!!stik && stik.ukuran > 400, 'kirimstik kirim nomor 1', stik ? Math.round(stik.ukuran / 1024) + ' KB' : '');

    const { m: m5, sock: s5, keluar: k5 } = buatCtx('628222@s.whatsapp.net');
    await r.get('hapusstik').run({ sock: s5, m: m5, args: ['1'], arg: '1', cfg });
    cek(k5.some((k) => /dihapus/.test(k.t)), 'hapusstik hapus nomor 1');
  }

  /* ---------------- 3. mabar dino ---------------- */
  {
    const host = buatCtx('628333@s.whatsapp.net');
    const tamu = buatCtx('628444@s.whatsapp.net');
    const cmd = r.get('mabardino');
    const auto = async () => tamu.sock.sendMessage(tamu.m.chat, {}, {});
    /* host buka lobi */
    await cmd.run({ sock: host.sock, m: host.m, args: [], cfg });
    cek(host.keluar.some((k) => /LOBI DIBUKA/.test(k.t)), 'mabar dino buka lobi');
    /* tamu gabung */
    await cmd.run({ sock: tamu.sock, m: tamu.m, args: ['gabung'], cfg });
    cek(tamu.keluar.some((k) => /ikut main/.test(k.t)), 'mabar dino gabung');
    /* host mulai */
    let papan = [];
    const kirim = async (teks) => { papan.push(String(teks)); return {}; };
    const dino = require('./lib/mabar-dino');
    /* pakai lib langsung supaya timer bisa dikendalikan di uji */
    dino.batal(host.m.chat);
    dino.buka(host.m.chat, host.m.sender, 'Host');
    dino.gabung(host.m.chat, tamu.m.sender, 'Tamu');
    await dino.mulai(host.m.chat, host.m.sender, kirim);
    cek(papan.some((t) => /MABAR DINO — MULAI/.test(t)), 'mabar dino mulai');
    /* host lompat, tamu tidak */
    const l1 = dino.lompat(host.m.chat, host.m.sender);
    cek(!!l1.ok, 'lompat tercatat');
    await new Promise((res) => setTimeout(res, 2700));
    cek(papan.some((t) => /RINTANGAN 1/.test(t) && /Host lompat/.test(t) && /Tamu kena/.test(t)), 'ronde 1 dihitung bot', papan.slice(-1)[0] ? 'ada laporan rintangan' : '');
    dino.batal(host.m.chat);
  }

  console.log(`\n${gagal ? '❌' : '✅'} ${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
