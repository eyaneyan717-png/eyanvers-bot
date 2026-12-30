---
name: game-kuis-online
description: Kuis: bank soal lokal, tanpa duplikat, tanpa jawaban bocor
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, K, u, i, s, ,,  , B, a, n, k, S, o, a, l, ,,  , D, e, d, u, p, ,,  , S, o, a, l, O, n, l, i, n, e, ,,  , S, k, o, r, ]]
    related_skills: [teks-jadi-gambar, fakta-live]
---

# Kuis (bank soal & validasi)

## When to Use

- Mengelola kuis (`lib/kuis-online.js`, `lib/kuis-online.js` punya `BANK`, `PETA`,
  `ambilSoal`, `jenisTersedia`, `bersih`, `bankLokal`).
- Soal yang sama muncul berulang, atau jawaban sudah terlihat di pertanyaan.
- Sumber online mati dan kuis tidak bisa jalan.

## Procedure

1. **Selalu punya bank lokal** sebagai cadangan; sumber online (`api.siputzx.my.id`)
   bisa mati kapan saja. Kuis tidak boleh bergantung hanya pada jaringan.
2. **Deduplikasi soal** memakai kunci normalisasi (huruf kecil, tanpa tanda baca) —
   ada `bersih` untuk itu.
3. **Jangan bocorkan jawaban**: jawaban hanya dikirim setelah pengguna menjawab atau
   waktu habis, bukan di teks pertanyaan.
4. **Acak pilihan** setiap kali, dan catat indeks jawaban yang benar **setelah**
   diacak.
5. **Batas waktu** per soal (mis. 30 detik), satu jawaban per pengguna, skor jelas.
6. **Validasi soal online**: buang soal tanpa 4 pilihan, tanpa jawaban, atau teks
   kosong/HTML mentah.

## Pitfalls

- Menyimpan soal yang salah tipe (bukan pilihan ganda) → kuis tidak bisa dijawab.
- Jawaban benar di indeks tetap padahal pilihan diacak → jawaban selalu salah.
- Soal duplikat dalam satu sesi → peserta bosan dan curiga bot rusak.
- Sumber online lambat → kuis menggantung tanpa pesan.
- Menampilkan seluruh jawaban setelah waktu habis ke semua grup (bocor untuk ronde
  berikutnya).

## Verification

- 10 soal berturut-turut: tidak ada duplikat dalam satu sesi.
- Sumber online dimatikan → kuis tetap jalan dari bank lokal.
- Jawaban benar diterima, jawaban salah ditolak, skor sesuai.
