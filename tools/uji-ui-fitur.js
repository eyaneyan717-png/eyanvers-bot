'use strict';
/* ============================================================================
 * UJI UI-PER-FITUR — membuktikan MENU-nya benar-benar memakai format interaktif.
 * Setiap isi pesan yang dikirim fitur dibangun ulang ke protobuf, jadi
 * hasilnya mencerminkan apa yang diterima WhatsApp.
 *   .spotifylive  → korsel / lagu / daftar
 *   .stikku       → korsel kartu stiker
 *   .fiturkategori→ daftar kategori
 *   .carifitur    → daftar hasil
 *   .owner        → tombol (cta_call + quick_reply + cta_url)
 *   .menu         → daftar kategori
 *   .uikit        → semua format
 *   .ujipesan     → alat uji di HP
 * Jalankan: node tools/uji-ui-fitur.js
 * ========================================================================== */
require('./stub-spotify').pasang({ tier: 'business' });

const fs = require('fs');
const path = require('path');
const registry = require('../commands');
const cfg = require('../config');
const { rekamSocket, semuaBentuk } = require('./periksa-ui');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

function konteks(extra = {}) {
  const keluar = [];
  const m = {
    chat: '6281234@s.whatsapp.net', sender: '6289999@s.whatsapp.net', pushName: 'Uji',
    isGroup: false, command: '', args: [], arg: '', text: '', type: 'extendedTextMessage',
    content: {}, mentions: [], mentionedJid: [], quoted: null,
    reply: async (t) => { keluar.push(String(t)); return { key: { id: 'x' } }; },
    react: async () => {}, download: async () => null, raw: { key: { id: 'x' } },
    ...extra,
  };
  return { m, keluar };
}

async function jalankan(nama, arg, extra = {}) {
  const cmd = registry.get(nama);
  if (!cmd) return { galat: new Error('tidak terdaftar'), sock: rekamSocket(), keluar: [] };
  const sock = rekamSocket();
  const { m, keluar } = konteks({ command: nama, args: arg ? String(arg).split(' ') : [], arg: arg || '', ...extra });
  try {
    await cmd.run({ sock, m, args: m.args, arg: m.arg, text: m.text, registry, cfg, db: require('../lib/database'), games: require('../lib/games'), tools: require('../lib/tools'), ai: require('../lib/ai') });
  } catch (e) { return { galat: e, sock, keluar }; }
  return { galat: null, sock, keluar };
}

const cari = (bentuk, jenis) => bentuk.filter((b) => b.jenis === jenis);

(async () => {
  /* ---------------- ujipesan: alat bukti di HP ---------------- */
  {
    const r = await jalankan('ujipesan', '');
    const b = await semuaBentuk(r.sock);
    const jenis = [...new Set(b.map((x) => x.jenis))];
    cek('ujipesan mengirim tombol/daftar/korsel/poll/album', !r.galat && ['tombol', 'daftar', 'korsel', 'poll', 'album'].every((j) => jenis.includes(j)),
      jenis.join(',') || '-');
  }

  /* ---------------- spotifylive ---------------- */
  {
    const r = await jalankan('spotifylive', 'melukis senja');
    const b = await semuaBentuk(r.sock);
    const jenis = [...new Set(b.map((x) => x.jenis))];
    const kartu = cari(b, 'gambar')[0];
    const tombol = cari(b, 'tombol')[0];
    const lagu = cari(b, 'lagu')[0];
    cek('spotifylive mengirim kartu UI Spotify (gambar)', !r.galat && !!kartu, jenis.join(',') || '-');
    cek('kartu membawa caption daftar lagu', !!(kartu && /1\./.test(kartu.mentah.imageMessage?.caption || '')),
      (kartu?.mentah.imageMessage?.caption || '-').split('\n')[2]?.slice(0, 44) || '-');
    cek('spotifylive mengirim tombol Putar/Lirik/Hasil', !!tombol && tombol.tombol.length === 3,
      tombol ? tombol.tombol.map((x) => x.display_text).join(' / ') : '-');
    cek('spotifylive langsung memutar lagu teratas', !!lagu, lagu ? lagu.kartu?.title || 'audio' : '-');
  }

  /* ---------------- play lagu (song) ---------------- */
  {
    const r = await jalankan('spotifylive', '1');
    const b = await semuaBentuk(r.sock);
    const lagu = cari(b, 'lagu')[0];
    cek('spotifylive <nomor> mengirim pesan LAGU (song)', !!lagu, lagu ? 'ada' : [...new Set(b.map((x) => x.jenis))].join(','));
  }

  /* ---------------- stikku → korsel ---------------- */
  {
    const sharp = require('sharp');
    const nomor = '6289999@s.whatsapp.net';
    const folder = path.join(cfg.paths.root, 'data', 'stikerku', nomor.split('@')[0]);
    fs.mkdirSync(folder, { recursive: true });
    const daftar = [];
    for (let i = 1; i <= 2; i++) {
      const id = 'uji' + i;
      const webp = await sharp({ create: { width: 200, height: 200, channels: 4, background: { r: 20 * i, g: 120, b: 200, alpha: 1 } } }).webp().toBuffer();
      fs.writeFileSync(path.join(folder, id + '.webp'), webp);
      daftar.push({ id, nama: 'Stiker Uji ' + i });
    }
    fs.writeFileSync(path.join(folder, 'index.json'), JSON.stringify(daftar));

    const r = await jalankan('stikku', '');
    const b = await semuaBentuk(r.sock);
    const kar = cari(b, 'korsel')[0];
    cek('stikku memakai korsel kartu stiker', !r.galat && !!kar && kar.jumlah === 2, kar ? `${kar.jumlah} kartu` : 'tidak');

    fs.rmSync(folder, { recursive: true, force: true });
  }

  /* ---------------- daftar kategori & pencarian ---------------- */
  {
    const r = await jalankan('fiturkategori', '');
    const b = await semuaBentuk(r.sock);
    const d = [...cari(b, 'daftar'), ...cari(b, 'daftar-flow')][0];
    const baris = d ? (d.rows ? d.rows.length : d.tombol?.[0]?.sections?.flatMap((s) => s.rows).length) : 0;
    cek('fiturkategori mengirim daftar kategori', !!d && baris > 0, `${d ? d.jenis : '-'}: ${baris} baris`);
  }
  {
    const r = await jalankan('carifitur', 'stiker');
    const b = await semuaBentuk(r.sock);
    const d = [...cari(b, 'daftar'), ...cari(b, 'daftar-flow')][0];
    cek('carifitur mengirim daftar hasil', !!d, d ? d.jenis : [...new Set(b.map((x) => x.jenis))].join(','));
  }

  /* ---------------- owner: 3 jenis tombol ---------------- */
  {
    const r = await jalankan('owner', '');
    const b = await semuaBentuk(r.sock);
    const t = cari(b, 'tombol')[0];
    const jenis = t ? t.tombol.map((x) => x.name) : [];
    cek('owner memakai cta_call + quick_reply + cta_url', jenis.includes('cta_call') && jenis.includes('quick_reply') && jenis.includes('cta_url'), jenis.join('+') || '-');
    const telepon = t && t.tombol.find((x) => x.name === 'cta_call');
    cek('tombol telepon berisi nomor owner', !!telepon && /\d{8,}/.test(String(telepon.phone_number || '')), telepon ? String(telepon.phone_number) : '-');
  }

  /* ---------------- menu utama ---------------- */
  {
    const r = await jalankan('menu', '');
    const b = await semuaBentuk(r.sock);
    const d = [...cari(b, 'daftar'), ...cari(b, 'daftar-flow')][0];
    const baris = d ? (d.rows ? d.rows.length : d.tombol?.[0]?.sections?.flatMap((s) => s.rows).length) : 0;
    cek('menu utama mengirim daftar kategori', !!d && baris >= 5, `${baris} baris`);
  }

  /* ---------------- uikit: semua format ---------------- */
  {
    const r = await jalankan('uikit', '');
    const b = await semuaBentuk(r.sock);
    const jenis = new Set(b.map((x) => x.jenis));
    cek('uikit mengirim tombol + daftar + korsel + poll', ['tombol', 'korsel', 'poll'].every((j) => jenis.has(j)) && (jenis.has('daftar') || jenis.has('daftar-flow')),
      [...jenis].join(','));
  }
  {
    const r = await jalankan('uikit', 'status');
    cek('uikit status melaporkan kemampuan', /KEMAMPUAN/i.test(r.keluar.join('\n')), (r.keluar[0] || '').split('\n')[0].slice(0, 42));
  }

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
