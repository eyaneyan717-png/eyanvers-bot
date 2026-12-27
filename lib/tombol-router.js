'use strict';
/* ============================================================================
 * TOMBOL-ROUTER — SATU-SATUNYA tempat menerjemahkan "tap tombol" menjadi
 * perintah bot.
 *
 * Kenapa dibuat: dulu terjemahan id tombol ditulis TIGA kali (index.js jalur
 * tombol, jalur poll yang kini sudah dibuang, dan modul poll lama) dengan aturan yang berbeda
 * sedikit-sedikit. Akibatnya banyak tombol yang jalan di satu jalur tapi mati
 * di jalur lain, dan audit tidak bisa memeriksa "apakah tombol ini hidup?"
 * karena tidak ada satu pun kode yang menjadi acuan.
 *
 * Sekarang index.js DAN tools/audit-tombol.js memakai modul ini, jadi:
 *   • id yang dianggap hidup oleh audit = id yang benar-benar dijalankan bot
 *   • tidak ada lagi aturan ganda yang bisa menyimpang
 *
 * Aturan (urut):
 *   1. "hal:2:game"          -> ".menu game 2"        (navigasi halaman)
 *   2. ".menu game"          -> perintah menu, args game
 *   3. "menu game"           -> tambah prefix jadi perintah menu
 *   4. "1" / "12"            -> jenis "angka" (jalur balas angka menu/game)
 *   5. selain itu            -> dianggap perintah biasa
 * ========================================================================== */

const PREFIX = () => (require('../config').prefix || ['.']);

/** buka pembungkus pesan (viewOnce / ephemeral / dokumen) supaya isinya terbaca */
function buka(isi) {
  let s = isi || {};
  for (let i = 0; i < 4; i++) {
    if (s.viewOnceMessage) s = s.viewOnceMessage.message || s;
    else if (s.viewOnceMessageV2) s = s.viewOnceMessageV2.message || s;
    else if (s.ephemeralMessage) s = s.ephemeralMessage.message || s;
    else if (s.documentWithCaptionMessage) s = s.documentWithCaptionMessage.message || s;
    else if (s.botForwardedMessage) s = s.botForwardedMessage.message || s;
    else break;
  }
  if (s.editedMessage) s = s.editedMessage.message || s;
  return s;
}

/** ambil id dari paramsJson (bentuknya bisa beda-beda antar versi WA) */
function dariParams(raw) {
  if (!raw) return null;
  try {
    const j = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!j) return null;
    if (j.id && typeof j.id === 'object' && j.id.id) return String(j.id.id);   // {id:{id:...}}
    const v = j.id || j.selectedId || j.selectedRowId || j.buttonId
      || j.value || j.rowId || j.singleSelectReply?.selectedRowId;
    return v == null ? null : String(v);
  } catch (_) { return null; }
}

/**
 * Cari id tombol yang diketuk user.
 * @returns {{id:string, jenis:string}|null}
 */
function ambilIdTombol(pesanMentah) {
  const isi = buka(pesanMentah);
  if (!isi) return null;

  /* 1. nativeFlow (quick_reply / single_select / cta_*) */
  const nf = isi.nativeFlowResponseMessage
    || isi.interactiveResponseMessage?.nativeFlowResponseMessage;
  const dariNf = dariParams(nf && (nf.paramsJson || nf.params));
  if (dariNf) return { id: dariNf, jenis: 'nativeFlow' };

  /* beberapa WA mengirim balasan tombol sebagai body teks berisi JSON */
  const bodyJson = dariParams(isi.interactiveResponseMessage?.body?.text);
  if (bodyJson) return { id: bodyJson, jenis: 'nativeFlow-body' };

  /* 2. tombol legacy */
  if (isi.buttonsResponseMessage?.selectedButtonId) {
    return { id: String(isi.buttonsResponseMessage.selectedButtonId), jenis: 'buttons' };
  }
  /* 3. template button */
  if (isi.templateButtonReplyMessage?.selectedId) {
    return { id: String(isi.templateButtonReplyMessage.selectedId), jenis: 'template' };
  }
  /* 4. daftar (list) */
  const row = isi.listResponseMessage?.singleSelectReply?.selectedRowId
    || isi.listMessage?.singleSelectReply?.selectedRowId
    || isi.listResponseMessage?.singleSelectReply?.selectedRowId;
  if (row) return { id: String(row), jenis: 'list' };

  /* 4b. tombol "section" gaya baru (singleSelectReply di level atas) */
  const row2 = isi.singleSelectReply?.selectedRowId;
  if (row2) return { id: String(row2), jenis: 'list' };

  return null;
}

/** apakah id hanya angka? (dipakai jalur balas angka menu/game) */
const hanyaAngka = (id) => /^\d{1,3}$/.test(String(id || '').trim());

/**
 * Terjemahkan id tombol menjadi perintah.
 * @param {string} id
 * @param {string[]} [prefix]
 * @returns {{jenis:'perintah'|'angka'|'kosong', perintah?:string, args?:string[],
 *            teks?:string, prefix?:string}}
 */
function rute(id, prefix) {
  const pfx = Array.isArray(prefix) && prefix.length ? prefix : PREFIX();
  let teks = String(id == null ? '' : id).trim();
  if (!teks) return { jenis: 'kosong' };

  /* 1. navigasi halaman panel: hal:2:game */
  const mHal = teks.match(/^hal:(\d+)(?::(.+))?$/);
  if (mHal) {
    teks = `${pfx[0]}menu ${(mHal[2] || '').trim() || ''} ${mHal[1]}`.replace(/\s+/g, ' ').trim();
  }

  /* 2. balasan angka (menu bernomor / panel uno / spotify) */
  if (hanyaAngka(teks)) return { jenis: 'angka', angka: Number(teks), teks };

  /* 3. prefix: pakai yang paling panjang cocok, kalau tidak ada tambahkan */
  let pakai = pfx.find((p) => p && teks.startsWith(p)) || '';
  if (!pakai) {
    teks = pfx[0] + teks.replace(/^[./!?#]+/, '').replace(/^[\s]+/, '');
    pakai = pfx[0];
  }
  const isi = teks.slice(pakai.length).trim();
  const bagian = isi.split(/\s+/).filter(Boolean);
  if (!bagian.length) return { jenis: 'kosong', teks };
  return {
    jenis: 'perintah',
    perintah: bagian[0].toLowerCase(),
    args: bagian.slice(1),
    teks,
    prefix: pakai,
  };
}

/**
 * Tempelkan aksi tombol/poll ke objek `m` yang SUDAH di-serialize.
 * Semua guard (owner, maintenance, admin grup, premium) jadi berlaku sama
 * seperti user mengetik perintahnya.
 * @param {{jenis:'tombol'|'poll', id?:string, command?:string, args?:string[]}} aksi
 * @param {object} m  objek pesan hasil serialize
 * @param {{registry:Map, prefix?:string[]}} opsi
 * @returns {{jenis:'perintah'|'angka'|'mati', perintah?:string, args?:string[], id?:string, teks?:string}}
 */
function tempelkanKeM(aksi, m, { registry, prefix } = {}) {
  const pfx = Array.isArray(prefix) && prefix.length ? prefix : PREFIX();
  if (!aksi || !m) return { jenis: 'mati', id: '', teks: '' };

  if (aksi.jenis === 'poll') {
    const perintah = String(aksi.command || '').toLowerCase();
    const args = Array.isArray(aksi.args) ? aksi.args : [];
    if (!perintah || (registry && !registry.get(perintah))) return { jenis: 'mati', id: perintah, teks: perintah };
    m.command = perintah;
    m.args = args;
    m.arg = args.join(' ');
    m.prefix = pfx[0];
    return { jenis: 'perintah', perintah, args };
  }

  const hasil = rute(aksi.id, pfx);
  if (hasil.jenis === 'angka') {
    m.text = String(hasil.angka);
    return { jenis: 'angka', angka: hasil.angka, id: aksi.id };
  }
  if (hasil.jenis === 'perintah' && registry && registry.get(hasil.perintah)) {
    m.command = hasil.perintah;
    m.args = hasil.args;
    m.arg = hasil.args.join(' ');
    m.prefix = hasil.prefix || pfx[0];
    return { jenis: 'perintah', perintah: hasil.perintah, args: hasil.args, teks: hasil.teks };
  }
  return { jenis: 'mati', id: aksi.id, teks: hasil.teks || '' };
}

/* Catatan: `jenis:'poll'` masih didukung tempelkanKeM demi kompatibilitas,
   tetapi index.js TIDAK lagi membacanya — poll tidak dipakai sebagai tombol. */

module.exports = { ambilIdTombol, rute, hanyaAngka, buka, dariParams, tempelkanKeM };
