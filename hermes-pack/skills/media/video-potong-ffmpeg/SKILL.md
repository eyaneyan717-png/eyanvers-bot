---
name: video-potong-ffmpeg
description: Potong, kompres, dan ubah video/audio dengan ffmpeg
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, F, F, m, p, e, g, ,,  , V, i, d, e, o, ,,  , K, o, m, p, r, e, s, ,,  , P, o, t, o, n, g, ,,  , G, I, F, ]]
    related_skills: [stiker-klip-wa, unduh-media-wa]
---

# FFmpeg: potong & kompres

## When to Use

- Perlu memotong klip, membuat stiker animasi, atau kompres video besar.
- Hasil konversi tidak bisa diputar atau terlalu besar.
- Butuh GIF/preview dari video.

## Procedure

1. **Selalu periksa durasi & ukuran dulu** (`ffprobe`) dan tolak lebih awal bila
   sumbernya jauh melebihi kebutuhan (mis. video 30 menit untuk klip 6 detik).
2. **Pola yang sering dipakai**:
   - potong: `-ss 00:00:05 -t 6`
   - skala: `-vf scale=512:-2`
   - tanpa audio: `-an`
   - fps: `-r 15`
   - webp animasi: `-loop 0 -q:v 60`
3. **Batasi thread/CPU** untuk server kecil (`-threads 2`), dan beri timeout —
   ffmpeg bisa berjalan lama dan menahan event loop kalau dipanggil sinkron.
4. **Jangan `execSync`** pada proses panjang; pakai spawn + Promise + timeout.
5. **Bersihkan berkas sementara** setelah selesai, termasuk saat gagal.
6. **Ukuran akhir** dicek sebelum dikirim; kalau terlalu besar, turunkan bitrate/fps.

## Pitfalls

- Memakai `-ss` setelah `-i` pada berkas besar → lambat.
- Lupa `-an` saat membuat stiker → audio terbuang tapi proses lebih lama.
- Tanpa timeout → bot diam karena ffmpeg menggantung di berkas rusak.
- Menjalankan banyak konversi bersamaan → CPU 100%, bot tidak membalas.
- Berkas sementara menumpuk di `tmp/`.

## Verification

- Potong 6 detik dari video 2 menit → hasil 6 detik, bisa diputar.
- Stiker animasi < batas ukuran, bergerak di HP.
- Berkas rusak → ffmpeg gagal dengan pesan jelas, bot tidak crash.
- `tmp/` bersih setelah tiap percobaan (termasuk yang gagal).
