---
name: kartu-skor-gambar
description: Rank card dan kartu skor yang rapi di HP
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, R, a, n, k, C, a, r, d, ,,  , K, a, r, t, u, ,,  , S, k, o, r, ,,  , G, a, m, b, a, r, ,,  , L, e, v, e, l, ]]
    related_skills: [teks-jadi-gambar, level-gamifikasi]
---

# Kartu skor & rank card

## When to Use

- Perintah profil/peringkat menghasilkan gambar kartu (`lib/level.js: rankCard`).
- Kartu terpotong, nama panjang meluber, atau angka tidak sejajar.
- Ingin konsisten dengan tema terang proyek ini.

## Procedure

1. **Tata letak tetap**: avatar kiri atas, nama + level, bilah XP, lalu statistik.
   Semua elemen punya kotak yang jelas.
2. **Nama panjang dipotong** dengan elipsis (maks ~18 karakter) — jangan mengecilkan
   font sampai tak terbaca.
3. **Angka rata kanan**, label rata kiri, satu font peran (angka vs teks).
4. **Warna tema terang**: latar terang, teks gelap, satu warna aksen. Tanpa gradient
   mesh/glow/emoji bertebaran.
5. **Ukuran kanvas** lebar 800–1000 px; hasil dikompres agar < batas kirim.
6. **Kartu skor game** (kuis, catur, biliar): tampilkan skor akhir + pemenang jelas.

## Pitfalls

- Lebar kanvas dihitung dari teks terpanjang → kartu berubah ukuran tiap pengguna.
- Menaruh semua statistik di satu baris → bertumpuk.
- Avatar gagal dimuat → kartu rusak; sediakan kotak inisial sebagai cadangan.
- Emoji di kanvas tidak tergambar (font tidak ada).
- Mengirim PNG 3 MB untuk kartu sederhana.

## Verification

- Uji 3 pengguna (nama pendek, panjang, tanpa avatar): kartu tetap rapi.
- Semua teks terbaca di lebar 360 px.
- Ukuran hasil < 1 MB.
