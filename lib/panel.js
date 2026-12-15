'use strict';
const { bersihkanLid } = require('./utils');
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
    // terima `text` maupun `title` (lihat catatan di kirimTombolAsli)
    buttonParamsJson: JSON.stringify({ display_text: String(b.text != null ? b.text : (b.title != null ? b.title : '')), id: b.id })
  }));
}

/** menu single select: { title, rows: [{ id, title, description, header }] } */
function selectButton(menu) {
  // WA membatasi ~10 baris per section — potong otomatis jadi beberapa section
  const chunks = [];
  const SIZE = 20; // WA modern menerima lebih dari 10; smax 30 rows per pesan tetap dijaga pemanggil
  for (let i = 0; i < menu.rows.length; i += SIZE) chunks.push(menu.rows.slice(i, i + SIZE));
  return {
    name: 'single_select',
    buttonParamsJson: JSON.stringify({
      title: menu.title,
      sections: chunks.map((rows, ci) => ({
        title: chunks.length > 1 ? `${menu.sectionTitle || 'Pilih salah satu'} (${ci + 1})` : (menu.sectionTitle || 'Pilih salah satu'),
        /* FIX DUPLIKAT DI PANEL "BUKA MENU" (dari screenshot user):
           dulu `header` diisi SAMA PERSIS dengan `title`, dan WhatsApp
           merender DUA baris (header + title) -> setiap kategori tampil dua
           kali ("1. 🏠 MENU UTAMA (38)" dua kali).
           Sekarang header DIKOSONGKAN supaya hanya title yang tampil. */
        rows: rows.map(r => ({
          header: '',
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
/* =========================================================================
 * JEMBATAN POLL (REQ-80) — kenapa ini ada:
 *   Tombol nativeFlow TIDAK bisa diklik di WhatsApp unofficial (tidak ada
 *   handler tapnya). Dulu fungsi ini mengirim nativeFlow DULU, sehingga 192
 *   perintah yang memanggil sendInteractive() menampilkan tombol MATI.
 *
 *   Sekarang: semua tombol/section/rows diubah menjadi POLL (selalu tampil
 *   & votenya dibaca bot -> perintah dijalankan). nativeFlow hanya dipakai
 *   bila POLL gagal total.
 * ========================================================================= */
function kumpulkanOpsi(buttons) {
  const opsi = [];
  for (const b of buttons) {
    if (b.type === 'select') {
      // section/rows -> gabung jadi opsi poll (maks 12)
      for (const row of (b.rows || [])) {
        const id = typeof row.id === 'function' ? null : row.id;
        if (!id) continue;
        const label = String(row.title || row.header || (row.description || '')).replace(/^[./!]/, '');
        opsi.push({ label: label.slice(0, 60), id: String(id), ket: b.title ? String(b.title).slice(0, 12) : '' });
      }
    } else if (typeof b.id === 'string' && b.id.trim() && b.id.indexOf(' ') === -1) {
      opsi.push({ label: String(b.text || '').replace(/^[.\/!]/, '').slice(0, 60), id: b.id.trim(), ket: '' });
    }
  }
  // buang duplikat id, batasi 12 (batas poll WhatsApp)
  const unik = [];
  const seen = new Set();
  for (const o of opsi) { if (!seen.has(o.id)) { seen.add(o.id); unik.push(o); } }
  return unik.slice(0, 12);
}

async function kirimSebagaiPoll(sock, jid, { text, buttons = [] }, quoted) {
  try {
    const pt = require('./poll-tombol');
    const opsi = kumpulkanOpsi(buttons);
    /* PERBAIKAN REQ-84: dulu di sini `return null` -> perintah yang cuma punya
       TEKS (tanpa tombol yang bisa jadi poll) tidak mengirim apa pun, dan
       pemanggil `return panel.sendInteractive(...)` berhenti tanpa balasan.
       Sekarang teks tetap dikirim. */
    if (!opsi.length) {
      if (text && String(text).trim()) {
        const msg = await sock.sendMessage(jid, { text: bersihkanLid(String(text)) }, { quoted: quoted || undefined });
        return msg && msg.key ? { poll: false, key: msg.key, teks: true } : null;
      }
      return null;
    }
    // judul poll = baris pertama teks (dipotong) supaya konteks tetap terbaca
    const judul = String(text || 'Pilih').split('\n').filter(Boolean)[0].replace(/[*_~]/g, '').slice(0, 200) || 'Pilih';
    const id = await pt.kirimTombol(sock, jid, { judul, opsi, quoted });
    return id ? { poll: true, id } : null;
  } catch (_) { return null; }
}

async function sendInteractive(sock, jid, { text, footer = '', title = '', buttons = [], tanpaPoll = false }, quoted = null) {
  /* ===== DIUBAH ATAS PERMINTAAN: TOMBOL INTERAKTIF, BUKAN POLL =====
     Sebelumnya fungsi ini SELALU mencoba poll lebih dulu dan langsung return
     bila berhasil -> tombol nativeFlow tidak pernah sempat dikirim, dan user
     hanya melihat poll memanjang. Sekarang urutannya dibalik:
       1) tombol interaktif nativeFlow (quick_reply / single_select)
       2) tombol legacy
       3) poll  (cadangan terakhir bila tombol benar-benar gagal)
       4) teks biasa
     Poll TIDAK dihapus total karena ia satu-satunya bentuk yang bisa diklik
     pada sebagian perangkat; ia hanya turun prioritas. */
  let nativeButtons = [];
  for (const b of buttons) {
    if (b.type === 'select') nativeButtons.push(selectButton(b));
    else nativeButtons.push({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: b.text, id: b.id }) });
  }
  /* WhatsApp hanya punya SATU slot single_select per pesan. Bila ada >1 select,
     gabungkan seluruh barisnya ke select pertama (id unik, judul per grup dipertahankan).
     Sebelumnya select kedua DIBUANG diam-diam -> tombol Populer/Langganan tak pernah tampil. */
  const selects = nativeButtons.filter(b => b.name === 'single_select');
  if (selects.length > 1) {
    const gabung = [];
    for (const b of buttons.filter(x => x.type === 'select')) {
      /* header TIDAK diisi title — kalau diisi, WA render header+title =
         kategori tampil dobel (bug dari screenshot user). */
      for (const row of (b.rows || [])) gabung.push({ ...row, header: '' });
    }
    const pertama = selects[0];
    const params = JSON.parse(pertama.buttonParamsJson);
    const judul = buttons.find(x => x.type === 'select')?.title || params.title;
    nativeButtons = [
      selectButton({ title: judul, sectionTitle: 'Pilih menu', rows: gabung }),
      ...nativeButtons.filter(b => b.name !== 'single_select')
    ];
  }

  // PENTING: blok bernomor TIDAK ditambahkan di sini.
  // Pemanggil (menu.js) sudah menyusun blok lengkap lewat blokNomor()/tampilkanAngka().
  // Menambahkannya lagi membuat nomor DOBEL & angka tidak cocok dengan daftar kategori.
  const hint = '';

  // 1) interactiveMessage nativeFlow (dibungkus viewOnce + node biz agar dirender WhatsApp)
  try {
    const content = {
      viewOnceMessage: {
        message: {
          messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          interactiveMessage: {
            // header HANYA nama bot — judul panjang bikin dobel dengan teks body
            header: { title: '🌸 ' + (process.env.BOT_NAME || 'EYANVERS'), hasMediaAttachment: false },
            // TIDAK menambahkan daftar bernomor otomatis: pemanggil (menu.js) sudah
            // memakai blokNomor()/simpanTingkat() yang angkanya SAMA dengan kartu gambar.
            // Dulu di sini ditambahkan daftar tombol quick (SEWA/OWNER) sehingga
            // angka 1 = SEWA padahal di kartu 1 = MENU UTAMA (bug dilaporkan user).
            body: { text: (text || '') + (hint || '') },
            footer: { text: footer || ((process.env.BOT_NAME || 'EYANVERS') + ' • ' + (process.env.EDITION || 'Desember 2026')) },
            nativeFlowMessage: { buttons: nativeButtons }
          }
        }
      }
    };
    const msg = await generateWAMessageFromContent(jid, content, { userJid: sock.user?.id });
    if (typeof sock.relayMessage !== 'function') throw new Error('relayMessage tidak tersedia');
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
      const hasilLegacy = await sock.sendMessage(jid, {
        text: text + hint, footer, title: title || '🌸 EYANVERS',
        buttons: legacy, headerType: 1
      }, { quoted: quoted || undefined });
      // hanya anggap sukses kalau server benar-benar mengembalikan pesan
      if (hasilLegacy && (hasilLegacy.key || hasilLegacy.id)) return hasilLegacy;
    }
  } catch (e) { /* lanjut fallback teks */ }

  // 3) CADANGAN: poll (dulu jalur utama). Hanya dipakai kalau tombol gagal
  //    DAN pemanggil tidak melarang poll (tanpaPoll).
  if (!tanpaPoll) {
    try {
      const pollHasil = await kirimSebagaiPoll(sock, jid, { text, buttons }, quoted);
      if (pollHasil) return pollHasil;
    } catch (_) {}
  }

  // 4) fallback teks
  //    PERBAIKAN JUDUL DOBEL: dulu baris ini menulis ulang judul tombol
  //    ("📋 📋 GAME CENTER") + emoji ganda, sehingga judul kategori muncul lagi.
  //    Sekarang tanpa judul, tanpa emoji ganda.
  //    Judul tombol TIDAK ditulis ulang sama sekali (itu sumber judul dobel).
  const punyaSelect = buttons.some(b => b.type === 'select');
  const lines = buttons.filter(b => b.type !== 'select').map((b, i) => `${i + 1}. *${b.text}* → \`${b.id}\``).join('\n');
  const petunjuk = punyaSelect ? 'Ketik *' + (globalThis.__EY_PREFIX__ || '.') + 'menulist* untuk semua perintah, atau balas nomornya 👇' : '';
  const ekor = [petunjuk, lines].filter(Boolean).join('\n');
  const isiTeks = ekor ? text + '\n\n' + ekor : text;
  if (!isiTeks || !String(isiTeks).trim()) return null;   // jangan kirim pesan kosong
  return sock.sendMessage(jid, { text: bersihkanLid(String(isiTeks)) }, { quoted: quoted || undefined });
}

/** Panel game utama — pesan teks yang bisa di-EDIT (live update) */
async function sendPanel(sock, jid, text, quoted = null) {
  const msg = await sock.sendMessage(jid, { text: bersihkanLid(String(text)) }, { quoted: quoted || undefined });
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

/**
 * Panel STATUS pendek ala RIXX: balon kecil di atas kartu menu.
 *   Anda • Status
 *   ⌂ 653 item
 *   ⚙ Name EYANVERS BOT
 *   ⏱ Runtime 3 menit, 51 detik
 */
async function sendMessageStatus(sock, m, { nama, item, uptime } = {}) {
  const teks = '📊 *' + (nama || 'BOT') + '*\n' +
    '◇ *' + (item || 0) + '* item\n' +
    '⚙ Name ' + (nama || 'BOT') + '\n' +
    '⏱ Runtime ' + (uptime || '-');
  try {
    await sock.sendMessage(m.chat, { text: bersihkanLid(teks) }, { quoted: m.raw });
    return true;
  } catch (_) { return false; }
}

module.exports = { kumpulkanOpsi, kirimSebagaiPoll, sendInteractive, sendPanel, editPanel, quickButtons, selectButton, BTN, tampilkanAngka, idDariAngka, bodyAngka, angkaEmoji, escAman, sendMessageStatus };

/* =====================================================================
 * kirimTombolAsli() — MEMAKSA pesan tombol nativeFlow (TIDAK diubah jadi poll)
 *
 * Kenapa perlu: sendInteractive() di atas SELALU mencoba poll lebih dulu
 * (kumpulkanOpsi -> kirimSebagaiPoll). Jadi tombol asli tidak pernah sempat
 * dikirim untuk menu. User minta tombolnya yang muncul, bukan poll saja.
 *
 * Dipakai sebagai pesan KEDUA sesudah poll: user punya dua cara membuka menu
 * (tap poll ATAU tap tombol), dan tap tombol kini benar-benar diproses karena
 * index.js sudah punya handler single_select / listResponse / templateButtonReply.
 * ===================================================================== */
async function kirimTombolAsli(sock, jid, { text, footer = '', title = '', buttons = [] }, quoted = null) {
  let nativeButtons = [];
  for (const b of buttons) {
    /* ==================================================================
     * TOMBOL URL (cta_url) — untuk LINK SALURAN.
     * Sebelumnya tidak ada jenis tombol ini, jadi link saluran hanya bisa
     * ditulis sebagai teks di dalam pesan. Sekarang bisa berupa tombol
     * "BUKA SALURAN" yang langsung membuka WhatsApp Channel.
     * ================================================================== */
    if (b.type === 'url') {
      const url = String(b.url || b.id || '').trim();
      if (!/^https?:\/\//i.test(url)) continue;
      nativeButtons.push({
        name: 'cta_url',
        buttonParamsJson: JSON.stringify({
          display_text: String(b.text != null ? b.text : b.title != null ? b.title : 'Buka').slice(0, 20),
          url,
          merchant_url: url
        })
      });
      continue;
    }
    if (b.type === 'select') nativeButtons.push(selectButton(b));
    else {
      /* BUG YANG DIPERBAIKI: pemanggil mengirim { title: '➡️ HALAMAN BERIKUT' }
         tetapi di sini hanya dibaca `b.text` -> display_text menjadi undefined
         dan tombol terkirim TANPA LABEL (hanya id). Akibatnya tombol
         "HALAMAN BERIKUT" tidak terlihat / tidak bisa di-tap, sehingga
         halaman 2 dan seterusnya tidak pernah bisa dibuka.
         Kini menerima `text` ATAU `title`. */
      const label = b.text != null ? b.text : (b.title != null ? b.title : '');
      nativeButtons.push({ name: 'quick_reply', buttonParamsJson: JSON.stringify({ display_text: String(label), id: b.id }) });
    }
  }
  // gabungkan beberapa select jadi satu (WA hanya punya 1 slot single_select)
  const selects = nativeButtons.filter(b => b.name === 'single_select');
  if (selects.length > 1) {
    const gabung = [];
    for (const b of buttons.filter(x => x.type === 'select')) {
      /* header TIDAK diisi title — kalau diisi, WA render header+title =
         kategori tampil dobel (bug dari screenshot user). */
      for (const row of (b.rows || [])) gabung.push({ ...row, header: '' });
    }
    const params = JSON.parse(selects[0].buttonParamsJson);
    nativeButtons = [selectButton({
      title: buttons.find(x => x.type === 'select')?.title || params.title,
      sectionTitle: 'Pilih menu',
      rows: gabung
    }), ...nativeButtons.filter(b => b.name !== 'single_select')];
  }
  if (!nativeButtons.length) return null;

  try {
    const content = {
      viewOnceMessage: {
        message: {
          messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
          interactiveMessage: {
            header: { title: '🌸 ' + (process.env.BOT_NAME || 'EYANVERS'), hasMediaAttachment: false },
            body: { text: String(text || '') },
            footer: { text: footer || ((process.env.BOT_NAME || 'EYANVERS') + ' • ' + (process.env.EDITION || 'Desember 2026')) },
            nativeFlowMessage: { buttons: nativeButtons }
          }
        }
      }
    };
    const msg = await generateWAMessageFromContent(jid, content, { userJid: sock.user?.id });
    if (typeof sock.relayMessage !== 'function') throw new Error('relayMessage tidak tersedia');
    await sock.relayMessage(jid, msg.message, {
      messageId: msg.key.id,
      additionalNodes: [{
        tag: 'biz', attrs: {},
        content: [{ tag: 'interactive', attrs: { type: 'native_flow', v: '1' },
          content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }] }]
      }]
    });
    return msg.key;
  } catch (e) {
    console.warn('[PANEL] kirimTombolAsli gagal:', e.message.slice(0, 80));
    return null;
  }
}

module.exports.kirimTombolAsli = kirimTombolAsli;
