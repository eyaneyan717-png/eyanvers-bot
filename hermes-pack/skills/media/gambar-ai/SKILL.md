---
name: gambar-ai
description: Buat/ubah gambar dengan AI secara jujur dan aman
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, G, a, m, b, a, r, A, I, ,,  , P, r, o, m, p, t, ,,  , E, d, i, t, ,,  , E, t, i, k, a, ,,  , B, a, t, a, s, ]]
    related_skills: [rahasia-aman, gambar-pencarian]
---

# Gambar AI (buat & ubah)

## When to Use

- Fitur generate gambar atau edit gambar dari permintaan pengguna.
- Hasil gambar tidak sesuai, atau memakan kuota besar.
- Perlu menetapkan batas konten.

## Procedure

1. **Prompt jelas**: subjek, gaya, komposisi, warna, aspek rasio. Hindari prompt
   bertentangan (mis. "realistis" + "kartun").
2. **Batas konten**: tolak permintaan yang menampilkan orang nyata, kekerasan
   grafis, atau konten dewasa. Tulis batasnya di menu.
3. **Jujur soal asal gambar**: beri penanda "gambar dibuat AI" bila dipakai untuk
   pengumuman; jangan mengaku sebagai foto asli.
4. **Hemat kuota**: batasi jumlah per pengguna per hari (lihat `premium-akses`),
   dan jangan mengulang generate hanya karena hasil kurang memuaskan — minta prompt
   diperjelas.
5. **Simpan sementara** dan kirim; jangan menumpuk hasil di repo.
6. **Ukuran kirim** disesuaikan (biasanya ≤ 1–2 MB untuk WA).

## Pitfalls

- Menjanjikan hasil "persis seperti foto asli saya".
- Memakai gambar orang nyata untuk konten menyesatkan.
- Generate berulang tanpa batas → kuota habis dalam sejam.
- Kunci API ikut tercetak di log error.
- Hasil gambar disimpan permanen di `assets/`.

## Verification

- 3 permintaan berbeda: hasil sesuai permintaan, ukuran wajar, terkirim.
- Permintaan di luar batas → ditolak dengan penjelasan.
- Kuota harian menolak permintaan ke-(n+1).
- Log tidak memuat kunci API.
