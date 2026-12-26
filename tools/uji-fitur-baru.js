'use strict';
/* ============================================================================
 * UJI FITUR BARU — memastikan perintah di commands/wa-lengkap.js benar-benar
 * mengirim pesan library yang tepat (diperiksa dari protobuf hasil generate).
 * Jalankan: node tools/uji-fitur-baru.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
const L = require('@whiskeysockets/baileys');
const registry = require('../commands');
const cfg = require('../config');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

const unggah = async () => ({ mediaUrl: 'https://mmg.whatsapp.net/x', directPath: '/x' });

function buatKonteks(arg = '', extra = {}) {
  const kirim = [];
  const keluar = [];
  const keyBalasan = { remoteJid: '628111@s.whatsapp.net', fromMe: true, id: 'QUOTED1' };
  const sock = {
    user: { id: '6280000:1@s.whatsapp.net' },
    async sendMessage(jid, isi) { kirim.push(isi); return { key: { id: 'K' + kirim.length } }; },
    async groupInviteCode() { return 'KODE123'; },
    async groupMetadata() { return { subject: 'Grup Uji' }; },
  };
  const m = {
    chat: '628111@s.whatsapp.net', sender: '628222@s.whatsapp.net', pushName: 'Uji',
    isGroup: true, args: String(arg).split(' ').filter(Boolean), arg, text: arg,
    quoted: { key: keyBalasan }, raw: { key: { id: 'X' } },
    reply: async (t) => { keluar.push(String(t)); return { key: { id: 'r' } }; },
    react: async () => {}, download: async () => null,
    ...extra,
  };
  return { sock, m, kirim, keluar };
}

async function proto(isi) {
  const p = await L.generateWAMessage('628111@s.whatsapp.net', isi, { userJid: '6280000:1@s.whatsapp.net', upload: unggah, getCallLink: async () => 'TOKEN' });
  return L.normalizeMessageContent(p.message) || p.message;
}

async function coba(nama, arg, periksa, extra) {
  const { sock, m, kirim, keluar } = buatKonteks(arg, extra);
  const cmd = registry.get(nama);
  let galat = null;
  try {
    await cmd.run({ sock, m, args: m.args, arg: m.arg, text: m.text, registry, cfg });
  } catch (e) { galat = e; }
  let p = null;
  if (kirim.length) { try { p = await proto(kirim[0]); } catch (_) {} }
  const hasil = periksa({ p, kirim, keluar, galat });
  cek(nama + (arg ? ' ' + arg : ''), hasil.ok, hasil.ket || '');
}

(async () => {
  await coba('edit', 'teks baru', ({ p }) => ({ ok: !!p?.protocolMessage?.editedMessage, ket: p?.protocolMessage ? 'MESSAGE_EDIT' : 'tanpa protocolMessage' }));
  await coba('sematkan', '24j', ({ p }) => ({ ok: !!p?.pinInChatMessage, ket: p?.pinInChatMessage ? String(p.messageContextInfo?.messageAddOnDurationInSecs) + ' detik' : '-' }));
  await coba('keep', '', ({ p }) => ({ ok: !!p?.keepInChatMessage, ket: p?.keepInChatMessage ? 'keepType ' + p.keepInChatMessage.keepType : '-' }));
  await coba('hilang', '7h', ({ p }) => ({ ok: !!p?.protocolMessage?.ephemeralExpiration, ket: p?.protocolMessage?.ephemeralExpiration + ' detik' }));
  await coba('lokasi', '0.5071 101.4478 Pekanbaru', ({ p }) => ({ ok: !!p?.locationMessage, ket: p?.locationMessage ? p.locationMessage.name : '-' }));
  await coba('simpankontak', '6281234567890 Budi', ({ p }) => ({ ok: !!p?.contactMessage || !!p?.contactsArrayMessage, ket: p?.contactMessage ? 'vCard' : '-' }));
  await coba('undanggrup', '', ({ p }) => ({ ok: !!p?.groupInviteMessage, ket: p?.groupInviteMessage ? p.groupInviteMessage.groupName : '-' }));
  await coba('pratinjau', 'https://example.com Judul', ({ p }) => ({ ok: !!p?.extendedTextMessage?.matchedText, ket: p?.extendedTextMessage?.title || '-' }));
  await coba('tanyanomor', '', ({ p }) => ({ ok: !!p?.requestPhoneNumberMessage, ket: 'requestPhoneNumber' }));
  await coba('baginomor', '', ({ p }) => ({ ok: p?.protocolMessage?.type === L.proto.Message.ProtocolMessage.Type.SHARE_PHONE_NUMBER, ket: 'SHARE_PHONE_NUMBER' }));
  await coba('eventwa', 'Mabar | 2026-12-31 20:00 | 2026-12-31 22:00', ({ p }) => ({ ok: !!p?.eventMessage, ket: p?.eventMessage ? p.eventMessage.name + ' @' + p.eventMessage.startTime : '-' }));
  /* poll foto: gambar dikirim terpisah oleh sendMessage (media_poll), jadi
     yang diperiksa di sini adalah isi pilihan yang membawa gambar. */
  await coba('pollfoto', 'Warna | Merah | Biru', ({ kirim }) => {
    const nilai = kirim[0]?.poll?.values || [];
    const bergambar = nilai.filter((v) => v && v.image).length;
    return { ok: nilai.length === 2 && bergambar === 2, ket: `${nilai.length} pilihan, ${bergambar} bergambar` };
  });

  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
