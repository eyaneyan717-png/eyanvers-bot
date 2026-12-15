# Audit Game Center — HTML Arcade di WhatsApp

**Status implementasi:** Game Center sekarang menampilkan HTML Arcade, Catur, Ludo, Ular Tangga, UNO, dan Sonic langsung di halaman utama. TicTacToe juga ditulis sebagai perintah langsung dan ada di kategori Papan. Katalog berisi 175 pilihan: 174 perintah dengan kategori `game` ditambah Truth or Dare yang dikategorikan `fun`. Katalog lengkap tersedia lewat halaman kategori, dan semua 174 perintah game diuji otomatis. **Pengujian langsung pada perangkat WhatsApp tetap diperlukan**, terutama untuk memastikan tampilan interactive menu dan perilaku JavaScript di viewer.

## Temuan: kenapa game tidak terlihat

Sebelumnya daftar `Game Lain` dipotong pada 60 entri, sehingga game yang letaknya lebih jauh secara alfabetis—termasuk Sonic—tidak pernah dimasukkan ke panel. Selain itu, jalur fallback panel poll WhatsApp hanya menerima maksimal 12 opsi, sedangkan beberapa kategori digabung menjadi satu daftar yang jauh lebih panjang. Jika interactive menu tidak tampil, pilihan select juga tidak selalu terlihat di pesan teks fallback.

Game Center sekarang memakai satu menu kategori pada halaman utama, subhalaman 7 game dengan navigasi, dan teks yang mencetak perintah-perintah di halaman aktif. Setiap daftar maksimal 10 baris (7 game + maksimal 3 pilihan navigasi), sehingga tidak lagi bergantung pada satu select panjang dan aman untuk batas menu/poll yang umum.

## HTML Arcade

- `.gamehtml` mengirim `assets/games/eyanvers-arcade.html` sebagai dokumen `text/html` **langsung ke chat**; bukan URL situs.
- Tombol **HTML Arcade** ditempatkan pertama di Game Center, dan teks menu juga memberi cara ketik `.gamehtml`.
- File mandiri berisi Tap Flight, Puzzle 8, dan Memory Match. CSS, JavaScript, grafis, dan logika game inline; tidak memakai CDN, font, gambar, API, `fetch`, cookies, atau `localStorage`.
- Skor HTML hanya lokal dan tidak terhubung ke saldo/database bot.
- Viewer WhatsApp membatasi dokumen HTML. HTML berhasil dikirim sebagai lampiran **tidak menjamin JavaScript interaktif berjalan di semua versi/perangkat**. Jika game HTML tidak merespons, game chat seperti `.flappy`, `.puzzle8`, atau `.hafalan` tetap tersedia.

## Cakupan Game Center

Halaman utama menampilkan akses langsung ke HTML Arcade, Catur, Ludo, Ular Tangga, UNO, dan Sonic Ring Runner; teksnya juga mencantumkan TicTacToe. Kategori Kuis, Seru, Papan & Multiplayer, serta Game Lain memakai navigasi halaman. Setiap halaman juga menampilkan perintah dalam teks biasa, jadi daftar tetap terbaca ketika tombol interaktif tidak didukung klien WhatsApp.

## Audit otomatis

Jalankan:

```bash
AUDIT_MODE=1 node audit-game-html.js
```

Audit memeriksa pengiriman dokumen HTML, pintasan Game Center, seluruh 174 game registry pada halaman-halaman kategori, batas 10 opsi per halaman dan navigasinya, daftar teks fallback, serta tiga mini-game. Simulasi DOM menguji boot script, Tap Flight, Puzzle 8 (termasuk solvability dan satu langkah), dan Memory Match.

Pemeriksaan regresi yang dijalankan:

```bash
AUDIT_MODE=1 node audit-menu.js
AUDIT_MODE=1 node audit-tag-game.js
```

## Catatan kompatibilitas WhatsApp

Dokumentasi WhatsApp menyebut dokumen HTML dibuka di **restricted web viewer**, dan permintaan ke sumber eksternal dapat diblokir. File dibuat mandiri tanpa aset eksternal. Perilaku JavaScript tidak dijamin sama pada setiap versi/perangkat, sehingga interaksi tetap perlu dicoba langsung di WhatsApp yang digunakan.

WhatsApp Flows adalah alternatif resmi untuk layar interaktif terstruktur yang berjalan di WhatsApp, tetapi bukan berkas HTML bebas; integrasi Flows tidak termasuk dalam implementasi bot Baileys ini.

## Referensi

- [WhatsApp Help Center — About the WhatsApp web viewer](https://faq.whatsapp.com/3663529557148478)
- [Meta for Developers — WhatsApp Flows](https://developers.facebook.com/documentation/business-messaging/whatsapp/flows)
- [Meta for Developers — Interactive reply buttons messages](https://developers.facebook.com/docs/whatsapp/cloud-api/messages/interactive-reply-buttons-messages/)
