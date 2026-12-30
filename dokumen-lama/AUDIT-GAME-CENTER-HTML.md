# GAME CENTER + HTML ARCADE — Rombak Total

Dokumen ini menggantikan desain lama (kategori berhalaman + file HTML yang harus
diunduh). Semua angka di bawah berasal dari audit yang bisa dijalankan ulang.

## 1. Yang diubah

| Sebelum | Sesudah |
|---|---|
| `.gamehtml` mengirim **dokumen** `.html`, harus diunduh dulu | Dikirim sebagai **kartu rich response** (`botForwardedMessage → richResponseMessage`) sehingga HTML/CSS/JS dirender sebagai WebView **di dalam bubble chat**. Dokumen `.html` hanya jadi cadangan otomatis kalau klien menolak. |
| Menu dipecah jadi `kuis/seru/papan/lain` + 21 halaman | **Satu katalog teks** berisi seluruh perintah game, tanpa halaman. Menu interaktif tetap ada, isinya 10 game unggulan. |
| Mencari game berarti menebak halaman | ` .gamecenter <kata>` menyaring katalog (contoh `.gamecenter kartu`). |
| Visual stiker audio ungu, bar statis | Sampul palet WhatsApp dark (`#0b141a`, `#25d366`, `#53bdeb`, `#ffd166`), label **VOICE NOTE / AUDIO**, durasi tercetak, dan waveform dinamis hijau di dalam pill. |

## 2. Kenapa rich response, bukan dokumen

Bot memakai `@whiskeysockets/baileys` 7.2.1. Skema proto-nya **sudah** memuat field
`richResponseMessage` (nomor 97) dan `botForwardedMessage` (104), jadi tidak perlu
mengganti library. Struktur yang dikirim `lib/htmlgame.js`:

```
botForwardedMessage
└── richResponseMessage
    ├── messageType = 1                          (STANDARD)
    └── unifiedResponse.data = Base64(JSON)
        └── GenAIUnifiedResponse.sections[]
            └── view_model.primitive
                └── GenAIaeacdsnwHtmlPrimitive.payload = HTML utuh
```

Catatan jujur: primitive `GenAIaeacdsnwHtmlPrimitive` adalah format internal
WhatsApp (tidak didokumentasikan). Ia bisa berhenti dirender setelah WhatsApp
diperbarui, dan sebagian klien hanya mendukungnya di Android. Karena itu:

* `.gamehtml` **selalu** mencoba inline lebih dulu,
* kalau `relayMessage` gagal → otomatis kirim dokumen `.html` dengan caption,
* tidak ada tautan ke situs mana pun.

## 3. Bentuk baru `.gamecenter`

1. Satu pesan teks: seluruh perintah game, dikelompokkan judul tebal
   (HTML Arcade · Kuis · Seru · Papan & Multiplayer · Game Lainnya), plus footer
   cara mencari dan total perintah.
2. Satu pesan interaktif: maksimal **10** opsi (HTML Arcade, Catur, Ludo, Ular
   Tangga, UNO, TicTacToe, Sonic, Kuis PG, Wordle, Werewolf).
3. `.gamecenter <kata>` hanya mengirim hasil saringan — tanpa menu tambahan.

Alasan katalog dipisah dari bodi menu: batas bodi menu interaktif jauh lebih kecil
daripada batas teks, sedangkan katalognya ~10.000 karakter. Kalau dipaksa masuk
bodi tombol, WhatsApp bisa menolak pesannya.

## 4. Hasil audit

```
AUDIT_MODE=1 node audit-game-html.js     → 38 OK, 0 gagal
AUDIT_MODE=1 node audit-menu.js          → SEMUA LULUS
AUDIT_MODE=1 node audit-tag-game.js      → SEMUA LULUS
AUDIT_MODE=1 node audit-stcaudio.js      → SEMUA LULUS
```

Yang diperiksa `audit-game-html.js`:

* `.gamehtml` mengirim rich response, **bukan** dokumen, saat relay tersedia;
* `unifiedResponse` berisi JSON valid dan primitive HTML memuat file arcade utuh;
* payload selamat melewati `proto.Message.encode`/`decode` (bukti field tidak hilang
  sebelum dikirim ke server);
* kalau relay dilempar error → dokumen `.html` terkirim sebagai cadangan;
* katalog satu pesan memuat **seluruh 174** perintah kategori `game` (termasuk
  `.sonic`, `.ttt`, Catur, Ludo, Ular Tangga, UNO);
* menu ≤10 opsi, tidak ada tautan `gamecenter lain 2` atau teks "halaman 1/…";
* pencarian menyaring katalog dan tidak memaksa menu tambahan;
* file HTML tetap tanpa CDN/fetch/localStorage, script lolos parse, dan simulasi
  browser memainkan Tap Flight, Puzzle 8 (acak selalu solvable), Memory Match.

## 5. Yang belum bisa dibuktikan dari sandbox

* Apakah HP kamu benar-benar merender kartu WebView-nya. Ini bergantung versi
  WhatsApp. Uji: kirim `.gamehtml` → kalau muncul kartu gelap berisi pemilih game,
  berarti inline jalan; kalau yang datang malah file `.html`, berarti klien menolak
  dan cadangan yang dipakai.
* Perilaku sentuh di dalam WebView WhatsApp (pointer event, tinggi kartu).
* Stiker audio bersuara di perangkat (visual bisa dilihat di `preview-stcaudio.png`).
