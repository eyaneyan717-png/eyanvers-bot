---
name: qr-barcode
description: Buat dan baca QR/barcode dengan hasil yang terbaca
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, Q, R, ,,  , B, a, r, c, o, d, e, ,,  , G, a, m, b, a, r, ,,  , P, a, y, l, o, a, d, ,,  , P, i, n, d, a, i, ]]
    related_skills: [teks-jadi-gambar, webhook-pembayaran]
---

# QR & barcode

## When to Use

- Perlu membuat QR (tautan, kode pembayaran, undangan grup).
- Perlu membaca QR dari gambar yang dikirim pengguna.
- QR tidak terbaca saat dipindai.

## Procedure

1. **Gunakan pustaka yang ada** (atau `qrcode`) dengan koreksi galat menengah (M).
2. **Ukuran & margin**: minimal 256×256 px dengan quiet zone (margin putih) ≥ 4 modul.
   Tanpa margin, banyak pemindai gagal.
3. **Kontras tinggi**: hitam di putih. Jangan QR transparan di latar gelap.
4. **Payload pendek** — QR terlalu padat (versi tinggi) sulit dipindai di layar.
5. **Baca QR**: gunakan pustaka pembaca (jsQR) pada buffer gambar; beri tahu kalau
   tidak terdeteksi, jangan menebak isinya.
6. **Keamanan**: QR berisi tautan asing → tampilkan tujuannya, jangan langsung
   membuka (lihat `anti-phishing`).

## Pitfalls

- QR ditempel wallpaper berwarna → tidak terbaca.
- Menyisipkan teks panjang sekaligus → QR padat dan gagal dipindai.
- Membaca QR dari gambar buram tanpa memberi tahu pengguna.
- QR berisi `http://` tanpa peringatan.
- Gambar QR dikirim terlalu kecil (thumbnail) → hilang detail.

## Verification

- QR yang dibuat dipindai oleh 2 aplikasi berbeda → isi benar.
- QR yang dikirim pengguna terbaca dan isinya ditampilkan sebagai teks.
- QR tidak terbaca → pesan jelas, tidak ada isi karangan.
