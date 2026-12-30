---
name: game-catur-ai
description: Catur lawan AI: langkah sah dan nilai bidak
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, C, a, t, u, r, ,,  , A, I, ,,  , L, a, n, g, k, a, h, ,,  , E, v, a, l, u, a, s, i, ,,  , M, i, n, i, m, a, x, ]]
    related_skills: [game-arena-bot, rantai-model-fallback]
---

# Catur lawan AI

## When to Use

- Mengelola catur bot (`lib/catur-ai.js`, `lib/chess.js`, `lib/catur-gambar.js`).
- AI mengeluarkan langkah tidak sah atau terlalu mudah/terlalu berat.
- Papan gambar tidak cocok dengan langkah yang dicatat.

## Procedure

1. **Aturan langkah harus benar** sebelum kecerdasan: bidak, skak, skakmat,
   en passant, promosi, castling. Uji dengan posisi yang sudah diketahui.
2. **Evaluasi materi** memakai nilai bidak yang ada di modul
   (`P 100, N 320, B 330, R 500, Q 900, K 20000`) — jangan menulis nilai lain.
3. **Kedalaman terbatas**: kedalaman 2–3 cukup untuk bot chat; ukur waktu. Kalau
   satu langkah > 2 detik, turunkan kedalaman.
4. **AI harus mengembalikan langkah sah**; kalau tidak ada langkah sah → skakmat
   atau remis, bukan crash.
5. **Papan gambar diturunkan dari state**, bukan sebaliknya. Satu sumber kebenaran:
   state notasi (FEN/san) → gambar.
6. **Batas waktu pemain** (mis. 2 menit per langkah) lalu lewati/bubarkan game.

## Pitfalls

- Evaluasi tanpa mempertimbangkan skak → AI mengorbankan raja.
- Kedalaman 5 pada server kecil → event loop macet, bot berhenti membalas.
- Papan digambar dari koordinat berbeda → bidak tampak di kotak salah.
- Promosi bidak tidak ditangani → pion berhenti di baris terakhir.
- Menyimpan state catur di memori bersama antar grup.

## Verification

- Uji 5 posisi: skakmat terdeteksi, remis terdeteksi, langkah tidak sah ditolak.
- Ukur waktu AI: < 2 detik per langkah di kedalaman terpilih.
- Papan gambar cocok dengan state setelah 10 langkah.
