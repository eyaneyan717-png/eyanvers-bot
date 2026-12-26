# PESAN INTERAKTIF — CARA PAKAI & BUKTI UJI

Library: `@whiskeysockets/baileys` → **kage-baileys 26.12.86** (alias npm).
Helper: `lib/wa-ui.js`. Uji: `node tools/uji-library-ui.js` (14/14), `node tools/uji-ui.js` (9/9),
`node tools/uji-ui-fitur.js` (12/12).

---

## 1. Kenapa versi sebelumnya "tidak berubah"

Versi pertama merakit protobuf sendiri (`generateWAMessageFromContent` + `relayMessage`,
dibungkus `viewOnceMessage`, tanpa node `<biz>`). Akibatnya di HP:
korsel tidak muncul, tombol kadang hanya jadi teks, dan pesan terasa sama saja.

Library sebenarnya sudah punya **API tingkat tinggi** yang mengurus header media,
`messageVersion`, node `<biz>`, dan unggahan media. Sekarang `lib/wa-ui.js` memakai itu
semua lewat `sock.sendMessage()`, dan setiap fungsi punya rantai cadangan.

## 2. Format yang dipakai (dan kuncinya)

| Format | Kunci isi pesan | Dipakai di |
|---|---|---|
| Tombol (balas / tautan / telepon) | `nativeFlow: [{text,id}] · [{text,url}] · [{text,call}]` | `.menu <kategori>`, `.infofitur`, `.owner`, `.uikit`, `.ujipesan` |
| Daftar ketuk | `sections`, `buttonText`, `title` | `.menu` (panel BUKA MENU), `.fiturkategori`, `.carifitur`, `.uikit` |
| Korsel kartu | `cards: [{image, caption, nativeFlow}]` | `.spotifylive` (kartu lagu), `.stikku` (kartu stiker), `.uikit` |
| Poll | `poll: {name, values, selectableCount}` | `.uikit`, game — **tidak** di menu |
| Lagu (song) | `song: {audio, artwork, title, author, url}` | `.spotifylive <nomor>` |
| Album | `album: [{image}, …]` | `.album`, `.ujipesan` |
| Status grup | `groupStatus: true` | `.statusgrup` |
| Profil bisnis | `sock.updateBusinessProfile()` | `.bisnis set/web/email/alamat` |

Cadangan otomatis: `nativeFlow` → tombol lama (`buttons`) → daftar ketuk → teks.
Korsel tanpa gambar tidak dikirim (WhatsApp menolaknya) — otomatis jadi daftar/teks.

## 3. Alat bukti di HP sendiri

```
.ujipesan          kirim tombol + daftar + korsel + poll + album ke chat sendiri
.ujipesan korsel   hanya korsel
.ujipesan status   jejak format terakhir (mana yang ditolak server)
```

Ini jawaban untuk "kenapa masih aneh": kalau ada format yang tidak tampil di HP-mu,
`.ujipesan status` menunjukkan pada tahap mana pesan gagal.

## 4. Perintah baru (fitur WhatsApp yang benar-benar ada)

| Perintah | Fungsi |
|---|---|
| `.album <url1> <url2> …` | 2–10 foto dalam satu album |
| `.statusgrup <teks>` | posting status grup (teks atau balas foto) |
| `.bisnis` | lihat profil bisnis bot |
| `.bisnis set/web/email/alamat` | ubah profil bisnis (akun WhatsApp Business) |
| `.ceklisbiru on` | centang biru **pesan dibaca** (read receipt) |

## 5. Soal "centang biru" — jujur

* **Centang biru pesan dibaca** (✓✓ biru): BISA, sudah ada → `.ceklisbiru on` / `.autoread on`.
* **Lencana terverifikasi di profil** (centang hijau/biru di nama): HANYA diberikan Meta
  lewat WhatsApp Business API resmi. Tidak ada library — termasuk Baileys/kage —
  yang bisa memasangnya; sertifikatnya ditandatangani server WhatsApp.
  Yang bisa didekati: profil bisnis lengkap (`.bisnis`), katalog produk, dan bio profil.

## 6. Batas WhatsApp yang dipatuhi

- Tombol: maks 3 per pesan, label ≤20 karakter.
- Daftar: maks 10 baris per bagian.
- Korsel: 2–10 kartu, **setiap kartu wajib bergambar**, semua tombol sejenis.
- Poll: maks 12 pilihan.

## 7. Masih belum bisa

- **Reaksi stiker**: `ReactionMessage` belum punya field stiker (dicek: encode→decode membuangnya).
- **Music message** (`music`, gaya WhatsApp status): butuh `songUri` dari host musik Meta.
- Submessage AIRich tipe 6 (GIF), 7 (peta), 9 (reel) butuh aset khusus.
