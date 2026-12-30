---
name: game-html-mini
description: Game HTML mini: muat cepat, tetap jalan tanpa jaringan
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, H, T, M, L, M, i, n, i, ,,  , I, f, r, a, m, e, ,,  , S, a, n, d, b, o, x, ,,  , U, k, u, r, a, n, ,,  , A, s, e, t, ]]
    related_skills: [game-arena-bot, dashboard-web]
---

# Game HTML mini

## When to Use

- Mengirim game sebagai halaman HTML kecil (`lib/htmlmini.js`, `lib/htmlgame.js`,
  `lib/arcade-html.js`).
- Halaman kosong/tanpa gaya saat dibuka di preview.
- Perlu menjaga ukuran kiriman tetap kecil.

## Procedure

1. **Satu berkas HTML** berisi CSS + JS sebaris. Aset eksternal (CDN/font/gambar)
   tidak dimuat di preview tanpa jaringan — pakai data URI atau bentuk CSS.
2. **Ukuran kecil**: target < 100 KB per halaman; hindari pustaka besar.
3. **Kontrol sentuh**: tombol besar, area tekan ≥ 44 px, tanpa scroll horizontal.
4. **Simpan skor di localStorage**, jangan kirim ke server kecuali perlu.
5. **Suara wajib** (lihat `sfx-game`): WebAudio setelah interaksi pertama.
6. **Uji di iframe sandbox**: script jalan, tidak ada permintaan jaringan, tidak
   memanggil `localhost`.

## Pitfalls

- Memakai `<script src="https://...">` → game mati di preview.
- Gambar besar di-embed base64 → berkas membengkak dan lambat.
- Canvas ukuran tetap (1000 px) → terpotong di HP.
- Game memanggil API lokal untuk skor → gagal tanpa jaringan.
- Tanpa penanganan `touch` → tidak bisa dimainkan di HP.

## Verification

- `node tools/uji-halaman-sandbox.js` hijau.
- Buka halaman di HP: kontrol berfungsi, tidak ada scroll horizontal.
- Cabut jaringan: game tetap main (gaya & suara jalan).
- `node tools/uji-sfx-semua.js` hijau.
