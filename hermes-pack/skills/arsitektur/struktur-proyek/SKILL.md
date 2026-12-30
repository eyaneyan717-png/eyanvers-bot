---
name: struktur-proyek
description: Atur folder dan modul supaya mudah dicari dan diuji
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, S, t, r, u, k, t, u, r, ,,  , F, o, l, d, e, r, ,,  , M, o, d, u, l, ,,  , O, r, g, a, n, i, s, a, s, i, ,,  , R, e, f, a, c, t, o, r, ]]
    related_skills: [menu-registry, dokumentasi-repo]
---

# Struktur proyek

## When to Use

- Repo makin besar: bingung menaruh kode baru di mana.
- Ada duplikasi logika di beberapa berkas.
- Perlu memindahkan kode tanpa merusak require.

## Procedure

1. **Pembagian tetap**: `lib/` (logika), `commands/` (perintah & teks), `tools/`
   (skrip uji/alat), `assets/` + `data/` (aset & data), `hermes-pack/` (skill).
2. **Satu modul satu tanggung jawab**: inti (aturan) dipisah dari tampilan (HTML/teks),
   seperti `game-tetris.js` vs `tetris-inti.js`.
3. **Nama modul menggambarkan isi**: `antispam`, `tombol-router`, `menu-bot`,
   bukan `util2`, `baru`, `fix`.
4. **Require relatif konsisten** dari akar (`../lib/x`) dan hindari require melingkar.
5. **Pindah berkas = perbarui semua rujukan** lalu jalankan gate; jangan biarkan
   berkas "setengah dipindah" dengan dua salinan.
6. **Catat struktur di `README`/dokumen** supaya orang (dan agen) tidak menebak.

## Pitfalls

- Dua berkas dengan logika sama (salin-tempel) → bug diperbaiki di satu tempat saja.
- `require` melingkar → nilai `undefined` yang sulit dilacak.
- Berkas `lib/` yang tidak di-require siapa pun → kode mati menumpuk.
- Memindahkan berkas tanpa memperbarui uji → gate merah tanpa sebab jelas.
- Folder "v2" yang isinya salinan lama.

## Verification

- Semua berkas `lib/` dirujuk minimal satu tempat (tidak ada yatim).
- `node --check` semua berkas lolos; gate utama hijau setelah refactor.
- `node tools/cek-menu-lengkap.js` jumlah fitur sama sebelum/sesudah.
