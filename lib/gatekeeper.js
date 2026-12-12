'use strict';
/**
 * GATEKEEPER — efek nyata untuk pesan masuk:
 * 1) autoread    → sock.readMessages (centang biru)
 * 2) autotyping  → sendPresenceUpdate composing → paused 4 dtk
 * 3) antibot     → hapus pesan bot lain, opsional tendang
 * Dipisah dari index.js supaya bisa diuji tanpa koneksi WhatsApp.
 */

const POLA_BOT_NAMA = /(bot|robot|assistant|auto-?reply)([^a-z]|$)/i;

function terdeteksiBot(msg, m) {
  const nama = String(m.pushName || '');
  if (POLA_BOT_NAMA.test(nama)) return true;
  if (/\.bot$/i.test(nama.replace(/\s+/g, ''))) return true;
  const mm = (msg && msg.message) || {};
  if (mm.buttonsResponseMessage || mm.listResponseMessage || mm.templateButtonReplyMessage) return true;
  // pesan dari device bukan-SMS yang mengaku fromMe palsu tidak ditangani di sini
  return false;
}

/**
 * @returns {{blocked:boolean}}
 */
async function praProses(sock, msg, m, g, settings, ownerMode) {
  /* 1) AUTO-READ — centang biru (dua nama flag: autoread & autoRead) */
  if (settings && (settings.autoread || settings.autoRead)) {
    try { await sock.readMessages([msg.key]); } catch (_) {}
  }

  /* 2) AUTO-TYPING */
  if (settings && settings.autotyping) {
    try {
      await sock.sendPresenceUpdate('composing', m.chat);
      const t = setTimeout(() => {
        try { sock.sendPresenceUpdate('paused', m.chat).catch(() => {}); } catch (_) {}
      }, 4000);
      if (t.unref) t.unref();
    } catch (_) {}
  }

  /* 3) ANTI-BOT */
  if (m.isGroup && g && g.antibot && !ownerMode) {
    if (terdeteksiBot(msg, m)) {
      const siapa = `@${String(m.sender).split('@')[0]}`;
      try {
        await sock.sendMessage(m.chat, { delete: m.key }).catch(() => {});
        if (g.antibotKick) {
          await sock.groupParticipantsUpdate(m.chat, [m.sender], 'remove').catch(() => {});
          await sock.sendMessage(m.chat, {
            text: `🤖 *ANTI-BOT* — ${siapa} (${m.pushName || 'bot'}) ditendang karena terdeteksi bot lain.`,
            mentions: [m.sender]
          }).catch(() => {});
        } else {
          await sock.sendMessage(m.chat, {
            text: `🤖 *ANTI-BOT* — pesan dari ${siapa} (${m.pushName || 'bot'}) dihapus.`,
            mentions: [m.sender]
          }).catch(() => {});
        }
      } catch (_) {}
      return { blocked: true };
    }
  }
  return { blocked: false };
}

module.exports = { praProses, terdeteksiBot };
