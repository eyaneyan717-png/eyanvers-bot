'use strict';
/* ============================================================================
 * ISI MENU — merapikan APA YANG TAMPIL di menu (keluhan pemilik 2026-12-26:
 * "fitur menu banyak yang nggak sesuai referensi").
 *
 * Yang ditemukan saat audit:
 *   1. Kategori `game` berisi 150 entri, 36 di antaranya cuma varian
 *      `*skip` / `*clue` sehingga menu game penuh kata "skip, skip, skip…".
 *   2. Beberapa perintah NON-game salah kategori sehingga muncul di daftar game:
 *      setprefix, blacklist, selfmode, publicmode, nsfw, antifoto, botstats,
 *      health, cleartmp, getfile, getplugins, creategroup, resetuser, chatpesan,
 *      absen, hadir, vote, join, bimg.
 *   3. Kategori `pencarian` cuma 1 entri (dailymotion) dan tidak punya judul di
 *      menu, padahal perintahnya lebih pas di `tools` / `islami` / `cek`.
 *
 * Perbaikan: varian helper disembunyikan dari menu (tetap bisa dipakai),
 * dan kategori dipindah ke tempat yang benar. Semua dilakukan di satu tempat
 * supaya tidak ada modul yang perlu diubah satu per satu.
 * ========================================================================== */

/* Perintah yang disembunyikan dari menu tapi TETAP bisa diketik. */
const SEMBUNYIKAN = [
  /* varian skip/clue: satu pintu cukup (.skip & .clue), sisanya tetap jalan */
  'bingoskip', 'bomskip', 'brainskip', 'brankasskip', 'cakskip', 'cryskip', 'fiboskip',
  'flagskip', 'flashskip', 'goaskip', 'hangskip', 'hrskip', 'jktskip', 'ketikskip',
  'kudaskip', 'letskip', 'ncskip', 'pgskip', 'picskip', 'quizskip', 'ridskip',
  'songskip', 'verbskip', 'wasip', 'waskip', 'whoskip', 'wordleskip', 'wordskip',
  'cakclue', 'flagclue', 'jktclue', 'picclue', 'quizclue', 'songclue', 'waclue',
  'wordclue', 'brainwhat',
];

/* Pindah kategori: nama → kategori yang benar. */
const PINDAH = {
  /* moderasi & sakelar grup */
  nsfw: 'grup', antifoto: 'grup', antisticker: 'grup', moderasiketat: 'grup',
  antitag: 'grup', autoreact: 'grup', autobio: 'grup',
  absen: 'grup', hadir: 'grup', vote: 'grup', join: 'grup',
  /* milik owner / alat bot */
  setprefix: 'owner', blacklist: 'owner', selfmode: 'owner', publicmode: 'owner',
  resetuser: 'owner', cleartmp: 'owner', getplugins: 'owner', getfile: 'owner',
  creategroup: 'owner', chatpesan: 'owner',
  health: 'info', botstats: 'info',
  /* pencarian yang nyasar */
  bimg: 'tools',
  dailymotion: 'tools',
  bible: 'islami',
  tggroupstalk: 'cek',
};

function rapikan(registry) {
  const laporan = { disembunyikan: [], dipindah: [], hilang: 0 };
  const sudah = new Set();

  for (const [nama, cmd] of registry) {
    if (!cmd || typeof cmd.run !== 'function') continue;
    if (sudah.has(cmd)) continue;      // satu objek bisa muncul via alias
    sudah.add(cmd);

    if (SEMBUNYIKAN.includes(nama) && !cmd.hidden) {
      cmd.hidden = true;
      laporan.disembunyikan.push(nama);
      continue;
    }
    const tujuan = PINDAH[nama];
    if (tujuan && cmd.category !== tujuan) {
      laporan.dipindah.push({ nama, dari: cmd.category, ke: tujuan });
      cmd.category = tujuan;
    }
  }

  /* hitung perintah yang tidak muncul di kategori mana pun */
  const kategoriAda = new Map();
  for (const [, cmd] of registry) {
    if (!cmd || typeof cmd.run !== 'function' || cmd.hidden) continue;
    kategoriAda.set(cmd.category || 'lainnya', (kategoriAda.get(cmd.category || 'lainnya') || 0) + 1);
  }
  laporan.perKategori = Object.fromEntries([...kategoriAda.entries()].sort((a, b) => b[1] - a[1]));
  return laporan;
}

module.exports = { rapikan, SEMBUNYIKAN, PINDAH };
