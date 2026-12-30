---
name: cari-lokal-embedding
description: Cari dokumen lokal dengan kemiripan makna, bukan kata kunci
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, E, m, b, e, d, d, i, n, g, ,,  , C, a, r, i, ,,  , S, e, m, a, n, t, i, k, ,,  , L, o, k, a, l, ,,  , I, n, d, e, x, ]]
    related_skills: [konteks-hemat-token, cari-web-sitasi]
---

# Pencarian lokal (embedding)

## When to Use

- Ingin bot menjawab dari dokumen sendiri (FAQ, aturan grup, panduan).
- Pencarian kata kunci gagal saat pengguna memakai kata berbeda.
- Perlu menghemat kuota: cari lokal dulu, web hanya bila perlu.

## Procedure

1. **Pecah dokumen jadi potongan** 300–800 karakter dengan tumpang tindih ~15%,
   simpan bersama judul/sumber.
2. **Buat embedding sekali**, simpan di berkas indeks (JSON/SQLite), jangan hitung
   ulang tiap pertanyaan.
3. **Cari top-K** (mis. 5 potongan) dengan kemiripan kosinus, lalu kirim potongan
   itu ke model sebagai konteks.
4. **Ambang minimum**: kalau skor tertinggi rendah, jangan paksa menjawab — cari web
   atau bilang tidak tahu.
5. **Sertakan sumber** (nama dokumen) di jawaban.
6. **Perbarui indeks** ketika dokumen berubah; simpan versi dokumen.

## Pitfalls

- Memotong di tengah kalimat → potongan tidak bermakna.
- Indeks lama setelah dokumen diubah → jawaban dari aturan usang.
- Top-K terlalu besar → konteks mahal dan jawaban melenceng.
- Menganggap embedding selalu benar: dokumen mirip tapi beda topik tetap muncul.
- Menyimpan embedding tanpa sumber → tidak bisa dirujuk.

## Verification

- Uji 5 pertanyaan yang memakai kata berbeda dari dokumen: potongan benar ditemukan.
- Pertanyaan di luar dokumen → bot menyatakan tidak tahu / mencari web.
- Setelah dokumen diperbarui, jawaban mengikuti versi terbaru.
- Waktu cari < 500 ms untuk indeks < 1.000 potongan.
