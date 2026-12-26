'use strict';
/* ============================================================================
 * SPOTIFY (Web API) — klien resmi untuk .spotifylive
 *
 * ATURAN YANG DIPEGANG (sesuai panduan Spotify untuk app tier Personal):
 *   1. Hanya memakai endpoint yang ADA di spec Personal:
 *        GET /search          (type=track, market, limit 1..10)
 *        GET /tracks/{id}
 *      Spec: https://developer.spotify.com/reference/web-api/open-api-schema-personal.yaml
 *      Tidak menebak endpoint lain, tidak mengikis halaman HTML.
 *   2. Token: Client Credentials (data publik). Client ID & Secret HANYA dibaca
 *      dari .env — tidak pernah dari chat, tidak pernah dikirim ke klien.
 *   3. 429 → baca `reason`. QUOTA_EXCEEDED = berhenti memanggil, JANGAN ulangi
 *      otomatis. Selain itu tunggu `Retry-After`, ulangi maksimal 2×.
 *   4. 403 → jelaskan penyebab: pengguna tidak ada di allowlist, pemilik app
 *      bukan Premium, scope kurang, atau playback butuh Premium.
 *   5. Cache singkat (pencarian 5 menit, lagu 30 menit, maksimal 120 entri)
 *      supaya kuota tidak habis — cache hanya seperlunya, tidak untuk apa pun
 *      selain menampilkan hasil ke pengguna.
 *   6. TIDAK dipakai untuk melatih/memberi makan model AI apa pun.
 *
 * TINGKAT (tier) — berpengaruh nyata:
 *   • PERSONAL : TrackObject TIDAK punya `preview_url` → tidak ada audio 30 detik.
 *                Kartu tetap menampilkan sampul, judul, artis, dan tombol
 *                "Buka di Spotify".
 *   • BUSINESS : `preview_url` ada → audio 30 detik bisa dikirim di chat.
 *   Tier dicek di https://developer.spotify.com/dashboard (Client ID saja tidak
 *   menentukan tier). Setel lewat .env: SPOTIFY_TIER=personal|business
 * ========================================================================== */

const API = 'https://api.spotify.com/v1';
const TOKEN_URL = 'https://accounts.spotify.com/api/token';
const UA = 'EyanversBot/1.0 (WhatsApp bot, non-commercial personal use)';

const env = (...nama) => {
  for (const n of nama) if (process.env[n]) return String(process.env[n]).trim();
  return '';
};

const kredensial = () => {
  /* dua nama diterima supaya tidak bingung: SPOTIFY_ID / SPOTIFY_CLIENT_ID */
  const id = env('SPOTIFY_ID', 'SPOTIFY_CLIENT_ID');
  const secret = env('SPOTIFY_SECRET', 'SPOTIFY_CLIENT_SECRET');
  return id && secret ? { id, secret } : null;
};

const tier = () => (env('SPOTIFY_TIER').toLowerCase() === 'business' ? 'business' : 'personal');

/* ------------------------------ token ------------------------------------ */
let TOKEN = null;          // { nilai, kedaluwarsa }
let KUOTA_HABIS_SAMPAI = 0;  // setelah QUOTA_EXCEEDED: berhenti memanggil

class Galat extends Error {
  constructor(kode, pesan, tambahan = {}) {
    super(pesan);
    this.kode = kode;          // TANPA_KUNCI | KUOTA | TERLARANG | TIDAK_VALID | JARINGAN | LAIN
    Object.assign(this, tambahan);
  }
}

async function mintaToken(paksa = false) {
  if (!paksa && TOKEN && Date.now() < TOKEN.kedaluwarsa) return TOKEN.nilai;
  const kred = kredensial();
  if (!kred) {
    throw new Galat('TANPA_KUNCI',
      'Client ID / Secret Spotify belum diisi. Tambahkan SPOTIFY_ID dan SPOTIFY_SECRET di file .env (jangan kirim lewat chat).');
  }
  let r;
  try {
    r = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: {
        authorization: 'Basic ' + Buffer.from(`${kred.id}:${kred.secret}`).toString('base64'),
        'content-type': 'application/x-www-form-urlencoded',
        'user-agent': UA,
      },
      body: 'grant_type=client_credentials',
    });
  } catch (e) {
    throw new Galat('JARINGAN', 'Tidak bisa menghubungi Spotify (jaringan server).');
  }
  if (r.status === 400 || r.status === 401) {
    throw new Galat('TANPA_KUNCI', 'Client ID/Secret Spotify ditolak. Periksa lagi isi .env.');
  }
  if (r.status === 429) {
    const retry = Number(r.headers.get('retry-after')) || 30;
    throw new Galat('KUOTA', `Spotify membatasi permintaan token. Coba lagi dalam ${retry} detik.`, { retry });
  }
  if (!r.ok) throw new Galat('LAIN', `Gagal mengambil token Spotify (HTTP ${r.status}).`);
  const j = await r.json();
  if (!j.access_token) throw new Galat('LAIN', 'Token Spotify tidak diterima.');
  TOKEN = { nilai: j.access_token, kedaluwarsa: Date.now() + Math.max(60, (j.expires_in || 3600) - 60) * 1000 };
  return TOKEN.nilai;
}

/* ------------------------------ cache ----------------------------------- */
const CACHE = new Map();   // kunci -> { t, ttl, v }
const MAKS_CACHE = 120;

function dariCache(kunci) {
  const c = CACHE.get(kunci);
  if (!c) return null;
  if (Date.now() - c.t > c.ttl) { CACHE.delete(kunci); return null; }
  return c.v;
}
function keCache(kunci, v, ttl) {
  if (CACHE.size >= MAKS_CACHE) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(kunci, { t: Date.now(), ttl, v });
}

/* --------------------------- permintaan API ------------------------------ */
function pesanDari403() {
  return 'Spotify menolak permintaan (403). Kemungkinan penyebab: (1) akun pemilik app bukan Spotify Premium, '
    + '(2) pengguna tidak ada di allowlist app (Personal: pemilik + maksimal 5 orang), '
    + '(3) scope token kurang, atau (4) playback butuh akun Premium. Cek di dashboard Spotify.';
}

/**
 * GET ke Web API dengan penanganan 401 / 403 / 429 sesuai panduan.
 * @param {string} jalur  contoh: '/search' atau '/tracks/ID'
 */
async function dapat(jalur, params = {}, { ulang = 0 } = {}) {
  if (Date.now() < KUOTA_HABIS_SAMPAI) {
    const sisa = Math.ceil((KUOTA_HABIS_SAMPAI - Date.now()) / 1000);
    throw new Galat('KUOTA', `Kuota Spotify untuk app ini sedang habis. Berhenti memanggil endpoint ini; coba lagi sekitar ${sisa} detik lagi.`, { retry: sisa });
  }

  const tok = await mintaToken();
  const url = new URL(API + jalur);
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v));

  let r;
  try {
    r = await fetch(url, { headers: { authorization: 'Bearer ' + tok, accept: 'application/json', 'user-agent': UA } });
  } catch (_) {
    throw new Galat('JARINGAN', 'Tidak bisa menghubungi Spotify (jaringan server).');
  }

  /* 401 → token mungkin dicabut: ambil token baru SEKALI lalu ulangi */
  if (r.status === 401) {
    if (ulang >= 1) throw new Galat('TANPA_KUNCI', 'Token Spotify ditolak berulang. Periksa Client ID/Secret di .env.');
    await mintaToken(true);
    return dapat(jalur, params, { ulang: ulang + 1 });
  }

  if (r.status === 403) throw new Galat('TERLARANG', pesanDari403());

  if (r.status === 429) {
    let alasan = '';
    try { const j = await r.json(); alasan = String(j.reason || j.error?.reason || ''); } catch (_) {}
    const retry = Number(r.headers.get('retry-after')) || 30;

    if (/QUOTA_EXCEEDED/i.test(alasan)) {
      /* jangan diulang otomatis — tunggu satu jendela kuota (dibatasi 1 jam) */
      const tunggu = Math.min(Math.max(retry, 60), 3600) * 1000;
      KUOTA_HABIS_SAMPAI = Date.now() + tunggu;
      throw new Galat('KUOTA', `Kuota Spotify habis (QUOTA_EXCEEDED). Permintaan ke endpoint ini dihentikan sementara, tidak diulang otomatis. Coba lagi nanti.`, { retry: Math.round(tunggu / 1000) });
    }
    if (ulang < 2) {
      await new Promise((s) => setTimeout(s, Math.min(retry, 5) * 1000));
      return dapat(jalur, params, { ulang: ulang + 1 });
    }
    throw new Galat('KUOTA', `Terlalu banyak permintaan ke Spotify. Coba lagi dalam ${retry} detik.`, { retry });
  }

  if (r.status === 404) throw new Galat('TIDAK_VALID', 'Lagu/ID itu tidak ditemukan di Spotify.');
  if (r.status === 400) throw new Galat('TIDAK_VALID', 'Permintaan ke Spotify tidak valid (400). Coba kata kunci lain.');
  if (!r.ok) throw new Galat('LAIN', `Spotify membalas HTTP ${r.status}. Coba beberapa saat lagi.`);

  let j;
  try { j = await r.json(); } catch (_) { throw new Galat('LAIN', 'Balasan Spotify tidak bisa dibaca.'); }
  return j;
}

/* ---------------------------- normalisasi ------------------------------- */
function normal(t) {
  if (!t || !t.name) return null;
  const gambar = ((t.album && t.album.images) || []).slice().sort((a, b) => (b.width || 0) - (a.width || 0))[0];
  const artis = (t.artists || []).map((a) => a.name).filter(Boolean).join(', ');
  const detik = Math.round((Number(t.duration_ms) || 0) / 1000);
  return {
    id: t.id,
    judul: t.name,
    artis,
    album: (t.album && t.album.name) || '',
    detik,
    menit: detik ? `${Math.floor(detik / 60)}:${String(detik % 60).padStart(2, '0')}` : '',
    sampul: (gambar && gambar.url) || '',
    /* hanya ada di tier Business; Personal = kosong (tidak diakali) */
    preview: t.preview_url || '',
    link: (t.external_urls && t.external_urls.spotify) || (t.id ? 'https://open.spotify.com/track/' + t.id : ''),
    uri: t.uri || '',
    tier: tier(),
  };
}

/* ------------------------------ publik ---------------------------------- */
async function cari(q, batas = 6) {
  const kueri = String(q || '').trim();
  if (!kueri) return [];
  const limit = Math.max(1, Math.min(10, Number(batas) || 6));   // spec: 1..10
  const kunci = `cari:${kueri.toLowerCase()}:${limit}`;
  const simpan = dariCache(kunci);
  if (simpan) return simpan;

  const j = await dapat('/search', { q: kueri.slice(0, 250), type: 'track', market: 'ID', limit });
  const list = ((j.tracks && j.tracks.items) || []).map(normal).filter(Boolean);
  keCache(kunci, list, 5 * 60 * 1000);        // 5 menit: cukup, hemat kuota
  return list;
}

async function lagu(id) {
  const bersih = String(id || '').trim();
  if (!/^[A-Za-z0-9]{22}$/.test(bersih)) throw new Galat('TIDAK_VALID', 'ID lagu Spotify tidak sah (harus 22 karakter).');
  const simpan = dariCache('lagu:' + bersih);
  if (simpan) return simpan;
  const j = await dapat('/tracks/' + bersih);
  const satu = normal(j);
  if (!satu) throw new Galat('TIDAK_VALID', 'Data lagu kosong dari Spotify.');
  keCache('lagu:' + bersih, satu, 30 * 60 * 1000);   // 30 menit
  return satu;
}

/** tautan open.spotify.com/track/<id> atau spotify:track:<id> → data lagu */
async function dariTautan(teks) {
  const m = String(teks || '').match(/track[/:]([A-Za-z0-9]{22})/);
  return m ? lagu(m[1]) : null;
}

const status = () => ({
  kunci: !!kredensial(),
  tier: tier(),
  kuotaHabisSampai: KUOTA_HABIS_SAMPAI ? new Date(KUOTA_HABIS_SAMPAI).toISOString() : null,
  cache: CACHE.size,
});

module.exports = { cari, lagu, dariTautan, tier, kredensial, status, Galat, pesanDari403 };
