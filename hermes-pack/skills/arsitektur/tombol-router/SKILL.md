---
name: tombol-router
description: Rutekan id tombol ke perintah dengan cara yang benar
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, o, m, b, o, l, ,,  , R, o, u, t, e, r, ,,  , P, r, e, f, i, x, ,,  , P, a, r, a, m, s, ,,  , H, a, n, d, l, e, r, ]]
    related_skills: [menu-registry, pesan-interaktif]
---

# Router tombol (id → perintah)

## When to Use

- Tombol yang ditekan harus menjalankan perintah tertentu.
- Tombol dengan parameter (mis. pilih kategori) tidak membawa datanya.
- Ada tombol yang ditekan tapi bot diam.

## Procedure

1. **Pakai `lib/tombol-router.js`**: `ambilIdTombol` (ambil id dari beberapa bentuk
   payload), `rute` (jalankan), `hanyaAngka`, `buka`, `dariParams`, `tempelkanKeM`.
2. **Prefix diambil dari konfigurasi** (`config.prefix`, default `.`) — jangan
   menulis "." langsung di kode.
3. **Id tombol = perintah + parameter** yang bisa dibaca ulang; jangan menyimpan
   state tersembunyi hanya di id (id bisa dipakai ulang setelah restart).
4. **Normalisasi**: `hanyaAngka` untuk payload angka; `dariParams` untuk memecah
   `aksi:kategori:3`.
5. **Tempelkan ke `m`** (`tempelkanKeM`) supaya handler menerima konteks yang sama
   seperti perintah teks (pengirim, chat, quoted).
6. **Id tak dikenal → balasan sopan** ("menu sudah kedaluwarsa"), bukan diam.

## Pitfalls

- Menebak bentuk payload (string vs objek) → tombol tidak terbaca.
- Id tombol memuat spasi/emoji → tidak match.
- Handler tombol berbeda jalur dari handler teks → perilaku tidak konsisten.
- Menyimpan objek besar di id (base64 state) → id kepanjangan dan ditolak.
- Tombol lama setelah kode berubah → tidak ada handler; beri pesan kedaluwarsa.

## Verification

- Tekan 5 tombol berbeda → semuanya menjalankan perintah yang benar.
- Tombol dengan parameter membawa nilai yang tepat.
- Id palsu → pesan "kedaluwarsa", bot tidak crash.
- `node tools/uji-tombol.js` hijau.
