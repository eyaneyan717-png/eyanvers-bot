---
name: bahasa-daerah
description: Layani bahasa daerah dan campuran kode dengan wajar
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, B, a, h, a, s, a, D, a, e, r, a, h, ,,  , C, a, m, p, u, r, K, o, d, e, ,,  , S, a, p, a, a, n, ,,  , K, o, n, t, e, k, s, ]]
    related_skills: [terjemahan-bahasa, persona-owner-bot]
---

# Bahasa daerah & campur kode

## When to Use

- Pengguna menulis campuran (Indonesia + daerah + Inggris), atau bahasa daerah saja.
- Bot menjawab kaku atau salah memahami maksud.
- Perlu nada yang sopan untuk percakapan santai.

## Procedure

1. **Ikuti bahasa pengguna**: kalau dia menulis campur, jawab dengan campuran yang
   wajar (jangan dipaksa baku).
2. **Pahami konteks, bukan kata per kata**: singkatan umum (`yg`, `gpp`, `otw`,
   `bgt`) dinormalisasi sebelum diproses.
3. **Jangan mengarang kosakata daerah** yang tidak yakin; pakai bahasa Indonesia
   sederhana kalau ragu.
4. **Nada sopan** untuk orang baru, lebih santai untuk pengguna yang sudah akrab.
5. **Untuk permintaan resmi** (pengumuman, aturan), pakai bahasa Indonesia baku.
6. **Uji dengan penutur**: minta satu orang memeriksa 5 balasan.

## Pitfalls

- Menjawab bahasa daerah yang salah wilayah (Minang vs Melayu Riau berbeda).
- Menganggap singkatan sebagai kata asing lalu salah arti.
- Menerjemahkan ke bahasa baku padahal pengguna bercanda.
- Menjawab dengan dialek yang dipaksakan → terdengar mengejek.
- Menyimpan asumsi bahasa per pengguna tanpa bisa diubah.

## Verification

- Uji 5 pesan campuran: maksud dipahami, jawaban wajar.
- Balasan untuk permintaan resmi tetap baku.
- Penutur asli menyatakan balasan tidak canggung (cek 5 sampel).
