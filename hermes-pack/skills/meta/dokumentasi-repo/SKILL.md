---
name: dokumentasi-repo
description: Tulis dokumentasi repo yang dipakai, bukan yang diabaikan
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, D, o, k, u, m, e, n, t, a, s, i, ,,  , R, E, A, D, M, E, ,,  , P, a, n, d, u, a, n, ,,  , S, t, r, u, k, t, u, r, ,,  , P, e, r, a, w, a, t, a, n, ]]
    related_skills: [struktur-proyek, versi-rilis-changelog]
---

# Dokumentasi repo

## When to Use

- Repo makin sulit dipahami (termasuk oleh agen AI).
- Dokumen lama menyesatkan (menyebut fitur/berkas yang sudah tidak ada).
- Perlu panduan singkat untuk menjalankan & menguji.

## Procedure

1. **README ringkas**: apa bot ini, cara jalan (`npm start`), cara uji
   (`npm run uji:kode`), struktur folder, dan berkas konfigurasi.
2. **Pisahkan dokumen panjang**: panduan deploy, migrasi, pack skill jadi berkas
   sendiri dan ditautkan dari README.
3. **Tulis fakta yang bisa diperiksa**: perintah nyata, nama berkas nyata.
4. **Buang dokumen usang** secara sadar: pindahkan ke `dokumen-lama/` (jangan
   dibiarkan di akar bersama dokumen aktif).
5. **Satu sumber kebenaran**: kalau ada tabel skrip npm, ambil dari `package.json`.
6. **Perbarui bersamaan** dengan perubahan kode di commit yang sama.

## Pitfalls

- README menyebut perintah yang sudah tidak ada → pembaca tersesat.
- Dokumentasi menyalin isi kode (cepat basi) alih-alih menjelaskan cara pakai.
- Dokumen di folder yang sama dengan laporan lama → tidak jelas mana yang aktif.
- Menulis "sudah sempurna" tanpa menyebut cara uji.
- Dokumentasi tidak pernah dibaca karena terlalu panjang (100+ halaman).

## Verification

- Ikuti README dari nol di folder bersih: bot bisa dijalankan/diuji.
- Semua perintah di README benar-benar ada di `package.json`/`tools/`.
- Dokumen aktif di akar repo < 20 berkas; sisanya di `dokumen-lama/`.
