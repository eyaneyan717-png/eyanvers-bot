---
name: wallpaper-live
description: Wallpaper/video latar yang tetap ringan dan legal
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, W, a, l, l, p, a, p, e, r, ,,  , V, i, d, e, o, ,,  , L, a, t, a, r, ,,  , U, k, u, r, a, n, ,,  , A, u, t, o, p, l, a, y, ]]
    related_skills: [video-potong-ffmpeg, spotify-ui-halaman]
---

# Wallpaper & video latar

## When to Use

- Menyajikan wallpaper atau video latar (`assets/wallpaper/anime-loop.mp4`).
- Video latar tidak autoplay di HP atau membuat halaman berat.
- Perlu memastikan asetnya boleh dipakai.

## Procedure

1. **Kompres**: resolusi 720p, bitrate rendah, durasi loop 5–10 detik, tanpa audio.
2. **Autoplay**: atur `muted`, `loop`, `playsinline`; video bersuara selalu diblokir
   browser. Sediakan gambar poster sebagai cadangan.
3. **Ukuran**: video latar idealnya < 3 MB; kalau lebih, halaman terasa lambat.
4. **Hak pakai**: catat sumber & lisensi aset di dekat berkasnya (mis. `assets/README`).
5. **Jangan pakai video sebagai satu-satunya sumber informasi** — teks tetap harus
   terbaca tanpa video.
6. **Uji di HP**: kuota data pengguna juga jadi pertimbangan; sediakan pilihan mati.

## Pitfalls

- Video 20 MB untuk latar → pemakaian data besar, halaman macet.
- Autoplay dengan suara → diblokir, tampil hitam.
- Video tanpa poster → layar kosong sebelum termuat.
- Aset tanpa catatan lisensi lalu dipakai komersial.
- Teks putih di atas video terang → tidak terbaca.

## Verification

- Halaman dibuka di HP: video berputar otomatis tanpa suara, ada poster.
- Ukuran video < 3 MB dan tidak membuat scroll tersendat.
- Tombol matikan latar berfungsi dan pilihan tersimpan.
