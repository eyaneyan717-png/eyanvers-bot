---
name: uptime-status
description: Pantau kesehatan bot dan tampilkan status yang jujur
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, U, p, t, i, m, e, ,,  , S, t, a, t, u, s, ,,  , H, e, a, l, t, h, ,,  , M, o, n, i, t, o, r, ,,  , D, a, s, h, b, o, a, r, d, ]]
    related_skills: [dashboard-web, diagnosa-log]
---

# Status & uptime

## When to Use

- Perlu halaman status (`lib/statuspage.js`) atau endpoint `/health` untuk monitor.
- Pengguna bertanya "bot hidup?" dan jawabannya harus akurat.
- Ingin tahu kapan bot terakhir restart.

## Procedure

1. **Endpoint health yang murah**: kembalikan JSON `{ ok, uptime, versi, waktu }`.
   Jangan memanggil API eksternal di dalam health check.
2. **Status komponen**: koneksi WA, database bisa dibaca, AI siap — masing-masing
   `ok`/`gagal`, bukan satu angka samar.
3. **Uptime jujur**: hitung dari waktu proses mulai; sebutkan juga "terakhir restart".
4. **Tampilkan commit** (`lib/versi.js`) supaya jelas versi yang berjalan.
5. **Jangan tampilkan rahasia** di halaman status (kunci, nomor lengkap, isi `.env`).
6. **Monitor eksternal** boleh memanggil `/health` tiap 1–5 menit; jaga endpoint
   ringan dan tidak menulis ke database.

## Pitfalls

- Health check yang selalu `ok` karena tidak benar-benar memeriksa apa pun.
- Endpoint status publik memuat versi & konfigurasi internal secara detail.
- Memeriksa WA dengan mengirim pesan uji tiap menit → spam.
- Uptime dari jam dinding server (bisa berubah) — pakai `process.uptime()`.
- Halaman status cache lama sehingga menampilkan "hidup" padahal mati.

## Verification

- Matikan koneksi WA (simulasi) → status komponen WA jadi `gagal`.
- `curl -s .../health` → JSON sah dengan uptime naik antar permintaan.
- Halaman status tidak memuat kunci/nomor lengkap.
