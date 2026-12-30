---
name: fakta-live
description: Jawab fakta berubah cepat dengan data terbaru, bukan hafalan
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, F, a, k, t, a, ,,  , H, a, r, g, a, ,,  , J, a, d, w, a, l, ,,  , K, u, r, s, ,,  , D, a, t, a, L, i, v, e, ]]
    related_skills: [cari-web-sitasi, persona-owner-bot]
---

# Fakta live (harga, kurs, jadwal)

## When to Use

- Pertanyaan soal kurs, harga, jadwal, cuaca, daftar pejabat (`lib/fakta-live.js`).
- Jawaban bot sering tidak akurat/ketinggalan.
- Perlu permintaan HTTP yang benar dan hemat.

## Procedure

1. **Tentukan sumber per jenis fakta**: kurs/harga/jadwal dari sumber API yang
   tersedia di modul; pengetahuan umum dari `lib/pengetahuan.js`.
2. **Selalu kirim `User-Agent`** yang jelas (modul sudah memakai
   `EyanversBot/1.0`) dan `timeout` pada permintaan — jangan menggantung.
3. **Cache singkat** (mis. 5–15 menit) untuk data yang sering ditanyakan; hemat kuota
   dan tetap cukup baru.
4. **Sebut waktu data** ("per 10 Des 2026, 14:20 WIB") supaya pengguna tahu.
5. **Kalau sumber gagal**: jawab jujur + tawarkan cek manual. Jangan menebak angka.
6. **Format angka lokal** (Rp1.234.567, pemisah ribuan) supaya mudah dibaca.

## Pitfalls

- Menjawab angka dari ingatan model → sering salah dan terdengar yakin.
- Tidak ada timeout → bot diam sampai host memutus koneksi.
- Cache terlalu lama → "kurs hari ini" sebenarnya data minggu lalu.
- Mempercayai satu sumber tanpa memeriksa bentuk respons (HTML vs JSON).
- Membocorkan kunci API di pesan error ke pengguna.

## Verification

- Tanya 3 fakta berbeda: angka masuk akal + ada cap waktu.
- Matikan jaringan → bot bilang tidak tersedia, bukan mengarang.
- Cache bekerja: permintaan kedua dalam 5 menit tidak memanggil API lagi.
