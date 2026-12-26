'use strict';
/* ============================================================================
 * UJI PESAN INTERAKTIF (lib/wa-ui.js)
 * Membuktikan setiap format benar-benar terbentuk di protobuf library yang
 * dipakai sekarang — bukan cuma "dikirim lalu dianggap berhasil":
 *   tombol (quick_reply) · tautan (cta_url) · daftar (single_select)
 *   korsel (carouselMessage) · poll · cadangan teks saat tidak didukung
 * Jalankan: node tools/uji-ui.js
 * ========================================================================== */
const ui = require('../lib/wa-ui');
const wa = require('../lib/wa');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

/** socket tiruan yang menangkap pesan relay */
function socketTiruan({ relay = true } = {}) {
  const tertangkap = [];
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    sendMessage: async (jid, isi) => { tertangkap.push({ jenis: 'kirim', isi }); return { key: { id: 'x' } }; },
  };
  if (relay) {
    sock.relayMessage = async (jid, pesan) => { tertangkap.push({ jenis: 'relay', pesan }); return 'MSGID'; };
  }
  return { sock, tertangkap };
}

const isiKartu = (t) => t.filter((x) => x.jenis === 'relay').map((x) => x.pesan);

(async () => {
  const k = ui.kemampuan({ paksa: true });
  cek('protobuf menerima tombol', k.tombol);
  cek('protobuf menerima tombol tautan', k.tautan);
  cek('protobuf menerima daftar (single_select)', k.daftar);
  cek('protobuf menerima korsel (carouselMessage)', k.korsel);
  cek('protobuf menerima poll', k.poll);

  /* ---------------- tombol ---------------- */
  {
    const { sock, tertangkap } = socketTiruan();
    await ui.tombol(sock, 'uji@s.whatsapp.net', {
      judul: 'Uji Tombol', teks: 'Pilih salah satu',
      tombol: [{ teks: 'Mulai', id: '.mulai' }, { teks: 'Buka', url: 'https://example.com' }],
    });
    const pesan = isiKartu(tertangkap)[0];
    const btn = pesan?.viewOnceMessage?.message?.interactiveMessage?.nativeFlowMessage?.buttons || [];
    cek('tombol terkirim: 2 tombol (quick_reply + cta_url)', btn.length === 2 && btn[0].name === 'quick_reply' && btn[1].name === 'cta_url',
      btn.map((b) => b.name).join(', '));
  }

  /* ---------------- daftar ---------------- */
  {
    const { sock, tertangkap } = socketTiruan();
    await ui.daftar(sock, 'uji@s.whatsapp.net', {
      teks: 'Pilih menu',
      bagian: [{ judul: 'Game', baris: [{ judul: 'Uno', ket: 'Kartu', id: '.uno' }, { judul: 'Catur', ket: 'Papan', id: '.catur' }] }],
    });
    const pesan = isiKartu(tertangkap)[0];
    const btn = pesan?.viewOnceMessage?.message?.interactiveMessage?.nativeFlowMessage?.buttons || [];
    const isi = btn[0] ? JSON.parse(btn[0].buttonParamsJson) : {};
    cek('daftar terkirim: single_select + 2 baris', btn[0]?.name === 'single_select' && isi.sections?.[0]?.rows?.length === 2,
      `${btn[0]?.name || '-'} · ${isi.sections?.[0]?.rows?.length || 0} baris`);
  }

  /* ---------------- korsel ---------------- */
  {
    const { sock, tertangkap } = socketTiruan();
    const ok = await ui.korsel(sock, 'uji@s.whatsapp.net', {
      teks: 'Kamu mungkin suka',
      kartu: [
        { judul: 'Lagu A', teks: 'Artis A · 3:12', tombol: { teks: 'Putar', id: '.spotifylive 1' } },
        { judul: 'Lagu B', teks: 'Artis B · 4:01', tombol: { teks: 'Putar', id: '.spotifylive 2' } },
        { judul: 'Lagu C', teks: 'Artis C · 2:58', tombol: { teks: 'Putar', id: '.spotifylive 3' } },
      ],
    });
    const pesan = isiKartu(tertangkap)[0];
    const kar = pesan?.viewOnceMessage?.message?.interactiveMessage?.carouselMessage;
    cek('korsel terkirim: 3 kartu, masing-masing bertombol', !!ok && kar?.cards?.length === 3 && !!(kar.cards[0].nativeFlowMessage?.buttons?.length),
      kar ? `${kar.cards.length} kartu` : 'tidak terbentuk');
  }

  /* ---------------- poll ---------------- */
  {
    const { sock, tertangkap } = socketTiruan();
    await ui.poll(sock, 'uji@s.whatsapp.net', { judul: 'Mabar jam berapa?', pilihan: ['20.00', '21.00', '22.00'] });
    const p = tertangkap.find((x) => x.isi && x.isi.poll);
    cek('poll terkirim: 3 pilihan', !!p && p.isi.poll.values.length === 3, p ? p.isi.poll.values.join(' / ') : 'tidak ada poll');
  }

  /* ---------------- cadangan teks ---------------- */
  {
    const { sock, tertangkap } = socketTiruan({ relay: false });
    const ok = await ui.korsel(sock, 'uji@s.whatsapp.net', {
      teks: 'Kamu mungkin suka',
      kartu: [
        { judul: 'Lagu A', teks: 'Artis A', tombol: { teks: 'Putar', id: '.spotifylive 1' } },
        { judul: 'Lagu B', teks: 'Artis B', tombol: { teks: 'Putar', id: '.spotifylive 2' } },
      ],
    });
    const teks = tertangkap.find((x) => x.isi && x.isi.text);
    cek('tanpa dukungan kartu → jatuh ke teks, isi tetap ada',
      ok === false && !!teks && /Lagu A/.test(teks.isi.text) && /spotifylive 1/.test(teks.isi.text),
      teks ? teks.isi.text.split('\n').slice(0, 2).join(' / ') : 'tidak ada teks');
  }

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  console.log('library:', wa.namaPaket(), 'v' + wa.versiPaket());
  process.exit(gagal ? 1 : 0);
})();
