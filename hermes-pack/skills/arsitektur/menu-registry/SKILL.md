---
name: menu-registry
description: Tambah perintah dan menu tanpa merusak registry
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, M, e, n, u, ,,  , R, e, g, i, s, t, r, y, ,,  , F, i, t, u, r, ,,  , K, a, t, e, g, o, r, i, ,,  , B, a, t, a, s,  , T, e, k, s, ]]
    related_skills: [gate-uji-repo, tombol-router]
---

# Registry menu & perintah

## When to Use

- Menambah perintah/menu baru di bot.
- Perintah baru tidak muncul di menu, atau menu terpotong.
- Jumlah fitur berubah tanpa sengaja (regresi).

## Procedure

1. **Daftarkan di `commands/index.js`** (registry) — perintah yang tidak terdaftar
   tidak akan dipanggil, walau berkasnya ada.
2. **Kategori & emoji** memakai peta yang sudah ada di `lib/menu-bot.js` (`EMOJI_KAT`);
   jangan membuat kategori baru untuk satu perintah.
3. **Hormati batas teks WhatsApp**: `MAX_TEKS = 3800` dan per kategori
   `BATAS_ISI = 950 - CADANGAN_NAV`. Menu yang terlalu panjang WAJIB dipecah per
   kategori, bukan dipotong mentah.
4. **Setiap entri menu harus punya handler nyata.** Fitur interaktif wajib muncul di
   menu, dan sebaliknya menu tidak boleh memuat fitur yang belum jadi.
5. **Jumlah fitur adalah metrik**: jalankan `node tools/cek-menu-lengkap.js` sebelum
   dan sesudah. Angka turun = ada yang hilang.
6. **Deskripsi satu baris** per perintah: "kata kunci — hasil". Tanpa itu pengguna
   tidak tahu apa yang dilakukan.

## Pitfalls

- Menambah berkas di `commands/` tanpa mendaftar di registry.
- Satu kategori berisi 60 perintah → terpotong dan tidak terbaca.
- Menu memuat fitur yang sudah dihapus → tombol mati.
- Menjatuhkan jumlah fitur tanpa sadar karena refactor.
- Menaruh navigasi di akhir teks panjang (pengguna tidak menemukannya).

## Verification

- `node tools/cek-menu-lengkap.js` → total fitur tidak turun.
- `node tools/audit-tombol.js` → 0 mati / 0 rusak.
- Perintah baru bisa dipanggil persis seperti yang ditulis di menu.
- Menu tiap kategori < batas teks dan bisa dibuka di HP.
