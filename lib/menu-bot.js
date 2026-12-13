'use strict';
/* =====================================================================
 * MENU GAYA 4 BOT POPULER (Zhyusff / Mayzaaonex / ItsukaBot / RIXX)
 *
 * Perbedaan dengan gaya "ala Zireku" yang dipakai sebelumnya:
 *   Zireku   : kartu poster + POLL (kotak vote) sebagai navigasi
 *   4 bot    : gambar/video 16:9 + TEKS rapi berisi daftar kategori
 *              + TOMBOL QUICK-REPLY (bukan poll) untuk kategori populer
 *
 * Fungsi di file ini sengaja TIDAK memakai poll-tombol sama sekali.
 * Tombol yang dikirim bisa ditekan karena index.js sudah punya handler
 * tap (nativeFlow / buttonsResponse / listResponse).
 * ===================================================================== */

const MAX_TEKS = 3800;   // batas aman WhatsApp

const EMOJI_KAT = {
  utama: '🏠', ai: '🤖', game: '🎮', sticker: '🎨', downloader: '🌐',
  tools: '🛠️', grup: '👥', ekonomi: '💰', rpg: '⚔️', pokemon: '🔴',
  islami: '☪️', anime: '⛩️', fun: '🎉', user: '👤', toko: '🏪',
  owner: '👑', info: 'ℹ️', '🌟 Fitur Spesial': '🌟'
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
    `╭─〔 ${nama} 〕─⬣\n` +
    `│ 👑 Owner  : ${owner}\n` +
    `│ 📦 Fitur  : ${total}\n` +
    `│ 🗂️ Kategori: ${kategori.length}\n` +
    `│ ⏰ Waktu  : ${jam} WIB • ${hari}\n` +
    `╰────────────⬣\n\n` +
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
      `╭─〔 ${emoji} ${judul.toUpperCase()} 〕─⬣\n` +
      `│ 📄 Hal ${halaman}/${totalHalaman} • 📦 ${cmds.length} perintah\n` +
      `╰────────────⬣\n\n` +
      barisR + '\n\n' +
      `_Balas nomornya atau tap tombol._`;
    if (tR.length > 950) tR = tR.slice(0, 940) + '\n_…_';
    return tR;
  }
  const baris = cmds.map((c, i) => {
    const no = String((halaman - 1) * cmds.length + i + 1).padStart(2, ' ');
    const nm = `${prefix}${c.name}`;
    const desc = String(c.desc || '').replace(/\n/g, ' ').slice(0, 52);
    return `${no}. *${nm}*\n    ${desc}`;
  }).join('\n');
  let t =
    `╭─〔 ${emoji} ${judul.toUpperCase()} 〕─⬣\n` +
    `│ 📄 Halaman : ${halaman}/${totalHalaman}\n` +
    `│ 📦 Perintah: ${cmds.length}\n` +
    `╰────────────⬣\n\n` +
    `${baris}\n\n` +
    `_Balas nomornya, atau tap tombol di bawah_`;
  if (t.length > MAX_TEKS) t = t.slice(0, MAX_TEKS) + '\n\n_…dipotong, lihat sisanya di halaman berikutnya_';
  return t;
}

/** Tombol quick-reply (maks 3 — batas WhatsApp) */
function tombolKategori(daftar, prefix) {
  return daftar.slice(0, 3).map(k => ({
    id: `${prefix}menu ${k.cat}`,
    text: `${EMOJI_KAT[k.cat] || '📁'} ${String(k.judul).slice(0, 16)}`
  }));
}

module.exports = { teksMenuUtama, teksKategori, tombolKategori, barisKategori, EMOJI_KAT };
