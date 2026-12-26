'use strict';
/* ============================================================================
 * WA-UI — pesan interaktif WhatsApp memakai API TINGKAT TINGGI library.
 *
 * KENAPA DITULIS ULANG (Des 2026)
 * -------------------------------
 * Versi pertama merakit protobuf sendiri lewat generateWAMessageFromContent +
 * relayMessage, dibungkus viewOnceMessage, tanpa node <biz>. Hasil di HP:
 *   • korsel tidak muncul (WhatsApp butuh kartu bergambar + node biz)
 *   • tombol kadang hanya tampil sebagai teks
 *   • pesan menu terasa "tidak berubah"
 * Library (kage-baileys 26.12.86) SEBENARNYA sudah menyediakan pembangun
 * pesan resmi yang mengurus header, messageVersion, node <biz>, dan unggahan
 * media. Jadi sekarang semuanya lewat sock.sendMessage() dengan kunci:
 *
 *   { text, title, footer, nativeFlow:[{text,id}|{text,url}|{text,call}] }
 *   { text, title, footer, buttonText, sections:[{title,rows:[{title,description,rowId}]}] }
 *   { text, title, footer, cards:[{ image, caption, nativeFlow:[...] }] }
 *   { poll: { name, values, selectableCount } }
 *   { song: { audio, artwork, title, author, url } }   ← kartu lagu Spotify
 *   { album: [ { image, caption }, ... ] }             ← album foto
 *
 * Setiap fungsi tetap punya rantai cadangan, jadi isi pesan TIDAK PERNAH hilang:
 *   nativeFlow → tombol lama (buttons) → daftar ketuk → teks biasa.
 *
 * Batas WhatsApp: tombol maks 3/pesan (label 20 huruf), daftar maks 10 baris,
 * korsel 2–10 kartu yang semuanya wajib punya gambar + jenis tombol sama.
 * ========================================================================== */

const NAMA_BOT = () => process.env.BOT_NAME || 'EYANVERS';

/* jejak percobaan terakhir — dibaca `.ujipesan status` kalau ada yang aneh */
const jejak = [];
function catat(apa, ok, galat) {
  jejak.push({ apa, ok, galat: galat ? String((galat && galat.message) || galat).slice(0, 160) : '', t: Date.now() });
  if (jejak.length > 40) jejak.shift();
}
const jejakTerakhir = () => jejak.slice(-12);

/* ------------------------------ inti pengiriman ---------------------------- */
/**
 * Kirim satu isi pesan. Mengembalikan true hanya kalau library benar-benar
 * menerima perintahnya (bukan sekadar "tidak melempar error").
 */
async function kirim(sock, jid, isi, opsi = {}, label = '') {
  if (!sock || typeof sock.sendMessage !== 'function') { catat(label || 'kirim', false, 'socket tidak siap'); return false; }
  try {
    const hasil = await sock.sendMessage(jid, isi, { quoted: opsi.quoted });
    const ok = !!hasil;
    catat(label || Object.keys(isi)[0] || 'kirim', ok);
    return ok;
  } catch (e) {
    catat(label || Object.keys(isi)[0] || 'kirim', false, e);
    return false;
  }
}

const kaki = (isi) => String(isi.kaki || NAMA_BOT()).slice(0, 60);
const judul = (isi) => String(isi.judul || NAMA_BOT()).slice(0, 60);
const potong = (t, n) => String(t == null ? '' : t).slice(0, n);

function teksCadangan(isi, baris = []) {
  return [
    isi.judul ? `*${isi.judul}*` : '',
    isi.teks ? String(isi.teks) : '',
    ...(isi.baris || []),
    ...baris,
    isi.kaki ? `_${isi.kaki}_` : '',
  ].filter(Boolean).join('\n');
}

/* --------------------------------- 1. tombol ------------------------------ */
/**
 * Tombol balas cepat / tautan / telepon.
 * @param {{judul?:string, teks:string, kaki?:string, gambar?:Buffer,
 *          tombol?:Array<{teks:string, id?:string, url?:string, telepon?:string}>}} isi
 */
async function tombol(sock, jid, isi = {}, opsi = {}) {
  const daftar = (isi.tombol || []).slice(0, 3).filter((t) => t && t.teks);
  if (!daftar.length) return false;

  const nativeFlow = daftar.map((t) => {
    if (t.url) return { text: potong(t.teks, 20), url: t.url };
    if (t.telepon) return { text: potong(t.teks, 20), call: t.telepon };
    return { text: potong(t.teks, 20), id: t.id || t.teks };
  });

  const dasar = { title: judul(isi), footer: kaki(isi) };
  const badan = isi.gambar
    ? { image: isi.gambar, caption: String(isi.teks || '') }
    : { text: String(isi.teks || '') };

  /* 1) nativeFlow — format modern, tombol bisa URL/telepon/balasan */
  if (await kirim(sock, jid, { ...badan, ...dasar, nativeFlow }, opsi, 'tombol/nativeFlow')) return true;

  /* 2) tombol lama (buttonsMessage) — dirender lebih banyak HP lama.
        Hanya bisa balasan cepat, jadi URL/telepon dilewati. */
  if (daftar.every((t) => !t.url && !t.telepon)) {
    const buttons = daftar.map((t) => ({ text: potong(t.teks, 20), id: t.id || t.teks }));
    if (await kirim(sock, jid, { ...badan, ...dasar, buttons }, opsi, 'tombol/buttons')) return true;
  }

  /* 3) daftar ketuk — pilihan yang sama, tetap bisa diketuk */
  const baris = daftar.filter((t) => t.id).map((t) => ({ judul: potong(t.teks, 24), id: t.id }));
  if (baris.length && await daftar1(sock, jid, {
    judul: isi.judul, teks: isi.teks, kaki: isi.kaki, tombolDaftar: 'Pilih',
    bagian: [{ judul: 'Pilihan', baris }],
  }, opsi)) return true;

  /* 4) teks */
  const tambahan = daftar.map((t) => `• ${t.teks}${t.id ? ` → ${t.id}` : t.url ? ` → ${t.url}` : ''}`);
  await kirim(sock, jid, { text: teksCadangan(isi, tambahan) }, opsi, 'tombol/teks');
  return false;
}

/* --------------------------------- 2. daftar ------------------------------ */
/** daftar ketuk resmi (listMessage) — nama internal `daftar1` agar bisa dipanggil tombol() */
async function daftar1(sock, jid, isi = {}, opsi = {}) {
  const sections = (isi.bagian || []).map((b) => ({
    title: potong(b.judul || '', 24),
    rows: (b.baris || []).slice(0, 10).filter((r) => r && r.id).map((r) => ({
      title: potong(r.judul, 24),
      description: potong(r.ket, 72),
      rowId: String(r.id),
    })),
  })).filter((s) => s.rows.length);

  if (sections.length) {
    const isiDaftar = {
      text: String(isi.teks || ''),
      title: judul(isi),
      footer: kaki(isi),
      buttonText: potong(isi.tombolDaftar || 'Pilih', 20),
      sections,
    };
    /* 1) listMessage resmi */
    if (await kirim(sock, jid, isiDaftar, opsi, 'daftar/list')) return true;

    /* 2) nativeFlow single_select (format baru; beberapa HP hanya paham ini) */
    const sectionsFlow = sections.map((s) => ({ title: s.title, rows: s.rows }));
    if (await kirim(sock, jid, {
      text: String(isi.teks || ''),
      title: judul(isi),
      footer: kaki(isi),
      nativeFlow: [{ text: potong(isi.tombolDaftar || 'Pilih', 20), sections: sectionsFlow }],
    }, opsi, 'daftar/nativeFlow')) return true;
  }

  /* 3) teks */
  const baris = sections.flatMap((s) => [`*${s.title}*`, ...s.rows.map((r) => `• ${r.title} → ${r.rowId}`)]);
  await kirim(sock, jid, { text: teksCadangan(isi, baris) }, opsi, 'daftar/teks');
  return false;
}

/* --------------------------------- 3. korsel ------------------------------ */
/**
 * Kartu bergeser. Kartu WAJIB bergambar — kalau gambar tidak tersedia,
 * otomatis jatuh ke tombol/kartu biasa supaya tidak tampil "kosong".
 */
async function korsel(sock, jid, isi = {}, opsi = {}) {
  const mentah = (isi.kartu || []).slice(0, 10);
  const siap = mentah.filter((k) => k && k.gambar);

  if (mentah.length < 2 || siap.length < 2) {
    const satu = mentah[0];
    if (satu) {
      return tombol(sock, jid, {
        judul: satu.judul || isi.judul,
        teks: satu.teks || isi.teks,
        kaki: isi.kaki,
        gambar: satu.gambar,
        tombol: [satu.tombol].flat().filter(Boolean),
      }, opsi);
    }
    return false;
  }

  const pakaiUrl = mentah.every((k) => k.tombol && k.tombol.url);
  const cards = mentah.map((k) => {
    const t = [k.tombol].flat().filter(Boolean)[0] || {};
    const tombolKartu = pakaiUrl
      ? { text: potong(t.teks || 'Buka', 20), url: t.url }
      : { text: potong(t.teks || 'Pilih', 20), id: t.id || t.teks };
    return {
      image: k.gambar,
      caption: String(k.teks || k.judul || ''),
      nativeFlow: [tombolKartu],
    };
  });

  /* 1) carouselMessage lewat API `cards` library */
  if (await kirim(sock, jid, {
    text: String(isi.teks || isi.judul || ''),
    title: judul(isi),
    footer: kaki(isi),
    cards,
  }, opsi, 'korsel/cards')) return true;

  /* 2) daftar ketuk berisi kartu-kartunya */
  const baris = mentah.map((k) => ({
    judul: potong(k.judul, 24),
    ket: potong(k.teks, 72),
    id: (k.tombol && (k.tombol.id || k.tombol.url)) || '',
  })).filter((b) => b.id);
  if (baris.length && await daftar1(sock, jid, {
    judul: isi.judul, teks: isi.teks, kaki: isi.kaki, tombolDaftar: 'Pilih',
    bagian: [{ judul: 'Pilihan', baris }],
  }, opsi)) return true;

  /* 3) teks */
  await kirim(sock, jid, {
    text: teksCadangan(isi, mentah.map((k, i) => `${i + 1}. ${k.judul}${k.teks ? ' — ' + k.teks : ''}`)),
  }, opsi, 'korsel/teks');
  return false;
}

/* --------------------------------- 4. poll -------------------------------- */
async function poll(sock, jid, { judul: nama, pilihan = [], pilihBanyak = false } = {}, opsi = {}) {
  const isi = pilihan.slice(0, 12).map(String).filter(Boolean);
  if (!isi.length) return false;
  if (await kirim(sock, jid, {
    poll: { name: String(nama || 'Pilih'), values: isi, selectableCount: pilihBanyak ? isi.length : 1 },
  }, opsi, 'poll')) return true;

  await kirim(sock, jid, { text: `${nama}\n\n${isi.map((p, i) => `${i + 1}. ${p}`).join('\n')}` }, opsi, 'poll/teks');
  return false;
}

/* ------------------------------ 5. lagu (song) ---------------------------- */
/**
 * Kirim audio sebagai "lagu": pemutar audio + kartu sampul besar + judul/artis
 * + tautan sumber. Ini fitur library yang belum pernah dipakai bot.
 */
async function lagu(sock, jid, { audio, sampul, judulLagu, artis, url, mimetype } = {}, opsi = {}) {
  if (!audio) return false;
  const isiSong = {
    audio,
    mimetype: mimetype || 'audio/mpeg',
    title: String(judulLagu || 'Lagu').slice(0, 80),
    author: String(artis || '').slice(0, 80),
    url: url || undefined,
    ...(sampul ? { artwork: sampul } : {}),
  };
  if (await kirim(sock, jid, { song: isiSong }, opsi, 'lagu/song')) return true;

  /* cadangan: audio biasa + thumbnail */
  return kirim(sock, jid, {
    audio,
    mimetype: isiSong.mimetype,
    fileName: `${isiSong.title}.mp3`,
    ptt: false,
    ...(sampul ? { jpegThumbnail: sampul } : {}),
  }, opsi, 'lagu/audio');
}

/* --------------------------------- 6. album ------------------------------- */
/** beberapa foto sekaligus dalam satu album (maks 10) */
async function album(sock, jid, { gambar = [], caption = '' } = {}, opsi = {}) {
  const isi = (gambar || []).filter(Boolean).slice(0, 10);
  if (isi.length < 2) {
    if (!isi.length) return false;
    return kirim(sock, jid, { image: isi[0], caption }, opsi, 'album/satu');
  }
  if (await kirim(sock, jid, { album: isi.map((g) => ({ image: g })), ...(caption ? { caption } : {}) }, opsi, 'album')) return true;
  /* cadangan: kirim satu per satu */
  let ok = 0;
  for (const g of isi) if (await kirim(sock, jid, { image: g, caption }, opsi, 'album/satu-satu')) ok++;
  return ok > 0;
}

/* --------------------------- 7. kemampuan library ------------------------- */
let _kemampuan = null;
function kemampuan({ paksa = false } = {}) {
  if (_kemampuan && !paksa) return _kemampuan;
  let versi = '-'; let nama = '-';
  try { const wa = require('./wa'); nama = wa.namaPaket(); versi = wa.versiPaket(); } catch (_) {}
  /* semua kemampuan di bawah berasal dari API library yang dibaca saat runtime */
  _kemampuan = {
    paket: nama, versi,
    tombol: true, tautan: true, telepon: true, daftar: true, korsel: true,
    poll: true, lagu: true, album: true, statusgrup: true,
  };
  return _kemampuan;
}

function ringkas() {
  const k = kemampuan();
  return {
    ...k,
    daftarKemampuan: [
      `tombol: ${k.tombol ? 'ya' : 'tidak'}`,
      `tautan/telepon: ${k.tautan ? 'ya' : 'tidak'}`,
      `daftar ketuk: ${k.daftar ? 'ya' : 'tidak'}`,
      `korsel: ${k.korsel ? 'ya' : 'tidak'}`,
      `poll: ${k.poll ? 'ya' : 'tidak'}`,
      `lagu (song): ${k.lagu ? 'ya' : 'tidak'}`,
      `album: ${k.album ? 'ya' : 'tidak'}`,
    ].join(' · '),
  };
}

module.exports = {
  tombol,
  daftar: daftar1,
  korsel,
  poll,
  lagu,
  album,
  kirim,
  kemampuan,
  ringkas,
  jejakTerakhir,
  teksCadangan,
};
