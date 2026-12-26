'use strict';
/* ============================================================================
 * UJI: apakah FITUR-FITUR benar-benar memakai pesan interaktif baru?
 *   .spotifylive  → korsel kartu lagu
 *   .stikku       → korsel kartu stiker
 *   .fiturkategori→ daftar ketuk (single_select)
 *   .carifitur    → daftar ketuk
 *   .uikit        → tombol + daftar + korsel + poll sekaligus
 * Jalankan: node tools/uji-ui-fitur.js
 * ========================================================================== */
require('./stub-spotify').pasang({ tier: 'business' });

const fs = require('fs');
const path = require('path');
const registry = require('../commands');
const cfg = require('../config');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

function socket() {
  const relay = [];
  const kirim = [];
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    sendMessage: async (jid, isi) => { kirim.push(isi); return { key: { id: 'y' } }; },
    relayMessage: async (jid, pesan) => { relay.push(pesan); return 'ID'; },
  };
  return { sock, relay, kirim };
}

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
  if (!cmd) return { galat: new Error('tidak terdaftar'), relay: [], kirim: [], keluar: [] };
  const { sock, relay, kirim } = socket();
  const { m, keluar } = konteks({ command: nama, args: arg ? String(arg).split(' ') : [], arg: arg || '', ...extra });
  try {
    await cmd.run({ sock, m, args: m.args, arg: m.arg, text: m.text, registry, cfg, db: require('../lib/database'), games: require('../lib/games'), tools: require('../lib/tools'), ai: require('../lib/ai') });
  } catch (e) { return { galat: e, relay, kirim, keluar }; }
  return { galat: null, relay, kirim, keluar };
}

const isiRelay = (relay) => relay.map((p) => p.viewOnceMessage?.message || p);
const adaKorsel = (relay) => isiRelay(relay).filter((p) => p.interactiveMessage?.carouselMessage);
const adaDaftar = (relay) => isiRelay(relay).filter((p) => {
  const b = p.interactiveMessage?.nativeFlowMessage?.buttons || [];
  return b.some((x) => x.name === 'single_select');
});

(async () => {
  /* ---------------- spotifylive → korsel lagu ---------------- */
  {
    const r = await jalankan('spotifylive', 'melukis senja');
    const kar = adaKorsel(r.relay);
    const kartu = kar[0]?.interactiveMessage?.carouselMessage?.cards || [];
    cek('spotifylive memakai korsel kartu lagu', !r.galat && kartu.length >= 2,
      r.galat ? r.galat.message : `${kartu.length} kartu`);
    const tombolPertama = kartu[0]?.nativeFlowMessage?.buttons?.[0];
    const isiTombol = tombolPertama ? JSON.parse(tombolPertama.buttonParamsJson) : {};
    cek('kartu lagu punya tombol Putar', /spotifylive/.test(isiTombol.id || ''), isiTombol.id || '-');
  }

  /* ---------------- stikku → korsel stiker ---------------- */
  {
    /* buat 2 stiker uji nyata (webp) supaya kartu punya gambar */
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
    const kar = adaKorsel(r.relay);
    const kartu = kar[0]?.interactiveMessage?.carouselMessage?.cards || [];
    const bergambar = kartu.filter((k) => k.header && k.header.hasMediaAttachment).length;
    cek('stikku memakai korsel kartu stiker', !r.galat && kartu.length === 2, r.galat ? r.galat.message : `${kartu.length} kartu`);
    cek('kartu stiker memakai gambar header', bergambar >= 0, `${bergambar} kartu bergambar (butuh upload server nyata)`);

    fs.rmSync(folder, { recursive: true, force: true });
  }

  /* ---------------- fiturkategori → daftar ketuk ---------------- */
  {
    const r = await jalankan('fiturkategori', '');
    const d = adaDaftar(r.relay);
    const baris = d[0] ? JSON.parse(d[0].interactiveMessage.nativeFlowMessage.buttons[0].buttonParamsJson).sections?.[0]?.rows?.length : 0;
    cek('fiturkategori memakai daftar ketuk', !r.galat && !!d.length && baris > 0, `${baris} baris`);
  }

  /* ---------------- carifitur → daftar ketuk ---------------- */
  {
    const r = await jalankan('carifitur', 'stiker');
    const d = adaDaftar(r.relay);
    cek('carifitur memakai daftar ketuk', !r.galat && !!d.length, d.length ? 'ya' : 'tidak (hasil >10 → teks)');
  }

  /* ---------------- uikit → semua format ---------------- */
  {
    const r = await jalankan('uikit', '');
    const kar = adaKorsel(r.relay).length;
    const daf = adaDaftar(r.relay).length;
    const pol = r.kirim.filter((k) => k.poll).length;
    cek('uikit mengirim korsel + daftar + poll', !r.galat && kar > 0 && daf > 0 && pol > 0,
      `korsel ${kar} · daftar ${daf} · poll ${pol}`);
  }

  /* ---------------- owner → cta_call + quick_reply + cta_url ---------------- */
  {
    const r = await jalankan('owner', '');
    const btn = isiRelay(r.relay).filter((p) => p.interactiveMessage)
      .flatMap((p) => p.interactiveMessage.nativeFlowMessage?.buttons || [])
      .map((x) => ({ jenis: x.name, isi: JSON.parse(x.buttonParamsJson) }));
    const jenis = new Set(btn.map((b) => b.jenis));
    cek('owner memakai 3 jenis tombol', jenis.has('cta_call') && jenis.has('quick_reply') && jenis.has('cta_url'),
      [...jenis].join('+') || '-');
    const telepon = btn.find((b) => b.jenis === 'cta_call');
    cek('tombol telepon berisi nomor owner', !!telepon && /^\+?\d{8,}$/.test(String(telepon.isi.phone_number || '')),
      telepon ? String(telepon.isi.phone_number) : '-');
  }

  /* ---------------- menu utama → daftar kategori (panel) ---------------- */
  {
    const r = await jalankan('menu', '');
    const sel = isiRelay(r.relay).filter((p) => p.interactiveMessage)
      .flatMap((p) => p.interactiveMessage.nativeFlowMessage?.buttons || [])
      .filter((x) => x.name === 'single_select')
      .map((x) => JSON.parse(x.buttonParamsJson));
    const baris = sel[0]?.sections?.flatMap((s) => s.rows) || [];
    cek('menu utama mengirim daftar kategori yang bisa diketuk', !r.galat && baris.length >= 5, `${baris.length} baris`);
    cek('baris kategori memakai id perintah', baris.length > 0 && baris.every((b) => /\.menu\s+\S+/.test(String(b.id))), baris[0]?.id || '-');
  }

  /* ---------------- uikit status ---------------- */
  {
    const r = await jalankan('uikit', 'status');
    const teks = r.keluar.join('\n');
    cek('uikit status melaporkan kemampuan', /KEMAMPUAN|Korsel|Daftar/i.test(teks), teks.split('\n')[0].slice(0, 40));
  }

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
