'use strict';
/**
 * GATEKEEPER 2 — efek nyata moderasi tambahan (ref: ZXcoderID)
 *  - antifoto    : hapus gambar & stiker dari non-admin
 *  - antisticker : hapus stiker dari non-admin
 *  - antitag     : hapus pesan yang men-tag > 5 orang oleh non-admin
 *  - autoreact   : reaksi emoji otomatis ke SETIAP pesan masuk
 * Dipisah agar bisa diuji tanpa koneksi WhatsApp.
 */

const BATAS_TAG = 5;

/** jenis pesan gambar/stiker/sticker-pack */
function jenisMedia(msg) {
  const mm = (msg && msg.message) || {};
  const inner = mm.viewOnceMessage?.message || mm.viewOnceMessageV2?.message || mm.documentWithCaptionMessage?.message || mm;
  if (inner.imageMessage) return 'image';
  if (inner.stickerMessage) return 'sticker';
  if (inner.stickerPackMessage) return 'sticker';
  if (inner.videoMessage && !inner.videoMessage.gifPlayback) return 'video';
  return null;
}

/** jumlah mention di pesan (contextInfo.mentionedJid) */
function jumlahMention(msg) {
  const mm = (msg && msg.message) || {};
  const inner = mm.extendedTextMessage || mm.imageMessage || mm.videoMessage || mm.documentMessage || {};
  const ctx = inner.contextInfo || mm.extendedTextMessage?.contextInfo || {};
  const jids = ctx.mentionedJid || [];
  return Array.isArray(jids) ? jids.length : 0;
}

/**
 * @returns {{blocked:boolean, aksi?:string}}
 */
async function moderasi(sock, msg, m, g, ownerMode, pengaturan) {
  if (!m.isGroup || !g) return { blocked: false };
  // Owner bot dilewati KECUALI opsi "hapus dari semua termasuk admin/owner" diaktifkan,
  // supaya perilaku tes bisa dibedakan dari perilaku produksi yang sesungguhnya.
  const ketat = !!(pengaturan && (pengaturan.moderasiKetat || (g && g.moderasiKetat)));
  if (ownerMode && !ketat) return { blocked: false };
  // Admin grup: stiker/gambar dari admin TIDAK dihapus (mereka pengelola grup).
  let admin = false;
  try {
    const meta = await sock.groupMetadata(m.chat).catch(() => null);
    admin = !!(meta && meta.participants.find(p2 => String(p2.id).split(':')[0] === String(m.sender).split(':')[0])?.admin);
  } catch (_) {}
  if (admin && !ketat) return { blocked: false };

  const media = jenisMedia(msg);
  const siapa = `@${String(m.sender).split('@')[0]}`;
  const hapusDanBeriTahu = async (alasan) => {
    try { await sock.sendMessage(m.chat, { delete: m.key }); } catch (_) {}
    try { await sock.sendMessage(m.chat, { text: `${alasan} — dari ${siapa}`, mentions: [m.sender] }); } catch (_) {}
  };

  /* 1) ANTI-FOTO: gambar, video, dan stiker */
  if (g.antifoto && (media === 'image' || media === 'video' || media === 'sticker')) {
    await hapusDanBeriTahu('🖼️ *ANTI-FOTO* aktif — media tidak diizinkan');
    return { blocked: true, aksi: 'antifoto' };
  }

  /* 2) ANTI-STIKER */
  if (g.antisticker && media === 'sticker') {
    await hapusDanBeriTahu('🎨 *ANTI-STIKER* aktif');
    return { blocked: true, aksi: 'antisticker' };
  }

  /* 3) ANTI-TAG: spam mention */
  if (g.antitag) {
    const n = jumlahMention(msg);
    if (n > BATAS_TAG) {
      await hapusDanBeriTahu(`📣 *ANTI-TAG* — mention ${n} orang sekaligus dilarang (maks ${BATAS_TAG})`);
      return { blocked: true, aksi: 'antitag' };
    }
  }

  return { blocked: false };
}

/** reaksi otomatis; aman bila emoji tidak valid */
async function autoReaksi(sock, msg, settings) {
  if (!settings || !settings.autoreact) return false;
  const emoji = settings.autoreactEmoji || '⚡';
  try {
    await sock.sendMessage(msg.key.remoteJid, { react: { text: emoji, key: msg.key } });
    return true;
  } catch (_) {
    return false;
  }
}

module.exports = { moderasi, autoReaksi, jenisMedia, jumlahMention, BATAS_TAG };
