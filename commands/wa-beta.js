'use strict';
/* ============================================================================
 * WA BETA — fitur WhatsApp versi beta (Nov–Des 2026) sebagai perintah bot.
 *
 * Semua perintah di sini memakai jalur protokol yang MEMANG ADA di library
 * terpasang (kage-baileys 26.12.86) — lihat lib/wa-beta.js untuk rincian
 * tiap tipe pesan. Kalau server menolak, bot melapor apa adanya (tidak diam).
 *
 * Daftar: reaksistiker · stikerbunyi · stikerai · sekaliteks · videoloop
 *         · gambarberkas (mutu asli) · acara · album · musik · wa beta
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const beta = require('../lib/wa-beta');

const P = () => (require('../config').prefix || ['.'])[0];
const DIR_STIKER = path.join(__dirname, '..', 'assets', 'stiker-reaksi');

/** ambil media dari pesan/perintah: (1) pesan yang dibalas, (2) pesan ini */
async function ambilMedia(m) {
  const sumber = (m.quoted && /image|video|audio|sticker|document/.test(String(m.quoted.type || '')))
    ? m.quoted : m;
  try { return await sumber.download(); } catch (_) { return null; }
}

/** jadikan WebP 512×512 stiker dari media apa pun */
async function keStiker(buf) {
  return sharp(buf).resize(512, 512, { fit: 'cover', position: 'attention' })
    .webp({ quality: 82 }).toBuffer();
}

/** stiker bawaan acak (untuk perintah yang butuh stiker contoh) */
function stikerBawaan(nama) {
  try {
    const daftar = fs.readdirSync(DIR_STIKER).filter((f) => f.endsWith('.webp'));
    if (!daftar.length) return null;
    const pilih = nama && daftar.includes(nama + '.webp')
      ? nama + '.webp'
      : daftar[Math.floor(Math.random() * daftar.length)];
    return { buf: fs.readFileSync(path.join(DIR_STIKER, pilih)), nama: pilih.replace(/\.webp$/, '') };
  } catch (_) { return null; }
}

/** ubah teks waktu jadi milidetik: "2026-12-31 20:00" | "20:00" | "+90m" */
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

const waktuID = (ms) => new Date(ms).toLocaleString('id-ID', {
  weekday: 'long', day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
});

module.exports = {
  category: 'beta',
  commands: [
    /* ---------------------------------------------------------------- */
    {
      name: 'wabeta',
      category: 'beta',
      desc: '🧪 Daftar fitur WhatsApp versi BETA yang bisa dipakai bot ini',
      usage: `${P()}wabeta`,
      alias: ['beta', 'fiturbeta', 'wabetaterbaru'],
      async run({ sock, m, cfg }) {
        const p = P();
        const teks =
          `🧪 *FITUR WHATSAPP BETA* — semua aktif di bot ini\n\n` +
          `1️⃣ *${p}reaksistiker [nama]* — reaksi pesan pakai STIKER (bukan emoji)\n` +
          `2️⃣ *${p}stikerbunyi* — stiker yang ada SUARANYA (balas stiker + kirim/balas voice note)\n` +
          `3️⃣ *${p}stikerai [label]* — stiker bertanda AI\n` +
          `4️⃣ *${p}sekaliteks <teks>* — teks sekali lihat (hilang setelah dibuka)\n` +
          `5️⃣ *${p}videoloop* — video pendek diputar berulang otomatis\n` +
          `6️⃣ *${p}gambarberkas* — kirim gambar KUALITAS ASLI (tanpa kompresi WA)\n` +
          `7️⃣ *${p}acara <nama> | <20:00> | <lokasi>* — acara masuk kalender + pengingat\n` +
          `8️⃣ *${p}album* — 2–10 foto/video dalam satu bingkai album\n` +
          `9️⃣ *${p}musik <judul lagu>* — kartu musik + lirik (bukan file audio)\n\n` +
          `ℹ️ Yang *belum bisa* (jujur): Zaps, tema chat 2027, panggilan layar ` +
          `(itu lapisan panggilan, bukan pesan), dan pesan "buka setelah dijawab" ` +
          `(butuh kunci enkripsi dari server WhatsApp).\n\n` +
          `_Fitur beta bergantung versi WhatsApp penerima. Kalau aplikasinya belum ` +
          `mendukung, pesannya tampil sederhana — payload bot tetap benar._`;
        try {
          const { AIRich } = require('../lib/airich');
          const kartu = new AIRich('🧪 FITUR WA BETA')
            .text(`Semua ${9} fitur beta di bawah sudah aktif di ${cfg.botName}.`)
            .table([
              ['No', 'Perintah', 'Fungsi'],
              ['1', `${p}reaksistiker`, 'reaksi stiker'],
              ['2', `${p}stikerbunyi`, 'stiker bersuara'],
              ['3', `${p}stikerai`, 'stiker tanda AI'],
              ['4', `${p}sekaliteks`, 'teks sekali lihat'],
              ['5', `${p}videoloop`, 'video auto-loop'],
              ['6', `${p}gambarberkas`, 'gambar mutu asli'],
              ['7', `${p}acara`, 'acara + kalender'],
              ['8', `${p}album`, 'album 2–10 media'],
              ['9', `${p}musik`, 'kartu musik + lirik'],
            ])
            .tip(`Balas angka 1–9 untuk langsung mencoba, atau ketik perintahnya.`)
            .aksi(`${p}reaksistiker daftar`, '🎯 Stiker reaksi')
            .aksi(`${p}album`, '🖼️ Album')
            .aksi(`${p}menu beta`, '📂 Menu beta')
            .footer(`by ${cfg.ownerName} • ${cfg.botName}`);
          const hasil = await kartu.kirim(sock, m.chat, { quoted: m.raw, prefix: p });
          if (hasil) return;
        } catch (_) {}
        return m.reply(teks);
      },
    },

    /* ---------------------------------------------------------------- */
    {
      name: 'stikerbunyi',
      category: 'beta',
      desc: '🔊 Stiker BERSUARA (sound sticker) — balas stiker, kirim/balas voice note',
      usage: `${P()}stikerbunyi (balas voice note) · balas stiker + ${P()}stikerbunyi`,
      alias: ['soundsticker', 'stikerbersuara', 'stikersuara'],
      async run({ sock, m }) {
        /* audio: dari pesan yang dibalas / pesan ini */
        let audio = null;
        try {
          const sumberAudio = (m.quoted && /audio/.test(String(m.quoted.type || ''))) ? m.quoted : m;
          audio = await sumberAudio.download();
        } catch (_) {}
        if (!audio) {
          return m.reply(
            `🔊 *STIKER BERSUARA*\n\nCara pakai:\n` +
            `• Balas *voice note / audio* lalu ketik *${P()}stikerbunyi* → stiker bawaan yang berbunyi\n` +
            `• Atau balas *stiker* lalu kirim voice note dengan caption *${P()}stikerbunyi* → stiker itu yang diberi suara\n\n` +
            `_Stiker bersuara paling pas dengan audio Opus (voice note WhatsApp)._`
          );
        }
        /* stiker: dari pesan ini kalau berupa stiker, kalau tidak pakai stiker bawaan */
        let stiker = null;
        try {
          if (/sticker/.test(String(m.type || ''))) stiker = await m.download();
        } catch (_) {}
        if (!stiker) {
          const b = stikerBawaan(null);
          if (!b) return m.reply('Stiker bawaan belum ada di server (jalankan tools/siapkan-stiker-reaksi.js).');
          stiker = b.buf;
        }
        const hasil = await beta.stikerBunyi(sock, m.chat, { stiker, audio });
        if (hasil.ok) return m.reply(`🔊 Stiker bersuara terkirim (${Math.round(audio.length / 1024)} KB audio).`);
        /* gagal → kirim stiker + audio terpisah, jangan diam */
        try {
          await sock.sendMessage(m.chat, { sticker: stiker }, { quoted: m.raw });
          await sock.sendMessage(m.chat, { audio, mimetype: 'audio/ogg; codecs=opus', ptt: true }, { quoted: m.raw });
        } catch (_) {}
        return m.reply(`⚠️ Server menolak stiker bersuara (${String(hasil.alasan).slice(0, 70)}). Stiker & audio dikirim terpisah.`);
      },
    },

    /* ---------------------------------------------------------------- */
    {
      name: 'stikerai',
      category: 'beta',
      desc: '🤖 Stiker bertanda AI (isAiSticker) — dari gambar/stiker apa pun',
      usage: `${P()}stikerai [label] (balas gambar/stiker)`,
      alias: ['aisticker', 'stikeraimodel'],
      async run({ sock, m, arg }) {
        const buf = await ambilMedia(m);
        if (!buf) return m.reply(`🤖 Balas *gambar* atau *stiker* lalu ketik *${P()}stikerai [label]*.`);
        let stiker;
        try { stiker = /webp/i.test(String(m.quoted && m.quoted.mimetype || m.mimetype || '')) ? buf : await keStiker(buf); }
        catch (e) { return m.reply('Gagal membuat stiker: ' + String(e.message).slice(0, 60)); }
        const hasil = await beta.stikerAi(sock, m.chat, { stiker, label: arg || 'Stiker AI' });
        if (hasil.ok) return m.reply(`🤖 Stiker AI terkirim (label: *${(arg || 'Stiker AI').slice(0, 40)}*).`);
        try { await sock.sendMessage(m.chat, { sticker: stiker }, { quoted: m.raw }); } catch (_) {}
        return m.reply(`⚠️ Tanda AI ditolak server (${String(hasil.alasan).slice(0, 60)}). Stiker dikirim biasa.`);
      },
    },

    /* ---------------------------------------------------------------- */
    {
      name: 'sekaliteks',
      category: 'beta',
      desc: '👁️ Teks SEKALI LIHAT — hilang setelah dibuka penerima',
      usage: `${P()}sekaliteks <teks rahasia>`,
      alias: ['viewoncetext', 'tekssekali', 'sekali'],
      async run({ sock, m, arg }) {
        const teks = String(arg || '').trim();
        if (!teks) return m.reply(`👁️ Contoh: *${P()}sekaliteks 0812xxxx adalah nomor baruku*`);
        const hasil = await beta.teksSekali(sock, m.chat, teks);
        if (hasil.ok) return m.reply('👁️ Terkirim sebagai *teks sekali lihat*.');
        return m.reply(`⚠️ Gagal kirim teks sekali lihat: ${String(hasil.alasan).slice(0, 80)}`);
      },
    },

    /* ---------------------------------------------------------------- */
    {
      name: 'videoloop',
      category: 'beta',
      desc: '🔁 Video pendek diputar BERULANG (loop) tanpa suara',
      usage: `${P()}videoloop [caption] (balas video / GIF)`,
      alias: ['loop', 'videolooping', 'gifloop'],
      async run({ sock, m, arg }) {
        const buf = await ambilMedia(m);
        if (!buf) return m.reply(`🔁 Balas *video* atau *GIF* lalu ketik *${P()}videoloop [caption]*.`);
        const hasil = await beta.videoLoop(sock, m.chat, buf, { caption: arg || '' });
        if (hasil.ok) return m.reply('🔁 Video loop terkirim.');
        try { await sock.sendMessage(m.chat, { video: buf, caption: arg || '' }, { quoted: m.raw }); } catch (_) {}
        return m.reply(`⚠️ Loop ditolak (${String(hasil.alasan).slice(0, 60)}). Video dikirim biasa.`);
      },
    },

    /* ---------------------------------------------------------------- */
    {
      name: 'gambarberkas',
      category: 'beta',
      desc: '💎 Gambar KUALITAS ASLI (dokumen, tanpa kompresi WhatsApp)',
      usage: `${P()}gambarberkas (balas gambar)`,
      alias: ['kualitasasli', 'hq', 'gambarasli', 'nokompres'],
      async run({ sock, m }) {
        const buf = await ambilMedia(m);
        if (!buf) return m.reply(`💎 Balas *gambar* lalu ketik *${P()}gambarberkas* — dikirim utuh tanpa kompresi.`);
        const nama = `asli-${Date.now()}.jpg`;
        const hasil = await beta.gambarAsli(sock, m.chat, buf, { nama, caption: '💎 Kualitas asli — tanpa kompresi' });
        if (hasil.ok) return m.reply(`💎 Terkirim sebagai berkas (${Math.round(buf.length / 1024)} KB, utuh).`);
        return m.reply(`⚠️ Gagal: ${String(hasil.alasan).slice(0, 80)}`);
      },
    },

    /* ---------------------------------------------------------------- */
    {
      name: 'acara',
      category: 'beta',
      desc: '📅 Buat ACARA (masuk kalender WhatsApp) + pengingat',
      usage: `${P()}acara <nama> | <jam/HH:MM atau +90m> | <lokasi>`,
      alias: ['event', 'agenda', 'kalender'],
      async run({ sock, m, arg }) {
        const bagian = String(arg || '').split('|').map((x) => x.trim());
        const nama = bagian[0];
        if (!nama) {
          return m.reply(
            `📅 *BUAT ACARA* (fitur kalender WhatsApp)\n\n` +
            `*${P()}acara <nama> | <waktu> | <lokasi>*\n\n` +
            `Waktu bisa: *20:00* (jam hari ini/besok), *+90m* (90 menit lagi), ` +
            `*2026-12-31 20:00*.\n\nContoh:\n` +
            `• *${P()}acara Mabar ML | 20:00 | Grup Eyanvers*\n` +
            `• *${P()}acara Nonton bareng | +2j*`
          );
        }
        const mulai = keMilidetik(bagian[1]) || (Date.now() + 3600 * 1000);
        const selesai = mulai + 60 * 60 * 1000;
        const hasil = await beta.acara(sock, m.chat, {
          nama, deskripsi: `Dibuat lewat ${P()}acara oleh ${m.pushName || 'user'}`,
          mulai, selesai, ingatkanDetik: 600,
          lokasi: bagian[2] ? { nama: bagian[2], alamat: bagian[2] } : null,
        });
        if (hasil.ok) {
          return m.reply(
            `📅 *Acara dibuat!* Penerima bisa menekan *Tambahkan ke kalender*.\n\n` +
            `📌 ${nama}\n🕒 ${waktuID(mulai)}\n${bagian[2] ? `📍 ${bagian[2]}\n` : ''}` +
            `🔔 Pengingat 10 menit sebelum`
          );
        }
        return m.reply(`⚠️ Acara ditolak server: ${String(hasil.alasan).slice(0, 80)}`);
      },
    },

    /* ---------------------------------------------------------------- */
    {
      name: 'album',
      category: 'beta',
      desc: '🖼️ Kirim 2–10 foto/video sebagai ALBUM (satu bingkai)',
      usage: `${P()}album (balas beberapa foto?) — atau ${P()}album 3 (kirim 3 foto berikut)`,
      alias: ['albumwa', 'galeri'],
      async run({ sock, m, arg }) {
        /* cara mudah: ambil dari 3 stiker bawaan sebagai contoh? tidak — harus foto asli.
           Jadi: gunakan foto yang dibalas (1) + foto dari aset bot sebagai pelengkap. */
        const buf = await ambilMedia(m);
        const berkas = [];
        if (buf) berkas.push({ buffer: buf, jenis: 'image' });
        try {
          const kk = require('../lib/karakter-kategori');
          for (const cat of ['utama', 'game', 'anime', 'islami']) {
            if (berkas.length >= 3) break;
            const b = kk.ambil(cat);
            if (b) berkas.push({ buffer: b, jenis: 'image' });
          }
        } catch (_) {}
        if (berkas.length < 2) return m.reply(`🖼️ Balas *foto* lalu ketik *${P()}album* (album minimal 2 media).`);
        const hasil = await beta.album(sock, m.chat, berkas, { caption: String(arg || '🖼️ Album dari bot').slice(0, 200) });
        if (hasil.ok) return m.reply(`🖼️ Album terkirim (${hasil.jumlah} media).`);
        return m.reply(`⚠️ Album gagal: ${String(hasil.alasan).slice(0, 80)}`);
      },
    },

    /* ---------------------------------------------------------------- */
    {
      name: 'musik',
      category: 'beta',
      desc: '🎵 Kartu MUSIK WhatsApp + lirik (cari lagu otomatis)',
      usage: `${P()}musik <judul lagu>`,
      alias: ['musiccard', 'kartumusik'],
      async run({ sock, m, arg }) {
        const kueri = String(arg || '').trim();
        if (!kueri) return m.reply(`🎵 Contoh: *${P()}musik melukis senja*`);
        let lagu = null;
        try {
          const hasil = await require('../lib/audio-cari').cariAudio({ judul: kueri });
          lagu = hasil;
        } catch (_) {}
        let lirik = [];
        try {
          const l = await require('../lib/lirik').cari(kueri, (lagu && lagu.artis) || '');
          lirik = (l && l.baris) || [];
        } catch (_) {}
        const judul = (lagu && lagu.judul) || kueri;
        const artis = (lagu && lagu.artis) || '';
        const r = await beta.musik(sock, m.chat, {
          judul, artis,
          songUri: lagu && lagu.url, lyrics: lirik,
        });
        if (r.ok) return m.reply(`🎵 Kartu musik terkirim: *${judul}*${artis ? ' — ' + artis : ''} (${lirik.length} baris lirik).`);
        return m.reply(`⚠️ Kartu musik ditolak server: ${String(r.alasan).slice(0, 80)}`);
      },
    },
  ],
};
