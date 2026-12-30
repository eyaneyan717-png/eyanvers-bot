---
name: ekonomi-bot
description: Atur uang, harga, dan transaksi bot tanpa saldo minus
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, E, k, o, n, o, m, i, ,,  , U, a, n, g, ,,  , H, a, r, g, a, ,,  , T, r, a, n, s, a, k, s, i, ,,  , A, n, t, i, -, C, u, r, a, n, g, ]]
    related_skills: [level-gamifikasi, premium-akses]
---

# Ekonomi bot (uang & transaksi)

## When to Use

- Perintah ekonomi (`commands/economy.js`): saldo, transfer, kerja, toko.
- Saldo bisa minus, dobel, atau hilang setelah restart.
- Perlu mencegah eksploit (transfer negatif, dobel klaim).

## Procedure

1. **Semua perubahan saldo lewat satu fungsi** (`tambah`, `kurangi`) yang menolak
   hasil negatif. Jangan mengubah saldo langsung di banyak tempat.
2. **Validasi nominal**: angka bulat positif, ada batas atas, bukan `NaN`/`Infinity`.
3. **Idempoten untuk klaim**: hadiah harian/`kerja` diberi kunci waktu; klaim kedua
   ditolak sampai jendela berikutnya.
4. **Transfer dua langkah dalam satu transaksi** (kurangi pengirim, tambah penerima);
   kalau salah satu gagal, batalkan semuanya.
5. **Simpan ke database** segera setelah transaksi (dengan tulis atomik), jangan
   menunggu proses selesai.
6. **Log transaksi** ringkas (pengirim, penerima, nominal, waktu) untuk menelusuri
   keluhan "saldo hilang".

## Pitfalls

- `parseInt` tanpa cek → `"abc"` jadi `NaN`, saldo rusak.
- Transfer ke diri sendiri tetap dipotong biaya → pengguna marah (atau eksploit).
- Menyimpan saldo di memori saja → hilang saat restart.
- Membolehkan nominal negatif → "transfer -1000" menambah saldo.
- Dua perintah cepat bersamaan → saldo terbaca sebelum ditulis (race).

## Verification

- Transfer normal: saldo pengirim turun, penerima naik, jumlah total tetap.
- Transfer melebihi saldo ditolak dengan pesan jelas.
- Klaim hadiah dua kali berturut-turut → ditolak.
- Restart bot: saldo semua pengguna tidak berubah.
