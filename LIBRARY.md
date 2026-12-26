# Library WhatsApp & fitur interaktif Meta AI

## Library yang dipakai sekarang

| | |
|---|---|
| Nama terpasang | `@whiskeysockets/baileys` (alias npm) |
| Paket asli | **kage-baileys 26.12.86** |
| Cara pasang | `"@whiskeysockets/baileys": "npm:kage-baileys@26.12.86"` di `package.json` |
| Node minimal | 20 |

Kenapa dialias, bukan di-rename di semua file: seluruh kode bot (`index.js`,
`lib/*`, `commands/*`) memanggil `require('@whiskeysockets/baileys')`. Dengan
alias npm, **tidak ada satu baris pun yang perlu diubah** tetapi library yang
jalan sudah fork terbaru. Banner konsol fork dimatikan lewat `KAGE_SILENT=1`
(diset otomatis di `lib/wa.js`).

Cek cepat: `node tools/uji-library.js`

## Kemampuan kartu Meta AI (AIRich) — semua ter-encode, bukan klaim

| Jenis submessage | Kode | Dipakai bot |
|---|---|---|
| GRID_IMAGE (beberapa sampul sekaligus) | 1 | ✅ pencarian Spotify |
| TEXT | 2 | ✅ semua kartu |
| INLINE_IMAGE (gambar di dalam kartu) | 3 | ✅ menu, spotify, game |
| TABLE (tabel berkolom) | 4 | ✅ daftar lagu, daftar pack stiker |
| CODE (blok kode) | 5 | ✅ siap dipakai |
| LATEX (rumus) | 8 | ✅ siap dipakai |
| DYNAMIC / MAP / CONTENT_ITEMS | 6/7/9 | belum dipakai |

Hasil uji: `node tools/uji-airich.js` → 8/8 lulus (832 byte, 7 submessage,
tipe 1/2/3/4/5/8 terbentuk).

## Reaksi pakai stiker — keadaan sebenarnya

- WhatsApp **sudah merilis** fitur ini ke aplikasi: "message sticker reactions",
  Android beta 2.26.46.5, digulirkan sejak **18 November 2026**, maksimal
  **20 reaksi stiker per pesan** (WABetaInfo).
- **Bot belum bisa mengirimnya.** `ReactionMessage` di protobuf yang terpasang
  hanya punya: `key`, `text`, `groupingKey`, `senderTimestampMs`. Tidak ada
  field media/stiker. Diuji dengan encode→decode nyata
  (`tools/uji-library.js`): field stiker **dibuang** protobuf, artinya kiriman
  bot akan sampai sebagai reaksi kosong.
- Yang bot lakukan sekarang (`.stikreact`):
  1. `reaksi emoji` ditempel ke pesan yang dibalas, lalu
  2. stiker dikirim sebagai balasan pesan itu.
- Begitu protobuf menerima field stiker, `lib/wa.js` sudah punya pendeteksi
  `dukunganReaksiStiker()` dan `.stikreact` otomatis memakai jalur reaksi
  stiker asli — tanpa perlu ubah perintah lagi.

## Kalau mau kembali ke library lama

```
npm pkg set dependencies.@whiskeysockets/baileys="^7.2.2"
npm install
```
Bot tetap jalan (semua kode memakai nama paket yang sama), hanya kartu Meta AI
jatuh ke versi kartu nativeFlow.
