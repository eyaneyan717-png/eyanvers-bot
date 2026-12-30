---
name: rollout-bertahap
description: Rilis fitur baru ke sebagian pengguna lebih dulu
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, R, i, l, i, s, ,,  , R, o, l, l, o, u, t, ,,  , S, a, k, e, l, a, r, ,,  , R, i, s, i, k, o, ,,  , R, o, l, l, b, a, c, k, ]]
    related_skills: [sakelar-fitur, versi-rilis-changelog]
---

# Rollout bertahap

## When to Use

- Fitur baru berisiko (mengubah alur, memakai kuota, menyentuh data).
- Ingin mencoba ke satu grup dulu sebelum semua pengguna.
- Butuh rollback cepat tanpa deploy ulang.

## Procedure

1. **Di balik sakelar**, default mati. Nyalakan untuk satu grup uji (`grup:<id>:fitur`).
2. **Tahapan**: grup uji → 10% grup → semua. Tiap tahap minimal 1 hari atau
   sejumlah pemakaian yang wajar.
3. **Ukur sebelum lanjut**: error rate, keluhan, waktu balas, pemakaian kuota.
   Tetapkan kriteria berhenti (mis. > 3 laporan dalam sehari).
4. **Rollback = matikan sakelar**, bukan `git revert` + deploy (lebih lambat).
5. **Catat** di changelog: fitur, tanggal, cakupan, hasil.
6. **Kode lama tetap ada** sampai rollout penuh, supaya rollback benar-benar cepat.

## Pitfalls

- Rollout tanpa kriteria berhenti → masalah dibiarkan berlarut.
- Menghapus kode lama saat masih tahap 1 → rollback berarti deploy ulang.
- Mengukur hanya "tidak ada error di log" (pengguna tidak selalu melapor).
- Sakelar di memori → hilang saat restart, fitur menyala/tutup sendiri.
- Menyalakan untuk semua grup sekaligus pada jam sibuk.

## Verification

- Sakelar per grup bekerja: grup A punya fitur, grup B tidak.
- Rollback diuji: sakelar off → perilaku lama kembali < 1 menit.
- Catatan rollout lengkap (tanggal, cakupan, hasil).
