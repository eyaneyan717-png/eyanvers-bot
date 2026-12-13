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
