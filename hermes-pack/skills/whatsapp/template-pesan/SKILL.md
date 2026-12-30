---
name: template-pesan
description: Susun teks pesan bot yang konsisten dan tidak berantakan
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, T, e, m, p, l, a, t, e, ,,  , P, e, s, a, n, ,,  , F, o, r, m, a, t, ,,  , K, o, n, s, i, s, t, e, n, s, i, ,,  , U, X, ]]
    related_skills: [menu-registry, airich-kartu]
---

# Template pesan bot

## When to Use

- Banyak teks pesan tersebar di berbagai berkas (`lib/pesan-bot.js`, `lib/teks-*`).
- Pesan tidak konsisten (kadang pakai emoji, kadang tidak; kadang "kamu", kadang "anda").
- Perlu mengubah satu teks tanpa menyentuh 20 tempat.

## Procedure

1. **Satu tempat untuk teks yang berulang**: sapaan, penolakan, error, bantuan.
   Kalau perlu diubah, cukup satu titik.
2. **Pola tetap**: judul/emoji penanda → isi 1–3 baris → aksi berikutnya (tombol).
3. **Gaya konsisten**: pilih "kamu" atau "anda", pilih emoji penanda per jenis pesan,
   dan pakai di semua tempat.
4. **Panjang terkendali**: obrolan ≤ 6 baris; daftar memakai bullet, bukan paragraf.
5. **Selalu ada jalan keluar**: pesan error menyebutkan apa yang bisa dilakukan
   pengguna ("coba lagi", "ketik .menu").
6. **Tanpa jargon internal**: jangan tampilkan nama fungsi/berkas ke pengguna.

## Pitfalls

- Teks ditulis ulang di banyak berkas → berubah tidak merata.
- Emoji berbeda-beda untuk hal yang sama (⚠️ vs ❗) → terlihat tidak rapi.
- Pesan error tanpa solusi → pengguna bingung.
- Template memuat data pengguna tanpa sanitasi → mention/JID mentah tampil.
- Teks terlalu panjang sampai terpotong di tengah.

## Verification

- Ubah satu teks di satu tempat → semua kemunculan ikut berubah.
- Semua pesan error menyebut langkah berikutnya.
- `node tools/uji-konteks.js` dan `npm run uji:kode` hijau.
