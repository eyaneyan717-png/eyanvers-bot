---
name: multi-nomor
description: Kelola lebih dari satu nomor bot tanpa tabrakan sesi
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, M, u, l, t, i, N, o, m, o, r, ,,  , S, e, s, i, ,,  , K, o, n, f, l, i, k, ,,  , P, a, i, r, i, n, g, ,,  , R, o, u, t, i, n, g, ]]
    related_skills: [handover-nomor, ops-bot-wa]
---

# Bot multi-nomor

## When to Use

- Ingin menjalankan dua nomor (mis. bot utama + bot uji) sekaligus.
- Terjadi `conflict` / sesi saling menendang.
- Perlu memisahkan data per nomor.

## Procedure

1. **Satu proses = satu sesi = satu folder sesi.** Simpan sesi per nomor
   (`sessions/<nomor>/`) dan jalankan sebagai proses terpisah.
2. **Data terpisah** per nomor (database, stiker, pengaturan) atau beri kolom
   `nomor` di database bersama — pilih satu, jangan campur.
3. **Jangan memakai nomor yang sama di dua tempat** (bot Node + Hermes gateway,
   atau dua instance Railway). Ini penyebab `conflict` paling umum.
4. **Routing**: perintah khusus owner bisa tetap sama, tapi konfigurasi tiap proses
   dibaca dari `.env` berbeda.
5. **Pairing satu per satu**, bukan bersamaan di satu HP.
6. **Monitor** tiap proses terpisah (lihat `uptime-status`).

## Pitfalls

- Dua proses membaca folder sesi yang sama → saling menendang.
- Berbagi `db.json` tanpa kolom pemisah → data nomor A masuk nomor B.
- Menyalin `.env` tanpa mengubah kunci/nomor → salah identitas.
- Pairing dua nomor dengan folder sesi default → sesi tertimpa.
- Menganggap error `conflict` sebagai masalah jaringan.

## Verification

- Dua proses berjalan: keduanya `[CONNECTED]`, tidak ada `conflict` 10 menit.
- Pesan ke nomor A tidak masuk ke data nomor B.
- `node tools/cek-hermes-wa.js` → tidak ada tabrakan nomor.
