'use strict';
/* ============================================================================
 * PERIKSA-UI — alat bantu uji: merekam isi sendMessage lalu MEMBANGUN ulang
 * protobuf-nya dengan library, sehingga uji bisa memeriksa bentuk pesan yang
 * benar-benar akan diterima WhatsApp (bukan sekadar "tidak error").
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
const L = require('@whiskeysockets/baileys');

const JID = '628111@s.whatsapp.net';
const USER = '6280000:1@s.whatsapp.net';
const unggahPalsu = async () => ({ mediaUrl: 'https://mmg.whatsapp.net/x', directPath: '/x' });

/** socket tiruan yang merekam semua isi pesan */
function rekamSocket() {
  const rekam = [];
  return {
    rekam,
    user: { id: USER },
    /* socket asli punya pengunggah media; tanpa ini korsel tidak bisa dibentuk
       di mode uji (bukan karena fiturnya rusak) */
    waUploadToServer: unggahPalsu,
    async sendMessage(jid, isi) { rekam.push({ jid, isi }); return { key: { id: 'X' + rekam.length } }; },
    async relayMessage(jid, pesan) { rekam.push({ jid, pesan }); return 'R'; },
  };
}

/** bangun protobuf dari isi pesan (album tidak bisa: ditangani sendMessage) */
async function bangun(isi) {
  if (isi && isi.album) return { albumContent: isi.album };
  const pesan = await L.generateWAMessage(JID, isi, { userJid: USER, upload: unggahPalsu });
  return pesan.message;
}

/** kenali jenis pesan + isi pentingnya */
async function bentuk(isi) {
  let m = isi && isi.__sudahPesan ? isi.pesan : await bangun(isi);
  if (m.albumContent) return { jenis: 'album', jumlah: m.albumContent.length, mentah: m };
  /* buka pembungkus (viewOnce / botForwarded / ephemeral) supaya isinya terbaca */
  try { m = L.normalizeMessageContent(m) || m; } catch (_) {}

  const nf = m.interactiveMessage?.nativeFlowMessage;
  const kar = m.interactiveMessage?.carouselMessage;

  if (kar) {
    const kartu = kar.cards || [];
    return {
      jenis: 'korsel', mentah: m, kartu,
      jumlah: kartu.length,
      bergambar: kartu.filter((k) => k.header && k.header.hasMediaAttachment).length,
      tombol: kartu.map((k) => (k.nativeFlowMessage?.buttons || []).map((b) => b.name)),
      version: kar.messageVersion,
    };
  }
  if (nf) {
    const tombol = (nf.buttons || []).map((b) => {
      let isi = {};
      try { isi = JSON.parse(b.buttonParamsJson); } catch (_) {}
      return { name: b.name, ...isi };
    });
    return { jenis: nf.buttons?.some((b) => b.name === 'single_select') ? 'daftar-flow' : 'tombol', mentah: m, tombol, version: nf.messageVersion };
  }
  if (m.listMessage) {
    const rows = (m.listMessage.sections || []).flatMap((s) => s.rows || []);
    return { jenis: 'daftar', mentah: m, rows, judul: m.listMessage.title, tombolDaftar: m.listMessage.buttonText };
  }
  if (m.buttonsMessage) {
    const tombol = (m.buttonsMessage.buttons || []).map((b) => ({ name: b.nativeFlowInfo?.name || b.buttonId, ...(b.buttonText || {}) }));
    return { jenis: 'tombol-lama', mentah: m, tombol };
  }
  if (m.pollCreationMessage || m.pollCreationMessageV3) {
    const p = m.pollCreationMessage || m.pollCreationMessageV3;
    return { jenis: 'poll', mentah: m, pilihan: (p.options || []).map((o) => o.optionName) };
  }
  if (m.audioMessage) {
    return { jenis: 'lagu', mentah: m, kartu: m.audioMessage.contextInfo?.externalAdReply || null };
  }
  if (m.imageMessage) return { jenis: 'gambar', mentah: m };
  if (m.extendedTextMessage || m.conversation) {
    return { jenis: 'teks', mentah: m, teks: m.conversation || m.extendedTextMessage?.text || '' };
  }
  return { jenis: 'lain', mentah: m };
}

/** semua bentuk dari rekaman socket */
async function semuaBentuk(sock) {
  const hasil = [];
  for (const { isi, pesan } of sock.rekam) {
    const bahan = pesan ? { __sudahPesan: true, pesan } : isi;
    try { hasil.push(await bentuk(bahan)); } catch (e) { hasil.push({ jenis: 'gagal-bangun', galat: String(e.message || e) }); }
  }
  return hasil;
}

/**
 * Ubah isi pesan (API tingkat tinggi) menjadi teks yang bisa dibaca uji.
 * Dipakai oleh uji-*.js lama supaya tetap bisa memeriksa ISI, bukan bentuk.
 */
function teksDari(isi) {
  if (!isi || typeof isi !== 'object') return '';
  const bagian = [];
  const tambah = (t) => { if (t) bagian.push(String(t)); };

  tambah(isi.text);
  tambah(isi.caption);
  tambah(isi.footer);
  if (Array.isArray(isi.cards)) {
    for (const k of isi.cards) {
      tambah(k.caption || k.text);
      for (const t of (k.nativeFlow || [])) tambah(`[tombol] ${t.text}`);
    }
  }
  if (Array.isArray(isi.nativeFlow)) { for (const t of isi.nativeFlow) tambah(`[tombol] ${t.text}`); }
  if (Array.isArray(isi.buttons)) { for (const t of isi.buttons) tambah(`[tombol] ${t.text || t.buttonText || ''}`); }
  if (Array.isArray(isi.sections)) { for (const s of isi.sections) for (const r of (s.rows || [])) tambah(`${r.title} — ${r.description || ''}`); }
  if (isi.song) tambah([isi.song.title, isi.song.author, '[audio]', isi.song.url].filter(Boolean).join(' · '));
  if (isi.audio && !isi.song) tambah(`[audio] ${isi.fileName || ''}`);
  if (Array.isArray(isi.album)) tambah(`[album ${isi.album.length} foto]`);
  if (isi.poll) tambah(`${isi.poll.name}: ${(isi.poll.values || []).join(' / ')}`);
  if (isi.react) tambah(`[reaksi] ${isi.react.text}`);
  return bagian.filter(Boolean).join('\n');
}

module.exports = { rekamSocket, bangun, bentuk, semuaBentuk, teksDari, JID, USER };
