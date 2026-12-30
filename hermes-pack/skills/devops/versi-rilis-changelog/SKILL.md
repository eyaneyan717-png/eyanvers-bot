---
name: versi-rilis-changelog
description: Catat versi, commit, dan riwayat fitur bot
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, V, e, r, s, i, ,,  , C, o, m, m, i, t, ,,  , C, h, a, n, g, e, l, o, g, ,,  , R, i, l, i, s, ,,  , R, i, w, a, y, a, t, ]]
    related_skills: [deploy-railway, gate-uji-repo]
---

# Versi, commit, dan changelog

## When to Use

- Perlu menampilkan versi bot di `/versi` atau `/info`.
- Menyusun changelog untuk pengguna.
- Laporan bug perlu menyebut versi/commit yang diuji.

## Procedure

1. **Ambil commit dari `lib/versi.js`** (`commit`) — jangan menulis nomor versi
   manual yang cepat basi.
2. **Riwayat fitur ada di `data/fitur-riwayat.js`/`.json`**; tambahkan entri baru
   dengan tanggal dan ringkasan satu baris, jangan menimpa riwayat lama.
3. **Changelog untuk pengguna**: kelompokkan jadi "baru / diperbaiki / dihapus",
   bahasa sederhana, tanpa istilah internal.
4. **Satu commit satu topik** dengan pesan yang menyebut hasil gate (mis. "pack 41/0").
5. **Tag rilis** hanya setelah gate penuh hijau dan deploy berhasil.
6. **Rollback**: simpan commit terakhir yang diketahui baik; cara balik harus tertulis.

## Pitfalls

- Nomor versi dinaikkan tanpa deploy → pengguna melihat versi yang tidak ada.
- Changelog berisi janji fitur yang belum jadi.
- Menyebut "sempurna/tanpa bug" tanpa angka uji.
- Riwayat fitur ditimpa tiap rilis → tidak ada jejak.
- Commit gabungan raksasa yang tidak bisa di-`revert` sebagian.

## Verification

- `/versi` menampilkan commit yang sama dengan `git log --oneline -1`.
- Changelog baru muncul di menu dan bisa dibuka.
- `node tools/cek-menu-lengkap.js` jumlah fitur tidak turun.
