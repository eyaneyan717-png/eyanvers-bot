'use strict';
/* Uji jalur Pinterest untuk ppcouple / ppwaifu / pphusbu tanpa WhatsApp. */
const animelive = require('./commands/animelive');
const fs = require('fs');

const m = {
  chat: 'uji@g.us',
  raw: { key: { id: 'x' } },
  react: async () => {},
  reply: async (t) => console.log('   reply:', String(t).split('\n')[0]),
};

let awalan = 'uji';
function sockPalsu(kumpulan) {
  return {
    sendMessage: async (chat, isi) => {
      if (isi.image) {
        const buf = Buffer.isBuffer(isi.image) ? isi.image : Buffer.from('url');
        kumpulan.push({ jenis: 'gambar', ukuran: buf.length, caption: isi.caption });
        fs.writeFileSync(`/tmp/${awalan}-${kumpulan.length}.jpg`, buf);
      } else {
        kumpulan.push({ jenis: 'teks', caption: isi.text });
      }
      return {};
    },
  };
}

(async () => {
  let gagal = 0;
  for (const nama of ['ppcouple', 'ppwaifu', 'pphusbu']) {
    const keluar = [];
    awalan = nama;
    const t = Date.now();
    try {
      await animelive.commands[nama].run({ sock: sockPalsu(keluar), m });
    } catch (e) {
      console.log('❌', nama, 'ERROR', e.message); gagal++; continue;
    }
    const gambar = keluar.filter((k) => k.jenis === 'gambar');
    const minimal = nama === 'ppcouple' ? 2 : 1;
    const ok = gambar.length >= minimal && gambar.every((g) => g.ukuran > 6000);
    console.log(ok ? '✅' : '❌', nama, '→', gambar.length, 'gambar',
      gambar.map((g) => Math.round(g.ukuran / 1024) + 'KB').join(' + '),
      '·', Date.now() - t, 'ms');
    if (!ok) gagal++;
    gambar.forEach((g, i) => console.log('    ', g.caption && g.caption.split('\n')[0], '|', g.caption && g.caption.split('\n').pop()));
  }
  console.log(gagal ? `\n❌ ${gagal} perintah bermasalah` : '\n✅ semua perintah PP jalan');
  process.exit(gagal ? 1 : 0);
})();
