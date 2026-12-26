'use strict';
/* ============================================================================
 * WA-UI — satu set lengkap pesan INTERAKTIF WhatsApp (bukan cuma teks/kartu).
 *
 * Yang disediakan (semua memakai protobuf yang benar-benar ada di library):
 *   1. tombol()   → interactiveMessage + nativeFlow quick_reply / cta_url / cta_call
 *   2. daftar()   → nativeFlow single_select (menu pilihan, sampai 10 baris)
 *   3. korsel()   → interactiveMessage.carouselMessage (2–10 kartu bergambar,
 *                   masing-masing punya tombol sendiri) — inilah yang dipakai
 *                   bot referensi untuk daftar lagu/sampul
 *   4. poll()     → pollCreationMessage (voting asli WhatsApp)
 *   5. kartu()    → AIRich (lihat lib/airich.js) — dipanggil dari sini
 *
 * Prinsipnya sama dengan lib/airich.js: SETIAP fungsi punya cadangan teks, jadi
 * kalau perangkat/library tidak mendukung, isi pesan tetap sampai. Tidak ada
 * fitur yang hilang karena format.
 *
 * Catatan jujur soal batas WhatsApp:
 *   • tombol balasan cepat: maksimal 3 per pesan (batas WhatsApp).
 *   • daftar: maksimal 10 baris.
 *   • korsel: 2–10 kartu, semua kartu WAJIB memakai jenis tombol yang sama.
 * ========================================================================== */
const wa = require('./wa');

const NAMA_BOT = () => process.env.BOT_NAME || 'EYANVERS';

/* --------------------------- deteksi kemampuan --------------------------- */
let _kemampuan = null;

/** uji dengan encode protobuf sungguhan; hasilnya di-cache */
function kemampuan({ paksa = false } = {}) {
  if (_kemampuan && !paksa) return _kemampuan;
  const P = wa.protoWA();
  const M = P && P.Message;
  const hasil = { tombol: false, tautan: false, daftar: false, korsel: false, poll: false, paket: wa.namaPaket(), versi: wa.versiPaket() };
  if (!M || !M.fromObject) return (_kemampuan = hasil);

  const uji = (payload, cek) => {
    try {
      const buf = M.encode(M.fromObject(payload)).finish();
      const balik = M.decode(buf);
      return cek(balik);
    } catch (_) { return false; }
  };

  const kartu = (extra) => ({
    interactiveMessage: {
      body: { text: 'uji' },
      footer: { text: 'uji' },
      nativeFlowMessage: { buttons: [], ...extra },
    },
  });

  hasil.tombol = uji({
    viewOnceMessage: { message: kartu({ buttons: [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'A', id: '.a' }) }] }) },
  }, (b) => {
    const bt = b?.viewOnceMessage?.message?.interactiveMessage?.nativeFlowMessage?.buttons;
    return !!(bt && bt.length && bt[0].name === 'quick_reply');
  });

  hasil.tautan = uji({
    viewOnceMessage: { message: kartu({ buttons: [{ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: 'Buka', url: 'https://x.y' }) }] }) },
  }, (b) => {
    const bt = b?.viewOnceMessage?.message?.interactiveMessage?.nativeFlowMessage?.buttons;
    return !!(bt && bt.length && bt[0].name === 'cta_url');
  });

  hasil.daftar = uji({
    viewOnceMessage: {
      message: kartu({
        buttons: [{ name: 'single_select', buttonParamsJson: JSON.stringify({ title: 'Pilih', sections: [{ title: 'A', rows: [{ title: 'Satu', id: '.satu' }] }] }) }],
      }),
    },
  }, (b) => {
    const bt = b?.viewOnceMessage?.message?.interactiveMessage?.nativeFlowMessage?.buttons;
    return !!(bt && bt.length && bt[0].name === 'single_select');
  });

  hasil.korsel = uji({
    viewOnceMessage: {
      message: {
        interactiveMessage: {
          body: { text: 'uji' },
          carouselMessage: {
            cards: [{
              header: { title: '', hasMediaAttachment: false },
              body: { text: 'kartu 1' },
              nativeFlowMessage: { buttons: [{ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: 'Pilih', id: '.p1' }) }] },
            }],
            messageVersion: 1,
          },
        },
      },
    },
  }, (b) => {
    const c = b?.viewOnceMessage?.message?.interactiveMessage?.carouselMessage;
    return !!(c && c.cards && c.cards.length);
  });

  hasil.poll = uji({
    pollCreationMessage: {
      name: 'uji', options: [{ optionName: 'A' }, { optionName: 'B' }], selectableOptionsCount: 1,
    },
  }, (b) => !!(b.pollCreationMessage && b.pollCreationMessage.options && b.pollCreationMessage.options.length === 2));

  _kemampuan = hasil;
  return hasil;
}

/* ------------------------------- pengiriman ------------------------------- */
function lib() { return wa.muat(); }

/** unggah media (gambar) supaya bisa dipakai header kartu/korsel */
async function siapkanMedia(sock, isi) {
  try {
    const L = lib();
    const siapkan = L && (L.prepareWAMessageMedia || (L.default && L.default.prepareWAMessageMedia));
    if (typeof siapkan !== 'function' || typeof sock.waUploadToServer !== 'function') return null;
    const media = Buffer.isBuffer(isi) ? { image: isi } : { image: isi };
    const m = await siapkan(media, { upload: sock.waUploadToServer });
    return (m && m.imageMessage) || null;
  } catch (_) { return null; }
}

async function relay(sock, jid, isi, opsi = {}) {
  const L = lib();
  const gen = L && (L.generateWAMessageFromContent || (L.default && L.default.generateWAMessageFromContent));
  if (typeof gen !== 'function' || typeof sock.relayMessage !== 'function') return false;
  try {
    const pesan = await gen(jid, isi, { userJid: sock.user && sock.user.id });
    await sock.relayMessage(jid, pesan.message, { messageId: pesan.key.id, ...(opsi.extra || {}) });
    return true;
  } catch (_) { return false; }
}

const teksCadangan = (isi) => [
  isi.judul ? `*${isi.judul}*` : '',
  isi.teks ? String(isi.teks) : '',
  ...(isi.baris || []),
  isi.kaki ? `_${isi.kaki}_` : '',
].filter(Boolean).join('\n');

/** bungkus interactiveMessage ke viewOnceMessage (format yang diterima WhatsApp) */
const bungkus = (interactive) => ({
  viewOnceMessage: {
    message: { messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 }, interactiveMessage: interactive },
  },
});

/* --------------------------------- 1. tombol ------------------------------ */
/**
 * @param {{judul?:string, teks:string, kaki?:string, gambar?:Buffer,
 *          tombol?:Array<{teks:string, id?:string, url?:string, telepon?:string}>}} isi
 */
async function tombol(sock, jid, isi = {}, opsi = {}) {
  const tombolnya = (isi.tombol || []).slice(0, 3).filter((t) => t && t.teks);
  const header = { title: isi.judul || (`🤖 ${NAMA_BOT()}`), hasMediaAttachment: false };
  if (isi.gambar) {
    const img = await siapkanMedia(sock, isi.gambar);
    if (img) { header.hasMediaAttachment = true; header.imageMessage = img; }
  }
  const buttons = tombolnya.map((t) => {
    if (t.url) return { name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: t.teks.slice(0, 20), url: t.url }) };
    if (t.telepon) return { name: 'cta_call', buttonParamsJson: JSON.stringify({ display_text: t.teks.slice(0, 20), phone_number: t.telepon }) };
    return { name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: t.teks.slice(0, 20), id: t.id || t.teks }) };
  });

  const terkirim = await relay(sock, jid, bungkus({
    header,
    body: { text: String(isi.teks || '') },
    footer: { text: isi.kaki || NAMA_BOT() },
    nativeFlowMessage: { buttons },
  }), opsi);

  if (!terkirim) {
    try {
      const teks = teksCadangan(isi) + (tombolnya.length ? '\n\n' + tombolnya.map((t) => `• ${t.teks}${t.id ? ` → ${t.id}` : ''}`).join('\n') : '');
      if (isi.gambar) await sock.sendMessage(jid, { image: isi.gambar, caption: teks }, { quoted: opsi.quoted });
      else await sock.sendMessage(jid, { text: teks }, { quoted: opsi.quoted });
    } catch (_) {}
  }
  return terkirim;
}

/* --------------------------------- 2. daftar ------------------------------ */
/**
 * @param {{judul?:string, teks:string, kaki?:string, tombolDaftar?:string,
 *          bagian:Array<{judul:string, baris:Array<{judul:string, ket?:string, id:string}>}>}} isi
 */
async function daftar(sock, jid, isi = {}, opsi = {}) {
  const bagian = (isi.bagian || []).map((b) => ({
    title: String(b.judul || '').slice(0, 24),
    rows: (b.baris || []).slice(0, 10).map((r) => ({ title: String(r.judul).slice(0, 24), description: String(r.ket || '').slice(0, 72), id: r.id })),
  })).filter((b) => b.rows.length);

  const terkirim = await relay(sock, jid, bungkus({
    header: { title: isi.judul || (`🤖 ${NAMA_BOT()}`), hasMediaAttachment: false },
    body: { text: String(isi.teks || '') },
    footer: { text: isi.kaki || NAMA_BOT() },
    nativeFlowMessage: {
      buttons: [{
        name: 'single_select',
        buttonParamsJson: JSON.stringify({ title: (isi.tombolDaftar || 'Pilih').slice(0, 20), sections: bagian }),
      }],
    },
  }), opsi);

  if (!terkirim) {
    const baris = bagian.flatMap((b) => [`*${b.title}*`, ...b.rows.map((r) => `• ${r.title} → ${r.id}`)]);
    try { await sock.sendMessage(jid, { text: teksCadangan({ ...isi, baris }) }, { quoted: opsi.quoted }); } catch (_) {}
  }
  return terkirim;
}

/* --------------------------------- 3. korsel ------------------------------ */
/**
 * Kartu bergambar yang bisa digeser (gaya referensi "Kamu Mungkin Suka").
 * @param {{judul?:string, teks?:string, kaki?:string,
 *          kartu:Array<{judul:string, teks?:string, gambar?:Buffer, tombol:{teks:string,id?:string,url?:string}}>}} isi
 */
async function korsel(sock, jid, isi = {}, opsi = {}) {
  const kartuMentah = (isi.kartu || []).slice(0, 10);
  if (kartuMentah.length < 2) {
    /* korsel butuh minimal 2 kartu — jatuh ke tombol/kartu biasa */
    const satu = kartuMentah[0];
    return tombol(sock, jid, {
      judul: satu ? satu.judul : isi.judul,
      teks: satu ? (satu.teks || isi.teks) : isi.teks,
      kaki: isi.kaki,
      gambar: satu && satu.gambar,
      tombol: satu && satu.tombol ? [satu.tombol] : [],
    }, opsi);
  }

  /* semua kartu WAJIB memakai jenis tombol yang sama */
  const pakaiUrl = kartuMentah.every((k) => k.tombol && k.tombol.url);

  const cards = [];
  for (const k of kartuMentah) {
    const header = { title: String(k.judul || '').slice(0, 60), hasMediaAttachment: false };
    if (k.gambar) {
      const img = await siapkanMedia(sock, k.gambar);
      if (img) { header.hasMediaAttachment = true; header.imageMessage = img; }
    }
    const t = k.tombol || {};
    const buttons = [{
      name: pakaiUrl ? 'cta_url' : 'quick_reply',
      buttonParamsJson: JSON.stringify(pakaiUrl
        ? { display_text: String(t.teks || 'Buka').slice(0, 20), url: t.url }
        : { display_text: String(t.teks || 'Pilih').slice(0, 20), id: t.id || t.teks }),
    }];
    cards.push({ header, body: { text: String(k.teks || '') }, nativeFlowMessage: { buttons } });
  }

  const terkirim = await relay(sock, jid, bungkus({
    body: { text: String(isi.teks || isi.judul || '') },
    footer: { text: isi.kaki || NAMA_BOT() },
    carouselMessage: { cards, messageVersion: 1 },
  }), opsi);

  if (!terkirim) {
    const baris = kartuMentah.map((k, i) => `${i + 1}. ${k.judul}${k.teks ? ' — ' + k.teks : ''}${k.tombol && k.tombol.id ? ` → ${k.tombol.id}` : ''}`);
    try { await sock.sendMessage(jid, { text: teksCadangan({ ...isi, baris }) }, { quoted: opsi.quoted }); } catch (_) {}
    return false;
  }
  return true;
}

/* --------------------------------- 4. poll -------------------------------- */
async function poll(sock, jid, { judul, pilihan = [], pilihBanyak = false }, opsi = {}) {
  try {
    await sock.sendMessage(jid, {
      poll: {
        name: String(judul || 'Pilih'),
        values: pilihan.slice(0, 12).map(String),
        selectableCount: pilihBanyak ? Math.max(1, pilihan.length) : 1,
      },
    }, { quoted: opsi.quoted });
    return true;
  } catch (_) {
    try { await sock.sendMessage(jid, { text: `${judul}\n\n${pilihan.map((p, i) => `${i + 1}. ${p}`).join('\n')}` }); } catch (_) {}
    return false;
  }
}

/* ------------------------------- ringkasan -------------------------------- */
function ringkas() {
  const k = kemampuan();
  return {
    ...k,
    daftarKemampuan: [
      `tombol: ${k.tombol ? 'ya' : 'tidak'}`,
      `tautan: ${k.tautan ? 'ya' : 'tidak'}`,
      `daftar: ${k.daftar ? 'ya' : 'tidak'}`,
      `korsel: ${k.korsel ? 'ya' : 'tidak'}`,
      `poll: ${k.poll ? 'ya' : 'tidak'}`,
    ].join(' · '),
  };
}

module.exports = { kemampuan, ringkas, tombol, daftar, korsel, poll, siapkanMedia };
