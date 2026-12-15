# Audit Game Center — HTML arcade di WhatsApp

**Status:** implementasi HTML arcade dan integrasi `.gamecenter` selesai; **24 cek audit otomatis lulus**. Pengujian langsung di perangkat WhatsApp pemilik tetap diperlukan.

## Temuan dan keputusan desain

Game Center berisi banyak permainan yang alurnya cocok tetap berada di chat—misalnya catur/Ludo/UNO, kuis, dan permainan multiplayer. Aksi permainan itu harus diproses bot agar giliran, pemain, sesi, dan hadiah tetap valid. Mengganti semuanya dengan file HTML lokal akan memutus alur ke database dan saldo bot.

Yang lebih cocok diberi mode HTML adalah mini-game **single-player dan visual** yang dimainkan dengan sentuhan:

| Permainan HTML | Asal ide di Game Center | Alasan |
|---|---|---|
| Tap Flight | Flappy / Flappy Bird | Gameplay arcade lebih alami dengan kanvas dan tap berulang. |
| Puzzle 8 | Puzzle geser 8 | Papan 3×3 lebih mudah dilihat dan digeser langsung. Pengacakan memakai langkah legal agar susunannya selalu solvable. |
| Memory Match | Hafalan / Simon memory | Kartu tertutup dan pasangan visual lebih cocok daripada mengetik emoji. |

Ketiganya ditambahkan sebagai **mode baru**, bukan mengganti permainan chat yang sudah ada. Permainan lain tetap bisa dimainkan dengan perintah lamanya.

## Implementasi

- `.gamehtml` mengirim `assets/games/eyanvers-arcade.html` sebagai dokumen `text/html`, bukan URL website.
- `.gamecenter` memiliki grup **“Game HTML — buka di WhatsApp”** dengan tombol ke `.gamehtml`.
- HTML satu file: CSS, JavaScript, bentuk grafis, dan logika game semuanya inline; tidak memakai CDN, font, gambar, API, `fetch`, cookies, atau `localStorage`.
- Skor bersifat lokal selama file dibuka. Tidak terhubung ke saldo atau database bot; permainan HTML tidak dapat dipercaya sebagai sumber hadiah uang.
- Jika viewer pada perangkat menonaktifkan JavaScript, gunakan permainan chat asli: `.flappy`, `.puzzle8`, atau `.hafalan`.

## Kesesuaian dengan WhatsApp

Dokumentasi WhatsApp menyebut dokumen HTML dibuka di **restricted web viewer** di WhatsApp, dan permintaan ke sumber eksternal dapat diblokir. Karena itu file dibuat mandiri tanpa aset eksternal. Dokumentasi tidak menjamin perilaku JavaScript sama pada setiap versi/perangkat, sehingga tap, navigasi, dan render perlu dicoba di WhatsApp yang dipakai pengguna.

WhatsApp Flows adalah alternatif resmi untuk layar interaktif terstruktur yang berjalan di WhatsApp, tetapi bukan berkas HTML bebas; integrasi Flows tidak termasuk dalam implementasi bot Baileys ini.

## Audit otomatis

Jalankan:

```bash
AUDIT_MODE=1 node audit-game-html.js
```

Audit memeriksa registrasi command/kategori, payload dokumen, keberadaan tombol di Game Center, tiga game, sintaks script, ukuran file, kontrol sentuh, dan ketiadaan resource/network/storage eksternal. Simulasi DOM juga menjalankan boot script, tap Flappy, Puzzle 8 (termasuk cek solvable dan satu langkah), serta tap Memory Match. `audit-menu.js` dan `audit-tag-game.js` juga dijalankan sebagai regresi.

## Referensi

- [WhatsApp Help Center — About the WhatsApp web viewer](https://faq.whatsapp.com/3663529557148478)
- [Meta for Developers — WhatsApp Flows](https://developers.facebook.com/docs/whatsapp/flows)
- [Meta for Developers — Interactive reply buttons messages](https://developers.facebook.com/docs/whatsapp/cloud-api/messages/interactive-reply-buttons-messages/)
