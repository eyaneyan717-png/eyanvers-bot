'use strict';
/* ============================================================================
 * ZIREKU GELOMBANG 14 — ALTERNATIF untuk menu yang sumber aslinya mati.
 *
 * Sumber asli (otakudesu 523, anichin 403, komiku 403, nekopoi mati, jikan mati,
 * instagram login-wall) tidak bisa dipakai. Alternatif yang DIPAKAI di sini —
 * semuanya diuji 2026-12-10:
 *   • **AniList GraphQL**  (POST graphql.anilist.co) → 200, anime lengkap:
 *     cari, detail, skor, genre, jadwal tayang, daftar episode, tautan streaming
 *     resmi (streamingEpisodes).
 *   • **Kitsu API** sebagai cadangan anime/manga.
 *   • **Dailymotion API** → pencarian video.
 *   • **bible-api.com** → ayat Alkitab.
 *   • **CNN Indonesia RSS** → berita.
 *   • **t.me** → info grup/channel Telegram.
 *   • **Google Translate TTS** → pengganti elevenlabs (suara bahasa Indonesia).
 * ========================================================================== */
const cfg = require('../config');
const gambar = require('../lib/gambar');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const GARIS = '────────────────────';
const daftar = [];

async function minta(url, opsi = {}, ms = 25000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  try {
    const r = await fetch(url, {
      ...opsi, signal: ctl.signal,
      headers: { accept: '*/*', 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', ...(opsi.headers || {}) },
    });
    const teks = await r.text();
    try { return JSON.parse(teks); } catch (_) { return { __teks: teks, __status: r.status }; }
  } catch (e) { return { __error: e.name === 'AbortError' ? 'waktu habis' : e.message }; }
  finally { clearTimeout(t); }
}

/* cache 60 detik + coba ulang: AniList membatasi permintaan beruntun (429) */
const CACHE = new Map();
const CACHE_MS = 60000;
async function anilist(query) {
  const kunci = query;
  const simpanan = CACHE.get(kunci);
  if (simpanan && Date.now() - simpanan.t < CACHE_MS) return simpanan.data;

  const kirim = () => minta('https://graphql.anilist.co', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query }),
  });

  let r = await kirim();
  let pesan = r.__error || (r.errors && r.errors[0] && r.errors[0].message) || '';
  if (/too many|429/i.test(pesan)) {
    await new Promise((res) => setTimeout(res, 2500));
    r = await kirim();
    pesan = r.__error || (r.errors && r.errors[0] && r.errors[0].message) || '';
  }
  if (r.__error) return { error: r.__error, sibuk: /too many|429/i.test(pesan) };
  if (r.errors) return { error: pesan, sibuk: /too many|429/i.test(pesan) };
  const data = r.data || {};
  CACHE.set(kunci, { t: Date.now(), data });
  return data;
}

/* cadangan kalau AniList sedang membatasi: Kitsu API (diuji 200) */
async function kitsuCari(q, batas = 6) {
  const r = await minta(`https://kitsu.io/api/edge/anime?filter%5Btext%5D=${encodeURIComponent(q)}&page%5Blimit%5D=${batas}`);
  if (!r || r.__error || !r.data) return { error: 'kitsu gagal' };
  const list = r.data.map((x) => {
    const a = x.attributes || {};
    return {
      id: 0,
      title: { romaji: (a.canonicalTitle || (a.titles && a.titles.en_jp) || '') },
      episodes: a.episodeCount,
      averageScore: a.averageRating ? Math.round(Number(a.averageRating)) : null,
      seasonYear: (a.startDate || '').slice(0, 4),
      status: a.status,
      __kitsu: x.id,
    };
  });
  return { list, teks: list.map((m, i) => `${i + 1}. *${judulAnime(m)}*${m.seasonYear ? ` (${m.seasonYear})` : ''}${m.episodes ? ` · ${m.episodes} eps` : ''}${m.averageScore ? ` · ⭐${m.averageScore}` : ''}`).join('\n') + '\n\n(sumber cadangan: Kitsu)' };
}

const judulAnime = (m) => (m.title && (m.title.romaji || m.title.english || m.title.native)) || '(tanpa judul)';
const ringkasAnime = (m, i) =>
  `${i + 1}. *${judulAnime(m)}*${m.seasonYear ? ` (${m.seasonYear})` : ''}` +
  `${m.episodes ? ` · ${m.episodes} eps` : ''}${m.averageScore ? ` · ⭐${m.averageScore}` : ''}\n   id: ${m.id}`;

/* --------------------------- anime: cari & daftar ------------------------ */
async function cariAnime(q, batas = 6) {
  const d = await anilist(`{Page(perPage:${batas}){media(search:${JSON.stringify(q)},type:ANIME,sort:SEARCH_MATCH){id title{romaji english} episodes averageScore seasonYear status}}}`);
  if (d.error) return { error: d.error };
  const list = (d.Page && d.Page.media) || [];
  return { list, teks: list.length ? list.map(ringkasAnime).join('\n') : 'Tidak ada hasil.' };
}

async function urutAnime(sort, batas = 8, tambahan = '') {
  const d = await anilist(`{Page(perPage:${batas}){media(type:ANIME,sort:${sort}${tambahan}){id title{romaji} episodes averageScore seasonYear status}}}`);
  if (d.error) return { error: d.error };
  const list = (d.Page && d.Page.media) || [];
  return { list, teks: list.map(ringkasAnime).join('\n') || 'Tidak ada data.' };
}

async function detailAnime(id) {
  const d = await anilist(`{Media(id:${Number(id)},type:ANIME){id title{romaji english} episodes duration status description(asHtml:false) genres averageScore popularity seasonYear coverImage{large} streamingEpisodes{title url site} nextAiringEpisode{episode airingAt}}}`);
  if (d.error || !d.Media) return { error: d.error || 'anime tidak ditemukan' };
  const m = d.Media;
  const bersih = String(m.description || '').replace(/<[^>]+>/g, '').replace(/\n{2,}/g, '\n').slice(0, 700);
  const tayang = m.nextAiringEpisode
    ? `\n📅 Episode ${m.nextAiringEpisode.episode} tayang ${new Date(m.nextAiringEpisode.airingAt * 1000).toLocaleString('id-ID')}`
    : '';
  const stream = (m.streamingEpisodes || []).slice(0, 6);
  return {
    teks:
      `⛩️ *${judulAnime(m)}*\n${GARIS}\n` +
      `📅 ${m.seasonYear || '-'} · ${m.status || '-'} · ${m.episodes || '?'} eps` +
      `${m.duration ? ` × ${m.duration} mnt` : ''}\n` +
      `⭐ Skor *${m.averageScore || '-'}* · 👥 ${(m.popularity || 0).toLocaleString('id-ID')}\n` +
      `🏷️ ${(m.genres || []).join(', ') || '-'}${tayang}\n\n${bersih || '(tanpa sinopsis)'}` +
      (stream.length ? `\n\n📺 *TAUTAN RESMI*\n${stream.map((s, i) => `${i + 1}. ${s.site || 'Streaming'}: ${s.url}`).join('\n')}` : ''),
    gambar: m.coverImage && m.coverImage.large,
    id: m.id,
    stream,
  };
}

/* ------------------------------ pendaftaran ------------------------------ */
function anime(nama, aksi, label) {
  daftar.push({
    name: nama, category: 'anime',
    desc: `⛩️ ${label}`, usage: `${P()}${nama}${['search', 'detail', 'genre'].includes(aksi) ? ' naruto' : ''}`,
    async run({ sock, m, arg }) {
      const isi = String(arg || '').trim();
      if (aksi === 'search') {
        if (!isi) return m.reply(`⛩️ Contoh: *${P()}${nama} naruto*`);
        await m.react('⛩️');
        let r = await cariAnime(isi);
        if (r.error) r = await kitsuCari(isi);
        if (r.error) return m.reply('⚠️ Data anime sedang tidak bisa diakses (' + r.error + '). Coba lagi 1 menit.');
        return m.reply(`⛩️ *HASIL: ${isi}*\n${GARIS}\n${r.teks}\n\nDetail: *${P()}${nama.replace(/search$/, 'detail')} <id>*`);
      }
      if (aksi === 'detail' || aksi === 'episode' || aksi === 'stream') {
        const id = isi.replace(/\D/g, '');
        if (!id) return m.reply(`⛩️ Butuh id anime. Cari dulu: *${P()}${nama.replace(/-(detail|episode|stream)$/, '-search')} naruto*`);
        await m.react('⛩️');
        const d = await detailAnime(id);
        if (d.error) return m.reply('⚠️ ' + d.error);
        const teks = aksi === 'episode'
          ? `⛩️ *${d.teks.split('*')[1] || 'ANIME'}*\n${GARIS}\n` + (d.stream.length ? d.stream.map((s, i) => `${i + 1}. ${s.title} (${s.site})`).join('\n') : 'Daftar episode tidak tersedia untuk judul ini.')
          : aksi === 'stream'
            ? `⛩️ *TAUTAN STREAMING RESMI*\n${GARIS}\n` + (d.stream.length ? d.stream.map((s, i) => `${i + 1}. ${s.site || 'Streaming'}: ${s.url}`).join('\n') : 'Tidak ada tautan resmi untuk judul ini.')
            : d.teks;
        if (aksi === 'detail' && d.gambar) {
          return sock.sendMessage(m.chat, { ...(await gambar.mediaGambar(d.gambar)), caption: teks }, { quoted: m.raw });
        }
        return m.reply(teks);
      }
      if (aksi === 'download') {
        const id = isi.replace(/\D/g, '');
        if (!id) return m.reply(`⛩️ Butuh id anime. Cari dengan *${P()}${nama.replace('-download', '-search')} naruto*`);
        const d = await detailAnime(id);
        if (d.error) return m.reply('⚠️ ' + d.error);
        return m.reply(
          `⬇️ *UNDUHAN*\n${GARIS}\nSitus unduhan asli tidak bisa diakses dari server.\n` +
          `Jalur legalnya lewat layanan resmi:\n` +
          (d.stream.length ? d.stream.map((s, i) => `${i + 1}. ${s.site || 'Streaming'}: ${s.url}`).join('\n') : '(tidak ada tautan resmi untuk judul ini)')
        );
      }
      if (aksi === 'genres') {
        const d = await anilist('{GenreCollection}');
        if (d.error) return m.reply('⚠️ ' + d.error);
        return m.reply(`⛩️ *GENRE ANIME*\n${GARIS}\n${(d.GenreCollection || []).join(' · ')}`);
      }
      if (aksi === 'genre') {
        if (!isi) return m.reply(`⛩️ Contoh: *${P()}${nama} Action*`);
        const r = await anilist(`{Page(perPage:8){media(type:ANIME,genre:${JSON.stringify(isi)},sort:POPULARITY_DESC){id title{romaji} episodes averageScore seasonYear}}}`);
        if (r.error) return m.reply('⚠️ ' + r.error);
        const list = (r.Page && r.Page.media) || [];
        return m.reply(list.length ? `⛩️ *ANIME GENRE ${isi.toUpperCase()}*\n${GARIS}\n${list.map(ringkasAnime).join('\n')}` : 'Genre tidak ditemukan.');
      }
      if (aksi === 'home' || aksi === 'popular') {
        const r = await urutAnime('TRENDING_DESC');
        if (r.error) return m.reply('⚠️ ' + r.error);
        return m.reply(`⛩️ *SEDANG TRENDING*\n${GARIS}\n${r.teks}`);
      }
      if (aksi === 'latest' || aksi === 'terbaru') {
        const r = await urutAnime('POPULARITY_DESC', 8, ',status:RELEASING');
        if (r.error) return m.reply('⚠️ ' + r.error);
        return m.reply(`⛩️ *SEDANG TAYANG*\n${GARIS}\n${r.teks}`);
      }
      if (aksi === 'ongoing') {
        const r = await urutAnime('SCORE_DESC', 8, ',status:RELEASING');
        if (r.error) return m.reply('⚠️ ' + r.error);
        return m.reply(`⛩️ *ONGOING (skor tertinggi)*\n${GARIS}\n${r.teks}`);
      }
      if (aksi === 'complete') {
        const r = await urutAnime('SCORE_DESC', 8, ',status:FINISHED');
        if (r.error) return m.reply('⚠️ ' + r.error);
        return m.reply(`⛩️ *TAMAT (skor tertinggi)*\n${GARIS}\n${r.teks}`);
      }
      if (aksi === 'list') {
        const r = await urutAnime('POPULARITY_DESC', 10);
        if (r.error) return m.reply('⚠️ ' + r.error);
        return m.reply(`⛩️ *DAFTAR ANIME TERPOPULER*\n${GARIS}\n${r.teks}`);
      }
      if (aksi === 'schedule') {
        const mulai = Math.floor(Date.now() / 1000);
        const d = await anilist(`{Page(perPage:10){airingSchedules(airingAt_greater:${mulai},sort:TIME){episode airingAt media{title{romaji}}}}}`);
        if (d.error) return m.reply('⚠️ ' + d.error);
        const list = (d.Page && d.Page.airingSchedules) || [];
        if (!list.length) return m.reply('⛩️ Tidak ada jadwal tayang terdekat.');
        return m.reply(`⛩️ *JADWAL TAYANG TERDEKAT*\n${GARIS}\n` + list.map((s, i) => {
          const jam = new Date(s.airingAt * 1000).toLocaleString('id-ID', { weekday: 'short', hour: '2-digit', minute: '2-digit' });
          return `${i + 1}. ${judulAnime(s.media)} — ep ${s.episode} · ${jam}`;
        }).join('\n'));
      }
      return m.reply('⛩️ Aksi tidak dikenal.');
    }
  });
}

const PETA_ANIME = {
  anichin: ['detail', 'download', 'episode', 'genre', 'home', 'latest', 'popular', 'schedule', 'search'],
  animecube: ['detail', 'genre', 'home', 'stream'],
  nekopoi: ['home', 'search'],
  otakudesu: ['complete', 'genres', 'list', 'ongoing', 'schedule', 'search'],
  sokuja: ['genres', 'popular', 'schedule', 'search', 'terbaru'],
  winbu: ['detail', 'download', 'latest', 'schedule', 'search'],
};
const LABEL = {
  search: 'cari anime', detail: 'detail anime', episode: 'daftar episode', stream: 'tautan streaming resmi',
  download: 'jalur unduh/tonton resmi', genre: 'cari anime per genre', genres: 'daftar genre',
  home: 'trending anime', latest: 'anime terbaru', terbaru: 'anime terbaru', popular: 'anime populer',
  schedule: 'jadwal tayang', complete: 'anime tamat', list: 'daftar anime', ongoing: 'anime ongoing',
};
for (const [situs, aksi] of Object.entries(PETA_ANIME)) {
  for (const a of aksi) anime(`${situs}-${a}`, a, `${situs} — ${LABEL[a] || a}`);
}
anime('anime', 'search', 'cari anime (umum)');

/* ------------------------- pengganti pencarian web ----------------------- */
daftar.push({
  name: 'dailymotion', category: 'pencarian',
  desc: '🎬 Cari video Dailymotion', usage: `${P()}dailymotion anime edit`,
  async run({ m, arg }) {
    const q = String(arg || '').trim();
    if (!q) return m.reply(`🎬 Contoh: *${P()}dailymotion anime edit*`);
    const alamat = `https://api.dailymotion.com/videos?search=${encodeURIComponent(q)}&limit=6&fields=id,title,duration,url`;
    let r = await minta(alamat, { headers: { 'user-agent': 'Mozilla/5.0' } });
    if ((!r || !r.list) && !r.__error) r = await minta(alamat, { headers: { 'user-agent': 'Mozilla/5.0' } });
    if (!r || r.__error || !r.list) return m.reply('⚠️ Dailymotion tidak bisa diakses sekarang, coba lagi sebentar.');
    return m.reply(`🎬 *DAILYMOTION: ${q}*\n${GARIS}\n` + r.list.map((v, i) =>
      `${i + 1}. ${v.title}\n   ${Math.floor((v.duration || 0) / 60)}:${String((v.duration || 0) % 60).padStart(2, '0')}\n   ${v.url}`
    ).join('\n'));
  }
});

daftar.push({
  name: 'bible', category: 'islami',
  desc: '📖 Ayat Alkitab (bible-api)', usage: `${P()}bible john 3:16`,
  alias: ['alkitab', 'ayat'],
  async run({ m, arg }) {
    const q = String(arg || '').trim() || 'john 3:16';
    const r = await minta('https://bible-api.com/' + encodeURIComponent(q) + '?translation=kjv');
    if (r.__error || !r.verses) return m.reply(`📖 Contoh: *${P()}bible john 3:16* (atau *kejadian 1:1*)`);
    return m.reply(`📖 *${r.reference}*\n${GARIS}\n${r.verses.map((v) => v.text).join(' ').trim()}\n\n(${r.translation_name || 'KJV'})`);
  }
});

daftar.push({
  name: 'cnn', category: 'info',
  desc: '📰 Berita terbaru CNN Indonesia', usage: `${P()}cnn`,
  alias: ['beritacnn'],
  async run({ m }) {
    const r = await minta('https://www.cnnindonesia.com/rss');
    const teks = r.__teks || '';
    const item = [...teks.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((x) => x[1]);
    const judul = item.map((it) => {
      const m = it.match(/<title>([\s\S]*?)<\/title>/);
      return m ? m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').trim() : '';
    }).filter(Boolean).slice(0, 8);
    if (!judul.length) return m.reply('📰 Berita tidak bisa diambil sekarang.');
    return m.reply(`📰 *BERITA CNN INDONESIA*\n${GARIS}\n` + judul.map((t, i) => `${i + 1}. ${t}`).join('\n'));
  }
});

daftar.push({
  name: 'tggroupstalk', category: 'cek',
  desc: '📡 Info grup/channel Telegram', usage: `${P()}tggroupstalk namagrup`,
  async run({ m, arg }) {
    const nama = String(arg || '').replace(/^@/, '').replace(/https?:\/\/t\.me\//, '').trim();
    if (!nama) return m.reply(`📡 Contoh: *${P()}tggroupstalk durov*`);
    const r = await minta('https://t.me/' + encodeURIComponent(nama));
    const teks = r.__teks || '';
    const judul = (teks.match(/<meta property="og:title" content="([^"]*)"/) || [])[1];
    const ket = (teks.match(/<meta property="og:description" content="([^"]*)"/) || [])[1];
    const anggota = (teks.match(/<div class="tgme_page_extra">([^<]*)</) || [])[1];
    if (!judul) return m.reply(`⚠️ *${nama}* tidak ditemukan di Telegram.`);
    return m.reply(`📡 *${judul}*\n${GARIS}\n${ket ? ket.slice(0, 400) + '\n\n' : ''}${anggota ? '👥 ' + anggota : ''}`);
  }
});

daftar.push({
  name: 'stalkmal', category: 'cek',
  desc: '🎌 Profil MyAnimeList lewat AniList (alternatif)', usage: `${P()}stalkmal username`,
  async run({ m, arg }) {
    const nama = String(arg || '').trim();
    if (!nama) return m.reply(`🎌 Contoh: *${P()}stalkmal nekomata*`);
    const d = await anilist(`{User(name:${JSON.stringify(nama)}){name about avatar{large} siteUrl statistics{anime{count meanScore minutesWatched} manga{count chaptersRead}}}}`);
    if (d.error || !d.User) return m.reply(`⚠️ Pengguna *${nama}* tidak ditemukan (pakai nama AniList).`);
    const u = d.User;
    const a = (u.statistics && u.statistics.anime) || {};
    const g = (u.statistics && u.statistics.manga) || {};
    return m.reply(
      `🎌 *${u.name}*\n${GARIS}\n` +
      `📺 Anime ditonton: *${a.count || 0}* (skor rata-rata ${a.meanScore || '-'})\n` +
      `📚 Manga dibaca: *${g.count || 0}* chapter ${g.chaptersRead || 0}\n` +
      `⏱️ Waktu nonton: ${Math.round((a.minutesWatched || 0) / 60)} jam`
    );
  }
});

/* --------------------- pengganti AI yang tidak punya API ------------------ */
daftar.push({
  name: 'elevenlabs', category: 'ai',
  desc: '🔊 Ubah teks jadi suara (pengganti elevenlabs)', usage: `${P()}elevenlabs halo semua`,
  alias: ['tts', 'texttospeech'],
  async run({ sock, m, arg }) {
    const teks = String(arg || '').trim();
    if (!teks) return m.reply(`🔊 Contoh: *${P()}elevenlabs halo semua, selamat pagi*`);
    await m.react('🔊');
    const potong = teks.slice(0, 190);
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(potong)}&tl=id&client=tw-ob`;
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
      const buf = Buffer.from(await r.arrayBuffer());
      if (!buf.length) throw new Error('kosong');
      return sock.sendMessage(m.chat, { audio: buf, mimetype: 'audio/mpeg', ptt: true }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ Gagal membuat suara: ' + e.message); }
  }
});

daftar.push({
  name: 'img2video', category: 'ai',
  desc: '🎞️ Foto → video bergerak halus (lokal, tanpa API)', usage: `${P()}img2video (balas foto)`,
  alias: ['photolive', 'tovideo'],
  async run({ sock, m, arg }) {
    const fs = require('fs');
    const os = require('os');
    const path = require('path');
    const { execFile } = require('child_process');
    const ffmpeg = require('ffmpeg-static');
    let buf = null;
    if (m.quoted && /image|sticker/.test(String(m.quoted.type || ''))) buf = await m.quoted.download();
    const url = String(arg || '').match(/https?:\/\/\S+/)?.[0];
    if (!buf && url) {
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0' } });
      buf = Buffer.from(await r.arrayBuffer());
    }
    if (!buf || buf.length < 500) return m.reply(`🎞️ Balas sebuah *foto* dengan *${P()}img2video*`);
    await m.react('🎞️');
    const masuk = path.join(os.tmpdir(), `f-${Date.now()}.jpg`);
    const keluar = masuk.replace('.jpg', '.mp4');
    fs.writeFileSync(masuk, buf);
    try {
      await new Promise((res, rej) => execFile(ffmpeg, ['-y', '-loop', '1', '-i', masuk, '-t', '4',
        '-vf', "zoompan=z='min(zoom+0.0015,1.25)':d=100:s=720x1280:fps=25,format=yuv420p",
        '-c:v', 'libx264', '-movflags', '+faststart', keluar], { timeout: 90000 }, (e) => (e ? rej(e) : res())));
      const vid = fs.readFileSync(keluar);
      return sock.sendMessage(m.chat, { video: vid, mimetype: 'video/mp4', caption: '🎞️ Foto bergerak selama 4 detik' }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ Gagal membuat video: ' + e.message); }
    finally { try { fs.unlinkSync(masuk); fs.unlinkSync(keluar); } catch (_) {} }
  }
});

daftar.push({
  name: 'txt2imgv2', category: 'ai',
  desc: '🖌️ Teks → gambar (mesin kedua: model turbo)', usage: `${P()}txt2imgv2 kucing oranye`,
  async run({ sock, m, arg }) {
    const q = String(arg || '').trim();
    if (!q) return m.reply(`🖌️ Contoh: *${P()}txt2imgv2 kucing oranye di sawah*`);
    await m.react('🖌️');
    const token = process.env.POLLINATIONS_TOKEN || process.env.POLL_TOKEN || '';
    const params = new URLSearchParams({ width: '1024', height: '1024', nologo: 'true', model: 'turbo' });
    if (token) params.set('token', token);
    try {
      const r = await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(q)}?${params}`, { headers: { 'user-agent': 'Mozilla/5.0' } });
      const tipe = r.headers.get('content-type') || '';
      const buf = Buffer.from(await r.arrayBuffer());
      if (!r.ok || /json/.test(tipe)) {
        let pesan = 'gagal';
        try { pesan = JSON.parse(buf.toString()).error?.message || 'gagal'; } catch (_) {}
        return m.reply(`⚠️ Gambar belum jadi: *${pesan}*`);
      }
      return sock.sendMessage(m.chat, { image: buf, caption: `🖌️ *${q.slice(0, 110)}*` }, { quoted: m.raw });
    } catch (e) { return m.reply('❌ ' + e.message); }
  }
});

module.exports = { category: 'anime', commands: daftar };
