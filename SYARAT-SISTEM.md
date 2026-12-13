# SYARAT SISTEM — WAJIB DIBACA SEBELUM DEPLOY

Bot ini butuh **dua hal** di server: paket npm **dan** program sistem.
Sebelumnya syarat program sistem tidak pernah ditulis → fitur bisa mati
tanpa penjelasan.

## 1. Pasang paket npm

```bash
npm install
```

## 2. Pasang program sistem (WAJIB)

```bash
sudo apt update
sudo apt install -y imagemagick ffmpeg
```

| Program | Dipakai berapa tempat | Kalau tidak ada |
|---|---|---|
| **ImageMagick** (`convert`) | 18 tempat — 31 efek foto, stiker, animasi | Efek foto **otomatis pindah ke sharp** (sejak diperbaiki). Kualitas animasi & beberapa stiker bisa berkurang. |
| **ffmpeg** | 8 tempat — audio, video, konversi | Konverter audio/video **mati**. |
| **sharp** (npm) | 15 tempat — semua olahan foto | Semua fitur foto mati. |

## 3. Cek cepat setelah deploy

```bash
convert -version    # harus muncul "ImageMagick 7.x"
ffmpeg -version     # harus muncul "ffmpeg version"
node -e "console.log(!!require('sharp'))"   # harus true
```

Kalau salah satu tidak muncul, pasang dulu — **jangan** lanjut.

## 4. Hapus latar (`.removebg`)

Sudah **tidak butuh API key**. Memakai model lokal
`@imgly/background-removal-node` (~132 MB, terunduh sekali lewat `npm install`).
`REMOVEBG_KEY` hanya cadangan bila mesin lokal gagal.

---

## Kenapa ini ditulis

Sesi pengujian menemukan `.letter` (salah satu dari 31 efek foto) **gagal total**
karena argumen ImageMagick yang salah. Kalau ImageMagick tidak terpasang di
server, sebelumnya **semua 31 efek mati**. Sekarang:

- 31/31 efek diuji dengan ImageMagick → semua mengubah gambar ✅
- 31/31 efek diuji **tanpa** ImageMagick → semua tetap jalan lewat sharp ✅
