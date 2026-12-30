# Laporan uji — 10 Des 2026

Semua angka di bawah berasal dari perintah yang benar-benar dijalankan di sandbox ini
(`node tools/…`), bukan perkiraan. Yang gagal/lambat ditulis apa adanya.

## 1. Hasil gate (semua lulus)

| Perintah | Hasil |
|---|---|
| `npm run uji:pack` (`uji-hermes-pack`) | **56 lulus · 0 gagal** |
| `uji-hermes` | 60 · 0 |
| `uji-migrasi-hermes` | 38 · 0 |
| `cek-kode-bersih` | 53 · 0 |
| `uji-tombol` | 45 · 0 |
| `uji-konteks` | 18 · 0 |
| `uji-arena` | 182 · 0 |
| `uji-fuzz-arena` | 49 · 0 |
| `uji-multiplayer-baru` | 38 · 0 |
| `uji-sfx-semua` | 157 · 0 |
| `uji-html-premium` | 40 · 0 |
| `uji-halaman-sandbox` | 42 · 0 |
| `uji-dino-inti` / `uji-dino-nyata` | 35 · 0 / 32 · 0 |
| `uji-biliar-inti` | 44 · 0 |
| `uji-tetris-inti` | 39 · 0 |
| `uji-ludo-solo` | 27 · 0 |
| `uji-monopoli-solo` | 38 · 0 |
| `uji-dom-mini` | 18 · 0 |
| `uji-menu-kartu` | 33 · 0 |
| `uji-mabar` | 23 · 0 |
| `uji-airich` · `uji-audio-cari` · `uji-fiturwa` · `uji-ui-fitur` · `uji-wa-beta` · `uji-reaksi-stiker` · `uji-spotify-ui` · `uji-stiker-pack` · `uji-library-ui` · `uji-interaktif-2027` · `uji-karakter-menu` · `uji-fitur-baru` | 8 · 11 · 33 · 14 · 14 · 15 · 8 · 5 · 14 · 11 · 8 · 12 — semua 0 gagal |
| `cek-menu-lengkap` | **2355 fitur** (tidak turun) |
| `audit-tombol` | hidup 395 · **mati 0** · **rusak 0** · **poll 0** |
| `audit-isi-menu` (2355 perintah) | JALAN 1705 · PETUNJUK 616 · JARINGAN 4 · **ERROR 0** |

## 2. Bug yang ditemukan saat pengujian ini — dan sudah diperbaiki

### a. 7 perintah pasang skill mlops salah id (bug data)
Katalog resmi menyimpan sebagian skill mlops di sub-folder. Katalog saya menulis
`official/mlops/axolotl`, padahal id resminya `official/mlops/training-axolotl`.
Ketemu karena ada uji yang membandingkan katalog lokal dengan dokumentasi resmi
(`npm run cek:katalog`). Yang diperbaiki: `training-axolotl`, `research-dspy`,
`evaluation-evaluating-llms-harness`, `inference-llama-cpp`,
`models-segment-anything-model`, `inference-serving-llms-vllm`, `training-unsloth`
— plus nama pendeknya dicatat sebagai alternatif kalau versi Hermes Anda menolak id panjang.

### b. alat CLI katalog: 5 kasus tepi
| Masalah | Sekarang |
|---|---|
| `--kategori` tanpa nilai → mencetak "undefined" | ditolak, exit 2 + contoh pemakaian |
| `--cari` tanpa nilai → mengembalikan semua skill | ditolak, exit 2 |
| `--skrip --kategori <salah>` → **menimpa skrip bagus dengan skrip kosong** | ditolak, berkas lama tidak disentuh |
| katalog JSON rusak → stack trace mentah | pesan "KATALOG BERMASALAH…", exit 1 |
| `--memori` ke folder tanpa izin tulis → `EACCES` mentah | pesan "MEMORI TIDAK DIPASANG: …", exit 1 |

### c. `audit-isi-menu` melaporkan 10 "ERROR" palsu
- 6 perintah grup (`add`, `open`, `close`, `setdesc`, `block`, `unblock`) dianggap
  error karena **mock `sock` di alat audit** belum punya `groupParticipantsUpdate`,
  `groupSettingUpdate`, `groupUpdateDescription`, `updateBlockStatus`. Bukan bug bot.
- 4 perintah (`stalktwitter`, `applemusic`, `ytlist`, `play2`) butuh internet,
  sedangkan audit sengaja mematikan jaringan. Sekarang dihitung kategori
  **JARINGAN (bukan bug)**, bukan ERROR.

Setelah diperbaiki: **ERROR 0** dari 2355 perintah.

### d. Bug di alat verifikasi baru saya sendiri
Parser tautan memakai regex greedy sehingga memotong slug panjang
(`autonomous-ai-agents-agent-merge-conflict-arbiter` terbaca salah) dan `turunkan()`
dipanggil dengan struktur bersarang. Diperbaiki sebelum dipakai; sekarang hasilnya
43 bundled / 142 opsional **sama persis** dengan dokumentasi resmi.

## 3. Hal yang masih belum beres (jujur)

- `audit-isi-menu` butuh **±335 detik** untuk 2355 perintah. Bukan menggantung
  (sudah diuji sampai selesai, exit 0), tapi lama — jangan dipasang di gerbang otomatis
  tanpa timeout besar.
- **616 perintah** hanya membalas petunjuk pemakaian ("Pakai: …") saat dipanggil tanpa
  argumen. Itu temuan produk lama, bukan akibat perubahan terakhir; perlu ditinjau
  satu per satu kalau mau dirapikan.
- **4 perintah** butuh jaringan sehingga tidak terverifikasi di audit offline.
- `cek-media` gagal (`exit 1`) karena `PUBLIC_URL` belum diisi — itu syarat
  lingkungan, bukan bug kode.
- `cek-hermes-wa` keluar `2` karena `~/.hermes` tidak ada — sesuai keadaan sandbox.
- Perintah `hermes ...` tidak bisa dijalankan di sini (Hermes tidak terpasang),
  jadi pemasangan skill resmi belum diuji terhadap Hermes sungguhan.

## 4. Cara mengulang

```bash
npm run uji:pack          # katalog + alat skill (56 cek)
npm run cek:katalog       # bandingkan katalog lokal vs dokumentasi resmi
npm run uji:kode          # kebersihan kode
node tools/uji-tombol.js  # tombol hidup/mati
node tools/audit-tombol.js
node tools/audit-isi-menu.js --daftar   # ±5,5 menit
node tools/uji-hermes.js && node tools/uji-migrasi-hermes.js
```
