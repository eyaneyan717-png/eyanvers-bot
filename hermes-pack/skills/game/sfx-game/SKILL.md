---
name: sfx-game
description: Semua game wajib bersuara: pola SFX yang konsisten
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, S, F, X, ,,  , A, u, d, i, o, ,,  , G, a, m, e, ,,  , W, e, b, A, u, d, i, o, ,,  , M, u, t, e, ]]
    related_skills: [game-arena-bot, stiker-klip-wa]
---

# SFX untuk semua game

## When to Use

- Menambah game baru tanpa suara → melanggar aturan proyek ini.
- Suara dobel, telat, atau tidak ada di HP.
- Perlu tombol mute yang benar-benar berfungsi.

## Procedure

1. **Satu modul SFX bersama**, bukan salinan di tiap game: semua game memanggil
   fungsi yang sama (klik, langkah, menang, kalah).
2. **Sintesis di klien** (WebAudio: osilator pendek) supaya tidak butuh berkas
   eksternal — penting karena halaman sering dibuka tanpa jaringan.
3. **Bunyi harus dipicu interaksi pengguna** (klik/tap); browser modern memblokir
   audio otomatis (autoplay) sebelum ada interaksi.
4. **Bangun AudioContext setelah interaksi pertama**, jangan di halaman load.
5. **Mute**: satu tombol/sakelar, pilihan disimpan (localStorage), berlaku untuk
   semua jenis bunyi.
6. **Volume rendah & pendek** (≤ 200 ms) supaya tidak mengganggu.

## Pitfalls

- Mengandalkan berkas mp3 dari CDN → senyap di preview tanpa jaringan.
- Memanggil `new Audio()` berkali-kali → suara bertumpuk dan berderit.
- Tidak menangani `AudioContext` yang `suspended` → tidak ada bunyi sama sekali.
- Mute hanya menyembunyikan tombol, tapi suara tetap jalan.
- Efek suara panjang (2 detik) pada setiap klik.

## Verification

- `node tools/uji-sfx-semua.js` → semua game terdaftar punya SFX.
- Di HP: klik pertama sudah berbunyi (setelah interaksi), mute langsung senyap.
- Tidak ada bunyi yang tertinggal saat game selesai/ditutup.
