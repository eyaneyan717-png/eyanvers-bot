# Laporan uji — 10 Desember 2026

Semua angka di bawah berasal dari perintah yang benar-benar dijalankan di sandbox ini,
bukan perkiraan. Yang gagal, lambat, atau belum bisa diuji ditulis apa adanya.

## 0. Yang baru di putaran ini: Hermes dipasang sungguhan

Sebelumnya saya menulis "perintah `hermes` tidak bisa dijalankan di sini", sehingga
pemasangan skill tidak pernah diuji. Itu sudah tidak berlaku: Hermes Agent
**v0.19.0 (2026.7.20)** dipasang dari pip (`python3 -m venv`, `pip install hermes-agent`)
dengan `HERMES_HOME` terpisah, lalu **dipakai untuk memasang skill sungguhan**.

Hasil uji pemasangan nyata:

| Yang diuji | Hasil |
|---|---|
| 142 id skill opsional → `hermes skills inspect` | **142/142 dikenali, `Source: official`** |
| 8 skill resmi dipasang (`--yes`) | **8/8 terpasang**, SKILL.md ada di `~/.hermes/skills/` |
| 7 skill mlops id bertingkat | **6 terpasang langsung**, 1 (`segment-anything-model`) gagal di sisi upstream lalu dipasang manual (berhasil) |
| Total skill terpasang di uji | 8 + 7 (mlops) + flash-attention = **16**, semuanya terdaftar `enabled` |

## 1. Hasil gate — satu perintah, 24 skrip

`npm run uji:semua` (alat baru `tools/uji-gate.js`) menjalankan semua uji dengan batas
waktu masing-masing, membaca angka ringkasannya, dan gagal kalau ada yang tidak lulus:

```
LULUS 24 · GAGAL 0 · DILEWATI 0 · total 24 skrip   (±2 menit)
```

Di gate cepat, `cek:id-skill` memeriksa **sampel 24 id** (78 dtk). Pemeriksaan
**penuh 142 id** (±9 menit) dijalankan terpisah dan hasilnya di bawah; bisa juga
lewat `npm run uji:semua -- --penuh`.

| Perintah | Hasil |
|---|---|
| `npm run uji:pack` (`uji-hermes-pack`) | **59 lulus · 0 gagal** |
| `uji-hermes` | 60 · 0 |
| `uji-migrasi-hermes` | 38 · 0 |
| `cek-kode-bersih` | 53 · 0 |
| `uji-tombol` | 45 · 0 |
| `audit-tombol` | hidup 395 · **mati 0** · **rusak 0** · **poll 0** |
| `uji-konteks` | 18 · 0 |
| `cek-menu-lengkap` | **2355 fitur** (tidak turun) |
| `uji-arena` / `uji-fuzz-arena` | 182 · 0 / 49 · 0 |
| `uji-multiplayer-baru` | 38 · 0 |
| `uji-sfx-semua` | 157 · 0 |
| `uji-html-premium` / `uji-halaman-sandbox` | 40 · 0 / 42 · 0 |
| `uji-dino-nyata` / `uji-biliar-inti` / `uji-tetris-inti` | 32 · 0 / 44 · 0 / 39 · 0 |
| `uji-ludo-solo` / `uji-monopoli-solo` / `uji-dom-mini` | 27 · 0 / 38 · 0 / 18 · 0 |
| `uji-menu-kartu` / `uji-mabar` | 33 · 0 / 23 · 0 |
| `npm run cek:katalog` | **SAMA dengan dokumentasi resmi** (43 bundled / 142 opsional) |
| `npm run cek:id-skill` (penuh) | **142 id diperiksa · 0 tidak dikenali** (exit 0) |
| `npm run uji:semua` | **LULUS 24 · GAGAL 0 · DILEWATI 0** (24 skrip, ±2 menit) |

Kalau `hermes` tidak ada di PATH, `cek:id-skill` menulis **DILEWATI** dengan jelas
(alatnya tidak mengaku lulus). Status itu dihitung terpisah di tabel gate.

Audit penuh terpisah: `node tools/audit-isi-menu.js` → 2355 perintah =
JALAN 1705 · PETUNJUK 616 · JARINGAN 4 · **ERROR 0**.

## 2. Bug yang ditemukan — dan sudah diperbaiki

### a. Id skill mlops ditulis dalam bentuk yang salah (bug data, fatal)
Katalog saya menulis `official/mlops/training-axolotl` (bentuk `<kategori>-<sub>`).
Diuji ke Hermes: **ditolak**. Bentuk yang benar **tiga tingkat**:
`official/mlops/training/axolotl`. Semua tujuh sudah dikoreksi dan diuji:
`training/axolotl`, `research/dspy`, `evaluation/evaluating-llms-harness`,
`inference/llama-cpp`, `models/segment-anything-model`, `inference/serving-llms-vllm`,
`training/unsloth`.

### b. Id pendek jauh lebih berbahaya daripada sekadar "gagal"
`official/mlops/axolotl` **diterima** Hermes — tapi yang terpasang skill komunitas
ClawHub bernama mirip ("Axolotl Resilience / Axolotl dating for AI agents"),
`Trust: community`, dan lolos security scan. Sudah di-uninstall, dan seluruh
"alternatif nama pendek" dihapus dari katalog, skrip, dan dokumentasi.

### c. `uninstall` tidak punya `--yes`
Catatan lama saya salah. `hermes skills uninstall axolotl --yes` → *unrecognized
arguments*. Konfirmasinya lewat prompt, jadi dipakai `yes | hermes skills uninstall axolotl`.

### d. `segment-anything-model` tidak bisa dipasang (bug upstream)
`inspect` OK, berkas ada di repo (SKILL.md 13 KB + 2 berkas referensi), tapi
`install` selalu **"Could not fetch … from any source"** (dicoba 3×, lewat id resmi
maupun URL GitHub). Bukan salah katalog. Cadangan yang **berhasil** saya uji:
unduh 3 berkas dengan `curl` ke `~/.hermes/skills/mlops/models/segment-anything-model/`
— Hermes langsung mendaftarkannya (`Source: local`, `enabled`). Perintahnya ada di
`pasang-skill-resmi.sh` sebagai komentar `# cadangan kalau install gagal`.

### e. Alat uji saya sendiri memberi positif palsu (2×)
`cek-id-skill` versi pertama menyimpulkan id salah hanya karena kata "not found"
muncul di keluaran — padahal itu isi SKILL.md (`command not found`). Dua id
(`neuroskill-bci`, `hermes-agent-skill-authoring`) sempat dilaporkan salah padahal
valid. Sekarang yang dibaca hanya kotak metadata (`Identifier:` + `Source: official`),
dan pemeriksaan diulang 3× sebelum memutuskan gagal.

### f. 5 kasus tepi alat CLI katalog
| Masalah | Sekarang |
|---|---|
| `--kategori` tanpa nilai → mencetak "undefined" | ditolak, exit 2 + contoh pemakaian |
| `--cari` tanpa nilai → mengembalikan semua skill | ditolak, exit 2 |
| `--skrip --kategori <salah>` → **menimpa skrip bagus dengan skrip kosong** | ditolak, berkas lama tidak disentuh |
| katalog JSON rusak → stack trace mentah | pesan "KATALOG BERMASALAH…", exit 1 |
| `--memori` ke folder tanpa izin tulis → `EACCES` mentah | pesan "MEMORI TIDAK DIPASANG: …", exit 1 |

### g. `audit-isi-menu` melaporkan 10 "ERROR" palsu
6 perintah grup dianggap error karena mock `sock` di alat audit belum punya
`groupParticipantsUpdate` dan sejenisnya; 4 perintah (`stalktwitter`, `applemusic`,
`ytlist`, `play2`) butuh internet padahal audit mematikan jaringan. Keduanya bukan
bug bot; sekarang dihitung kategori **JARINGAN**, dan ERROR = 0.

### h. Parser alat verifikasi katalog saya sendiri
Regex greedy memotong slug panjang dan `turunkan()` dipanggil dengan struktur
bersarang. Diperbaiki; juga dibuat sadar sub-folder (`mlops/training/axolotl`)
sehingga dokumentasi yang menampilkan bentuk datar tetap cocok.

## 3. Yang masih belum beres (jujur)

- **`segment-anything-model`** hanya bisa lewat salinan manual selama bug fetch
  upstream belum diperbaiki. Perintah cadangannya ada di skrip.
- **616 perintah** membalas petunjuk pemakaian ("Pakai: …") kalau dipanggil tanpa
  argumen. Itu keadaan lama, bukan regresi; belum dirapikan satu per satu.
- **4 perintah** butuh jaringan sehingga tidak terverifikasi di audit offline.
- `audit-isi-menu` butuh **±335 detik** untuk 2355 perintah, jadi tidak masuk gate
  cepat; jalankan dengan `npm run uji:semua -- --penuh` atau langsung.
- `cek-media` gagal (`exit 1`) karena `PUBLIC_URL` belum diisi; `cek-hermes-wa`
  dulu keluar `2` karena `~/.hermes` tidak ada — sekarang bisa diuji dengan
  `HERMES_HOME`, tapi belum saya jadikan gate.
- Uji pemasangan memakai **`GITHUB_TOKEN`** (kuota). Tanpa token, GitHub membatasi
  60 permintaan/jam, jadi uji 142 id bisa gagal karena rate limit — bukan karena id salah.
- Bundled skill tidak bisa dihitung dari paket pip (`0 builtin`), jadi angka 43
  bundled tetap bersumber dari dokumentasi resmi, bukan dari sandbox.

## 4. Cara mengulang

```bash
npm run uji:semua            # semua gate cepat (±3 menit)
npm run uji:semua -- --penuh # + audit-isi-menu (2355 perintah)
npm run cek:katalog          # bandingkan katalog vs dokumentasi resmi
npm run cek:id-skill         # uji tiap id ke Hermes sungguhan
```

Untuk `cek:id-skill`, siapkan Hermes + token:

```bash
python3 -m venv /tmp/hv && /tmp/hv/bin/pip install hermes-agent
export HERMES_HOME=/tmp/hh GITHUB_TOKEN=<token-anda>
export PATH=/tmp/hv/bin:$PATH
hermes skills list                       # lihat yang terpasang
hermes skills inspect official/mlops/training/axolotl
hermes skills install official/mlops/training/axolotl --yes
yes | hermes skills uninstall axolotl     # tanpa --yes, pakai pipa
```
