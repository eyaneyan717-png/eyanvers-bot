'use strict';
/* ============================================================================
 * SPOTIFY — data lagu langsung dari Spotify (bukan dari iTunes).
 *
 * Kenapa modul ini ada? Pemilik bot: "Spotify Live itu pakai Spotify asli".
 * Sebelumnya `.spotifylive` mengambil data dari iTunes Search, jadi judul,
 * artis, sampul, dan audionya milik Apple — bukan Spotify.
 *
 * Tiga jalur yang dipakai (urut dari paling akurat):
 *   1. SPOTIFY WEB API  — butuh Client ID + Secret (gratis, 2 menit):
 *        isi di .env  →  SPOTIFY_ID=xxxxx
 *                        SPOTIFY_SECRET=yyyyy
 *      lalu `spotify.cari('judul')` mengembalikan data resmi Spotify
 *      (nama, artis, album, sampul 640px, durasi, preview_url 30 detik).
 *   2. TOKEN ANONIM     — `open.spotify.com/get_access_token` (tanpa key).
 *      Berhasil di banyak server, diblokir di sebagian hosting (403).
 *   3. HALAMAN EMBED    — TANPA key, SELALU jalan: cukup ID/tautan lagu.
 *      `open.spotify.com/embed/track/<id>` memuat judul, artis, sampul
 *      (image-cdn Spotify) dan URL potongan 30 detik milik Spotify
 *      (`p.scdn.co/mp3-preview/...`). Jadi `.spotifylive <tautan spotify>`
 *      tetap 100% Spotify walau tidak punya API key.
 * ========================================================================== */

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36';

let KUNCI = null;          // { token, kedaluwarsa }
const CACHE = new Map();   // id/kueri -> hasil (60 detik)

function kredensial() {
  const id = process.env.SPOTIFY_ID || process.env.SPOTIFY_CLIENT_ID || '';
  const secret = process.env.SPOTIFY_SECRET || process.env.SPOTIFY_CLIENT_SECRET || '';
  return id && secret ? { id, secret } : null;
}

async function jemput(url, opsi = {}, ms = 15000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, { ...opsi, signal: ctl.signal, headers: { 'user-agent': UA, ...(opsi.headers || {}) } });
    return r;
  } finally { clearTimeout(t); }
}

/* ---------------- token ---------------- */
async function token() {
  if (KUNCI && KUNCI.token && Date.now() < KUNCI.kedaluwarsa) return KUNCI.token;

  const kred = kredensial();
  if (kred) {
    try {
      const r = await jemput('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          authorization: 'Basic ' + Buffer.from(`${kred.id}:${kred.secret}`).toString('base64'),
          'content-type': 'application/x-www-form-urlencoded',
        },
        body: 'grant_type=client_credentials',
      });
      const j = await r.json();
      if (j && j.access_token) {
        KUNCI = { token: j.access_token, kedaluwarsa: Date.now() + Math.max(60, (j.expires_in || 3600) - 120) * 1000 };
        return KUNCI.token;
      }
    } catch (_) { /* lanjut ke token anonim */ }
  }

  /* token anonim web player — tanpa key; bisa 403 di sebagian hosting */
  try {
    const r = await jemput('https://open.spotify.com/get_access_token?reason=transport&productType=web_player', {
      headers: { 'accept': 'application/json', 'app-platform': 'WebPlayer' },
    });
    if (r.ok) {
      const j = await r.json();
      if (j && j.accessToken) {
        const umur = j.accessTokenExpirationTimestampMs ? j.accessTokenExpirationTimestampMs - Date.now() - 60000 : 3000000;
        KUNCI = { token: j.accessToken, kedaluwarsa: Date.now() + Math.max(60, umur) };
        return KUNCI.token;
      }
    }
  } catch (_) {}

  /* jalur ketiga: token yang ditanam di halaman embed (tanpa key). Kuota
     token ini dipakai bersama seluruh pengguna web, jadi bisa 429 — tapi di
     sebagian server tetap jalan dan bisa dipakai untuk pencarian. */
  try {
    const r = await jemput('https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT', { headers: { accept: 'text/html' } });
    if (r.ok) {
      const html = await r.text();
      const m = html.match(/"accessToken":"([^"]{30,})"/);
      if (m) {
        KUNCI = { token: m[1], kedaluwarsa: Date.now() + 10 * 60 * 1000 };
        return KUNCI.token;
      }
    }
  } catch (_) {}
  return null;
}

const bulat = (n) => Math.round(Number(n) || 0);
const idsDari = (s) => {
  const t = String(s || '');
  const m = t.match(/track[/:]([A-Za-z0-9]{22})/) || t.match(/\b([A-Za-z0-9]{22})\b/);
  return m ? m[1] : null;
};

/* ---------------- 1. pencarian lewat Web API ---------------- */
function normalDariApi(t) {
  const artis = (t.artists || []).map((a) => a.name).join(', ');
  const img = ((t.album && t.album.images) || []).slice().sort((a, b) => (b.width || 0) - (a.width || 0))[0];
  return {
    id: t.id,
    judul: t.name,
    artis,
    album: (t.album && t.album.name) || '',
    detik: bulat((t.duration_ms || 0) / 1000),
    sampul: (img && img.url) || '',
    preview: t.preview_url || '',
    link: (t.external_urls && t.external_urls.spotify) || '',
    sumber: 'spotify',
  };
}

async function cari(q, batas = 6) {
  const kueri = String(q || '').trim();
  if (!kueri) return [];
  const kunciCache = 'cari:' + kueri.toLowerCase() + ':' + batas;
  const simpan = CACHE.get(kunciCache);
  if (simpan && Date.now() - simpan.t < 60000) return simpan.v;

  /* kalau yang diketik berupa tautan lagu → langsung data Spotify (tanpa key) */
  if (/open\.spotify\.com|spotify:track/i.test(kueri)) {
    const satu = await dariId(idsDari(kueri));
    if (satu) return [satu];
  }

  const tok = await token();
  if (tok) {
    try {
      const url = `https://api.spotify.com/v1/search?q=${encodeURIComponent(kueri)}&type=track&limit=${batas}&market=ID`;
      const r = await jemput(url, { headers: { authorization: 'Bearer ' + tok, accept: 'application/json' } });
      if (r.ok) {
        const j = await r.json();
        const list = (j.tracks && j.tracks.items) || [];
        const hasil = list.map(normalDariApi).filter((x) => x.judul);
        if (hasil.length) { CACHE.set(kunciCache, { t: Date.now(), v: hasil }); return hasil; }
      }
    } catch (_) {}
  }
  return [];
}

/* ---------------- 2. halaman embed: tanpa key, selalu jalan ---------------- */
async function dariId(id) {
  if (!id) return null;
  const simpan = CACHE.get('embed:' + id);
  if (simpan && Date.now() - simpan.t < 300000) return simpan.v;
  try {
    const r = await jemput(`https://open.spotify.com/embed/track/${id}`, { headers: { accept: 'text/html' } });
    if (!r.ok) return null;
    const html = await r.text();

    const preview = (html.match(/https:\/\/p\.scdn\.co\/mp3-preview\/[A-Za-z0-9]+/) || [])[0] || '';
    const sampul = (html.match(/https:\/\/image-cdn-[a-z0-9]+\.spotifycdn\.com\/image\/[a-z0-9]+/) || [])[0] || '';
    /* nama & artis ada di data JSON halaman embed */
    const nama = (html.match(/"name":"([^"]{1,120})"/) || [])[1] || '';
    const artis = [...html.matchAll(/"name":"([^"]{1,80})"/g)].slice(1, 3).map((x) => x[1]).join(', ');

    if (!nama) return null;
    const hasil = {
      id,
      judul: JSON.parse('"' + nama.replace(/"/g, '\\"') + '"'),
      artis,
      album: '',
      detik: 30,
      sampul,
      preview,
      link: 'https://open.spotify.com/track/' + id,
      sumber: 'spotify-embed',
    };
    CACHE.set('embed:' + id, { t: Date.now(), v: hasil });
    return hasil;
  } catch (_) { return null; }
}

/** .spotifylive <tautan spotify> → satu lagu, data Spotify asli, tanpa API key */
async function dariTautan(teks) {
  const id = idsDari(teks);
  return id ? dariId(id) : null;
}

async function adaKey() {
  return !!(kredensial() || await token());
}

module.exports = { cari, dariId, dariTautan, adaKey, token, idsDari };
