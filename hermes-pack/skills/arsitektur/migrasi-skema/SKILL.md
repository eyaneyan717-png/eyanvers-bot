---
name: migrasi-skema
description: Ubah struktur data lama tanpa kehilangan data pengguna
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, M, i, g, r, a, s, i, ,,  , S, k, e, m, a, ,,  , V, e, r, s, i, D, a, t, a, ,,  , B, a, c, k, u, p, ,,  , K, o, m, p, a, t, i, b, i, l, i, t, a, s, ]]
    related_skills: [database-json-aman, backup-restore-otomatis]
---

# Migrasi skema data

## When to Use

- Struktur `db.json` berubah (field baru, nama field berubah, tipe berubah).
- Setelah update, bot error karena data lama tidak sesuai bentuk baru.
- Perlu memindahkan data antar-versi dengan aman.

## Procedure

1. **Beri versi pada data** (`schema: 2`). Setiap perubahan bentuk menaikkan versi.
2. **Tulis migrasi bertahap**: v1 → v2 → v3, masing-masing fungsi kecil dan idempoten.
   Jangan satu fungsi raksasa yang menebak bentuk data.
3. **Cadangkan dulu** (`database/cadangan/…`) dan **jangan menimpa cadangan lama**.
4. **Migrasi di salinan**: uji pada hasil cadangan, bandingkan jumlah entri & sampel.
5. **Tulis atomik** setelah migrasi sukses (tmp → rename), lalu simpan versi baru.
6. **Kompatibilitas baca**: sementara, kode baru harus bisa membaca data lama
   (field hilang → nilai default), supaya rollback tetap aman.
7. **Catat** migrasi mana yang sudah jalan, agar tidak diulang.

## Pitfalls

- Migrasi berjalan dua kali → data terduplikasi atau rusak.
- `JSON.parse` gagal lalu berkas kosong ditulis → semua data hilang.
- Mengubah tipe (string → number) tanpa memeriksa nilai lama ("1.000" jadi `NaN`).
- Tidak ada cadangan sebelum migrasi.
- Menghapus field lama sebelum semua pembaca diperbarui.

## Verification

- Uji dengan data contoh v1: setelah migrasi jadi v2, jumlah entri sama.
- Jalankan migrasi dua kali: hasil identik (idempoten).
- Rollback ke versi kode lama masih bisa membaca data hasil migrasi.
- `node tools/uji-migrasi-hermes.js` tetap hijau.
