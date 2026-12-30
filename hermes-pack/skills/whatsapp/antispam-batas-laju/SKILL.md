---
name: antispam-batas-laju
description: Redam spam dan flood tanpa memblokir pengguna wajar
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Antispam, RateLimit, Mute, Grup]
related_skills: [ops-bot-wa, alat-grup]
---
# Antispam & batas laju (lib/antispam.js)

## When to Use

- Bot dibanjiri pesan berulang, sticker spam, atau perintah bertubi-tubi.
- Perlu perilaku bawaan: jendela 10 detik, maksimal 8 pesan, mute 5 menit.
- Ada keluhan "orang wajar malah kena mute".

## Procedure

1. **Pakai modul yang sudah ada**, jangan bikin penghitung baru:
   `const { check, isMuted, reset, WINDOW, MAX_MSG, MUTE_TIME } = require('../lib/antispam')`.
   - `check(pengirim, idGrup)` → hitung dalam jendela; lewat batas → mute.
   - `isMuted(pengirim, idGrup)` → periksa sebelum memproses perintah.
   - `reset(pengirim, idGrup)` → lepaskan mute (dipakai owner).
2. **Batasi per grup + per pengirim.** Kalau hanya per pengirim, bot tetap bisa
   dihujani 20 orang sekaligus di satu grup.
3. **Mute, bukan blokir permanen.** Beri tahu pengguna batas waktunya dan cara
   menunggu; jangan diamkan tanpa penjelasan.
4. **Lewatkan pesan penting**: owner, admin grup, dan pesan berisi perintah darurat
   tidak boleh terkena dampak yang sama.
5. **Perintah owner untuk reset** harus ada, kalau tidak orang bisa terkunci selamanya
   karena salah kirim beruntun.
6. Uji dengan skenario nyata: 8 pesan cepat (lolos), pesan ke-9 (kena), tunggu,
   kembali bisa.

## Pitfalls

- Menghitung semua pesan termasuk yang diabaikan → mute menumpuk.
- Menyimpan hitungan di memori proses tanpa kunci grup → satu grup memengaruhi
  grup lain.
- Menaikkan batas terus-menerus sampai antispam tidak berbuat apa-apa.
- Mute tanpa perintah `reset` → pengguna mengira bot rusak.
- Memakai poll sebagai media "peringatan" — kontrol dan peringatan tetap pesan/tombol.

## Verification

- Kirim 9 pesan cepat di grup uji → pesan ke-9 kena batas, bukan 1–8.
- Setelah `MUTE_TIME`, perintah kembali dilayani tanpa restart bot.
- Owner bisa `reset` dan pengguna langsung aktif lagi.
- `npm run uji:kode` tetap hijau.
