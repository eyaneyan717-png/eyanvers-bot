---
name: terjemahan-bahasa
description: Terjemahkan dengan tepat tanpa merusak nama dan istilah
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, e, r, j, e, m, a, h, a, n, ,,  , B, a, h, a, s, a, ,,  , K, o, n, t, e, k, s, ,,  , N, a, m, a, D, i, r, i, ]]
    related_skills: [persona-owner-bot, konteks-hemat-token]
---

# Terjemahan bahasa

## When to Use

- Perintah terjemah (ID ↔ EN ↔ daerah), atau pengguna mengirim teks asing.
- Hasil terjemahan terasa kaku, atau nama orang/istilah teknis ikut diubah.
- Perlu menerjemahkan potongan pesan panjang.

## Procedure

1. **Deteksi bahasa sumber** sebelum menerjemah; kalau ragu (teks campur), tanyakan
   atau tegaskan asumsi di jawaban.
2. **Pertahankan yang tidak boleh diterjemahkan**: nama orang, merek, tautan,
   kode, angka, dan istilah teknis (pakai kurung kalau perlu).
3. **Satu arah per permintaan** — jangan menerjemahkan bolak-balik, hasilnya melenceng.
4. **Potongan panjang**: pecah per paragraf, terjemahkan berurutan, gabungkan lagi;
   jangan memotong di tengah kalimat.
5. **Gaya mengikuti konteks**: obrolan santai vs pengumuman resmi berbeda.
6. **Beri tahu bila ada bagian yang tidak yakin** (istilah khusus) daripada menebak.

## Pitfalls

- Menerjemahkan slang daerah dengan padanan yang salah nada (kasar vs sopan).
- Menghapus atau mengubah tautan/kode di dalam teks.
- Menerjemahkan nama orang lalu pengguna bingung siapa yang dimaksud.
- Memotong pesan di tengah kalimat → terjemahan kacau.
- Menjanjikan akurasi mutlak untuk bahasa yang jarang.

## Verification

- Uji 3 pasang kalimat (santai, teknis, berisi tautan): makna utuh, tautan utuh.
- Nama diri & istilah teknis tidak berubah.
- Teks panjang terkirim utuh tanpa kalimat terpotong.
