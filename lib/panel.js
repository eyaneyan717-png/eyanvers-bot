'use strict';
/* ================= PANEL GAME INTERAKTIF (Tombol Tap ala Bot WA) =================
 * Kirim panel game + tombol quick_reply / menu single_select yang bisa DI-TAP
 * langsung di chat WA (tanpa web). Panel lama bisa di-EDIT (live update).
 * Urutan pengiriman: interactiveMessage (nativeFlow) -> tombol legacy -> teks biasa.
 */
const { generateWAMessageFromContent } = require('@whiskeysockets/baileys');

/** tombol quick reply: [{ id, text }] */
function quickButtons(buttons) {
  return buttons.map(b => ({
    name: 'quick_reply',
    buttonParamsJson: JSON.stringify({ display_text: b.text, id: b.id })
  }));
}

/** menu single select: { title, rows: [{ id, title, description, header }] } */
function selectButton(menu) {
  // WA membatasi ~10 baris per section — potong otomatis jadi beberapa section
  const chunks = [];
  for (let i = 0; i < menu.rows.length; i += 10) chunks.push(menu.rows.slice(i, i + 10));
  return {
    name: 'single_select',
    buttonParamsJson: JSON.stringify({
      title: menu.title,
      sections: chunks.map((rows, ci) => ({
        title: chunks.length > 1 ? `${menu.sectionTitle || 'Pilih salah satu'} (${ci + 1})` : (menu.sectionTitle || 'Pilih salah satu'),
        rows: rows.map(r => ({
          header: r.header || r.title,
          title: r.title,
          description: r.description || '',
          id: r.id
        }))
      }))
    })
  };
}

/**
 * Kirim pesan interaktif (tombol tap).
 * @param buttons campuran {quick:[{id,text}], select:{title,rows}}
 */
async function sendInteractive(sock, jid, { text, footer = '', title = '', buttons = [] }, quoted = null) {
  const nativeButtons = [];
  for (const b of buttons) {
    if (b.type === 'select') nativeButtons.push(selectButton(b));
    else nativeButtons.push({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: b.text, id: b.id }) });
  }

  // 1) interactiveMessage nativeFlow
  try {
    const content = {
      interactiveMessage: {
        header: { title: title || '🌸 EYANVERS', hasMediaAttachment: false },
        body: { text },
        footer: { text: footer || 'EYANVERS • Game Interaktif' },
        nativeFlowMessage: { buttons: nativeButtons }
      }
    };
    const msg = await generateWAMessageFromContent(jid, content, { userJid: sock.user?.id });
    await sock.relayMessage(jid, msg.message, { messageId: msg.key.id });
    return msg.key;
  } catch (e) { /* lanjut fallback */ }

  // 2) tombol legacy
  try {
    const legacy = buttons.filter(b => b.type !== 'select').slice(0, 3).map(b => ({
      buttonId: b.id, buttonText: { displayText: b.text }, type: 1
    }));
    if (legacy.length) {
      return await sock.sendMessage(jid, {
        text, footer, title: title || '🌸 EYANVERS',
        buttons: legacy, headerType: 1
      }, { quoted: quoted || undefined });
    }
  } catch (e) { /* lanjut fallback */ }

  // 3) fallback teks
  const lines = buttons.map((b, i) => {
    if (b.type === 'select') return `📋 *${b.title}* — balas: *${b.rows[0]?.id?.split(' ')[0] || 'menu'}*`;
    return `${i + 1}. *${b.text}* → \`${b.id}\``;
  }).join('\n');
  return sock.sendMessage(jid, { text: text + '\n\n🎛️ *AKSI:*\n' + lines }, { quoted: quoted || undefined });
}

/** Panel game utama — pesan teks yang bisa di-EDIT (live update) */
async function sendPanel(sock, jid, text, quoted = null) {
  const msg = await sock.sendMessage(jid, { text }, { quoted: quoted || undefined });
  return msg.key;
}

/** Edit panel yang sudah ada */
async function editPanel(sock, key, text) {
  try {
    await sock.sendMessage(key.remoteJid, { text, edit: key });
    return true;
  } catch (e) {
    return false;
  }
}

/** tombol default panel game */
const BTN = {
  refresh: { id: '.panel refresh', text: '🔄 Refresh' },
  stop: { id: '.stopgame', text: '🏳️ Berhenti' }
};

module.exports = { sendInteractive, sendPanel, editPanel, quickButtons, selectButton, BTN };
