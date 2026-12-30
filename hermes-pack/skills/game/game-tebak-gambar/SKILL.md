---
name: game-tebak-gambar
description: Tebak gambar: petunjuk visual tanpa membocorkan jawaban
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, e, b, a, k, G, a, m, b, a, r, ,,  , G, a, m, b, a, r, ,,  , P, e, t, u, n, j, u, k, ,,  , S, e, n, s, o, r, ,,  , S, k, o, r, ]]
    related_skills: [gambar-pencarian, game-tebak-kata]
---

# Tebak gambar

## When to Use

- Game menampilkan gambar (buram/potongan) dan peserta menebak.
- Jawaban terbaca dari nama berkas/caption.
- Gambar gagal dimuat sehingga ronde tidak bisa jalan.

## Procedure

1. **Sensor dulu**: blur/potong/zoom sebelum dikirim. Jangan kirim gambar utuh
   dengan jawaban di caption.
2. **Nama berkas netral**: `soal-17.webp`, bukan `kucing-oren.webp` — nama berkas
   bocor lewat metadata.
3. **Bank soal lokal** berisi gambar + jawaban + alias, supaya tidak butuh jaringan.
4. **Petunjuk bertingkat**: potongan kecil → lebih besar, sesuai waktu berjalan.
5. **Normalisasi jawaban** (huruf kecil, tanpa tanda baca) dan terima variasi wajar.
6. **Satu jawaban benar** per ronde; ronde berikutnya memakai soal berbeda.
7. **Hadiah skor** hanya untuk penjawab pertama (atau sesuai aturan yang diumumkan).

## Pitfalls

- Blur terlalu ringan → jawaban terlihat jelas.
- Blur terlalu berat → tidak ada yang bisa menebak, ronde mati.
- Metadata EXIF/nama berkas memuat kata kunci jawaban.
- Gambar diambil dari URL publik dengan nama bermakna.
- Soal ambigu (banyak jawaban benar).

## Verification

- Uji 5 soal: tidak ada jawaban di teks/nama berkas/metadata.
- Waktu habis → jawaban diumumkan, ronde lanjut.
- Variasi ejaan jawaban diterima, jawaban salah ditolak.
