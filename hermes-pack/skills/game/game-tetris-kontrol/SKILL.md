---
name: game-tetris-kontrol
description: Tetris: jatuh, putar, dan bersihkan baris dengan benar
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, e, t, r, i, s, ,,  , K, o, n, t, r, o, l, ,,  , B, a, r, i, s, ,,  , S, k, o, r, ,,  , H, T, M, L, ]]
    related_skills: [game-arena-bot, game-ular-tangga]
---

# Tetris (kontrol & skor)

## When to Use

- Mengelola tetris (`lib/game-tetris.js`, `lib/tetris-inti.js`).
- Blok tidak berputar, baris tidak hilang, atau skor tidak bertambah.
- Perlu mini-papan "berikutnya" dan "simpan".

## Procedure

1. **Pisahkan inti dari tampilan**: `lib/tetris-inti.js` menangani papan, rotasi,
   deteksi tumbukan, pembersihan baris; tampilan hanya menggambar.
2. **Rotasi dengan uji dinding (wall kick)**: kalau hasil putar bertabrakan, geser
   satu sel; kalau tetap gagal, batalkan putaran.
3. **Bersihkan baris penuh sekaligus**, lalu turunkan semua blok di atasnya; hitung
   skor bertingkat (1/2/3/4 baris).
4. **Kontrol tombol**: kiri, kanan, putar, jatuh cepat, simpan. Bukan poll.
5. **Kecepatan naik bertahap** berdasarkan level, dengan batas minimum jeda supaya
   tetap bisa dimainkan.
6. **Game over jelas**: tampilkan skor akhir + tombol main lagi.

## Pitfalls

- Rotasi mengubah ukuran matriks tanpa menyesuaikan posisi → blok "melompat".
- Menghapus baris dari atas ke bawah → sisa baris bergeser salah.
- Timer tetap berjalan setelah game over → blok terus turun di latar.
- Mini-papan (`.mini`) tidak diperbarui setelah simpan blok.
- Kontrol dikirim sebagai poll → tidak berfungsi sebagai perintah.

## Verification

- Uji rotasi di dinding kiri/kanan: tidak ada blok menembus batas.
- Buat 4 baris penuh: semuanya hilang, skor naik sesuai aturan.
- Game over menghentikan timer (tidak ada blok baru setelahnya).
