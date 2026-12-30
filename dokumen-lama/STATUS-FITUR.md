# Status Fitur (hasil audit otomatis)

Terakhir diperiksa: 2026-12-26 · alat: `node tools/audit-isi-menu.js --daftar`

## Ringkasan

| status | jumlah | arti |
|---|---|---|
| ✅ jalan | 1.687 | dipanggil → benar-benar mengerjakan sesuatu |
| ⚠️ perlu masukan | 588 | butuh URL / balasan media / angka yang sah (tanpa itu memang membalas cara pakai) |
| ❌ galat | 12 | 10 di antaranya karena jaringan dimatikan saat audit, **2 bug nyata → sudah diperbaiki** |

Bug nyata yang ditemukan audit ini dan sudah dibetulkan:
- `pupuksawit` — umur aneh (0 / >999) membuat tabel tidak ketemu → crash. Sekarang jatuh ke baris terakhir.
- `fakestory` — nama bot mengandung `&` merusak SVG → gagal render. Sekarang semua teks di-escape.

## Perbaikan dari laporan pemilik

1. **`.addstik` tidak jalan walau dibalas stiker** — akar masalah: `m.quoted.type`
   berisi `stickerMessage` (kunci mentah Baileys), bukan `sticker`. Diperbaiki
   lewat `lib/jenis-pesan.js`; sekarang stiker, foto, video, dokumen, dan pesan
   sekali-lihat semuanya terbaca. Bukti: `node uji-media.js` → 13/13 lulus.
2. **`.spotifylive` belum mirip referensi** — sekarang satu kartu (sampul album
   diunduh jadi Buffer + daftar lagu bernomor), lalu saat nomor dipilih:
   audio 30 detik **dengan sampul sebagai thumbnail** + keterangan singkat.
3. **Gambar sering tidak muncul** — `{ image: { url } }` diganti unduh-dulu-jadi-Buffer
   (`lib/gambar.js`) untuk avatar Twitter, sampul manga/anime, dan animelive.
4. **Isi menu dirapikan** (`lib/isi-menu.js`): 25 perintah non-game yang nyasar di
   kategori game dipindah (setprefix, blacklist, nsfw, botstats, health, absen,
   vote, join, …), varian `*skip`/`*clue` disembunyikan dari menu (tetap bisa
   diketik), `bimg`/`dailymotion`/`bible`/`tggroupstalk` masuk kategori yang benar.

## Alat bantu baru

- `node tools/uji-semua-perintah.js` — menjalankan **semua** perintah dengan
  konteks seperti WhatsApp asli (tanpa jaringan) untuk mencari yang error/diam.
- `node tools/audit-isi-menu.js --daftar` — mengelompokkan perintah: jalan /
  hanya petunjuk / error, per kategori.
- `node uji-media.js` — 13 skenario media (stiker, foto, sambutan, ikon,
  favicon, spotifylive kartu + audio).

## Kalau masih ada yang gagal

Tulis nama perintahnya + apa yang terjadi, contoh:

```
.addstik          → balas "Balas stiker…" padahal aku balas stiker
.spotifylive x    → kartu kosong, tidak ada gambar
.stikku           → bot diam
```

Dengan daftar itu perbaikannya bisa langsung ditembak, tidak menebak.
