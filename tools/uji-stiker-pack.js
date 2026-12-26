'use strict';
/* ============================================================================
 * UJI PAKET STIKER — `.paketstiker` mengubah stiker simpanan jadi
 * stickerPackMessage asli (bisa ditambahkan ke keyboard WhatsApp).
 * Jalankan: node tools/uji-stiker-pack.js
 * ========================================================================== */
process.env.KAGE_SILENT = '1';
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');
const L = require('@whiskeysockets/baileys');
const cfg = require('../config');
const registry = require('../commands');

let lulus = 0; let gagal = 0;
const cek = (nama, ok, ket = '') => { ok ? lulus++ : gagal++; console.log(`${ok ? '✅' : '❌'} ${nama}${ket ? ' — ' + ket : ''}`); };

const NOMOR = '6289999@s.whatsapp.net';
const FOLDER = path.join(cfg.paths.root, 'data', 'stikerku', '6289999');

async function siapkan(jumlah) {
  fs.mkdirSync(FOLDER, { recursive: true });
  const daftar = [];
  for (let i = 1; i <= jumlah; i++) {
    const b = await sharp({ create: { width: 200, height: 200, channels: 4, background: { r: 30 * i, g: 120, b: 200, alpha: 1 } } }).webp().toBuffer();
    fs.writeFileSync(path.join(FOLDER, 'p' + i + '.webp'), b);
    daftar.push({ id: 'p' + i, nama: 'Stiker ' + i });
  }
  fs.writeFileSync(path.join(FOLDER, 'index.json'), JSON.stringify(daftar));
}

async function jalankan(arg) {
  const kirim = []; const keluar = [];
  const sock = { user: { id: '2@s.whatsapp.net' }, async sendMessage(jid, isi) { kirim.push(isi); return { key: { id: 'k' } }; } };
  const m = {
    chat: '1@s.whatsapp.net', sender: NOMOR, pushName: 'Uji', raw: { key: { id: 'x' } },
    args: String(arg || '').split(' ').filter(Boolean), arg: arg || '',
    reply: async (t) => { keluar.push(String(t)); return { key: { id: 'r' } }; }, react: async () => {},
  };
  await registry.get('paketstiker').run({ sock, m, args: m.args, arg: m.arg, cfg });
  return { kirim, keluar };
}

(async () => {
  await siapkan(3);
  const { kirim, keluar } = await jalankan('Paket Uji');

  const isi = kirim[0] || {};
  cek('paketstiker mengirim kunci `stickers`', Array.isArray(isi.stickers) && isi.stickers.length === 3,
    `${(isi.stickers || []).length} stiker`);
  cek('paket punya cover', Buffer.isBuffer(isi.cover) && isi.cover.length > 100, `${Math.round((isi.cover || Buffer.alloc(0)).length / 1024)} KB`);

  const p = await L.generateWAMessage('1@s.whatsapp.net', isi, {
    userJid: '2@s.whatsapp.net',
    upload: async () => ({ mediaUrl: 'https://mmg.whatsapp.net/x', directPath: '/x' }),
  });
  const sp = L.normalizeMessageContent(p.message).stickerPackMessage;
  cek('library membangun stickerPackMessage', !!sp && sp.stickers.length === 3, sp ? `${sp.stickers.length} stiker · ${sp.name}` : '-');
  cek('paket punya tray icon (cover)', !!sp?.trayIconFileName, sp?.trayIconFileName ? 'ada' : '-');
  cek('balasan menyebut jumlah stiker', /3 stiker/.test(keluar.join('\n')), (keluar[0] || '').split('\n')[0].slice(0, 48));

  fs.rmSync(FOLDER, { recursive: true, force: true });
  console.log(`\n${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal ? 1 : 0);
})();
