---
name: data-sensitif
description: Samarkan dan lindungi data pribadi di bot
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, P, r, i, v, a, s, i, ,,  , M, a, s, k, i, n, g, ,,  , H, a, s, h, ,,  , N, o, m, o, r, ,,  , D, a, t, a, P, r, i, b, a, d, i, ]]
    related_skills: [rahasia-aman, izin-owner]
---

# Data pribadi & penyamaran

## When to Use

- Log/daftar menampilkan nomor telepon, nama, atau isi pesan pengguna.
- Perlu menampilkan data ke owner tanpa membocorkan detail.
- Menyimpan data pribadi baru di database.

## Procedure

1. **Kumpulkan seperlunya**: hanya simpan yang dipakai fitur. Nomor lengkap hanya
   bila memang diperlukan untuk kirim pesan.
2. **Samarkan saat ditampilkan**: `6281****1234` (awal + akhir), nama panjang
   dipotong. Untuk id internal, pakai hash pendek yang stabil.
3. **Hash untuk pembanding**: kalau perlu mencocokkan tanpa menyimpan aslinya,
   pakai hash + salt; jangan hash tanpa salt untuk data sedikit (bisa ditebak).
4. **Jangan cetak payload mentah** ke log; saring field sensitif dulu.
5. **Hak akses**: tampilan penuh hanya untuk owner, dan tetap lewat perintah
   berizin (`izin-owner`).
6. **Hapus atas permintaan**: sediakan cara menghapus data pengguna dari database.

## Pitfalls

- Log debug mencetak seluruh objek pesan (berisi nomor + isi chat).
- Menampilkan nomor lengkap di grup "biar jelas".
- Hash tanpa salt pada ruang nomor kecil → bisa dibalik dengan brute force.
- Menyimpan data pribadi tanpa alasan jelas ("siapa tahu perlu").
- Backup berisi data pribadi diunggah ke tempat publik.

## Verification

- `grep` log: tidak ada nomor lengkap (pola `6283[0-9]{8,}`) selain di tempat yang
  memang disengaja.
- Tampilan daftar pengguna menyamarkan nomor.
- Perintah hapus data benar-benar menghapus entri (uji di salinan database).
