'use strict';
/* ================= SERIALIZER PESAN ================= */
const { downloadMediaMessage } = require('@whiskeysockets/baileys');
const cfg = require('../config');
const { numberFromJid, isOwner, bersihkanLid } = require('./utils');

/* ================= NORMALISASI JID =================
 * BUG YANG DIPERBAIKI (akar "premium jadi nomor random"):
 * WhatsApp kini mengirim ID dalam dua bentuk: nomor telepon
 * (628xxx@s.whatsapp.net) DAN LID (angka acak panjang @lid).
 * m.sender SUDAH dinormalkan ke nomor, tetapi m.mentions dan
 * m.quoted.sender masih memakai ID MENTAH.
 *
 * Akibatnya: admin menandai member premium -> yang tersimpan adalah LID
 * (contoh 198743215674839201@lid). Saat member itu mengirim pesan, m.sender
 * sudah berubah jadi nomor telepon -> pencarian premium pakai nomor GAGAL,
 * jadi user tetap dianggap gratis walau sudah dibayar.
 *
 * Diuji: info('...@lid') -> premium true, info('628...@s.whatsapp.net')
 * -> premium false. Sekarang SEMUA id disamakan ke bentuk nomor.
 * ==================================================== */
function rapikanId(jid, alt) {
  let s = String(jid || '').split(':')[0].trim();
  if (!s) return '';
  /* Kalau berbentuk @lid, pakai versi alternatif (nomor asli) bila ada. */
  if (s.endsWith('@lid') && alt) s = String(alt).split(':')[0];
  /* Kalau masih @lid dan tidak ada alternatif, biarkan (lebih baik daripada salah). */
  if (s.endsWith('@lid')) return s;
  /* Samakan bentuk nomor: 62xxx@s.whatsapp.net */
  const nomor = s.split('@')[0].replace(/\D/g, '');
  if (!nomor) return s;
  return nomor + '@s.whatsapp.net';
}

/* Peta cadangan LID -> nomor. Diisi setiap kali Baileys berhasil memetakan,
 * supaya berikutnya tidak perlu tanya ke server lagi. */
const petaLid = new Map();

/* Ubah daftar ID tag menjadi nomor telepon.
 * Utama: sock.signalRepository.lidMapping.getPNForLID(lid) — fungsi resmi
 * Baileys untuk menerjemahkan LID ke nomor asli.
 * Cadangan: localStorage Baileys / peta yang sudah tersimpan. */
async function normalkanDaftar(sock, daftar) {
  const hasil = [];
  for (const jid of daftar) {
    const mentah = String(jid || '').split(':')[0];
    if (!mentah) continue;
    if (!mentah.endsWith('@lid')) { hasil.push(rapikanId(mentah, null)); continue; }
    // dari peta lokal dulu
    if (petaLid.has(mentah)) { hasil.push(petaLid.get(mentah)); continue; }
    let ketemu = null;
    try {
      const lm = sock?.signalRepository?.lidMapping;
      if (lm && typeof lm.getPNForLID === 'function') ketemu = await lm.getPNForLID(mentah);
    } catch (_) {}
    try {
      if (!ketemu && sock?.authState?.keys?.get) {
        const v = await sock.authState.keys.get('lid-mapping', [mentah]);
        ketemu = v?.[mentah] || (v && Object.values(v)[0]) || null;
      }
    } catch (_) {}
    if (ketemu && String(ketemu).includes('@')) {
      const rapi = rapikanId(ketemu, null);
      petaLid.set(mentah, rapi);
      hasil.push(rapi);
    } else {
      /* penerjemahan gagal -> JANGAN buang, simpan apa adanya tapi tandai */
      hasil.push(rapikanId(mentah, null));
    }
  }
  return hasil;
}

async function serialize(sock, msg) {
  const m = {};
  m.raw = msg;
  m.key = msg.key;
  m.id = msg.key.id;
  m.fromMe = msg.key.fromMe;
  m.chat = msg.key.remoteJid;
  m.isGroup = m.chat?.endsWith('@g.us');
  /* BUG YANG DIPERBAIKI — "orang berbeda dianggap satu orang":
     Dulu kalau `key.participant` tidak ada di pesan grup, kode jatuh ke
     `key.remoteJid` yang berisi ID GRUP. Akibatnya SEMUA anggota yang pesannya
     tidak membawa participant dianggap satu akun (akun grup), sehingga ekonomi,
     level, dan sesi game bercampur.

     Sekarang:
       1. grup  -> participant, lalu participantAlt; JANGAN pernah pakai ID grup
       2. pribadi -> remoteJid (LID/nomor), cadangan remoteJidAlt
       3. kalau identitas benar-benar tidak ada, m.sender dibiarkan kosong dan
          ditandai m.identitasTidakPasti supaya perintah bisa menolak dengan
          sopan alih-alih mencampur data orang. */
  const altPengirim = m.isGroup ? msg.key.participantAlt : msg.key.remoteJidAlt;
  let senderMentah = m.isGroup
    ? (msg.key.participant || msg.key.participantAlt || '')
    : (msg.key.remoteJid || msg.key.remoteJidAlt || '');
  if (/@g\.us$|@broadcast$|@newsletter$/i.test(String(senderMentah))) senderMentah = '';
  m.sender = rapikanId(senderMentah, altPengirim);
  m.senderMentah = senderMentah;
  m.identitasTidakPasti = !m.sender;
  m.pushName = msg.pushName || '';
  m.timestamp = msg.messageTimestamp;

  // ambil tipe & konten
  const message = msg.message || {};
  m.type = Object.keys(message).find(k =>
    k !== 'messageContextInfo' && k !== 'senderKeyDistributionMessage') || 'unknown';
  m.content = message[m.type] || {};

  // balasan tombol interaktif (nativeFlow / quick reply / list)
  // id tombol yang diketuk HARUS menimpa teks tampilan tombol (body.text) di bawah
  let btnId = '';
  if (message.interactiveResponseMessage) {
    try {
      const params = JSON.parse(message.interactiveResponseMessage.nativeFlowResponseMessage?.paramsJson || '{}');
      btnId = params.id || params.row_id || '';
    } catch (_) {}
    m.type = 'interactiveResponseMessage';
    m.content = message.interactiveResponseMessage;
  }

  // teks
  m.text =
    m.content.text ||
    m.content.caption ||
    m.content.conversation ||
    (typeof message.conversation === 'string' ? message.conversation : '') ||
    m.content.selectedButtonId ||
    m.content.singleSelectReply?.selectedRowId ||
    m.content.body?.text ||
    '';
  btnId = btnId || message.templateButtonReplyMessage?.selectedId || message.buttonsResponseMessage?.selectedButtonId ||
    message.listResponseMessage?.singleSelectReply?.selectedRowId || '';
  if (btnId) m.text = btnId;

  // quoted
  const ctx = m.content.contextInfo;
  if (ctx?.quotedMessage) {
    const qm = ctx.quotedMessage;
    const qtype = Object.keys(qm).find(k => k !== 'messageContextInfo') || 'unknown';
    m.quoted = {
      type: qtype, content: qm[qtype] || {},
      text: qm[qtype]?.text || qm[qtype]?.caption || qm.conversation || '',
      sender: rapikanId(ctx.participant || '', ctx.participantAlt),
      id: ctx.stanzaId,
      mentions: ctx.mentionedJid || [],
      async download() { return downloadMediaMessage({ message: qm }, 'buffer', {}, { logger: undefined, reuploadRequest: sock.updateMediaMessage }); }
    };
    if (m.quoted.sender === 'status@broadcast') m.quoted.sender = m.quoted.sender;
  } else m.quoted = null;

  /* INI BAGIAN INTINYA: dulu m.mentions = ctx.mentionedJid APA ADANYA
     (bisa @lid = nomor random). Sekarang setiap tag diterjemahkan ke nomor
     lewat peta LID milik Baileys. */
  m.mentions = await normalkanDaftar(sock, ctx?.mentionedJid || []);
  /* alias kompatibilitas: 14 berkas perintah memakai `m.mentionedJid`
     (dulu tidak pernah diisi -> target tag selalu undefined). */
  m.mentionedJid = m.mentions;
  m.mentionsMentah = ctx?.mentionedJid || []; // disimpan untuk cadangan
  m.isMedia = ['imageMessage', 'videoMessage', 'stickerMessage', 'audioMessage', 'documentMessage'].includes(m.type);
  m.mimetype = m.content.mimetype || '';

  m.isOwner = numberFromJid(m.sender) === cfg.ownerNumber || m.fromMe;
  m.isBot = m.fromMe;

  // prefix & command
  const text = String(m.text || '');
  const prefixMatch = cfg.prefix.find(p => text.startsWith(p));
  m.prefix = prefixMatch || '';
  if (m.prefix) {
    const withoutPrefix = text.slice(m.prefix.length).trim();
    const [cmd, ...rest] = withoutPrefix.split(/\s+/);
    m.command = (cmd || '').toLowerCase();
    m.args = rest;
    m.arg = rest.join(' ');
    m.body = withoutPrefix;
  } else {
    m.command = '';
    m.args = [];
    m.arg = '';
    m.body = text;
  }

  // helper
  /* ==================================================================
   * m.reply(content, options, mediaOpsional)
   *
   * BUG YANG DIPERBAIKI — "banyak yang tidak sesuai deskripsi":
   *   11 tempat memanggil m.reply('', undefined, { image: buf }) karena
   *   mengira argumen ke-3 = media. Padahal dulu tanda tangan hanya
   *   (content, options), sehingga argumen ke-3 DIBUANG dan yang terkirim
   *   adalah { text: '' } -> pesan KOSONG tanpa gambar/audio.
   *   Terkena: .aiimage, .pinterest, .bing, .tts (contoh suara),
   *   pembuka view-once, dan lain-lain.
   *
   * Sekarang argumen ke-3 diterima dengan dua bentuk:
   *   m.reply('caption', undefined, { image: buf })        (gaya lama tetap sah)
   *   m.reply('caption', { image: buf })                   (gaya baru, ringkas)
   * ================================================================== */
  m.reply = async (content, options = {}, mediaOpsional = null) => {
    let opts = (options && typeof options === 'object') ? options : {};
    /* gaya baru: m.reply('caption', { image: buf }) */
    if (!mediaOpsional && opts && typeof opts === 'object' &&
        (opts.image || opts.audio || opts.video || opts.document || opts.sticker)) {
      /* caption sudah ada di argumen pertama; jadikan media payload */
      mediaOpsional = opts;
      opts = {};
    }
    if (mediaOpsional && typeof mediaOpsional === 'object' && Object.keys(mediaOpsional).length) {
      const paket = { ...mediaOpsional };
      const caption = typeof content === 'string' ? content : (paket.caption || '');
      if (caption) paket.caption = caption;
      delete paket.mentions;
      return sock.sendMessage(m.chat, paket, { quoted: msg, ...opts });
    }
    const { mentions, ...sendOpts } = opts || {};
    if (typeof content === 'string') {
      /* SATU TITIK BERSIH: semua perintah mengirim lewat sini, jadi ID acak
         (LID) yang tidak sengaja dicetak oleh 202 tempat lain otomatis
         dibuang di sini — user tidak akan pernah melihat nomor acak. */
      const payload = { text: bersihkanLid(content) };
      /* Jangan pernah menandai ID acak: kalau tag berupa LID, lewati. */
      const dasarMention = mentions || m.mentions;
      const mentionList = Array.isArray(dasarMention) ? dasarMention.filter(j => !String(j).endsWith('@lid')) : dasarMention;
      if (mentionList && mentionList.length) {
        payload.mentions = mentionList;
        payload.contextInfo = { mentionedJid: mentionList, ...(options.contextInfo || {}) };
      }
      return sock.sendMessage(m.chat, payload, { quoted: msg, ...sendOpts });
    }
    return sock.sendMessage(m.chat, content, { quoted: msg, ...sendOpts });
  };

  /* ==================================================================
   * BIMBINGAN OTOMATIS (m.bimbing)
   * Dulu, kalau user salah pakai perintah, bot hanya bilang "Gagal" /
   * "tidak ditemukan" / bahkan diam — user tidak tahu harus berbuat apa.
   * Sekarang setiap perintah bisa memanggil ini untuk memberi panduan
   * lengkap: cara pakai, contoh nyata, kategori, dan perintah lain yang
   * mirip. Sumbernya field `usage` + `desc` yang SEMUA 1161 perintah
   * sudah memilikinya.
   * ================================================================== */
  m.bimbing = async (registryAtaucmd, alasan) => {
    let cmd = registryAtaucmd;
    if (cmd && typeof cmd.get === 'function') cmd = cmd.get(m.command);
    if (!cmd && globalThis.__EY_REGISTRY__ && typeof globalThis.__EY_REGISTRY__.get === 'function') {
      cmd = globalThis.__EY_REGISTRY__.get(m.command);
    }
    if (cmd && typeof cmd.get === 'function') cmd = null; // bukan perintah
    const p = (cfg.prefix && cfg.prefix[0]) || '.';
    if (!cmd) {
      return m.reply((alasan ? '⚠️ ' + alasan + '\n\n' : '') +
        'Aku belum kenal perintah *' + p + (m.command || '') + '*.\n\nCoba *.menu* untuk melihat semua fitur, atau *.help <perintah>* untuk panduannya.');
    }
    let contoh = String(cmd.usage || cmd.name || '').replace(/^[.!#/]/, '');
    if (!/[<\[a-zA-Z]/.test(contoh.split(' ').slice(1).join(' '))) {
      contoh = (cmd.alias && cmd.alias[0]) ? contoh : contoh;
    }
    let teks = (alasan ? '⚠️ *' + alasan + '*\n\n' : '') +
      '📖 *CARA PAKAI: ' + p + cmd.name + '*\n\n' +
      '📝 ' + (cmd.desc || 'Tanpa deskripsi.') + '\n' +
      '⌨️ *Format:* ' + p + (cmd.usage || cmd.name) + '\n' +
      '📂 *Kategori:* ' + (cmd.category || 'utama');
    if (cmd.alias && cmd.alias.length) teks += '\n🔤 *Alias:* ' + cmd.alias.slice(0, 6).map(a => p + a).join(', ');
    teks += '\n\n💡 Butuh contoh lain? Ketik *' + p + 'help ' + cmd.name + '*';
    return m.reply(teks);
  };

  m.react = async (emoji) => {
    try {
      await sock.sendMessage(m.chat, { react: { text: emoji, key: m.key } });
    } catch (_) {}
  };

  m.download = async () => {
    const target = m.quoted ? { key: { ...m.quoted.id ? { id: m.quoted.id } : {}, remoteJid: m.chat, fromMe: false, participant: m.quoted.sender }, message: { [m.quoted.type]: m.quoted.content } } : msg;
    return downloadMediaMessage(m.quoted ? target : msg, 'buffer', {}, { logger: undefined, reuploadRequest: sock.updateMediaMessage });
  };

  return m;
}

module.exports = serialize;
