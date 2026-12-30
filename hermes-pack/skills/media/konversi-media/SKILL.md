---
name: konversi-media
description: Ubah format gambar, audio, dan video tanpa rusak
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, K, o, n, v, e, r, s, i, ,,  , F, o, r, m, a, t, ,,  , K, o, m, p, r, e, s, i, ,,  , K, u, a, l, i, t, a, s, ,,  , M, e, d, i, a, ]]
    related_skills: [video-potong-ffmpeg, unduh-media-wa]
---

# Konversi format media

## When to Use

- Perlu mengubah format (mp4 → webp, wav → mp3, png → jpg).
- Hasil konversi besar, pecah, atau tidak bisa diputar.
- Butuh ukuran kecil untuk dikirim ulang.

## Procedure

1. **Pilih format tujuan sesuai pemakaian**: stiker = webp; voice note = ogg/opus;
   audio biasa = mp3; gambar chat = jpg/png (transparan = png/webp).
2. **Atur kualitas sadar**: jpg `-q:v 3-5`, webp `-q:v 60-75`, mp3 128 kbps.
3. **Jangan menaikkan resolusi/bitrate** saat konversi — hasil lebih besar tanpa
   tambahan kualitas.
4. **Periksa hasil**: durasi sama, tidak ada frame hitam, audio tidak hilang.
5. **Bersihkan berkas sementara** setelah selesai (termasuk yang gagal).
6. **Batas ukuran** dicek sebelum kirim.

## Pitfalls

- Mengubah GIF animasi ke jpg → animasi hilang.
- Konversi video tanpa `-an`/`-c:a` sesuai kebutuhan → audio hilang atau dobel.
- Menaikkan bitrate dari sumber 64 kbps ke 320 kbps → berkas 5× lebih besar.
- Lupa memeriksa orientasi (video HP sering portrait dengan rotasi metadata).
- Konversi berkas rusak tanpa timeout → proses menggantung.

## Verification

- Konversi 3 jenis berkas: hasil bisa dibuka, durasi/ukuran sesuai.
- Ukuran hasil lebih kecil untuk kebutuhan kirim, tanpa pecah terlihat.
- Berkas sementara bersih, `tmp/` kosong.
