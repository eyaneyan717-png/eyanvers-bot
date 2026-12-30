---
name: spotify-ui-halaman
description: Kelola halaman UI Spotify di dalam bot
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, S, p, o, t, i, f, y, ,,  , U, I, ,,  , H, a, l, a, m, a, n, ,,  , P, r, a, t, i, n, j, a, u, ,,  , A, s, e, t, ]]
    related_skills: [dashboard-web, audio-lagu-musik]
---

# Halaman UI Spotify (pratinjau)

## When to Use

- Perintah musik memakai halaman UI (`lib/spotify-ui.js`) dan pratinjaunya.
- Halaman tampil tanpa gaya/album art.
- Perlu memperbarui tangkapan layar di `contoh-ui/` (dipakai uji).

## Procedure

1. **Aset harus sebaris atau relatif.** Preview berjalan di iframe tanpa jaringan,
   jadi CSS/JS/gambar eksternal tidak akan dimuat. Sematkan gaya di dalam HTML dan
   pakai data URI untuk gambar kecil.
2. **Data dari server**, bukan dari browser: browser pengguna tidak boleh memanggil
   `localhost` — sediakan endpoint relatif `/api/...`.
3. **Tema terang, tata letak jelas**: judul, artis, kontrol pemutar, daftar lagu.
   Hindari efek kaca gelap/glow yang membuat teks sulit dibaca.
4. **Kontrol memakai tombol sungguhan** yang mengirim perintah ke bot, bukan poll.
5. **Tangkapan layar `contoh-ui/*.jpg`** dipakai `tools/uji-spotify-ui.js`; kalau
   UI berubah, perbarui gambarnya agar uji tetap mewakili tampilan nyata.
6. **Uji di layar kecil**: 360 px lebar, tanpa scroll horizontal.

## Pitfalls

- Memakai font/ikon dari CDN → tampil rusak di preview tanpa jaringan.
- Menaruh tautan `http://localhost:8080` di HTML klien → mati di luar mesin server.
- Halaman berat (video latar) → lambat dibuka di HP.
- Mengubah UI tanpa memperbarui uji → uji hijau tapi tampilan beda.
- Menjanjikan pemutaran penuh lagu berhak cipta.

## Verification

- `node tools/uji-spotify-ui.js` hijau.
- Halaman dibuka di 360 px: tidak ada teks terpotong, tombol bisa ditekan.
- Cabut jaringan pada iframe → tetap ada gaya & isi (karena sebaris).
