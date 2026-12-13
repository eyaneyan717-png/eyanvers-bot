'use strict';
/* ================= MODERASI GRUP =================
 * - Anti Stiker Desah (hapus stiker terlarang: hash blocklist + kata kunci + mode strict)
 * - Anti-Delete (pesan yang dihapus dikirim ulang)
 * - Anti View-Once (media sekali lihat diteruskan)
 */
const crypto = require('crypto');
const db = require('./database');

/* ---------- ANTI STIKER DESAH ---------- */
const DESAH_KEYWORDS = [
  'desah', 'desahan', 'ahh', 'aahh', 'ouh', 'sange', 'bokep', 'nsfw', 'hentai',
  'dewasa18', '18+', 's3x', 'sex', 'memek', 'kontol', 'jilmek', 'pepek'
];

function stickerHash(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 32);
}

/**
 * Cek stiker: return {block, reason}
 */
function checkSticker(buf) {
  // 1) hash blocklist
  const hash = stickerHash(buf);
  const list = db.settings().stickerBlock || [];
  if (list.includes(hash)) return { block: true, reason: 'hash blocklist', hash };

  /* 2) scan kata kunci di METADATA teks stiker.
     BUG YANG DIPERBAIKI: dulu seluruh buffer webp diubah ke string lalu dicari
     kata kunci pendek seperti "ahh", "sex", "18+". Byte piksel acak hampir pasti
     memuat rangkaian itu -> stiker biasa (mis. meme lucu) ikut terhapus.
     Sekarang hanya potongan ASCII yang benar-benar berupa kata (± panjang >=3,
     diapit non-huruf) yang diperiksa, jadi tidak lagi menebak dari byte gambar. */
  const teks = buf.toString('latin1');
  const potongan = teks.match(/[\x20-\x7E]{4,}/g) || [];
  const kata = potongan.join(' ').toLowerCase();
  for (const kw of DESAH_KEYWORDS) {
    // pencocokan utuh-kata, bukan substring di dalam deret byte
    const pola = new RegExp('(^|[^a-z0-9])' + kw.replace(/[+]/g, '\\+') + '([^a-z0-9]|$)', 'i');
    if (pola.test(kata)) return { block: true, reason: `kata kunci "${kw}"`, hash };
  }
  return { block: false, hash };
}

function blockSticker(buf, by) {
  const s = db.settings();
  s.stickerBlock = s.stickerBlock || [];
  const hash = stickerHash(buf);
  if (!s.stickerBlock.includes(hash)) {
    s.stickerBlock.push(hash);
    db.saveNow();
  }
  return hash;
}

function unblockSticker(hash) {
  const s = db.settings();
  s.stickerBlock = (s.stickerBlock || []).filter(h => h !== hash);
  db.saveNow();
}

function listBlocked() {
  return db.settings().stickerBlock || [];
}

/* ---------- ANTI-DELETE ---------- */
const msgStore = new Map(); // chat -> Map(id -> info)

function saveMessage(m) {
  try {
    if (!msgStore.has(m.chat)) msgStore.set(m.chat, new Map());
    const store = msgStore.get(m.chat);
    store.set(m.id, {
      sender: m.sender,
      pushName: m.pushName,
      text: m.text || '',
      type: m.type,
      mimetype: m.mimetype,
      at: Date.now()
    });
    // simpan maks 300 pesan per chat
    if (store.size > 300) {
      const first = store.keys().next().value;
      store.delete(first);
    }
  } catch (_) {}
}

function getDeleted(chat, id) {
  return msgStore.get(chat)?.get(id) || null;
}

/** deteksi pesan revoke dari protocolMessage */
function parseRevoke(msg) {
  const proto = msg.message?.protocolMessage;
  if (!proto) return null;
  // type 0 = REVOKE
  if (proto.type === 0 || proto.type === 'REVOKE') {
    return {
      chat: msg.key.remoteJid,
      id: proto.key?.id,
      deleter: msg.key.participant || msg.key.remoteJid
    };
  }
  return null;
}

/** deteksi EDIT pesan (protocolMessage type 14 = MESSAGE_EDIT) */
function parseEdit(msg) {
  const proto = msg.message?.protocolMessage;
  if (!proto) return null;
  const isEdit = proto.type === 14 || proto.type === 'MESSAGE_EDIT' || proto.editedMessage;
  if (!isEdit || !proto.editedMessage) return null;
  const ed = proto.editedMessage;
  const newText = ed.conversation || ed.extendedTextMessage?.text || ed.imageMessage?.caption ||
    ed.videoMessage?.caption || '';
  return {
    chat: msg.key.remoteJid,
    id: proto.key?.id,
    newText,
    editor: String(msg.key.participant || msg.key.remoteJid || '').split(':')[0]
  };
}

/* ---------- ANTI VIEW-ONCE ---------- */
function unwrapViewOnce(message) {
  const vo = message.viewOnceMessage?.message || message.viewOnceMessageV2?.message ||
    message.viewOnceMessageV2Extension?.message;
  return vo || null;
}

module.exports = {
  stickerHash, checkSticker, blockSticker, unblockSticker, listBlocked,
  saveMessage, getDeleted, parseRevoke, parseEdit, unwrapViewOnce, DESAH_KEYWORDS
};
