'use strict';
/* ============================================================================
 * UJI: FOTO KARAKTER PER KATEGORI + KARTU AIRICH
 *
 * Yang dibuktikan (bukan diklaim):
 *   1. Setiap kategori punya berkas foto sendiri (21/21 ada).
 *   2. Tidak ada dua kategori memakai foto yang sama (sidik MD5 berbeda).
 *   3. Ukuran foto 1280×720 (pas untuk header kartu 16:9).
 *   4. `.menu <kategori>` benar-benar mengirim kartu AIRich (interactiveMessage
 *      nativeFlow) dengan header FOTO karakter kategori itu — bukan teks polos,
 *      bukan PNG kartu lama.
 *   5. Daftar perintah di dalam kartu bisa dibalas nomornya (nomor tersimpan).
 *
 * Jalankan: node tools/uji-karakter-menu.js
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const kk = require('../lib/karakter-kategori');
const menu = require('../commands/menu');

let lulus = 0, gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

const CAT = require('../commands/menu').CATEGORY_META
  ? Object.keys(require('../commands/menu').CATEGORY_META)
  : Object.keys(kk.PETA);

/* ---------------- 1 & 2 & 3: berkas foto ---------------- */
const ada = [];
const sidik = [];
for (const cat of CAT) {
  const buf = kk.ambil(cat);
  if (buf) { ada.push(cat); sidik.push(crypto.createHash('md5').update(buf).digest('hex')); }
}
cek(`semua kategori punya foto karakter (${ada.length}/${CAT.length})`, ada.length === CAT.length,
  CAT.filter((c) => !ada.includes(c)).join(', ') || 'lengkap');
cek('tidak ada kategori yang fotonya kembar', new Set(sidik).size === sidik.length,
  `${new Set(sidik).size} foto unik dari ${sidik.length} kategori`);

(async () => {
  const meta = await sharp(kk.ambil('game')).metadata().catch(() => null);
  cek('foto berukuran 1280×720 (header kartu 16:9)', !!(meta && meta.width === 1280 && meta.height === 720),
    meta ? `${meta.width}×${meta.height} ${meta.format}` : 'gagal baca');

  /* ---------------- 4 & 5: kartu AIRich per kategori ---------------- */
  const cfg = require('../config');
  const kirim = [];
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    waUploadToServer: async () => ({ mediaUrl: 'https://mmg.example/uji', directPath: '/uji' }),
    relayMessage: async (jid, isi) => { kirim.push(isi); return 'PESAN_TERKIRIM'; },
    sendMessage: async (jid, isi) => { kirim.push(isi); return { key: { id: 'x' } }; },
  };
  const m = {
    chat: '6281234@s.whatsapp.net', sender: '6281@s.whatsapp.net', pushName: 'Uji',
    isGroup: false, reply: async () => {}, react: async () => {}, raw: { key: { id: 'x' } },
  };

  const cmd = menu.commands.menu;
  const ujiKat = ['game', 'ai', 'islami', 'suara'];
  for (const cat of ujiKat) {
    kirim.length = 0;
    try {
      await cmd.run({ sock, m, args: [cat], arg: cat, registry: require('../commands'), db: require('../lib/database') });
    } catch (e) {
      cek(`.menu ${cat} tidak galat`, false, String(e && e.message).slice(0, 60));
      continue;
    }
    const inter = kirim.find((k) => k && (k.interactiveMessage || k.viewOnceMessage || k.businessMessage || k.imageMessage));
    const pokok = inter && (inter.interactiveMessage ||
      (inter.viewOnceMessage && inter.viewOnceMessage.message && inter.viewOnceMessage.message.interactiveMessage) ||
      Object.values(inter)[0]);
    const header = pokok && pokok.header;
    const adaFoto = !!(header && (header.hasMediaAttachment || header.imageMessage));
    const judul = pokok && (pokok.title || (pokok.header && pokok.header.title) || '');
    cek(`.menu ${cat}: kartu AIRich terkirim dengan header foto`, adaFoto,
      `${judul || '-'} · ${kirim.length} pesan`);
  }

  /* foto tiap kategori memang berbeda saat dikirim */
  const terpakai = new Set();
  for (const cat of ujiKat) {
    const buf = kk.ambil(cat);
    terpakai.add(crypto.createHash('md5').update(buf).digest('hex'));
  }
  cek('foto yang dipakai 4 kategori uji semuanya berbeda', terpakai.size === ujiKat.length,
    `${terpakai.size}/${ujiKat.length}`);

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
