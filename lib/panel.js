'use strict';
/* ================= PANEL GAME INTERAKTIF (Tombol Tap ala Bot WA) =================
 * Kirim panel game + tombol quick_reply / menu single_select yang bisa DI-TAP
 * langsung di chat WA (tanpa web). Panel lama bisa di-EDIT (live update).
 * Urutan pengiriman: interactiveMessage (nativeFlow) -> tombol legacy -> teks biasa.
 */
const { generateWAMessageFromContent } = require('@whiskeysockets/baileys');

/* ============ JALUR ANGKA + INLINE (anti blokir tombol WA) ============
 * WhatsApp hanya merender tombol nativeFlow untuk akun resmi. Untuk akun
 * unofficial, tombol tidak muncul / tidak bereaksi. Solusi PASTI jalan:
 *   1) daftar bernomor di badan pesan (user balas angka 1-9)
 *   2) teks inline ​<id​> seperti /panel refresh — WA membuatnya "tap-able"
 * Keduanya didengar langsung oleh handler pesan (tanpa prefix).
 */
const angkaEmoji = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

/** Ambil maks 9 tombol quick (buang select — user diajak balas angka kategori di teks) */
const angkaButtons = (buttons) => buttons.filter(b => b.type !== 'select').slice(0, 9);

/** Pengaman teks HTML-wa: < dan > -> kurung siku agar tag palsu hilang */
const escAman = s2 => String(s2).replace(/</g, '‹').replace(/>/g, '›');

/** Baris daftar nomor + teks inline untuk SEMUA tombol (select ikut jadi baris) */
function tampilkanAngka(buttons) {
  const quick = angkaButtons(buttons);
  const baris = [];
  quick.forEach((b, i) => {
    const inline = b.inline === false ? '' : ` ‪‹${String(b.id).replace(/^([.,!#/]) /, '$1')}‬›`;
    baris.push(`${angkaEmoji[i]} ${b.text}${inline}`);
  });
  const select = buttons.find(b => b.type === 'select');
  return { quick, teks: baris.join('\n'), select };
}

/** Nomor -> id tombol (1..9) */
function idDariAngka(buttons, angka) {
  const quick = angkaButtons(buttons);
  const i = parseInt(angka, 10) - 1;
  if (!quick[i]) return null;
  return typeof quick[i].id === 'function' ? null : quick[i].id;
}

/** Bungkus teks mode angka (dipakai oleh drawMenu) */
function bodyAngka(teksMenu, buttons) {
  const { teks } = tampilkanAngka(buttons);
  if (!teks) return teksMenu;
  return teksMenu +
    '\n\n┏━〔 🎛️ *AKSI CEPAT* 〕━⊷\n' +
    '┃ _Balas angkanya langsung di chat_ 👇\n┃\n' +
    teks.split('\n').map(l => `┃  ${l}`).join('\n') +
    '\n┗━━━━━━━━━━━━━━━━━━━⊷';
}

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

  // Selalu sertakan daftar perintah sebagai teks di badan pesan: bila tombol tidak tampil
  // di HP pengguna (relayMessage tidak error walau WA tidak merender tombol), menu tetap bisa dipakai.
  const quick = buttons.filter(b => b.type !== 'select');
  // Blok bernomor dibuat oleh pemanggil (drawMenu/blokNomor). Di sini cukup satu blok resmi:
  const hint = quick.length ? '\n\n' + quick.map((b, i) => `${angkaEmoji[i]} ${b.text}`).join('\n') : '';

  // 1) interactiveMessage nativeFlow (dibungkus viewOnce + node biz agar dirender WhatsApp)
  try {
    const content = {
      viewOnceMessage: {
        message: {
          messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          interactiveMessage: {
            header: { title: title || '🌸 EYANVERS', hasMediaAttachment: false },
            body: { text: text + (hint || '') + (buttons.length ? '\n\n' + tampilkanAngka(buttons).teks : '') },
            footer: { text: footer || 'EYANVERS • Game Interaktif' },
            nativeFlowMessage: { buttons: nativeButtons }
          }
        }
      }
    };
    const msg = await generateWAMessageFromContent(jid, content, { userJid: sock.user?.id });
    await sock.relayMessage(jid, msg.message, {
      messageId: msg.key.id,
      additionalNodes: [{
        tag: 'biz', attrs: {},
        content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' },
          content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }]
      }]
    });
    return msg.key;
  } catch (e) { console.error('[PANEL] interactive gagal:', e.message); }

  // 2) tombol legacy
  try {
    const legacy = buttons.filter(b => b.type !== 'select').slice(0, 3).map(b => ({
      buttonId: b.id, buttonText: { displayText: b.text }, type: 1
    }));
    if (legacy.length) {
      return await sock.sendMessage(jid, {
        text: text + hint, footer, title: title || '🌸 EYANVERS',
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

module.exports = { sendInteractive, sendPanel, editPanel, quickButtons, selectButton, BTN, tampilkanAngka, idDariAngka, bodyAngka, angkaEmoji, escAman };
