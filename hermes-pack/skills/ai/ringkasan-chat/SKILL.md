---
name: ringkasan-chat
description: Ringkas percakapan panjang tanpa kehilangan poin penting
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, R, i, n, g, k, a, s, a, n, ,,  , K, o, n, t, e, k, s, ,,  , T, o, k, e, n, ,,  , C, h, a, t, ,,  , P, o, i, n, ]]
    related_skills: [konteks-hemat-token, persona-owner-bot]
---

# Ringkasan percakapan

## When to Use

- Pengguna minta ringkasan percakapan grup, atau bot perlu konteks dari banyak pesan.
- Ringkasan kehilangan keputusan penting atau salah menyebut pelaku.
- Konteks terlalu panjang sampai melebihi batas model.

## Procedure

1. **Tentukan tujuan ringkasan** lebih dulu: keputusan, tugas, atau topik? Ringkasan
   tanpa tujuan jadi daftar kalimat acak.
2. **Saring sebelum meringkas**: buang sapaan, stiker, dan pesan sistem. Ambil
   pesan yang memuat keputusan, angka, tenggat, dan nama.
3. **Struktur keluaran**: (a) topik utama, (b) keputusan, (c) tugas + siapa,
   (d) yang masih terbuka.
4. **Jangan menambah fakta** yang tidak ada di percakapan; kalau ambigu, tulis
   "belum jelas".
5. **Batas panjang**: sekitar 5–10 butir; kalau lebih, ringkas lagi.
6. **Sebut rentang** ("ringkasan 40 pesan terakhir, 14:00–15:30 WIB").

## Pitfalls

- Meringkas dengan model tanpa menyebut rentang → pengguna mengira seluruh riwayat.
- Menyebut pelaku salah karena pesan dikutip (bukan ditulis) oleh orang lain.
- Membuang angka/tenggat karena dianggap detail.
- Memasukkan opini model sebagai "kesepakatan grup".
- Meminta ringkasan dari 5.000 pesan sekaligus → mahal dan terpotong.

## Verification

- Ringkasan 40 pesan: semua keputusan & tenggat yang ada ikut tercantum.
- Tidak ada pelaku yang salah; bandingkan 3 sampel manual.
- Panjang ringkasan wajar (≤ 10 butir) dan bisa dibaca di HP.
