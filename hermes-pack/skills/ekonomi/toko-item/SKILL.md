---
name: toko-item
description: Toko & inventori: stok, harga, dan kepemilikan konsisten
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, o, k, o, ,,  , I, t, e, m, ,,  , I, n, v, e, n, t, o, r, i, ,,  , S, t, o, k, ,,  , B, e, l, i, ]]
    related_skills: [ekonomi-bot, database-json-aman]
---

# Toko & inventori

## When to Use

- Perintah toko/beli/pakai item (`commands/economy.js`, `lib/level.js` terkait).
- Item terbeli tapi tidak masuk inventori.
- Stok tidak berkurang, atau item bisa dibeli tanpa uang.

## Procedure

1. **Data item di satu tempat**: id, nama, harga, stok, efek. Jangan menulis harga
   di dua fungsi.
2. **Alur beli atomik**: cek uang → cek stok → kurangi uang → kurangi stok →
   tambah item. Kalau satu langkah gagal, batalkan semua.
3. **Kepemilikan berupa jumlah**, bukan boolean, supaya item bisa dimiliki > 1.
4. **Pakai item** memeriksa jumlah > 0 lalu mengurangi 1 dan menerapkan efek sekali.
5. **Tampilkan harga & sisa stok** di daftar toko, dan sisa uang pengguna.
6. **Batasi pembelian** per waktu untuk item langka (anti eksploit).
7. **Simpan segera** ke database setelah transaksi.

## Pitfalls

- Beli dua kali cepat (double click) → item dobel, uang hanya terpotong sekali.
- Stok tidak berkurang pada pembelian (hanya uang).
- Efek item diterapkan dua kali karena handler terpanggil ulang.
- Harga item negatif/`NaN` dari input pengguna.
- Menyimpan inventori di memori → hilang saat restart.

## Verification

- Beli 1 item: uang turun tepat, stok turun 1, inventori +1.
- Beli saat uang kurang → ditolak, tidak ada perubahan.
- Pakai item: efek sekali, jumlah berkurang 1.
- Restart bot: inventori dan stok sama seperti sebelum restart.
