# PESAN INTERAKTIF — DI MANA DIPAKAI

Dokumen ini menjawab satu hal: **format pesan interaktif apa yang sekarang benar-benar
dipakai di menu/fitur mana**, dan apa yang tetap punya cadangan teks.

Library: `@whiskeysockets/baileys` = `kage-baileys@26.12.86` (alias npm).
Helper: `lib/wa-ui.js` → `tombol()`, `daftar()`, `korsel()`, `poll()`, `kemampuan()`, `ringkas()`.
Uji cepat: `node tools/uji-ui.js` dan `node tools/uji-ui-fitur.js`.

---

## 1. Tabel pemakaian

| Format WhatsApp | Dipakai di | Isi | Cadangan kalau HP tidak mendukung |
|---|---|---|---|
| **Tombol balas cepat** (`quick_reply`) | `.menu <kategori>`, `.infofitur`, `.owner`, `.uikit` | 3 tombol: buka kategori/kategori lain, jalankan perintah, cari mirip, donasi | teks perintah ditulis di badan pesan |
| **Tombol tautan** (`cta_url`) | `.owner` (saluran resmi), `.uikit` | membuka link channel tanpa menyalin URL | link ditulis sebagai teks |
| **Tombol telepon** (`cta_call`) | `.owner` | “📞 Telepon Owner” → langsung menelepon `cfg.ownerNumber` | nomor tampil di caption + vCard |
| **Daftar ketuk** (`single_select`) | `.menu` (panel “📂 BUKA MENU”, 22 kategori), `.fiturkategori`, `.carifitur`, `.uikit` | maks 10 baris/pesan; baris = perintah yang bisa diketuk langsung | daftar bernomor sebagai teks |
| **Korsel** (`carouselMessage`) | `.spotifylive` (kartu lagu), `.stikku` (kartu stiker) | 2–10 kartu bergambar, tiap kartu 1 tombol “Putar”/“Kirim” | kartu AIRich `.grid()`/`.table()` atau daftar teks |
| **Poll** | `.uikit`, game (`lib/panel`) | contoh pilihan; **tidak** dipakai untuk tampilan menu (permintaan owner) | pilihan bernomor |

## 2. Fungsi tiap helper di `lib/wa-ui.js`

- `kemampuan({paksa})` — cek protobuf/library mendukung tombol, daftar, korsel, poll. Hasil di-cache.
- `ringkas()` — baris teks status kemampuan (dipakai `.uikit status`).
- `tombol(sock, jid, {judul, teks, kaki, gambar, tombol[]})` — maks 3 tombol; tiap tombol
  `{teks, id}` / `{teks, url}` / `{teks, telepon}`. `gambar` jadi header kartu.
- `daftar(sock, jid, {judul, teks, kaki, tombolDaftar, bagian[]})` — satu `single_select`,
  maks 10 baris per bagian, judul baris ≤24 karakter, keterangan ≤72.
- `korsel(sock, jid, {judul, teks, kaki, kartu[]})` — 2–10 kartu; kalau hanya 1 kartu
  otomatis jatuh ke `tombol()`.
- `poll(sock, jid, {judul, pilihan[], pilihBanyak})` — maks 12 pilihan.
- `siapkanMedia(sock, buffer)` — unggah gambar untuk header kartu/korsel; kalau server
  tidak punya `waUploadToServer`, kartu dikirim **tanpa** gambar (bukan error).

## 3. Batas WhatsApp yang dipatuhi

- Tombol: **maks 3** per pesan, label ≤20 karakter.
- Daftar: **maks 10 baris** per bagian (kode memotong otomatis, `fiturkategori` memecah
  jadi beberapa pesan bila kategori lebih dari 9).
- Korsel: **2–10 kartu**, semua kartu wajib memakai jenis tombol yang sama.
- Poll: maks 12 pilihan; sengaja tidak dipakai di menu utama.

## 4. Bukti uji

```
node tools/uji-ui.js        → 10 lulus, 0 gagal   (tombol, daftar, korsel, poll, cadangan teks)
node tools/uji-ui-fitur.js  → 12 lulus, 0 gagal   (spotifylive korsel, stikku korsel,
                                                   fiturkategori & carifitur daftar,
                                                   owner cta_call+quick_reply+cta_url,
                                                   menu utama daftar 22 kategori,
                                                   uikit korsel+daftar+poll)
node tools/uji-library.js   → 8 lulus, 0 gagal
node tools/uji-airich.js    → 8 lulus, 0 gagal
```

## 5. Yang belum bisa

- **Reaksi stiker**: WhatsApp sudah merilis (Nov 2026), tetapi `ReactionMessage` di
  library belum punya field stiker → `.stikreact` masih memakai stiker balasan + reaksi emoji.
- **Kartu korsel bergambar** butuh unggah media (`waUploadToServer`) yang hanya ada di
  server bot hidup; di uji lokal kartu tampil tanpa gambar.
- Submessage AIRich tipe 6 (GIF), 7 (peta), 9 (reel/contentItems) belum dipakai karena
  butuh aset khusus (GIF berlisensi, koordinat peta, item toko).
