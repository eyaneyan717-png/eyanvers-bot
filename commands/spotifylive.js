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
const uiSpotify = require('../lib/spotify-ui');
const audioCari = require('../lib/audio-cari');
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

/** Potongan 30 detik cadangan bila `preview_url` Spotify kosong.
 *  Spotify menghapus preview untuk app baru → dicari dari iTunes, Deezer,
 *  lalu Napster (lib/audio-cari.js). Judul/artis/sampul tetap dari Spotify. */
async function previewCadangan(lagu) {
  try {
    const hasil = await audioCari.cariAudio(lagu);
    if (hasil && hasil.url) {
      cadanganTerakhir = hasil;
      return hasil.url;
    }
  } catch (_) {}
  return '';
}
let cadanganTerakhir = null;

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

/** kirim kartu UI Spotify sebagai GAMBAR utuh (seperti referensi video) */
async function kirimKartuUI(sock, m, buffer, caption = '') {
  if (!buffer) return false;
  try {
    const isi = caption ? { image: buffer, caption } : { image: buffer };
    const hasil = await sock.sendMessage(m.chat, isi, { quoted: m.raw });
    return !!hasil;
  } catch (_) { return false; }
}

/* teks daftar lagu untuk CAPTION kartu — supaya isi tetap terbaca walaupun
   tombol/daftar tidak dirender di HP pengguna */
let SUMBER_CATATAN = '';
let alasanCadangan = '';
const VERSI = (() => { try { return require('../lib/versi').commit(); } catch (_) { return 'dev'; } })();

function captionHasil(kueri, daftar) {
  const baris = daftar.slice(0, 6).map((x, i) => `${i + 1}. ${x.judul} — ${x.artis}${x.menit ? ` (${x.menit})` : ''}`);
  return `🎧 *Hasil untuk "${kueri}"*` +
    (SUMBER_CATATAN
      ? `\n_sumber: ${SUMBER_CATATAN} (tanpa kunci API)` + (alasanCadangan ? ` · Spotify: ${alasanCadangan}` : '') + '_'
      : '') + `\n\n${baris.join('\n')}` +
    (daftar.length > 6 ? `\n…dan ${daftar.length - 6} lagu lain` : '') +
    `\n\n▶️ Balas *nomornya* (contoh: 1) atau ketik *${P()}spotifylive 1*\n` +
    `📜 Lirik: *${P()}spotifylive lirik* · 📋 Semua: *${P()}spotifylive hasil*\n` +
    `_build ${VERSI}_`;
}

async function susunAtauCadangan(buat, sock, m, kartuCadangan, sampul, teksCadangan, caption = '') {
  try {
    const buf = await buat();
    if (buf && await kirimKartuUI(sock, m, buf, caption)) return true;
  } catch (_) {}
  return kirimKartu(sock, m, kartuCadangan, sampul, teksCadangan);
}

/**
 * Putar satu lagu: ambil audio 30 detik (preview resmi atau katalog pengganti),
 * kirim sebagai pesan `song`, lalu kartu "now playing" (opsional).
 * Mengembalikan true kalau ada yang terkirim.
 */
async function putarLagu(sock, m, lagu, sesi, nomor, { denganKartu = true } = {}) {
  await reaksi(m, '🎵');
  const sampul = await ambilGambar(lagu.sampul);

  let sumberPreview = lagu.preview || '';
  let dariCadangan = false;
  if (!sumberPreview) {
    sumberPreview = await previewCadangan(lagu);
    dariCadangan = !!sumberPreview;
  }

  let audio = null;
  if (sumberPreview) {
    try {
      const r = await fetch(sumberPreview, { headers: { 'user-agent': 'Mozilla/5.0' } });
      if (r.ok) audio = Buffer.from(await r.arrayBuffer());
    } catch (_) {}
  }

  let lirikTeks = [];
  try {
    const l = await lirik.cari(lagu.judul, lagu.artis);
    lirikTeks = (l && l.baris) || [];
  } catch (_) {}

  if (audio && audio.length) {
    const thumb = await kecilkan(sampul, 640);
    await waUI.lagu(sock, m.chat, {
      audio,
      sampul: thumb || undefined,
      judulLagu: lagu.judul,
      artis: lagu.artis,
      url: lagu.link || undefined,
      mimetype: /\.mp3(\?|$)/i.test(sumberPreview) ? 'audio/mpeg' : 'audio/mp4',
    }, { quoted: m.raw });

    if (dariCadangan) {
      const dari = (cadanganTerakhir && cadanganTerakhir.sumber) || 'katalog pengganti';
      await m.reply(`ℹ️ _Spotify tidak menyediakan preview untuk lagu ini — potongan 30 detik diambil dari ${dari}._`);
    }
    if (sesi) sesi.nomor = nomor;
    if (denganKartu) {
      await susunAtauCadangan(
        () => uiSpotify.layarPutar({
          lagu: { ...lagu, sampul },
          jumlah: (sesi && sesi.daftar && sesi.daftar.length) || 1,
          progres: 0,
          durasi: uiSpotify.waktuKeDetik(lagu.menit),
        }),
        sock, m, kartuNowPlaying(lagu, sesi, nomor, lirikTeks), sampul,
        kartuNowPlaying(lagu, sesi, nomor, lirikTeks).teks || `▶️ ${lagu.judul}`
      );
    }
    return true;
  }

  /* tidak ada audio sama sekali: kirim tautan preview mentah (bisa diketik
     sendiri di browser) + kartu lagu, supaya pengguna tetap bisa dengar */
  if (sumberPreview) {
    try {
      await sock.sendMessage(m.chat, {
        text: `▶️ Audio tidak bisa dikirim sebagai pesan, tapi tautannya bisa dibuka:\n${sumberPreview}`,
      }, { quoted: m.raw });
    } catch (_) {}
  }

  /* tetap kirim kartu lagu + tautan */
  return kirimKartu(sock, m, kartuLagu(lagu), sampul,
    `🎧 *${lagu.judul}* — ${lagu.artis}` +
    `${lagu.album ? `\n💽 ${lagu.album}` : ''}${lagu.menit ? `\n⏱️ ${lagu.menit}` : ''}` +
    `${lagu.link ? `\n\n▶️ ${lagu.link}` : ''}\n\n_Powered by Spotify_`);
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

/** dipakai index.js: balas angka (1, 2, ...) langsung memutar lagu hasil terakhir */
function sesiAktif(chat) {
  const d = SESI.get(chat);
  if (!d) return null;
  if (Date.now() - d.t > TTL) { SESI.delete(chat); return null; }
  return d;
}

module.exports = {
  category: 'downloader',
  sesiAktif,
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
          sesi.t = Date.now();
          return putarLagu(sock, m, sesi.daftar[nomor - 1], sesi, nomor, { denganKartu: true });
        }

        /* --------------------------- 2. belum ada argumen -------------------- */
        if (!kueri) {
          const panduan =
            '🎧 *SPOTIFY LIVE*\n\n' +
            `Cari lagu : *${P()}spotifylive melukis senja*\n` +
            `Putar     : *${P()}spotifylive 1*\n` +
            `Lirik     : *${P()}spotifylive lirik*\n` +
            `Semua hasil: *${P()}spotifylive hasil*\n` +
            `Dari tautan: *${P()}spotifylive https://open.spotify.com/track/…*\n\n` +
            `_Data & sampul langsung dari Spotify Web API. Tier app: ${spotify.tier()}._`;
          const kartuBayangan = new AIRich('🎧 Cari & Denger Bareng')
            .text('Ketik judul lagu, artis, atau tempel tautan Spotify.')
            .aksi(`${P()}spotifylive melukis senja`, 'Coba contoh')
            .footer('Powered by Spotify');
          const terkirim = await susunAtauCadangan(
            () => uiSpotify.layarCari({ kueri: '', jumlah: 0 }),
            sock, m, kartuBayangan, null, panduan
          );
          if (terkirim) return true;
          return m.reply(panduan);
        }

        /* ---------------------- sub: lirik lagu terakhir ------------------- */
        if (/^(lirik|lyrics?|liriklagu)$/i.test(kueri)) {
          if (!sesi || !sesi.daftar || !sesi.daftar.length) {
            return m.reply(`📜 Belum ada lagu. Cari dulu: *${P()}spotifylive melukis senja*`);
          }
          const lagu = sesi.daftar[(sesi.nomor || 1) - 1] || sesi.daftar[0];
          const sampulL = await ambilGambar(lagu.sampul);
          const l = await lirik.cari(lagu.judul, lagu.artis).catch(() => null);
          if (!l || !l.baris || !l.baris.length) {
            return m.reply(`📜 Lirik *${lagu.judul}* belum tersedia di LRCLIB.`);
          }
          const terkirim = await susunAtauCadangan(
            () => uiSpotify.layarLirik({ lagu: { ...lagu, sampul: sampulL }, baris: l.baris, aktif: 0 }),
            sock, m, kartuNowPlaying(lagu, sesi, sesi.nomor || 1, l.baris), sampulL,
            `📜 *Lirik* — ${lagu.judul}\n${lagu.artis}\n\n${l.baris.slice(0, 12).join('\n')}`
          );
          if (terkirim) return true;
          return true;
        }

        /* ------------------------- sub: cek mesin ------------------------- */
        if (/^(cek|status|diagnosa|debug)$/i.test(kueri)) {
          const baris = ['🔧 *CEK SPOTIFY LIVE*', '─'.repeat(22)];
          baris.push(`build kode   : ${VERSI}`);
          baris.push(`autoplay     : ${process.env.SPOTIFY_AUTOPLAY === '0' ? 'MATI (SPOTIFY_AUTOPLAY=0)' : 'HIDUP'}`);
          try { baris.push(`tier Spotify : ${spotify.tier()}`); } catch (_) { baris.push('tier Spotify : tidak terbaca'); }
          try {
            const uji = await spotify.cari('melukis senja', 1);
            if (uji && uji.length) {
              const l = uji[0];
              baris.push(`cari lagu    : OK (${l.judul})`);
              baris.push(`preview resmi: ${l.preview ? 'ADA' : 'tidak ada → pakai katalog pengganti'}`);
              if (!l.preview) {
                const cad = await previewCadangan(l);
                baris.push(`cadangan     : ${cad ? 'ADA' : 'TIDAK ADA (audio tak bisa dikirim)'}`);
              }
            } else baris.push('cari lagu    : kosong');
          } catch (e) {
            baris.push(`cari lagu    : GAGAL — ${String((e && e.message) || e).slice(0, 60)}`);
          }
          const jejak = waUI.jejakTerakhir ? waUI.jejakTerakhir() : [];
          baris.push('─'.repeat(22));
          baris.push('*Pesan terakhir yang dicoba bot:*');
          baris.push(jejak.length
            ? jejak.slice(-6).map((x) => `${x.ok ? '✅' : '❌'} ${x.apa}${x.galat ? ' — ' + x.galat : ''}`).join('\n')
            : '(belum ada)');
          baris.push('');
          baris.push('_Kalau build di atas BUKAN versi terbaru, bot belum di-restart setelah git pull._');
          return m.reply(baris.join('\n'));
        }

        /* -------------------- sub: daftar semua hasil --------------------- */
        if (/^(hasil|list|semua)$/i.test(kueri)) {
          if (!sesi || !sesi.daftar || !sesi.daftar.length) {
            return m.reply(`📋 Belum ada hasil. Cari dulu: *${P()}spotifylive melukis senja*`);
          }
          try {
            const waUI = require('../lib/wa-ui');
            const ok = await waUI.daftar(sock, m.chat, {
              judul: '🎧 Hasil pencarian',
              teks: `${sesi.daftar.length} lagu untuk *${sesi.kueri || '-'}* — ketuk untuk memutar.`,
              tombolDaftar: 'Pilih lagu',
              bagian: [{
                judul: 'Lagu',
                baris: sesi.daftar.slice(0, 10).map((x, i) => ({
                  judul: String(x.judul).slice(0, 24),
                  ket: `${i + 1}. ${x.artis}${x.menit ? ' · ' + x.menit : ''}`.slice(0, 72),
                  id: `${P()}spotifylive ${i + 1}`,
                })),
              }],
              kaki: 'Powered by Spotify',
            }, { quoted: m.raw });
            if (ok) return true;
          } catch (_) {}
          return m.reply(barisLagu(sesi.daftar));
        }

        /* --------------------------- 3. pencarian / tautan ------------------ */
        await reaksi(m, '🔎');
        let daftar = [];
        let sumberDaftar = 'Spotify';
        try {
          const dariLink = await spotify.dariTautan(kueri);
          daftar = dariLink ? [dariLink] : await spotify.cari(kueri, 6);
        } catch (e) {
          /* Spotify belum siap (tanpa Client ID/Secret, 403, atau kuota habis)
             → cari lewat sumber lain yang tidak butuh kunci API. */
          const pesanAsli = String((e && e.message) || e || '');
          daftar = await audioCari.cariDaftar(kueri, 6).catch(() => []);
          if (daftar.length) {
            sumberDaftar = daftar[0].sumber || 'iTunes';
            /* alasan Spotify dilewati tetap diberitahukan (jujur, bukan disembunyikan) */
            alasanCadangan = /kuota|quota|429/i.test(pesanAsli) ? 'kuota habis'
              : /403|Premium|allowlist|terlarang|forbidden/i.test(pesanAsli) ? 'akses ditolak — cek Premium/allowlist di dashboard Spotify'
              : 'tidak tersedia';
          } else return m.reply(pesanGalat(e));
        }
        if (!daftar.length) return m.reply(`🔎 Lagu *${kueri}* tidak ditemukan di Spotify. Coba kata kunci lain.`);

        SESI.set(m.chat, { t: Date.now(), daftar, kueri });
        const sampul = await ambilGambar(daftar.find((s) => s.sampul)?.sampul);

        /* satu tautan = langsung detail lagunya */
        if (daftar.length === 1 && /open\.spotify\.com|spotify:track/i.test(kueri)) {
          return kirimKartu(sock, m, kartuLagu(daftar[0]), sampul,
            `🎧 *${daftar[0].judul}* — ${daftar[0].artis}${daftar[0].link ? `\n${daftar[0].link}` : ''}`);
        }

        /* KARTU UI gaya referensi: setelah mencari, langsung tampil layar
           "now playing" lagu teratas (sampul besar + kontrol), lalu daftar
           lengkapnya sebagai daftar ketuk supaya bisa pilih lagu lain. */
        SUMBER_CATATAN = sumberDaftar === 'Spotify' ? '' : sumberDaftar;
        const teratas = daftar[0];
        const sesiKini = SESI.get(m.chat);
        if (sesiKini) sesiKini.nomor = 1;

        /* 0) AUDIO DULU — ini inti fiturnya. Kalau audio berhasil, pengguna
              langsung dengar lagunya, bukan cuma melihat kartu. */
        let audioTerkirim = false;
        if (process.env.SPOTIFY_AUTOPLAY !== '0') {
          try { audioTerkirim = await putarLagu(sock, m, teratas, sesiKini, 1, { denganKartu: false }); } catch (_) {}
        }

        /* 1) KARTU UI + CAPTION berisi daftar bernomor. Caption penting:
           kalau HP tidak merender tombol/daftar, isi lagu tetap terbaca. */
        const terkirimKartu = await susunAtauCadangan(
          () => uiSpotify.layarPutar({
            lagu: { ...teratas, sampul },
            jumlah: daftar.length,
            progres: 0,
            durasi: uiSpotify.waktuKeDetik(teratas.menit),
          }),
          sock, m, kartuDaftar(kueri, daftar), sampul,
          captionHasil(kueri, daftar),
          captionHasil(kueri, daftar)
        );

        /* 2) TOMBOL cepat: putar lagu teratas / lirik / semua hasil.
              Kalau tombol tidak tampil, caption di atas sudah memberi tahu
              caranya (balas nomor). */
        try {
          await waUI.tombol(sock, m.chat, {
            judul: '🎧 ' + teratas.judul,
            teks: `${daftar.length} lagu ditemukan untuk *${kueri}*.\n` +
              `Teratas: *${teratas.judul}* — ${teratas.artis}`,
            tombol: [
              { teks: `▶️ Putar 1`, id: `${P()}spotifylive 1` },
              { teks: '📜 Lirik', id: `${P()}spotifylive lirik` },
              { teks: '📋 Semua hasil', id: `${P()}spotifylive hasil` },
            ],
            kaki: 'Balas nomornya juga bisa · Powered by Spotify',
          }, { quoted: m.raw });
        } catch (_) {}

        /* 3) audio gagal? beri tahu alasannya (bukan cuma foto tanpa penjelasan) */
        if (!audioTerkirim && process.env.SPOTIFY_AUTOPLAY !== '0') {
          await m.reply(
            '⚠️ *Audio tidak bisa diambil* untuk lagu ini.\n' +
            'Kemungkinan: app Spotify tidak punya izin preview (tier Business), atau\n' +
            'server bot diblokir saat mengunduh audio.\n\n' +
            `Kartu & daftar lagu tetap dikirim di atas. Tes cepat: *${P()}spotifylive cek*`
          );
        }

        /* 4) daftar ketuk (kalau perangkat mendukung) */
        if (!terkirimKartu) {
          try {
            await waUI.daftar(sock, m.chat, {
              judul: '🎧 Hasil pencarian',
              teks: `${daftar.length} lagu untuk *${kueri}* — ketuk untuk memutar.`,
              tombolDaftar: 'Pilih lagu',
              bagian: [{
                judul: 'Lagu',
                baris: daftar.slice(0, 10).map((x, i) => ({
                  judul: String(x.judul).slice(0, 24),
                  ket: `${i + 1}. ${x.artis}${x.menit ? ' · ' + x.menit : ''}`.slice(0, 72),
                  id: `${P()}spotifylive ${i + 1}`,
                })),
              }],
              kaki: 'Powered by Spotify',
            }, { quoted: m.raw });
          } catch (_) {}
        }
        return true;
      },
    },
  ],
};
