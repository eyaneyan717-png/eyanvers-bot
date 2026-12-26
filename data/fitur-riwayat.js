'use strict';
/* ============================================================================
 * RIWAYAT FITUR — catatan perubahan fitur bot yang bisa ditanyakan user.
 * Dipakai lib/pengetahuan.js (perintah .riwayatfitur & .tanyamenu).
 *
 * status: 'dipulihkan' | 'diperbaiki' | 'dihapus' | 'diganti' | 'digabung' | 'ditolak'
 * Isi jujur apa adanya — kalau sebuah fitur pernah mati, tulis kenapa.
 * ========================================================================== */
module.exports = [
  {
    perintah: 'catur',
    nama: ['catur', 'caturmini', 'chessmini', 'maincatur'],
    status: 'dipulihkan',
    tanggal: '2026-12-10',
    alasan: 'Dulu ikut dipensiunkan bersama generasi game lama karena papannya hanya huruf di chat ("RNBQKBNR") dan aturannya salah. Owner menanyakan kenapa dihapus, bukan disempurnakan — jadi sekarang ditulis ulang: papan HTML mini yang bisa diketuk (aturan dari lib/chess.js, AI dari lib/catur-ai.js) plus mode chat dengan papan gambar PNG. Perintah lama `chess` tetap pensiun; yang ini penulisan baru.',
    pengganti: '.catur (papan HTML mini) · .catur e2e4 (lewat chat)',
  },
  {
    perintah: 'airich',
    nama: ['airich', 'richcard', 'kartuai', 'aicard'],
    status: 'digabung',
    tanggal: '2026-12-10',
    alasan: 'Perintah terpisah tidak diperlukan lagi: kartu rich gaya Meta AI (tabel kolom rapi, blok kode, tombol Read more) sekarang langsung menjadi tampilan .menu. Perintahnya disembunyikan dari daftar fitur, tapi kalau tetap diketik bot menjelaskan dan mengarahkan ke .menu.',
    pengganti: '.menu',
  },
  {
    perintah: 'waifu / neko',
    nama: ['waifu', 'neko', 'waifurandom', 'nekogambar'],
    status: 'dipulihkan',
    tanggal: '2026-12-10',
    alasan: 'Sempat dibuang karena dianggap mati. Ternyata nekos.best menolak permintaan tanpa User-Agent (403 "missing or invalid User-Agent"). Setelah lib/tools.fetchJSON mengirim User-Agent bot, datanya keluar lagi. api.waifu.pics memang sudah tidak ada, jadi tidak dipakai lagi.',
    pengganti: 'nekos.best/api/v2/waifu (+ cadangan neko, kitsune)',
  },
  {
    perintah: 'husbu',
    nama: ['husbu', 'husbando', 'husburandom'],
    status: 'dipulihkan',
    tanggal: '2026-12-10',
    alasan: 'Sama seperti waifu: sumbernya hidup, hanya butuh header User-Agent. Sekarang memakai endpoint husbando nekos.best.',
    pengganti: 'nekos.best/api/v2/husbando',
  },
  {
    perintah: 'anime',
    nama: ['anime', 'animeart', 'gambaranime'],
    status: 'dipulihkan',
    tanggal: '2026-12-10',
    alasan: 'Dulu hanya bergantung pada api.waifu.pics yang sudah mati. Sekarang mencoba kitsune → waifu → neko dari nekos.best, jadi selama satu sumber hidup perintah tetap jalan.',
    pengganti: 'nekos.best/api/v2/kitsune | waifu | neko',
  },
  {
    perintah: 'ppcouple',
    nama: ['ppcouple', 'ppcp', 'pasanganpp'],
    status: 'dipulihkan',
    tanggal: '2026-12-10',
    alasan: 'Dulu mati total karena waifu.pics. Sekarang mengambil dua gambar dari nekos.best dan mengirim dua foto profil pasangan.',
    pengganti: 'nekos.best/api/v2/waifu (2×)',
  },
  {
    perintah: 'wallpaper',
    nama: ['wallpaper', 'wp', 'wallpaperanime'],
    status: 'dipulihkan',
    tanggal: '2026-12-10',
    alasan: 'Endpoint nekos.best/api/v2/wallpaper ternyata tidak ada (404), bukan sekadar diblokir. Diganti wallhaven.cc yang menyediakan wallpaper anime SFW minimal 1920×1080 lengkap dengan resolusi dan palet warna.',
    pengganti: 'wallhaven.cc/api/v1/search (purity=100, sorting=random)',
  },
  {
    perintah: 'kucing / anjing',
    nama: ['kucing', 'anjing', 'cat', 'dog'],
    status: 'diperbaiki',
    tanggal: '2026-12-10',
    alasan: 'Sumbernya (cataas.com & dog.ceo) sehat, tapi perintah mengirim objek media mentah ke m.reply sehingga yang tampil bukan gambar. Sekarang gambar dikirim lewat sock.sendMessage.',
    pengganti: 'sock.sendMessage({ image })',
  },
  {
    perintah: 'kodepos / carikodepos',
    nama: ['kodepos', 'carikodepos', 'postalcode'],
    status: 'digabung',
    tanggal: '2026-12-10',
    alasan: 'Sempat bentrok: apiid.js dan batch8.js sama-sama mendaftarkan nama itu. Sekarang satu perintah saja di batch8.js, dengan cadangan gratis kodepos.vercel.app bila API utama gagal.',
    pengganti: 'commands/batch8.js + kodepos.vercel.app/search/?q=',
  },
  {
    perintah: 'menucocok … menubanding (Menu Plus)',
    nama: ['menucocok', 'menubanding', 'menuplus'],
    status: 'ditolak',
    tanggal: '2026-12-10',
    alasan: 'Pemilik bot menilai menu tambahan ini duplikat ("masih duplikat itu mah"). Tidak dihidupkan kembali, dan commands/menuplus.js tidak boleh dibuat lagi.',
    pengganti: 'menu utama + .carifitur',
  },
  {
    perintah: 'api.waifu.pics',
    nama: ['waifu.pics', 'api.waifu.pics'],
    status: 'dihapus',
    tanggal: '2026-12-10',
    alasan: 'Domainnya sudah tidak merespons sama sekali (DNS gagal), tanpa versi gratis lain. Semua pemakaian diganti nekos.best/wallhaven.',
    pengganti: 'nekos.best',
  },
  {
    perintah: 'api.jikan.moe (MyAnimeList)',
    nama: ['jikan', 'mal', 'myanimelist'],
    status: 'diganti',
    tanggal: '2026-12-10',
    alasan: 'Tidak terjangkau dari server bot. Perintah anime/manga memakai AniList (graphql.anilist.co) dan Kitsu sebagai sumber utama, jikan hanya cadangan.',
    pengganti: 'graphql.anilist.co + kitsu.io',
  },
  {
    perintah: 'api.rajaongkir.com',
    nama: ['rajaongkir', 'ongkir'],
    status: 'diganti',
    tanggal: '2026-12-10',
    alasan: 'API lama sudah dipensiunkan. Untuk ongkir asli pakai rajaongkir.komerce.id dengan key gratis 100 hit/hari, dan .ongkir tetap ada untuk hitungan manual tanpa key.',
    pengganti: 'rajaongkir.komerce.id / .ongkir',
  },
  {
    perintah: 'nekos.best/api/v2/wallpaper',
    nama: ['wallpaper endpoint'],
    status: 'diganti',
    tanggal: '2026-12-10',
    alasan: 'Endpoint tidak terdaftar di daftar resmi nekos.best (balasan 404 "This route doesn\'t exist"), jadi bukan masalah header. Wallpaper dipindah ke wallhaven.cc.',
    pengganti: 'wallhaven.cc/api/v1/search',
  },
];
