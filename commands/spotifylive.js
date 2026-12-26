'use strict';
/* ============================================================================
 * SPOTIFY LIVE — cari lagu di Spotify lalu tampilkan kartu AIRich.
 *
 * Perilaku mengikuti panduan Spotify (app tier Personal):
 *   • Data 100% dari Spotify Web API: GET /search dan GET /tracks/{id} saja.
 *     Tidak ada endpoint karangan, tidak ada pengikisan halaman embed.
 *   • Client ID + Secret dibaca dari .env (SPOTIFY_ID / SPOTIFY_SECRET).
 *     Tidak pernah diminta lewat chat, tidak pernah dikirim ke klien.
 *   • Tier berpengaruh: app PERSONAL tidak punya `preview_url`, jadi audio
 *     30 detik memang tidak tersedia → kartu menampilkan sampul + tombol
 *     "Buka di Spotify". App BUSINESS punya preview → audio dikirim di chat.
 *     Tier dicek di https://developer.spotify.com/dashboard.
 *   • Semua galat diterjemahkan jadi pesan jelas (kuota habis, 403, tanpa key).
 *   • Atribusi "Powered by Spotify" + tautan resmi ada di setiap kartu.
 *
 * Alur:
 *   .spotifylive <judul>   → kartu sampul + daftar bernomor + tombol nomor
 *   .spotifylive <nomor>   → detail lagu (+ audio 30 dtk bila tier mendukung)
 *   .spotifylive <tautan>  → langsung lagu dari tautan open.spotify.com/track/…
 * ========================================================================== */
const cfg = require('../config');
const spotify = require('../lib/spotify');
const { AIRich } = require('../lib/airich');
const lirik = require('../lib/lirik');
const waUI = require('../lib/wa-ui');

const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const reaksi = async (m, e) => { try { await m.react(e); } catch (_) {} };
const SESI = new Map();               // chat -> { t, daftar }
const TTL = 5 * 60 * 1000;

/** Unduh gambar jadi Buffer: URL mentah sering gagal tampil di WhatsApp. */
async function ambilGambar(url, ms = 15000) {
  if (!url) return null;
  try {
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms);
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0' } });
    clearTimeout(t);
    if (!r.ok) return null;
    const buf = Buffer.from(await r.arrayBuffer());
    return buf.length > 500 ? buf : null;
  } catch (_) { return null; }
}

/** Thumbnail JPEG kecil untuk audio. */
async function kecilkan(buf, sisi = 320) {
  if (!buf) return null;
  try {
    const sharp = require('sharp');
    return await sharp(buf).resize(sisi, sisi, { fit: 'cover' }).jpeg({ quality: 80 }).toBuffer();
  } catch (_) { return null; }
}

/** Potongan 30 detik cadangan bila `preview_url` Spotify kosong (lagu tertentu
 *  memang tidak punya preview walau tier Business). Dipakai hanya untuk audio;
 *  judul/artis/sampul tetap dari Spotify. */
async function previewCadangan(lagu) {
  try {
    const q = `${lagu.judul} ${lagu.artis}`.trim();
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=1&country=ID`;
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), 12000);
    const r = await fetch(url, { signal: ctl.signal, headers: { 'user-agent': 'Mozilla/5.0' } });
    clearTimeout(t);
    if (!r.ok) return '';
    const j = await r.json();
    const satu = (j.results || [])[0];
    return (satu && satu.previewUrl) || '';
  } catch (_) { return ''; }
}

function barisLagu(daftar) {
  return daftar.map((s, i) => `${i + 1}. ${s.judul}\n     ${s.artis}${s.menit ? ` · ${s.menit}` : ''}`).join('\n');
}

/** pesan galat yang bisa dibaca pemilik bot (bukan stack trace) */
function pesanGalat(e) {
  const kode = e && e.kode;
  if (kode === 'TANPA_KUNCI') {
    return `🔑 *Spotify belum disiapkan*\n\n${e.message}\n\n` +
      `Buat app gratis di https://developer.spotify.com/dashboard → Copy Client ID & Client Secret → ` +
      `taruh di file *.env*:\n\nSPOTIFY_ID=...\nSPOTIFY_SECRET=...\nSPOTIFY_TIER=personal\n\n` +
      `Setelah itu restart bot. Secret jangan pernah dikirim ke chat.`;
  }
  if (kode === 'KUOTA') return `⏳ ${e.message}`;
  if (kode === 'TERLARANG') return `🚫 ${e.message}`;
  if (kode === 'TIDAK_VALID') return `🔎 ${e.message}`;
  if (kode === 'JARINGAN') return `📡 ${e.message}`;
  return `❌ ${e && e.message ? e.message : 'Terjadi kesalahan saat menghubungi Spotify.'}`;
}

function kartuDaftar(kueri, daftar) {
  const kartu = new AIRich('🎧 Cari & Dengarkan Lagu')
    .text(`Hasil untuk *${kueri}*`)
    /* sampul semua hasil sebagai GRID (kartu Meta AI bisa banyak gambar
       sekaligus) + tabel rapi, bukan cuma teks berbaris */
    .grid(daftar.map((s) => s.sampul).filter(Boolean))
    .table([
      ['No', 'Lagu', 'Artis', 'Durasi'],
      ...daftar.map((s, i) => [String(i + 1), s.judul.slice(0, 34), s.artis.slice(0, 22), s.menit || '-']),
    ])
    .tip('Balas nomornya, atau tekan tombol di bawah.');
  daftar.slice(0, 5).forEach((s, i) => {
    kartu.aksi(`${P()}spotifylive ${i + 1}`, `${i + 1}. ${s.judul} — ${s.artis}`);
  });
  kartu.footer('Powered by Spotify · data resmi Spotify Web API');
  return kartu;
}

function kartuLagu(lagu) {
  const kartu = new AIRich('🎧 ' + lagu.judul)
    .text(`*${lagu.judul}* — ${lagu.artis}`)
    .text([lagu.album ? `💽 ${lagu.album}` : '', lagu.menit ? `⏱️ ${lagu.menit}` : ''].filter(Boolean).join(' · '))
    .text(lagu.preview ? '▶️ Potongan 30 detik dikirim terpisah.'
      : 'ℹ️ Lagu ini tanpa preview Spotify — bot mencoba potongan 30 detik dari katalog pengganti.');
  if (lagu.link) kartu.aksiUrl(lagu.link, 'Buka di Spotify');
  kartu.footer('Powered by Spotify');
  return kartu;
}

/* kartu "now playing" ala referensi: judul, lirik, dan tombol kendali */
function kartuNowPlaying(lagu, sesi, nomor, barisLirik) {
  const kartu = new AIRich('▶️ ' + lagu.judul)
    .text(`*${lagu.judul}* — ${lagu.artis}`)
    .text([lagu.album ? `💽 ${lagu.album}` : '', lagu.menit ? `⏱️ ${lagu.menit}` : '', '⏱️ diputar 30 detik'].filter(Boolean).join(' · '));

  if (barisLirik && barisLirik.length) {
    kartu.heading('📜 Lirik');
    kartu.text(barisLirik.slice(0, 8).join('\n'));
    if (barisLirik.length > 8) kartu.tip(`Lirik lengkap: ${P()}lirik ${lagu.judul} ${lagu.artis}`);
  }

  const total = sesi?.daftar?.length || 1;
  if (nomor > 1) kartu.aksi(`${P()}spotifylive ${nomor - 1}`, '⏮ Sebelumnya');
  if (nomor < total) kartu.aksi(`${P()}spotifylive ${nomor + 1}`, '⏭ Berikutnya');
  if (sesi?.kueri) kartu.aksi(`${P()}spotifylive ${sesi.kueri}`, '🔁 Lagu lain');
  kartu.footer('Powered by Spotify · lirik oleh LRCLIB');
  return kartu;
}

async function kirimKartu(sock, m, kartu, sampul, fallbackTeks) {
  let hasil = null;
  try {
    hasil = await kartu.kirim(sock, m.chat, { quoted: m.raw, prefix: P(), gambarHeader: sampul || undefined });
  } catch (_) { hasil = null; }
  /* kartu gagal terkirim sama sekali → kirim gambar + teks (isi sama).
     Kalau AIRich sudah mengirim versi teks, jangan kirim ulang. */
  if (!hasil) {
    if (sampul) {
      try {
        return await sock.sendMessage(m.chat, { image: sampul, caption: fallbackTeks }, { quoted: m.raw });
      } catch (_) {}
    }
    try { return await m.reply(fallbackTeks); } catch (_) {}
  }
  return hasil;
}

module.exports = {
  category: 'downloader',
  commands: [
    {
      name: 'spotifylive',
      desc: '🎧 Cari & putar lagu dari Spotify (data resmi Spotify Web API)',
      usage: 'spotifylive <judul> · spotifylive <nomor> · spotifylive <tautan lagu>',
      alias: ['lagulive', 'musiklive', 'putarlagu'],
      async run({ sock, m, arg }) {
        const kueri = String(arg || '').trim();
        const sesi = SESI.get(m.chat);
        const nomor = Number(kueri);

        /* ---------------- 1. memilih nomor dari kartu sebelumnya ------------- */
        if (sesi && Date.now() - sesi.t < TTL && Number.isInteger(nomor) && nomor >= 1 && nomor <= sesi.daftar.length) {
          const lagu = sesi.daftar[nomor - 1];
          sesi.t = Date.now();                       // sesi diperpanjang tiap interaksi
          await reaksi(m, '🎵');
          const sampul = await ambilGambar(lagu.sampul);

          /* audio: preview resmi Spotify kalau ada; kalau tidak, pakai
             cadangan (keputusan pemilik: "tetap mau audio 30 detik") */
          let sumberPreview = lagu.preview || '';
          let dariCadangan = false;
          if (!sumberPreview) {
            sumberPreview = await previewCadangan(lagu);
            dariCadangan = !!sumberPreview;
          }

          if (sumberPreview) {
            let audio = null;
            try {
              const r = await fetch(sumberPreview, { headers: { 'user-agent': 'Mozilla/5.0' } });
              if (r.ok) audio = Buffer.from(await r.arrayBuffer());
            } catch (_) {}
            if (audio && audio.length) {
              const thumb = await kecilkan(sampul, 640);
              /* PESAN LAGU (song) — fitur library yang belum dipakai bot:
                 satu bubble = pemutar audio + sampul besar + judul + artis +
                 tautan Spotify. Cadangan otomatis: audio biasa. */
              try {
                await waUI.lagu(sock, m.chat, {
                  audio,
                  sampul: thumb || undefined,
                  judulLagu: lagu.judul,
                  artis: lagu.artis,
                  url: lagu.link || undefined,
                  mimetype: /\.mp3(\?|$)/i.test(sumberPreview) ? 'audio/mpeg' : 'audio/mp4',
                }, { quoted: m.raw });
                /* lirik: bagian yang bikin "now playing" terasa hidup seperti referensi */
                let barisLirik = [];
                try {
                  const l = await lirik.cari(lagu.judul, lagu.artis);
                  barisLirik = (l && l.baris) || [];
                } catch (_) {}

                if (dariCadangan) {
                  await m.reply('ℹ️ _Spotify tidak menyediakan preview untuk lagu ini — potongan 30 detik diambil dari katalog pengganti._');
                }
                return kirimKartu(sock, m, kartuNowPlaying(lagu, sesi, nomor, barisLirik), sampul,
                  `▶️ *${lagu.judul}* — ${lagu.artis}` +
                  `${lagu.menit ? `\n⏱️ ${lagu.menit} · diputar 30 detik` : ''}` +
                  `${barisLirik.length ? `\n\n📜 *Lirik*\n${barisLirik.slice(0, 8).join('\n')}` : ''}` +
                  `\n\n_Powered by Spotify_${lagu.link ? `\n${lagu.link}` : ''}`);
              } catch (_) {}
            }
          }

          return kirimKartu(sock, m, kartuLagu(lagu), sampul,
            `🎧 *${lagu.judul}* — ${lagu.artis}` +
            `${lagu.album ? `\n💽 ${lagu.album}` : ''}${lagu.menit ? `\n⏱️ ${lagu.menit}` : ''}` +
            `${lagu.link ? `\n\n▶️ ${lagu.link}` : ''}\n\n_Powered by Spotify_`);
        }

        /* --------------------------- 2. belum ada argumen -------------------- */
        if (!kueri) {
          return m.reply(
            '🎧 *SPOTIFY LIVE*\n\n' +
            `Cari lagu : *${P()}spotifylive melukis senja*\n` +
            `Putar     : *${P()}spotifylive 1*\n` +
            `Dari tautan: *${P()}spotifylive https://open.spotify.com/track/…*\n\n` +
            `_Data & sampul langsung dari Spotify Web API. Tier app: ${spotify.tier()}._`
          );
        }

        /* --------------------------- 3. pencarian / tautan ------------------ */
        await reaksi(m, '🔎');
        let daftar = [];
        try {
          const dariLink = await spotify.dariTautan(kueri);
          daftar = dariLink ? [dariLink] : await spotify.cari(kueri, 6);
        } catch (e) {
          return m.reply(pesanGalat(e));
        }
        if (!daftar.length) return m.reply(`🔎 Lagu *${kueri}* tidak ditemukan di Spotify. Coba kata kunci lain.`);

        SESI.set(m.chat, { t: Date.now(), daftar, kueri });
        const sampul = await ambilGambar(daftar.find((s) => s.sampul)?.sampul);

        /* satu tautan = langsung detail lagunya */
        if (daftar.length === 1 && /open\.spotify\.com|spotify:track/i.test(kueri)) {
          return kirimKartu(sock, m, kartuLagu(daftar[0]), sampul,
            `🎧 *${daftar[0].judul}* — ${daftar[0].artis}${daftar[0].link ? `\n${daftar[0].link}` : ''}`);
        }

        /* KORSEL gaya referensi: tiap lagu satu kartu bergambar + tombol Putar.
           Kalau perangkat tidak mendukung korsel, kartu AIRich dipakai. */
        try {
          const daftarKartu = await Promise.all(daftar.slice(0, 8).map(async (s, i) => ({
            judul: s.judul.slice(0, 60),
            /* caption kartu = judul + artis, karena kartu WhatsApp hanya
               menampilkan caption (judul kartu tidak dirender) */
            teks: `🎵 ${s.judul} — ${s.artis}${s.menit ? ' · ' + s.menit : ''}`,
            gambar: await ambilGambar(s.sampul),
            tombol: { teks: 'Putar', id: `${P()}spotifylive ${i + 1}` },
          })));
          const korselTerkirim = await waUI.korsel(sock, m.chat, {
            judul: '🎧 Cari & Dengarkan Lagu',
            teks: `Hasil untuk *${kueri}* — geser kartunya, tekan *Putar*.`,
            kaki: 'Powered by Spotify',
            kartu: daftarKartu,
          }, { quoted: m.raw });
          if (korselTerkirim) return true;
        } catch (_) { /* lanjut ke kartu AIRich */ }

        return kirimKartu(sock, m, kartuDaftar(kueri, daftar), sampul,
          `🎧 *Spotify*\n🔎 ${kueri}\n\n${barisLagu(daftar)}\n\n▶️ Balas nomornya: *${P()}spotifylive 1*\n_Powered by Spotify_`);
      },
    },
  ],
};
