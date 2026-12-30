---
name: dependensi-aman
description: Tambah dan perbarui paket npm tanpa merusak bot
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, N, P, M, ,,  , D, e, p, e, n, d, e, n, s, i, ,,  , A, u, d, i, t, ,,  , V, e, r, s, i, ,,  , L, i, s, e, n, s, i, ]]
    related_skills: [gate-uji-repo, rahasia-aman]
---

# Dependensi npm

## When to Use

- Perlu memasang paket baru (mis. pustaka gambar/audio).
- `npm audit` menampilkan kerentanan.
- Bot rusak setelah `npm install` memperbarui versi.

## Procedure

1. **Pasang dengan versi terkunci**: `npm install <paket>@<versi>` lalu commit
   `package-lock.json` supaya mesin lain memasang versi yang sama.
2. **Periksa dulu**: ukuran paket, jumlah dependensi turunan, lisensi (MIT/Apache
   aman; GPL/AGPL perlu dipikirkan), dan kapan terakhir dirawat.
3. **Hindari paket untuk hal sepele** (satu fungsi kecil) — tulis sendiri 10 baris.
4. **`npm audit`**: perbaiki yang relevan; jangan `--force` upgrade mayor tanpa uji.
5. **Perbarui bertahap**: satu paket per commit, jalankan gate, baru lanjut.
6. **Catat** di changelog bila ada perubahan perilaku (mis. driver gambar baru).

## Pitfalls

- `npm update` massal → banyak API berubah sekaligus, sulit melacak penyebab.
- Menghapus `package-lock.json` "supaya bersih" → pemasangan tidak deterministik.
- Memasang paket tanpa melihat lisensi untuk proyek yang dijual.
- Paket berat (puluhan MB) untuk satu utilitas kecil.
- Menunda audit sampai ada laporan masalah.

## Verification

- `npm ci` di folder bersih berhasil, lalu gate uji hijau.
- `npm audit` tanpa kerentanan tingkat tinggi (yang tersisa dicatat + alasan).
- Ukuran `node_modules` tidak melonjak tanpa alasan jelas.
