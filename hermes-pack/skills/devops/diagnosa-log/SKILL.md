---
name: diagnosa-log
description: Baca log bot untuk menemukan penyebab masalah nyata
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Log, Diagnosa, Crash, Memori, Restart]
related_skills: [ops-bot-wa, deploy-railway]
---
# Diagnosa lewat log

## When to Use

- Bot mati, lambat, atau berhenti membalas tanpa error yang jelas.
- Perlu tahu apakah masalahnya koneksi WA, kode, atau resource.
- Sebelum melaporkan bug — laporan harus berdasarkan bukti.

## Procedure

1. **Baca 100 baris terakhir dulu**, bukan seluruh log. Cari penanda kunci:
   `[CONNECTED]`, `conflict`, `401`, `[PARKIR]`, `ECONNRESET`, `ENOMEM`,
   `UnhandledPromiseRejection`.
2. **Pisahkan tiga lapisan**:
   - koneksi WA (pairing/sesi/logout),
   - kode bot (stack trace menyebut berkas & baris),
   - sumber daya (RAM habis, event loop macet, disk penuh).
3. **Ikuti jejak pertama, bukan yang terakhir.** Error terakhir biasanya akibat dari
   error pertama.
4. **Cek pertumbuhan memori** setelah beberapa jam. Naik terus tanpa turun = bocor;
   cari timer/interval yang tidak dibersihkan atau state game yang menumpuk.
5. **Restart aman**: matikan proses dengan rapi, pastikan tidak ada dua proses
   memakai sesi yang sama (dua sesi = `conflict`).
6. **Catat hasil** apa adanya: gejala, bukti log, dugaan, lalu uji dugaan itu.
   Jangan menyimpulkan "sudah normal" hanya karena bot membalas satu pesan.

## Pitfalls

- Menghapus folder sesi sebagai "langkah pertama" → harus pairing ulang tanpa perlu.
- Menyalakan bot saat Hermes/gateway masih memegang nomor yang sama → `conflict`.
- Menyalin log mentah ke laporan tanpa menyaring nomor & token (rahasia bocor).
- Menganggap error `401` sebagai masalah jaringan; biasanya kunci API salah/kedaluwarsa.
- Menutup laporan tanpa menyebut versi commit yang diuji.

## Verification

- Setelah perbaikan, jalankan ulang skenario yang gagal dan tunjukkan log bersihnya.
- Tidak ada `UnhandledPromiseRejection` pada 100 baris terakhir.
- `node tools/cek-hermes-wa.js` → tidak ada tabrakan nomor.
- Sebut commit yang diuji di laporan (`git log --oneline -1`).
