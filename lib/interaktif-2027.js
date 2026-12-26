'use strict';
/* ============================================================================
 * INTERAKTIF-2027 — permukaan interaktif WhatsApp generasi baru.
 *
 * Semua di sini memakai API yang MEMANG ADA di library terpasang
 * (kage-baileys 26.12.86), bukan karangan:
 *   • A2UI / Bloks widget  → `A2UI` + `root([...])` + `sendA2UIWidget`
 *     (lapisan kartu interaktif yang dipakai WhatsApp untuk UI dalam chat —
 *     arah "chat bar / panel 2027").
 *   • Korsel / carousel    → `Carousel` class (setiap kartu punya foto + tombol)
 *   • Tombol nativeFlow    → quick_reply, cta_url, cta_call, cta_copy,
 *                            send_location, single_select
 *
 * Yang TIDAK ada di protokol (jujur): "Zaps", tema chat 2027 (warna bubble
 * aplikasi), dan panggilan layar — bukan tipe pesan, jadi tidak bisa dikirim
 * bot. Untuk tema, bot memakai tema SENDIRI (label + emoji + aksen kartu).
 * ========================================================================== */
const wa = require('./wa');

const lib = () => {
  const L = wa.muat();
  if (!L) throw new Error('library WhatsApp tidak bisa dimuat');
  return L;
};

/* ------------------------- 1. TOMBOL CAMPURAN ---------------------------- */
/** [{jenis:'balas'|'url'|'telepon'|'salin'|'lokasi', label, nilai|id}] */
function tombolNative(daftar) {
  const hasil = [];
  for (const b of daftar || []) {
    const label = String(b.label || b.text || '').slice(0, 20);
    const jenis = String(b.jenis || 'balas').toLowerCase();
    try {
      if (jenis === 'url') {
        const url = String(b.nilai || b.url || '');
        if (!/^https?:\/\//i.test(url)) continue;
        hasil.push({ name: 'cta_url', buttonParamsJson: JSON.stringify({ display_text: label, url, merchant_url: url }) });
      } else if (jenis === 'telepon' || jenis === 'call') {
        const nomor = String(b.nilai || b.nomor || '').replace(/[^0-9+]/g, '');
        if (!nomor) continue;
        hasil.push({ name: 'cta_call', buttonParamsJson: JSON.stringify({ display_text: label, phone_number: nomor }) });
      } else if (jenis === 'salin' || jenis === 'copy') {
        hasil.push({ name: 'cta_copy', buttonParamsJson: JSON.stringify({ display_text: label, copy_code: String(b.nilai || '').slice(0, 200) }) });
      } else if (jenis === 'lokasi' || jenis === 'location') {
        hasil.push({ name: 'send_location', buttonParamsJson: '{}' });
      } else if (jenis === 'pilih' || jenis === 'select') {
        hasil.push({
          name: 'single_select',
          buttonParamsJson: JSON.stringify({
            title: label || 'PILIH',
            sections: [{ title: String(b.judulBagian || 'Pilihan').slice(0, 24),
              rows: (b.baris || []).slice(0, 10).map((r) => ({ header: '', title: String(r.label).slice(0, 24), description: String(r.ket || '').slice(0, 72), id: String(r.id) })) }],
          }),
        });
      } else {
        hasil.push({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: label, id: String(b.id || b.nilai || label) }) });
      }
    } catch (_) {}
  }
  /* WhatsApp: maksimal 3 tombol per kartu */
  return hasil.slice(0, 3);
}

/** Kirim kartu tombol interaktif (nativeFlow) — tanpa pembungkus viewOnce. */
async function kirimTombol(sock, jid, { judul = '', teks = '', kaki = '', tombol = [], gambar = null, quoted = null } = {}) {
  const L = lib();
  if (!sock || typeof sock.relayMessage !== 'function') return { ok: false, alasan: 'relayMessage tidak tersedia' };
  const daftar = tombolNative(tombol);
  if (!daftar.length) return { ok: false, alasan: 'tidak ada tombol valid' };
  try {
    let header = { title: judul ? String(judul).slice(0, 60) : '', hasMediaAttachment: false };
    if (gambar) {
      const siap = L.prepareWAMessageMedia || (L.default && L.default.prepareWAMessageMedia);
      const m = await siap({ image: gambar }, { upload: sock.waUploadToServer });
      if (m && m.imageMessage) header = { title: String(judul || '').slice(0, 60), hasMediaAttachment: true, imageMessage: m.imageMessage };
    }
    const konten = {
      interactiveMessage: {
        header,
        body: { text: String(teks || '') },
        footer: { text: String(kaki || '') },
        nativeFlowMessage: { buttons: daftar },
      },
    };
    const gen = L.generateWAMessageFromContent || (L.default && L.default.generateWAMessageFromContent);
    const pesan = await gen(jid, konten, { userJid: sock.user && sock.user.id, quoted });
    await sock.relayMessage(jid, pesan.message, {
      messageId: pesan.key.id,
      additionalNodes: [{
        tag: 'biz', attrs: {}, content: [{
          tag: 'interactive', attrs: { type: 'native_flow', v: '1' },
          content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }],
        }],
      }],
    });
    return { ok: true, key: pesan.key, tombol: daftar.map((b) => b.name) };
  } catch (e) { return { ok: false, alasan: String((e && e.message) || e) }; }
}

/* ------------------------------ 2. KORSEL -------------------------------- */
/** kartu: [{ gambar: Buffer|url, judul, teks, kaki, tombol:[{label,id}] }] (2–10) */
async function kirimKorsel(sock, jid, { teks = '', kaki = '', kartu = [] } = {}) {
  const L = lib();
  if (!sock || typeof sock.relayMessage !== 'function') return { ok: false, alasan: 'relayMessage tidak tersedia' };
  const isi = (kartu || []).slice(0, 10);
  if (isi.length < 2) return { ok: false, alasan: 'korsel butuh minimal 2 kartu' };
  try {
    const Carousel = L.Carousel;
    if (typeof Carousel !== 'function') throw new Error('Carousel tidak tersedia');
    const korsel = new Carousel(sock);
    korsel._body = String(teks || '');
    korsel._footer = String(kaki || '');
    const siap = L.prepareWAMessageMedia || (L.default && L.default.prepareWAMessageMedia);
    for (const k of isi) {
      const media = await siap(
        Buffer.isBuffer(k.gambar) ? { image: k.gambar } : { image: { url: String(k.gambar) } },
        { upload: sock.waUploadToServer },
      );
      if (!media || !media.imageMessage) continue;
      korsel.addCard({
        header: { hasMediaAttachment: true, imageMessage: media.imageMessage },
        body: { text: String(k.judul || 'Kartu').slice(0, 100) + (k.teks ? `\n${String(k.teks).slice(0, 200)}` : '') },
        footer: { text: String(k.kaki || '').slice(0, 60) },
        nativeFlowMessage: {
          buttons: tombolNative((k.tombol || []).map((t) => ({ ...t, jenis: t.jenis || 'balas' }))),
          messageParamsJson: JSON.stringify({}),
        },
      });
    }
    const hasil = await korsel.send(jid);
    return { ok: true, key: hasil && hasil.key, jumlah: korsel._cards.length };
  } catch (e) { return { ok: false, alasan: String((e && e.message) || e) }; }
}

/* ----------------------------- 3. A2UI/BLOKS ---------------------------- */
/** Bar aksi / panel interaktif gaya terbaru (A2UI). */
async function kirimA2UI(sock, jid, { teks = '', tombol = [], gambar = '', kaki = '' } = {}) {
  const L = lib();
  if (!sock || typeof sock.relayMessage !== 'function') return { ok: false, alasan: 'relayMessage tidak tersedia' };
  try {
    const a = new L.A2UI();
    const anak = [];
    const t = a.text(String(teks || 'Aksi cepat').slice(0, 300));
    anak.push(t);
    if (gambar) anak.push(a.image(String(gambar)));
    for (const b of (tombol || []).slice(0, 6)) {
      anak.push(a.button(t, { action: { name: 'quick_reply', id: String(b.id || b.label || '') } }));
    }
    a.root(anak);
    await L.sendA2UIWidget(sock, jid, { a2ui: a, bodyText: String(teks || '').slice(0, 300), footer: String(kaki || '') });
    return { ok: true, kartu: anak.length };
  } catch (e) { return { ok: false, alasan: String((e && e.message) || e) }; }
}

module.exports = { kirimTombol, kirimKorsel, kirimA2UI, tombolNative };
