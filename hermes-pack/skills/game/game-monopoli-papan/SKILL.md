---
name: game-monopoli-papan
description: Monopoli: properti, sewa, dan uang tetap seimbang
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, M, o, n, o, p, o, l, i, ,,  , P, r, o, p, e, r, t, i, ,,  , S, e, w, a, ,,  , E, k, o, n, o, m, i, ,,  , P, a, p, a, n, ]]
    related_skills: [ekonomi-bot, game-ludo-giliran]
---

# Monopoli (properti & sewa)

## When to Use

- Mengelola monopoli (`lib/monopoli-inti.js`, `lib/game-monopoli.js`).
- Uang pemain bisa minus, sewa tidak terbayar, atau papan tidak akurat.
- Perlu lelang/bangkrut yang jelas.

## Procedure

1. **Papan tetap** (jumlah kotak, nama properti, harga) disimpan sebagai data, bukan
   ditulis ulang di fungsi render.
2. **Transaksi atomik**: pindahkan uang pemain → pemilik dalam satu langkah; kalau
   uang tidak cukup, tandai bangkrut, jangan biarkan saldo minus.
3. **Sewa mengikuti aturan**: besaran berbeda untuk properti yang dimiliki satu
   kelompok penuh / sudah dibangun.
4. **Giliran**: lempar dadu, jalan, selesaikan aksi, baru pindah pemain. Jangan
   pindah giliran sebelum aksi selesai.
5. **Bangkrut** → aset dikembalikan ke bank/pemilik, pemain keluar dari urutan,
   game lanjut sampai satu pemain tersisa.
6. **Tampilkan saldo & properti** pemain aktif; di layar HP pakai ringkasan, bukan
   tabel 40 baris.

## Pitfalls

- Saldo minus karena sewa dipotong tanpa cek.
- Harga disimpan di dua tempat (data & render) → tidak sinkron.
- Pindah giliran sebelum pemain memutuskan beli/lewat → aksi tertinggal.
- Tidak ada cara keluar (pemain pasif) → game menggantung.
- Kontrol memakai poll untuk "beli/lewat".

## Verification

- Beli properti: saldo berkurang tepat sebesar harga, properti tercatat.
- Mendarat di properti orang: sewa masuk ke pemilik, bukan hilang.
- Pemain bangkrut keluar dari urutan tanpa menghentikan game.
- Papan tetap 100% sama dengan data (uji otomatis).
