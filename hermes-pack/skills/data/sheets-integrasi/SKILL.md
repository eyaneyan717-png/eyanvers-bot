---
name: sheets-integrasi
description: Sinkronkan data bot ke Google Sheets dengan aman
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, S, h, e, e, t, s, ,,  , G, o, o, g, l, e, ,,  , S, i, n, k, r, o, n, ,,  , K, u, n, c, i, ,,  , C, S, V, ]]
    related_skills: [api-pihak-ketiga, database-json-aman]
---

# Integrasi Google Sheets

## When to Use

- Owner ingin melihat data bot (pengguna, transaksi, rekap) di Sheets.
- Perlu ekspor/impor data massal.
- Sinkronisasi gagal atau menimpa data penting.

## Procedure

1. **Service account** disimpan sebagai rahasia (`.env`/secret file), **bukan** di
   repo. Bagikan spreadsheet ke email service account (izin editor).
2. **Arah sinkronisasi ditentukan**: satu arah (bot → Sheets) lebih aman daripada
   dua arah. Kalau dua arah, butuh kolom `updated_at` dan aturan pemenang.
3. **Tulis per batch** (mis. 100 baris sekali kirim) agar cepat dan tidak kena limit.
4. **Idempoten**: pakai id unik per baris (nomor/`event_id`) supaya tidak dobel saat
   sinkron diulang.
5. **Jangan menaruh data sensitif mentah** (token, nomor lengkap) di sheet yang bisa
   dibagikan; gunakan penanda.
6. **Jadwalkan** (mis. tiap jam) dan catat waktu sinkron terakhir.

## Pitfalls

- Kunci service account ter-commit → akses spreadsheet bocor.
- Batch 5.000 baris sekali → timeout dan sinkron setengah jadi.
- Dua arah tanpa aturan → data saling menimpa.
- Menyinkron ulang tanpa id unik → baris dobel.
- Sheets dipakai sebagai database utama → lambat dan rapuh.

## Verification

- Sinkron 500 baris: semua masuk, tidak ada duplikat saat dijalankan dua kali.
- Spreadsheet tidak bisa diakses tanpa izin.
- Kunci tidak tercetak di log/commit (`grep` pola kunci → kosong).
- Data utama bot tetap di database lokal.
