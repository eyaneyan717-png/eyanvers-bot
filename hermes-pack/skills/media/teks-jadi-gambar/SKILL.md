---
name: teks-jadi-gambar
description: Render teks jadi kartu gambar yang enak dibaca
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, e, k, s, G, r, a, f, i, s, ,,  , C, a, n, v, a, s, ,,  , s, h, a, r, p, ,,  , F, o, n, t, ,,  , K, a, r, t, u, ]]
    related_skills: [game-kuis-online, airich-kartu]
---

# Teks jadi gambar (kartu, poster)

## When to Use

- Perlu membagikan pengumuman/daftar sebagai gambar (biar rapi di grup).
- Hasil render teks terpotong, font kotak-kotak, atau buram.
- Butuh kartu skor/peringkat (rank card).

## Procedure

1. **Ukur teks dulu, gambar kemudian.** Bungkus baris berdasarkan lebar kotak, bukan
   jumlah karakter; hitung tinggi total lalu tentukan tinggi kanvas.
2. **Font harus ada di sistem.** Modul `lib/teks-grafis.js` memakai daftar font
   (Nimbus Sans Narrow, Liberation Sans, DejaVu, C059/P052). Kalau font hilang,
   glyph jadi kotak — sediakan fallback sans-serif.
3. **Hirarki jelas**: judul besar dan tebal, subjudul kecil, isi 16–20 px,
   jarak baris ~1.4× ukuran font.
4. **Kontras**: teks gelap di latar terang (atau sebaliknya). Hindari gradien
   ramai/glow; tema terang lebih aman.
5. **Batas baris**: maksimum ~18–20 kata per baris; potong dengan elipsis kalau perlu.
6. **Ekspor** PNG/JPEG dengan skala 1× (bukan 2×) kecuali memang untuk dicetak;
   ukuran berkas dijaga di bawah batas WA.

## Pitfalls

- Mengandalkan emoji di kanvas → sering tidak tergambar.
- Menulis semua teks dalam satu baris panjang → tidak terbaca.
- Kanvas terlalu tinggi (10.000 px) → lambat dan gagal di beberapa client.
- Font eksternal dari CDN saat render di server tanpa jaringan → gagal.
- Teks putih di latar terang karena "kelihatan keren" → tidak terbaca.

## Verification

- Render 3 panjang teks berbeda (pendek, sedang, sangat panjang): tidak ada yang
  terpotong.
- Buka hasil di HP: semua huruf terbaca, tidak ada kotak.
- Ukuran berkas < batas kirim WhatsApp.
