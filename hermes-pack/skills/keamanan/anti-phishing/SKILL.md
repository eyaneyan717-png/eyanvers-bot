---
name: anti-phishing
description: Kenali tautan menipu sebelum pengguna mengkliknya
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, P, h, i, s, h, i, n, g, ,,  , T, a, u, t, a, n, ,,  , D, o, m, a, i, n, ,,  , S, c, a, m, ,,  , P, e, r, i, n, g, a, t, a, n, ]]
    related_skills: [rahasia-aman, moderasi-konten]
---

# Anti-phishing (tautan menipu)

## When to Use

- Ada tautan masuk di grup yang mencurigakan (undian, "verifikasi akun", "klaim hadiah").
- Pengguna bertanya "ini asli atau penipuan?".
- Perlu memberi peringatan di grup tanpa memblokir tautan sah.

## Procedure

1. **Periksa domain sebenarnya**, bukan teks yang tampil. Tautan
   `wa.me.verifikasi-akun.xyz` bukan WhatsApp. Baca bagian sebelum `/` pertama.
2. **Tanda bahaya**: domain mirip merek (typo, tambahan kata), subdomain berantai,
   tautan pendek tanpa tujuan jelas, permintaan data login/kode OTP, janji hadiah,
   desakan waktu.
3. **Jangan buka tautan** untuk "memeriksa" — cukup analisis teksnya.
4. **Beri tahu dengan jelas**: apa yang mencurigakan dan apa yang harus dilakukan
   (jangan klik, laporkan, blokir).
5. **Jangan klaim tautan "pasti aman"** — kalau ragu, sampaikan keraguan.
6. **Pola otomatis** (daftar domain/`POLA` di moderasi) hanya untuk peringatan,
   bukan kepastian.

## Pitfalls

- Menilai dari teks tautan yang ditampilkan (bisa disamarkan).
- Membuka tautan mencurigakan di server bot → IP/lingkungan terkena.
- Memakai `http://` pendek tanpa mengikuti pengalihan dengan aman.
- Menyatakan "aman" lalu pengguna tertipu.
- Memblokir semua tautan → grup jadi tidak nyaman.

## Verification

- Uji 5 tautan contoh (3 mencurigakan, 2 sah): identifikasi benar.
- Bot tidak pernah melakukan permintaan ke tautan yang dicurigai.
- Pesan peringatan menyebut alasan konkret (domain, bukan merek asli).
