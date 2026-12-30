---
name: turnamen-grup
description: Turnamen antar grup: bagan, jadwal, dan juara
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, u, r, n, a, m, e, n, ,,  , B, a, g, a, n, ,,  , J, a, d, w, a, l, ,,  , J, u, a, r, a, ,,  , G, r, u, p, ]]
    related_skills: [mabar-grup, game-kuis-online]
---

# Turnamen grup

## When to Use

- Mengadakan lomba (kuis, tebak kata, game cepat) dengan banyak peserta.
- Perlu bagan/peringkat dan jadwal pertandingan.
- Peserta tidak hadir sehingga bagan macet.

## Procedure

1. **Format ditentukan di awal**: sistem gugur atau poin. Tulis di pengumuman:
   jumlah ronde, waktu tiap ronde, cara menang.
2. **Pendaftaran dengan batas**: kumpulkan peserta sampai batas waktu, lalu kunci
   daftar. Jangan menerima peserta baru di tengah bagan.
3. **Bagan disimpan sebagai data** (pasangan + pemenang), bukan dihitung ulang
   tiap render.
4. **Walkover**: peserta tidak hadir dalam batas waktu → kalah otomatis, bagan
   lanjut. Tanpa aturan ini turnamen menggantung.
5. **Skor dicatat sekali** per pertandingan (idempoten).
6. **Juara diumumkan** dengan rekap skor; simpan hasil ke database.

## Pitfalls

- Bagan dihitung ulang dari daftar peserta yang berubah → pasangan berubah.
- Tidak ada aturan walkover → satu orang tidak hadir menghentikan semua.
- Peserta mendaftar dua kali (nomor sama, dua akun) → curang.
- Skor dihitung dua kali karena moderator mengirim ulang.
- Turnamen tanpa batas waktu → tidak pernah selesai.

## Verification

- 8 peserta: bagan 3 ronde selesai, juara diumumkan.
- Satu peserta tidak hadir → walkover, ronde lanjut.
- Skor akhir konsisten dengan hasil tiap pertandingan.
- Turnamen bisa dimulai lagi setelah selesai tanpa restart bot.
