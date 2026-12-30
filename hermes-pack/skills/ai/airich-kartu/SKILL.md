---
name: airich-kartu
description: Kirim kartu kaya AIRich dengan cadangan tombol nativeFlow
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [AIRich, Kartu, Tabel, nativeFlow, Fallback]
related_skills: [pesan-interaktif, audio-lagu-musik]
---
# Kartu kaya AIRich + cadangan rapi

## When to Use

- Balasan bot butuh struktur: judul, tabel, daftar, kutipan, sorotan.
- Client mendukung AIRich asli, client lain harus tetap dapat versi rapi.
- Kartu tampil berantakan atau tabelnya jadi teks berantakan.

## Procedure

1. **Bangun kartu lewat kelas `AIRich`**, jangan menyusun string manual:
   `new AIRich('Judul').text('isi').table([['A','B'],['1','2']])`.
2. **Deteksi dukungan lebih dulu.** Kalau client mendukung AIRich asli → kirim kartu
   asli; kalau tidak → kirim `interactiveMessage` nativeFlow (judul + badan + tombol).
3. **Satu kartu satu topik.** Judul pendek, tabel maksimal 5–6 baris, angka
   rata kanan bila memungkinkan.
4. **Tombol di kartu memakai id perintah yang benar-benar ada** di router bot.
5. **Jangan kirim tabel lebar** — di layar HP akan terpotong. Pecah jadi dua kartu
   atau ringkas jadi daftar `label: nilai`.
6. **Sediakan teks murni sebagai cadangan terakhir**, supaya informasi tidak hilang
   di client yang tidak mendukung apa pun.

## Pitfalls

- Menaruh JSON mentah di `sendMessage` teks → terkirim sebagai teks, tidak dirender.
- Mencampur penanda markdown di dalam tabel AIRich → tampil sebagai karakter aneh.
- Tabel 10 kolom "supaya lengkap" → tidak terbaca.
- Menganggap semua client mendukung kartu → sebagian pengguna melihat pesan kosong.
- Tombol pada kartu tanpa handler → tombol mati (lihat skill pesan-interaktif).

## Verification

- Kirim satu kartu di HP: judul, tabel, tombol muncul dan bisa ditekan.
- Paksa jalur cadangan (client tanpa AIRich) → tetap ada isi yang terbaca.
- `node tools/uji-menu-kartu.js` dan `node tools/uji-tombol.js` hijau.
- Tidak ada peringatan "payload tidak valid" di log.
