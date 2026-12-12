'use strict';
/**
 * ISI ZIREKU — BAGIAN 7 (REQ-83)
 * TEMUAN AUDIT: lib/teks-grafis.js sudah punya 14 varian brat + 16 gaya teks +
 * 30 efek gambar, TAPI hanya `.bratlist` yang bisa dipakai user. Modul ini
 * membuka SEMUA varian itu jadi perintah nyata (bukan daftar teks kosong).
 */
const cfg = require('../config');
const P = cfg.prefix[0];
const tg = require('../lib/teks-grafis');

const ALIAS_NAMA = {
  // nama katalog Zireku -> kunci varian di lib/teks-grafis
  brathitam: 'bratblack', bratputih: 'bratwhite', bratkunyit: 'brat2',
  bratcherry: 'brat3', bratcoklat: 'bratv4', bratvintage: 'bratvermail',
  bratemoji: 'bratgojo', bratgif: 'brat2'
};

function ambilTeks(m, args) {
  const t = String(m.arg || (args || []).join(' ') || '').trim();
  return t;
}

const cmd = {};

/* ============ SEMUA VARIAN BRAT (stiker teks) ============ */
for (const [kunci, gaya] of Object.entries(tg.BRAT_VARIAN || {})) {
  const nama = kunci;
  cmd[nama] = {
    name: nama,
    desc: 'Stiker teks brat varian ' + nama,
    usage: P + nama + ' <teks>',
    category: 'sticker',
    async run({ sock, m, args }) {
      const teks = ambilTeks(m, args);
      if (!teks) return m.reply('🖤 Contoh: *' + P + nama + ' halo dunia*');
      try { await m.react('🖤'); } catch (_) {}
      try {
        const png = await tg.brat(teks.slice(0, 200), gaya);
        // lib/teks-grafis mengembalikan PNG (tampil persis desain brat)
        await sock.sendMessage(m.chat, { image: png, caption: '🖤 ' + nama }, { quoted: m.raw });
        await m.react('✅');
      } catch (e) {
        return m.reply('⚠️ Gagal membuat brat: ' + String(e.message).slice(0, 70));
      }
    }
  };
}

/* alias nama katalog -> pakai implementasi varian yang ada */
for (const [aliasNama, kunciAsli] of Object.entries(ALIAS_NAMA)) {
  if (cmd[aliasNama]) continue;
  const dasar = cmd[kunciAsli];
  if (!dasar) continue;
  cmd[aliasNama] = Object.assign({}, dasar, { name: aliasNama, desc: 'Stiker teks brat varian ' + aliasNama });
}

/* ============ SEMUA GAYA TEKS GRAFIS ============ */
for (const kunci of Object.keys(tg.GAYA_TEKS || {})) {
  const nama = kunci + 'text';
  cmd[nama] = {
    name: nama,
    desc: 'Teks grafis gaya ' + kunci,
    usage: P + nama + ' <teks>',
    category: 'sticker',
    async run({ sock, m, args }) {
      const teks = ambilTeks(m, args);
      if (!teks) return m.reply('✨ Contoh: *' + P + nama + ' halo dunia*');
      try {
        const png = await tg.teksGrafis(teks.slice(0, 120), kunci);
        await sock.sendMessage(m.chat, { image: png, caption: '✨ ' + kunci.toUpperCase() }, { quoted: m.raw });
      } catch (e) {
        return m.reply('⚠️ Gagal membuat teks: ' + String(e.message).slice(0, 70));
      }
    }
  };
}

/* ============ SEMUA EFEK GAMBAR (imagemagick-style args) ============ */
/* efek di lib memakai argumen ImageMagick; di sini diterjemahkan ke sharp */
const EFEK_SHARP = {
  alien: (s) => s.modulate({ hue: 250, saturation: 1.8 }),
  blackpen: (s) => s.greyscale().linear(2.2, -120),
  blisa: (s) => s.blur(1.2).modulate({ saturation: 1.4 }),
  bmilk: (s) => s.modulate({ brightness: 1.35, saturation: 0.5 }),
  bmolly: (s) => s.tint({ r: 255, g: 200, b: 230 }),
  brick: (s) => s.convolve({ width: 3, height: 3, kernel: [-1, -1, -1, -1, 9, -1, -1, -1, -1] }),
  bunny: (s) => s.modulate({ saturation: 0.8, brightness: 1.15 }).tint({ r: 255, g: 220, b: 240 }),
  caricature: (s) => s.sharpen({ sigma: 4 }).modulate({ saturation: 2 }),
  clown: (s) => s.modulate({ hue: 40, saturation: 2.4 }),
  dupl: (s) => s.modulate({ brightness: 0.9 }).linear(1.4, -30),
  eva: (s) => s.tint({ r: 180, g: 90, b: 255 }),
  fireline: (s) => s.modulate({ saturation: 2, hue: 15 }).linear(1.3, -20),
  gtas: (s) => s.modulate({ saturation: 1.5, brightness: 0.95 }).blur(0.5),
  hell: (s) => s.tint({ r: 200, g: 40, b: 20 }).modulate({ saturation: 2 }),
  ink: (s) => s.greyscale().convolve({ width: 3, height: 3, kernel: [0, -1, 0, -1, 5, -1, 0, -1, 0] }),
  latte: (s) => s.tint({ r: 200, g: 160, b: 120 }),
  letter: (s) => s.greyscale().linear(1.6, -60),
  messi: (s) => s.tint({ r: 120, g: 160, b: 255 }),
  pencan: (s) => s.greyscale().sharpen({ sigma: 3 }).linear(1.4, -40),
  pencil: (s) => s.greyscale().convolve({ width: 3, height: 3, kernel: [0, 1, 0, 1, -4, 1, 0, 1, 0] }).negate({ alpha: false }),
  puzzle: (s) => s.linear(3, -180),
  ronaldo: (s) => s.tint({ r: 40, g: 200, b: 120 }),
  roses: (s) => s.tint({ r: 255, g: 120, b: 160 }),
  scrable: (s) => s.greyscale().modulate({ brightness: 1.1 }).linear(2, -120),
  sketch: (s) => s.greyscale().convolve({ width: 3, height: 3, kernel: [1, 1, 1, 1, -7, 1, 1, 1, 1] }).negate({ alpha: false }),
  solorize: (s) => s.modulate({ brightness: 1.1 }).linear(1.5, -70),
  splash: (s) => s.modulate({ saturation: 1.8 }).blur(1),
  staco: (s) => s.modulate({ saturation: 2.2 }).posterize(4),
  warhol: (s) => s.modulate({ saturation: 2.6, hue: 90 }).linear(2.4, -140)
};

for (const kunci of Object.keys(tg.EFEK_GAMBAR || {})) {
  const nama = 'fx' + kunci;
  const fn = EFEK_SHARP[kunci];
  cmd[nama] = {
    name: nama,
    desc: 'Efek foto ' + kunci,
    usage: P + nama + ' (reply foto)',
    category: 'tools',
    async run({ sock, m, args }) {
      const sharp = (() => { try { return require('sharp'); } catch (_) { return null; } })();
      if (!sharp) return m.reply('⚠️ sharp tidak tersedia.');
      const media = m.quoted || m;
      if (!/image|sticker/i.test(String(media.type || ''))) return m.reply('🖼️ Reply foto dulu dengan *' + P + nama + '*');
      try {
        const buf = m.quoted ? await m.quoted.download() : await m.download();
        const hasil = await (fn ? fn(sharp(buf).rotate()) : sharp(buf)).png().toBuffer();
        await sock.sendMessage(m.chat, { image: hasil, caption: '🎨 efek ' + kunci }, { quoted: m.raw });
      } catch (e) {
        return m.reply('⚠️ Gagal: ' + String(e.message).slice(0, 70));
      }
    }
  };
}

/* ============ DAFTAR LENGKAP (diperbarui) ============ */
cmd.bratlist = {
  name: 'bratlist', desc: 'Daftar semua varian brat & efek foto', usage: P + 'bratlist', category: 'sticker',
  async run({ m }) {
    const b = Object.keys(tg.BRAT_VARIAN || {}).map(x => '• ' + P + x).join('\n');
    const t = Object.keys(tg.GAYA_TEKS || {}).map(x => '• ' + P + x + 'text').join('\n');
    const e = Object.keys(tg.EFEK_GAMBAR || {}).map(x => P + 'fx' + x).join(' ');
    return m.reply('🖌️ *BRAT* (' + Object.keys(tg.BRAT_VARIAN || {}).length + ')\n' + b +
      '\n\n✨ *TEKS GRAFIS* (' + Object.keys(tg.GAYA_TEKS || {}).length + ')\n' + t +
      '\n\n🎨 *EFEK FOTO* (' + Object.keys(tg.EFEK_GAMBAR || {}).length + ') — reply foto\n' + e);
  }
};

module.exports = { category: 'sticker', commands: cmd };
