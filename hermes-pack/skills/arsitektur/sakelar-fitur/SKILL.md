---
name: sakelar-fitur
description: Nyalakan/matikan fitur bot tanpa deploy ulang
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, S, a, k, e, l, a, r, ,,  , T, o, g, g, l, e, ,,  , K, o, n, f, i, g, u, r, a, s, i, ,,  , P, e, r, G, r, u, p, ,,  , O, w, n, e, r, ]]
    related_skills: [izin-owner, menu-registry]
---

# Sakelar fitur (on/off)

## When to Use

- Perlu mematikan fitur bermasalah segera (tanpa ubah kode).
- Fitur harus bisa diatur per grup (`lib/sakelar.js`).
- Setelah restart, pengaturan kembali ke awal (tidak tersimpan).

## Procedure

1. **Satu modul sakelar** dengan kunci jelas: `fitur:game`, `fitur:ai`, `grup:<id>:antilink`.
2. **Default aman**: fitur mahal (AI, unduh) default mati di grup baru; fitur dasar
   default hidup.
3. **Simpan ke database** setiap perubahan, dan pulihkan saat start.
4. **Perintah owner** untuk mengubah (`/sakelar ai off`), dengan konfirmasi dan
   pesan hasil yang jelas.
5. **Cek sakelar di awal handler** — sebelum kerja mahal, bukan sesudah.
6. **Dokumentasikan** nama sakelar di menu owner supaya tidak jadi rahasia.

## Pitfalls

- Sakelar disimpan di memori → hilang saat restart.
- Memeriksa sakelar setelah memanggil API → kuota terbuang.
- Nama sakelar tidak konsisten (`ai`, `AI`, `fiturAi`) → tidak pernah terbaca.
- Semua fitur default mati di grup baru → bot terasa rusak.
- Anggota biasa bisa mengubah sakelar.

## Verification

- Matikan fitur → perintah menjawab "fitur dimatikan", bukan crash.
- Restart bot → status sakelar tidak berubah.
- Non-owner tidak bisa mengubah sakelar.
- Fitur dasar tetap hidup di grup baru.
