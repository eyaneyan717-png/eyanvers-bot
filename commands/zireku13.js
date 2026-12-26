'use strict';
/* ============================================================================
 * ZIREKU GELOMBANG 13 — Manga & Komik (48 nama katalog).
 *
 * Sumber: **MangaDex API publik** (tanpa API key). Diuji 2026-12-10:
 *   GET https://api.mangadex.org/manga?title=naruto  → 200 JSON
 *   (catatan: MangaDex menolak user-agent browser; harus tanpa UA Chrome)
 *
 * Nama perintah mengikuti katalog Zireku (komiku-, komikcast-, komikindo-,
 * komikstation-, mangaku-, mangasusuku-, jagoanmanga-, komik6-, mangatoon-,
 * cosmictoon-, luvyaa-, mangadex-), tetapi datanya dari MangaDex — disebut
 * apa adanya di caption supaya tidak menipu.
 *
 * Aksi yang didukung tiap "situs": search, latest, popular, detail, chapters,
 * read, genres, home, schedule.
 * ========================================================================== */
const cfg = require('../config');
const gambar = require('../lib/gambar');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const GARIS = '────────────────────';
const API = 'https://api.mangadex.org';
const UP = 'https://uploads.mangadex.org';

async function j(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { accept: '*/*' } });
    if (!r.ok) return { error: `HTTP ${r.status}` };
    return await r.json();
  } catch (e) { return { error: e.name === 'AbortError' ? 'waktu habis' : e.message }; }
  finally { clearTimeout(t); }
}

const sampul = (manga) => {
  const cov = (manga.relationships || []).find((r) => r.type === 'cover_art');
  const nama = cov && cov.attributes && cov.attributes.fileName;
  return nama ? `${UP}/covers/${manga.id}/${nama}.512.jpg` : null;
};
const judulManga = (manga) => {
  const t = manga.attributes.title || {};
  return t.id || t.en || Object.values(t)[0] || '(tanpa judul)';
};
const ringkas = (manga, i) => {
  const a = manga.attributes || {};
  const tahun = a.year ? ` (${a.year})` : '';
  const status = a.status ? ` · ${a.status}` : '';
  return `${i + 1}. *${judulManga(manga)}*${tahun}${status}\n   id: ${manga.id}`;
};

/* ------------------------------ aksi mesin ------------------------------- */
async function cari(q, batas = 6) {
  const url = `${API}/manga?title=${encodeURIComponent(q)}&limit=${batas}&includes[]=cover_art` +
    '&contentRating[]=safe&contentRating[]=suggestive&order[relevance]=desc';
  const r = await j(url);
  if (r.error) return { error: r.error };
  const data = r.data || [];
  return { list: data, teks: data.length ? data.map(ringkas).join('\n') : 'Tidak ada hasil.' };
}

async function daftar(urut, batas = 8) {
  const url = `${API}/manga?limit=${batas}&includes[]=cover_art&contentRating[]=safe&contentRating[]=suggestive&${urut}`;
  const r = await j(url);
  if (r.error) return { error: r.error };
  const data = r.data || [];
  return { list: data, teks: data.length ? data.map(ringkas).join('\n') : 'Tidak ada data.' };
}

async function detail(id) {
  const r = await j(`${API}/manga/${id}?includes[]=cover_art&includes[]=author&includes[]=artist`);
  if (r.error || !r.data) return { error: r.error || 'tidak ditemukan' };
  const a = r.data.attributes || {};
  const penulis = (r.data.relationships || []).filter((x) => x.type === 'author' || x.type === 'artist')
    .map((x) => x.attributes && x.attributes.name).filter(Boolean).join(', ');
  const desc = String((a.description && (a.description.id || a.description.en)) || '').replace(/\[.*?\]/g, '').slice(0, 700);
  return {
    teks:
      `📖 *${judulManga(r.data)}*\n${GARIS}\n` +
      (penulis ? `✍️ ${penulis}\n` : '') +
      `📅 ${a.year || '-'} · ${a.status || '-'}\n` +
      `🏷️ ${(a.tags || []).slice(0, 6).map((t) => t.attributes.name.en).join(', ') || '-'}\n\n` +
      `${desc || '(tanpa sinopsis)'}\n\n` +
      `Baca: *${P()}mangadex-chapters ${r.data.id}*`,
    gambar: sampul(r.data),
    id: r.data.id,
  };
}

async function chapters(id, batas = 12) {
  /* coba Indonesia dulu, lalu Inggris; tanpa filter pages karena feed sering
     mengirim 0 padahal halamannya ada */
  let r = await j(`${API}/manga/${id}/feed?limit=${batas}&translatedLanguage[]=id&order[chapter]=desc`);
  if (!r.error && !(r.data || []).length) {
    r = await j(`${API}/manga/${id}/feed?limit=${batas}&translatedLanguage[]=en&order[chapter]=desc`);
  }
  if (!r.error && !(r.data || []).length) {
    r = await j(`${API}/manga/${id}/feed?limit=${batas}&order[chapter]=desc`);
  }
  if (r.error) return { error: r.error };
  const data = (r.data || []).filter((c) => c.attributes);
  if (!data.length) return { teks: 'Belum ada chapter yang bisa dibaca untuk judul ini.' };
  return {
    teks: `📚 *DAFTAR CHAPTER*\n${GARIS}\n` + data.map((c, i) => {
      const a = c.attributes;
      return `${i + 1}. Ch. ${a.chapter || '?'}${a.title ? ' — ' + a.title : ''} [${a.translatedLanguage}]`;
    }).join('\n') + `\n\nBaca: *${P()}mangadex-read <id chapter>*\n` + data.slice(0, 6).map((c, i) => `${i + 1}. ${c.id}`).join('\n')
  };
}

async function baca(chapterId, sock, m) {
  const r = await j(`${API}/at-home/server/${chapterId}`);
  if (r.error || !r.baseUrl) return { error: 'chapter tidak bisa dibuka' };
  const hash = r.chapter && r.chapter.hash;
  let data = (r.chapter && r.chapter.data) || [];
  let jalur = 'data';
  if (!data.length && r.chapter && (r.chapter.dataSaver || []).length) {
    data = r.chapter.dataSaver; jalur = 'data-saver';
  }
  if (!hash || !data.length) {
    return { error: 'halaman chapter ini tidak disediakan server (judul berlisensi)' };
  }
  const halaman = data.slice(0, 5).map((f) => `${r.baseUrl}/${jalur}/${hash}/${f}`);
  let terkirim = 0;
  for (const url of halaman) {
    try {
      const ctl = new AbortController();
      const tt = setTimeout(() => ctl.abort(), 20000);
      const res = await fetch(url, { signal: ctl.signal, headers: { accept: '*/*' } });
      clearTimeout(tt);
      if (!res.ok) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      await sock.sendMessage(m.chat, { image: buf, caption: terkirim === 0 ? `📖 Halaman 1–${halaman.length} dari ${data.length}` : '' }, { quoted: m.raw });
      terkirim++;
    } catch (_) {}
  }
  return { terkirim, total: data.length };
}

/* --------------------------- pendaftaran perintah ------------------------ */
const katalogPerintah = [];

function daftarPerintah(nama, aksi, label) {
  const contoh = {
    search: 'naruto',
    detail: '<id manga>',
    chapters: '<id manga>',
    read: '<id chapter>',
    genres: '',
    home: '',
    latest: '',
    popular: '',
    schedule: '',
  }[aksi] || '';
  katalogPerintah.push({
    name: nama, category: aksi === 'read' ? 'manga' : 'manga',
    desc: `📖 ${label}`,
    usage: `${P()}${nama}${contoh ? ' ' + contoh : ''}`,
    async run({ sock, m, arg }) {
      const isi = String(arg || '').trim();
      if (aksi === 'search') {
        if (!isi) return m.reply(`📖 Contoh: *${P()}${nama} naruto*`);
        await m.react('📖');
        const r = await cari(isi);
        if (r.error) return m.reply('⚠️ Katalog manga sedang tidak bisa diakses: ' + r.error);
        return m.reply(`📖 *HASIL: ${isi}*\n${GARIS}\n${r.teks}\n\nDetail: *${P()}${nama.replace(/search$/, 'detail')} <id>*\n(sumber: MangaDex)`);
      }
      if (aksi === 'home' || aksi === 'popular') {
        const r = await daftar('order[followedCount]=desc');
        if (r.error) return m.reply('⚠️ ' + r.error);
        return m.reply(`📖 *TERPOPULER*\n${GARIS}\n${r.teks}\n\n(sumber: MangaDex)`);
      }
      if (aksi === 'latest' || aksi === 'schedule') {
        const r = await daftar('order[latestUploadedChapter]=desc');
        if (r.error) return m.reply('⚠️ ' + r.error);
        return m.reply(`📖 *UPDATE TERBARU*\n${GARIS}\n${r.teks}\n\n(sumber: MangaDex)`);
      }
      if (aksi === 'genres') {
        const r = await j(`${API}/manga/tag`);
        if (r.error) return m.reply('⚠️ ' + r.error);
        const tag = (r.data || []).map((t) => t.attributes.name.en).sort();
        return m.reply(`📖 *GENRE* (${tag.length})\n${GARIS}\n${tag.join(' · ')}`);
      }
      if (aksi === 'detail') {
        if (!/^[0-9a-f-]{36}$/i.test(isi)) return m.reply(`📖 Contoh: *${P()}${nama} 275c3ee8-bdeb-40b5-9d7e-2f2a0d4a1d75*`);
        const d = await detail(isi);
        if (d.error) return m.reply('⚠️ ' + d.error);
        if (d.gambar) {
          return sock.sendMessage(m.chat, { ...(await gambar.mediaGambar(d.gambar)), caption: d.teks }, { quoted: m.raw });
        }
        return m.reply(d.teks);
      }
      if (aksi === 'chapters') {
        if (!/^[0-9a-f-]{36}$/i.test(isi)) return m.reply(`📖 Butuh id manga. Cari dulu: *${P()}${nama.replace(/chapters$/, 'search')} naruto*`);
        const r = await chapters(isi);
        if (r.error) return m.reply('⚠️ ' + r.error);
        return m.reply(r.teks);
      }
      if (aksi === 'read') {
        if (!/^[0-9a-f-]{36}$/i.test(isi)) return m.reply(`📖 Butuh id chapter (lihat daftar chapter).`);
        await m.react('📖');
        const r = await baca(isi, sock, m);
        if (r.error) return m.reply('⚠️ ' + r.error);
        if (!r.terkirim) return m.reply('⚠️ Halaman chapter gagal diunduh.');
        return m.reply(`📖 ${r.terkirim} halaman terkirim (dari ${r.total}).`);
      }
      return m.reply('📖 Aksi tidak dikenal.');
    }
  });
}

/* situs-situs di katalog → aksi yang sama (data MangaDex) */
const SITUS = {
  mangadex: ['search', 'detail', 'chapters', 'read', 'latest', 'popular'],
  komiku: ['search', 'latest'],
  komikcast: ['search', 'detail', 'genres'],
  komikindo: ['search', 'latest', 'info'],
  komikstation: ['detail', 'read', 'trending'],
  mangaku: ['search', 'home', 'detail'],
  mangasusuku: ['search', 'home', 'genres', 'detail'],
  jagoanmanga: ['search', 'home', 'schedule'],
  komik6: ['search', 'latest', 'popular', 'genres'],
  mangatoon: ['search', 'home', 'genres'],
  cosmictoon: ['search', 'home', 'genre'],
  luvyaa: ['search', 'home', 'genres', 'detail'],
};
const PADANAN = {
  home: 'home', info: 'detail', genre: 'genres', genres: 'genres', trending: 'popular',
};
for (const [situs, aksi] of Object.entries(SITUS)) {
  for (const a of aksi) {
    const tujuan = PADANAN[a] || a;
    const nama = a === 'info' ? `${situs}-info` : a === 'genre' ? `${situs}-genre` : `${situs}-${a}`;
    const label = `${situs} ${tujuan === 'search' ? 'cari manga' : tujuan === 'detail' ? 'detail manga' : tujuan === 'chapters' ? 'daftar chapter' : tujuan === 'read' ? 'baca chapter (kirim halaman)' : tujuan === 'latest' ? 'rilis terbaru' : tujuan === 'popular' ? 'terpopuler' : tujuan === 'home' ? 'beranda pilihan' : tujuan === 'genres' ? 'daftar genre' : 'jadwal rilis'}`;
    daftarPerintah(nama, tujuan, label);
  }
}

/* judul tambahan yang ada di katalog tapi tidak butuh nama situs */
daftarPerintah('manga', 'search', 'cari manga (umum)');
daftarPerintah('komik', 'search', 'cari komik (umum)');

module.exports = { category: 'manga', commands: katalogPerintah };
