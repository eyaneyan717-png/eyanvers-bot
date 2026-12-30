---
name: game-tebak-kata
description: Tebak kata/emoji: petunjuk jelas, jawaban tidak bocor
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, e, b, a, k, K, a, t, a, ,,  , K, u, i, s, ,,  , P, e, t, u, n, j, u, k, ,,  , J, a, w, a, b, a, n, ,,  , G, r, u, p, ]]
    related_skills: [game-kuis-online, mabar-grup]
---

# Tebak kata & tebak emoji

## When to Use

- Game tebak kata, tebak emoji, atau tebak lagu (`lib/games.js`, `lib/games2.js`).
- Jawaban muncul di pesan sebelum waktunya.
- Peserta bingung karena petunjuk terlalu samar.

## Procedure

1. **Bank soal lokal** berisi: petunjuk, jawaban, alias jawaban yang diterima.
2. **Jangan kirim jawaban** di teks pertanyaan (termasuk di metadata/kutipan).
3. **Normalisasi jawaban** sebelum dibandingkan: huruf kecil, tanpa spasi ganda,
   tanpa tanda baca; terima beberapa ejaan wajar.
4. **Batas waktu** per soal (mis. 45 detik) dan satu kesempatan per peserta,
   atau kesempatan terbatas — tentukan dan tampilkan.
5. **Petunjuk tambahan** setelah separuh waktu, bukan di awal.
6. **Skor** diberikan ke penjawab benar pertama; sebut siapa yang menang.
7. **Ronde berikutnya** memakai soal berbeda; hindari soal yang baru dipakai.

## Pitfalls

- Jawaban muncul di nama berkas/gambar soal → peserta menemukannya.
- Normalisasi terlalu longgar → jawaban salah diterima.
- Waktu habis tapi game tidak lanjut → grup menunggu.
- Soal ambigu (banyak jawaban benar) → peserta berdebat.
- Mengulang soal yang sama dalam satu sesi.

## Verification

- 10 soal: tidak ada jawaban di teks pertanyaan; tidak ada duplikat.
- Jawaban salah ditolak, jawaban benar (variasi ejaan) diterima.
- Waktu habis → pengumuman jawaban + ronde berhenti rapi.
