'use strict';
/* ================= REGISTRY PERINTAH ================= */
const modules = [
  require('./menu'),
  require('./info2'),
  require('./ai'),
  require('./game'),
  require('./game2'),
  require('./game3'),
  require('./game4'),
  require('./sticker'),
  require('./maker'),
  require('./zireku1'),
  require('./zireku2'),
  require('./zireku3'),
  require('./zireku4'),
  require('./zireku5'),
  require('./zireku6'),
  require('./zireku7'),
  require('./zireku8'),
  require('./saluran'),
  require('./sticker2'),
  require('./downloader'),
  require('./group'),
  require('./economy'),
  require('./fun'),
  require('./fun2'),
  require('./niche'),
  require('./niche2'),
  require('./lengkapi'),
  require('./game5'),
  require('./plus'),
  require('./niche4'),
  require('./plus2'),
  require('./game6'),
  require('./plus4'),
  require('./plus5'),
  require('./game7'),
  require('./plus7'),
  require('./moba'),
  require('./niche5'),
  require('./niche6'),
  require('./util'),
  require('./owner'),
  require('./kustomisasi'),
  require('./batch1'),
  require('./batch2'),
  require('./batch3'),
  require('./batch4'),
  require('./batch5'),
  require('./batch6'),
  require('./batch7'),
  require('./batch8'),
  require('./batch9'),
  require('./batch10'),
  require('./batch11'),
  require('./batch12'),
  require('./batch13'),
  require('./batch14'),
  require('./batch15'),
  require('./update')
];

const registry = new Map();

/* ============ PERBAIKAN AUDIT REQ-83 ============
 * Dulu: perintah bernama sama saling menimpa sesuai urutan require. Akibatnya
 * implementasi ringan/palsu dari katalog (mis. twstalk zireku3 yang cuma
 * mencetak URL tanpa data) menutupi implementasi lengkap (batch3 pakai API
 * asli + batas limit). Sekarang: bentrok nama -> pilih implementasi yang
 * lebih lengkap (source run terpanjang), lalu gabungkan alias keduanya.
 * Alias juga TIDAK boleh menimpa nama perintah asli.
 */
const duplikat = [];
function namaAsli() {
  const set = new Set();
  for (const mod of modules) {
    for (const group of [mod.commands || {}, mod.animeCommands || {}]) {
      for (const [key, cmd] of Object.entries(group)) {
        if (typeof cmd?.run !== 'function') continue;
        set.add(cmd.name || key);
      }
    }
  }
  return set;
}
const ASLI = namaAsli();

for (const mod of modules) {
  for (const group of [mod.commands || {}, mod.animeCommands || {}]) {
    for (const [key, cmd] of Object.entries(group)) {
      if (typeof cmd?.run !== 'function') continue;
      cmd.name = cmd.name || key;
      cmd.category = cmd.category || mod.category || 'lainnya';
      const lama = registry.get(cmd.name);
      if (lama && lama !== cmd) {
        // Skor: utamakan implementasi yang memakai panel interaktif (tombol hidup),
        // baru kemudian panjang kode sebagai penanda kelengkapan.
        const pakaiPanel = (c) => /sendInteractive|kirimTombol|kirimSebagaiPoll|panel\./.test(String(c.run)) ? 1 : 0;
        /* FIX REQ-85: salinan yang ditandai `hidden` (duplikat) tidak boleh
           mengalahkan implementasi nyata. Dulu skor hanya melihat panjang kode,
           sehingga duplikat bisa menang dan perintah asli jadi tak terpakai. */
        // hidden = salinan duplikat: skor -Infinity supaya TIDAK PERNAH menang
        const skor = (c) => c.hidden ? -Infinity : pakaiPanel(c) * 100000 + String(c.run).length;
        const pemenang = skor(cmd) > skor(lama) ? cmd : lama;
        const kalah = pemenang === cmd ? lama : cmd;
        // alias dari yang kalah tetap hidup, diarahkan ke pemenang
        const aliasGabung = [...new Set([...(pemenang.alias || []), ...(kalah.alias || [])])];
        pemenang.alias = aliasGabung;
        if (!pemenang.desc || pemenang.desc.length < (kalah.desc || '').length) {
          pemenang.desc = pemenang.desc || kalah.desc;
        }
        duplikat.push({ nama: cmd.name, dipakai: pemenang === cmd ? 'baru' : 'lama', aliasGabung });
        registry.set(cmd.name, pemenang);
      } else {
        registry.set(cmd.name, cmd);
      }
    }
  }
}

// ALIAS didaftarkan setelah semua nama asli -> alias tak bisa membajak nama asli
for (const mod of modules) {
  for (const group of [mod.commands || {}, mod.animeCommands || {}]) {
    for (const [key, cmd] of Object.entries(group)) {
      if (typeof cmd?.run !== 'function') continue;
      const induk = registry.get(cmd.name || key) || cmd;
      for (const a of induk.alias || []) if (!ASLI.has(a)) registry.set(a, induk);
    }
  }
}

registry.duplikat = duplikat;
module.exports = registry;
