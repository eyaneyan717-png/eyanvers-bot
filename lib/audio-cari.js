'use strict';
/* ============================================================================
 * AUDIO-CARI — potongan lagu 30 detik dari BEBERAPA sumber, tanpa API key.
 *
 * Kenapa perlu: Spotify menghapus `preview_url` untuk app Web API baru
 * (kebijakan sejak akhir 2024). Artinya walau app-mu tier Business, banyak
 * lagu tidak punya audio. Modul ini mencoba berurutan sampai dapat:
 *
 *   1. iTunes / Apple Music  — `itunes.apple.com/search` (m4a, 30 dtk)
 *   2. Deezer                — `api.deezer.com/search`   (mp3, 30 dtk)
 *   3. Napster (Rhapsody)    — cadangan terakhir
 *
 * Semua gratis dan tanpa kunci. Hasilnya: { url, sumber, mime } atau null.
 * ========================================================================== */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36';
const TIMEOUT = 12000;

async function jemput(url) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': UA, accept: 'application/json' } });
    if (!r.ok) return null;
    return await r.json();
  } catch (_) { return null; } finally { clearTimeout(t); }
}

/** normalisasi supaya pencocokan judul tidak meleset karena tanda baca */
const rapi = (t) => String(t || '')
  .toLowerCase()
  .replace(/\((?:feat|ft|with)[^)]*\)/g, ' ')
  .replace(/\[[^\]]*\]/g, ' ')
  .replace(/[^a-z0-9 ]+/g, ' ')
  .replace(/\s+/g, ' ')
  .trim();

/** skor kecocokan 0..1 antara lagu yang dicari dan hasil pencarian */
function cocok(lagu, kandidat) {
  const j = rapi(lagu.judul);
  const a = rapi(lagu.artis).split(' ')[0] || '';
  const kj = rapi(kandidat.judul);
  const ka = rapi(kandidat.artis);
  let skor = 0;
  if (kj === j) skor += 0.6;
  else if (kj.includes(j) || j.includes(kj)) skor += 0.4;
  else {
    const kataJ = new Set(j.split(' ').filter((x) => x.length > 2));
    const kataK = new Set(kj.split(' ').filter((x) => x.length > 2));
    let sama = 0;
    for (const k of kataJ) if (kataK.has(k)) sama++;
    skor += kataJ.size ? (sama / kataJ.size) * 0.4 : 0;
  }
  if (a && ka.includes(a)) skor += 0.4;
  return skor;
}

/* ------------------------------- 1. iTunes ------------------------------- */
async function dariItunes(lagu) {
  const q = `${lagu.judul} ${lagu.artis || ''}`.trim();
  const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=8&country=ID`;
  const j = await jemput(url);
  const hasil = (j && j.results) || [];
  let terbaik = null;
  for (const r of hasil) {
    if (!r || !r.previewUrl) continue;
    const s = cocok(lagu, { judul: r.trackName, artis: r.artistName });
    if (!terbaik || s > terbaik.skor) terbaik = { skor: s, url: r.previewUrl, mime: 'audio/mp4', judul: r.trackName, artis: r.artistName };
  }
  if (terbaik && terbaik.skor >= 0.35) return { url: terbaik.url, sumber: 'iTunes', mime: terbaik.mime, cocok: terbaik.skor, judul: terbaik.judul, artis: terbaik.artis };
  return null;
}

/* -------------------------------- 2. Deezer ------------------------------ */
async function dariDeezer(lagu) {
  const q = `${lagu.judul} ${lagu.artis || ''}`.trim();
  const j = await jemput(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=8`);
  const hasil = (j && j.data) || [];
  let terbaik = null;
  for (const r of hasil) {
    const preview = r && (r.preview || '');
    if (!preview) continue;
    const s = cocok(lagu, { judul: r.title, artis: (r.artist && r.artist.name) || '' });
    if (!terbaik || s > terbaik.skor) terbaik = { skor: s, url: preview, mime: 'audio/mpeg', judul: r.title, artis: (r.artist && r.artist.name) || '' };
  }
  if (terbaik && terbaik.skor >= 0.35) return { url: terbaik.url, sumber: 'Deezer', mime: terbaik.mime, cocok: terbaik.skor, judul: terbaik.judul, artis: terbaik.artis };
  return null;
}

/* ------------------------------- 3. Napster ------------------------------ */
async function dariNapster(lagu) {
  const q = `${lagu.judul} ${lagu.artis || ''}`.trim();
  const j = await jemput(`https://api.napster.com/v2.2/search/verbose?query=${encodeURIComponent(q)}&type=track&perType=8&apikey=YTQxMjM0`);
  const hasil = (j && j.search && j.search.data && j.search.data.tracks) || [];
  let terbaik = null;
  for (const r of hasil) {
    if (!r || !r.previewURL) continue;
    const s = cocok(lagu, { judul: r.name, artis: r.artistName || '' });
    if (!terbaik || s > terbaik.skor) terbaik = { skor: s, url: r.previewURL, mime: 'audio/mpeg' };
  }
  if (terbaik && terbaik.skor >= 0.35) return { url: terbaik.url, sumber: 'Napster', mime: terbaik.mime, cocok: terbaik.skor };
  return null;
}

const SUMBER = [
  ['iTunes', dariItunes],
  ['Deezer', dariDeezer],
  ['Napster', dariNapster],
];

/**
 * Cari audio 30 detik untuk sebuah lagu dari sumber mana pun yang tersedia.
 * @param {{judul:string, artis?:string}} lagu
 * @param {{kecuali?:string[]}} opsi
 * @returns {Promise<{url:string, sumber:string, mime:string, cocok:number}|null>}
 */
async function cariAudio(lagu, { kecuali = [] } = {}) {
  if (!lagu || !lagu.judul) return null;
  for (const [nama, fn] of SUMBER) {
    if (kecuali.includes(nama)) continue;
    try {
      const hasil = await fn(lagu);
      if (hasil && hasil.url) return hasil;
    } catch (_) { /* lanjut ke sumber berikutnya */ }
  }
  return null;
}

/** unduh audio jadi Buffer (dipakai sebelum kirim pesan) */
async function unduh(url, maksByte = 12 * 1024 * 1024) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': UA } });
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    if (!buf.length || buf.length > maksByte) return null;
    return buf;
  } catch (_) { return null; } finally { clearTimeout(t); }
}

module.exports = { cariAudio, unduh, cocok, rapi, SUMBER: SUMBER.map(([n]) => n) };

/* ------------------------- pencarian lagu (alternatif) --------------------- */
/**
 * Cari daftar lagu tanpa Spotify — dipakai kalau app Spotify belum diisi
 * Client ID/Secret, kena 403, atau kuota habis. Bentuk hasilnya SAMA dengan
 * `lib/spotify.cari()` supaya sisa perintah tidak perlu diubah.
 */
async function cariDaftar(kueri, batas = 6) {
  const q = String(kueri || '').trim();
  if (!q) return [];

  /* 1) iTunes — urutan pertama: hasilnya paling akurat (artis asli di atas) */
  try {
    const j = await jemput(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=${Math.max(1, Math.min(batas, 25))}&country=ID`);
    const hasil = ((j && j.results) || []).filter((r) => r && r.trackName);
    if (hasil.length) {
      return hasil.map((r) => ({
        judul: r.trackName,
        artis: r.artistName || '',
        album: r.collectionName || '',
        menit: r.trackTimeMillis ? `${Math.floor(r.trackTimeMillis / 60000)}:${String(Math.round((r.trackTimeMillis % 60000) / 1000)).padStart(2, '0')}` : '',
        sampul: String(r.artworkUrl100 || '').replace('100x100', '500x500'),
        preview: r.previewUrl || '',
        link: r.trackViewUrl || '',
        sumber: 'iTunes',
      }));
    }
  } catch (_) {}

  /* 2) Deezer — metadata lengkap (sampul 500px, durasi, preview mp3) */
  try {
    const j = await jemput(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=${Math.max(1, Math.min(batas, 25))}`);
    const hasil = ((j && j.data) || []).filter((r) => r && r.title);
    if (hasil.length) {
      return hasil.map((r) => ({
        judul: r.title,
        artis: (r.artist && r.artist.name) || '',
        album: (r.album && r.album.title) || '',
        menit: r.duration ? `${Math.floor(r.duration / 60)}:${String(r.duration % 60).padStart(2, '0')}` : '',
        sampul: (r.album && (r.album.cover_xl || r.album.cover_big || r.album.cover_medium)) || '',
        preview: r.preview || '',
        link: r.link || '',
        sumber: 'Deezer',
      }));
    }
  } catch (_) {}

  return [];
}

module.exports.cariDaftar = cariDaftar;
