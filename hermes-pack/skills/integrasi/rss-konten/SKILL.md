---
name: rss-konten
description: Ambil berita/konten dari RSS dan siarkan yang relevan
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, R, S, S, ,,  , B, e, r, i, t, a, ,,  , F, e, e, d, ,,  , S, i, a, r, a, n, ,,  , F, i, l, t, e, r, ]]
    related_skills: [pesan-terjadwal, cari-web-sitasi]
---

# RSS & siaran konten

## When to Use

- Perlu menyiarkan berita/konten baru ke grup atau saluran otomatis.
- Item yang sama disiarkan berulang.
- Feed mati atau berisi konten tidak relevan.

## Procedure

1. **Simpan id item yang sudah disiarkan** (guid/link) — ini kunci anti-dobel.
2. **Ambil berkala** (mis. 30–60 menit) dengan `timeout` dan `User-Agent` jelas.
3. **Saring**: kata kunci relevan, buang item lama (> 24 jam) dan iklan.
4. **Ringkas 1–3 baris** + tautan sumber; jangan menyalin seluruh artikel.
5. **Batas per siklus** (mis. maks 3 item) supaya tidak membanjiri grup.
6. **Feed gagal** → catat, coba lagi siklus berikutnya, jangan kirim pesan error ke grup.

## Pitfalls

- Menyiarkan ulang semua item setelah restart (id tidak disimpan).
- Membanjiri grup dengan 20 berita sekaligus.
- Menyalin artikel utuh (masalah hak cipta).
- Membaca XML dengan regex rapuh → judul rusak.
- Feed mati → bot diam tanpa jejak; sulit didiagnosa.

## Verification

- Jalankan siklus dua kali: tidak ada item dobel.
- Restart bot → tidak ada siaran ulang.
- Feed rusak → tidak ada pesan aneh di grup, ada catatan di log.
- Uji 3 feed berbeda: parsing judul/tanggal/tautan benar.
