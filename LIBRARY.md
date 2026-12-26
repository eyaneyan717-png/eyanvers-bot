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

---

# Lanjutan: fitur library yang SUDAH dipakai vs yang belum

Daftar ini hasil audit langsung ke `src/Utils/messages.js` library (bukan tebakan).
Uji bukti: `node tools/uji-library-ui.js` (14/14) dan `node tools/uji-fitur-baru.js` (12/12).

## Sudah dipakai

| Kunci pesan | Perintah / tempat |
|---|---|
| `text`, `image`, `video`, `audio`, `document`, `sticker` | semua fitur biasa |
| `nativeFlow` (quick_reply / cta_url / cta_call) | `.menu <kategori>`, `.owner`, `.infofitur`, `.uikit`, `.ujipesan` |
| `sections` (listMessage) | `.menu`, `.fiturkategori`, `.carifitur`, `.uikit` |
| `cards` (carousel) | `.spotifylive`, `.stikku`, `.uikit` |
| `poll` (+ pilihan bergambar `media_poll`) | `.uikit`, `.pollfoto`, game |
| `song` (audio + sampul + externalAdReply) | `.spotifylive <nomor>` |
| `album` | `.album`, `.ujipesan` |
| `groupStatus` | `.statusgrup` |
| `buttons` (tombol lama) | cadangan otomatis `waUI.tombol()` |
| `edit` (MESSAGE_EDIT) | `.edit` |
| `pin` (pinInChatMessage) | `.sematkan` |
| `keep` (keepInChatMessage) | `.keep` |
| `disappearingMessagesInChat` | `.hilang` |
| `location` | `.lokasi` |
| `contacts` (vCard) | `.simpankontak`, `.owner kontak` |
| `groupInvite` | `.undanggrup` |
| `richLink` (kartu tautan) | `.pratinjau` |
| `requestPhoneNumber` | `.tanyanomor` |
| `sharePhoneNumber` | `.baginomor` |
| `event` (acara kalender, RSVP) | `.eventwa` |
| `contacts`, `react`, `delete`, `forward` | fitur yang sudah ada sebelumnya |
| `updateBusinessProfile`, `groupInviteCode` | `.bisnis`, `.undanggrup` |

## Belum dipakai / belum bisa

| Fitur | Kenapa |
|---|---|
| `verifiedBizName` (label "terverifikasi" di bubble) | **tidak dibangun library** (0 kemunculan di `messages.js`); setorannya harus protobuf mentah dan itu memalsukan tanda kepercayaan WhatsApp |
| `music` (musicMessage) | butuh `songUri` dari host musik Meta, bukan Spotify |
| `bloksWidget`, `flowReply` | butuh flow resmi Meta yang didaftarkan per bisnis |
| `payment*`, `orderText`, `splitPayment` | butuh akun pembayaran WhatsApp Business |
| `product` / katalog | butuh katalog bisnis aktif + `productCreate` yang disetujui |
| `stickers` (stickerPackMessage) | butuh paket stiker resmi yang diunggah & disetujui |
| `statusMention`, `comment`, `pollResult` | butuh pesan/status milik orang lain sebagai acuan |
| `slot`, `reaksi stiker` | protobuf belum punya field stiker pada `ReactionMessage` |

## Soal centang biru / terverifikasi — tegas

1. **Centang biru pesan dibaca (✓✓)** → BISA: `.ceklisbiru on` / `.autoread on`.
2. **Badge terverifikasi di profil** → HANYA dari Meta (WhatsApp Business API resmi,
   verifikasi bisnis). Library apa pun — Baileys, kage, fork mana pun — tidak bisa
   menandatangani sertifikatnya. Yang beredar sebagai "bot centang biru" biasanya:
   - menaruh emoji ✔ di teks/kartu pesannya sendiri (kosmetik, bukan badge),
   - menyetel `verifiedBizName` mentah (sering diabaikan server WhatsApp, dan itu
     memalsukan tanda kepercayaan),
   - atau memang akun WhatsApp Business API yang sudah diverifikasi Meta.
3. Yang bisa didekati dari sisi bot: profil bisnis lengkap (`.bisnis`), katalog produk,
   bio profil, dan label "✔" milik bot sendiri di dalam pesan (bukan badge WhatsApp).

## Reaksi stiker — KOREKSI: bisa, dan sudah jalan (Des 2026)

Pemeriksaan lama menyimpulkan "mustahil" karena mencari field stiker di
`ReactionMessage`. **Kesimpulan itu salah alamat.** Reaksi stiker WhatsApp
(fitur beta 2.26.46.5, roll-out Nov–Des 2026) TIDAK memakai `ReactionMessage`,
melainkan kombinasi dua hal:

1. `stickerMessage` biasa (stiker WebP yang diunggah seperti normal), dengan
2. `messageContextInfo.messageAssociation`:
   - `associationType = 11` → `STICKER_ANNOTATION`
   - `parentMessageKey` = key pesan yang di-reaksi

Ditambah satu node stanza saat relay: `<meta message_association_type="sticker_annotation"/>`.
Tanpa node `<meta>` itu, stiker hanya terkirim sebagai pesan biasa — inilah
sebab banyak percobaan "gagal" padahal payload-nya sudah benar.

Bukti dukungan di library yang SUDAH dipakai bot (tanpa ganti library, tanpa fork):
- `kage-baileys 26.12.86` → `proto.MessageAssociation.AssociationType.STICKER_ANNOTATION = 11`
  dan `proto.MessageContextInfo.messageAssociation` (diuji encode→decode, bukan diklaim).
- Jalur kirim: `lib/reaksi-stiker.js` (`kirim`, `siapkanPayload`, `apakahReaksiStiker`).
- Perintah: `.reaksistiker [nama]` — balas pesan target. Pilihan stiker:
  stiker yang kamu kirim sendiri, nama bawaan (`keren`, `ketawa`, `kaget`,
  `baper`, `bintang`, `rajin`, `kaya`, `jago`, `imut`, `ngaji`, `nyanyi`, `belanja`),
  atau acak. `.reaksistiker daftar` untuk melihat pilihan.
- Uji: `tools/uji-reaksi-stiker.js` — 15/15 (associationType 11, parentMessageKey,
  stickerMessage, node `<meta>`, deteksi pesan masuk, perintah jalan).

Catatan jujur: rendering reaksi stiker bergantung versi WhatsApp penerima
(masih beta). Di aplikasi yang belum mendukung, stiker tampil sebagai pesan
biasa — bukan karena bot salah kirim; payload-nya sudah benar.

- `.paketstiker` → stiker simpanan dikirim sebagai **paket stiker WhatsApp asli**
  (`stickerPackMessage`, cover + metadata, bisa ditambahkan ke keyboard). Uji: 5/5.
