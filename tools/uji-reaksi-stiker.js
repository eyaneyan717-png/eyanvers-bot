'use strict';
/* ============================================================================
 * UJI REAKSI STIKER (associationType 11 / STICKER_ANNOTATION)
 *
 * Membuktikan bahwa reaksi stiker BISA dikirim dengan library yang sekarang
 * dipakai bot — tanpa fork, tanpa API resmi, tanpa kunci:
 *   1. proto punya MessageAssociation.AssociationType.STICKER_ANNOTATION = 11
 *   2. proto.MessageContextInfo punya field messageAssociation
 *   3. payload yang dibangun benar: stickerMessage + associationType 11 +
 *      parentMessageKey = pesan target
 *   4. relay menyertakan node <meta message_association_type="sticker_annotation">
 *   5. stiker reaksi bawaan ada (assets/stiker-reaksi/*.webp) & valid
 *   6. perintah .reaksistiker terdaftar & bisa dijalankan (mode daftar)
 *
 * Jalankan: node tools/uji-reaksi-stiker.js
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const L = require('kage-baileys');
const rs = require('../lib/reaksi-stiker');

let lulus = 0, gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

(async () => {
  /* ---------------- 1 & 2: dukungan proto ---------------- */
  const tipe = L.proto.MessageAssociation
    && L.proto.MessageAssociation.nested
    && L.proto.MessageAssociation.nested.AssociationType
    && L.proto.MessageAssociation.nested.AssociationType.values;
  const nilaiSticker = (() => {
    const T = L.proto.MessageAssociation && L.proto.MessageAssociation.AssociationType;
    if (T && typeof T.STICKER_ANNOTATION !== 'undefined') return T.STICKER_ANNOTATION;
    if (tipe) return Object.entries(tipe).find(([k]) => k === 'STICKER_ANNOTATION')?.[1];
    return undefined;
  })();
  cek('proto punya STICKER_ANNOTATION (11)',
    Number(nilaiSticker) === 11, `nilai = ${nilaiSticker}`);

  /* Bukti nyata: encode → decode MessageContextInfo yang memuat
     messageAssociation. Kalau field-nya tidak ada di proto, isinya hilang. */
  const ujiMci = (() => {
    try {
      const bytes = L.proto.MessageContextInfo.encode({
        messageAssociation: { associationType: 11, parentMessageKey: { id: 'X1', remoteJid: 'a@s.whatsapp.net' } },
      }).finish();
      const balik = L.proto.MessageContextInfo.decode(bytes);
      return { ok: !!(balik.messageAssociation && balik.messageAssociation.parentMessageKey
        && balik.messageAssociation.parentMessageKey.id === 'X1'), byte: bytes.length };
    } catch (e) { return { ok: false, alasan: e.message }; }
  })();
  cek('proto MessageContextInfo menyimpan messageAssociation (encode→decode)',
    ujiMci.ok, ujiMci.ok ? `${ujiMci.byte} byte` : (ujiMci.alasan || 'hilang saat decode'));

  /* ---------------- 3 & 4: payload + relay ---------------- */
  const semuaStiker = (() => {
    const dir = path.join(__dirname, '..', 'assets', 'stiker-reaksi');
    try { return fs.readdirSync(dir).filter((f) => f.endsWith('.webp')); } catch (_) { return []; }
  })();
  cek('stiker reaksi bawaan tersedia', semuaStiker.length >= 6, `${semuaStiker.length} stiker`);

  const meta = semuaStiker.length
    ? await sharp(path.join(__dirname, '..', 'assets', 'stiker-reaksi', semuaStiker[0])).metadata().catch(() => null)
    : null;
  cek('berkas stiker benar-benar WebP 512×512',
    !!(meta && meta.format === 'webp' && meta.width === 512 && meta.height === 512),
    meta ? `${meta.format} ${meta.width}×${meta.height}` : '-');

  const webp = semuaStiker.length
    ? fs.readFileSync(path.join(__dirname, '..', 'assets', 'stiker-reaksi', semuaStiker[0]))
    : null;

  const kirim = [];
  const sock = {
    user: { id: '6280000@s.whatsapp.net' },
    waUploadToServer: async () => ({ mediaUrl: 'https://mmg.example/stiker', directPath: '/stiker' }),
    relayMessage: async (jid, isi, opsi) => { kirim.push({ jid, isi, opsi }); return 'PESAN_TERKIRIM'; },
  };
  const target = { id: 'TARGET-UJI-123', remoteJid: '628111@s.whatsapp.net', fromMe: false };

  const hasil = await rs.kirim(sock, '628111@s.whatsapp.net', target, webp).catch((e) => ({ ok: false, alasan: e.message }));
  cek('reaksi stiker terkirim tanpa galat', !!hasil.ok, hasil.ok ? 'relay sukses' : hasil.alasan);

  const p = kirim[0] || {};
  const as = p.isi && p.isi.messageContextInfo && p.isi.messageContextInfo.messageAssociation;
  cek('payload memuat messageAssociation', !!as);
  cek('associationType = 11 (STICKER_ANNOTATION)', Number(as && as.associationType) === 11, String(as && as.associationType));
  cek('parentMessageKey = pesan target', !!(as && as.parentMessageKey && as.parentMessageKey.id === target.id),
    as && as.parentMessageKey ? as.parentMessageKey.id : '-');
  cek('stiker ikut terkirim (stickerMessage)', !!(p.isi && p.isi.stickerMessage),
    p.isi && p.isi.stickerMessage ? p.isi.stickerMessage.mimetype : '-');
  const nodeMeta = (p.opsi && p.opsi.additionalNodes || []).find((n) => n.tag === 'meta'
    && n.attrs && n.attrs.message_association_type === 'sticker_annotation');
  cek('node <meta message_association_type="sticker_annotation"> ikut di relay', !!nodeMeta,
    nodeMeta ? JSON.stringify(nodeMeta.attrs) : 'tidak ada');

  /* ---------------- deteksi pesan masuk ---------------- */
  cek('deteksi pesan masuk: reaksi stiker dikenali',
    rs.apakahReaksiStiker({ messageContextInfo: { messageAssociation: { associationType: 11, parentMessageKey: target } } }) === true);
  cek('deteksi pesan masuk: stiker biasa TIDAK dianggap reaksi',
    rs.apakahReaksiStiker({ stickerMessage: {} }) === false);

  /* ---------------- 6: perintah ---------------- */
  const cmd = require('../commands').get('reaksistiker');
  cek('perintah .reaksistiker terdaftar di kategori sticker', !!(cmd && cmd.category === 'sticker'));

  const balasan = [];
  const sock2 = { ...sock, sendMessage: async (j, i) => { balasan.push(i); return { key: { id: 'x' } }; } };
  const m = {
    chat: '628111@s.whatsapp.net', sender: '628111@s.whatsapp.net', pushName: 'Uji',
    type: 'conversation', content: {}, quoted: null, raw: { key: { id: 'x' } },
    reply: async (t) => { balasan.push({ text: String(t) }); }, react: async () => {},
    download: async () => webp,
  };
  await cmd.run({ sock: sock2, m, args: ['daftar'], arg: 'daftar' });
  const teks = (balasan[0] && balasan[0].text) || '';
  cek('.reaksistiker daftar menampilkan pilihan stiker', /REAKSI STIKER/i.test(teks) && /reaksistiker ker|reaksistiker/i.test(teks),
    teks.split('\n')[0].slice(0, 60));

  balasan.length = 0;
  await cmd.run({ sock: sock2, m: { ...m, quoted: { key: target, id: target.id } }, args: [], arg: '' });
  const teks2 = (balasan[0] && balasan[0].text) || '';
  cek('.reaksistiker (balas pesan) benar-benar mengirim reaksi', /Reaksi stiker terkirim/i.test(teks2), teks2.slice(0, 60));

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
