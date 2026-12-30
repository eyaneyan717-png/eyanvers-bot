---
name: premium-akses
description: Kunci fitur premium dan batas pemakaian harian
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, P, r, e, m, i, u, m, ,,  , A, k, s, e, s, ,,  , B, a, t, a, s, ,,  , K, u, o, t, a, ,,  , P, e, m, b, a, y, a, r, a, n, ]]
    related_skills: [ekonomi-bot, izin-owner]
---

# Fitur premium & batas pemakaian

## When to Use

- Ada fitur yang hanya untuk pengguna premium (`lib/premium.js`).
- Perlu batas harian (kuota) untuk fitur mahal: AI, unduh, gambar.
- Pengguna mengeluh "tiba-tiba kena limit" tanpa penjelasan.

## Procedure

1. **Satu fungsi pemeriksa** (`cekPremium`, `sisaKuota`) yang dipanggil di awal
   perintah mahal, sebelum memproses apa pun.
2. **Kuota disimpan per pengguna + per hari** dengan kunci tanggal jelas (tanggal
   lokal, bukan UTC supaya tidak reset tengah hari).
3. **Beri tahu sisa kuota** di pesan penolakan + cara menambah (kode/aktivasi).
4. **Aktivasi premium dari pembayaran** harus lewat webhook terverifikasi
   (lihat `webhook-pembayaran`), bukan dari teks pengguna.
5. **Jangan matikan fitur dasar** untuk non-premium; yang dibatasi = fitur mahal.
6. **Uji batas**: pemakaian ke-(n+1) ditolak, dan esok hari kembali.

## Pitfalls

- Memeriksa premium setelah menjalankan pekerjaan mahal → kuota/uang terbuang.
- Kunci tanggal memakai UTC → reset pukul 07.00 WIB, pengguna bingung.
- Menyimpan status premium hanya di memori → hilang saat restart.
- Menerima "saya sudah bayar" tanpa verifikasi.
- Limit berlaku untuk semua perintah → bot terasa rusak.

## Verification

- Pemakaian 1..n lolos, ke-(n+1) ditolak dengan pesan sisa kuota.
- Ganti tanggal (simulasi) → kuota terisi lagi.
- Status premium bertahan setelah restart.
- Non-premium tetap bisa memakai menu, game, dan perintah dasar.
