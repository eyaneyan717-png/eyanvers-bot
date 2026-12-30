---
name: wa-beta-fitur
description: Uji fitur WhatsApp beta tanpa merusak jalur stabil
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, B, e, t, a, ,,  , W, A, B, e, t, a, ,,  , F, i, t, u, r, ,,  , R, o, l, l, b, a, c, k, ,,  , K, o, m, p, a, t, i, b, i, l, i, t, a, s, ]]
    related_skills: [pesan-interaktif, sakelar-fitur]
---

# Fitur WhatsApp beta

## When to Use

- Memakai fitur baru WhatsApp (`lib/wa-beta.js`, `lib/wa-rich.js`, `lib/wa-ui.js`).
- Fitur beta hanya jalan di sebagian client lalu error di client lain.
- Perlu memasang/mematikan fitur beta dengan aman.

## Procedure

1. **Pisahkan jalur**: kode beta di balik sakelar (`fitur:wa-beta`), default mati.
2. **Deteksi dukungan** sebelum mengirim payload eksperimental; kalau ragu, pakai
   bentuk yang sudah stabil (tombol quick_reply / teks).
3. **Uji di nomor uji** dulu: kirim ke diri sendiri/grup uji, periksa tampilannya di
   HP lama dan baru.
4. **Siapkan fallback** untuk setiap payload beta — jangan ada jalur satu-satunya.
5. **Catat versi WA yang diuji** di changelog supaya jelas cakupannya.
6. **Rollback cepat**: matikan sakelar, jalur stabil langsung dipakai tanpa deploy.

## Pitfalls

- Fitur beta dipakai di jalur utama → semua pengguna kena saat WA mengubah format.
- Menganggap "berhasil terkirim" = "tampil benar"; harus dilihat di HP.
- Menghapus fallback lama karena "beta sudah stabil".
- Tidak mencatat versi, jadi tidak bisa menyimpulkan siapa yang terdampak.
- Memakai beberapa fitur beta sekaligus → sulit tahu mana yang bermasalah.

## Verification

- Sakelar off → perilaku identik dengan versi stabil.
- Sakelar on di nomor uji: fitur tampil, dan fallback bekerja di client lama.
- `node tools/uji-tombol.js` dan `npm run uji:kode` tetap hijau.
