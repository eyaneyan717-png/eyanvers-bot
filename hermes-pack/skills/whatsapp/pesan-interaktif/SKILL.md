---
name: pesan-interaktif
description: Kirim tombol, list, dan kartu WhatsApp yang hidup
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [WhatsApp, Tombol, ListMessage, nativeFlow, UX]
related_skills: [ops-bot-wa, stiker-klip-wa]
---
# Pesan interaktif WhatsApp (tombol, list, kartu)

## When to Use

- Menu bot perlu tombol yang **bisa ditekan** (bukan teks "balas 1/2/3").
- Butuh daftar pilihan panjang → `listMessage` / `single_select`.
- Butuh aksi cepat: telepon, buka tautan, salin kode, kirim lokasi.
- Ada keluhan "tombolnya tidak muncul" atau "ditekan tidak ada reaksi".

## Procedure

1. **Pilih bentuk yang tepat sebelum menulis kode**

   | Kebutuhan | Bentuk | Catatan |
   |---|---|---|
   | 1–3 pilihan cepat | `templateButtons` / `quick_reply` | id tombol = perintah bot |
   | 4–10 pilihan | `nativeFlow` `single_select` | aman untuk menu |
   | >10 pilihan | `listMessage` (sections + rows) | judul & deskripsi wajib pendek |
   | buka tautan / telepon | `cta_url` / `cta_call` | tanpa handler di bot |
   | salin kode | `cta_copy` | kode tanpa spasi |
   | kirim lokasi | `send_location` | butuh lat/lon |

2. **Setiap id tombol WAJIB punya handler.** Kalau id `menu.game` ditekan, router
   harus menemukan perintah yang sama; id tanpa handler = tombol mati.
3. **Kirim lewat jalur interaktif**, jangan menyisipkan JSON mentah ke `sendMessage`
   teks biasa — server WA akan mengabaikannya tanpa error.
4. **Selalu siapkan fallback teks.** Client lama / versi WA tertentu tidak
   merender tombol. Fallback = teks bernomor yang tetap bisa dibalas.
5. **Uji klik-nya, bukan cuma tampilnya.** Jalankan audit tombol repo lalu periksa
   daftar "mati" harus kosong.
6. Badge centang biru / verifikasi bisnis **tidak mungkin** dari sisi bot — jangan
   dijanjikan ke pengguna.

## Pitfalls

- **Poll bukan tombol.** Poll hanya sah untuk satu hal: voting grup (`.poll`).
  Memakai poll sebagai menu membuat pilihan tidak terbaca sebagai perintah.
- ID tombol berisi spasi/emoji → handler tidak match. Pakai `kategori.aksi`.
- Terlalu banyak tombol dalam satu pesan → sebagian dipotong WA. Pecah jadi 2 langkah.
- Menaruh seluruh menu di satu pesan panjang → tidak terbaca di layar HP; pakai
  `listMessage`.
- Menganggap "tombol terkirim" = "tombol berfungsi". Tanpa uji klik, ini asumsi.

## Verification

- `node tools/audit-tombol.js` → 0 mati / 0 rusak / 0 poll-salah-pakai.
- `node tools/uji-menu-kartu.js` → semua kartu terkirim sesuai skema.
- Uji manual: tekan 1 tombol di HP, pastikan balasan bot muncul < 3 detik.
- Kalau ada tombol baru, pastikan muncul di menu (fitur tersembunyi = tidak ada).
