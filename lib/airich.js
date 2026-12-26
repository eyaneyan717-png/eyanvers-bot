'use strict';
/* ============================================================================
 * AIRICH — kartu balasan gaya "Meta AI" (rich response).
 *
 * Apa itu AIRich?
 *   Format pesan WhatsApp yang dipakai asisten AI resmi: judul, teks kaya,
 *   blok kode, tabel, tip, dan saran tombol — semuanya dalam satu kartu.
 *   Di protokol disebut `botForwardedMessage > richResponseMessage >
 *   unifiedResponse` (lihat dokumen "rich messages" pada Baileys mod).
 *
 * KENYATAAN DI BOT INI
 *   Library yang dipakai bot (@whiskeysockets/baileys 7.2.2) BELUM punya
 *   tipe protobuf itu. Karena itu modul ini punya tiga tingkat, dipilih
 *   otomatis:
 *     1. NATIVE  — kalau suatu saat library diganti ke fork yang mendukung
 *                  (mis. @mikuhost/baileys, arsya-baileys, @vanzxy/baileys),
 *                  kartunya dikirim sebagai AIRich asli.
 *     2. KARTU   — sekarang: interactiveMessage nativeFlow (judul + badan +
 *                  footer + tombol), isi tabel/kode diformat monospace.
 *     3. TEKS    — kalau relayMessage tidak ada: kirim teks biasa.
 *   Semua tingkat mengirim ISI YANG SAMA, jadi tidak ada fitur yang hilang.
 *
 * Pemakaian:
 *   const { AIRich } = require('../lib/airich');
 *   const kartu = new AIRich('Judul').text('isi').table([['A','B'],['1','2']]);
 *   await kartu.kirim(sock, m.chat, { quoted: m.raw });
 * ========================================================================== */
const { generateWAMessageFromContent } = require('@whiskeysockets/baileys');

const NAMA_BOT = () => process.env.BOT_NAME || 'EYANVERS';

/* ---------------- deteksi dukungan AIRich asli ---------------- */
function dukungNative() {
  try {
    const P = require('@whiskeysockets/baileys/WAProto');
    const proto = (P && (P.proto || (P.default && P.default.proto))) || {};
    const M = proto.Message || {};
    return !!(M.BotForwardedMessage || M.RichResponseMessage || proto.BotForwardedMessage || proto.RichResponseMessage);
  } catch (_) { return false; }
}

/* ---------------- format teks ala AIRich ---------------- */
function ratakanTabel(rows) {
  const isi = (rows || []).map((r) => (Array.isArray(r) ? r : [r]).map((c) => String(c == null ? '' : c)));
  if (!isi.length) return '';
  const kolom = Math.max(...isi.map((r) => r.length));
  const lebar = [];
  for (let i = 0; i < kolom; i++) lebar[i] = Math.max(1, ...isi.map((r) => (r[i] || '').length));
  /* batasi lebar supaya tidak berantakan di HP */
  const maks = kolom > 2 ? 14 : 20;
  const potong = (s) => (s.length > maks ? s.slice(0, maks - 1) + '…' : s);
  const baris = isi.map((r, idx) => {
    const sel = [];
    for (let i = 0; i < kolom; i++) sel.push(potong(r[i] || '').padEnd(lebar[i] > maks ? maks : lebar[i]));
    const t = sel.join(' │ ').trimEnd();
    if (idx === 0) {
      const garis = sel.map((s) => '─'.repeat(s.length)).join('─┼─');
      return t + '\n' + garis;
    }
    return t;
  });
  return '```\n' + baris.join('\n') + '\n```';
}

class AIRich {
  constructor(judul) {
    this.judul = String(judul || '');
    this.badan = [];
    this.kode = [];
    this.tabel = [];
    this.tips = [];     // (bukan `this.tip` — nama itu dipakai method tip())
    this.saran = [];
    this.tombol = [];
    this.kaki = '';
  }

  setJudul(t) { this.judul = String(t || ''); return this; }
  text(t) { if (t) this.badan.push(String(t)); return this; }
  heading(t) { return this.text('*' + String(t || '') + '*'); }
  code(bahasa, isi) { if (isi) this.kode.push({ bahasa: String(bahasa || ''), isi: String(isi) }); return this; }
  table(rows) { if (Array.isArray(rows) && rows.length) this.tabel.push(rows); return this; }
  tip(t) { if (t) this.tips.push(String(t)); return this; }
  suggest(arr) { for (const s of (Array.isArray(arr) ? arr : [arr])) if (s) this.saran.push(String(s)); return this; }
  aksi(id, teks) { if (id && teks) this.tombol.push({ id: String(id), text: String(teks) }); return this; }
  footer(t) { this.kaki = String(t || ''); return this; }

  /** teks penuh (dipakai semua tingkat + fallback) */
  keTeks() {
    const bagian = [];
    if (this.judul) bagian.push('*' + this.judul + '*');
    for (const b of this.badan) bagian.push(b);
    for (const t of this.tabel) bagian.push(ratakanTabel(t));
    for (const k of this.kode) {
      bagian.push('```' + (k.bahasa ? k.bahasa : '') + '\n' + k.isi + '\n```');
    }
    for (const t of this.tips) bagian.push('💡 ' + t);
    if (this.kaki) bagian.push('_' + this.kaki + '_');
    return bagian.filter(Boolean).join('\n\n');
  }

  /** baris tombol native flow: saran teks jadi quick_reply, aksi eksplisit dipertahankan */
  keTombol(prefix = '.') {
    const tombol = [];
    for (const s of this.saran.slice(0, 3)) {
      /* saran gaya Meta AI berupa kalimat; kita kirim sebagai perintah teks */
      tombol.push({
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({ display_text: s.slice(0, 24), id: prefix + 'tanyamenu ' + s }),
      });
    }
    for (const t of this.tombol.slice(0, 3)) {
      tombol.push({
        name: 'quick_reply',
        buttonParamsJson: JSON.stringify({ display_text: t.text.slice(0, 24), id: t.id }),
      });
    }
    return tombol.slice(0, 5);
  }

  /** tingkat yang akan dipakai */
  tingkat() {
    const mati = String(process.env.AIRICH || '').toLowerCase() === 'off';
    if (mati) return 'teks';
    if (dukungNative()) return 'native';
    return 'kartu';
  }

  /**
   * Kirim kartu.
   * @returns {Promise<{tingkat:string, key?:any}>}
   */
  async kirim(sock, jid, opsi = {}) {
    const tingkat = opsi.tingkat || this.tingkat();
    const teks = this.keTeks();

    /* ---------- 1. AIRich asli (hanya bila library mendukung) ---------- */
    if (tingkat === 'native') {
      try {
        const P = require('@whiskeysockets/baileys/WAProto');
        const proto = P.proto || (P.default && P.default.proto);
        const isi = {
          unifiedResponse: {
            data: JSON.stringify({
              view_model: { primitives: [{ __typename: 'GenAIMarkdownTextUXPrimitive', text: teks }] },
            }),
          },
        };
        const konten = { botForwardedMessage: { message: { richResponseMessage: isi } } };
        const kandidat = proto.Message.BotForwardedMessage ? proto.Message.BotForwardedMessage.fromObject(konten.botForwardedMessage) : null;
        if (kandidat) {
          const pesan = await generateWAMessageFromContent(jid, { botForwardedMessage: { message: { richResponseMessage: isi } } }, { userJid: sock.user && sock.user.id });
          await sock.relayMessage(jid, pesan.message, { messageId: pesan.key.id });
          return { tingkat: 'native', key: pesan.key };
        }
      } catch (_) { /* jatuh ke kartu */ }
    }

    /* ---------- 2. kartu interactiveMessage (nativeFlow) ---------- */
    if (tingkat !== 'teks') {
      try {
        const tombol = this.keTombol(opsi.prefix || '.');
        const konten = {
          viewOnceMessage: {
            message: {
              messageContextInfo: { deviceListMetadata: {}, deviceListMetadataVersion: 2 },
              interactiveMessage: {
                header: { title: '🤖 ' + NAMA_BOT(), hasMediaAttachment: false },
                body: { text: teks },
                footer: { text: this.kaki || (NAMA_BOT() + ' • rich card') },
                nativeFlowMessage: { buttons: tombol },
              },
            },
          },
        };
        const pesan = await generateWAMessageFromContent(jid, konten, { userJid: sock.user && sock.user.id });
        if (typeof sock.relayMessage !== 'function') throw new Error('relayMessage tidak tersedia');
        await sock.relayMessage(jid, pesan.message, {
          messageId: pesan.key.id,
          additionalNodes: [{
            tag: 'biz', attrs: {},
            content: [{
              tag: 'interactive', attrs: { type: 'native_flow', v: '1' },
              content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }],
            }],
          }],
        });
        return { tingkat: 'kartu', key: pesan.key };
      } catch (_) { /* jatuh ke teks */ }
    }

    /* ---------- 3. teks biasa ---------- */
    await sock.sendMessage(jid, { text: teks }, opsi.quoted ? { quoted: opsi.quoted } : {});
    return { tingkat: 'teks' };
  }
}

/** pintasan: kirim AIRich satu baris */
async function kirimAIRich(sock, jid, judul, isi, opsi = {}) {
  const kartu = new AIRich(judul);
  if (typeof isi === 'string') kartu.text(isi);
  else if (isi && typeof isi === 'object') {
    if (isi.text) kartu.text(isi.text);
    if (isi.heading) kartu.heading(isi.heading);
    if (isi.table) kartu.table(isi.table);
    if (isi.code) kartu.code(isi.code.bahasa || isi.code.language, isi.code.isi || isi.code.code);
    if (isi.tip) kartu.tip(isi.tip);
    if (isi.suggest) kartu.suggest(isi.suggest);
    if (isi.tombol) for (const t of isi.tombol) kartu.aksi(t.id, t.text);
    if (isi.footer) kartu.footer(isi.footer);
  }
  return kartu.kirim(sock, jid, opsi);
}

module.exports = { AIRich, kirimAIRich, dukungNative, ratakanTabel };
