---
name: hadiah-harian
description: Hadiah harian & bonus tanpa bisa diklaim berkali-kali
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, H, a, d, i, a, h, ,,  , D, a, i, l, y, ,,  , B, o, n, u, s, ,,  , A, n, t, i, A, b, u, s, e, ,,  , S, t, r, e, a, k, ]]
    related_skills: [ekonomi-bot, premium-akses]
---

# Hadiah harian

## When to Use

- Perintah `daily`/`hadiah`/bonus login.
- Pengguna bisa klaim berkali-kali dengan mengubah jam atau membuka dua chat.
- Streak (hari berturut-turut) tidak konsisten.

## Procedure

1. **Kunci waktu di server**, bukan dari pesan pengguna: simpan `terakhirKlaim`
   dalam milidetik (atau tanggal lokal) per pengguna.
2. **Satu klaim per jendela** (mis. 24 jam atau per tanggal lokal); hitung sisa waktu
   dan tampilkan ("bisa klaim lagi dalam 3 jam 12 menit").
3. **Streak**: kalau klaim berikutnya dalam jendela yang wajar (mis. ≤ 48 jam),
   streak +1; kalau lebih, reset ke 1.
4. **Idempoten**: kalau handler terpanggil dua kali karena pesan ganda, klaim kedua
   harus ditolak.
5. **Bonus naik bertahap** dengan batas atas supaya ekonomi tidak meledak.
6. **Tulis ke database** sebelum mengirim pesan sukses.

## Pitfalls

- Memakai tanggal dari jam perangkat pengguna → dimanipulasi.
- Reset tengah malam UTC → pengguna WIB bingung (reset jam 7 pagi).
- Hadiah diberikan sebelum data tersimpan → klaim hilang/bisa diulang.
- Streak tanpa batas → hadiah besar sekali klaim setelah lama tidak main.
- Dua proses bot menangani pesan sama → klaim dobel.

## Verification

- Klaim pertama sukses, klaim kedua ditolak dengan sisa waktu.
- Majukan jam server 24 jam (simulasi) → klaim sukses lagi, streak bertambah.
- Restart bot: status klaim & streak tetap.
- Tidak ada saldo bertambah dua kali saat perintah dikirim dua kali cepat.
