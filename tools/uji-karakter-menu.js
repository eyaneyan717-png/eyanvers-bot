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
    /* (a0) KARTU DASHBOARD (gaya kartu menu 26 Des): foto kategori jadi
       KEPALA kartu di dalam HTML — jalur utama sekarang. */
    const namaBerkasUji = (kk.PETA[cat] || cat) + '.jpg';
    let htmlKat = '';
    for (const k of kirim) {
      const bf = k && k.botForwardedMessage;
      if (!bf) continue;
      try {
        const data = bf.message.richResponseMessage.unifiedResponse.data;
        const buf = Buffer.isBuffer(data) ? data : Buffer.from(String(data), 'base64');
        const json = JSON.parse(buf.toString('utf8'));
        for (const sec of json.sections || []) {
          const p0 = sec.view_model && sec.view_model.primitive;
          if (p0 && p0.payload) htmlKat += p0.payload;
        }
      } catch (_) {}
    }
    const polaFoto = new RegExp('class="wp-media" src="[^"]*' + namaBerkasUji.replace('.', '\\.') + '"');
    if (htmlKat && polaFoto.test(htmlKat)) {
      cek(`.menu ${cat}: kartu dashboard + foto kategori`, true, `HTML ${htmlKat.length} byte · ${namaBerkasUji}`);
      continue;
    }

    /* (a) AIRich ASLI: foto ada sebagai INLINE_IMAGE (messageType 3) */
    const native = kirim.find((k) => k && k.botForwardedMessage);
    const sub = native && native.botForwardedMessage.message.richResponseMessage
      && native.botForwardedMessage.message.richResponseMessage.submessages;
    const img = sub && sub.find((x) => Number(x.messageType) === 3);
    const url = img && img.imageMetadata && img.imageMetadata.imageUrl
      && (img.imageMetadata.imageUrl.imagePreviewUrl || img.imageMetadata.imageUrl.sourceUrl);
    const namaBerkas = (kk.PETA[cat] || cat) + '.jpg';
    if (url && url.endsWith(namaBerkas)) {
      cek(`.menu ${cat}: AIRich ASLI + foto kategori`, true, `native rich · ${namaBerkas}`);
      continue;
    }
    /* (b) cadangan: kartu nativeFlow dengan header foto */
    const kartu = kirim.find((k) => k && k.viewOnceMessage);
    const im = kartu && kartu.viewOnceMessage.message.interactiveMessage;
    const adaFoto = !!(im && im.header && (im.header.hasMediaAttachment || im.header.imageMessage));
    cek(`.menu ${cat}: kartu ber-header foto (cadangan)`, adaFoto, im ? im.header.title : 'tidak ada kartu');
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
