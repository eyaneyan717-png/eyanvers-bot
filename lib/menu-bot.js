'use strict';
/* =====================================================================
 * MENU GAYA 4 BOT POPULER (Zhyusff / Mayzaaonex / ItsukaBot / RIXX)
 *
 * Perbedaan dengan gaya "ala Zireku" yang dipakai sebelumnya:
 *   Zireku   : kartu poster + POLL (kotak vote) sebagai navigasi
 *   4 bot    : gambar/video 16:9 + TEKS rapi berisi daftar kategori
 *              + TOMBOL QUICK-REPLY (bukan poll) untuk kategori populer
 *
 * Fungsi di file ini sengaja TIDAK memakai poll sama sekali (hanya tombol).
 * Tombol yang dikirim bisa ditekan karena index.js sudah punya handler
 * tap (nativeFlow / buttonsResponse / listResponse).
 * ===================================================================== */

const MAX_TEKS = 3800;   // batas aman WhatsApp

const EMOJI_KAT = {
  utama: '🏠', ai: '🤖', game: '🎮', sticker: '🎨', downloader: '🌐',
  tools: '🛠️', grup: '👥', ekonomi: '💰', rpg: '⚔️', pokemon: '🔴',
  islami: '☪️', anime: '⛩️', fun: '🎉', user: '👤', toko: '🏪',
  owner: '👑', info: 'ℹ️', '🌟 Fitur Spesial': '🌟',
  cek: '🔎', suara: '🎙️', primbon: '🔮', beta: '🧪', interaktif: '🧩',
};

/** Baris kategori: "1. 🏠 MENU UTAMA — 38" */
function barisKategori(daftar) {
  return daftar.map((k, i) =>
    `${String(i + 1).padStart(2, ' ')}. ${EMOJI_KAT[k.cat] || '📁'} ${k.judul}${k.jumlah != null ? ' — ' + k.jumlah : ''}`
  ).join('\n');
}

/** Teks menu utamanya — gaya 4 bot: rapi, banyak informasi, tanpa tabel aneh */
function teksMenuUtama({ nama, owner, prefix, total, kategori, contoh, jam, hari }) {
  const head =
    `🌸 *${nama}*\n` +
    `👑 Owner    : ${owner}\n` +
    `📦 Fitur    : ${total}\n` +
    `🗂️ Kategori : ${kategori.length}\n` +
    `⏰ Waktu    : ${jam} WIB • ${hari}\n\n` +
    `📂 *DAFTAR KATEGORI*\n` +
    `${barisKategori(kategori)}\n\n` +
    `📌 *CARA BUKA*\n` +
    `• Tap tombol di bawah\n` +
    `• Balas nomornya (1–${kategori.length})\n` +
    `• Atau ketik ${prefix}menu <nama kategori>\n\n` +
    `🔥 *CONTOH POPULER*\n${contoh.join('\n')}\n\n` +
    `_Semua perintah: ${prefix}menulist_`;

  if (head.length <= MAX_TEKS) return head;
  // kalau kepanjangan: ringkas daftar kategori jadi 2 kolom
  const duaKol = [];
  for (let i = 0; i < kategori.length; i += 2) {
    const a = kategori[i], b = kategori[i + 1];
    const sA = `${i + 1}. ${EMOJI_KAT[a.cat] || '📁'} ${a.judul.slice(0, 16)}`;
    const sB = b ? `${i + 2}. ${EMOJI_KAT[b.cat] || '📁'} ${b.judul.slice(0, 16)}` : '';
    duaKol.push(sA.padEnd(24, ' ') + sB);
  }
  return head.slice(0, head.indexOf('📌')) + duaKol.join('\n') + '\n\n' +
    `_Tap tombol • balas nomor • ${prefix}menulist_`;
}

/** Teks satu kategori (gaya 4 bot: daftar perintah bernomor, banyak sekaligus) */
function teksKategori({ judul, emoji, prefix, cmds, halaman = 1, totalHalaman = 1, ringkas = false }) {
  if (ringkas) {
    /* Mode RINGKAS: satu baris per perintah -> muat sebagai caption gambar
       (WA memotong caption > ~1000 karakter, jadi jangan 2 baris). */
    const barisR = cmds.map((c, i) => {
      const no = String((halaman - 1) * cmds.length + i + 1).padStart(2, ' ');
      const desc = String(c.desc || '').replace(/\n/g, ' ').slice(0, 30);
      return `${no}. *${prefix}${c.name}*${desc ? ' — ' + desc : ''}`;
    }).join('\n');
    let tR =
      `${emoji} *${judul.toUpperCase()}*\n` +
      `📄 Hal ${halaman}/${totalHalaman} • 📦 ${cmds.length} perintah\n\n` +
      barisR + '\n\n' +
      `_Balas nomornya atau tap tombol._`;
    /* BUG YANG DIPERBAIKI: pemotongan dilakukan di sini SEBELUM pemanggil
       menambahkan baris navigasi, sehingga navigasi halaman ikut terpotong
       (teks sudah mentok "_…_"). Karena itu halaman 2+ tidak bisa dibuka sama
       sekali di perangkat yang tombol nativeFlow-nya tidak tampil.
       Sekarang disisakan ruang ~180 karakter untuk baris navigasi. */
    const CADANGAN_NAV = 180;
    const BATAS_ISI = 950 - CADANGAN_NAV;
    if (tR.length > BATAS_ISI) {
      /* potong PER BARIS, jangan di tengah kata (dulu hasilnya "16. *." ) */
      const kepala = tR.slice(0, tR.indexOf('\n\n'));       // judul + info halaman
      const ekor = '\n\n_Balas nomornya atau tap tombol._';
      const isi = tR.slice(tR.indexOf('\n\n') + 2, tR.lastIndexOf('\n\n'));
      const barisArr = isi.split('\n');
      const muat = [];
      let panjang = kepala.length + ekor.length;
      for (const b of barisArr) {
        if (panjang + b.length + 1 > BATAS_ISI) break;
        muat.push(b); panjang += b.length + 1;
      }
      const sisa = barisArr.length - muat.length;
      tR = kepala + '\n\n' + muat.join('\n') +
        (sisa > 0 ? `\n_…+${sisa} lagi di halaman berikutnya_` : '') + ekor;
    }
    return tR;
  }
  const baris = cmds.map((c, i) => {
    const no = String((halaman - 1) * cmds.length + i + 1).padStart(2, ' ');
    const nm = `${prefix}${c.name}`;
    const desc = String(c.desc || '').replace(/\n/g, ' ').slice(0, 52);
    return `${no}. *${nm}*\n    ${desc}`;
  }).join('\n');
  let t =
    `${emoji} *${judul.toUpperCase()}*\n` +
    `📄 Halaman  : ${halaman}/${totalHalaman}\n` +
    `📦 Perintah : ${cmds.length}\n\n` +
    `${baris}\n\n` +
    `_Balas nomornya, atau tap tombol di bawah_`;
  // sisakan ruang untuk baris navigasi halaman (ditambahkan pemanggil)
  if (t.length > MAX_TEKS - 180) t = t.slice(0, MAX_TEKS - 190) + '\n\n_…_';
  return t;
}

/** Tombol quick-reply (maks 3 — batas WhatsApp) */
/* id kategori TIDAK BOLEH mengandung spasi/emoji: parser tombol memecah id
   per spasi, jadi ".menu 🌟 Fitur Spesial" berubah jadi args[0]="🌟" dan
   bot membalas "Kategori 🌟 belum ada". Kategori spesial memakai slug
   "spesial" (dikenali .menu lewat KATA_ALIAS). */
const SLUG_KAT = { '🌟 Fitur Spesial': 'spesial' };
function tombolKategori(daftar, prefix) {
  return daftar.slice(0, 3).map(k => ({
    id: `${prefix}menu ${SLUG_KAT[k.cat] || k.cat}`,
    text: `${EMOJI_KAT[k.cat] || '📁'} ${String(k.judul).slice(0, 16)}`
  }));
}

module.exports = { teksMenuUtama, teksKategori, tombolKategori, barisKategori, EMOJI_KAT };
