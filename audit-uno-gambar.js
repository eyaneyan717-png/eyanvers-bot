/* =====================================================================
 * AUDIT GAMBAR VARIAN UNO (klasik / FLIP! / Show 'em NO MERCY)
 *
 *  1. ASET      : tiga file gambar ada, benar-benar JPEG, ukuran wajar,
 *                 resolusi cukup (bukan thumbnail 160px), dan tiap varian
 *                 punya file sendiri (tidak tertukar).
 *  2. HELPER    : lib/uno-gambar memetakan mode->file dengan benar,
 *                 buffer dibaca & di-cache, caption menyebut aturan varian,
 *                 dan hilangnya file TIDAK membuat bot error.
 *  3. KIRIM     : `.uno start` / `start flip` / `start nomercy` mengirim
 *                 gambar dengan file yang sesuai variannya.
 *  4. `uno varian`: mengirim KETIGA gambar + ringkasan cara mulai.
 *  5. TANPA GAMBAR: kalau aset tidak ada, perintah tetap memberi teks
 *                 (tidak diam, tidak crash).
 *
 * Jalankan: AUDIT_MODE=1 node audit-uno-gambar.js
 * ===================================================================== */
process.env.AUDIT_MODE = '1';
const os = require('os');
const path = require('path');
const fs = require('fs');
try { require('./config').paths.db = path.join(os.tmpdir(), 'eyanvers-unogambar-' + Date.now() + '.json'); } catch (_) {}

const unog = require('./lib/uno-gambar');
let sharp = null;
try { sharp = require('sharp'); } catch (_) {}

let gagal = 0;
const cek = (nama, ok, ket) => {
  console.log((ok ? '  OK   ' : '  GAGAL') + ' | ' + nama + (ket ? '  <' + String(ket).slice(0, 78) + '>' : ''));
  if (!ok) gagal++;
};

const A = '628111111111@s.whatsapp.net';
const B = '628222222222@s.whatsapp.net';

(async () => {
  /* ================= 1. ASET GAMBAR ================= */
  console.log('\n== 1. FILE GAMBAR ==');
  const daftar = unog.semua();
  for (const v of daftar) {
    const p = v.path;
    let buf = null;
    try { buf = fs.readFileSync(p); } catch (_) {}
    const jpeg = buf && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    cek(`gambar ${v.mode} ada (${v.berkas})`, !!buf, p);
    cek(`gambar ${v.mode} benar-benar JPEG`, !!jpeg);
    cek(`gambar ${v.mode} ukuran wajar (20 KB - 2 MB)`, buf && buf.length > 20000 && buf.length < 2 * 1024 * 1024,
      buf ? Math.round(buf.length / 1024) + ' KB' : '-');
    if (sharp && buf) {
      const meta = await sharp(p).metadata();
      cek(`gambar ${v.mode} resolusi cukup (bukan thumbnail)`,
        Math.min(meta.width, meta.height) >= 500, `${meta.width}x${meta.height}`);
      cek(`gambar ${v.mode} tidak gepeng (rasio 0,5-1,8)`, (() => {
        const r = meta.width / meta.height;
        return r >= 0.5 && r <= 1.8;
      })(), (meta.width / meta.height).toFixed(2));
    }
  }
  const ukuran = daftar.map(v => v.berkas);
  cek('tiap varian punya file berbeda', new Set(ukuran).size === 3, ukuran.join(', '));
  cek('urutan & nama file sesuai permintaan (klasik, flip, nomercy)',
    daftar.map(v => v.mode).join(',') === 'classic,flip,nomercy');

  /* ================= 2. HELPER ================= */
  console.log('\n== 2. HELPER lib/uno-gambar ==');
  cek('semua fungsi diekspor', ['berkas', 'baca', 'caption', 'kirim', 'semua'].every(f => typeof unog[f] === 'function'));
  cek('mode tak dikenal -> null', unog.berkas('tanpa') === null && unog.baca('tanpa') === null);
  cek('captions menyebut nama varian',
    /UNO KLASIK/.test(unog.caption('classic')) &&
    /UNO FLIP/.test(unog.caption('flip')) &&
    /NO MERCY/.test(unog.caption('nomercy')));
  cek('caption memuat aturan khas varian',
    /wild \+4/.test(unog.caption('classic')) &&
    /draw five/i.test(unog.caption('flip')) &&
    /25 kartu = gugur/.test(unog.caption('nomercy')));
  cek('caption memuat cara mulai (.uno start ...)',
    /\.uno start flap/.test('') === false &&
    /\.uno start\b/.test(unog.caption('classic')) &&
    /\.uno start flip/.test(unog.caption('flip')) &&
    /\.uno start nomercy/.test(unog.caption('nomercy')));
  {
    const b1 = unog.baca('flip');
    const b2 = unog.baca('flip');
    cek('buffer gambar di-cache (tidak dibaca ulang)', b1 === b2 && !!b1, b1 && b1.length + ' byte');
  }
  {
    const dirPalsu = path.join(os.tmpdir(), 'tidak-ada-' + Date.now());
    cek('file hilang -> baca() null (bukan crash)', unog.baca('classic', dirPalsu) === null);
    const hasil = await unog.kirim({ sendMessage: async () => {} }, A, 'classic', { dir: dirPalsu });
    cek('file hilang -> kirim() false (bukan crash)', hasil === false);
  }

  /* ================= 3. KIRIM SAAT START ================= */
  console.log('\n== 3. BANNER SAAT .uno start ==');
  {
    const reg = require('./commands');
    const cmd = reg.get('uno');
    const sesi = require('./commands/uno2')._unoSesi;

    const buatM = (chat, sender) => {
      const balas = [];
      return {
        balas,
        m: {
          chat, sender, pushName: 'Uji', isOwner: false, prefix: '.', mentions: [], args: [], arg: '',
          reply: async (t) => { balas.push(String(t)); return {}; },
          react: async () => ({}),
          raw: { key: { id: 'k' } }
        }
      };
    };
    const kasus = [
      ['start', 'classic', 'uno-klasik.jpg', 'UNO KLASIK', 'g1'],
      ['start flip', 'flip', 'uno-flip.jpg', 'UNO FLIP!', 'g2'],
      ['start nomercy', 'nomercy', 'uno-nomercy.jpg', 'NO MERCY', 'g3']
    ];
    for (const [perintah, mode, berkas, judul, tag] of kasus) {
      const terkirim = [];
      const sock = {
        user: { id: '628999@s.whatsapp.net' },
        sendMessage: async (jid, isi) => { terkirim.push({ jid, isi }); return { key: { id: 'x' } }; }
      };
      const grup = `1203630000000${tag.length}${tag.charCodeAt(1) % 10}@g.us`;
      const { m } = buatM(grup, A);
      await cmd.run({ sock, m, args: perintah.split(' '), arg: perintah });
      const gambar = terkirim.filter(x => x.isi && x.isi.image);
      cek(`\`.uno ${perintah}\` mengirim gambar`, gambar.length >= 1, gambar.length + ' gambar');
      cek(`gambar untuk ${mode} = ${berkas}`,
        gambar.length > 0 && Buffer.compare(gambar[0].isi.image, fs.readFileSync(path.join(unog.DIR, berkas))) === 0);
      cek(`caption gambar ${mode} menyebut ${judul}`,
        gambar.length > 0 && new RegExp(judul.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(gambar[0].isi.caption || ''),
        gambar[0] && String(gambar[0].isi.caption).split('\n')[0]);
      cek(`sesi ${mode} tetap terbentuk`, sesi.get(grup) && sesi.get(grup).game.mode === mode);
    }
    require('./commands/uno2').stopSemuaUno();

    /* gagal kirim gambar -> tidak boleh menggagalkan lobby */
    const terkirim2 = [];
    const sockRusak = {
      user: { id: '628999@s.whatsapp.net' },
      sendMessage: async (jid, isi) => {
        if (isi && isi.image) throw new Error('upload gagal');
        terkirim2.push({ jid, isi });
        return {};
      }
    };
    const grupRusak = '120363000000077@g.us';
    const gagalM = buatM(grupRusak, A);
    await cmd.run({ sock: sockRusak, m: gagalM.m, args: ['start'], arg: 'start' });
    cek('gagal kirim gambar -> lobby tetap dibuat',
      sesi.get(grupRusak) && sesi.get(grupRusak).game.mode === 'classic');
    cek('gagal kirim gambar -> pemain tetap dapat teks lobby',
      gagalM.balas.some(t => /LOBBY UNO/i.test(t)));
    require('./commands/uno2').stopSemuaUno();
  }

  /* ================= 4. PERINTAH `uno varian` ================= */
  console.log('\n== 4. PERINTAH `uno varian` ==');
  {
    const reg = require('./commands');
    const cmd = reg.get('uno');
    const terkirim = [];
    const balas = [];
    const sock = {
      user: { id: '628999@s.whatsapp.net' },
      sendMessage: async (jid, isi) => { terkirim.push({ jid, isi }); return { key: { id: 'x' } }; }
    };
    const grup = '120363000000055@g.us';
    const m = {
      chat: grup, sender: A, pushName: 'Uji', isOwner: false, prefix: '.', mentions: [], args: [], arg: '',
      reply: async (t) => { balas.push(String(t)); return {}; },
      react: async () => ({}),
      raw: { key: { id: 'k' } }
    };
    await cmd.run({ sock, m, args: ['varian'], arg: 'varian' });
    const gambar = terkirim.filter(x => x.isi && x.isi.image);
    cek('`uno varian` mengirim 3 gambar', gambar.length === 3, gambar.length + ' gambar');
    cek('ketiga gambar berbeda (tidak dobel)',
      new Set(gambar.map(g => g.isi.image.length)).size === 3,
      gambar.map(g => Math.round(g.isi.image.length / 1024) + 'KB').join(' / '));
    const caption = gambar.map(g => String(g.isi.caption)).join('\n');
    cek('caption menyebut ketiga varian',
      /UNO KLASIK/.test(caption) && /UNO FLIP/.test(caption) && /NO MERCY/.test(caption));
    cek('balasan merangkum cara mulai tiap varian',
      balas.some(t => /uno start/.test(t) && /uno start flip/.test(t) && /uno start nomercy/.test(t)),
      balas[0] && balas[0].split('\n')[0]);
    cek('`uno varian` tidak membuat sesi game',
      !require('./commands/uno2')._unoSesi.get(grup));
  }

  console.log(gagal === 0 ? '\n✅ SEMUA LULUS\n' : `\n❌ ${gagal} CEK GAGAL\n`);
  process.exit(gagal === 0 ? 0 : 1);
})();
