---
name: host-lokal-uji
description: Jalankan bot di lokal tanpa mengganggu nomor utama
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, L, o, k, a, l, ,,  , U, j, i, ,,  , P, o, r, t, ,,  , S, a, n, d, b, o, x, ,,  , S, e, s, i, ]]
    related_skills: [ops-bot-wa, gate-uji-repo]
---

# Menjalankan bot di lokal untuk uji

## When to Use

- Mau menguji perubahan tanpa menyalakan bot di nomor produksi.
- Butuh menjalankan dashboard + bot di mesin yang sama.
- Ingin memastikan kode tidak crash sebelum deploy.

## Procedure

1. **Tanpa pairing**: cukup `node --check index.js` dan gate uji (`npm run uji:kode`,
   `uji:tombol`, `uji:konteks`) untuk memeriksa sintaks & logika.
2. **Dengan proses hidup tapi tanpa WA**: jalankan dashboard saja
   (`npm run dashboard`, `WEB_PORT` diatur), biarkan bot WA mati.
3. **Kalau benar-benar perlu sesi WA**: pakai **nomor uji terpisah**. Jangan pakai
   nomor produksi di dua tempat — akan `conflict` dan sesi utama tertendang.
4. **Folder data terpisah** untuk uji: salin `database/` + `sessions/` ke folder uji,
   jalankan dengan `cwd` berbeda supaya data produksi tidak tersentuh.
5. **Matikan dengan rapi** setelah uji (Ctrl+C / SIGTERM), pastikan port bebas lagi.
6. **Bersihkan** folder uji setelah selesai; jangan biarkan sesi uji tertinggal aktif.

## Pitfalls

- Menyalakan bot lokal sambil bot Railway jalan → `conflict`, keduanya terputus.
- Memakai `.env` produksi di folder uji → perintah berbahaya bisa mengenai data asli.
- Membiarkan proses lama berjalan di background lalu menjalankan yang baru (dua sesi).
- Menganggap "tidak crash saat start" = "fitur jalan".
- Menguji di sesi yang sedang dipakai orang lain.

## Verification

- `node --check index.js` bersih; gate uji utama hijau.
- Hanya satu proses bot yang hidup (`ps`/`pgrep`).
- Port dashboard bisa dibuka lalu ditutup kembali.
