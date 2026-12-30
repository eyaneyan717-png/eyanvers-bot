---
name: database-json-aman
description: Baca-tulis database JSON bot tanpa korup atau data hilang
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Database, JSON, Backup, Restore, Data]
related_skills: [ops-bot-wa, handover-nomor]
---
# Database JSON aman (baca, tulis, cadang, pulihkan)

## When to Use

- Menambah/mengubah data bot (pengguna, saldo, level, stiker, sesi game).
- Bot crash dan `database/db.json` dicurigai rusak/kosong.
- Pindah hosting (Railway/VPS) dan data harus ikut.
- Sebelum migrasi nomor ke Hermes (data harus dicadangkan dulu).

## Procedure

1. **Baca dulu, tulis kemudian.** Muat seluruh objek, ubah di memori, baru tulis
   sekali. Jangan tulis per-field secara terpisah.
2. **Tulis atomik** — pola yang aman:
   `tulis ke db.json.tmp` → `fs.renameSync(tmp, db.json)`.
   Ini mencegah berkas setengah jadi kalau proses mati di tengah.
3. **Cadangkan sebelum operasi berisiko**: salin `database/db.json` ke
   `database/cadangan/db-<tanggal>.json`. Satu berkas cukup per hari.
4. **Validasi sesudah tulis**: baca ulang berkas, `JSON.parse`, dan bandingkan
   jumlah kunci utama sebelum vs sesudah. Kalau berkurang → pulihkan cadangan.
5. **Jangan menyimpan data sensitif mentah** (token, nomor utuh) di db; simpan
   penanda, dan taruh rahasia di `.env`.
6. Saat pindah hosting, pastikan folder `database/` berada di **volume persisten**,
   bukan filesystem sementara container.

## Pitfalls

- Menulis `db.json` kosong ketika `JSON.parse` gagal (try/catch yang salah) →
  seluruh data pengguna hilang permanen. Kalau parse gagal: **berhenti**, cadangkan
  berkas rusaknya, jangan menimpa.
- Dua proses menulis bersamaan (bot + dashboard/gateway) → berkas saling menimpa.
  Pastikan hanya satu penulis, atau pakai kunci lock.
- Menyalin folder `database/` sebagai direktori lalu membaca `db.json` dari nama
  folder → gagal. Petakan berkas satu per satu.
- Menaruh `db.json` di dalam repo git publik → data pribadi ikut terunggah.
- Backup di folder yang sama dihapus bersama-sama saat bersih-bersih.

## Verification

- `node -e "JSON.parse(require('fs').readFileSync('database/db.json'))"` → tanpa error.
- Bandingkan ukuran berkas sebelum/sesudah; lonjakan/penurunan drastis = curiga.
- `node tools/uji-migrasi-hermes.js` → bagian "cadangan: database ikut" harus lulus.
- Restore diuji sekali: pulihkan cadangan ke folder uji, parse, cek jumlah kunci.
