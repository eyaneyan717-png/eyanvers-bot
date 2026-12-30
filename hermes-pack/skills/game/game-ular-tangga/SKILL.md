---
name: game-ular-tangga
description: Papan ular tangga: aturan, dadu, dan giliran benar
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, U, l, a, r, T, a, n, g, g, a, ,,  , D, a, d, u, ,,  , P, a, p, a, n, ,,  , G, i, l, i, r, a, n, ,,  , M, u, l, t, i, p, l, a, y, e, r, ]]
    related_skills: [game-ludo-giliran, game-arena-bot]
---

# Ular tangga (papan & aturan)

## When to Use

- Mengelola game ular tangga (`lib/game-ular.js`).
- Pemain "tidak naik" padahal mendarat di kaki tangga.
- Giliran macet atau dua pemain main bersamaan.

## Procedure

1. **Aturan tetap** sesuai papan aslinya: lempar dadu 1–6, jalan maju, mendarat di
   kaki tangga → naik, mendarat di kepala ular → turun. Peta `NAIK` dan `TURUN`
   sudah ada di modul — jangan mengarang peta baru.
2. **Lewat 100 = menang persis.** Kalau langkah melebihi 100, pemain tetap di tempat
   (atau aturan yang dipilih) — tentukan satu aturan dan pakai konsisten.
3. **Satu state per grup**: giliran siapa, posisi tiap pemain, riwayat lemparan.
   Simpan di satu objek per `chat`.
4. **Lempar dadu harus acak**, bukan `Math.random()` yang di-seed sama tiap restart.
5. **Kontrol memakai tombol** (`quick_reply`) — bukan poll. Id tombol = perintah
   "lempar"/"keluar".
6. **Batas pemain & waktu**: maksimum 4–6 pemain, lewati giliran yang diam > 60 detik.

## Pitfalls

- Menumpuk state di variabel global → dua grup saling mengganggu.
- Lupa menerapkan ular setelah tangga (atau sebaliknya) → posisi salah.
- Dadu dihitung ulang saat render → angka berubah tiap kali papan digambar.
- Papan teks terlalu lebar untuk layar HP → pecah per baris 10 kotak.
- Pemain keluar tanpa membersihkan state → grup tidak bisa mulai game baru.

## Verification

- Simulasikan 20 lemparan: posisi konsisten dengan peta `NAIK`/`TURUN`.
- Menang tepat di 100; lemparan berlebih tidak membuat posisi > 100.
- Dua grup berjalan bersamaan tanpa saling mengubah posisi.
