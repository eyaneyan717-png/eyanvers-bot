# Laporan Duplikat Menu

Dibuat: 2026-12-26T14:48:21.099Z
Perintah tampil: 2317

## 1. Duplikat PASTI (0 kelompok)
Sumber fungsi, deskripsi, dan kelakuan sama → aman dihapus dari menu.

_tidak ada_

## 2. Kembar akhiran versi (0 kelompok)
Nama sama, beda angka, kelakuan sama saat diuji → aman disimpan satu.

_tidak ada_

## 3. Bertujuan sama (4 kelompok)
Kelakuannya sama saat diuji, tapi deskripsinya berbeda — bisa jadi memang
fitur berbeda (mis. encode vs decode). **Tidak** dihapus otomatis; tandai
mana yang mau dibuang.

- tebaklogo · tebakgame · tebakkartun · tebaklirik · tebaktebakan · tebakkata
- tomorse · unmorse
- urlencode · urldecode
- setpromote · setdemote

## 4. Sumber sama tapi hasil beda (74)
Bukan duplikat.

## 5. Nama berkembar yang isinya BEDA (24 kelompok)

Nama mirip (hanya beda angka/akhiran) tapi deskripsi & hasilnya berbeda, jadi
**bukan** duplikat. Ini daftarnya kalau pemilik tetap ingin salah satunya
dibuang:

| kelompok | catatan |
|---|---|
| `play` · `play2` | dua jalur pemutar YouTube (utama + cadangan) |
| `brat` · `brat2` · `brat3` · `bratv4` | 4 gaya stiker brat berbeda |
| `bratvid3` · `bratvid4` · `bratvid5` | brat video: putih / hijau / gelap |
| `hd2` · `hd3` · `hd4` | upscale 2× / 3× / 4× (beda skala, bukan duplikat) |
| `tohd` · `tohd2`, `togta` · `togta5`, `topacar` · `topacar2`, `bratgojo` · `bratgojo2` | dua preset gaya berbeda |
| `sepia` · `sepia2` | sepia biasa vs sepia gelap dramatis |
| `blur` · `blur2` | blur penuh vs blur halus |
| `volume` · `volume2`, `speed` · `speed2` | atur persen vs pengali tetap |
| `morse` · `morse2`, `kodepos` · `kodepos2`, `resep` · `resep2`, `diskon` · `diskon2` | versi teks vs versi bergambar |
| `gridfoto` · `gridfoto2`, `tomp3`/`tomp4`, `sha1`/`sha256`/`sha512` | fungsi berbeda, nama berdekatan |
| `flip` · `flip2`, `img2img` · `img2imgv2`, `txt2img` · `txt2imgv2`, `bardimg` · `bardimg2`, `bratlist` · `bratlist2` | dua mesin/dua gaya |

**Kesimpulan:** tidak ada perintah yang benar-benar kembar isinya. Menu yang
dulu penuh duplikat sudah dirapikan lewat `lib/dedup.js`, `lib/isi-menu.js`
(varian `*skip`/`*clue` disembunyikan, 25 perintah salah kategori dipindah), dan
`lib/dedup-nyata.js` (menerapkan hasil alat ini secara otomatis bila nanti
ditemukan duplikat sungguhan).
