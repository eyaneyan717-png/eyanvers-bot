---
name: backup-restore-otomatis
description: Cadangkan data bot berkala dan buktikan bisa dipulihkan
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, B, a, c, k, u, p, ,,  , R, e, s, t, o, r, e, ,,  , J, a, d, w, a, l, ,,  , D, a, t, a, b, a, s, e, ,,  , B, u, k, t, i, ]]
    related_skills: [database-json-aman, cron-pengingat]
---

# Backup & restore otomatis

## When to Use

- Sebelum migrasi hosting, sebelum migrasi nomor ke Hermes, atau sebelum perubahan
  besar pada data.
- Data hilang/rusak dan perlu dipulihkan.
- Perlu rutin mencadangkan tanpa mengingat.

## Procedure

1. **Tentukan yang dicadangkan**: `database/`, `sessions/`, `.env` (terenkripsi/aman),
   `assets` kecil yang penting, `voices/`. **Jangan** cadangkan `node_modules`.
2. **Beri nama bertanggal**: `cadangan-YYYYMMDD-HHMM.json/zip` supaya jelas.
3. **Simpan di luar folder kerja** (atau folder yang tidak ikut dibersihkan) —
   backup di folder yang sama akan hilang bersama saat bersih-bersih.
4. **Jadwalkan** (cron/`setInterval` harian) dan **batasi jumlah** (mis. 7 terakhir),
   hapus yang tertua.
5. **Buktikan bisa dipulihkan**: minimal sekali, pulihkan ke folder uji, parse,
   bandingkan jumlah entri. Backup yang belum pernah diuji bukan backup.
6. **Catat** waktu backup terakhir di status/log supaya bisa diperiksa.

## Pitfalls

- Menyalin `database/` sebagai folder tapi memulihkan dengan nama berkas salah.
- Backup berisi `.env` lalu diunggah ke repo publik.
- Menumpuk backup selamanya sampai disk penuh.
- Menimpa backup terakhir saat cadangan gagal (harus: gagal = jangan timpa).
- Menganggap "file zip ada" = "bisa dipulihkan".

## Verification

- `node tools/uji-migrasi-hermes.js` → bagian "cadangan: database ikut" lulus.
- Restore ke folder uji: `JSON.parse` sukses, jumlah entri sama.
- Hanya N backup terakhir tersimpan setelah 10 kali jalan.
