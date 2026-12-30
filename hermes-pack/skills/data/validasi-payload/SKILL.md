---
name: validasi-payload
description: Jangan percaya input: validasi sebelum diproses
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, V, a, l, i, d, a, s, i, ,,  , I, n, p, u, t, ,,  , S, c, h, e, m, a, ,,  , W, e, b, h, o, o, k, ,,  , K, e, a, m, a, n, a, n, ]]
    related_skills: [api-pihak-ketiga, webhook-pembayaran]
---

# Validasi payload & input

## When to Use

- Menerima data dari webhook, API pihak ketiga, atau input pengguna.
- Bot crash karena field hilang / tipe salah.
- Perlu memastikan angka & id tidak aneh.

## Procedure

1. **Cek bentuk minimal**: objek? field wajib ada? tipe benar (string/number/array)?
   Tulis pemeriksa kecil sendiri, tidak perlu pustaka berat.
2. **Batas nilai**: angka dalam rentang wajar (harga > 0 dan < batas atas), string
   panjang terbatas, array maksimal N item.
3. **Sanitasi sebelum dipakai**: jangan masukkan input mentah ke path berkas
   (`../`), perintah shell, atau HTML (XSS di dashboard).
4. **Tolak dengan jelas**: kembalikan 400 + pesan singkat; jangan lanjut "sebisanya".
5. **Log penolakan** (tanpa data sensitif) untuk melacak sumber data rusak.
6. **Uji payload rusak**: kosong, null, angka sebagai string, array besar.

## Pitfalls

- `JSON.parse` tanpa try/catch → crash pada body rusak.
- Memakai `Number(x)` yang mengubah `"abc"` jadi `NaN` lalu menyimpan `NaN`.
- Field opsional dianggap wajib (atau sebaliknya) → perilaku tidak konsisten.
- Menjalankan perintah shell dengan input pengguna (injeksi).
- Menerima ukuran body tanpa batas → memori habis.

## Verification

- Uji 6 payload cacat → semuanya ditolak 400, bot tetap hidup.
- Payload sah → diproses normal.
- Path traversal (`../../.env`) ditolak/diabaikan.
- Log menunjukkan alasan penolakan tanpa isi sensitif.
