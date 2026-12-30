---
name: impor-csv
description: Impor data massal dari CSV tanpa merusak database
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, I, m, p, o, r, ,,  , C, S, V, ,,  , V, a, l, i, d, a, s, i, ,,  , D, u, p, l, i, k, a, t, ,,  , B, a, t, c, h, ]]
    related_skills: [database-json-aman, migrasi-skema]
---

# Impor CSV / data massal

## When to Use

- Memasukkan daftar pengguna/harga/soal dari spreadsheet ke bot.
- Impor menghasilkan data ganda atau gagal di tengah.
- Perlu mengulang impor tanpa menduplikasi.

## Procedure

1. **Baca header & contoh 5 baris dulu**, konfirmasi nama kolom yang dibutuhkan.
2. **Validasi per baris**: field wajib, tipe, rentang; kumpulkan baris bermasalah
   beserta nomor barisnya, jangan hentikan seluruh proses karena satu baris.
3. **Kunci unik** per entri (id/nomor) untuk mencegah duplikat saat impor diulang.
4. **Impor per batch** (mis. 200 baris) dengan backup database sebelum mulai.
5. **Laporkan ringkasan**: berhasil, dilewati, gagal (beserta alasannya).
6. **Uji di salinan database** dulu; baru terapkan ke data nyata.
7. **Encoding**: pastikan UTF-8; buang BOM dan baris kosong di akhir berkas.

## Pitfalls

- Pemisah kolom `;` vs `,` → semua kolom jadi satu.
- Angka dengan pemisah ribuan (`1.000`) terbaca 1.
- Baris dengan tanda kutip berisi koma merusak parsing sederhana.
- Impor diulang → entri dobel.
- Menimpa database tanpa cadangan.

## Verification

- Impor 500 baris: ringkasan cocok (500 berhasil / 0 gagal).
- Jalankan impor dua kali: tidak ada duplikat.
- Baris rusak dilaporkan dengan nomor baris, sisanya masuk.
- Database bisa dipulihkan dari cadangan sebelum impor.
