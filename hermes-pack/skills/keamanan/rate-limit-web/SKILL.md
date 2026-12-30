---
name: rate-limit-web
description: Batasi permintaan ke endpoint web dan webhook
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, R, a, t, e, L, i, m, i, t, ,,  , W, e, b, ,,  , E, n, d, p, o, i, n, t, ,,  , B, a, n, ,,  , A, n, t, i, B, r, u, t, e, ]]
    related_skills: [dashboard-web, validasi-payload]
---

# Rate limit endpoint web

## When to Use

- Dashboard/webhook bisa diakses publik.
- Ada percobaan brute force kunci, atau endpoint dibanjiri.
- Perlu membatasi tanpa memblokir pengguna sah.

## Procedure

1. **Hitung per IP + per endpoint** dalam jendela waktu (mis. 30 permintaan/menit),
   simpan di Map dengan pembersihan berkala.
2. **Endpoint sensitif lebih ketat**: login/webhook pembayaran 5–10 permintaan/menit,
   dan jeda bertambah setelah beberapa kegagalan.
3. **Balas 429** dengan header `Retry-After`, bukan diam atau 500.
4. **Jangan percaya `X-Forwarded-For`** mentah; pakai IP koneksi atau konfigurasi
   proxy yang jelas (kalau di belakang proxy, percayai satu hop saja).
5. **Health check dikecualikan** dari limit supaya monitor tidak terblokir.
6. **Log ringkas**: IP (disamarkan), endpoint, status — tanpa isi payload.

## Pitfalls

- Menyimpan counter tanpa pernah membersihkan Map → memori naik terus.
- Limit terlalu ketat untuk dashboard yang memuat banyak aset (satu halaman = 30
  permintaan) → pengguna sah ikut terblokir.
- Blokir permanen otomatis tanpa cara membuka.
- Mempercayai header IP dari klien → limit bisa diakali.
- Menampilkan alasan detail di 401/429 yang membantu penyerang.

## Verification

- Kirim 40 permintaan cepat → sebagian dibalas 429 dengan `Retry-After`.
- Setelah jendela lewat, permintaan normal dilayani lagi.
- Dashboard tetap terbuka normal (aset tidak terkena limit).
- Memori tidak naik setelah 1.000 permintaan.
