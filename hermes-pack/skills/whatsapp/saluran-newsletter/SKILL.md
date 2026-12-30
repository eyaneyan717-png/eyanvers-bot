---
name: saluran-newsletter
description: Kirim ke Saluran WhatsApp dan baca pengikutnya
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, S, a, l, u, r, a, n, ,,  , N, e, w, s, l, e, t, t, e, r, ,,  , S, i, a, r, a, n, ,,  , P, e, n, g, i, k, u, t, ]]
    related_skills: [pesan-interaktif, izin-owner]
---

# Saluran (newsletter) WhatsApp

## When to Use

- Bot perlu menyiarkan pengumuman ke Saluran (`lib/saluran.js`).
- Perlu membaca daftar/ jumlah pengikut saluran.
- Siaran gagal, atau bot malah mengirim ke grup.

## Procedure

1. **Bedakan tujuan**: Saluran punya JID sendiri (`...@newsletter`). Jangan pakai JID
   grup atau nomor pribadi untuk siaran.
2. **Siaran = perintah owner.** Tambahkan pemeriksaan izin (lihat skill `izin-owner`)
   dan konfirmasi sebelum mengirim ke banyak orang.
3. **Reaksi & metadata**: saluran bisa diberi reaksi dan diambil info (`newsletterMetadata`).
   Pakai modul yang ada, jangan menebak struktur respons.
4. **Satu pesan satu topik**, dengan judul jelas. Tanpa judul, siaran panjang tidak
   terbaca di notifikasi.
5. **Hemat**: jangan menyiarkan setiap perubahan kecil; gabungkan jadi ringkasan.
6. **Uji dulu ke saluran percobaan**, bukan saluran utama milik owner.

## Pitfalls

- Saluran tidak bisa diikuti balik seperti grup; jangan menjanjikan interaksi dua arah.
- Menyiarkan tanpa izin owner → risiko menyebar informasi salah.
- Mengira pengikut saluran bisa di-mention; mereka tidak bisa.
- Menghapus pesan siaran setelah terkirim → sebagian pengikut sudah menerima notifikasi.
- Memakai sesi bot untuk saluran pribadi orang lain.

## Verification

- Siaran uji muncul di saluran percobaan dengan judul dan isi utuh.
- Info saluran terbaca (id, jumlah pengikut) tanpa error.
- Perintah siaran dari akun non-owner ditolak.
