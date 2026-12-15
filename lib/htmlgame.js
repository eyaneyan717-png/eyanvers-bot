/* ============ EYANVERS — Transport HTML di dalam bubble chat ============
   Mengirim HTML (CSS + JavaScript inline) sebagai kartu "AI Rich Response"
   sehingga game tampil sebagai WebView di dalam chat WhatsApp — dimainkan
   langsung, tanpa mengunduh file.

   Struktur payload (mengikuti bot referensi GamesWhats / wa-games-kit):
     botForwardedMessage
       └─ richResponseMessage
            ├─ messageType: 1            (STANDARD)
            └─ unifiedResponse.data      = Base64(JSON GenAIUnifiedResponse)
                 └─ sections[0].view_model.primitive
                      └─ GenAIaeacdsnwHtmlPrimitive.payload = HTML

   Catatan jujur: primitive ini internal WhatsApp (tidak didokumentasikan) dan
   bisa berhenti dirender setelah WhatsApp diperbarui. Karena itu setiap
   pemanggilan WAJIB punya cadangan: kalau relay gagal, kirim dokumen .html.
========================================================== */
'use strict';

const crypto = require('crypto');
const PRIMITIF = 'GenAIaeacdsnwHtmlPrimitive';

/* Kartu rich response dikirim dengan isForwarded + forwardOrigin, jadi WhatsApp
   memberi label "Diteruskan" di atasnya. Itu perilaku normal, bukan tanda pesan
   orang lain. Teks ini dipakai di pesan/caption supaya pengguna tidak bingung. */
const CATATAN_DITERUSKAN = 'ℹ️ Kartu game tampil sebagai pesan *Diteruskan* karena dikirim lewat jalur bot — bukan diteruskan dari orang lain.';

function acakId() {
  try { return crypto.randomUUID(); } catch (_) {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
    });
  }
}

/** Susun objek GenAIUnifiedResponse (belum di-base64). */
function susunUnified(html, { title = '', sumber = [] } = {}) {
  const sections = [];
  const sumberAman = Array.isArray(sumber) ? sumber.filter(x => typeof x === 'string') : [];
  if (title) {
    sections.push({
      __typename: 'GenAIUnifiedResponseSection',
      view_model: {
        __typename: 'GenAISingleLayoutViewModel',
        primitive: {
          __typename: 'GenAITextPrimitive',
          text: String(title)
        }
      }
    });
  }
  sections.push({
    __typename: 'GenAIUnifiedResponseSection',
    view_model: {
      __typename: 'GenAISingleLayoutViewModel',
      primitive: {
        __typename: PRIMITIF,
        trusted_sources: sumberAman,
        payload: String(html)
      }
    }
  });
  return {
    __typename: 'GenAIUnifiedResponse',
    response_id: acakId(),
    sections
  };
}

/** Konten pesan siap relay: { botForwardedMessage: { message: { richResponseMessage } } } */
function buatKonten(html, opsi = {}) {
  const unified = susunUnified(html, opsi);
  const data = Buffer.from(JSON.stringify(unified), 'utf8').toString('base64');
  return {
    messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
    botForwardedMessage: {
      message: {
        richResponseMessage: {
          messageType: 1,
          unifiedResponse: { data },
          contextInfo: { isForwarded: true, forwardOrigin: 4 }
        }
      }
    }
  };
}

/** true kalau socket masih punya jalur relay (dipakai untuk memutuskan fallback). */
function bisaInline(sock) {
  return !!(sock && typeof sock.relayMessage === 'function');
}

/**
 * Kirim HTML agar dimainkan di dalam chat.
 * @returns {Promise<{ok:boolean, key?:object, error?:string, cara:string}>}
 */
async function kirimHtmlDiChat(sock, jid, html, opsi = {}) {
  if (!html || typeof html !== 'string') {
    return { ok: false, error: 'HTML kosong', cara: 'tidak-ada' };
  }
  if (!bisaInline(sock)) {
    return { ok: false, error: 'relayMessage tidak tersedia', cara: 'tidak-ada' };
  }
  try {
    const { generateWAMessageFromContent } = require('@whiskeysockets/baileys');
    const konten = buatKonten(html, opsi);
    const msg = await generateWAMessageFromContent(jid, konten, { userJid: sock.user && sock.user.id });
    await sock.relayMessage(jid, msg.message, { messageId: msg.key.id });
    return { ok: true, key: msg.key, cara: 'inline', catatan: CATATAN_DITERUSKAN };
  } catch (e) {
    return { ok: false, error: e && e.message ? e.message : String(e), cara: 'gagal' };
  }
}

/** Cadangan: kirim sebagai dokumen .html yang bisa dibuka di browser. */
async function kirimDokumen(sock, jid, html, opsi = {}) {
  const nama = opsi.namaFile || 'Eyanvers-Arcade.html';
  return sock.sendMessage(jid, {
    document: Buffer.isBuffer(html) ? html : Buffer.from(String(html), 'utf8'),
    mimetype: 'text/html',
    fileName: nama,
    caption: opsi.caption || ('🕹️ File game HTML. Buka di browser untuk memainkan.\n\n' + CATATAN_DITERUSKAN)
  }, opsi.quoted ? { quoted: opsi.quoted } : undefined);
}

/**
 * Jalur utama: coba inline, lalu dokumen.
 * @returns {Promise<{cara:'inline'|'dokumen'|'gagal', error?:string}>}
 */
async function kirimGame(sock, jid, html, opsi = {}) {
  const inline = await kirimHtmlDiChat(sock, jid, html, opsi);
  if (inline.ok) return { cara: 'inline', key: inline.key };
  try {
    await kirimDokumen(sock, jid, html, opsi);
    return { cara: 'dokumen', error: inline.error };
  } catch (e) {
    return { cara: 'gagal', error: (inline.error ? inline.error + ' | ' : '') + (e && e.message ? e.message : String(e)) };
  }
}

module.exports = { PRIMITIF, CATATAN_DITERUSKAN, susunUnified, buatKonten, bisaInline, kirimHtmlDiChat, kirimDokumen, kirimGame };
