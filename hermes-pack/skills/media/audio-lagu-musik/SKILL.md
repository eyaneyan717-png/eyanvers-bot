---
name: audio-lagu-musik
description: Cari dan kirim audio lagu, klip, dan suara karakter
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Audio, Musik, Deezer, TTS, voices, ffmpeg]
related_skills: [stiker-klip-wa, rahasia-aman]
---
# Audio: cari lagu, klip pendek, suara karakter

## When to Use

- Perintah `.putar`, `.cari`, `.lirik`, atau kirim audio ke chat.
- Menambah/mengganti suara karakter di `voices/anime/`.
- Audio terkirim tapi tidak bisa diputar (bukan voice note, ukuran kebesaran).

## Procedure

1. **Cari dulu, unduh kemudian.** Pakai pencarian yang sudah ada di
   `lib/audio-cari.js` (Deezer memberi potongan 30 detik) lalu pilih kandidat
   terbaik berdasarkan judul + artis, bukan hasil pertama begitu saja.
2. **Batasi durasi**: potongan pendek untuk pratinjau, audio penuh hanya kalau
   sumbernya memang mengizinkan. Untuk klip buatan sendiri, potong dengan ffmpeg.
3. **Format yang benar**: kirim sebagai `audio` (bukan dokumen) supaya bisa diputar
   langsung; voice note memakai `ptt`. Konversi ke mp3/ogg bila perlu.
4. **Ukuran**: WhatsApp menolak berkas besar. Periksa ukuran sebelum kirim; kalau
   lewat, turunkan bitrate atau durasi.
5. **Suara karakter** (`lib/voice-anime.js`): satu klip = `voices/anime/<karakter>.mp3`;
   banyak klip = folder `voices/anime/<karakter>/`. Klip dipilih bergiliran per
   kalimat. Format didukung: mp3, ogg, m4a, wav, opus.
6. **Klip dari unggahan pengguna**: ekstrak audio lebih dulu (video → mp3), rapikan
   nama berkas (huruf kecil, tanpa spasi aneh), baru simpan.
7. **Sebut sumber & hak cipta**: jangan menjual/mengemas ulang karya orang; beri
   atribusi saat menampilkan lirik.

## Pitfalls

- Mengirim URL media langsung sebagai pesan teks → WhatsApp membuat pratinjau, bukan
  audio yang bisa diputar.
- Menyimpan lagu penuh di repo (ukuran repo membengkak, hak cipta).
- Lirik dikarang dari ingatan → salah. Ambil dari sumber, atau akui tidak tersedia.
- Nama berkas suara memakai spasi/huruf besar → pencarian karakter gagal.
- Lupa `.env` untuk kunci penyedia audio → 401 berulang di log.

## Verification

- Kirim satu audio, putar di HP: muncul pemutar, ada durasi.
- Ukuran terkirim < batas WhatsApp; kalau gagal, log menunjukkan alasan jelas.
- `voices/anime/<karakter>/` berisi klip → perintah suara karakter menjawab.
- `npm run uji:sfx` dan `npm run uji:kode` hijau.
