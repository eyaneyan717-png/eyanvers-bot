'use strict';
/* ============================================================================
 * CARIFITUR — pencarian perintah di dalam bot
 *
 * Masalah nyata: bot ini punya ~3000 perintah. Tanpa pencarian, pengguna
 * (termasuk owner) tidak akan menemukan fitur yang sudah ada, lalu mengira
 * fiturnya tidak ada. Perintah ini mencari di nama, alias, deskripsi, dan
 * kategori, lengkap dengan cara pakainya.
 *
 *   .carifitur qr              cari kata "qr"
 *   .carifitur stiker 2        halaman 2
 *   .carifitur #grup           hanya kategori grup
 *   .carifitur ^suara          nama yang diawali "suara"
 * ========================================================================== */
const cfg = require('../config');
const P = () => (cfg.prefix && cfg.prefix[0]) || '.';
const PER_HALAMAN = 30;

function semuaPerintah(registry) {
  const peta = new Map();
  for (const c of registry.values()) {
    if (!c || !c.name) continue;
    if (!peta.has(c.name)) peta.set(c.name, c);
    for (const a of c.alias || []) if (!peta.has(a)) peta.set(a, c);
  }
  return [...new Map([...peta.values()].map(c => [c.name, c])).values()];
}

module.exports = {
  category: 'utama',
  commands: {
    carifitur: {
      name: 'carifitur',
      category: 'utama',
      desc: '🔍 Cari perintah di dalam bot (nama/alias/deskripsi/kategori)',
      usage: `${P()}carifitur <kata> [#kategori] [halaman]`,
      alias: ['caricmd', 'caricommand', 'cariperintah', 'findfitur'],
      async run({ sock, m, args, registry }) {
        const reg = registry || require('./index');
        const isi = (args || []).map(s => String(s));
        let kategori = null;
        let halaman = 1;
        const kata = [];
        for (const t of isi) {
          if (/^#\w+/.test(t)) { kategori = t.slice(1).toLowerCase(); continue; }
          if (/^\d+$/.test(t)) { halaman = parseInt(t, 10) || 1; continue; }
          kata.push(t);
        }
        const q = kata.join(' ').trim().toLowerCase();
        if (!q && !kategori) {
          return m.reply(
            `🔍 *CARI FITUR*\n${'─'.repeat(20)}\n\n` +
            `• *${P()}carifitur qr* — cari kata "qr"\n` +
            `• *${P()}carifitur stiker 2* — halaman 2\n` +
            `• *${P()}carifitur #grup* — semua perintah kategori grup\n` +
            `• *${P()}carifitur ^suara* — nama yang diawali "suara"\n\n` +
            `Total perintah terdaftar: *${[...reg.keys()].length}*`
          );
        }
        const daftar = semuaPerintah(reg).filter(c => {
          if (c.hidden) return false;
          if (kategori && String(c.category || '').toLowerCase() !== kategori) return false;
          if (!q) return true;
          const teks = [c.name, (c.alias || []).join(' '), c.desc || '', c.category || ''].join(' ').toLowerCase();
          if (q.startsWith('^')) return String(c.name).toLowerCase().startsWith(q.slice(1));
          return teks.includes(q);
        }).sort((a, b) => String(a.name).localeCompare(String(b.name)));

        if (!daftar.length) {
          return m.reply(`🔍 Tidak ada perintah yang cocok dengan *${q || '#' + kategori}*.\n\n` +
            `Coba kata lain, atau lihat kategori: *${P()}menu*\n` +
            `Perintah yang belum ada bisa dicek di *${P()}cekfitur*`);
        }
        const total = Math.ceil(daftar.length / PER_HALAMAN);
        if (halaman > total) halaman = total;
        const potong = daftar.slice((halaman - 1) * PER_HALAMAN, halaman * PER_HALAMAN);
        const baris = potong.map(c => {
          const cara = c.usage ? String(c.usage).replace(/^[.*_]+/, '') : P() + c.name;
          return `• *${cara}*${c.desc ? ' — ' + String(c.desc).replace(/\*/g, '').slice(0, 70) : ''}`;
        }).join('\n');

        /* DAFTAR KETUK: hasil apa pun dikirim sebagai daftar yang bisa diketuk
           (maks 10 baris/pesan → 9 hasil + 1 baris navigasi). */
        if (potong.length) {
          try {
            const waUI = require('../lib/wa-ui');
            const isiBaris = potong.slice(0, 9).map((c) => ({
              judul: `${P()}${String(c.name)}`.slice(0, 24),
              ket: String(c.desc || 'tanpa keterangan').replace(/\*/g, '').slice(0, 72),
              id: P() + c.name,
            }));
            if (halaman < total) {
              isiBaris.push({ judul: `➡️ Halaman ${halaman + 1}/${total}`, ket: `${daftar.length} hasil total`, id: `${P()}carifitur ${q || '#' + kategori} ${halaman + 1}` });
            } else if (potong.length > 9) {
              isiBaris.push({ judul: `📄 Sisa ${potong.length - 9} perintah`, ket: 'tampilkan sebagai teks', id: `${P()}carifitur ${q || '#' + kategori} ${halaman} teks` });
            }
            const terkirim = await waUI.daftar(sock, m.chat, {
              judul: `🔍 Hasil: ${q || '#' + kategori}`,
              teks: `${daftar.length} perintah cocok • halaman ${halaman}/${total} • ketuk untuk menjalankan`,
              tombolDaftar: 'Lihat hasil',
              bagian: [{ judul: 'Perintah', baris: isiBaris }],
              kaki: `${P()}carifitur <kata> — pencarian perintah`,
            }, { quoted: m.raw });
            if (terkirim && !/\bteks\b/.test(isiBaris[isiBaris.length - 1].id)) return true;
          } catch (_) { /* jatuh ke teks di bawah */ }
        }

        return m.reply(
          `🔍 *HASIL CARI${q ? ' "' + q + '"' : ''}${kategori ? ' #' + kategori : ''}*\n` +
          `${daftar.length} perintah • halaman ${halaman}/${total}\n${'─'.repeat(20)}\n` +
          baris +
          (halaman < total ? `\n\n➡️ Halaman berikutnya: *${P()}carifitur ${q}${kategori ? ' #' + kategori : ''} ${halaman + 1}*` : '')
        );
      }
    },

    fiturkategori: {
      name: 'fiturkategori',
      category: 'utama',
      desc: '📂 Daftar kategori + jumlah perintahnya',
      usage: `${P()}fiturkategori`,
      alias: ['kategori', 'kategorifitur'],
      async run({ sock, m, registry }) {
        const reg = registry || require('./index');
        const hitung = {};
        for (const c of semuaPerintah(reg)) {
          if (c.hidden) continue;
          const k = String(c.category || 'lain');
          hitung[k] = (hitung[k] || 0) + 1;
        }
        const urut = Object.entries(hitung).sort((a, b) => b[1] - a[1]);

        /* DAFTAR KETUK: kategori bisa langsung dipilih (maks 10 per pesan) */
        try {
          const waUI = require('../lib/wa-ui');
          const bagian = [];
          for (let i = 0; i < Math.min(urut.length, 9); i += 9) {
            bagian.push({
              judul: 'Kategori',
              baris: urut.slice(i, i + 9).map(([k, n]) => ({ judul: String(k).slice(0, 24), ket: `${n} fitur`, id: `${P()}menu ${k}` })),
            });
          }
          const terkirim = await waUI.daftar(sock, m.chat, {
            judul: `📂 Kategori (${urut.length})`,
            teks: 'Pilih kategori — langsung terbuka.',
            tombolDaftar: 'Pilih kategori',
            bagian,
            kaki: `${[...semuaPerintah(reg)].filter(c=>!c.hidden).length} fitur aktif`,
          }, { quoted: m.raw });
          if (terkirim) return true;
        } catch (_) {}

        return m.reply(
          `📂 *KATEGORI PERINTAH* (${urut.length})\n${'─'.repeat(22)}\n` +
          urut.map(([k, n], i) => `${i + 1}. ${k} — *${n}*`).join('\n') +
          `\n\nBuka: *${P()}menu <kategori>* • Cari: *${P()}carifitur <kata>*`
        );
      }
    },

    infofitur: {
      name: 'infofitur',
      category: 'utama',
      desc: '📖 Cara pakai satu perintah secara detail',
      usage: `${P()}infofitur <perintah>`,
      alias: ['carapakai', 'help2'],
      async run({ sock, m, args, registry }) {
        const reg = registry || require('./index');
        const nama = String((args || [])[0] || '').replace(/^[.*_]+/, '').toLowerCase();
        if (!nama) return m.reply(`📖 Pakai: *${P()}infofitur qr*`);
        const c = reg.get(nama);
        if (!c) {
          const mirip = semuaPerintah(reg).filter(x => String(x.name).includes(nama)).slice(0, 8);
          return m.reply(`📖 Perintah *${nama}* tidak ada.` +
            (mirip.length ? `\n\nMungkin maksudmu:\n` + mirip.map(x => '• ' + P() + x.name).join('\n') : `\n\nCari: *${P()}carifitur ${nama}*`));
        }
        /* tombol cepat: jalankan perintahnya atau cari yang mirip */
        try {
          const waUI = require('../lib/wa-ui');
          const terkirim = await waUI.tombol(sock, m.chat, {
            judul: `📖 ${c.name}`,
            teks: `${c.desc || ''}${c.usage ? `\n\nPakai: ${c.usage}` : ''}`,
            tombol: [
              { teks: 'Jalankan', id: `${P()}${c.name}` },
              { teks: 'Cari mirip', id: `${P()}carifitur ${c.name}` },
            ],
            kaki: `Kategori: ${c.category || '-'}`,
          }, { quoted: m.raw });
          if (terkirim) return true;
        } catch (_) {}

        return m.reply(
          `📖 *${P()}${c.name}*\n${'─'.repeat(22)}\n` +
          `Kategori : ${c.category || '-'}\n` +
          `Fungsi   : ${c.desc || '(tidak ada deskripsi)'}\n` +
          (c.usage ? `Pakai    : ${c.usage}\n` : '') +
          ((c.alias || []).length ? `Alias    : ${c.alias.map(a => P() + a).join(', ')}\n` : '') +
          (c.hidden ? `Catatan  : alias/nama tambahan\n` : '')
        );
      }
    }
  }
};
