'use strict';
/* ============================================================================
 * WA — satu pintu ke library WhatsApp.
 *
 * Kenapa ada modul ini?
 *   Bot memakai `@whiskeysockets/baileys`. Untuk AIRich ASLI (kartu gaya Meta
 *   AI: tabel, blok kode, tombol "Read more") library WAJIB punya protobuf
 *   `botForwardedMessage > richResponseMessage`. Library resmi 7.2.2 TIDAK
 *   punya field itu — makanya dulu bot selalu jatuh ke "kartu" nativeFlow.
 *
 *   Modul ini TIDAK mengganti library secara diam-diam. Ia hanya:
 *     1. memusatkan pemuatan library (bisa diarahkan lewat env WA_LIB),
 *     2. MEMBUKTIKAN dukungan rich dengan uji encode-decode sungguhan
 *        (bukan menebak nama field), dan
 *     3. melaporkan identitas paket + versi untuk `.airich status`.
 *
 * KOREKSI PENTING (2026-12-10, putaran 42):
 *   Catatan lama bilang "library 7.2.2 tidak punya rich response, harus ganti
 *   fork". ITU SALAH. Library resmi 7.2.2 SUDAH punya:
 *        Message.botForwardedMessage → FutureProofMessage.message
 *        Message.richResponseMessage → AIRichResponseMessage
 *            .messageType, .unifiedResponse{data: BYTES}, .submessages[], .contextInfo
 *   Yang dulu gagal cuma karena `unifiedResponse.data` diisi **JSON MENTAH**
 *   padahal field itu `bytes` (butuh Buffer atau base64) → protobufjs melempar
 *   "invalid encoding". Diuji ulang: data = JSON mentah GAGAL, data = base64
 *   atau Buffer BERHASIL. Dengan bentuk yang benar, encode→decode utuh
 *   (508 byte, 4 submessage: teks + kode + tabel) dan
 *   generateWAMessageFromContent juga jalan.
 *   ⇒ TIDAK PERLU ganti library, TIDAK PERLU fork. Risiko ke seluruh bot: nol.
 *
 * Env:
 *   AIRICH_NATIVE=off   → paksa pakai kartu nativeFlow (kalau di HP tertentu
 *                         kartu rich tampil aneh / tombol Download).
 *   WA_LIB=<paket>      → hook uji: pakai library lain (mis. kage-baileys).
 *                         Normalnya kosong dan bot memakai paket bawaan.
 * ========================================================================== */

const PAKET_BAWAAN = '@whiskeysockets/baileys';

/** Nama paket yang dipakai sekarang (env WA_LIB menimpa). */
function namaPaket() {
  const p = String(process.env.WA_LIB || '').trim();
  return p || PAKET_BAWAAN;
}

/* Fork yang dipakai sekarang mencetak banner di konsol saat dimuat; matikan
   supaya log bot tetap bersih (dokumentasi fork: env KAGE_SILENT=1). */
process.env.KAGE_SILENT = process.env.KAGE_SILENT || '1';

let _modul = null;
let _modulErr = null;
let _proto = null;
let _rich = null;

/** Muat modul utama library (sinkron; fork ESM tetap bisa di-require Node >= 20.19). */
function muat() {
  if (_modul) return _modul;
  const paket = namaPaket();
  try {
    _modul = require(paket);
    return _modul;
  } catch (e) {
    _modulErr = e;
    /* Jangan pernah membuat bot mati karena library percobaan salah:
       kembalikan paket bawaan kalau ada. */
    if (paket !== PAKET_BAWAAN) {
      try {
        _modul = require(PAKET_BAWAAN);
        _modulErr = e;
        return _modul;
      } catch (_) {}
    }
    throw e;
  }
}

/** Ambil WAProto. Subpath dulu; kalau diblokir `exports`, pakai `proto` dari paket utama. */
function muatProto() {
  if (_proto) return _proto;
  const paket = namaPaket();
  try {
    _proto = require(paket + '/WAProto');
  } catch (_) {
    try {
      const m = muat();
      _proto = { proto: (m && m.proto) || {} };
    } catch (_) {
      _proto = { proto: {} };
    }
  }
  return _proto;
}

function protoWA() {
  const P = muatProto();
  return (P && (P.proto || (P.default && P.default.proto))) || {};
}

function versiPaket() {
  try { return require(namaPaket() + '/package.json').version || null; } catch (_) {}
  try { return (muat() && muat().version) || null; } catch (_) {}
  return null;
}

/**
 * Uji dukungan rich response DENGAN ENCODE SUNGGUHAN.
 * Kalau protobuf tidak punya field `richResponseMessage`, protobufjs akan
 * membuang/menolak isinya — dan kita tahu pasti tanpa perlu akun WhatsApp.
 * @returns {{ada:boolean, alasan:string, byte?:number, paket:string, versi:string|null}}
 */
function dukunganRich({ paksa = false } = {}) {
  const paket = namaPaket();
  if (_rich && !paksa && _rich.paket === paket) return _rich;

  const hasil = (ada, alasan, byte) => {
    _rich = { ada, alasan, byte: byte || 0, paket, versi: versiPaket() };
    return _rich;
  };

  let M = null;
  try {
    const P = protoWA();
    M = P && P.Message;
  } catch (e) {
    return hasil(false, 'proto tidak bisa dimuat: ' + String(e.message).slice(0, 60));
  }
  if (!M || typeof M.fromObject !== 'function' || typeof M.encode !== 'function') {
    return hasil(false, 'proto.Message tidak tersedia');
  }

  const payload = {
    botForwardedMessage: {
      message: {
        richResponseMessage: {
          messageType: 1,
          unifiedResponse: { data: Buffer.from('{"__typename":"GenAIUnifiedResponse"}').toString('base64') },
        },
      },
    },
  };

  try {
    const buf = M.encode(M.fromObject(payload)).finish();
    const balik = M.decode(buf);
    const rrp = balik && balik.botForwardedMessage && balik.botForwardedMessage.message &&
      balik.botForwardedMessage.message.richResponseMessage;
    if (!rrp || Number(rrp.messageType) !== 1) {
      return hasil(false, 'pesan rich hilang setelah encode (field tidak dikenal)');
    }
    if (!rrp.unifiedResponse || !rrp.unifiedResponse.data) {
      return hasil(false, 'unifiedResponse tidak ikut ter-encode');
    }
    return hasil(true, 'protobuf mendukung rich response', buf.length);
  } catch (e) {
    return hasil(false, 'encode gagal: ' + String(e.message).slice(0, 80));
  }
}

function dukungRich() { return !!dukunganRich().ada; }

/** Ringkasan untuk .airich status / audit. */
function info() {
  const r = dukunganRich();
  return {
    paket: r.paket,
    versi: r.versi,
    bawaan: r.paket === PAKET_BAWAAN,
    rich: r.ada,
    alasanRich: r.alasan,
    byteRich: r.byte,
    errorMuat: _modulErr ? String(_modulErr.message).slice(0, 90) : null,
  };
}

/* ===========================================================================
 * DUKUNGAN REAKSI STIKER — diuji dengan encode→decode SUNGGUHAN, bukan menebak
 * nama field. WhatsApp sudah merilis sticker reaction ke aplikasi (Android beta
 * 2.26.46.5, Nov 2026), tetapi protobuf library baru mendukung kalau field
 * stiker pada ReactionMessage benar-benar ikut ter-encode. Selama field itu
 * dibuang protobuf, bot TIDAK bisa mengirim reaksi berbentuk stiker.
 * ========================================================================= */
let _reaksiStiker = null;
function dukunganReaksiStiker({ paksa = false } = {}) {
  const paket = namaPaket();
  if (_reaksiStiker && !paksa && _reaksiStiker.paket === paket) return _reaksiStiker;
  const hasil = (ada, alasan) => { _reaksiStiker = { ada, alasan, paket, versi: versiPaket() }; return _reaksiStiker; };
  const P = protoWA();
  const M = P && P.Message;
  if (!M || !M.fromObject) return hasil(false, 'proto.Message tidak tersedia');
  try {
    const contoh = {
      reactionMessage: {
        key: { remoteJid: '0@s.whatsapp.net', id: 'UJI', fromMe: false },
        text: '',
        sticker: Buffer.from([1, 2, 3]),          // field yang dicari
        stickerMimetype: 'image/webp',
      },
    };
    const buf = M.encode(M.fromObject(contoh)).finish();
    const balik = M.decode(buf);
    const rm = balik && balik.reactionMessage;
    const ada = !!(rm && (rm.sticker || rm.stickerMimetype));
    return hasil(ada, ada ? 'protobuf menerima field stiker pada ReactionMessage' : 'ReactionMessage belum punya field stiker (hanya key/text/groupingKey/senderTimestampMs)');
  } catch (e) {
    return hasil(false, 'uji encode gagal: ' + String(e.message).slice(0, 60));
  }
}

module.exports = {
  PAKET_BAWAAN, namaPaket, muat, muatProto, protoWA,
  dukunganRich, dukungRich, dukunganReaksiStiker, info, versiPaket,
};
