'use strict';
/* ============================================================================
 * UJI INTERAKTIF 2027 (lib/interaktif-2027.js + commands/interaktif2027.js)
 *
 * Yang dibuktikan dengan ENCODE SUNGGUHAN:
 *   1. kartu tombol campuran → interactiveMessage.nativeFlowMessage
 *      berisi quick_reply / cta_url / cta_copy / cta_call / send_location
 *   2. korsel → interactiveMessage.carouselMessage.cards (foto + tombol)
 *   3. A2UI → interactiveMessage (lapisan UI baru, dibangun lewat class A2UI)
 *   4. .bar bisa diatur (.bar set) dan tersimpan per chat
 *   5. kelima perintah terdaftar
 *
 * Jalankan: node tools/uji-interaktif-2027.js
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const it = require('../lib/interaktif-2027');

let lulus = 0, gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

(async () => {
  const relay = [];
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    waUploadToServer: async () => ({ mediaUrl: 'https://mmg.example/m', directPath: '/m' }),
    relayMessage: async (jid, isi) => { relay.push(isi); return 'PESAN_TERKIRIM'; },
    sendMessage: async () => ({ key: { id: 'k' } }),
  };
  const foto = fs.readFileSync(path.join(__dirname, '..', 'assets', 'karakter-kategori', 'game.jpg'));

  /* ---------------- 1. tombol campuran ---------------- */
  relay.length = 0;
  let r = await it.kirimTombol(sock, '1@s.whatsapp.net', {
    judul: 'Uji', teks: 'badan pesan', kaki: 'kaki',
    tombol: [
      { jenis: 'balas', label: 'Balas', id: '.menu' },
      { jenis: 'url', label: 'Buka', nilai: 'https://example.com' },
      { jenis: 'salin', label: 'Salin', nilai: 'KODE-2027' },
    ],
  });
  const im = relay[0] && relay[0].interactiveMessage;
  const nama = (im && im.nativeFlowMessage.buttons || []).map((b) => b.name);
  cek('kartu tombol: interactiveMessage terkirim', !!(r.ok && im), r.ok ? `${nama.length} tombol` : r.alasan);
  cek('jenis tombol balas + url + salin ikut', nama.join(',') === 'quick_reply,cta_url,cta_copy', nama.join(','));
  const isiSalin = (im && im.nativeFlowMessage.buttons || []).find((b) => b.name === 'cta_copy');
  cek('parameter tombol salin benar', !!(isiSalin && /KODE-2027/.test(isiSalin.buttonParamsJson)));

  /* tombol telepon & lokasi */
  relay.length = 0;
  const r2 = await it.kirimTombol(sock, '1@s.whatsapp.net', {
    teks: 'x', tombol: [
      { jenis: 'telepon', label: 'Telepon', nilai: '+628123456789' },
      { jenis: 'lokasi', label: 'Lokasi' },
      { jenis: 'pilih', label: 'Pilih', baris: [{ label: 'Satu', id: '.satu' }, { label: 'Dua', id: '.dua' }] },
    ],
  });
  const nama2 = (relay[0] && relay[0].interactiveMessage.nativeFlowMessage.buttons || []).map((b) => b.name);
  cek('jenis tombol telepon + lokasi + pilih ikut', r2.ok && nama2.join(',') === 'cta_call,send_location,single_select', nama2.join(','));

  /* ---------------- 2. korsel ---------------- */
  relay.length = 0;
  const rk = await it.kirimKorsel(sock, '1@s.whatsapp.net', {
    teks: 'korsel uji', kaki: 'kaki',
    kartu: [
      { gambar: foto, judul: 'Kartu 1', teks: 'satu', tombol: [{ label: 'Buka', id: '.satu' }] },
      { gambar: foto, judul: 'Kartu 2', teks: 'dua', tombol: [{ label: 'Buka', id: '.dua' }] },
    ],
  });
  const kar = relay[0] && relay[0].interactiveMessage && relay[0].interactiveMessage.carouselMessage;
  cek('korsel: carouselMessage berisi 2 kartu berfoto', !!(rk.ok && kar && kar.cards.length === 2 && kar.cards[0].header.imageMessage),
    kar ? `${kar.cards.length} kartu` : rk.alasan);
  cek('korsel: tiap kartu punya tombol',
    !!(kar && kar.cards.every((c) => c.nativeFlowMessage && c.nativeFlowMessage.buttons.length >= 1)),
    kar ? kar.cards.map((c) => c.nativeFlowMessage.buttons.length).join('/') : '-');

  /* ---------------- 3. A2UI ---------------- */
  relay.length = 0;
  const ra = await it.kirimA2UI(sock, '1@s.whatsapp.net', {
    teks: 'bar uji', tombol: [{ label: 'Menu', id: '.menu' }, { label: 'Beta', id: '.wabeta' }],
  });
  const a2 = relay[0] && relay[0].interactiveMessage;
  cek('A2UI: kartu interaktif generasi baru terkirim', !!(ra.ok && a2), ra.ok ? `interactiveMessage · ${ra.kartu} elemen` : ra.alasan);

  /* ---------------- 4 & 5. perintah ---------------- */
  const reg = require('../commands');
  const wajib = ['interaktif', 'bar', 'korsel', 'tombol', 'a2ui'];
  const kurang = wajib.filter((n) => !reg.get(n));
  cek('kelima perintah interaktif terdaftar', kurang.length === 0, kurang.join(', ') || `${wajib.length} perintah`);

  const balasan = [];
  const m = {
    chat: '628999@s.whatsapp.net', sender: '628999@s.whatsapp.net', pushName: 'Uji',
    type: 'conversation', content: {}, quoted: null, raw: { key: { id: 'x' } },
    reply: async (t) => balasan.push(String(t)), react: async () => {},
  };
  await reg.get('bar').run({ sock, m, args: ['set', '.menu', '|', '🏠', 'Menu', ';', '.wabeta', '|', '🧪', 'Beta'], arg: 'set .menu | 🏠 Menu ; .wabeta | 🧪 Beta' });
  cek('.bar set menyimpan tombol per chat', /disimpan/i.test(balasan.join(' ')), balasan[0] && balasan[0].slice(0, 50));

  balasan.length = 0; relay.length = 0;
  await reg.get('bar').run({ sock, m, args: [], arg: '' });
  cek('.bar mengirim chat bar (A2UI / tombol)', relay.length > 0, `${relay.length} pesan`);

  balasan.length = 0; relay.length = 0;
  await reg.get('korsel').run({ sock, m, args: ['game', 'ai', 'anime'] });
  const kk = relay[0] && relay[0].interactiveMessage.carouselMessage;
  cek('.korsel mengirim korsel 3 kategori', !!(kk && kk.cards.length === 3), kk ? `${kk.cards.length} kartu` : 'gagal');

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
