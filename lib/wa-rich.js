'use strict';
/* ============================================================================
 * WA-RICH — pembentuk pesan AIRich ASLI (gaya Meta AI).
 *
 * Ini bagian yang bikin kartu bot tampil seperti jawaban Meta AI di WhatsApp:
 * tabel berkolom rapi, blok kode, dan teks panjang dengan tombol "Read more"
 * dibanding sekadar teks monospace.
 *
 * Struktur protobuf (diverifikasi 2026-12-10 dengan encode→decode nyata pada
 * kage-baileys 26.12.86, karena tipe static protobufjs tidak punya reflection):
 *
 *   Message.botForwardedMessage
 *     └─ .message.richResponseMessage
 *          ├─ messageType: 1
 *          ├─ unifiedResponse.data  = base64(JSON GenAIUnifiedResponse)
 *          └─ submessages[]         = proto.AIRichResponseSubMessage
 *                 messageType 2 = TEXT   → messageText
 *                 messageType 4 = TABLE  → tableMetadata { title, rows:[{items:[]}] }
 *                 messageType 5 = CODE   → codeMetadata { codeLanguage, codeBlocks:[{highlightType, codeContent}] }
 *
 * Catatan penting soal kejujuran teknis:
 *   • unifiedResponse.data bertipe BYTES: kirim Buffer (paling aman) atau
 *     base64. JSON mentah ditolak protobufjs ("invalid encoding").
 *   • Yang bisa kami pastikan tanpa akun WhatsApp: pesannya TERBENTUK dan
 *     protobuf-nya VALID. Apakah HP penerima merender persis seperti Meta AI
 *     tetap bergantung versi WhatsApp klien — karena itu `lib/airich.js` selalu
 *     punya cadangan "kartu" nativeFlow.
 * ========================================================================== */
const wa = require('./wa');

/* Jenis submessage AIRich (enum AIRichResponseSubMessageType, dicek langsung
   dari WAProto fork yang dipakai sekarang):
   1 GRID_IMAGE · 2 TEXT · 3 INLINE_IMAGE · 4 TABLE · 5 CODE
   6 DYNAMIC · 7 MAP · 8 LATEX · 9 CONTENT_ITEMS                        */
const TIPE = { GRID_IMAGE: 1, TEXT: 2, INLINE_IMAGE: 3, TABLE: 4, CODE: 5, DYNAMIC: 6, MAP: 7, LATEX: 8, CONTENT_ITEMS: 9 };

/** satu entri gambar AIRich */
const urlGambar = (u) => ({
  imagePreviewUrl: String(u),
  imageHighResUrl: String(u),
  sourceUrl: String(u),
});

/** Rapikan tabel: terima [[..],[..]] atau [{items:[..]}] */
function barisTabel(tabel) {
  return (tabel || []).map((r) => {
    if (Array.isArray(r)) return { items: r.map((c) => String(c == null ? '' : c)) };
    if (r && Array.isArray(r.items)) return { items: r.items.map((c) => String(c == null ? '' : c)) };
    return { items: [String(r == null ? '' : r)] };
  });
}

/**
 * Susun daftar submessage dari isi kartu.
 * @param {{teks?:string[], tabel?:Array, kode?:Array<{bahasa:string,isi:string}>}} isi
 */
function bangunSubmessages({ judul = '', teks = [], tabel = [], kode = [], gambar = '', grid = [], latex = [] } = {}) {
  const sub = [];

  /* GRID IMAGE (1) — beberapa gambar sekaligus dalam satu kartu. Dipakai
     Spotify Live untuk menampilkan sampul beberapa lagu seperti referensi. */
  if (Array.isArray(grid) && grid.length) {
    const urls = grid.filter((u) => /^https?:\/\//i.test(String(u))).slice(0, 10).map(urlGambar);
    if (urls.length) {
      sub.push({
        messageType: TIPE.GRID_IMAGE,
        gridImageMetadata: { gridImageUrl: urls[0], imageUrls: urls },
      });
    }
  }

  /* LATEX (8) — rumus matematika ter-render. */
  for (const l of (latex || [])) {
    const isi = typeof l === 'string' ? l : (l && l.teks);
    if (!isi) continue;
    sub.push({
      messageType: TIPE.LATEX,
      latexMetadata: {
        text: String(isi),
        expressions: [{ latexExpression: String((l && l.ekspresi) || isi), url: '' }],
      },
    });
  }
  /* GAMBAR DI DALAM KARTU (inline image).
   * Diverifikasi dengan encode→decode protobuf: submessage messageType 3
   * menerima field `imageMetadata` (AIRichResponseInlineImageMetadata) berisi
   * `imageUrl.{imagePreviewUrl,imageHighResUrl,sourceUrl}` + `alignment` +
   * `imageText`. Jadi wallpaper bisa tampil DI DALAM kartu, bukan cuma di
   * pesan terpisah. URL harus publik (WhatsApp yang mengunduhnya). */
  if (gambar && /^https?:\/\//i.test(String(gambar))) {
    sub.push({
      messageType: TIPE.INLINE_IMAGE,
      imageMetadata: {
        imageUrl: {
          imagePreviewUrl: String(gambar),
          imageHighResUrl: String(gambar),
          sourceUrl: String(gambar),
        },
        imageText: '',
        alignment: 1,
      },
    });
  }
  if (judul) sub.push({ messageType: TIPE.TEXT, messageText: '*' + String(judul) + '*' });
  for (const t of (teks || [])) {
    if (t) sub.push({ messageType: TIPE.TEXT, messageText: String(t) });
  }
  for (const k of (kode || [])) {
    if (!k || !k.isi) continue;
    sub.push({
      messageType: TIPE.CODE,
      codeMetadata: {
        codeLanguage: String(k.bahasa || ''),
        codeBlocks: [{ highlightType: 0, codeContent: String(k.isi) }],
      },
    });
  }
  for (const t of (tabel || [])) {
    const rows = barisTabel(t && t.baris ? t.baris : t);
    if (!rows.length) continue;
    sub.push({
      messageType: TIPE.TABLE,
      tableMetadata: { title: String((t && t.judul) || ''), rows },
    });
  }
  return sub;
}

/** Teks utuh (dipakai untuk unifiedResponse + tombol "Read more"). */
function teksUtuh({ judul = '', teks = [], tabel = [], kode = [], tip = [], kaki = '' } = {}) {
  const bagian = [];
  if (judul) bagian.push('*' + judul + '*');
  for (const t of teks || []) if (t) bagian.push(String(t));
  for (const t of tabel || []) {
    const rows = barisTabel(t && t.baris ? t.baris : t);
    if (!rows.length) continue;
    if (t && t.judul) bagian.push('*' + t.judul + '*');
    for (const r of rows) bagian.push(r.items.join(' | '));
  }
  for (const k of kode || []) if (k && k.isi) bagian.push('```' + (k.bahasa || '') + '\n' + k.isi + '\n```');
  for (const t of tip || []) if (t) bagian.push('💡 ' + t);
  if (kaki) bagian.push(kaki);
  return bagian.join('\n');
}

/**
 * Payload siap kirim: { botForwardedMessage: { message: { richResponseMessage } } }
 */
function payloadRich(isi = {}) {
  const teks = teksUtuh(isi);
  const unified = {
    __typename: 'GenAIUnifiedResponse',
    response_id: 'eyanvers-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36),
    sections: [{
      __typename: 'GenAIUnifiedResponseSection',
      view_model: {
        __typename: 'GenAISingleLayoutViewModel',
        primitive: { __typename: 'GenAIMarkdownTextUXPrimitive', text: teks },
      },
    }],
  };
  return {
    botForwardedMessage: {
      message: {
        richResponseMessage: {
          messageType: 1,
          unifiedResponse: { data: Buffer.from(JSON.stringify(unified), 'utf8').toString('base64') },
          /* Menandai kartu sebagai pesan bot yang diteruskan (sama seperti kartu
             Meta AI). Diverifikasi ikut ter-encode di library 7.2.2. */
          contextInfo: { isForwarded: true, forwardOrigin: 4 },
          submessages: bangunSubmessages(isi),
        },
      },
    },
  };
}

/** Validasi payload terhadap protobuf library yang sedang dipakai. */
function ujiPayload(payload) {
  const P = wa.protoWA();
  const M = P && P.Message;
  if (!M || !M.fromObject) return { ok: false, alasan: 'proto.Message tidak tersedia' };
  try {
    const buf = M.encode(M.fromObject(payload)).finish();
    const balik = M.decode(buf);
    const rrp = balik.botForwardedMessage && balik.botForwardedMessage.message &&
      balik.botForwardedMessage.message.richResponseMessage;
    if (!rrp) return { ok: false, alasan: 'richResponseMessage hilang' };
    const sub = rrp.submessages || [];
    const tipe = [...new Set(sub.map((s) => Number(s.messageType)))];
    return {
      ok: !!(rrp.messageType && rrp.unifiedResponse && rrp.unifiedResponse.data),
      byte: buf.length,
      submessages: sub.length,
      gambar: sub.filter((s) => Number(s.messageType) === TIPE.INLINE_IMAGE).length,
      tipeTerpakai: tipe,
    };
  } catch (e) {
    return { ok: false, alasan: String(e.message).slice(0, 100) };
  }
}

/**
 * Ambil teks dari pesan rich (menerima Buffer maupun string base64).
 * Dipakai audit & perintah supaya tidak salah baca bytes field.
 */
function teksDariRich(pesan) {
  try {
    const rrp = pesan && pesan.botForwardedMessage && pesan.botForwardedMessage.message &&
      pesan.botForwardedMessage.message.richResponseMessage;
    if (!rrp || !rrp.unifiedResponse) return '';
    const d = rrp.unifiedResponse.data;
    const buf = Buffer.isBuffer(d) ? d : Buffer.from(String(d), 'base64');
    return JSON.parse(buf.toString('utf8')).sections[0].view_model.primitive.text || '';
  } catch (_) { return ''; }
}

/**
 * NORMALISASI BYTES:
 * `generateWAMessageFromContent` mengembalikan field `bytes`
 * (`unifiedResponse.data`) sebagai STRING base64. protobufjs masih menerima
 * base64, TAPI yang membuat gagal adalah kalau isinya JSON mentah — persis
 * kesalahan lama bot ("invalid encoding") yang bikin disimpulkan "library
 * tidak mendukung rich". Supaya bentuk pesan yang dikirim selalu kanonik
 * (Buffer), field itu dinormalkan dulu sebelum relay.
 */
function rapikanBytes(pesan) {
  try {
    const rrp = pesan && pesan.botForwardedMessage && pesan.botForwardedMessage.message &&
      pesan.botForwardedMessage.message.richResponseMessage;
    if (rrp && rrp.unifiedResponse && typeof rrp.unifiedResponse.data === 'string') {
      rrp.unifiedResponse.data = Buffer.from(rrp.unifiedResponse.data, 'base64');
      return true;
    }
  } catch (_) {}
  return false;
}

/**
 * Kirim pesan rich asli lewat socket.
 * @returns {Promise<{terkirim:boolean, alasan?:string, byte?:number, submessages?:number}>}
 */
async function kirimNative(sock, jid, isi = {}, opsi = {}) {
  const dukung = wa.dukunganRich();
  if (!dukung.ada) return { terkirim: false, alasan: dukung.alasan };
  if (!sock || typeof sock.relayMessage !== 'function') return { terkirim: false, alasan: 'relayMessage tidak tersedia' };

  const payload = payloadRich(isi);
  const uji = ujiPayload(payload);
  if (!uji.ok) return { terkirim: false, alasan: uji.alasan || 'payload tidak valid' };

  try {
    const lib = wa.muat();
    const gen = lib && (lib.generateWAMessageFromContent || (lib.default && lib.default.generateWAMessageFromContent));
    if (typeof gen !== 'function') return { terkirim: false, alasan: 'generateWAMessageFromContent tidak ada' };
    const pesan = await gen(jid, payload, { userJid: sock.user && sock.user.id });
    rapikanBytes(pesan.message);

    /* Jaring pengaman terakhir: pastikan protobuf bisa meng-encode pesan yang
       akan dikirim. Kalau tidak, jangan kirim sampah — biarkan pemanggil
       memakai kartu nativeFlow. */
    try {
      const P = wa.protoWA();
      P.Message.encode(pesan.message).finish();
    } catch (e) {
      return { terkirim: false, alasan: 'pesan tidak bisa di-encode: ' + String(e.message).slice(0, 60) };
    }

    await sock.relayMessage(jid, pesan.message, { messageId: pesan.key.id });
    return { terkirim: true, byte: uji.byte, submessages: uji.submessages };
  } catch (e) {
    return { terkirim: false, alasan: String(e && e.message).slice(0, 100) };
  }
}

module.exports = {
  TIPE, barisTabel, bangunSubmessages, teksUtuh, payloadRich, ujiPayload,
  kirimNative, rapikanBytes, teksDariRich,
};
