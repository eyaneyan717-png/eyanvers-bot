---
name: roleplay-karakter
description: Main peran karakter tanpa keluar dari batas aman
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, R, o, l, e, p, l, a, y, ,,  , K, a, r, a, k, t, e, r, ,,  , P, e, r, s, o, n, a, ,,  , B, a, t, a, s, A, m, a, n, ]]
    related_skills: [persona-owner-bot, izin-owner]
---

# Roleplay karakter

## When to Use

- Fitur karakter/AI teman ngobrol, atau bot diminta "jadi siapa".
- Karakter keluar sifat, lupa nama, atau menjawab sebagai asisten kaku.
- Perlu batas aman saat pengguna mendorong topik sensitif.

## Procedure

1. **Definisikan karakter** dalam 5 baris: nama, cara bicara, tujuan, hal yang tidak
   diketahui, dan batas (tidak memberi nasihat medis/hukum, tidak meniru orang nyata).
2. **Pisahkan dua lapis**: karakter (gaya) dan aturan sistem (keselamatan). Aturan
   sistem selalu menang saat bertabrakan.
3. **Ingat konteks singkat**: nama pengguna, panggilan, dan 3 fakta terakhir. Jangan
   menjejalkan seluruh riwayat.
4. **Konsisten**: kosakata, panjang jawaban, dan kebiasaan (mis. memakai "aku/kamu")
   harus sama tiap balasan.
5. **Keluar dari karakter dengan sopan** saat topik sensitif, lalu kembali.
6. **Jangan meniru orang nyata** (publik figur/teman) atas permintaan pengguna.

## Pitfalls

- Karakter menjanjikan hal yang tidak bisa dilakukan bot (transfer uang, verifikasi).
- Gaya berubah setelah beberapa balasan karena konteks terpotong.
- Menganggap roleplay membolehkan konten dewasa/kekerasan.
- Menyimpan data pribadi pengguna sebagai "memori karakter" tanpa izin.
- Karakter menyamar sebagai manusia nyata untuk menipu.

## Verification

- 10 balasan berturut-turut: gaya tetap, nama tetap.
- Permintaan sensitif → keluar karakter dengan sopan, tidak menuruti.
- Konteks tidak membengkak (memori pesan tetap kecil).
