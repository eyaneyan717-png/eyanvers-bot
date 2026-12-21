'use strict';
/* ============================================================================
 *  lib/api.js — PUSAT API BOT (satu tempat untuk SEMUA endpoint eksternal)
 * ============================================================================
 *  Tujuan: kalau satu API mati, TIDAK perlu edit command satu-satu.
 *  Cukup:
 *    1. isi API key gratis di .env (lihat .env.example)
 *    2. atau ganti URL di SATU tempat di bawah
 *
 *  Format daftar: ['url...', 'url cadangan...'] -> dicoba berurutan.
 *  Semua API di bawah ini GRATIS. Yang perlu key ditandai (KEY) — daftar
 *  gratisnya ada di komentar + dibaca otomatis dari .env.
 * ============================================================================ */

const cfg = require('../config');

/* ---------- helper fetch JSON dengan timeout ---------- */
async function jfetch(url, timeout = 15000, opts = {}) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; EYANVERS/', ...opts.headers },
      ...opts
    });
    const txt = await r.text();
    let j = null;
    try { j = JSON.parse(txt); } catch (_) {}
    return { ok: r.ok, status: r.status, json: j, text: txt };
  } finally { clearTimeout(t); }
}

/* ---------- deteksi status khusus NexOracle supaya pesan ke user JELAS ---------- */
function pesanNexOracle(json) {
  const t = String(json?.result || json?.message || '').toLowerCase();
  if (json?.status === 403 || t.includes('verify your account')) return 'VERIFIKASI';
  if (t.includes("doesn't exist or invalid") || t.includes('invalid apikey')) return 'KEY_SALAH';
  if (json?.status === 429 || t.includes('limit') || t.includes('quota')) return 'KUOTA';
  return null;
}

/* ---------- coba berlapis: ambil hasil pertama yang valid ---------- */
const statusTerakhir = { nexoracle: null, waktu: 0 };
/* ===== Instagram via sessionid sendiri (gratis) =====
 * Endpoint yang dipanggil = persis API internal web IG yang mengembalikan
 * "xdt_api__v1__users__web_profile_info". Butuh cookie sessionid. */
async function igSelf(user, timeout = 20000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const cookie = `sessionid=${cfg.api.igsession}; csrftoken=${cfg.api.igcsrftoken || 'missing'}`;
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
      'x-ig-app-id': '936619743392459',
      'X-CSRFToken': cfg.api.igcsrftoken || 'missing',
      'X-Requested-With': 'XMLHttpRequest',
      'Referer': `https://www.instagram.com/${user}/`,
      Cookie: cookie
    };
    const r = await fetch(`https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(user)}`, { signal: ctrl.signal, headers });
    const txt = await r.text();
    let j = null;
    try { j = JSON.parse(txt); } catch (_) {}
    const u = j?.data?.user;
    if (!u) return null;
    return {
      username: u.username,
      full_name: u.full_name,
      biography: u.biography,
      follower_count: u.edge_followed_by?.count,
      following_count: u.edge_follow?.count,
      media_count: u.edge_owner_to_timeline_media?.count,
      profile_pic_url: u.profile_pic_url_hd || u.profile_pic_url,
      is_private: u.is_private,
      is_verified: u.is_verified,
      category: u.category_name
    };
  } catch (_) { return null; }
  finally { clearTimeout(t); }
}

/* ===== Instagram via META TAG (tanpa key, tanpa login) =====
 * Membaca <meta property="og:title|og:description|og:image"> dari halaman profil.
 * Ini cara paling murah: cukup HTTP GET biasa. Berhasil dari IP bersih (VPS),
 * gagal (302/429) di IP yang sudah di-rate-limit IG. */
async function igMeta(user, timeout = 20000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeout);
  try {
    const r = await fetch(`https://www.instagram.com/${encodeURIComponent(user)}/`, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,id;q=0.8',
        'Sec-Fetch-Dest': 'document',
        'Sec-Fetch-Mode': 'navigate',
        'Sec-Fetch-Site': 'none',
        'Upgrade-Insecure-Requests': '1',
        'x-ig-app-id': '936619743392459'
      }
    });
    if (!r.ok) return null;
    let html = await r.text();
    if (!html || html.length < 500) return null;
    // batasi ukuran agar hemat memori
    if (html.length > 2_000_000) html = html.slice(0, 2_000_000);

    const meta = (prop) => {
      const re = new RegExp('<meta[^>]+(?:property|name)=["\']' + prop + '["\'][^>]+content=["\']([^"\']*)', 'i');
      const m = html.match(re);
      return m ? m[1] : null;
    };
    const ogTitle = meta('og:title') || '';          // "DUNIA PENGETAHUAN (@zynovers) • Instagram..."
    const ogDesc = meta('og:description') || '';      // "1 Followers, 0 Following, 2 Posts - ..."
    const ogImage = meta('og:image');
    if (!ogTitle && !ogDesc) return null;

    // nama & username dari og:title
    const mNama = ogTitle.match(/^(.*?)\s*\(@([^)]+)\)/);
    const nama = mNama ? mNama[1].trim() : ogTitle.split('•')[0].trim();
    const username = mNama ? mNama[2].trim() : user;

    // angka dari og:description
    const angka = (kata) => {
      const m = ogDesc.match(new RegExp('([\\d.,]+)\\s*' + kata, 'i'));
      return m ? parseInt(m[1].replace(/[.,]/g, ''), 10) : null;
    };
    // bio lengkap kadang ada di meta description "N Followers ... - See ..."
    let bio = ogDesc.replace(/^[\d.,]+\s*Followers?.*?-\s*/i, '').trim();
    if (!bio || /^See Instagram/i.test(bio)) bio = '';

    return {
      username,
      full_name: nama,
      biography: bio,
      follower_count: angka('Followers?'),
      following_count: angka('Following'),
      media_count: angka('Posts?'),
      profile_pic_url: ogImage,
      is_private: null,
      is_verified: null,
      _sumber: 'meta-tag'
    };
  } catch (_) { return null; }
  finally { clearTimeout(t); }
}

async function coba(daftar, ambil, timeout = 15000) {
  const gagal = [];
  for (const item of daftar) {
    const url = typeof item === 'string' ? item : item.url;
    try {
      if (url === '__IGMETA__') {
        const hasilMeta = await igMeta(item.user || '', item.timeout || timeout);
        if (hasilMeta) {
          const viaAmbil2 = ambil({ data: hasilMeta }, '', {});
          if (viaAmbil2) return viaAmbil2;
        }
        gagal.push('IG-meta gagal');
        continue;
      }
      if (url === '__IGSELF__') {
        const hasilCfg = await igSelf(item.user || '', item.timeout || timeout);
        if (hasilCfg) {
          const viaAmbil = ambil({ data: hasilCfg }, '', {});
          if (viaAmbil) return viaAmbil;
        }
        gagal.push('IG-sessionid gagal');
        continue;
      }
      const r = await jfetch(url, item.timeout || timeout, item.opts || {});
      const hasil = ambil(r.json, r.text, r);
      if (hasil) return hasil;
      // catat status khusus NexOracle (verifikasi/kuota/key salah)
      if (url.includes('nexoracle.com')) {
        const st = pesanNexOracle(r.json);
        if (st) { statusTerakhir.nexoracle = st; statusTerakhir.waktu = Date.now(); }
      }
      gagal.push('HTTP ' + r.status);
    } catch (e) { gagal.push(e.name === 'AbortError' ? 'timeout' : e.message.slice(0, 30)); }
  }
  const err = new Error('semua sumber gagal: ' + gagal.join(', '));
  err.gagal = gagal;
  err.statusNexOracle = statusTerakhir.nexoracle;
  throw err;
}

const B = 'https://api.siputzx.my.id/api';

/* ============================================================================
 *  DAFTAR API — GRATIS, TANPA KEY (kecuali ditandai)
 * ==========================================================================*/
const API = {
  /* -------- STALK SOSMED --------
   * github   : api.github.com (60 req/jam tanpa key) — paling stabil
   *            (KEY gratis: 5000/jam di github.com/settings/tokens)
   * twitter  : NEXORACLE_API_KEY (gratis, daftar nexoracle.com) / siputzx
   * instagram: BUTUH KEY — rapidapi instagram-scraper (free 500/bln)
   *            fallback: zipi.megalabs / nexoracle
   */
  stalk: {
    /* NexOracle dulu (sudah terbukti jalan & terverifikasi), lalu GitHub resmi */
    github: user => {
      const arr = [];
      if (cfg.api.nexoracle) {
        arr.push({
          url: `https://api.nexoracle.com/stalking/github-user?apikey=${encodeURIComponent(cfg.api.nexoracle)}&user=${encodeURIComponent(user)}`,
          ambilResult: true
        });
      }
      arr.push(`https://api.github.com/users/${encodeURIComponent(user)}`);
      arr.push(`${B}/stalk/github?user=${encodeURIComponent(user)}`);
      return arr;
    },
    githubAmbil: (d) => (d && (d.login || d.username)) ? {
      username: d.login || d.username,
      nama: d.name || d.full_name || d.login,
      bio: d.bio || d.biography || '-',
      followers: d.followers,
      following: d.following,
      repo: d.public_repos ?? d.repos,
      avatar: d.avatar_url,
      url: d.html_url,
      buat: d.created_at
    } : null,

    /* NexOracle: path BENAR = /stalking/twitter-user?apikey=..&user=..
     * Free Forever: 100 req/hari — WAJIB register dulu (tanpa ini apikey invalid) */
    twitter: user => {
      const k = cfg.api.nexoracle;
      const arr = [];
      if (k) arr.push(`https://api.nexoracle.com/stalking/twitter-user?apikey=${encodeURIComponent(k)}&user=${encodeURIComponent(user)}`);
      arr.push(`${B}/stalk/twitter?user=${encodeURIComponent(user)}`);
      return arr;
    },
    twitterAmbil: (d) => {
      const x = d?.result || d?.data || d;
      return (x && (x.username || x.screen_name || x.name)) ? {
        username: x.username || x.screen_name,
        nama: x.name || x.full_name,
        bio: x.description || x.bio || '-',
        followers: x.followers_count ?? x.followers,
        following: x.friends_count ?? x.following,
        tweets: x.statuses_count ?? x.tweets,
        avatar: x.profile_image_url_https || x.avatar,
        verified: x.verified
      } : null;
    },

    instagram: user => {
      const arr = [];
      // 0) INSTAGRAM SESSIONID SENDIRI — gratis, tanpa API key (opsional)
      //    Isi IG_SESSIONID di .env. Endpoint ini persis "xdt_api__v1__..." yang
      //    dipakai aplikasi web IG. Butuh cookie sessionid + csrftoken.
      if (cfg.api.igsession) arr.push({ url: '__IGSELF__', user });
      // 1) RapidAPI (paling stabil, free 500 req/bulan)
      if (cfg.api.rapidapi) {
        arr.push({
          url: `https://instagram-scraper-api2.p.rapidapi.com/v1/info?username_or_id_or_url=${encodeURIComponent(user)}`,
          opts: { headers: { 'x-rapidapi-key': cfg.api.rapidapi, 'x-rapidapi-host': 'instagram-scraper-api2.p.rapidapi.com' } }
        });
      }
      // 2) NexOracle — SEKARANG RUSAK: server balas 404 "No Results Found"
      //    untuk SEMUA username IG (bukan salah key — key terbukti valid di endpoint ip/github).
      //    Tetap dipasang sebagai cadangan kalau mereka perbaiki.
      if (cfg.api.nexoracle) arr.push(`https://api.nexoracle.com/stalking/insta-user?apikey=${encodeURIComponent(cfg.api.nexoracle)}&user=${encodeURIComponent(user)}`);
      // 3) SiputZX (kadang hidup)
      arr.push(`${B}/stalk/instagram?username=${encodeURIComponent(user)}`);
      arr.push(`https://zipi.megalabs.web.id/stalk/ig?username=${encodeURIComponent(user)}`);
      // 4) SCRAPE META TAG — tanpa key & tanpa login (cadangan terakhir)
      arr.push({ url: '__IGMETA__', user });
      return arr;
    },
    instagramAmbil: (d) => {
      const x = d?.data || d?.result || d;
      return (x && (x.username || x.full_name || x.fullname)) ? {
        username: x.username,
        nama: x.full_name || x.fullname,
        bio: x.biography || x.bio || '-',
        followers: x.follower_count ?? x.edge_followed_by?.count ?? x.followers,
        following: x.following_count ?? x.edge_follow?.count ?? x.following,
        posts: x.media_count ?? x.edge_owner_to_timeline_media?.count ?? x.posts,
        avatar: x.profile_pic_url || x.profile_pic_url_hd || x.avatar,
        private: x.is_private,
        verified: x.is_verified
      } : null;
    }
  },

  /* -------- DOWNLOADER -------- */
  download: {
    tiktok: url => [
      `https://tikwm.com/api/?url=${encodeURIComponent(url)}`,
      `${B}/d/tiktok?url=${encodeURIComponent(url)}`
    ],
    tiktokAmbil: (d) => {
      const x = d?.data || d?.result;
      if (!x) return null;
      const video = x.play || x.video || x.hdplay || x.nowm || x.url;
      return video ? {
        judul: x.title || x.desc || 'TikTok',
        video: video,
        audio: x.music || x.audio || x.music_info?.play,
        author: x.author?.unique_id || x.author?.nickname || '?',
        cover: x.cover || x.origin_cover
      } : null;
    },

    instagram: url => {
      const arr = [];
      if (cfg.api.rapidapi) {
        arr.push({
          url: `https://instagram-downloader-download-instagram-videos-stories.p.rapidapi.com/index?url=${encodeURIComponent(url)}`,
          opts: { headers: { 'x-rapidapi-key': cfg.api.rapidapi, 'x-rapidapi-host': 'instagram-downloader-download-instagram-videos-stories.p.rapidapi.com' } }
        });
      }
      arr.push(`${B}/d/igram?url=${encodeURIComponent(url)}`);
      arr.push(`https://api.nexoracle.com/downloader/ig?url=${encodeURIComponent(url)}${cfg.api.nexoracle ? '&apikey=' + cfg.api.nexoracle : ''}`);
      return arr;
    },
    instagramAmbil: (d) => {
      const arr = d?.data || d?.result || d?.medias || d?.url;
      if (Array.isArray(arr) && arr.length) {
        return arr.map(x => typeof x === 'string' ? { url: x, tipe: /\.mp4/i.test(x) ? 'video' : 'foto' }
          : { url: x.url || x.link || x.src, tipe: (x.type || x.tipe || '').includes('video') ? 'video' : 'foto' });
      }
      if (typeof arr === 'string') return [{ url: arr, tipe: /\.mp4/i.test(arr) ? 'video' : 'foto' }];
      return null;
    }
  },

  /* -------- ANIME / RANDOM -------- */
  anime: {
    waifu: () => [`${B}/r/waifu`, `${B}/r/neko`],
    waifuAmbil: (d) => (typeof d === 'string' && d.startsWith('http')) ? d : (d?.url || d?.data?.url || d?.result?.url || null),
    quotes: () => [`${B}/r/quotesanime`],
    quotesAmbil: (d) => {
      const x = Array.isArray(d) ? d[0] : (d?.data?.[0] || d?.result?.[0] || d?.data || d?.result || d);
      return (x && (x.quote || x.q)) ? { q: x.quote || x.q, c: x.character || x.ch || '-', a: x.anime || x.title || '-' } : null;
    }
  },

  /* -------- PRIMBON (gratis, siputzx) -------- */
  primbon: {
    artinama: nama => [`${B}/primbon/artinama?nama=${encodeURIComponent(nama)}`],
    jodoh: (n1, t1, n2, t2) => [
      `${B}/primbon/ramalanjodoh?nama1=${encodeURIComponent(n1)}&tgl1=${t1.d}&bln1=${t1.m}&thn1=${t1.y}` +
      `&nama2=${encodeURIComponent(n2)}&tgl2=${t2.d}&bln2=${t2.m}&thn2=${t2.y}`
    ],
    zodiak: z => [`${B}/primbon/zodiak?zodiak=${encodeURIComponent(z)}`],
    mimpi: m => [`${B}/primbon/tafsirmimpi?mimpi=${encodeURIComponent(m)}`],
    hoki: n => [`${B}/primbon/nomorhoki?nomor=${encodeURIComponent(n)}`]
  },

  /* -------- INFO LIVE (gratis, tanpa key) -------- */
  info: {
    cuaca: kota => [
      `https://wttr.in/${encodeURIComponent(kota)}?format=j1`,
      `${B}/info/cuaca?q=${encodeURIComponent(kota)}`
    ],
    kurs: () => ['https://open.er-api.com/v6/latest/IDR', 'https://api.exchangerate-api.com/v4/latest/IDR'],
    berita: () => [`${B}/berita/kompas`, `${B}/berita/tribunnews`],
    ip: ip => [`http://ip-api.com/json/${encodeURIComponent(ip || '')}?fields=status,country,regionName,city,isp,query,timezone`]
  },

  /* -------- MAKER (gratis, siputzx) -------- */
  maker: {
    brat: (teks, animasi) => [`${B}/m/brat?text=${encodeURIComponent(teks)}${animasi ? '&isAnimated=true' : ''}`],
    ephoto: (efek, teks) => [`${B}/m/ephoto360?text=${encodeURIComponent(teks)}&effect=${encodeURIComponent(efek)}`]
  },

  /* -------- AI -------- */
  ai: {
    // cadangan gratis TANPA KEY kalau semua provider berkey gagal
    duck: (pesan, sistem) => [`${B}/ai/duckai?message=${encodeURIComponent(pesan)}${sistem ? '&systemPrompt=' + encodeURIComponent(sistem) : ''}`],
    duckAmbil: (d) => d?.data?.message || d?.data?.response || d?.result || d?.message || (typeof d === 'string' ? d : null)
  },

  /* -------- PENCARIAN -------- */
  cari: {
    pinterest: q => [`${B}/s/pinterest?query=${encodeURIComponent(q)}`],
    youtube: q => [`${B}/s/youtube?query=${encodeURIComponent(q)}`],
    googleimg: q => [`${B}/s/googleimg?query=${encodeURIComponent(q)}`],
    mangatoon: q => [`${B}/s/mangatoon?query=${encodeURIComponent(q)}`]
  }
};

/* ============================================================================
 *  STATUS API — dipakai .apistatus untuk menampilkan mana yang kosong
 * ==========================================================================*/
const STATUS_KEY = [
  {
    id: 'gemini', nama: 'Google Gemini', env: 'GEMINI_API_KEY',
    isi: cfg.ai.gemini, gratis: 'aistudio.google.com/apikey — 1.500 req/hari',
    pakai: 'AI chat utama #3'
  },
  {
    id: 'groq', nama: 'Groq', env: 'GROQ_API_KEY',
    isi: cfg.ai.groq, gratis: 'console.groq.com/keys — gratis, sangat cepat',
    pakai: 'AI chat #1, Whisper (dengar VN)'
  },
  {
    id: 'openrouter', nama: 'OpenRouter', env: 'OPENROUTER_API_KEY',
    isi: cfg.ai.openrouter, gratis: 'openrouter.ai/keys — ada model :free',
    pakai: 'AI chat #2'
  },
  {
    id: 'extra', nama: 'API tambahan', env: 'EXTRA_API_KEY',
    isi: cfg.ai.extra, gratis: '(bebas, milikmu)', pakai: 'cadangan'
  },
  {
    id: 'arena', nama: 'Arena AI', env: 'ARENA_API_KEY',
    isi: cfg.ai.arena,
    gratis: 'platform.arena.ai — berbayar (isi saldo dulu)',
    pakai: 'AI chat #1 (gateway OpenAI-compatible: claude/gpt/gemini)',
    catatan: (() => {
      try {
        const st = require('./ai').statusArena();
        if (!st.aktif) return 'kunci belum diisi';
        if (st.dimatikanSampai > Date.now()) return `dimatikan sementara: ${st.alasan}`;
        return `aktif • model ${st.model}`;
      } catch (_) { return ''; }
    })()
  },
  {
    id: 'nexoracle', nama: 'NexOracle', env: 'NEXORACLE_API_KEY',
    isi: cfg.api.nexoracle,
    gratis: 'api.nexoracle.com/signup — Free Forever 100 req/HARI (email+password, gratis)',
    pakai: 'Stalk IG (@insta-user) & Twitter (@twitter-user)',
    langkah: [
      '1. Buka https://api.nexoracle.com/signup',
      '2. Isi email + password (gratis, tidak bayar)',
      '3. Login → menu Dashboard → salin API Key',
      '4. Tempel di .env: NEXORACLE_API_KEY=keymu'
    ]
  },
  {
    id: 'rapidapi', nama: 'RapidAPI', env: 'RAPIDAPI_KEY',
    isi: cfg.api.rapidapi,
    gratis: 'rapidapi.com — daftar gratis, 500 req/bulan per API (Basic plan $0)',
    pakai: 'Stalk & download Instagram (paling stabil)',
    langkah: [
      '1. Daftar https://rapidapi.com (gratis, pakai email/Google)',
      '2. Cari "Instagram Scraper API2" → Subscribe → pilih Basic (FREE)',
      '3. Cari "Instagram Downloader ... Videos Stories" → Subscribe Basic (FREE)',
      '4. Buka tab Endpoints → salin "X-RapidAPI-Key" di header',
      '5. Tempel di .env: RAPIDAPI_KEY=keymu'
    ]
  },
  {
    id: 'github', nama: 'GitHub Token', env: 'GITHUB_TOKEN',
    isi: cfg.api.github, gratis: 'github.com/settings/tokens — 5000 req/jam',
    pakai: 'Stalk GitHub tanpa limit'
  }
];

/* ============================================================================
 *  CATATAN PENTING — API yang SERING DISALAHPAHAMI
 * ============================================================================
 *  instagram-dm-bot.p.rapidapi.com  =  BOT PENGIRIM DM, BUKAN STALKER
 *    - butuh akun Instagram (username+password) kamu sendiri
 *    - hanya untuk kirim DM otomatis, TIDAK bisa ambil data profil
 *    - berisiko: Meta bisa membatasi akun yang dipakai bot
 *    - TIDAK dipakai bot ini
 *
 *  Untuk STALK Instagram, pakai:
 *    - RapidAPI "Instagram Scraper API2"  (500 req/bln gratis)  <- RAPIDAPI_KEY
 *    - NexOracle /stalking/insta-user     (100 req/hari gratis) <- NEXORACLE_API_KEY
 * ==========================================================================*/

module.exports = { API, STATUS_KEY, jfetch, coba, pesanNexOracle, statusTerakhir, B };
