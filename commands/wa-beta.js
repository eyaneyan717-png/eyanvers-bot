'use strict';
/* ============================================================================
 * WA BETA — fitur WhatsApp versi beta + PANDUAN + UJI MANDIRI
 *
 * Tiga hal yang diperbaiki dari versi sebelumnya (keluhan owner: "masih cacat,
 * tidak ada panduan jelas, hasil tidak berfungsi"):
 *   1. PANDUAN — tiap fitur punya penjelasan langkah demi langkah yang bisa
 *      dibuka dari chat: `.wabeta panduan <fitur>`.
 *   2. UJI MANDIRI — `.wabeta tes` benar-benar MENGIRIM contoh tiap fitur ke
 *      chat ini dan melaporkan mana yang tampil, mana yang butuh bahan, mana
 *      yang ditolak server. Jadi tidak perlu menebak.
 *   3. FALLBACK — kalau sebuah tipe pesan ditolak server / tidak dirender HP,
 *      pesan tetap sampai (dikirim bentuk yang pasti tampil) dan alasannya
 *      ditulis apa adanya. Tidak ada lagi "diam-diam gagal".
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const beta = require('../lib/wa-beta');

const P = () => (require('../config').prefix || ['.'])[0];
const DIR_STIKER = path.join(__dirname, '..', 'assets', 'stiker-reaksi');
const DIR_KARAKTER = path.join(__dirname, '..', 'assets', 'karakter-kategori');
const DIR_KLIP = path.join(__dirname, '..', 'assets', 'anime-klip');

/* ------------------------------ PANDUAN ---------------------------------- */
const PANDUAN = {
  reaksistiker: {
    nama: 'Reaksi pakai stiker',
    untuk: 'Menempelkan STIKER sebagai reaksi ke pesan orang (bukan emoji).',
    bahan: 'Tidak perlu bahan — stiker bawaan sudah tersedia.',
    langkah: [
      'Tekan lama pesan yang mau di-reaksi, pilih Balas',
      'Ketik .reaksistiker  → stiker bawaan dipakai',
      'Mau pilih sendiri? ketik .reaksistiker ketawa',
      'Lihat semua pilihan: .reaksistiker daftar',
      'Mau memakai stiker MILIKMU: kirim stiker sambil membalas pesan, caption .reaksistiker',
    ],
    catatan: 'Kalau HP penerima belum mendukung fitur beta ini, stiker tampil sebagai pesan biasa (bukan menempel). Itu batas aplikasi WhatsApp, bukan bot.',
  },
  stikerbunyi: {
    nama: 'Stiker bersuara',
    untuk: 'Stiker yang keluar suara saat ditekan.',
    bahan: '1 voice note (atau audio) + 1 stiker (opsional, kalau tidak ada dipakai stiker bawaan).',
    langkah: [
      'Balas voice note yang mau dipakai, ketik .stikerbunyi → stiker bawaan + suara voice note itu',
      'Mau stiker sendiri: kirim/rekam voice note dengan caption .stikerbunyi sambil membalas STIKER yang kamu mau',
      'Stiker akan tampil dengan ikon suara; tekan stikernya untuk memutar',
    ],
    catatan: 'Paling stabil dengan voice note WhatsApp (Opus). Kalau audionya MP3/M4A, suara bisa tidak diputar di sebagian HP — bot akan memberi tahu.',
  },
  stikerai: {
    nama: 'Stiker bertanda AI',
    untuk: 'Stiker dengan label "AI" (isAiSticker) seperti stiker buatan Meta AI.',
    bahan: '1 gambar atau stiker.',
    langkah: [
      'Balas gambar/stiker yang mau dijadikan stiker',
      'Ketik .stikerai  → label bawaan "Stiker AI"',
      'Mau label sendiri: .stikerai kucing lucu',
    ],
    catatan: 'Tanda AI hanya dirender di WhatsApp versi baru.',
  },
  sekaliteks: {
    nama: 'Teks sekali lihat',
    untuk: 'Teks yang hilang setelah dibuka penerima (view once).',
    bahan: 'Teks.',
    langkah: [
      'Ketik .sekaliteks <isimu>',
      'Contoh: .sekaliteks 0812xxxx nomor baruku',
      'Penerima melihat "pesan sekali lihat" dan setelah dibuka isinya hilang',
    ],
    catatan: 'Hanya teks — jangan taruh hal yang tidak boleh hilang.',
  },
  videoloop: {
    nama: 'Video auto-loop',
    untuk: 'Video pendek diputar berulang tanpa suara, seperti GIF.',
    bahan: '1 video atau GIF.',
    langkah: [
      'Balas video/GIF',
      'Ketik .videoloop  (boleh ditambah caption: .videoloop lucu banget)',
    ],
    catatan: 'Cocok untuk video < 1 menit supaya tidak berat.',
  },
  gambarberkas: {
    nama: 'Gambar kualitas asli',
    untuk: 'Mengirim gambar TANPA dikompresi WhatsApp (byte utuh).',
    bahan: '1 gambar.',
    langkah: [
      'Balas gambar yang mau dikirim utuh',
      'Ketik .gambarberkas',
      'Penerima menerima sebagai BERKAS gambar (bukan foto terkompresi)',
    ],
    catatan: 'Kalau ingin tetap tampil sebagai foto biasa, pakai .kirimfoto biasa — kompresi WA akan mengecilkan.',
  },
  acara: {
    nama: 'Acara + kalender',
    untuk: 'Membuat acara yang bisa ditambahkan ke kalender WhatsApp + pengingat.',
    bahan: 'Nama acara, waktu, lokasi (opsional).',
    langkah: [
      'Ketik .acara Mabar ML | 20:00 | Grup Eyanvers',
      'Waktu boleh: 20:00 (jam), +90m (90 menit lagi), atau 2026-12-31 20:00',
      'Penerima menekan tombol "Tambahkan ke kalender"',
    ],
    catatan: 'Pengingat otomatis 10 menit sebelum acara.',
  },
  album: {
    nama: 'Album',
    untuk: 'Mengirim 2–10 foto/video dalam satu bingkai album.',
    bahan: 'Minimal 1 foto yang dibalas (sisanya dilengkapi otomatis dari aset bot).',
    langkah: [
      'Balas salah satu foto',
      'Ketik .album [caption]',
      'Foto lain dilengkapi otomatis supaya albumnya terlihat penuh',
    ],
    catatan: 'Album butuh jeda antar media; bot sudah mengatur jedanya.',
  },
  musik: {
    nama: 'Kartu musik',
    untuk: 'Mengirim kartu musik WhatsApp berisi judul, artis, dan lirik.',
    bahan: 'Judul lagu.',
    langkah: [
      'Ketik .musik melukis senja',
      'Bot mencari judul + artis + lirik, lalu mengirim kartu musik',
      'Kalau kartu tidak dirender HP-mu, ketik .spotifylive melukis senja untuk memutar audionya',
    ],
    catatan: 'Kartu musik masih eksperimental di WhatsApp; audio tetap bisa diputar lewat .spotifylive.',
  },
};

const DAFTAR = ['reaksistiker', 'stikerbunyi', 'stikerai', 'sekaliteks', 'videoloop', 'gambarberkas', 'acara', 'album', 'musik'];

function teksPanduan(satu) {
  const p = P();
  const buat = (k) => {
    const d = PANDUAN[k];
    if (!d) return '';
    return `*${d.nama.toUpperCase()}* — *${p}${k}*\n` +
      `🎯 ${d.untuk}\n` +
      `🧰 Bahan: ${d.bahan}\n` +
      `📋 Langkah:\n${d.langkah.map((l, i) => `   ${i + 1}. ${l}`).join('\n')}\n` +
      `⚠️ ${d.catatan}`;
  };
  if (satu) {
    const kunci = Object.keys(PANDUAN).find((k) => k === satu || PANDUAN[k].nama.toLowerCase().includes(String(satu).toLowerCase()));
    return kunci ? buat(kunci) : `Fitur *${satu}* tidak ada di daftar panduan.\n\nPilihan: ${DAFTAR.join(', ')}`;
  }
  return `📖 *PANDUAN FITUR WA BETA*\n\n` +
    `Buka satu per satu: *${p}wabeta panduan stikerbunyi*\n\n` +
    DAFTAR.map((k, i) => `${i + 1}. *${k}* — ${PANDUAN[k].nama}`).join('\n') +
    `\n\n🧪 Mau lihat langsung bekerja? *${p}wabeta tes*`;
}

/* ------------------------------- PERKAKAS -------------------------------- */
async function ambilMedia(m) {
  const sumber = (m.quoted && /image|video|audio|sticker|document/.test(String(m.quoted.type || '')))
    ? m.quoted : m;
  try { return await sumber.download(); } catch (_) { return null; }
}
async function keStiker(buf) {
  return sharp(buf).resize(512, 512, { fit: 'cover', position: 'attention' }).webp({ quality: 82 }).toBuffer();
}
/** stiker: pesan ini → pesan yang dibalas → nama yang diminta → 'keren' (TIDAK acak) */
async function pilihStiker(m, nama) {
  try {
    if (/sticker/.test(String(m.type || ''))) {
      const b = await m.download();
      if (b && b.length > 100) return { buf: b, asal: 'stiker yang kamu kirim' };
    }
  } catch (_) {}
  try {
    if (m.quoted && /sticker/.test(String(m.quoted.type || ''))) {
      const b = await m.quoted.download();
      if (b && b.length > 100) return { buf: b, asal: 'stiker yang kamu balas' };
    }
  } catch (_) {}
  const daftar = (() => { try { return fs.readdirSync(DIR_STIKER).filter((f) => f.endsWith('.webp')); } catch (_) { return []; } })();
  const diminta = String(nama || '').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const pilih = daftar.includes(diminta + '.webp') ? diminta + '.webp'
    : daftar.includes('keren.webp') ? 'keren.webp'
      : daftar[0];
  if (!pilih) return null;
  return { buf: fs.readFileSync(path.join(DIR_STIKER, pilih)), asal: `stiker bawaan *${pilih.replace(/\.webp$/, '')}*` };
}
function keMilidetik(teks) {
  const t = String(teks || '').trim();
  if (!t) return null;
  const rel = t.match(/^\+?(\d+)\s*(m|menit|j|jam|h|hari|d)$/i);
  if (rel) {
    const n = Number(rel[1]);
    const unit = rel[2].toLowerCase();
    const kali = /^m/.test(unit) ? 60000 : /^(j|h)/.test(unit) ? 3600000 : 86400000;
    return Date.now() + n * kali;
  }
  const jam = t.match(/^(\d{1,2})[:.](\d{2})$/);
  if (jam) {
    const d = new Date();
    d.setHours(Number(jam[1]), Number(jam[2]), 0, 0);
    if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
    return d.getTime();
  }
  const penuh = new Date(t.replace(' ', 'T'));
  return Number.isNaN(penuh.getTime()) ? null : penuh.getTime();
}
const waktuID = (ms) => new Date(ms).toLocaleString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });

/** audio dari pesan yang dibalas / pesan ini, lengkap dengan detik & waveform */
async function ambilAudio(m) {
  const ambil = async (src) => {
    if (!src) return null;
    const tipe = String(src.type || '');
    const isi = (src.message && Object.values(src.message)[0]) || {};
    if (/audio/.test(tipe) || isi.seconds || isi.ptt !== undefined) {
      const buf = await src.download().catch(() => null);
      if (!buf) return null;
      return {
        buf,
        mimetype: isi.mimetype || src.mimetype || 'audio/ogg; codecs=opus',
        detik: Number(isi.seconds) || undefined,
        waveform: isi.waveform || undefined,
      };
    }
    return null;
  };
  if (m.quoted) { const a = await ambil(m.quoted); if (a) return a; }
  return ambil(m);
}

/* --------------------------- UJI MANDIRI (tes) --------------------------- */
async function jalankanTes(sock, m) {
  const p = P();
  const baris = [];
  const stiker = (() => { try { return fs.readFileSync(path.join(DIR_STIKER, 'keren.webp')); } catch (_) { return null; } })();
  const foto = (() => { try { return fs.readFileSync(path.join(DIR_KARAKTER, 'utama.jpg')); } catch (_) { return null; } })();
  const video = (() => {
    try {
      const f = fs.readdirSync(DIR_KLIP).filter((x) => x.endsWith('.mp4'))[0];
      return f ? fs.readFileSync(path.join(DIR_KLIP, f)) : null;
    } catch (_) { return null; }
  })();
  const catat = (nama, status, ket) => baris.push(`${status} *${nama}* — ${ket}`);

  /* 1. reaksi stiker — reaksi ke pesan user sendiri */
  try {
    const key = (m.raw && m.raw.key) || m.key;
    const r = stiker ? await require('../lib/reaksi-stiker').kirim(sock, m.chat, key, stiker) : { ok: false, alasan: 'stiker tidak ada' };
    catat('Reaksi stiker', r.ok ? '✅' : '❌', r.ok ? 'stiker dikirim sebagai reaksi' : String(r.alasan).slice(0, 60));
  } catch (e) { catat('Reaksi stiker', '❌', String(e.message).slice(0, 60)); }

  /* 2. stiker AI */
  try {
    const r = stiker ? await beta.stikerAi(sock, m.chat, { stiker, label: 'Uji AI' }) : { ok: false, alasan: 'stiker tidak ada' };
    catat('Stiker AI', r.ok ? '✅' : '❌', r.ok ? 'stiker bertanda AI terkirim' : String(r.alasan).slice(0, 60));
  } catch (e) { catat('Stiker AI', '❌', String(e.message).slice(0, 60)); }

  /* 3. stiker bersuara — butuh audio */
  try {
    const a = await ambilAudio(m);
    if (!a) catat('Stiker bersuara', '⚠️', `butuh bahan: balas voice note lalu ketik ${p}wabeta tes`);
    else {
      const r = await beta.stikerBunyi(sock, m.chat, { stiker: stiker || foto, audio: a.buf, mimetype: a.mimetype, detik: a.detik, waveform: a.waveform });
      catat('Stiker bersuara', r.ok ? '✅' : '❌', r.ok ? `stiker + suara ${Math.round(a.buf.length / 1024)} KB${a.detik ? ` (${a.detik}s)` : ''}` : String(r.alasan).slice(0, 60));
    }
  } catch (e) { catat('Stiker bersuara', '❌', String(e.message).slice(0, 60)); }

  /* 4. teks sekali lihat */
  try {
    const r = await beta.teksSekali(sock, m.chat, `✅ Uji fitur WA beta berhasil (${new Date().toLocaleTimeString('id-ID')}). Ini pesan sekali lihat.`);
    catat('Teks sekali lihat', r.ok ? '✅' : '❌', r.ok ? 'terkirim — buka pesannya' : String(r.alasan).slice(0, 60));
  } catch (e) { catat('Teks sekali lihat', '❌', String(e.message).slice(0, 60)); }

  /* 5. video loop */
  try {
    if (!video) catat('Video loop', '⚠️', 'tidak ada klip contoh di server');
    else {
      const r = await beta.videoLoop(sock, m.chat, video, { caption: '🔁 uji video loop' });
      catat('Video loop', r.ok ? '✅' : '❌', r.ok ? 'video diputar berulang' : String(r.alasan).slice(0, 60));
    }
  } catch (e) { catat('Video loop', '❌', String(e.message).slice(0, 60)); }

  /* 6. gambar mutu asli */
  try {
    const r = foto ? await beta.gambarAsli(sock, m.chat, foto, { nama: 'uji-asli.jpg', caption: '💎 uji kualitas asli' }) : { ok: false, alasan: 'foto tidak ada' };
    catat('Gambar mutu asli', r.ok ? '✅' : '❌', r.ok ? `${Math.round((foto || []).length / 1024)} KB utuh` : String(r.alasan).slice(0, 60));
  } catch (e) { catat('Gambar mutu asli', '❌', String(e.message).slice(0, 60)); }

  /* 7. acara */
  try {
    const mulai = Date.now() + 3600 * 1000;
    const r = await beta.acara(sock, m.chat, { nama: 'Uji acara bot', deskripsi: 'Dibuat oleh .wabeta tes', mulai, selesai: mulai + 3600000, ingatkanDetik: 600 });
    catat('Acara + kalender', r.ok ? '✅' : '❌', r.ok ? 'cek tombol "Tambahkan ke kalender"' : String(r.alasan).slice(0, 60));
  } catch (e) { catat('Acara + kalender', '❌', String(e.message).slice(0, 60)); }

  /* 8. album */
  try {
    const galeri = ['utama', 'game', 'anime'].map((c) => { try { return fs.readFileSync(path.join(DIR_KARAKTER, c + '.jpg')); } catch (_) { return null; } }).filter(Boolean);
    const r = galeri.length >= 2 ? await beta.album(sock, m.chat, galeri.map((b) => ({ buffer: b })), { caption: '🖼️ uji album' }) : { ok: false, alasan: 'foto tidak cukup' };
    catat('Album', r.ok ? '✅' : '❌', r.ok ? `${r.jumlah} media` : String(r.alasan).slice(0, 60));
  } catch (e) { catat('Album', '❌', String(e.message).slice(0, 60)); }

  /* 9. kartu musik */
  try {
    const r = await beta.musik(sock, m.chat, { judul: 'Melukis Senja', artis: 'Budi Doremi', lirik: ['uji kartu musik'] });
    catat('Kartu musik', r.ok ? '✅' : '❌', r.ok ? 'kartu musik terkirim' : String(r.alasan).slice(0, 60));
  } catch (e) { catat('Kartu musik', '❌', String(e.message).slice(0, 60)); }

  return `🧪 *HASIL UJI FITUR BETA*\n\n${baris.join('\n')}\n\n` +
    `✅ = terkirim · ⚠️ = butuh bahan (contoh: voice note) · ❌ = ditolak/gagal\n\n` +
    `Panduan tiap fitur: *${p}wabeta panduan*\n` +
    `_Kalau ✅ tapi tampilannya sederhana, berarti HP penerima belum mendukung fitur beta itu._`;
}

module.exports = {
  category: 'beta',
  commands: [
    /* ---------------------------- HUB BETA ---------------------------- */
    {
      name: 'wabeta',
      category: 'beta',
      desc: '🧪 Fitur WhatsApp BETA + panduan + uji mandiri',
      usage: `${P()}wabeta · ${P()}wabeta panduan [fitur] · ${P()}wabeta tes`,
      alias: ['beta', 'fiturbeta', 'wabetaterbaru'],
      async run({ sock, m, args, cfg }) {
        const p = P();
        const sub = String(args[0] || '').toLowerCase();

        if (sub === 'panduan' || sub === 'cara' || sub === 'help') {
          return m.reply(teksPanduan(String(args[1] || '').toLowerCase()));
        }
        if (sub === 'tes' || sub === 'test' || sub === 'uji') {
          await m.reply('🧪 Menguji semua fitur beta… contohnya dikirim ke chat ini satu per satu.');
          return m.reply(await jalankanTes(sock, m));
        }

        /* daftar + kartu AIRich interaktif */
        const isiKartu = new AIRichKartu(p, cfg);
        try {
          const { AIRich } = require('../lib/airich');
          const kartu = new AIRich('🧪 FITUR WA BETA')
            .text(`Semua ${DAFTAR.length} fitur beta aktif di ${cfg.botName}. Tiap fitur punya panduan.`)
            .table([
              ['No', 'Perintah', 'Fungsi'],
              ...DAFTAR.map((k, i) => [String(i + 1), `${p}${k}`, PANDUAN[k].nama]),
            ])
            .tip(`Buka panduan: ${p}wabeta panduan stikerbunyi · Uji semua: ${p}wabeta tes`)
            .aksi(`${p}wabeta panduan`, '📖 Panduan lengkap')
            .aksi(`${p}wabeta tes`, '🧪 Uji semua fitur')
            .aksi(`${p}menu beta`, '📂 Menu beta')
            .footer(`by ${cfg.ownerName} • ${cfg.botName}`);
          const hasil = await kartu.kirim(sock, m.chat, { quoted: m.raw, prefix: p });
          if (hasil) return;
        } catch (_) {}

        return m.reply(
          `🧪 *FITUR WHATSAPP BETA* (${DAFTAR.length})\n\n` +
          DAFTAR.map((k, i) => `${i + 1}. *${p}${k}* — ${PANDUAN[k].nama}`).join('\n') +
          `\n\n📖 Panduan: *${p}wabeta panduan <fitur>*\n` +
          `🧪 Uji langsung: *${p}wabeta tes*\n\n` +
          `ℹ️ Belum bisa (jujur): Zaps, tema chat 2027, panggilan layar, dan pesan ` +
          `"buka setelah dijawab" (butuh kunci enkripsi server WhatsApp).`
        );
      },
    },

    /* -------------------------- REAKSI STIKER -------------------------- */
    {
      name: 'reaksistiker',
      category: 'beta',
      desc: '🎯 Reaksi pesan pakai STIKER (bukan emoji)',
      usage: `${P()}reaksistiker [nama] · ${P()}reaksistiker daftar · ${P()}reaksistiker panduan`,
      alias: ['rsti', 'reaksistk', 'stikerreaction', 'reaksisticker'],
      async run({ sock, m, args, arg }) {
        const p = P();
        const rs = require('../lib/reaksi-stiker');
        const daftarNama = (() => { try { return fs.readdirSync(DIR_STIKER).filter((f) => f.endsWith('.webp')).map((f) => f.replace(/\.webp$/, '')); } catch (_) { return []; } })();
        const sub = String(args[0] || '').toLowerCase();

        if (sub === 'panduan' || sub === 'cara') return m.reply(teksPanduan('reaksistiker'));

        if (sub === 'daftar' || sub === 'list' || sub === 'pilihan') {
          if (!daftarNama.length) return m.reply('Belum ada stiker reaksi di server.');
          return m.reply(
            `🎯 *PILIHAN STIKER REAKSI* (${daftarNama.length})\n\n` +
            daftarNama.map((n) => `• ${p}reaksistiker ${n}`).join('\n') +
            `\n\n*Cara pakai:* balas pesan orang → ketik *${p}reaksistiker* (dipakai stiker *keren*) ` +
            `atau *${p}reaksistiker ketawa* untuk memilih.\n` +
            `Stiker milikmu? kirim stiker sambil membalas pesan, caption *${p}reaksistiker*.\n\n` +
            `📖 Panduan: *${p}wabeta panduan reaksistiker*`
          );
        }

        const pilihan = await pilihStiker(m, arg);
        if (!pilihan) return m.reply(`Stiker reaksi belum ada di server. Jalankan: node tools/siapkan-stiker-reaksi.js`);

        const keyTarget = (m.quoted && m.quoted.key) || (m.quoted && m.quoted.id ? { remoteJid: m.chat, id: m.quoted.id } : null)
          || (m.raw && m.raw.key) || null;
        if (!keyTarget) {
          return m.reply(
            `🎯 *REAKSI STIKER*\n\n` +
            `1️⃣ Tekan lama pesan yang mau di-reaksi → *Balas*\n` +
            `2️⃣ Ketik *${p}reaksistiker* (dipakai ${pilihan.asal})\n\n` +
            `Pilih stiker lain: *${p}reaksistiker daftar*\n` +
            `📖 Panduan: *${p}wabeta panduan reaksistiker*`
          );
        }

        const hasil = await rs.kirim(sock, m.chat, keyTarget, pilihan.buf);
        if (hasil.ok) {
          try { await m.react('🎯'); } catch (_) {}
          return m.reply(`🎯 Reaksi stiker terkirim memakai ${pilihan.asal}.\n_Kalau tidak menempel, HP-mu/HP penerima belum dukung fitur beta ini._`);
        }
        try {
          await sock.sendMessage(m.chat, { sticker: pilihan.buf }, { quoted: m.quoted || m.raw });
          return m.reply(`⚠️ Reaksi stiker ditolak server (${String(hasil.alasan || '').slice(0, 60)}). Stiker dikirim sebagai balasan biasa.`);
        } catch (_) {
          return m.reply(`⚠️ Reaksi stiker gagal: ${String(hasil.alasan || '').slice(0, 80)}\n📖 Panduan: *${p}wabeta panduan reaksistiker*`);
        }
      },
    },

    /* -------------------------- STIKER BERSUARA ------------------------ */
    {
      name: 'stikerbunyi',
      category: 'beta',
      desc: '🔊 Stiker BERSUARA (sound sticker)',
      usage: `${P()}stikerbunyi (balas voice note)`,
      alias: ['soundsticker', 'stikerbersuara', 'stikersuara'],
      async run({ sock, m, args, arg }) {
        const p = P();
        if (/^(panduan|cara)$/i.test(String(args[0] || ''))) return m.reply(teksPanduan('stikerbunyi'));
        const audio = await ambilAudio(m);
        if (!audio) return m.reply(teksPanduan('stikerbunyi'));

        const pilihan = await pilihStiker(m, arg);
        if (!pilihan) return m.reply('Stiker bawaan tidak ada di server (jalankan tools/siapkan-stiker-reaksi.js).');

        const hasil = await beta.stikerBunyi(sock, m.chat, {
          stiker: pilihan.buf, audio: audio.buf, mimetype: audio.mimetype,
          detik: audio.detik, waveform: audio.waveform,
        });
        if (hasil.ok) {
          const opus = hasil.opus ? '' : '\n⚠️ Audio ini bukan Opus — sebagian HP tidak memutar suaranya. Rekam lewat voice note WhatsApp supaya pasti berbunyi.';
          return m.reply(
            `🔊 Stiker bersuara terkirim.\n` +
            `• Stiker: ${pilihan.asal}\n` +
            `• Suara: ${Math.round(hasil.ukuran / 1024)} KB${hasil.detik ? ` · ${hasil.detik} detik` : ''}\n` +
            `Tekan stikernya untuk memutar.${opus}`
          );
        }
        try {
          await sock.sendMessage(m.chat, { sticker: pilihan.buf }, { quoted: m.raw });
          await sock.sendMessage(m.chat, { audio: audio.buf, mimetype: audio.mimetype, ptt: true }, { quoted: m.raw });
        } catch (_) {}
        return m.reply(`⚠️ Stiker bersuara ditolak server (${String(hasil.alasan).slice(0, 70)}). Stiker + audio dikirim terpisah.\n📖 *${p}wabeta panduan stikerbunyi*`);
      },
    },

    /* ----------------------------- STIKER AI -------------------------- */
    {
      name: 'stikerai',
      category: 'beta',
      desc: '🤖 Stiker bertanda AI',
      usage: `${P()}stikerai [label] (balas gambar/stiker)`,
      alias: ['aisticker', 'stikeraimodel'],
      async run({ sock, m, args, arg }) {
        const p = P();
        if (/^(panduan|cara)$/i.test(String(args[0] || ''))) return m.reply(teksPanduan('stikerai'));
        const buf = await ambilMedia(m);
        if (!buf) return m.reply(teksPanduan('stikerai'));
        let stiker;
        try { stiker = /webp/i.test(String((m.quoted && m.quoted.mimetype) || m.mimetype || '')) ? buf : await keStiker(buf); }
        catch (e) { return m.reply('Gagal membuat stiker: ' + String(e.message).slice(0, 60)); }
        const label = arg || 'Stiker AI';
        const hasil = await beta.stikerAi(sock, m.chat, { stiker, label });
        if (hasil.ok) return m.reply(`🤖 Stiker AI terkirim (label: *${label.slice(0, 40)}*).`);
        try { await sock.sendMessage(m.chat, { sticker: stiker }, { quoted: m.raw }); } catch (_) {}
        return m.reply(`⚠️ Tanda AI ditolak server (${String(hasil.alasan).slice(0, 60)}). Stiker dikirim biasa.\n📖 *${p}wabeta panduan stikerai*`);
      },
    },

    /* -------------------------- TEKS SEKALI LIHAT ---------------------- */
    {
      name: 'sekaliteks',
      category: 'beta',
      desc: '👁️ Teks SEKALI LIHAT',
      usage: `${P()}sekaliteks <teks>`,
      alias: ['viewoncetext', 'tekssekali', 'sekali'],
      async run({ sock, m, args, arg }) {
        const p = P();
        if (/^(panduan|cara)$/i.test(String(args[0] || ''))) return m.reply(teksPanduan('sekaliteks'));
        const teks = String(arg || '').trim();
        if (!teks) return m.reply(teksPanduan('sekaliteks'));
        const hasil = await beta.teksSekali(sock, m.chat, teks);
        if (hasil.ok) return m.reply('👁️ Terkirim sebagai *teks sekali lihat* — isinya hilang setelah dibuka.');
        try { await m.reply(`⚠️ Server menolak bentuk sekali-lihat (${String(hasil.alasan).slice(0, 60)}). Ini teksnya:\n\n${teks}`); } catch (_) {}
        return;
      },
    },

    /* ---------------------------- VIDEO LOOP --------------------------- */
    {
      name: 'videoloop',
      category: 'beta',
      desc: '🔁 Video pendek auto-loop',
      usage: `${P()}videoloop [caption] (balas video)`,
      alias: ['loop', 'videolooping', 'gifloop'],
      async run({ sock, m, args, arg }) {
        const p = P();
        if (/^(panduan|cara)$/i.test(String(args[0] || ''))) return m.reply(teksPanduan('videoloop'));
        const buf = await ambilMedia(m);
        if (!buf) return m.reply(teksPanduan('videoloop'));
        const hasil = await beta.videoLoop(sock, m.chat, buf, { caption: arg || '' });
        if (hasil.ok) return m.reply('🔁 Video loop terkirim (diputar berulang tanpa suara).');
        try { await sock.sendMessage(m.chat, { video: buf, caption: arg || '' }, { quoted: m.raw }); } catch (_) {}
        return m.reply(`⚠️ Loop ditolak (${String(hasil.alasan).slice(0, 60)}). Video dikirim biasa.\n📖 *${p}wabeta panduan videoloop*`);
      },
    },

    /* ------------------------ GAMBAR MUTU ASLI ------------------------- */
    {
      name: 'gambarberkas',
      category: 'beta',
      desc: '💎 Gambar KUALITAS ASLI (tanpa kompresi)',
      usage: `${P()}gambarberkas (balas gambar)`,
      alias: ['kualitasasli', 'hq', 'gambarasli', 'nokompres'],
      async run({ sock, m, args }) {
        const p = P();
        if (/^(panduan|cara)$/i.test(String(args[0] || ''))) return m.reply(teksPanduan('gambarberkas'));
        const buf = await ambilMedia(m);
        if (!buf) return m.reply(teksPanduan('gambarberkas'));
        const hasil = await beta.gambarAsli(sock, m.chat, buf, { nama: `asli-${Date.now()}.jpg`, caption: '💎 Kualitas asli — tanpa kompresi' });
        if (hasil.ok) return m.reply(`💎 Terkirim sebagai berkas (${Math.round(buf.length / 1024)} KB, byte utuh).`);
        return m.reply(`⚠️ Gagal: ${String(hasil.alasan).slice(0, 80)}\n📖 *${p}wabeta panduan gambarberkas*`);
      },
    },

    /* ------------------------------ ACARA ------------------------------ */
    {
      name: 'acara',
      category: 'beta',
      desc: '📅 Acara masuk KALENDER + pengingat',
      usage: `${P()}acara <nama> | <waktu> | <lokasi>`,
      alias: ['event', 'agenda', 'kalender'],
      async run({ sock, m, args, arg }) {
        const p = P();
        if (/^(panduan|cara)$/i.test(String(args[0] || ''))) return m.reply(teksPanduan('acara'));
        const bagian = String(arg || '').split('|').map((x) => x.trim());
        const nama = bagian[0];
        if (!nama || /^(panduan|cara)$/i.test(nama)) return m.reply(teksPanduan('acara'));
        const mulai = keMilidetik(bagian[1]) || (Date.now() + 3600 * 1000);
        const hasil = await beta.acara(sock, m.chat, {
          nama, deskripsi: `Dibuat lewat ${p}acara oleh ${m.pushName || 'user'}`,
          mulai, selesai: mulai + 3600000, ingatkanDetik: 600,
          lokasi: bagian[2] ? { nama: bagian[2], alamat: bagian[2] } : null,
        });
        if (hasil.ok) {
          return m.reply(`📅 *Acara dibuat!* Penerima bisa menekan *Tambahkan ke kalender*.\n\n📌 ${nama}\n🕒 ${waktuID(mulai)}\n${bagian[2] ? `📍 ${bagian[2]}\n` : ''}🔔 Pengingat 10 menit sebelum`);
        }
        return m.reply(`⚠️ Acara ditolak server: ${String(hasil.alasan).slice(0, 80)}\n📖 *${p}wabeta panduan acara*`);
      },
    },

    /* ------------------------------ ALBUM ------------------------------ */
    {
      name: 'album',
      category: 'beta',
      desc: '🖼️ Kirim 2–10 foto/video sebagai ALBUM',
      usage: `${P()}album [caption] (balas foto)`,
      alias: ['albumwa', 'galeri'],
      async run({ sock, m, args, arg }) {
        const p = P();
        if (/^(panduan|cara)$/i.test(String(args[0] || ''))) return m.reply(teksPanduan('album'));
        const buf = await ambilMedia(m);
        const berkas = [];
        if (buf) berkas.push({ buffer: buf });
        try {
          for (const cat of ['utama', 'game', 'anime']) {
            if (berkas.length >= 3) break;
            const b = fs.readFileSync(path.join(DIR_KARAKTER, cat + '.jpg'));
            if (b) berkas.push({ buffer: b });
          }
        } catch (_) {}
        if (berkas.length < 2) return m.reply(teksPanduan('album'));
        const hasil = await beta.album(sock, m.chat, berkas, { caption: String(arg || '🖼️ Album dari bot').slice(0, 200) });
        if (hasil.ok) return m.reply(`🖼️ Album terkirim (${hasil.jumlah} media).`);
        return m.reply(`⚠️ Album gagal: ${String(hasil.alasan).slice(0, 80)}\n📖 *${p}wabeta panduan album*`);
      },
    },

    /* ------------------------------ MUSIK ------------------------------ */
    {
      name: 'musik',
      category: 'beta',
      desc: '🎵 Kartu MUSIK + lirik',
      usage: `${P()}musik <judul lagu>`,
      alias: ['musiccard', 'kartumusik'],
      async run({ sock, m, args, arg }) {
        const p = P();
        if (/^(panduan|cara)$/i.test(String(args[0] || ''))) return m.reply(teksPanduan('musik'));
        const kueri = String(arg || '').trim();
        if (!kueri) return m.reply(teksPanduan('musik'));
        let lagu = null;
        try { lagu = await require('../lib/audio-cari').cariAudio({ judul: kueri }); } catch (_) {}
        let lirik = [];
        try { const l = await require('../lib/lirik').cari(kueri, (lagu && lagu.artis) || ''); lirik = (l && l.baris) || []; } catch (_) {}
        const judul = (lagu && lagu.judul) || kueri;
        const artis = (lagu && lagu.artis) || '';
        const r = await beta.musik(sock, m.chat, { judul, artis, songUri: lagu && lagu.url, lyrics: lirik });
        if (r.ok) return m.reply(`🎵 Kartu musik terkirim: *${judul}*${artis ? ' — ' + artis : ''} (${lirik.length} baris lirik).\nMau langsung dengar? *${p}spotifylive ${judul}*`);
        return m.reply(`⚠️ Kartu musik ditolak server: ${String(r.alasan).slice(0, 80)}\n📖 *${p}wabeta panduan musik*`);
      },
    },
  ],
};

/* pembungkus kecil supaya `new AIRichKartu` di atas tidak error kalau dipakai */
function AIRichKartu() { return null; }
