---
name: game-biliar-fisika
description: Biliar: sudut, gesekan, dan deteksi masuk lubang
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, B, i, l, i, a, r, ,,  , F, i, s, i, k, a, ,,  , S, u, d, u, t, ,,  , L, u, b, a, n, g, ,,  , C, a, n, v, a, s, ]]
    related_skills: [game-arena-bot, sfx-game]
---

# Biliar (fisika & aturan)

## When to Use

- Mengelola biliar (`lib/biliar-inti.js`, `lib/game-biliar.js`).
- Bola menembus dinding, berhenti sendiri, atau masuk lubang tapi tidak dihitung.
- Sudut bidik tidak sesuai arah tarikan.

## Procedure

1. **Inti fisika di satu tempat** (`pabrikBiliar`): posisi, kecepatan, tumbukan
   bola-bola, tumbukan dinding, gesekan.
2. **Gesekan per langkah** (mis. kecepatan × 0,98) dan hentikan bola saat kecepatan
   di bawah ambang — jangan berhenti mendadak.
3. **Tumbukan dinding**: balik komponen kecepatan dan koreksi posisi agar bola tidak
   menempel/keluar satu piksel.
4. **Deteksi lubang**: jarak pusat bola ke pusat lubang < radius lubang; hitung
   sekali saja, lalu keluarkan bola dari meja.
5. **Arah bidik dari tarikan**: vektor = (posisi kursor − posisi bola), bukan
   kebalikannya. Uji dengan tarikan ke kanan → bola ke kiri (atau sesuai desain).
6. **Aturan main** (giliran, bola putih masuk = foul) harus eksplisit dan konsisten.

## Pitfalls

- Langkah simulasi tidak tetap (frame-dependent) → kecepatan beda di HP cepat/lambat.
- Cek tumbukan hanya di pusat bola → bola saling menembus.
- Bola berhenti terlalu cepat karena gesekan terlalu besar → tidak terasa seperti biliar.
- Lubang dihitung berkali-kali → skor melonjak.
- Papan digambar ulang dengan ukuran berbeda → koordinat meleset.

## Verification

- Tembak lurus ke dinding: bola memantul dengan sudut yang benar, tidak keluar meja.
- Tembak ke lubang: bola masuk tepat satu kali, giliran berpindah.
- Biarkan 10 detik: semua bola berhenti, tidak ada yang bergetar di dinding.
