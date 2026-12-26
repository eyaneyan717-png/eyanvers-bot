'use strict';
/* ============================================================================
 * FITUR-WA — daftar LENGKAP fitur WhatsApp 2026 → 2027 yang dilacak bot ini.
 *
 * Setiap entri punya STATUS yang jujur:
 *   siap      → sudah jadi perintah bot di repo ini (ada bukti uji)
 *   sebagian  → bot bisa mengirim bentuk pesannya, tetapi tampilan tetap
 *               bergantung versi WhatsApp penerima / butuh kunci server
 *   tidak     → memang di luar jangkauan bot (bukan tipe pesan, atau butuh
 *               kunci/izin server). Alasannya ditulis, bukan disembunyikan.
 *
 * Sumber: pengumuman WABetaInfo & rilis beta Android/iOS Sep–Des 2026
 * (termasuk dua tema Tahun Baru 2027, versi beta 2.26.49.9 / 26.48.10.72).
 * ========================================================================== */

/* kolom: id, nama, tahun, bidang, status, perintah, catatan */
const DAFTAR = [
  /* ---------------- PESAN & MEDIA ---------------- */
  { id: 'reaksistiker', nama: 'Reaksi pesan pakai stiker', tahun: '2026', bidang: 'pesan', status: 'siap', perintah: 'reaksistiker', catatan: 'messageAssociation 11 (STICKER_ANNOTATION) + node <meta sticker_annotation>' },
  { id: 'stikerbunyi', nama: 'Stiker bersuara (sound sticker)', tahun: '2026', bidang: 'pesan', status: 'siap', perintah: 'stikerbunyi', catatan: 'stickerMessage.audioMessage + seconds/waveform' },
  { id: 'stikerai', nama: 'Stiker bertanda AI', tahun: '2026', bidang: 'pesan', status: 'siap', perintah: 'stikerai', catatan: 'isAiSticker + accessibilityLabel' },
  { id: 'sekaliteks', nama: 'Teks sekali lihat (view once)', tahun: '2026', bidang: 'pesan', status: 'siap', perintah: 'sekaliteks', catatan: 'viewOnceMessage > extendedTextMessage(viewOnce)' },
  { id: 'videoloop', nama: 'Video pendek auto-loop', tahun: '2026', bidang: 'pesan', status: 'siap', perintah: 'videoloop', catatan: 'videoMessage.gifPlayback' },
  { id: 'mutuasli', nama: 'Foto/video kualitas asli', tahun: '2026', bidang: 'pesan', status: 'siap', perintah: 'gambarberkas', catatan: 'dokumen = byte utuh; opsi asli di editor milik aplikasi (WhatsApp Plus)' },
  { id: 'album', nama: 'Album 2–10 media', tahun: '2026', bidang: 'pesan', status: 'siap', perintah: 'album', catatan: 'albumMessage + media berurutan' },
  { id: 'musik', nama: 'Kartu musik + lirik', tahun: '2026', bidang: 'pesan', status: 'sebagian', perintah: 'musik', catatan: 'musicMessage terkirim; render kartu tergantung versi klien' },
  { id: 'kondisional', nama: 'Pesan "buka setelah dijawab"', tahun: '2026', bidang: 'pesan', status: 'tidak', perintah: '', catatan: 'buildConditionalRevealMessage butuh encPayload/encIv + revealKey dari server WhatsApp' },

  /* ---------------- INTERAKTIF ---------------- */
  { id: 'charbar', nama: 'Chat bar baru (aksi cepat)', tahun: '2026', bidang: 'interaktif', status: 'siap', perintah: 'bar', catatan: 'A2UI widget; fallback tombol nativeFlow' },
  { id: 'korsel', nama: 'Carousel kartu geser', tahun: '2026', bidang: 'interaktif', status: 'siap', perintah: 'korsel', catatan: 'carouselMessage, tiap kartu wajib berfoto' },
  { id: 'tombolbaru', nama: 'Tombol cta_call / cta_copy / send_location', tahun: '2026', bidang: 'interaktif', status: 'siap', perintah: 'tombol', catatan: 'nativeFlow: quick_reply, cta_url, cta_call, cta_copy, send_location, single_select' },
  { id: 'a2ui', nama: 'Kartu A2UI / Bloks', tahun: '2026', bidang: 'interaktif', status: 'sebagian', perintah: 'a2ui', catatan: 'perlu root([...]); render hanya di klien yang mendukung' },
  { id: 'kuitansi', nama: 'Kartu rincian tagihan (review & pay)', tahun: '2026', bidang: 'interaktif', status: 'sebagian', perintah: 'kuitansi', catatan: 'interactiveMessage review_and_pay; pembayaran tetap di app' },
  { id: 'kartuhtml', nama: 'Kartu rich HTML', tahun: '2026', bidang: 'interaktif', status: 'sebagian', perintah: 'htmlkartu', catatan: 'botForwardedMessage.richResponseMessage (HTML dibatasi klien)' },
  { id: 'pollgrup', nama: 'Poll: batas waktu, sembunyikan pemilih, edit 15 menit', tahun: '2026', bidang: 'grup', status: 'sebagian', perintah: 'poll', catatan: 'bot mengirim poll; opsi lanjutan milik aplikasi' },
  { id: 'acara', nama: 'Acara + RSVP + pengingat', tahun: '2026', bidang: 'grup', status: 'siap', perintah: 'acara', catatan: 'eventMessage + reminderOffsetSec' },
  { id: 'jadwalpesan', nama: 'Pesan terjadwal (10 menit–14 hari)', tahun: '2027', bidang: 'pesan', status: 'sebagian', perintah: 'jadwalkan', catatan: 'pintasan jadwal 2.27.1.6; penjadwalan resmi dilakukan APP; bot memakai penjadwal sendiri (tetap jalan saat bot hidup)' },
  { id: 'lokasirequest', nama: 'Minta lokasi sekali ketuk', tahun: '2026', bidang: 'interaktif', status: 'siap', perintah: 'tombol', catatan: 'tombol send_location' },

  /* ---------------- STATUS & SALURAN ---------------- */
  { id: 'statusstiker', nama: 'Reaksi stiker pada status', tahun: '2026', bidang: 'status', status: 'sebagian', perintah: '', catatan: 'statusStickerInteractionMessage butuh key status + stickerKey dari klien' },
  { id: 'statusgrup', nama: 'Status untuk grup', tahun: '2026', bidang: 'status', status: 'tidak', perintah: '', catatan: 'diposting dari aplikasi; tidak ada tipe pesan bot untuk status grup' },
  { id: 'statuschannel', nama: 'Status di saluran + like/reshare', tahun: '2026', bidang: 'status', status: 'tidak', perintah: '', catatan: 'khusus admin saluran lewat aplikasi' },
  { id: 'newsletterreact', nama: 'Reaksi pada postingan saluran', tahun: '2026', bidang: 'status', status: 'sebagian', perintah: '', catatan: 'butuh id server postingan saluran' },
  { id: 'analitikchannel', nama: 'Analitik per-postingan saluran', tahun: '2026', bidang: 'status', status: 'tidak', perintah: '', catatan: 'layar admin di aplikasi, bukan pesan' },

  /* ---------------- KAMERA, TEMA, TAMPILAN ---------------- */
  { id: 'zaps', nama: 'Zaps (foto/video instan 24 jam)', tahun: '2027', bidang: 'kamera', status: 'tidak', perintah: '', catatan: 'belum ada tipe pesan di protokol; kamera khusus aplikasi' },
  { id: 'kamera2', nama: 'Dual camera (depan + belakang)', tahun: '2026', bidang: 'kamera', status: 'tidak', perintah: '', catatan: 'fitur kamera aplikasi' },
  { id: 'filterzap', nama: 'Filter Zap (Retro, Prism, Kaleidoscope, …)', tahun: '2027', bidang: 'kamera', status: 'tidak', perintah: '', catatan: 'pemrosesan gambar di aplikasi' },
  { id: 'aiexpand', nama: 'AI perluas foto ke 9:16', tahun: '2026', bidang: 'kamera', status: 'tidak', perintah: '', catatan: 'butuh model Meta AI di aplikasi' },
  { id: 'temachat', nama: 'Tema chat (kategori & wallpaper)', tahun: '2026', bidang: 'tema', status: 'tidak', perintah: '', catatan: 'warna bubble/wallpaper milik aplikasi; bot hanya bisa memberi tema kartu sendiri' },
  { id: 'temabagi', nama: 'Bagikan tema ke semua peserta', tahun: '2027', bidang: 'tema', status: 'tidak', perintah: '', catatan: 'aksi klien, bukan pesan' },
  { id: 'tema2027', nama: 'Tema Tahun Baru 2027 + kolaborasi Harry Potter', tahun: '2027', bidang: 'tema', status: 'tidak', perintah: '', catatan: 'tema di aplikasi (beta 2.26.49.9 / 26.48.10.72); tidak bisa dikirim bot' },
  { id: 'festif', nama: 'Animasi salju saat kirim ❄️', tahun: '2027', bidang: 'tema', status: 'sebagian', perintah: '', catatan: 'cukup kirim emoji ❄️; animasinya dijalankan aplikasi penerima (2.27.1.8)' },
  { id: 'keyboardbaru', nama: 'Keyboard emoji/GIF/stiker desain baru', tahun: '2026', bidang: 'tampilan', status: 'tidak', perintah: '', catatan: 'antarmuka aplikasi' },
  { id: 'navbawah', nama: 'Navigation bar mengambang (Android)', tahun: '2026', bidang: 'tampilan', status: 'tidak', perintah: '', catatan: 'antarmuka aplikasi' },
  { id: 'liquidglass', nama: 'Liquid Glass (iOS)', tahun: '2026', bidang: 'tampilan', status: 'tidak', perintah: '', catatan: 'antarmuka aplikasi' },
  { id: 'badgeplus', nama: 'Badge WhatsApp Plus', tahun: '2026', bidang: 'akun', status: 'tidak', perintah: '', catatan: 'milik langganan; tidak bisa dipalsukan (sudah dijelaskan ke owner)' },
  { id: 'trayreaksi', nama: 'Kustomisasi tray reaksi', tahun: '2026', bidang: 'tampilan', status: 'tidak', perintah: '', catatan: 'pengaturan aplikasi' },

  /* ---------------- GRUP & KOMUNITAS ---------------- */
  { id: 'grup1500', nama: 'Batas grup 1.500 anggota', tahun: '2026', bidang: 'grup', status: 'tidak', perintah: '', catatan: 'batas server WhatsApp; bot hanya bisa menambah anggota' },
  { id: 'salamall', nama: '@all mention', tahun: '2026', bidang: 'grup', status: 'siap', perintah: 'tagall', catatan: 'bot menyebut semua anggota lewat mentions' },
  { id: 'riwayatgrup', nama: 'Riwayat pesan untuk anggota baru', tahun: '2026', bidang: 'grup', status: 'tidak', perintah: '', catatan: 'dijalankan server WhatsApp' },
  { id: 'deskripsiformat', nama: 'Deskripsi grup berformat (bold/list/link)', tahun: '2026', bidang: 'grup', status: 'siap', perintah: 'setdesc', catatan: 'bot mengirim teks berformat ke deskripsi grup' },
  { id: 'grupdaripoll', nama: 'Buat grup dari opsi poll', tahun: '2026', bidang: 'grup', status: 'sebagian', perintah: 'poll', catatan: 'bot bisa membaca hasil poll; pembuatan grup tetap manual' },
  { id: 'ulangtahun', nama: 'Pengingat ulang tahun kontak', tahun: '2026', bidang: 'grup', status: 'sebagian', perintah: 'ultah', catatan: 'bot menyimpan tanggal sendiri di database' },

  /* ---------------- PANGGILAN ---------------- */
  { id: 'screencall', nama: 'Screen call (tanya alasan penelepon)', tahun: '2027', bidang: 'panggilan', status: 'tidak', perintah: '', catatan: 'lapisan panggilan (VoIP) + transkripsi on-device' },
  { id: 'webcall', nama: 'Panggilan dari WhatsApp Web', tahun: '2026', bidang: 'panggilan', status: 'tidak', perintah: '', catatan: 'VoIP, bukan pesan' },
  { id: 'guestcall', nama: 'Tamu tanpa akun di panggilan', tahun: '2026', bidang: 'panggilan', status: 'tidak', perintah: '', catatan: 'VoIP + ruang tunggu' },
  { id: 'kalendercall', nama: 'Tautan panggilan di Google Calendar/Outlook', tahun: '2027', bidang: 'panggilan', status: 'sebagian', perintah: 'acara', catatan: 'bot bisa mengirim acara; tautan panggilan dibuat aplikasi' },

  /* ---------------- KEAMANAN & AKUN ---------------- */
  { id: 'pqe', nama: 'Enkripsi pasca-kuantum', tahun: '2026', bidang: 'privasi', status: 'tidak', perintah: '', catatan: 'lapisan kripto di library/server; tidak bisa diaktifkan bot' },
  { id: 'passkey', nama: 'Banyak passkey + 2FA lebih kuat', tahun: '2026', bidang: 'akun', status: 'tidak', perintah: '', catatan: 'pengaturan akun di aplikasi' },
  { id: 'scamalert', nama: 'Scam Alert', tahun: '2026', bidang: 'privasi', status: 'tidak', perintah: '', catatan: 'deteksi di aplikasi' },
  { id: 'backupwa', nama: 'Backup awan WhatsApp 2 GB', tahun: '2026', bidang: 'akun', status: 'tidak', perintah: '', catatan: 'layanan server WhatsApp' },
  { id: 'laporanemail', nama: 'Laporan aktivitas lewat email', tahun: '2026', bidang: 'akun', status: 'tidak', perintah: '', catatan: 'email dari WhatsApp' },
  { id: 'username', nama: 'Username 6 karakter', tahun: '2026', bidang: 'akun', status: 'tidak', perintah: '', catatan: 'dipesan lewat aplikasi' },
  { id: 'parental', nama: 'Kontrol orang tua', tahun: '2026', bidang: 'privasi', status: 'tidak', perintah: '', catatan: 'pengaturan akun' },
  { id: 'transkripvn', nama: 'Transkrip voice note', tahun: '2026', bidang: 'pesan', status: 'sebagian', perintah: 'transkrip', catatan: 'bot bisa mentranskrip voice note lewat alat sendiri bila tersedia' },
];

const STATUS_SAH = ['siap', 'sebagian', 'tidak'];

/** daftar dengan penyaring sederhana */
function cari({ tahun, bidang, status, kata } = {}) {
  const q = String(kata || '').toLowerCase().trim();
  return DAFTAR.filter((f) => {
    if (tahun && String(f.tahun) !== String(tahun)) return false;
    if (bidang && f.bidang !== bidang) return false;
    if (status && STATUS_SAH.includes(status) && f.status !== status) return false;
    if (q && !(f.id.includes(q) || f.nama.toLowerCase().includes(q) || String(f.catatan).toLowerCase().includes(q))) return false;
    return true;
  });
}

function ringkas() {
  const jml = { siap: 0, sebagian: 0, tidak: 0 };
  for (const f of DAFTAR) jml[f.status]++;
  const bidang = {};
  for (const f of DAFTAR) bidang[f.bidang] = (bidang[f.bidang] || 0) + 1;
  return { total: DAFTAR.length, ...jml, bidang, tahun: { 2026: cari({ tahun: '2026' }).length, 2027: cari({ tahun: '2027' }).length } };
}

const ikonStatus = (s) => (s === 'siap' ? '✅' : s === 'sebagian' ? '🟡' : '⛔');

module.exports = { DAFTAR, cari, ringkas, ikonStatus, STATUS_SAH };
