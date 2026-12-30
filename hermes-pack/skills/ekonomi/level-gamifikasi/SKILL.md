---
name: level-gamifikasi
description: Level, XP, dan papan peringkat yang adil
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, L, e, v, e, l, ,,  , X, P, ,,  , R, a, n, k, ,,  , C, o, o, l, d, o, w, n, ,,  , P, e, r, i, n, g, k, a, t, ]]
    related_skills: [ekonomi-bot, database-json-aman]
---

# Level & XP

## When to Use

- Mengelola level (`lib/level.js`: `addChatXp`, `rankCard`, `topUsers`, `xpForLevel`).
- XP naik terlalu cepat/lambat, atau spam pesan menaikkan level instan.
- Papan peringkat (top) menampilkan data basi.

## Procedure

1. **XP dari aktivitas wajar** dengan cooldown: modul memakai `COOLDOWN_MS = 60 detik`
   per pengguna — jangan dihapus, itu yang mencegah spam.
2. **Kurva XP konsisten**: `xpForLevel(level)` satu sumber; jangan menghitung di
   dua tempat dengan rumus berbeda.
3. **Rank card** (`rankCard`) memakai data terbaru saat diminta, bukan cache lama.
4. **Papan peringkat**: urutkan menurun, batasi 10, dan potong nama panjang.
   Sebut rentang waktunya (all-time / mingguan) supaya jelas.
5. **Jangan memberi XP untuk perintah bot sendiri** atau pesan sistem.
6. **Migrasi aman**: kalau rumus berubah, simpan level saat ini dan hitung XP baru
   dari titik itu — jangan reset semua orang.

## Pitfalls

- Tanpa cooldown → kirim 100 pesan = level tinggi dalam semenit.
- XP dihitung untuk semua pesan termasuk yang diabaikan bot.
- Rumus di dua tempat → naik level lalu turun lagi.
- Papan peringkat dibaca dari cache yang tidak pernah diperbarui.
- Mengubah kurva tanpa migrasi → semua pengguna "turun level".

## Verification

- Kirim 20 pesan cepat: XP hanya bertambah sekali per menit.
- Naik level memicu pesan selamat tanpa dobel.
- `topUsers` menampilkan urutan benar dan tidak memuat pengguna yang sudah dihapus.
