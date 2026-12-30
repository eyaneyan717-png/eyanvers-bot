---
name: lirik-sinkron
description: Tampilkan lirik yang benar, bukan karangan
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, L, i, r, i, k, ,,  , M, u, s, i, k, ,,  , S, u, m, b, e, r, ,,  , S, i, n, k, r, o, n, ,,  , H, a, k,  , C, i, p, t, a, ]]
    related_skills: [audio-lagu-musik, cari-web-sitasi]
---

# Lirik lagu (sumber & tampilan)

## When to Use

- Perintah lirik lagu (`lib/lirik.js`, `commands/spotifylive.js`).
- Lirik yang tampil tidak cocok dengan lagu.
- Butuh lirik bertahap mengikuti durasi.

## Procedure

1. **Cari berdasarkan judul + artis**, bukan judul saja (banyak lagu berjudul sama).
2. **Ambil dari penyedia lirik** yang tersedia di modul; kalau tidak ketemu, katakan
   tidak tersedia. **Jangan mengarang lirik dari ingatan model.**
3. **Rapikan**: buang tag waktu yang tidak perlu, pertahankan struktur bait.
4. **Lirik bertahap** (kalau ada timestamp): kirim per bagian dengan jeda sesuai
   durasi, dan sediakan cara berhenti.
5. **Batas panjang**: potong bila melebihi batas teks WhatsApp (pesan panjang
   dipotong atau gagal). Kirim bertahap.
6. **Hak cipta**: tampilkan potongan/atribusi, jangan menjual atau mengemas ulang.

## Pitfalls

- Lirik hasil karangan terdengar meyakinkan tapi salah — paling sering terjadi.
- Mengirim 60 baris sekaligus → terpotong di tengah.
- Tidak menyebut judul/artis sehingga pengguna bingung versi mana.
- Pencarian "lirik" pada lagu instrumental → hasil acak.
- Menyimpan lirik penuh di repo (masalah hak cipta + ukuran).

## Verification

- Uji 3 lagu berbeda: lirik cocok dengan judul & artis.
- Lagu yang tidak ada → pesan "tidak ditemukan", bukan lirik palsu.
- Lirik panjang terkirim utuh (bertahap) tanpa terpotong.
