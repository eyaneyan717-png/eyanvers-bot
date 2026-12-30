# MENU DIBEDAH: MANA YANG AMPAS, MANA YANG SUDAH BERES

Perintah user: *"Lengkapi menu fitur 4 bot dengan bot saya sekaligus sempurnakan
isi menu fitur saya yg ampas/kurang."*

---

## 1. Lengkapi fitur 4 bot → SUDAH (46/46)

| Bot | Fitur khas | Status |
|---|---|---|
| Zhyusff | sound sticker, mixsound, nobg lokal, menfess, exif, bratvid, tts | ✅ 13/13 |
| Mayzaaonex | AI image (tosketch/hitamkan/enhancer/img2img/topixel), wm, allmenu | ✅ 8/8 |
| ItsukaBot / Reyzbott | afk, profil, donasi, sewa, premium, emojimix, attp, getexif | ✅ 12/12 |
| RIXX / ZXcoderID | turnamen, jadibot(sewa), panelowner, antikudeta, autorespon | ✅ 13/13 |

Yang tampak "hilang" ternyata hanya **beda nama**: `.mixsound`→`.sva`+`.audiojoin`,
`.menfess`→`.surat`, `.enhancer`→`.upscale`, `.topixel`→`.pixelate`,
`.allmenu`→`.menulist`, `.jadibot`→`.sewa`, dan seterusnya.

---

## 2. Bedah "ampas" — ternyata ALAT UKUR saya yang salah 3 kali

Ini bagian jujurnya. Saya perlu mencatat kesalahan pengukuran supaya tidak
terulang:

| Kecurigaan awal | Kenyataan |
|---|---|
| 516 perintah "tanpa operasi" | Salah — kodenya pendek karena memanggil helper (`jalankanEfek`, `ujiPosisi`, `runTapQuiz`) |
| 145 perintah "tanpa output" | Salah — bot mengirim **poll** & **panel**; harness saya tidak mencatatnya |
| 26 perintah "error" | Salah — harness saya tidak memberi `registry`, `ai`, dan method grup (`groupSettingUpdate`, dll) |
| `.owner` "diam" | Salah — mengirim **kontak** (vCard), sah |
| `.katabijak` "diam" | Salah — mengirim **gambar** stiker |
| `.resize`/`.crop` "tak berubah" | Salah — foto uji sudah persegi & lebih kecil dari target |

**Kesimpulan: klaim "menu saya ampas" sebagian besar keliru.** Tapi ada
**5 bug asli** yang ditemukan justru karena pengujian ini. Berikutnya.

---

## 3. LIMA BUG ASLI YANG DIPERBAIKI

### a) `.letter` — efek foto gagal total ❗
`lib/teks-grafis.js` memakai `-lat` **tanpa argumen**. ImageMagick 7 menolak:

```
convert: invalid argument for option '-lat': -negate
```

Diperbaiki → `-lat 10x10+5%`. Efek foto naik dari **30/31 → 31/31**.

### b) 31 efek foto mati total tanpa ImageMagick ❗
Semua efek bergantung pada program `convert` yang **tidak pernah ditulis**
sebagai syarat. Server baru tanpa ImageMagick = 31 efek mati.

Diperbaiki: ditambah **padanan sharp** untuk 31 efek. Diuji dua kali:

```
DENGAN ImageMagick → 31/31 efek mengubah gambar ✅
TANPA  ImageMagick → 31/31 efek tetap jalan ✅
```

### c) `.mulai` DIAM untuk sebagian besar game ❗
Fungsi hanya menangani `spy` & `ww`. Untuk game kuis/Family100/Cak Lontong
yang **sudah berjalan otomatis**, `.mulai` berakhir tanpa balasan → user
mengira bot rusak.

Diperbaiki → diuji 6 kondisi, **semua menjawab**:
tanpa game / sudah bermain / pemain kurang / kuis otomatis / Family 100 / bukan host.

### d) `.siapa` crash `Cannot read properties of undefined (reading 'split')`
Kalau daftar peserta grup kosong/tak terbaca, `chosen` = undefined → crash.
Diperbaiki → pesan jelas: *"Fitur ini hanya jalan di grup..."*

### e) `.hasilvote` crash `Cannot read properties of null (reading 'toUpperCase')`
`spyReveal()` dipanggil tanpa cek sesi. Diperbaiki → pesan jelas sesuai kondisi
(tidak ada sesi / voting belum dimulai).

---

## 4. HASIL AKHIR

| Uji | Hasil |
|---|---|
| **Semua perintah dijalankan** | **1170 menjawab · 0 diam · 0 rusak · 0 error** |
| 31 efek foto (dengan ImageMagick) | **31/31** mengubah gambar |
| 31 efek foto (tanpa ImageMagick) | **31/31** tetap jalan |
| 68 perintah berbasis efek | **68/68** keluar gambar |
| Smoke audit | **10.530 percobaan / 0 bermasalah** |
| `.mulai` semua kondisi | **6/6** menjawab |
| 4 bot populer | **46/46** fitur tercakup |

## 5. File baru

- **`SYARAT-SISTEM.md`** — syarat server (ImageMagick, ffmpeg, sharp) + cara cek.
  Sebelumnya ini **tidak pernah ditulis**, padahal 18 tempat bergantung padanya.

## 6. Catatan untuk kamu

Server kamu jalan di Termux/VPS. Cek sekali:

```bash
convert -version
ffmpeg -version
```

Kalau `convert` tidak ada, efek foto tetap jalan (cadangan sharp), tapi
sebaiknya dipasang: `pkg install imagemagick ffmpeg` (Termux) atau
`apt install imagemagick ffmpeg` (VPS).

---

# TAMBAHAN: VERIFIKASI "SUDAH TUNTAS?" & NAMA BOT DI MENU

## Pertanyaan 1 — apakah ada nama 5 bot masuk ke menu? → ADA, sudah dibersihkan

Verifikasi awal menemukan **8 kebocoran**, semuanya nama "Zireku":

| Yang bocor | Sebelum | Sesudah |
|---|---|---|
| `.maker` deskripsi | "Maker suite **ala Zireku**: ..." | "Maker suite: ..." |
| `.maker` alias | `['zireku', 'buat']` ❗ | `['buat']` |
| `.menuios` | "Menu bot bergaya profil iOS **(ala Zireku)**" | tanpa nama bot |
| `.resep2` | "Resep masakan **(gaya Zireku)**" | "Resep masakan rumahan" |
| `.bikinqris` | "Buat gambar QRIS **(nama Zireku)**" | "(nama tokomu)" |
| `.bikinstokakun` | "Katalog stok akun **(nama Zireku)**" | "(nama tokomu)" |
| `.bikintesti` | "Kartu testimoni **(nama Zireku)**" | "(nama tokomu)" |
| `.clubquotes` | "Kutipan 4:5 **(nama Zireku)**" | "(nama tokomu)" |

**Yang paling serius**: `.zireku` tadinya bisa **dipanggil user** sebagai perintah
(alias ke `.maker`). Sekarang sudah dihapus.

Setelah dibersihkan:

```
nama bot di name/desc/usage/category/alias : 0
.menu / .menulist / .tot / .help dijalankan : 0 nama bot bocor
.zireku bisa dipanggil?                     : tidak
```

## Pertanyaan 2 — sudah tuntas benar tanpa masalah? → Belum 100%, ini sisanya

Yang **sudah tuntas**:

| Pemeriksaan | Hasil |
|---|---|
| Sintaks semua file .js | ✅ 100% lolos |
| 1170 perintah dijalankan | ✅ 1170 menjawab · 0 diam · 0 rusak · 0 error |
| `usage` / `desc` / `category` kosong | ✅ 0 dari 1170 |
| Nama bot lain di menu | ✅ 0 |
| 31 efek foto (dengan ImageMagick) | ✅ 31/31 |
| 31 efek foto (tanpa ImageMagick) | ✅ 31/31 |
| Smoke audit | ✅ 10.530 / 0 bermasalah |

Yang **perlu kamu tahu** (bukan error, tapi belum sempurna):

1. **26 alias ganda** — contoh `.top` ada di `.papan` dan `.leveltop`; yang
   jalan `.leveltop`. Sudah diuji: **26/26 tetap menjawab**, hanya berpindah
   induk. Menu hanya menampilkan nama asli, jadi tidak ada klaim palsu ke user.
   Kalau mau setiap alias menunjuk perintah yang berbeda, perlu keputusanmu
   mana yang dipakai.

2. **ffmpeg tidak terpasang di server uji ini** — 8 fitur audio/video butuh ini.
   Di server kamu: `pkg install ffmpeg` (Termux) atau `apt install ffmpeg`.

3. **13 nama Zireku tetap tidak diambil** (dari 574): 9 model AI palsu (kamu
   sendiri yang suruh hapus), faceswap/stalkig/stalktw (API berbayar), apisrc
   (API mati). `removebg` sudah TIDAK termasuk — sekarang jalan lokal tanpa key.

4. **19 commit belum di-push** — butuh PAT dari kamu.

---

# BAB 2: "SEMPURNAKAN" — 3 BUG ASLI LAGI DITEMUKAN & DIPERBAIKI

Perintah user: *"Sempurna kan"*. Dari 4 sisa masalah yang saya sebut, dua
ternyata menyembunyikan bug yang lebih serius.

## a) `.togif` & `.tovideo` MUSTAHIL DIPAKAI ❗ (bug terparah)

`commands/zireku4.js` punya `ambilMedia()` dengan filter tipe:

```js
if (!/audio|video|voice|document|image/i.test(type)) return null;   // ← 'sticker' TIDAK ADA
```

Padahal `.togif` dan `.tovideo` meminta **"Reply stiker lalu ketik .togif"**.
Hasilnya: keduanya **selalu** menolak stiker dengan pesan yang sama, selamanya.
Fitur mati total, tapi tampil normal di menu.

Diperbaiki → `sticker` ditambahkan + pakai `quoted.type`.
Diuji dengan stiker animasi 62 KB: **keduanya sekarang keluar video** ✅

## b) `.beli` menjalankan hal yang salah

`.beli` diarahkan ke `.paket` yang cuma **menampilkan daftar harga** —
tidak membeli apa pun. Sekarang `.beli` → `.buy` (toko RPG, benar-benar membeli).
Alias `beli` dicabut dari `.paket`.

## c) `.verifikasi` menjalankan hal yang salah

`.verifikasi` diarahkan ke `.captcha` (kirim captcha ke member baru), padahal
kata "verifikasi" paling wajar berarti memverifikasi klaim/fakta.
Sekarang `.verifikasi` → `.cekfakta`. Alias dicabut dari `.captcha`.

## d) ffmpeg ternyata TIDAK dibutuhkan

`ffmpeg-static` (7.0.2) **sudah terpasang** sebagai dependency npm dan sudah
dipakai 8 file. Hanya `batch11.js` yang memanggil `'ffmpeg'` telanjang dari PATH
— itu yang bikin fitur bisa mati. Sekarang semua pakai `ffmpeg-static`.

Diuji dengan audio sungguhan:
```
.tomp3  ✅ audio 32.3KB      .tovn   ✅ audio 13.8KB
.toogg  ✅ audio  6.9KB      .toptt  ✅ audio  8.2KB
```

**Jadi kamu TIDAK perlu `pkg install ffmpeg`.**

## e) 26 alias ganda — diperiksa satu-satu

Semuanya **tetap menjawab**. Setelah ditinjau, **24 sudah benar** (pemenangnya
memang lebih tepat), 2 salah → diperbaiki di (b) dan (c).
Sekarang: **26/26 menunjuk perintah yang masuk akal**.

## f) Duplikat fungsional — diperiksa

- `.caklontong` vs `.family100`: sempat dikira kembar, ternyata **hanya
  boilerplate awal yang sama**; badan fungsinya beda (`startCaklontong` vs
  `startFamily`). **Aman.**
- `.pin` vs `.pinterest`: dua implementasi berbeda API → deskripsi dibedakan.
- 14 "kelompok kembar fungsi" lainnya = **factory** (satu generator, beda
  parameter) seperti 14 varian brat, 24 efek teks, 31 efek foto. **Normal.**

---

# HASIL AKHIR BAB 2

| Uji | Hasil |
|---|---|
| 1170 perintah dijalankan | **1170 menjawab · 0 diam · 0 rusak · 0 error** |
| 31 efek foto DENGAN ImageMagick | **31/31** |
| 31 efek foto TANPA ImageMagick | **31/31** |
| `.togif` / `.tovideo` | **✅ keduanya keluar video** |
| 4 konverter audio | **✅ semua keluar file** |
| Alias penting (beli/verifikasi/top/kuis/ular/masak) | **6/6 tepat** |
| Nama bot lain di menu | **0** |
| usage/desc/kategori lengkap | **1170/1170** |
| Deskripsi kembar | **0** |
| Smoke audit | **10.530 / 0 bermasalah** |

## Sisa yang masih perlu kamu (dan hanya ini)

1. **20 commit belum di-push** — butuh PAT.
2. Kalau mau **setiap** alias ganda menunjuk perintah berbeda, itu keputusan
   produk yang harus kamu tentukan (24 saat ini menunjuk perintah yang benar,
   hanya bertopik mirip).
3. 13 nama Zireku tetap tidak diambil (9 palsu, 3 butuh API berbayar, 1 API mati).
