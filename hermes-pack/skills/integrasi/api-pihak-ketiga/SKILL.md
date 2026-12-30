---
name: api-pihak-ketiga
description: Panggil API luar dengan timeout, retry, dan kunci yang aman
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, A, P, I, ,,  , T, i, m, e, o, u, t, ,,  , R, e, t, r, y, ,,  , B, a, c, k, o, f, f, ,,  , K, u, n, c, i, ]]
    related_skills: [rahasia-aman, validasi-payload]
---

# API pihak ketiga

## When to Use

- Menambah layanan baru (AI, gambar, cuaca, pembayaran) yang butuh HTTP.
- Bot menggantung atau error beruntun saat layanan luar down.
- Kunci API bocor di log atau kode.

## Procedure

1. **Selalu pakai timeout** (mis. 10–15 detik) dengan `AbortController`. Tanpa itu
   satu permintaan bisa menahan bot selamanya.
2. **Retry terbatas**: maksimal 2–3 kali, hanya untuk error sementara (5xx, timeout),
   dengan jeda bertambah (backoff) + sedikit acak. Jangan retry untuk 400/401.
3. **Kunci dari `.env`**, dikirim di header (`Authorization`), tidak di URL.
   Jangan pernah mencetak kunci; saring pesan error.
4. **Hormati batas laju**: baca header `Retry-After`, cache hasil yang stabil.
5. **Validasi respons** sebelum dipakai (bentuk & tipe). Layanan bisa mengembalikan
   HTML error alih-alih JSON.
6. **Sediakan fallback**: kalau layanan A mati, pakai B atau jawab jujur
   (lihat `rantai-model-fallback`).
7. **Catat metrik**: jumlah panggilan, kegagalan, latensi rata-rata.

## Pitfalls

- Kunci di query string → tercatat di log proxy/riwayat.
- Retry tanpa batas → membanjiri layanan dan diblokir.
- Retry pada 401 → tidak akan pernah berhasil, hanya membuang kuota.
- Menganggap respons 200 = JSON sah.
- Tidak ada timeout → bot terlihat mati saat layanan lambat.

## Verification

- Layanan disimulasikan lambat → bot tetap membalas dalam batas waktu.
- Layanan mengembalikan 5xx → retry maksimal 3× lalu pesan sopan.
- 401 → tidak di-retry, ada pesan jelas untuk owner (tanpa kunci).
- `grep` kunci di log & repo → kosong.
