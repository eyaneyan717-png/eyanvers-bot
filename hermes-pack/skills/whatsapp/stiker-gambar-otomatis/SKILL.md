---
name: stiker-gambar-otomatis
description: Bikin stiker, avatar, dan gambar profil dari bahan apa pun
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, S, t, i, k, e, r, ,,  , W, e, b, P, ,,  , A, v, a, t, a, r, ,,  , G, a, m, b, a, r, ,,  , s, h, a, r, p, ]]
    related_skills: [stiker-klip-wa, unduh-media-wa]
---

# Stiker & gambar otomatis

## When to Use

- Perintah pembuat stiker (gambar/video/teks), avatar pasangan, gambar profil.
- Hasil stiker terlalu besar, tidak bergerak, atau tidak bisa dibuka.

## Procedure

1. **Ukuran & format**: stiker WhatsApp = WebP, sisi terpanjang 512 px. Pakai `sharp`
   (`lib/stiker-audio.js`, `lib/kartu-gambar.js`, `lib/pp-couple.js` sebagai acuan).
2. **Stiker bergerak**: video → WebP animasi dengan ffmpeg, durasi ≤ 6 detik,
   ≤ 15 fps, tanpa audio. Kalau lebih, potong — jangan dikirim dan gagal.
3. **Transparansi & tepi**: jangan memaksa latar putih; pertahankan alpha kalau
   sumbernya PNG.
4. **Teks di stiker**: pakai font yang tersedia di sistem (`lib/teks-grafis.js`
   punya daftar font), jangan mengandalkan font yang tidak terpasang.
5. **Gambar profil/avatar**: gabungkan dua sumber dengan potongan lingkaran; hasil
   disimpan sementara lalu dikirim sebagai gambar.
6. **Reaksi stiker** (`lib/reaksi-stiker.js`): stiker reaksi harus kecil dan jelas;
   uji dulu bahwa emoji target memang ada di paket.

## Pitfalls

- Menghasilkan WebP > 1 MB → sebagian client menolak.
- Lupa `-loop 0` pada ffmpeg → stiker animasi jadi diam.
- Menyimpan stiker hasil buatan ke `assets/` setiap kali → folder membengkak.
- Mengambil gambar profil dari tautan yang butuh login → kosong, bukan error jelas.
- Menjanjikan centang biru atau verifikasi — itu tidak mungkin dari bot.

## Verification

- Stiker terkirim bisa dibuka di HP, bergerak bila sumbernya video.
- `node tools/uji-sfx-semua.js` tetap hijau (audio tidak bentrok).
- Ukuran hasil < batas; `identify`/`sharp` melaporkan 512 px.
