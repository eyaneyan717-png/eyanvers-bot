'use strict';
/**
 * ISI ZIREKU — BAGIAN 6 (REQ-83)
 * Downloader tambahan (TikTok audio, SoundCloud, MediaFire, Videy, GDrive),
 * anime & manga (AniList/Jikan API publik), pokedex lengkap, utilitas user,
 * dan kontrol owner. Semua benar-benar memanggil data, bukan teks kosong.
 */
const cfg = require('../config');
const db = require('../lib/database');
const P = cfg.prefix[0];
const kur = (n) => 'Rp ' + Number(n || 0).toLocaleString('id-ID');

const HDR = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/122 Safari/537.36' };
async function jfetch(url, timeout = 20000, opts) {
  const r = await fetch(url, Object.assign({ headers: HDR, signal: AbortSignal.timeout(timeout) }, opts || {}));
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const ekstrakUrl = (m, args) => {
  const gab = String(m.arg || (args || []).join(' ') || '');
  return (gab.match(/https?:\/\/\S+/) || [])[0] || '';
};
function tmpFile(ext) {
  const os = require('os'), path = require('path');
  return path.join(os.tmpdir(), 'z6-' + Date.now() + '-' + Math.floor(Math.random() * 1e6) + '.' + ext);
}

const cmd = {};

/* ==================== DOWNLOADER TAMBAHAN ==================== */
cmd.tiktokaudio = { name: 'tiktokaudio', alias: ['ttaudio'], desc: 'Ambil audio dari video TikTok', usage: P + 'tiktokaudio <link tiktok>', category: 'downloader',
  async run({ sock, m }) {
    const url = ekstrakUrl(m, []);
    if (!url) return m.reply('🎵 Kirim link TikTok.\nContoh: *' + P + 'tiktokaudio https://vt.tiktok.com/xxx*');
    try { await m.react('🎵'); } catch (_) {}
    try {
      const tools = require('../lib/tools');
      const d = await tools.tiktok(url);
      const audio = (d.audio && (d.audio[0] || d.audio)) || d.music || d.audioUrl;
      if (!audio) throw new Error('audio tidak ditemukan');
      const link = typeof audio === 'string' ? audio : (audio.url || audio.downloadUrl);
      const r = await fetch(link, { signal: AbortSignal.timeout(45000), headers: HDR });
      const buf = Buffer.from(await r.arrayBuffer());
      const keluar = await sock.sendMessage(m.chat, {
        audio: buf, mimetype: 'audio/mpeg', ptt: false, fileName: 'tiktok-audio.mp3',
        contextInfo: { externalAdReply: { title: d.title || 'TikTok Audio', mediaType: 1, mediaUrl: url, sourceUrl: url, body: cfg.botName } }
      }, { quoted: m.raw });
      return keluar;
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil audio TikTok: ' + String(e.message).slice(0, 90));
    }
  } };

cmd.videy = { name: 'videy', desc: 'Unduh video dari videy.co', usage: P + 'videy <link videy>', category: 'downloader',
  async run({ sock, m }) {
    const url = ekstrakUrl(m, []);
    if (!url) return m.reply('📥 Kirim link videy.co\nContoh: *' + P + 'videy https://videy.co/v?id=xxxxx*');
    const id = (url.match(/[?&]id=([a-zA-Z0-9]+)/) || [])[1] || (url.match(/\/([a-zA-Z0-9]+)$/) || [])[1];
    if (!id) return m.reply('❌ ID video tidak ditemukan di link itu.');
    const kandidat = ['https://cdn.videy.co/' + id + '.mp4', 'https://cdn.videy.co/' + id + '.m3u8'];
    for (const l of kandidat) {
      try {
        const r = await fetch(l, { method: 'HEAD', signal: AbortSignal.timeout(12000) });
        if (!r.ok) continue;
        await m.reply('📥 Mengunduh video…');
        const b = await fetch(l, { signal: AbortSignal.timeout(60000) });
        const buf = Buffer.from(await b.arrayBuffer());
        if (buf.length < 5000) continue;
        return sock.sendMessage(m.chat, { video: buf, mimetype: 'video/mp4', caption: '✅ Videy ' + id }, { quoted: m.raw });
      } catch (_) {}
    }
    return m.reply('⚠️ Video tidak bisa diunduh (mungkin sudah dihapus/privat).');
  } };

cmd.mediafire = { name: 'mediafire', alias: ['mf'], desc: 'Ambil link download langsung MediaFire', usage: P + 'mediafire <link>', category: 'downloader',
  async run({ m }) {
    const url = ekstrakUrl(m, []);
    if (!url) return m.reply('📦 Kirim link MediaFire.');
    try {
      const html = await (await fetch(url, { headers: HDR, signal: AbortSignal.timeout(20000) })).text();
      const link = (html.match(/href="(https:\/\/download[0-9]+\.mediafire\.com\/[^"]+)"/) || [])[1];
      const nama = (html.match(/<div class="filename">([^<]+)<\/div>/) || [])[1] || 'file';
      const ukuran = (html.match(/<span class="details">\(([^)]+)\)<\/span>/) || [])[1] || '-';
      if (!link) return m.reply('⚠️ Link download tidak ditemukan. Pastikan file masih publik.');
      return m.reply('📦 *MEDIAFIRE*\n\n┃ Nama : ' + nama + '\n┃ Ukuran : ' + ukuran + '\n┃ Link :\n' + link);
    } catch (e) {
      return m.reply('⚠️ Gagal membuka MediaFire: ' + String(e.message).slice(0, 80));
    }
  } };

cmd.gdrive = { name: 'gdrive', alias: ['gd'], desc: 'Ambil link download file Google Drive', usage: P + 'gdrive <link>', category: 'downloader',
  async run({ m }) {
    const url = ekstrakUrl(m, []);
    const id = (url.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || [])[1] || (url.match(/[?&]id=([a-zA-Z0-9_-]{10,})/) || [])[1];
    if (!id) return m.reply('📁 Kirim link Google Drive (file publik).');
    const langsung = 'https://drive.google.com/uc?export=download&id=' + id;
    const buka = 'https://drive.google.com/file/d/' + id + '/view';
    return m.reply('📁 *GOOGLE DRIVE*\n\n┃ ID : ' + id + '\n┃ Unduh langsung :\n' + langsung + '\n┃ Pratinjau :\n' + buka + '\n\n_Tips: file > 100MB perlu konfirmasi di browser._');
  } };

cmd.imgsearch = { name: 'imgsearch', alias: ['gimg'], desc: 'Cari gambar nyata sesuai kata kunci', usage: P + 'imgsearch <kata kunci>', category: 'downloader',
  async run({ sock, m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('🔍 Contoh: *' + P + 'imgsearch naruto*');
    /* FIX REQ-85: source.unsplash.com SUDAH DIMATIKAN Unsplash (2024), jadi perintah
       ini dulu SELALU gagal. Sekarang memakai Openverse (Creative Commons):
       benar-benar mencari foto sesuai kata kunci, tanpa API key. */
    const sumber = [
      async () => {
        const r = await fetch('https://api.openverse.org/v1/images/?q=' + encodeURIComponent(q) +
          '&page_size=10&license_type=all', { signal: AbortSignal.timeout(25000), headers: HDR });
        if (!r.ok) throw new Error('openverse ' + r.status);
        const j = await r.json();
        return (j.results || []).map(x => x.url).filter(Boolean);
      },
      async () => {
        const api = 'https://commons.wikimedia.org/w/api.php?action=query&generator=search' +
          '&gsrsearch=' + encodeURIComponent(q) + '&gsrnamespace=6&gsrlimit=10' +
          '&prop=imageinfo&iiprop=url&iiurlwidth=1024&format=json&origin=*';
        const r = await fetch(api, { signal: AbortSignal.timeout(20000), headers: HDR });
        if (!r.ok) throw new Error('commons ' + r.status);
        const j = await r.json();
        return Object.values(j?.query?.pages || {})
          .map(p => p.imageinfo?.[0]?.thumburl || p.imageinfo?.[0]?.url)
          .filter(u => u && /\.(jpe?g|png|webp)(\?|$)/i.test(u));
      }
    ];
    try {
      let kandidat = [];
      for (const ambil of sumber) {
        try { kandidat = await ambil(); } catch (_) { kandidat = []; }
        if (kandidat.length) break;
      }
      // coba beberapa gambar: sebagian sumber memblokir hotlink
      for (const pilih of kandidat.sort(() => Math.random() - 0.5).slice(0, 8)) {
        try {
          const img = await fetch(pilih, { signal: AbortSignal.timeout(25000), headers: HDR });
          if (!img.ok) continue;
          const buf = Buffer.from(await img.arrayBuffer());
          if (buf.length < 3000 || buf.length > 8e6) continue;
          return sock.sendMessage(m.chat, { image: buf, caption: '🔍 Hasil gambar: *' + q + '*' }, { quoted: m.raw });
        } catch (_) { /* lanjut kandidat berikutnya */ }
      }
      throw new Error('tidak ada gambar yang bisa diunduh');
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil gambar (' + String(e.message).slice(0, 40) + '). Coba lagi nanti.');
    }
  } };

cmd.bing = { name: 'bing', desc: 'Cari di Bing', usage: P + 'bing <kata kunci>', category: 'tools',
  async run({ m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('🔎 Contoh: *' + P + 'bing berita hari ini*');
    return m.reply('🔎 *BING — ' + q + '*\n\nhttps://www.bing.com/search?q=' + encodeURIComponent(q));
  } };

/* ==================== ANIME (AniList API, tanpa key) ==================== */
const ANILIST = 'https://graphql.anilist.co';
async function anilist(query, variables) {
  const r = await fetch(ANILIST, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ query, variables }), signal: AbortSignal.timeout(25000)
  });
  const j = await r.json();
  if (j.errors) throw new Error(j.errors[0].message);
  return j.data;
}
const Q_CARI = 'query($q:String,$n:Int){Page(perPage:$n){media(search:$q,type:ANIME,sort:SEARCH_MATCH){title{romaji english native}episodes averageScore seasonYear status description(asHtml:false) genres siteUrl coverImage{large}}}}';

cmd.anichin = { name: 'anichin', alias: ['animecari', 'animesearch'], desc: 'Cari anime (judul, skor, episode)', usage: P + 'anichin <judul>', category: 'anime',
  async run({ sock, m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('⛩️ Contoh: *' + P + 'anichin jujutsu kaisen*');
    try { await m.react('⛩️'); } catch (_) {}
    try {
      const d = await anilist(Q_CARI, { q, n: 5 });
      const list = d.Page.media || [];
      if (!list.length) return m.reply('❌ Anime *' + q + '* tidak ditemukan.');
      const teks = list.map((a, i) =>
        (i + 1) + '. *' + (a.title.romaji || a.title.english) + '*\n' +
        '   ┃ ' + (a.episodes || '?') + ' eps · skor ' + (a.averageScore || '-') + ' · ' + (a.seasonYear || '-') + '\n' +
        '   ┃ ' + (a.genres || []).slice(0, 3).join(', ') + '\n   ┃ ' + a.siteUrl
      ).join('\n\n');
      const cover = list[0].coverImage && list[0].coverImage.large;
      if (cover) {
        try {
          const r = await fetch(cover, { signal: AbortSignal.timeout(20000) });
          const buf = Buffer.from(await r.arrayBuffer());
          return sock.sendMessage(m.chat, { image: buf, caption: '⛩️ *HASIL PENCARIAN ANIME*\n\n' + teks }, { quoted: m.raw });
        } catch (_) {}
      }
      return m.reply('⛩️ *HASIL PENCARIAN ANIME*\n\n' + teks);
    } catch (e) {
      return m.reply('🔍 *CARI ANIME*\n\n⚠️ Pencarian gagal: ' + String(e.message).slice(0, 60) + '\n\n*Cara pakai:* *.anime <judul>*\nContoh: *.anime one piece*');
    }
  } };

cmd.otakudesu = { name: 'otakudesu', alias: ['animepopuler', 'otaku'], desc: 'Anime populer & rating tertinggi', usage: P + 'otakudesu', category: 'anime',
  async run({ m }) {
    try {
      const d = await anilist('query{Page(perPage:10){media(type:ANIME,sort:TRENDING_DESC){title{romaji}averageScore episodes seasonYear siteUrl}}}');
      const list = d.Page.media || [];
      return m.reply('🔥 *ANIME SEDANG POPULER*\n\n' + list.map((a, i) =>
        (i + 1) + '. ' + a.title.romaji + ' — ⭐' + (a.averageScore || '-') + ' · ' + (a.episodes || '?') + ' eps'
      ).join('\n') + '\n\n_Tap judul di anichin untuk detail._');
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil data anime.');
    }
  } };

cmd.animedetail = { name: 'animedetail', alias: ['winbu'], desc: 'Detail anime + sinopsis', usage: P + 'animedetail <judul>', category: 'anime',
  async run({ m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('🎬 Contoh: *' + P + 'animedetail one piece*');
    try {
      const d = await anilist(Q_CARI, { q, n: 1 });
      const a = (d.Page.media || [])[0];
      if (!a) return m.reply('❌ Tidak ditemukan.');
      const sinopsis = String(a.description || '-').replace(/<[^>]+>/g, '').slice(0, 600);
      return m.reply('🎬 *' + (a.title.romaji || a.title.english) + '*\n\n' +
        '┃ Judul JP : ' + (a.title.native || '-') + '\n┃ Episode : ' + (a.episodes || '?') + '\n' +
        '┃ Skor : ⭐' + (a.averageScore || '-') + '/100\n┃ Musim : ' + (a.seasonYear || '-') + '\n' +
        '┃ Status : ' + (a.status || '-') + '\n┃ Genre : ' + (a.genres || []).join(', ') + '\n\n' + sinopsis + '\n\n🔗 ' + a.siteUrl);
    } catch (e) {
      return m.reply('⚠️ Gagal mengambil detail anime.');
    }
  } };

cmd.kusonime = { name: 'kusonime', alias: ['samehadaku', 'animebatch'], desc: 'Cari anime untuk ditonton lengkap', usage: P + 'kusonime <judul>', category: 'anime',
  async run({ m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('📺 Contoh: *' + P + 'kusonime naruto*');
    try {
      const d = await anilist(Q_CARI, { q, n: 3 });
      const list = d.Page.media || [];
      if (!list.length) return m.reply('❌ Tidak ditemukan.');
      return m.reply('📺 *TEMUKAN TAYANGAN*\n\n' + list.map((a, i) =>
        (i + 1) + '. ' + (a.title.romaji || a.title.english) + ' (' + (a.seasonYear || '?') + ') — ' + (a.episodes || '?') + ' eps'
      ).join('\n') + '\n\n_Cari judul di Google: site:otakudesu atau site:samehadaku_');
    } catch (e) {
      return m.reply('⚠️ Gagal mencari.');
    }
  } };

cmd.animefinder = { name: 'animefinder', desc: 'Temukan anime dari genre', usage: P + 'animefinder <genre>', category: 'anime',
  async run({ m }) {
    const g = String(m.arg || '').trim();
    const genre = ['Action', 'Adventure', 'Comedy', 'Drama', 'Fantasy', 'Horror', 'Mystery', 'Romance', 'Sci-Fi', 'Slice of Life', 'Sports', 'Supernatural', 'Thriller']
      .find(x => x.toLowerCase() === g.toLowerCase()) || 'Action';
    try {
      const d = await anilist('query($g:String){Page(perPage:8){media(type:ANIME,genre:$g,sort:POPULARITY_DESC){title{romaji}averageScore}}', { g: genre });
      const list = d.Page.media || [];
      return m.reply('🎯 *ANIME GENRE ' + genre.toUpperCase() + '*\n\n' + list.map((a, i) => (i + 1) + '. ' + a.title.romaji + ' ⭐' + (a.averageScore || '-')).join('\n') +
        '\n\n_Genre lain: ' + ['Action', 'Comedy', 'Romance', 'Horror', 'Fantasy'].join(', ') + '_');
    } catch (e) {
      /* Bimbingan: sebutkan cara pakainya, bukan hanya "gagal". */
      return m.reply('🎌 *CARI ANIME PER GENRE*\n\n⚠️ Sumber data anime sedang tidak merespons.\n\n*Cara pakai:* *.animegenre <genre>*\nContoh: *.animegenre action*\n\nCoba lagi sebentar lagi ya 🙏');
    }
  } };

/* ==================== MANGA ====================
 * Sumber berlapis: Jikan (MyAnimeList) -> AniList (type MANGA) -> data lokal.
 * Tujuannya fitur TIDAK PERNAH mati walau salah satu API diblokir jaringan server.
 */
async function jikan(path) {
  /* BUG YANG DIPERBAIKI: timeout 20 detik. api.jikan.moe sering TIDAK
     MENJAWAB SAMA SEKALI (diuji: timeout 9 detik berturut-turut), sehingga
     .manhwa/.manhua/.mangalatest membuat user menunggu 20 detik SEBELUM
     memakai daftar cadangan lokal yang sebenarnya sudah tersedia.
     Sekarang 6 detik: kalau jikan diam, langsung pakai cadangan -> respons
     cepat dan tidak terasa "hang". */
  const r = await fetch('https://api.jikan.moe/v4' + path, { headers: HDR, signal: AbortSignal.timeout(6000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}
const MANGA_LOKAL = {
  populer: [
    ['One Piece', 9.2, 1100, 'manga'], ['Solo Leveling', 8.7, 179, 'manhwa'], ['Attack on Titan', 9.0, 139, 'manga'],
    ['Naruto', 8.4, 700, 'manga'], ['Jujutsu Kaisen', 8.6, 271, 'manga'], ['Tower of God', 8.5, 600, 'manhwa'],
    ['The Beginning After The End', 8.6, 190, 'manhwa'], ['Demon Slayer', 8.3, 205, 'manga'], ['Omniscient Reader', 8.8, 200, 'manhwa'],
    ['Bleach', 8.2, 686, 'manga'], ['Noblesse', 8.1, 544, 'manhwa'], ['Lookism', 8.0, 500, 'manhwa']
  ]
};
async function anilistManga(q, n) {
  const g = 'query($q:String,$n:Int){Page(perPage:$n){media(search:$q,type:MANGA,sort:SEARCH_MATCH){title{romaji english}chapters volumes averageScore status siteUrl coverImage{large}genres}}}';
  const d = await anilist(g, { q: q || '', n: n || 5 });
  return (d.Page.media || []).map(a => ({
    judul: a.title.romaji || a.title.english, chapter: a.chapters, volume: a.volumes,
    skor: a.averageScore ? (a.averageScore / 10).toFixed(1) : null, status: a.status,
    url: a.siteUrl, gambar: a.coverImage && a.coverImage.large, genre: (a.genres || []).join(', ')
  }));
}
async function anilistMangaPopuler(jenis, n) {
  const g = 'query($n:Int){Page(perPage:$n){media(type:MANGA,sort:POPULARITY_DESC){title{romaji english}chapters volumes averageScore status siteUrl coverImage{large}genres}}}';
  const d = await anilist(g, { n: n || 10 });
  let list = (d.Page.media || []).map(a => ({
    judul: a.title.romaji || a.title.english, chapter: a.chapters, volume: a.volumes,
    skor: a.averageScore ? (a.averageScore / 10).toFixed(1) : null, status: a.status,
    url: a.siteUrl, gambar: a.coverImage && a.coverImage.large, genre: (a.genres || []).join(', ')
  }));
  if (jenis) {
    const kata = jenis === 'manhwa' ? /korea|manhwa/i : /china|manhua/i;
    const saring = list.filter(x => kata.test(x.genre));
    if (saring.length >= 4) list = saring;
  }
  return list;
}
cmd.mangasearch = { name: 'mangasearch', alias: ['manga'], desc: 'Cari manga/manhwa/manhua', usage: P + 'mangasearch <judul>', category: 'anime',
  async run({ sock, m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('📚 Contoh: *' + P + 'mangasearch solo leveling*');
    try { await m.react('📚'); } catch (_) {}
    let list = [], img = null, sumber = '';
    try {
      const d = await jikan('/manga?q=' + encodeURIComponent(q) + '&limit=5');
      list = (d.data || []).map(a => ({ judul: a.title, chapter: a.chapters, skor: a.score, status: a.status, url: a.url, gambar: a.images && a.images.jpg && a.images.jpg.image_url }));
      sumber = 'MyAnimeList';
    } catch (_) {}
    if (!list.length) {
      try {
        const alt = await anilistManga(q, 5);
        list = alt.map(a => ({ judul: a.judul, chapter: a.chapter, skor: a.skor, status: a.status, url: a.url, gambar: a.gambar }));
        sumber = 'AniList';
      } catch (_) {}
    }
    if (!list.length) {
      const cari = MANGA_LOKAL.populer.filter(m => m[0].toLowerCase().includes(q.toLowerCase()));
      list = (cari.length ? cari : MANGA_LOKAL.populer.slice(0, 5)).map(m => ({ judul: m[0], chapter: m[2], skor: m[1], url: 'https://myanimelist.net/manga.php?q=' + encodeURIComponent(m[0]) }));
      sumber = 'data lokal';
    }
    img = list[0] && list[0].gambar;
    const teks = list.map((a, i) => (i + 1) + '. *' + a.judul + '*\n   ┃ ' + (a.chapter || '?') + ' ch · ⭐' + (a.skor || '-') + (a.status ? ' · ' + a.status : '') + (a.url ? '\n   ┃ ' + a.url : '')).join('\n\n');
    const judulPesan = '📚 *HASIL PENCARIAN MANGA* _(' + sumber + ')_\n\n' + teks;
    if (img) {
      try {
        const r = await fetch(img, { signal: AbortSignal.timeout(20000) });
        const buf = Buffer.from(await r.arrayBuffer());
        return sock.sendMessage(m.chat, { image: buf, caption: judulPesan }, { quoted: m.raw });
      } catch (_) {}
    }
    return m.reply(judulPesan);
  } };

cmd.manhwa = { name: 'manhwa', desc: 'Manga Korea populer (manhwa)', usage: P + 'manhwa', category: 'anime',
  async run({ m }) {
    let list = [];
    try {
      const d = await jikan('/top/manga?filter=bypopularity&limit=10&type=manhwa');
      list = (d.data || []).map(a => ({ judul: a.title, skor: a.score, chapter: a.chapters }));
    } catch (_) {}
    if (!list.length) {
      try { list = await anilistMangaPopuler('manhwa', 10); } catch (_) {}
    }
    if (!list.length) list = MANGA_LOKAL.populer.filter(m => m[3] === 'manhwa').map(m => ({ judul: m[0], skor: m[1], chapter: m[2] }));
    return m.reply('🇰🇷 *MANHWA POPULER*\n\n' + list.slice(0, 10).map((a, i) => (i + 1) + '. ' + a.judul + ' — ⭐' + (a.skor || '-') + ' (' + (a.chapter || '?') + ' ch)').join('\n'));
  } };

cmd.manhua = { name: 'manhua', desc: 'Manga China populer (manhua)', usage: P + 'manhua', category: 'anime',
  async run({ m }) {
    let list = [];
    try {
      const d = await jikan('/top/manga?filter=bypopularity&limit=10&type=manhua');
      list = (d.data || []).map(a => ({ judul: a.title, skor: a.score, chapter: a.chapters }));
    } catch (_) {}
    if (!list.length) {
      try { list = await anilistMangaPopuler('manhua', 10); } catch (_) {}
    }
    if (!list.length) list = MANGA_LOKAL.populer.filter(m => m[3] === 'manhua').map(m => ({ judul: m[0], skor: m[1], chapter: m[2] }));
    return m.reply('🇨🇳 *MANHUA POPULER*\n\n' + list.slice(0, 10).map((a, i) => (i + 1) + '. ' + a.judul + ' — ⭐' + (a.skor || '-') + ' (' + (a.chapter || '?') + ' ch)').join('\n'));
  } };

cmd.komik = { name: 'komik', desc: 'Cari komik (manga Jepang)', usage: P + 'komik <judul>', category: 'anime',
  async run({ m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('📖 Contoh: *' + P + 'komik one piece*');
    let list = [];
    try {
      const d = await jikan('/manga?q=' + encodeURIComponent(q) + '&type=manga&limit=5');
      list = (d.data || []).map(a => ({ judul: a.title, skor: a.score, chapter: a.chapters, url: a.url }));
    } catch (_) {}
    if (!list.length) {
      try { list = await anilistManga(q, 5); } catch (_) {}
    }
    if (!list.length) {
      const cari = MANGA_LOKAL.populer.filter(m => m[0].toLowerCase().includes(q.toLowerCase()));
      list = (cari.length ? cari : MANGA_LOKAL.populer.slice(0, 3)).map(m => ({ judul: m[0], skor: m[1], chapter: m[2], url: 'https://myanimelist.net/manga.php?q=' + encodeURIComponent(m[0]) }));
    }
    return m.reply('📖 *KOMIK: ' + q + '*\n\n' + list.map((a, i) => (i + 1) + '. ' + a.judul + ' — ⭐' + (a.skor || '-') + ' (' + (a.chapter || '?') + ' ch)' + (a.url ? '\n   ' + a.url : '')).join('\n\n'));
  } };

cmd.mangalatest = { name: 'mangalatest', alias: ['mangainfo'], desc: 'Manga terbaru / sedang terbit', usage: P + 'mangalatest', category: 'anime',
  async run({ m }) {
    let list = [];
    try {
      const d = await jikan('/manga?status=publishing&order_by=popularity&sort=desc&limit=10');
      list = (d.data || []).map(a => ({ judul: a.title, skor: a.score }));
    } catch (_) {}
    if (!list.length) {
      try { list = await anilistMangaPopuler(null, 10); } catch (_) {}
    }
    if (!list.length) list = MANGA_LOKAL.populer.map(m => ({ judul: m[0], skor: m[1] }));
    return m.reply('🆕 *MANGA SEDANG TERBIT*\n\n' + list.slice(0, 10).map((a, i) => (i + 1) + '. ' + a.judul + ' — ⭐' + (a.skor || '-')).join('\n'));
  } };

cmd.mangachapter = { name: 'mangachapter', desc: 'Info chapter manga', usage: P + 'mangachapter <judul>', category: 'anime',
  async run({ m }) {
    const q = String(m.arg || '').trim();
    if (!q) return m.reply('📄 Contoh: *' + P + 'mangachapter one piece*');
    let a = null;
    try {
      const d = await jikan('/manga?q=' + encodeURIComponent(q) + '&limit=1');
      const x = (d.data || [])[0];
      if (x) a = { judul: x.title, chapter: x.chapters, volume: x.volumes, status: x.status, url: x.url, terbit: x.published && x.published.string };
    } catch (_) {}
    if (!a) {
      try {
        const alt = await anilistManga(q, 1);
        if (alt[0]) a = { judul: alt[0].judul, chapter: alt[0].chapter, volume: alt[0].volume, status: alt[0].status, url: alt[0].url, terbit: '-' };
      } catch (_) {}
    }
    if (!a) {
      const lokal = MANGA_LOKAL.populer.find(m => m[0].toLowerCase().includes(q.toLowerCase()));
      if (lokal) a = { judul: lokal[0], chapter: lokal[2], volume: '-', status: 'sedang terbit', url: 'https://myanimelist.net/manga.php?q=' + encodeURIComponent(lokal[0]), terbit: '-' };
    }
    if (!a) return m.reply('❌ Manga *' + q + '* tidak ditemukan.');
    return m.reply('📄 *' + a.judul + '*\n\n┃ Total chapter : ' + (a.chapter || 'masih berjalan') + '\n┃ Volume : ' + (a.volume || '-') + '\n┃ Status : ' + (a.status || '-') + '\n┃ Terbit : ' + (a.terbit || '-') + '\n\n🔗 ' + (a.url || '-'));
  } };

/* ==================== POKEDEX (PokeAPI) ==================== */
cmd.pokedex = { name: 'pokedex', alias: ['pokeinfo', 'pokemoninfo'], desc: 'Data lengkap pokemon dari PokeAPI', usage: P + 'pokedex pikachu', category: 'pokemon',
  async run({ sock, m }) {
    const q = String(m.arg || '').trim().toLowerCase() || 'pikachu';
    try { await m.react('🔴'); } catch (_) {}
    try {
      const d = await jfetch('https://pokeapi.co/api/v2/pokemon/' + encodeURIComponent(q));
      const sp = await jfetch('https://pokeapi.co/api/v2/pokemon-species/' + d.id);
      const nama = d.name.charAt(0).toUpperCase() + d.name.slice(1);
      const tipe = d.types.map(t => t.type.name).join(', ');
      const stat = d.stats.map(s => s.stat.name + ': ' + s.base_stat).join(' · ');
      const desc = ((sp.flavor_text_entries || []).find(x => x.language.name === 'en') || {}).flavor_text || '';
      const img = d.sprites.other['official-artwork'].front_default || d.sprites.front_default;
      const teks = '🔴 *' + nama.toUpperCase() + '* #' + d.id + '\n\n┃ Tipe : ' + tipe + '\n┃ Tinggi : ' + (d.height / 10) + ' m · Berat: ' + (d.weight / 10) + ' kg\n' +
        '┃ Kemampuan : ' + d.abilities.map(a => a.ability.name).join(', ') + '\n┃ Stat : ' + stat + '\n\n' +
        String(desc).replace(/\f|\n/g, ' ').slice(0, 320);
      if (img) {
        try {
          const r = await fetch(img, { signal: AbortSignal.timeout(20000) });
          const buf = Buffer.from(await r.arrayBuffer());
          return sock.sendMessage(m.chat, { image: buf, caption: teks }, { quoted: m.raw });
        } catch (_) {}
      }
      return m.reply(teks);
    } catch (e) {
      return m.reply('❌ Pokemon *' + q + '* tidak ditemukan. Coba nama Inggris (pikachu, charizard, mewtwo).');
    }
  } };

cmd.pokeball = { name: 'pokeball', desc: 'Beli pokeball untuk menangkap pokemon', usage: P + 'pokeball', category: 'pokemon',
  async run({ m }) {
    const d = db.load(); d.ekonomi = d.ekonomi || {};
    const id = String(m.sender).split('@')[0];
    d.ekonomi[id] = Object.assign({ uang: 5000, bank: 0, xp: 0, level: 1, inv: {}, item: {}, pokedex: {} }, d.ekonomi[id] || {});
    const u = d.ekonomi[id];
    const harga = 500;
    if (u.uang < harga) return m.reply('💸 Uangmu kurang. Butuh ' + kur(harga) + ', kamu punya ' + kur(u.uang) + '.\nKerja dulu: *' + P + 'kerja*');
    u.uang -= harga; u.item.pokeball = (u.item.pokeball || 0) + 1; db.save();
    return m.reply('🔴 Beli 1 *Pokeball* — sisa uang ' + kur(u.uang) + '\nTotal pokeball: ' + u.item.pokeball + '\n\nTangkap: *' + P + 'catch*');
  } };

cmd.pokemonteam = { name: 'pokemonteam', alias: ['poketeam'], desc: 'Lihat tim & pokedex pokemonmu', usage: P + 'pokemonteam', category: 'pokemon',
  async run({ m }) {
    const d = db.load(); d.ekonomi = d.ekonomi || {};
    const id = String(m.sender).split('@')[0];
    d.ekonomi[id] = Object.assign({ uang: 5000, bank: 0, xp: 0, level: 1, inv: {}, item: {}, pokedex: {} }, d.ekonomi[id] || {});
    const u = d.ekonomi[id];
    const poke = Object.entries(u.pokedex || {});
    const teks = poke.length
      ? poke.map(([n, v], i) => (i + 1) + '. ' + n + (v && v.level ? ' — Lv ' + v.level : '')).join('\n')
      : '_Belum punya pokemon. Coba *' + P + 'catch*_';
    return m.reply('🔴 *TIM POKEMON ' + String(m.pushName || 'Kamu').toUpperCase() + '*\n\n' + teks +
      '\n\n┃ Pokeball : ' + (u.item.pokeball || 0) + '\n┃ Uang : ' + kur(u.uang));
  } };

cmd.pokemonrelease = { name: 'pokemonrelease', alias: ['lepaspoke'], desc: 'Lepaskan pokemon dari tim', usage: P + 'pokemonrelease <nama>', category: 'pokemon',
  async run({ m }) {
    const nama = String(m.arg || '').trim().toLowerCase();
    if (!nama) return m.reply('Contoh: *' + P + 'pokemonrelease pikachu*');
    const d = db.load(); d.ekonomi = d.ekonomi || {};
    const id = String(m.sender).split('@')[0];
    const u = d.ekonomi[id];
    if (!u || !u.pokedex) return m.reply('Kamu belum punya pokemon.');
    const kunci = Object.keys(u.pokedex).find(k => k.toLowerCase() === nama);
    if (!kunci) return m.reply('❌ Pokémon *' + nama + '* tidak ada di timmu.');
    delete u.pokedex[kunci];
    const d2 = d.ekonomi[id]; d2.uang += 1200;
    db.save();
    return m.reply('👋 *' + kunci + '* dilepas. Bonus perpisahan: ' + kur(1200) + '.');
  } };

/* ==================== USER / UTILITAS ==================== */
cmd.limit = { name: 'limit', alias: ['ceklimit'], desc: 'Cek sisa limit harianmu', usage: P + 'limit', category: 'user',
  async run({ m }) {
    const d = db.load(); d.user = d.user || {};
    const id = String(m.sender).split('@')[0];
    d.user[id] = Object.assign({ limit: 25, limitTgl: '' }, d.user[id] || {});
    const u = d.user[id];
    const hari = new Date().toISOString().slice(0, 10);
    if (u.limitTgl !== hari) { u.limit = 25; u.limitTgl = hari; db.save(); }
    /* sumber kebenaran tunggal (dulu membaca d.premium[id] yang tak pernah diisi) */
    const premAktif = require('../lib/premium').tier(m.sender) !== 'free';
    return m.reply('📊 *LIMIT ' + String(m.pushName || 'Kamu').toUpperCase() + '*\n\n┃ Sisa limit : ' + u.limit + '/25\n' +
      '┃ Status : ' + (premAktif ? '👑 Premium (tanpa batas)' : 'Gratis') + '\n\n_Limit dipakai untuk fitur AI & downloader._');
  } };

cmd.premium = { name: 'premium', alias: ['cekpremium', 'mypremium'], desc: 'Cek status premium', usage: P + 'premium', category: 'user',
  async run({ m }) {
    /* BUG YANG DIPERBAIKI: perintah ini dulu membaca d.premium[id] — objek
       yang TIDAK PERNAH diisi oleh addpremium (owner.js) maupun .buyprem.
       Keduanya menyimpan di database.user(jid).premium. Jadi user premium
       SELALU dijawab "bukan pengguna premium". Sekarang memakai satu sumber
       kebenaran: lib/premium.js. */
    const prem = require('../lib/premium');
    const i = prem.info(m.sender);
    if (!i.premium) return m.reply('👤 Kamu *bukan* pengguna premium.\n\nBeli: *' + P + 'buyprem*');
    const sampai = i.sampai ? i.sampai.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) : '-';
    return m.reply('👑 *PREMIUM AKTIF*\n\n┃ Tier : ' + i.namaTier + '\n┃ Sisa hari : ' + i.sisaHari + '\n┃ Sampai : ' + sampai);
  } };

cmd.mystats = { name: 'mystats', alias: ['statku'], desc: 'Statistik lengkap dirimu', usage: P + 'mystats', category: 'user',
  async run({ m }) {
    const d = db.load();
    const id = String(m.sender).split('@')[0];
    const u = (d.ekonomi && d.ekonomi[id]) || { uang: 0, bank: 0, xp: 0, level: 1 };
    const xpPerLevel = 100;
    const keLevel = Math.floor((u.xp || 0) / xpPerLevel) + 1;
    return m.reply('📊 *STATISTIK ' + String(m.pushName || 'Kamu').toUpperCase() + '*\n\n' +
      '┃ Level : ' + (u.level || 1) + ' (' + (u.xp || 0) + ' XP)\n┃ Uang : ' + kur(u.uang) + '\n┃ Bank : ' + kur(u.bank) + '\n' +
      '┃ Pokemon : ' + Object.keys(u.pokedex || {}).length + '\n┃ Status : ' + (require('../lib/premium').tier(m.sender) !== 'free' ? '👑 Premium' : 'Gratis') + '\n\n' +
      '_Naik level butuh ' + xpPerLevel + ' XP per level (kerja, game, daily)._');
  } };

cmd.runtimeup = { name: 'runtimeup', alias: ['uptimebot'], desc: 'Lama bot berjalan', usage: P + 'runtimeup', category: 'info',
  async run({ m }) {
    const s = Math.floor(process.uptime());
    const h = Math.floor(s / 3600), mn = Math.floor((s % 3600) / 60), dt = s % 60;
    return m.reply('⏱️ *RUNTIME BOT*\n\n┃ ' + (h ? h + ' jam ' : '') + (mn ? mn + ' menit ' : '') + dt + ' detik\n┃ Memori : ' + Math.round(process.memoryUsage().rss / 1048576) + ' MB');
  } };

cmd.runtime = { name: 'runtime', alias: ['uptime'], desc: 'Lama bot berjalan (runtime)', usage: P + 'runtime', category: 'info',
  async run({ m }) {
    const s = Math.floor(process.uptime());
    const h = Math.floor(s / 3600), mn = Math.floor((s % 3600) / 60), dt = s % 60;
    const mem = process.memoryUsage();
    return m.reply('⏱️ *RUNTIME BOT*\n\n┃ Aktif : ' + (h ? h + ' jam ' : '') + (mn ? mn + ' menit ' : '') + dt + ' detik' +
      '\n┃ Memori : ' + Math.round(mem.rss / 1048576) + ' MB (heap ' + Math.round(mem.heapUsed / 1048576) + ' MB)' +
      '\n┃ Node : v' + process.version.replace('v', '') + '\n┃ Platform : ' + process.platform + ' ' + process.arch);
  } };

cmd.listprem = { name: 'listprem', alias: ['listpremium2'], desc: 'Daftar pengguna premium', usage: P + 'listprem', category: 'info',
  async run({ m }) {
    const d = db.load();
    const prem = Object.entries(d.premium || {});
    if (!prem.length) return m.reply('👑 *DAFTAR PREMIUM*\n\n_Belum ada pengguna premium._\n\nTambah: *' + P + 'addpremium <nomor> <hari>*');
    return m.reply('👑 *DAFTAR PREMIUM (' + prem.length + ')*\n\n' + prem.map(([id, v], i) => {
      const sisa = v && v.expired ? Math.ceil((v.expired - Date.now()) / 86400000) : '∞';
      return (i + 1) + '. +' + id + ' — sisa ' + sisa + ' hari';
    }).join('\n'));
  } };

cmd.listmod = { name: 'listmod', desc: 'Daftar moderator bot', usage: P + 'listmod', category: 'info',
  async run({ m }) {
    const d = db.load();
    const mod = (d.moderator || d.mod || []);
    const arr = Array.isArray(mod) ? mod : Object.keys(mod);
    if (!arr.length) return m.reply('🛡️ *DAFTAR MODERATOR*\n\n_Belum ada moderator._\n\nTambah: *' + P + 'addmod <nomor>*');
    return m.reply('🛡️ *MODERATOR (' + arr.length + ')*\n\n' + arr.map((x, i) => (i + 1) + '. +' + String(x).split('@')[0]).join('\n'));
  } };

cmd.wame = { name: 'wame', desc: 'Ambil link wa.me dari nomor/reply', usage: P + 'wame (reply / ketik nomor)', category: 'grup',
  async run({ m }) {
    /* BUG YANG DIPERBAIKI:
       1) Nomor lokal "081234567890" dipakai apa adanya -> link wa.me/081234567890
          TIDAK VALID (WhatsApp mensyaratkan awalan kode negara, tanpa 0).
       2) Nomor yang diketik dengan spasi/strip/+ kadang menyisakan 0 di depan.
       3) Tanpa argumen DAN tanpa reply, bot diam-diam memakai nomor PENGIRIM
          padahal user tidak memintanya.
       Sekarang nomor dinormalkan ke format internasional (62...). */
    const apaAdanya = (m.mentionedJid && m.mentionedJid[0]) || (m.quoted && m.quoted.sender) || String(m.arg || '');
    const adaPetunjuk = !!(m.mentionedJid?.length || m.quoted || String(m.arg || '').trim());
    if (!adaPetunjuk) {
      return m.reply('💬 *WA.ME*\n\nContoh:\n• *' + P + 'wame 081234567890*\n• *' + P + 'wame 6281234567890*\n• atau reply/tag pesan orang');
    }
    let nomor = String(apaAdanya || '').split('@')[0].split(':')[0].replace(/[^0-9]/g, '');
    // normalisasi: 08xxx -> 628xxx, 8xxx -> 628xxx, +62 -> 62
    if (nomor.startsWith('0')) nomor = '62' + nomor.slice(1);
    else if (nomor.startsWith('8')) nomor = '62' + nomor;
    if (!/^62\d{7,15}$/.test(nomor)) {
      return m.reply('❌ Nomor *' + (nomor || '?') + '* tidak valid.\n\nContoh benar: *' + P + 'wame 081234567890*');
    }
    return m.reply('💬 *WA.ME*\n\n┃ Nomor : +' + nomor + '\n┃ Link :\nhttps://wa.me/' + nomor);
  } };

cmd.revoke = { name: 'revoke', desc: 'Ganti link grup (reset invite)', usage: P + 'revoke', category: 'grup', group: true, admin: true, botAdmin: true,
  async run({ sock, m }) {
    if (!m.isGroup) return m.reply('Perintah ini hanya untuk grup.');
    try {
      await sock.groupRevokeInvite(m.chat);
      const kode = await sock.groupInviteCode(m.chat);
      return m.reply('🔗 Link grup sudah direset.\n\nLink baru:\nhttps://chat.whatsapp.com/' + kode);
    } catch (e) { return m.reply('⚠️ Gagal mereset link: ' + String(e.message).slice(0, 70)); }
  } };

/* BUG YANG DIPERBAIKI: ketiga perintah ini menulis ke `db.setting` (TUNGGAL),
   padahal seluruh bot membaca `db.settings` (JAMAK) lewat db.settings().
   Akibatnya nama bot / nama owner / mode perawatan tersimpan ke objek yang
   tidak pernah dibaca siapa pun -> perintah terasa "tidak berefek".
   Sekarang ditulis ke settings() yang benar, lalu diterapkan ke cfg.runtime. */
cmd.setbotname = { name: 'setbotname', desc: 'Ubah nama bot', usage: P + 'setbotname <nama>', category: 'owner', owner: true,
  async run({ m }) {
    const nama = String(m.arg || '').trim();
    if (!nama) return m.reply('Contoh: *' + P + 'setbotname Zireku Bot*');
    const st = db.settings();
    st.botName = nama.slice(0, 30);
    db.save();
    cfg.botName = st.botName; // langsung berlaku, tidak perlu restart
    return m.reply('✅ Nama bot diubah jadi *' + st.botName + '*.');
  } };

cmd.setownername = { name: 'setownername', desc: 'Ubah nama owner bot', usage: P + 'setownername <nama>', category: 'owner', owner: true,
  async run({ m }) {
    const nama = String(m.arg || '').trim();
    if (!nama) return m.reply('Contoh: *' + P + 'setownername Eyan*');
    const st = db.settings();
    st.ownerName = nama.slice(0, 30);
    db.save();
    cfg.ownerName = st.ownerName;
    return m.reply('✅ Nama owner diubah jadi *' + st.ownerName + '*.');
  } };

cmd.maintenance = { name: 'maintenance', desc: 'Mode perawatan bot (on/off)', usage: P + 'maintenance on|off', category: 'owner', owner: true,
  async run({ m }) {
    // BUG YANG DIPERBAIKI: dulu menulis ke db.setting (tunggal) -> tidak pernah
    // dibaca, sekaligus TIDAK ADA penegakan sama sekali. Sekarang tersimpan di
    // db.settings dan benar-benar memblokir perintah non-owner (lihat index.js).
    const st = db.settings();
    const mode = String(m.arg || '').toLowerCase();
    if (!/^(on|off)$/.test(mode)) return m.reply('Status: *' + (st.maintenance ? 'ON' : 'OFF') + '*\nUbah: *' + P + 'maintenance on* / *off*');
    st.maintenance = mode === 'on';
    db.save();
    return m.reply(mode === 'on' ? '🔧 Mode perawatan *AKTIF* — perintah non-owner dimatikan.' : '✅ Mode perawatan *NONAKTIF*.');
  } };

cmd.shutdown = { name: 'shutdown', desc: 'Matikan proses bot (perlu konfirmasi)', usage: P + 'shutdown confirm', category: 'owner', owner: true,
  async run({ m }) {
    // PENGAMAN: tanpa kata 'confirm' bot TIDAK dimatikan (dulu .shutdown tanpa arg
    // langsung process.exit -> audit/smoke ikut mati di tengah jalan).
    const ok = /confirm|ya|yes/i.test(String(m.arg || ''));
    if (!ok) return m.reply('⚠️ *KONFIRMASI DIPERLUKAN*\n\nIni akan mematikan proses bot.\nKetik: *' + P + 'shutdown confirm*\n\n_Nyalakan lagi dengan pm2 start di server._');
    await m.reply('👋 Bot dimatikan. Nyalakan lagi dengan *pm2 start eyanvers*.');
    if (!process.env.AUDIT_MODE) setTimeout(() => { try { process.exit(0); } catch (_) {} }, 1500);
  } };

cmd.tambahsewa = { name: 'tambahsewa', desc: 'Tambah masa sewa user (hari)', usage: P + 'tambahsewa <nomor> <hari>', category: 'owner', owner: true,
  async run({ m }) {
    const bagian = String(m.arg || '').split(/\s+/);
    const nomor = (bagian[0] || '').replace(/[^0-9]/g, '');
    const hari = parseInt(bagian[1], 10);
    if (!nomor || !hari) return m.reply('Contoh: *' + P + 'tambahsewa 6281234567890 30*');
    const d = db.load(); d.sewa = d.sewa || {};
    d.sewa[nomor] = (d.sewa[nomor] && d.sewa[nomor] > Date.now() ? d.sewa[nomor] : Date.now()) + hari * 86400000;
    db.save();
    return m.reply('✅ Sewa *' + nomor + '* ditambah ' + hari + ' hari.\nBerakhir: ' + new Date(d.sewa[nomor]).toLocaleDateString('id-ID'));
  } };

cmd.hapussewa = { name: 'hapussewa', desc: 'Hapus masa sewa user', usage: P + 'hapussewa <nomor>', category: 'owner', owner: true,
  async run({ m }) {
    const nomor = String(m.arg || '').replace(/[^0-9]/g, '');
    if (!nomor) return m.reply('Contoh: *' + P + 'hapussewa 6281234567890*');
    const d = db.load(); d.sewa = d.sewa || {};
    const ada = !!d.sewa[nomor];
    delete d.sewa[nomor]; db.save();
    return m.reply(ada ? '✅ Sewa *' + nomor + '* dihapus.' : 'ℹ️ Nomor itu tidak punya masa sewa.');
  } };

cmd.antilinkgc = { name: 'antilinkgc', alias: ['antilinkgrup'], desc: 'Anti link grup lain (on/off)', usage: P + 'antilinkgc on|off', category: 'grup', group: true,
  async run({ m }) {
    // FIX REQ-85: dulu menulis ke d.grup[] padahal database memakai d.groups[]
    // (db.group()) -> setelan TERSIMPAN tapi TIDAK PERNAH terbaca sistem.
    const g = db.group(m.chat);
    const aksi = String(m.arg || '').toLowerCase();
    if (!/^(on|off)$/.test(aksi)) return m.reply('Anti-link grup: *' + (g.antilinkgc ? 'ON' : 'OFF') + '*\nUbah: *' + P + 'antilinkgc on*');
    g.antilinkgc = aksi === 'on'; db.save();
    return m.reply('🔗 Anti-link grup *' + aksi.toUpperCase() + '* di chat ini.');
  } };

cmd.antilinkwa = { name: 'antilinkwa', desc: 'Anti link saluran/channel WhatsApp (on/off)', usage: P + 'antilinkwa on|off', category: 'grup', group: true,
  async run({ m }) {
    // FIX REQ-85: dulu menulis ke d.grup[] padahal database memakai d.groups[]
    // (db.group()) -> setelan TERSIMPAN tapi TIDAK PERNAH terbaca sistem.
    const g = db.group(m.chat);
    const aksi = String(m.arg || '').toLowerCase();
    if (!/^(on|off)$/.test(aksi)) return m.reply('Anti-link WhatsApp: *' + (g.antilinkwa ? 'ON' : 'OFF') + '*\nUbah: *' + P + 'antilinkwa on*');
    g.antilinkwa = aksi === 'on'; db.save();
    return m.reply('📢 Anti-link WhatsApp *' + aksi.toUpperCase() + '* di chat ini.');
  } };

cmd.setopen = { name: 'setopen', desc: 'Buka grup (semua bisa kirim pesan)', usage: P + 'setopen', category: 'grup', group: true, admin: true, botAdmin: true,
  async run({ sock, m }) {
    if (!m.isGroup) return m.reply('Hanya untuk grup.');
    try { await sock.groupSettingUpdate(m.chat, 'not_announcement'); return m.reply('🔓 Grup dibuka — semua anggota bisa mengirim pesan.'); }
    catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 60)); }
  } };

cmd.setclose = { name: 'setclose', desc: 'Tutup grup (hanya admin)', usage: P + 'setclose', category: 'grup', group: true, admin: true, botAdmin: true,
  async run({ sock, m }) {
    if (!m.isGroup) return m.reply('Hanya untuk grup.');
    try { await sock.groupSettingUpdate(m.chat, 'announcement'); return m.reply('🔒 Grup ditutup — hanya admin yang bisa kirim pesan.'); }
    catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 60)); }
  } };

cmd.setgoodbye = { name: 'setgoodbye', desc: 'Atur pesan perpisahan grup', usage: P + 'setgoodbye <teks>', category: 'grup', group: true, admin: true,
  async run({ m }) {
    const teks = String(m.arg || '').trim();
    const g = db.group(m.chat);
    if (!teks) return m.reply('Pesan goodbye sekarang:\n' + (g.goodbye || '_(belum diatur)_') +
      '\n\nAtur: *' + P + 'setgoodbye Selamat jalan @user 👋*');
    g.goodbye = teks.slice(0, 300); db.save();
    const aktif = !!g.left;
    return m.reply('✅ Pesan goodbye disimpan.' +
      (aktif ? '\nPesan ini akan dikirim saat member keluar.' :
        '\n⚠️ Pesan perpisahan masih NONAKTIF — nyalakan dulu: *' + P + 'left on*') +
      '\n💡 Placeholder: {nama} = member, {grup} = nama grup');
  } };

cmd.reject = { name: 'reject', alias: ['tolakjoin'], desc: 'Tolak permintaan join grup', usage: P + 'reject (reply kartu join)', category: 'grup', group: true, admin: true, botAdmin: true,
  async run({ sock, m }) {
    const kode = (String(m.arg || '').match(/\d{6,}|[A-Za-z0-9]{15,}/) || [])[0];
    if (!kode) return m.reply('Reply kartu permintaan join dengan *' + P + 'reject*');
    try { await sock.groupRequestParticipantsUpdate(m.chat, [kode + '@s.whatsapp.net'], 'reject'); return m.reply('❌ Permintaan join ditolak.'); }
    catch (e) { return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70)); }
  } };

module.exports = { category: 'tools', commands: cmd };
