---
name: moderasi-konten
description: Saring kata kasar dan konten berisiko secara proporsional
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, M, o, d, e, r, a, s, i, ,,  , K, a, t, a, K, a, s, a, r, ,,  , F, i, l, t, e, r, ,,  , G, a, t, e, k, e, e, p, e, r, ,,  , G, r, u, p, ]]
    related_skills: [antispam-batas-laju, izin-owner]
---

# Moderasi konten

## When to Use

- Perlu menyaring kata kasar/spam/tautan di grup (`lib/moderation.js`).
- Filter terlalu agresif (kata normal ikut terhapus).
- Ada konten berisiko yang lolos.

## Procedure

1. **Gunakan daftar yang ada** (`DESAH_KEYWORDS` di `lib/moderation.js`) dan
   perluas dengan hati-hati: tambah kata utuh, bukan potongan yang muncul di kata
   normal (mis. "anj**ing**" vs "**asing**").
2. **Tiga tingkat tindakan**: abaikan → peringatan → hapus pesan → tindakan admin.
   Jangan langsung keluarkan orang pada pelanggaran pertama.
3. **Pemeriksaan berbasis kata utuh** dengan batas kata (`\b`), normalisasi huruf
   (mis. `4`→`a`, `1`→`i`) untuk menangkap variasi, tapi uji agar tidak salah tangkap.
4. **Konteks grup**: aturan berbeda untuk grup keluarga vs grup umum — simpan
   pengaturan per grup (`lib/sakelar.js`).
5. **Beri alasan saat menghapus** ("dihapus: tautan grup lain"), supaya anggota tidak
   mengira bot rusak.
6. **Jangan memfilter di DM** kecuali diminta; fokus moderasi grup.

## Pitfalls

- Filter substring → banyak kata normal ikut terhapus.
- Moderasi berjalan pada pesan bot sendiri → pesan bot saling menghapus.
- Tidak ada log → admin tidak bisa meninjau keputusan bot.
- Menghapus pesan tanpa izin admin grup → konflik antar anggota.
- Daftar kata kasar disimpan di file publik/README.

## Verification

- Uji 10 kalimat normal (tidak boleh kena) dan 5 kalimat melanggar (harus kena).
- Pesan bot sendiri tidak pernah terkena filter.
- Aksi sesuai tingkat: peringatan dulu, baru hapus.
- Pengaturan per grup tersimpan setelah restart.
