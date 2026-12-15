'use strict';
/* ============ EYANVERS — Tag tanpa nomor acak ============
 *
 * MASALAH: WhatsApp sekarang bisa mengalamatkan grup memakai LID
 * (`<angka panjang>@lid`), bukan nomor telepon. Banyak perintah
 * (hidetag, tagall, totag, pushkontak, "siapa orang paling", dll)
 * memakai `participants.map(p => p.id)`. Kalau `p.id` berupa LID,
 * WhatsApp menampilkan deretan angka acak yang tidak dikenali siapa pun.
 *
 * SOLUSI: selalu utamakan nomor telepon peserta:
 *   1. p.phoneNumber        (Baileys 7 mengisinya saat grup ber-LID)
 *   2. p.id  bila sudah @s.whatsapp.net
 *   3. p.jid / p.pn         bila berbentuk nomor
 *   4. terjemahkan p.lid / p.id lewat sock.signalRepository.lidMapping
 *
 * Kalau nomor aslinya tetap tidak diketahui, peserta itu DILEWATI.
 * Lebih baik tidak menandai satu orang daripada menandai nomor acak
 * yang bikin grup bingung.
 =========================================================== */

const peta = new Map();

/** Rapikan satu JID: buang device suffix, paksa bentuk nomor bila mungkin. */
function rapikan(jid) {
  const s = String(jid || '').split(':')[0].trim();
  if (!s) return '';
  if (s.endsWith('@lid')) return s;
  if (s.endsWith('@g.us') || s.endsWith('@broadcast') || s.endsWith('@newsletter')) return '';
  const nomor = s.split('@')[0].replace(/\D/g, '');
  if (!nomor) return '';
  return nomor + '@s.whatsapp.net';
}

/** Nomor telepon dari satu peserta grup (sync, tanpa tanya server). */
function nomorPeserta(p) {
  if (!p) return '';
  if (typeof p === 'string') return rapikan(p);
  const kandidat = [p.phoneNumber, p.id, p.jid, p.pn];
  for (const k of kandidat) {
    const rapi = rapikan(k);
    if (rapi && rapi.endsWith('@s.whatsapp.net')) return rapi;
  }
  return '';
}

/** LID dari satu peserta grup (untuk diterjemahkan ke nomor). */
function lidPeserta(p) {
  if (!p || typeof p === 'string') return '';
  const kandidat = [p.lid, p.id, p.phoneNumber];
  for (const k of kandidat) {
    const s = String(k || '').split(':')[0].trim();
    if (s.endsWith('@lid')) return s;
  }
  return '';
}

/** Terjemahkan LID -> nomor lewat peta Baileys (async, ada cache). */
async function nomorDariLid(sock, lid) {
  const s = String(lid || '').split(':')[0].trim();
  if (!s || !s.endsWith('@lid')) return '';
  if (peta.has(s)) return peta.get(s);
  let ketemu = '';
  try {
    const lm = sock && sock.signalRepository && sock.signalRepository.lidMapping;
    if (lm && typeof lm.getPNForLID === 'function') ketemu = await lm.getPNForLID(s);
  } catch (_) {}
  if (!ketemu) {
    try {
      const keys = sock && sock.authState && sock.authState.keys;
      if (keys && typeof keys.get === 'function') {
        const v = await keys.get('lid-mapping', [s]);
        ketemu = (v && (v[s] || Object.values(v)[0])) || '';
      }
    } catch (_) {}
  }
  const rapi = ketemu ? rapikan(ketemu) : '';
  if (rapi && rapi.endsWith('@s.whatsapp.net')) {
    peta.set(s, rapi);
    return rapi;
  }
  return '';
}

/**
 * Daftar JID nomor untuk `mentions`.
 * @param {object} sock socket Baileys (boleh null, berarti tanpa penerjemahan LID)
 * @param {Array} daftar participants grup ATAU daftar JID
 * @param {object} opsi { batas } jumlah maksimum
 * @returns {Promise<{jids:string[], dilewati:number}>}
 */
async function daftarTag(sock, daftar, opsi = {}) {
  const hasil = [];
  const sudah = new Set();
  let dilewati = 0;
  const batas = Number(opsi.batas) || 0;
  for (const p of (Array.isArray(daftar) ? daftar : [])) {
    let nomor = nomorPeserta(p);
    if (!nomor) {
      const lid = lidPeserta(p) || (typeof p === 'string' ? String(p) : '');
      if (lid) nomor = await nomorDariLid(sock, lid);
    }
    if (!nomor) { dilewati++; continue; }
    if (sudah.has(nomor)) continue;
    sudah.add(nomor);
    hasil.push(nomor);
    if (batas && hasil.length >= batas) break;
  }
  return { jids: hasil, dilewati };
}

/** Bagian lokal JID untuk ditulis "@628xxx" di teks. */
function namaTag(jid) {
  return String(jid || '').split('@')[0].split(':')[0];
}

/** Siapkan { mentions, teksDaftar } sekali jalan. */
async function siapkanTag(sock, daftar, opsi = {}) {
  const { jids, dilewati } = await daftarTag(sock, daftar, opsi);
  return {
    mentions: jids,
    dilewati,
    baris: jids.map(j => '• @' + namaTag(j)).join('\n')
  };
}

module.exports = { rapikan, nomorPeserta, lidPeserta, nomorDariLid, daftarTag, siapkanTag, namaTag, peta };

/* ============ PERBAIKAN TEKS TAG ============
 * Saat owner mengetik "@nama" di WhatsApp, yang dikirim ke bot bisa berupa
 * LID (@<angka panjang>@lid) — baik di daftar mentionedJid maupun di dalam teks.
 * Kalau teks itu diteruskan tanpa daftar mentions, WhatsApp menampilkan angka
 * mentah ("nomor acak"). Fungsi ini:
 *   1. mengganti setiap LID di teks dengan nomor telepon hasil terjemahan,
 *   2. mengumpulkan daftar mentions berisi nomor telepon saja.
 */
async function rapikanTeksTag(sock, teks, mentah = [], nomor = []) {
  let hasil = String(teks || '');
  const daftar = [];
  const tambah = (j) => {
    const rapi = rapikan(j);
    if (rapi && rapi.endsWith('@s.whatsapp.net') && !daftar.includes(rapi)) daftar.push(rapi);
  };

  /* 1. pasangan raw -> hasil terjemahan serializer */
  for (let i = 0; i < mentah.length; i++) {
    const raw = String(mentah[i] || '').split(':')[0];
    const jadi = String(nomor[i] || raw).split(':')[0];
    if (!raw) continue;
    if (raw.endsWith('@lid')) {
      const angka = raw.split('@')[0];
      const ganti = jadi.endsWith('@s.whatsapp.net') ? jadi.split('@')[0] : '';
      if (ganti && angka) hasil = hasil.split('@' + angka).join('@' + ganti);
    }
    tambah(jadi);
  }

  /* 2. LID yang masih tertinggal di teks (diketik manual / tidak ada di mentions) */
  const sisa = [...hasil.matchAll(/@(\d{12,})/g)].map(m => m[1]);
  for (const angka of new Set(sisa)) {
    if (daftar.some(j => j.startsWith(angka))) continue;
    const nomorAsli = await nomorDariLid(sock, angka + '@lid');
    if (nomorAsli) {
      hasil = hasil.split('@' + angka).join('@' + nomorAsli.split('@')[0]);
      tambah(nomorAsli);
    }
  }
  return { teks: hasil, mentions: daftar };
}

module.exports.rapikanTeksTag = rapikanTeksTag;
