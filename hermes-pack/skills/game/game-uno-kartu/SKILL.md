---
name: game-uno-kartu
description: UNO: kartu, warna, dan aturan khusus tanpa kacau
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, U, N, O, ,,  , K, a, r, t, u, ,,  , W, a, r, n, a, ,,  , A, t, u, r, a, n, K, h, u, s, u, s, ,,  , M, u, l, t, i, p, l, a, y, e, r, ]]
    related_skills: [mabar-grup, game-monopoli-papan]
---

# UNO (kartu & aturan)

## When to Use

- Mengelola UNO (`lib/uno.js`, `lib/uno2.js`, `lib/uno-gambar.js`).
- Kartu tidak bisa dimainkan, warna tidak berubah setelah kartu wild.
- Aturan khusus (+2, +4, skip, reverse) tidak konsisten.

## Procedure

1. **Aturan tetap** sesuai UNO aslinya: cocokkan warna **atau** angka/simbol;
   wild bisa dimainkan kapan saja; +4 hanya sah bila tidak ada kartu sewarna.
   Tetapkan satu varian dan pakai konsisten (stacking +2 boleh/tidak).
2. **Wild menentukan warna**: setelah kartu wild dimainkan, pemain memilih warna,
   dan warna itu dipakai sampai berubah lagi.
3. **Efek berantai**: skip → pemain berikutnya hilang giliran; reverse → arah
   berbalik (dengan 2 pemain = seperti skip); +2/+4 → pemain berikutnya ambil kartu.
4. **Tangan pemain dirahasiakan**: jangan pernah mengirim susunan kartu pemain lain.
5. **Kartu habis = menang**, hitung poin bila ingin skor lanjutan.
6. **Gambar kartu** diturunkan dari state; satu sumber kebenaran.
7. **Kontrol tombol**: mainkan, ambil, pilih warna. Bukan poll.

## Pitfalls

- Wild tidak mengubah warna aktif → kartu berikutnya tidak bisa dimainkan.
- Reverse dengan 2 pemain tidak menangani kasus khusus.
- +4 diizinkan padahal pemain punya warna yang diminta → curang.
- Menampilkan kartu pemain lain di teks grup (bocor).
- Tumpukan buang (discard) tidak diperbarui saat tumpukan ambil habis.

## Verification

- Uji 20 langkah: setiap kartu yang dimainkan benar-benar sah.
- Wild → warna berubah, kartu sewarna bisa dimainkan.
- Kartu ambil habis → tumpukan buang dikocok ulang, game jalan terus.
- Tangan pemain lain tidak pernah terlihat di pesan.
