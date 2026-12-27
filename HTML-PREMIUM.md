# HTML MINI PREMIUM — sistem desain baru (putaran 55)

Permintaan pemilik bot: *"Bagusin lah html mini, masa ampas, kali dong pilih
yang premium."* Jadi tampilan lama (biru–ungu polos, kartu datar, tombol kotak)
diganti **satu sistem desain** yang dipakai semua halaman HTML mini bot.

## 1. Arah desain — "obsidian & champagne"

| Lapisan | Sebelumnya | Sekarang |
|---|---|---|
| Latar | gradien biru–ungu datar | **obsidian berlapis**: mesh gradient + aurora lambat (34s) + grain SVG + vignette |
| Permukaan | kotak `#141d33` dengan garis tipis | **kaca gelap**: gradient 2 lapis, hairline 1px, inner highlight, bayangan dalam |
| Aksen | biru `#3ba0ff` | **emas champagne** `#e6c681` untuk aksi utama; biru hanya untuk informasi |
| Tipografi | 15px system-ui | sistem font display, judul 16.5px/750 tracking −0.15px, label kecil HURUF BESAR tracking .14em, **angka tabular** |
| Logo | kotak gradien | kaca gelap + **cincin emas berputar** (conic-gradient, 14s) |
| Tombol | 11px radius, satu warna | 14px radius, gradient + inner highlight, tinggi 46px, `:focus-visible` emas, tekan turun 1px |
| Status | kotak teks | pil kaca dengan **titik hijau berdenyut** |
| Chip | pil abu | pil hairline HURUF BESAR tracking .06em, angka monospace |
| Gerak | minim | masuk berurutan (kartu → status → tombol), semua **menghormati `prefers-reduced-motion`** |

## 2. Berkas yang memakai sistem ini

| Berkas | Cakupan |
|---|---|
| `lib/html-premium.js` | **sumber tunggal**: token warna, tipografi, permukaan, tombol, tabel, slider, grain, aurora |
| `lib/arcade-html.js` | ular, ludo, tetris, dino, biliar, monopoli, **semua papan arena** |
| `lib/catur-html.js` | papan catur mini app |
| `lib/htmlmini.js` | semua halaman "mini app" fitur bot (tema polos & anime) |

## 3. Papan game ikut naik kelas

* **Ular tangga** — kotak kaca, kaki tangga emas, ular violet, kotak 100 menyala, pion berkilau (`inset` + `drop shadow`).
* **Ludo** — jalur 52 kotak kaca membulat, kotak ★ emas.
* **Catur** — bingkai kayu gelap + garis emas, papan di dalam bingkai 8px.
* **Biliar** — meja dengan **bingkai kayu (border-image)**, felt radial hijau tua, bayangan lubang, bola dengan kilau 3 lapis.
* **Monopoli** — 20 kartu kaca, harga monospace, pemilik berwarna, pion emas.
* **TicTacToe / Suit / UNO** — ubin & kartu kaca dengan kedalaman.

## 4. Tetap 100% mandiri

Tidak ada `<link rel=stylesheet>`, `@import`, font Google, `<script src>`, atau
gambar dari internet — semua CSS/animasi/SVG ditulis inline (grain malah
memakai `data:image/svg+xml`). Jadi halaman tetap tampil di webview WhatsApp,
di jaringan tertutup, dan di preview dalam aplikasi.

## 5. Bug lama yang ikut dibereskan

* Tema **polos** pada `htmlmini.js` tidak pernah memuat fungsi `salinMin` dan
  elemen `#salin-toast` (keduanya hanya ada di tema anime) → mengetuk ubin
  "salin perintah" di tema polos **error**. Sekarang script & toast selalu ada.
* `catur-html.js` belum punya `theme-color` dan `viewport-fit=cover` → status
  bar webview bisa menutupi bagian atas. Sekarang lengkap.
* Halaman mini tidak punya `color-scheme: dark` → kontrol bawaan (slider,
  scrollbar) tampil terang di tengah desain gelap. Sekarang dipaksa gelap.

## 6. Uji

```
node tools/uji-html-premium.js   # 34 cek
```

Diperiksa untuk **20 halaman** (8 papan arena, catur mini, 6 HTML solo,
mini app polos & anime): kerangka (viewport/theme-color/color-scheme),
sistem desain (token emas, kaca, grain, aurora), aksesibilitas (satu `<h1>`,
reduced-motion, focus-visible, tombol ≥46px, safe-area), kemandirian (tanpa
aset luar), ukuran & keseimbangan tag, dan tiap papan memakai komponennya
sendiri.

Contoh hasil render ada di `contoh-html/` (`galeri.html` berisi semuanya).
