'use strict';
/* ============================================================================
 * UJI LOBI MABAR + KARTU KATEGORI
 *
 *   1. lobi: tombol Masuk · Gas · TUTUP LOBI tampil, dan `tutup` menghormati hak
 *      (host / owner boleh, pemain biasa ditolak)
 *   2. kartu kategori: `.menu interaktif` memakai kartu yang SAMA dengan menu
 *      utama — kepala berisi foto karakter, 4 kotak, daftar perintah bernomor
 *
 * Jalankan: node tools/uji-mabar.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
require('./stub-spotify').pasang({ tier: 'business' });

const registry = require('../commands');
const cfg = require('../config');
const arena = require('../lib/arena-multi');
const { rekamSocket } = require('./periksa-ui');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

const JID_HOST = '628111111111@s.whatsapp.net';
const JID_TAMU = '628222222222@s.whatsapp.net';
const CHAT = '1203630@g.us';

function konteks(sender, extra = {}) {
  const keluar = [];
  const m = {
    chat: CHAT, sender, pushName: sender === JID_HOST ? 'Host' : 'Tamu',
    isGroup: true, command: '', args: [], arg: '', text: '', type: 'extendedTextMessage',
    content: {}, mentions: [], mentionedJid: [], quoted: null,
    reply: async (t) => { keluar.push(String(t)); return { key: { id: 'x' } }; },
    react: async () => {}, download: async () => null, raw: { key: { id: 'x' } },
    ...extra,
  };
  return { m, keluar };
}

async function jalankan(nama, arg, sender = JID_HOST) {
  const cmd = registry.get(nama);
  const sock = rekamSocket();
  const { m, keluar } = konteks(sender, { command: nama, args: arg ? String(arg).split(' ') : [], arg: arg || '' });
  try {
    await cmd.run({
      sock, m, args: m.args, arg: m.arg, text: '', registry, cfg,
      db: require('./../lib/database'), games: require('../lib/games'),
      tools: require('../lib/tools'), ai: require('../lib/ai'),
    });
  } catch (e) { return { galat: e, sock, keluar }; }
  return { galat: null, sock, keluar };
}

/* tombol dari rekaman (nativeFlow quick_reply) */
function tombolDari(sock) {
  const hasil = [];
  for (const r of sock.rekam || []) {
    const isi = r.pesan || r.isi || {};
    const nf = isi.interactiveMessage && isi.interactiveMessage.nativeFlowMessage
      || (isi.nativeFlow && { buttons: isi.nativeFlow });
    for (const b of (nf && nf.buttons) || []) {
      let param = {};
      try { param = JSON.parse(b.buttonParamsJson || '{}'); } catch (_) {}
      hasil.push({ name: b.name, id: param.id || '', label: param.display_text || param.title || '' });
    }
  }
  return hasil;
}

(async () => {
  /* ---------------- 1. lobi dibuka host ---------------- */
  arena._reset();
  const buka = await jalankan('main', 'ular', JID_HOST);
  cek('lobi dibuka tanpa error', !buka.galat, buka.galat ? String(buka.galat.message).slice(0, 70) : '');
  const t1 = tombolDari(buka.sock);
  const label1 = t1.map((x) => x.label + '→' + x.id).join(' | ');
  cek('kartu lobi mengirim tombol', t1.length === 3, label1);
  cek('ada tombol Masuk', t1.some((x) => /masuk/i.test(x.id)));
  cek('ada tombol Gas', t1.some((x) => /gas/i.test(x.id)));
  cek('ada tombol TUTUP LOBI untuk host', t1.some((x) => /tutup/i.test(x.id) && /tutup lobi/i.test(x.label)), label1);

  /* ---------------- 2. hak menutup ---------------- */
  const salah = await jalankan('tutup', '', JID_TAMU);
  const pesanSalah = (salah.keluar || []).join(' ');
  cek('pemain biasa DITOLAK menutup lobi', /host|owner/i.test(pesanSalah), pesanSalah.slice(0, 70));
  cek('lobi masih ada setelah penolakan', !!arena.ambil(CHAT));

  const tamu = await jalankan('masuk', '', JID_TAMU);
  cek('tamu bisa masuk lobi', !tamu.galat && arena.ambil(CHAT).pemain.length === 2);
  const t2 = tombolDari(tamu.sock);
  cek('tamu TIDAK melihat tombol Tutup Lobi', !t2.some((x) => /tutup/i.test(x.id)), t2.map((x) => x.label).join(' · '));
  cek('tamu melihat tombol Mundur', t2.some((x) => /mundur/i.test(x.id)));

  const tutupTamu = await jalankan('tutup', '', JID_TAMU);
  cek('tamu tetap tidak bisa menutup (perintah langsung)', !!arena.ambil(CHAT), (tutupTamu.keluar || []).join(' ').slice(0, 60));

  const tutupHost = await jalankan('tutup', '', JID_HOST);
  const pesanHost = (tutupHost.keluar || []).join(' ');
  cek('host berhasil menutup lobi', /DITUTUP/i.test(pesanHost), pesanHost.split('\n')[0]);
  cek('lobi benar-benar hilang', arena.ambil(CHAT) === null);

  /* ---------------- 3. owner boleh menutup lobi orang lain ---------------- */
  arena._reset();
  arena.buka(CHAT, JID_TAMU, 'ludo');
  const ownerJid = (cfg.ownerNumber || '') + '@s.whatsapp.net';
  const tutupOwner = await jalankan('tutup', '', ownerJid);
  cek('owner boleh menutup lobi milik orang lain', /DITUTUP/i.test((tutupOwner.keluar || []).join(' ')));

  /* ---------------- 4. kartu kategori = gaya kartu menu ---------------- */
  function htmlDari(rekam) {
    const hasil = [];
    for (const r of rekam || []) {
      const bf = r && r.pesan && r.pesan.botForwardedMessage;
      if (!bf) continue;
      const data = bf.message.richResponseMessage.unifiedResponse.data;
      const buf = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'base64');
      const json = JSON.parse(buf.toString('utf8'));
      for (const sec of json.sections || []) {
        const p = sec.view_model && sec.view_model.primitive;
        if (p && p.payload) hasil.push(p.payload);
      }
    }
    return hasil.join('\n');
  }

  const kat = await jalankan('menu', 'interaktif', JID_HOST);
  const html = htmlDari(kat.sock.rekam || []);
  cek('.menu interaktif mengirim kartu (bukan teks)', html.length > 1000, `${html.length} byte`);
  cek('judul kartu = INTERAKTIF 2027', /<h1[^>]*>INTERAKTIF 2027/.test(html));
  cek('kepala kartu memakai FOTO KARAKTER kategori', /class="wp-media" src="https:\/\/raw\.githubusercontent\.com\/[^"]*interaktif\.jpg/.test(html));
  cek('empat kotak statistik ada', ['Perintah', 'Halaman', 'Kategori', 'Uptime']
    .every((l) => new RegExp(`class="label">${l}<`).test(html)));
  cek('daftar perintah bernomor di dalam kartu',
    /1\. \.interaktif/.test(html) && /\.korsel/.test(html) && /\.a2ui/.test(html));
  cek('kartu jam hijau tetap ada', /class="baris jam"/.test(html));
  const tKat = tombolDari(kat.sock);
  cek('kartu kategori punya tombol navigasi/menu', tKat.some((x) => /menu/.test(x.id)), tKat.map((x) => x.label).join(' · '));

  /* kategori lain juga ikut gaya yang sama (bukan cuma interaktif) */
  const kat2 = await jalankan('menu', 'game', JID_HOST);
  const html2 = htmlDari(kat2.sock.rekam || []);
  cek('.menu game juga memakai kartu yang sama', /<h1[^>]*>GAME CENTER/.test(html2), `${html2.length} byte`);
  cek('kepala kartu game memakai fotonya sendiri', /game\.jpg/.test(html2));

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
