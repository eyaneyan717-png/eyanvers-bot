'use strict';
/* ============================================================================
 * CEKFITUR — laporan cakupan fitur bot ini terhadap katalog Zireku
 *
 * Sumber pembanding: data/katalog-zireku.json — daftar perintah yang dibaca
 * langsung dari halaman panduan publik Zireku (28 kategori, 1342 perintah).
 * Dipakai supaya jawaban "fitur mana yang belum ada" bisa DIPERIKSA, bukan
 * dikira-kira.
 *
 *   .cekfitur              ringkasan persen per kategori
 *   .cekfitur <kategori>   daftar nama yang belum ada di kategori itu
 *   .cekfitur semua        semua nama yang belum ada (dipotong rapi)
 * ========================================================================== */
const fs = require('fs');
const path = require('path');
const cfg = require('../config');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';

const BERKAS = path.join(__dirname, '..', 'data', 'katalog-zireku.json');
const BERKAS_LAIN = path.join(__dirname, '..', 'data', 'katalog-bot-lain.json');
const BERKAS_PLUGIN = path.join(__dirname, '..', 'data', 'katalog-plugin.json');

/** katalog dari README ~400 bot WhatsApp di GitHub (nama unik + sumbernya) */
function muatKatalogLain(berkas = BERKAS_LAIN) {
  try {
    const isi = JSON.parse(fs.readFileSync(berkas, 'utf8'));
    const union = new Set();
    let sumber = 0;
    for (const v of Object.values(isi || {})) {
      if (Array.isArray(v) && v.length) { sumber++; v.forEach(n => union.add(String(n).toLowerCase())); }
    }
    return { union: [...union], sumber };
  } catch (_) { return { union: [], sumber: 0 }; }
}

function muatKatalog() {
  try {
    const isi = JSON.parse(fs.readFileSync(BERKAS, 'utf8'));
    return Array.isArray(isi) ? isi.filter(k => k && k.cmd && k.jumlah > 2) : [];
  } catch (_) { return []; }
}

/* nama perintah yang dikenali bot (registry + alias) */
function punyaBot(registry) {
  const set = new Set();
  if (registry && typeof registry.keys === 'function') {
    for (const k of registry.keys()) set.add(String(k).toLowerCase());
  }
  return set;
}

function hitung(registry) {
  const katalog = muatKatalog();
  const punya = punyaBot(registry);
  if (!katalog.length || !punya.size) return null;
  const per = katalog.map(k => {
    const nama = k.cmd.map(c => String(c).toLowerCase());
    const ada = nama.filter(n => punya.has(n));
    const kurang = k.cmd.filter(n => !punya.has(n.toLowerCase()));
    return { kategori: k.kategori, total: nama.length, ada: ada.length, kurang };
  });
  const total = per.reduce((a, b) => a + b.total, 0);
  const ada = per.reduce((a, b) => a + b.ada, 0);
  return { per, total, ada, persen: total ? (ada / total) * 100 : 0, jmlKurang: total - ada };
}

module.exports = {
  category: 'info',
  commands: {
    cekfitur: {
      name: 'cekfitur',
      category: 'info',
      desc: '📊 Cek cakupan fitur bot vs katalog Zireku (per kategori)',
      usage: `${P()}cekfitur [kategori|semua]`,
      alias: ['cakupanfitur', 'bandingkanfitur', 'gapfitur'],
      async run({ m, args, registry }) {
        const reg = registry || require('./index');
        const h = hitung(reg);
        if (!h) {
          return m.reply(
            `📊 *CEK FITUR*\n\nData katalog tidak terbaca (data/katalog-zireku.json hilang).\n` +
            `Bot ini tetap punya *${reg && reg.size ? reg.size : '?'}* perintah terdaftar.`
          );
        }
        const sub = String((args || [])[0] || '').toLowerCase();

        /* ---- detail satu kategori ---- */
        if (sub && sub !== 'semua') {
          const cari = h.per.find(p => String(p.kategori).toLowerCase().replace(/[^a-z0-9]/g, '').includes(sub.replace(/[^a-z0-9]/g, '')));
          if (!cari) {
            return m.reply(
              `📊 Kategori *${sub}* tidak ada.\n\nPilihan:\n` +
              h.per.map(p => `• ${p.kategori} (${p.ada}/${p.total})`).join('\n')
            );
          }
          if (!cari.kurang.length) return m.reply(`✅ *${cari.kategori}* sudah 100% (${cari.total} perintah).`);
          const tampil = cari.kurang.slice(0, 80).map(n => `• ${P()}${n}`).join('\n');
          return m.reply(
            `📊 *${String(cari.kategori).toUpperCase()}* — ${cari.ada}/${cari.total} ` +
            `(${Math.round((cari.ada / cari.total) * 100)}%)\n${'─'.repeat(22)}\n` +
            `Belum ada (${cari.kurang.length}):\n${tampil}` +
            (cari.kurang.length > 80 ? `\n…dan ${cari.kurang.length - 80} lagi.` : '') +
            `\n\n_Lihat alasan di LAPORAN-ZIREKU-3.md_`
          );
        }

        /* ---- semua nama yang belum ada ---- */
        if (sub === 'semua') {
          const semua = h.per.flatMap(p => p.kurang);
          const potong = semua.slice(0, 120);
          return m.reply(
            `📊 *SEMUA NAMA YANG BELUM ADA* (${semua.length})\n${'─'.repeat(22)}\n` +
            potong.map(n => `• ${P()}${n}`).join(' ') +
            (semua.length > 120 ? `\n\n…dan ${semua.length - 120} nama lain. Pakai *${P()}cekfitur <kategori>* untuk rincian.` : '')
          );
        }

        /* ---- ringkasan ---- */
        const lain = muatKatalogLain();
        const plugin = muatKatalogLain(BERKAS_PLUGIN);
        const kurangPlugin = plugin.union.filter(n => !punyaBot(reg).has(n));
        const kurangLain = lain.union.filter(n => !punyaBot(reg).has(n));
        const urut = [...h.per].sort((a, b) => (a.ada / a.total) - (b.ada / b.total));
        const baris = urut.map(p => {
          const persen = Math.round((p.ada / p.total) * 100);
          const kotak = '█'.repeat(Math.round(persen / 10)).padEnd(10, '░');
          return `${kotak} ${String(persen).padStart(3)}% ${p.kategori} (${p.ada}/${p.total})`;
        }).join('\n');
        return m.reply(
          `📊 *CAKUPAN FITUR vs KATALOG ZIREKU*\n${'─'.repeat(24)}\n` +
          `${h.ada}/${h.total} nama perintah dikenali = *${h.persen.toFixed(1)}%*\n` +
          `Perintah bot ini: *${reg.size}* (lebih banyak dari katalog)\n\n` +
          `${baris}\n\n` +
          (lain.union.length ? `*Pembanding kedua (bot GitHub)*\n` +
            `README ${lain.sumber} repo → ${lain.union.length} nama unik, ` +
            `belum ada *${kurangLain.length}* ` +
            `(${(((lain.union.length - kurangLain.length) / lain.union.length) * 100).toFixed(1)}% dikenali)\n\n` : '') +
          (plugin.union.length ? `*Pembanding ketiga (folder plugin)*\n` +
            `${plugin.sumber} repo → ${plugin.union.length} nama unik, ` +
            `belum ada *${kurangPlugin.length}* ` +
            `(${(((plugin.union.length - kurangPlugin.length) / plugin.union.length) * 100).toFixed(1)}% dikenali)\n\n` : '') +
          `Rincian yang belum ada:\n• *${P()}cekfitur <kategori>*\n• *${P()}cekfitur semua*\n\n` +
          `_Sumber pembanding: panduan Zireku, README bot GitHub, dan nama berkas plugin bot lain._`
        );
      }
    }
  }
};
