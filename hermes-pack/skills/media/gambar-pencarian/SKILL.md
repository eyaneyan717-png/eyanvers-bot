---
name: gambar-pencarian
description: Cari gambar dan foto profil tanpa melanggar hak cipta
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, G, a, m, b, a, r, ,,  , P, i, n, t, e, r, e, s, t, ,,  , P, P, ,,  , P, e, n, c, a, r, i, a, n, ,,  , H, a, k,  , C, i, p, t, a, ]]
    related_skills: [unduh-media-wa, teks-jadi-gambar]
---

# Pencarian gambar & foto profil

## When to Use

- Perintah cari gambar, foto profil pasangan, wallpaper, atau ilustrasi.
- Gambar yang dikirim rusak/placeholder.
- Perlu memastikan gambar boleh dipakai ulang.

## Procedure

1. **Cari lewat modul yang ada** (`lib/pp-pinterest.js`, `lib/kartu-gambar.js`,
   `lib/pp-couple.js`), jangan mengarang URL gambar.
2. **Periksa hasil sebelum dikirim**: ambil beberapa kandidat, buang yang bukan
   gambar (HTML/JSON), cek `content-type` dan ukuran.
3. **Ubah ukuran** agar tidak mengirim berkas 5 MB untuk satu foto profil.
4. **Sebut sumber** kalau gambar berasal dari pencarian; jangan mengaku membuatnya.
5. **Hindari konten bermasalah**: saring gambar yang jelas tidak pantas sebelum
   dikirim ke grup.
6. **Cache wajar**: simpan hasil yang sering dipakai, dengan batas jumlah dan masa
   berlaku, jangan menumpuk selamanya.

## Pitfalls

- Menganggap tautan Pinterest bisa diunduh langsung — sering butuh resolusi berbeda.
- Mengirim gambar placeholder abu-abu karena permintaan gagal tanpa pesan.
- Mengambil gambar berhak cipta lalu menghapus atribusi.
- Menyimpan seluruh hasil pencarian ke `assets/` → repo membengkak.
- Menyajikan URL pihak ketiga ke halaman web yang tidak punya akses jaringan.

## Verification

- Permintaan gambar acak berhasil 3× berturut-turut dengan gambar berbeda.
- Ukuran hasil wajar (< 1 MB) dan bisa dibuka.
- Permintaan gagal → pesan jelas, bukan gambar kosong.
