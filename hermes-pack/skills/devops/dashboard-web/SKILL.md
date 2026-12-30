---
name: dashboard-web
description: Jalankan dashboard web bot agar bisa dibuka dari HP/luar
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Dashboard, Web, Port, Preview, Keamanan]
related_skills: [deploy-railway, rahasia-aman]
---
# Dashboard web bot (buka dari luar, tetap aman)

## When to Use

- Perlu membuka dashboard di HP atau membagikannya lewat preview.
- Dashboard "tidak bisa dibuka", halaman kosong, atau CSS/JS hilang.
- Memindahkan dashboard ke hosting (Railway/VPS).

## Procedure

1. **Bind ke `0.0.0.0`**, bukan `127.0.0.1`. `localhost` hanya bisa diakses dari
   mesin itu sendiri, jadi preview dari luar akan gagal.
2. **Pakai port dari environment** (`process.env.WEB_PORT || 8080`), supaya hosting
   bisa menyuntik port sendiri.
3. **Izinkan host/origin preview.** Kalau ada allowlist host/CORS, tambahkan domain
   preview; kalau tidak, semua permintaan ditolak dan halaman tampil kosong.
4. **Jangan memanggil `localhost` dari kode browser.** Browser pengguna bukan mesin
   server. Pakai URL relatif (`/api/...`) dan proxy-kan ke backend dari server.
5. **Sajikan aset secara sebaris** (inline CSS/JS/SVG/data URI) kalau dashboard harus
   hidup di dalam iframe tanpa jaringan — gaya/scripts eksternal tidak akan dimuat.
6. **Lindungi**: dashboard bisa menyalakan/mematikan bot. Pakai kunci di `.env`,
   jangan taruh tombol destruktif tanpa konfirmasi.
7. **Verifikasi dari luar**: buka URL preview, cek status HTTP 200, dan pastikan
   satu aksi (mis. tombol "cek status") benar-benar memanggil server.

## Pitfalls

- `server.listen(PORT)` tanpa host → di sebagian runtime hanya IPv6/localhost.
- Menaruh kunci API di kode klien → siapa pun bisa mengambilnya lewat "view source".
- Dashboard dan bot menulis `database/db.json` bersamaan → data saling menimpa.
- Halaman memakai CDN (font/ikon) → di preview tanpa jaringan tampil rusak.
- Menganggap 200 = berfungsi; uji satu endpoint data, bukan hanya halaman depan.

## Verification

- `curl -sI http://0.0.0.0:8080` → `HTTP/1.1 200`.
- Endpoint data: `curl -s http://0.0.0.0:8080/api/status` → JSON sah.
- Buka preview dari perangkat lain; kalau kosong, cek host/origin allowlist.
- `npm run uji:kode` tetap hijau setelah perubahan server.
