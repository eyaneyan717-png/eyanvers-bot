---
name: izin-owner
description: Pastikan perintah berbahaya hanya bisa dipakai owner
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Izin, Owner, Keamanan, Sender, Dashboard]
related_skills: [rahasia-aman, diagnosa-log]
---
# Izin owner (jangan sampai bocor)

## When to Use

- Ada perintah berbahaya: restart, hapus data, kirim massal, ubah pengaturan.
- Perlu memastikan anggota grup tidak bisa menyamar jadi owner.
- Dashboard atau endpoint bisa menjalankan aksi tanpa kunci.

## Procedure

1. **Pakai JID pengirim asli** (`m.sender`), bukan nama tampilan, bukan teks yang
   diketik pengguna. Nama bisa dipalsukan dalam satu detik.
2. **Daftar owner ada di konfigurasi** (`.env` / `config.js`), dibandingkan setelah
   dinormalisasi (nomor tanpa `+`, `@s.whatsapp.net`, `@lid`).
3. **Gagal = tolak**, jangan gagal-terbuka. Kalau daftar owner kosong karena salah
   konfigurasi, perintah berbahaya harus **ditolak**, bukan diizinkan.
4. **Perintah berbahaya diberi konfirmasi** dua langkah dan pesan akibatnya
   ("ini akan menghapus 1.200 entri").
5. **Jangan tampilkan daftar owner** ke siapa pun lewat chat, termasuk ke owner.
6. **Endpoint web** memakai kunci dari `.env`; tanpa kunci → 401, bukan "terbuka
   untuk lokal".
7. **Sesi grup**: periksa juga id grup, karena admin di grup A tidak otomatis admin
   di grup B.

## Pitfalls

- Memeriksa `m.pushName`/nama — bisa dipalsukan.
- `if (owner && ...)` → kalau owner tidak diketahui, semua lolos. Harus `if (!owner) return tolak`.
- Menyimpan kunci dashboard di kode klien.
- Membalas pesan penolakan yang menyebut nomor owner.
- Menganggap DM aman: perintah berbahaya tetap butuh owner, walau di DM.

## Verification

- Akun bukan owner mencoba perintah berbahaya → ditolak, tidak ada efek.
- Daftar owner dikosongkan sementara → semua perintah berbahaya ditolak.
- Endpoint web tanpa kunci → 401.
- `node tools/uji-hermes.js` hijau; log tidak memuat nomor owner lengkap.
