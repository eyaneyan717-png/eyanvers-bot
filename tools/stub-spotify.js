'use strict';
/* Stub Spotify untuk pengujian — hanya dipakai saat .env belum punya kunci asli.
 *
 * Tujuannya menguji perilaku kode terhadap bentuk balasan Web API yang resmi
 * (termasuk preview_url di tier Business) tanpa membakar kuota Spotify asli.
 * Kalau SPOTIFY_ID + SPOTIFY_SECRET sudah diisi, stub TIDAK dipasang.
 */
const SAMPUL = 'https://image-cdn-fa.spotifycdn.com/image/ab67616d00001e02baf89eb11ec7c657805d2da0';
const PREVIEW = 'https://p.scdn.co/mp3-preview/40a780b231e5ed130483bec7917b6c9a4f8a4708';

function lagu(id, nama, artis, { preview = true, detik = 213, album = 'Contoh Album' } = {}) {
  return {
    id, name: nama, uri: 'spotify:track:' + id,
    duration_ms: detik * 1000,
    preview_url: preview ? PREVIEW : null,
    external_urls: { spotify: 'https://open.spotify.com/track/' + id },
    artists: [{ name: artis }],
    album: { name: album, images: [{ url: SAMPUL, width: 640, height: 640 }] },
  };
}

/* fetch asli disimpan SEKALI saat modul dimuat, supaya pemasangan stub berulang
   tidak menumpuk (dulu stub kedua membungkus stub pertama → hasil palsu). */
const FETCH_ASLI = global.fetch;

const jawab = (isi, status = 200, headers = {}) => ({
  ok: status >= 200 && status < 300,
  status,
  headers: { get: (k) => headers[String(k).toLowerCase()] || null },
  json: async () => isi,
  text: async () => JSON.stringify(isi),
});

/**
 * @param {{kuota?:boolean, terlarang?:boolean, tanpaPreview?:boolean}} opsi
 * @returns {boolean} true kalau stub dipasang
 */
function pasang(opsi = {}) {
  if (process.env.SPOTIFY_ID && process.env.SPOTIFY_SECRET && !opsi.paksa) return false;

  process.env.SPOTIFY_ID = process.env.SPOTIFY_ID || 'uji-client-id';
  process.env.SPOTIFY_SECRET = process.env.SPOTIFY_SECRET || 'uji-client-secret';
  process.env.SPOTIFY_TIER = opsi.tier || 'business';

  const asli = FETCH_ASLI;
  let panggilanGagal = 0;

  global.fetch = async (url, opsiFetch = {}) => {
    const u = String(url);
    if (u.startsWith('https://accounts.spotify.com/api/token')) {
      return jawab({ access_token: 'token-uji', token_type: 'Bearer', expires_in: 3600 });
    }
    if (u.includes('api.spotify.com/v1/search')) {
      if (opsi.kuota) {
        panggilanGagal++;
        return jawab({ error: { status: 429, message: 'Too many requests', reason: 'QUOTA_EXCEEDED' } }, 429, { 'retry-after': '1800' });
      }
      if (opsi.terlarang) return jawab({ error: { status: 403, message: 'Forbidden' } }, 403);
      return jawab({
        tracks: {
          items: [
            lagu('4cOdK2wGLETKBW3PvgPWqT', 'Never Gonna Give You Up', 'Rick Astley', { preview: !opsi.tanpaPreview }),
            lagu('5NV6Rdv1a3I3YF5rm4IlOt', 'Melukis Senja', 'Budi Doremi', { preview: false, detik: 251 }),
          ],
        },
      });
    }
    if (u.includes('api.spotify.com/v1/tracks/')) {
      const id = u.split('/tracks/')[1].split('?')[0];
      return jawab(lagu(id, 'Never Gonna Give You Up', 'Rick Astley', { preview: !opsi.tanpaPreview }));
    }
    if (u.includes('api.spotify.com')) return jawab({ error: { status: 404 } }, 404);
    /* gambar & audio: teruskan ke jaringan sungguhan */
    return asli(url, opsiFetch);
  };

  return true;
}

/** kembalikan fetch ke keadaan asli + hapus kunci uji */
const pulihkan = () => {
  global.fetch = FETCH_ASLI;
  resetKunci();
};

const resetKunci = () => {
  delete process.env.SPOTIFY_ID;
  delete process.env.SPOTIFY_SECRET;
  delete process.env.SPOTIFY_TIER;
};

module.exports = { pasang, pulihkan, resetKunci, lagu, SAMPUL, PREVIEW, FETCH_ASLI };
