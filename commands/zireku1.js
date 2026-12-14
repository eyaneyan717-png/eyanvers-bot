'use strict';
/**
 * ISI ZIREKU — BAGIAN 1: Brat (21) · Teks Grafis (17) · Efek Gambar (31) · Filter Teks (7)
 * Semua menghasilkan gambar sungguhan, dibuat lokal (sharp + ImageMagick).
 */
const cfg = require('../config');
const tg = require('../lib/teks-grafis');
const tools = require('../lib/tools');

const P = cfg.prefix[0];

/* ---------- util ---------- */
async function ambilFoto(m) {
  const target = m.quoted || m;
  const type = m.quoted ? m.quoted.type : m.type;
  if (!/image|sticker/i.test(String(type))) return null;
  const buf = m.quoted ? await m.quoted.download() : await m.download();
  return { buf, type: String(type), asSticker: /sticker/i.test(String(type)) };
}

async function kirimGambar(sock, m, buf, caption) {
  try {
    await sock.sendMessage(m.chat, { image: buf, caption }, { quoted: m.raw });
    return true;
  } catch (e) {
    console.warn('[ZR1] gambar gagal:', e.message.slice(0, 50));
    return false;
  }
}

async function kirimStiker(sock, m, buf) {
  try {
    const webp = await tools.imageToSticker(buf);
    await sock.sendMessage(m.chat, { sticker: webp }, { quoted: m.raw });
    return true;
  } catch (e) {
    console.warn('[ZR1] stiker gagal:', e.message.slice(0, 50));
    return kirimGambar(sock, m, buf, 'hasil');
  }
}

const teksAtau = (m, args, contoh) => (args || []).join(' ').trim() || (m.quoted && m.quoted.text) || '';

/* =====================================================================
 * BRAT 21 VARIAN (stiker, seperti Zireku)
 * ===================================================================== */
const commands = {};

for (const [kunci, V] of Object.entries(tg.BRAT_VARIAN)) {
  commands[kunci] = {
    name: kunci,
    desc: `Stiker brat gaya *${kunci}* (${V.bg})`,
    usage: `${P}${kunci} <teks>`,
    category: 'sticker',
    async run({ sock, m, args }) {
      const teks = teksAtau(m, args);
      if (!teks) return m.reply(`Tulis teksnya:\n*${P}${kunci} halo ges*`);
      /* Peringatan jujur: bila server TIDAK punya font, stiker akan kosong
         tanpa huruf. Lebih baik memberi tahu daripada mengirim gambar rusak. */
      if (typeof tg.adaFont === 'function' && !tg.adaFont()) {
        return m.reply('⚠️ *STIKER TEKS TIDAK BISA DIBUAT*\n\nServer ini belum punya font terpasang, jadi huruf tidak bisa digambar.\n\nOwner: pasang font di server (dejavu_fonts + fontconfig) — lihat nixpacks.toml.');
      }
      await m.react('🖌️');
      try {
        const buf = await tg.brat(teks, kunci);
        await kirimStiker(sock, m, buf);
      } catch (e) { await m.reply('Gagal brat 😵 ' + e.message.slice(0, 60)); }
    }
  };
}

/* =====================================================================
 * ALIAS NAMA KATALOG ZIREKU -> varian brat yang ada (stiker)
 * Dibuat objek STATIS supaya tetap terdaftar walau varian dasarnya kalah
 * skor dari perintah lain di file berbeda (dulu alias ikut hilang).
 * ===================================================================== */
function stikerBratAlias(nama, kunci) {
  return {
    name: nama, desc: `Stiker brat gaya *${nama}*`, usage: `${P}${nama} <teks>`,
    category: 'sticker',
    async run({ sock, m, args }) {
      const teks = (args || []).join(' ').trim() || (m.quoted && m.quoted.text) || '';
      if (!teks) return m.reply(`Tulis teksnya:\n*${P}${nama} halo ges*`);
      await m.react('🖌️');
      try {
        const buf = await tg.brat(teks, kunci);
        await kirimStiker(sock, m, buf);
      } catch (e) { await m.reply('Gagal brat 😵 ' + e.message.slice(0, 60)); }
    }
  };
}
Object.assign(commands, {
  brathitam: stikerBratAlias('brathitam', 'bratblack'),
  bratputih: stikerBratAlias('bratputih', 'bratwhite'),
  /* FIX: dulu alias warna menunjuk varian HIJAU (brat2/brat3/bratv4) ->
     semua keluar ijo. Sekarang tiap alias = varian warnanya sendiri. */
  bratkunyit: stikerBratAlias('bratkunyit', 'bratkunyit'),
  bratcherry: stikerBratAlias('bratcherry', 'bratcherry'),
  bratcoklat: stikerBratAlias('bratcoklat', 'bratcoklat'),
  bratvintage: stikerBratAlias('bratvintage', 'bratvintage'),
  bratemoji: stikerBratAlias('bratemoji', 'bratgojo'),
  bratgif: stikerBratAlias('bratgif', 'brat2')
});

/* =====================================================================
 * TEKS GRAFIS 24 GAYA (gambar 720x480) — TUGAS 24: digambar ulang ala textpro
 * ===================================================================== */
for (const [gaya, G] of Object.entries(tg.GAYA_TEKS)) {
  /* FIX REQ-85: jalankanEfek zireku5 sudah memakai nama polos 'mirror' & 'glitch'
     untuk EFEK FOTO. Dulu nama polos di sini menang (teks grafis), sehingga
     efek cermin/glitch foto hilang dari menu. Sekarang teks grafisnya pakai
     akhiran 'text' untuk kedua nama itu. */
  const namaPerintah = (gaya === 'mirror' || gaya === 'glitch') ? gaya + 'text' : gaya;
  if (commands[namaPerintah]) continue; // jangan menimpa perintah lain
  commands[namaPerintah] = {
    name: namaPerintah,
    desc: `Teks grafis gaya *${gaya}*`,
    usage: `${P}${namaPerintah} <teks>`,
    category: 'sticker',
    async run({ sock, m, args }) {
      const teks = teksAtau(m, args);
      if (!teks) return m.reply(`Tulis teksnya:\n*${P}${gaya} EYANVERS*`);
      await m.react('✨');
      try {
        const buf = await tg.teksGrafis(teks, gaya);
        await kirimGambar(sock, m, buf, `✨ *${gaya.toUpperCase()}* — ${teks.slice(0, 40)}`);
      } catch (e) { await m.reply('Gagal teks grafis 😵 ' + e.message.slice(0, 60)); }
    }
  };
}

/* =====================================================================
 * EFEK GAMBAR 31 (bentuk keluaran mengikuti masukan: foto->foto, stiker->stiker)
 * ===================================================================== */
for (const efek of Object.keys(tg.EFEK_GAMBAR)) {
  commands[efek] = {
    name: efek,
    desc: `Efek foto *${efek}* (reply foto/stiker)`,
    usage: `${P}${efek} (reply foto)`,
    category: 'sticker',
    async run({ sock, m }) {
      const foto = await ambilFoto(m);
      if (!foto) return m.reply(`Reply foto lalu ketik *${P}${efek}*`);
      await m.react('🎨');
      try {
        const hasil = await tg.efekGambar(foto.buf, efek);
        if (foto.asSticker) await kirimStiker(sock, m, hasil);
        else await kirimGambar(sock, m, hasil, `🎨 Efek *${efek}*`);
      } catch (e) { await m.reply('Gagal efek 😵 ' + e.message.slice(0, 60)); }
    }
  };
}

/* =====================================================================
 * FILTER TEKS: flip·flop·halah·hilih·huluh·heleh·holoh
 * ===================================================================== */
const FILTER = {
  flip: 'Balik urutan huruf',
  flop: 'Balik total teks',
  halah: 'Semua vokal jadi A',
  hilih: 'Semua vokal jadi I',
  huluh: 'Semua vokal jadi U',
  heleh: 'Semua vokal jadi E',
  holoh: 'Semua vokal jadi O'
};
for (const [kunci, ket] of Object.entries(FILTER)) {
  commands[kunci] = {
    name: kunci,
    desc: `${ket} (filter teks)`,
    usage: `${P}${kunci} <teks>`,
    category: 'fun',
    async run({ sock, m, args }) {
      const teks = teksAtau(m, args);
      if (!teks) return m.reply(`Tulis teksnya:\n*${P}${kunci} halo ges*`);
      const hasil = tg.filterTeks(teks, kunci);
      await m.reply(`*${ket}*\n\n${hasil}`);
    }
  };
}

/* =====================================================================
 * DAFTAR SEMUA (agar mudah ditemukan)
 * ===================================================================== */
commands.bratlist = {
  name: 'bratlist', desc: 'Daftar semua varian brat & teks grafis', usage: `${P}bratlist`,
  category: 'sticker',
  async run({ sock, m }) {
    const b = Object.keys(tg.BRAT_VARIAN).map(x => '• ' + P + x).join('\n');
    const t = Object.keys(tg.GAYA_TEKS).map(x => '• ' + P + x).join('\n');
    const e = Object.keys(tg.EFEK_GAMBAR).map(x => '• ' + P + x).join(' ');
    await m.reply(
      `🖌️ *BRAT* (${Object.keys(tg.BRAT_VARIAN).length})\n${b}\n\n` +
      `✨ *TEKS GRAFIS* (${Object.keys(tg.GAYA_TEKS).length})\n${t}\n\n` +
      `🎨 *EFEK FOTO* (${Object.keys(tg.EFEK_GAMBAR).length}) — reply foto\n${e}`
    );
  }
};

module.exports = { category: 'sticker', commands };
