# INFO UPDATE BOT

Catatan rilis bot. Dibaca oleh perintah `.changelog` (semua pengguna) dan
dikirim ke saluran WhatsApp lewat `.postupdate` (owner).
Entri **terbaru selalu di paling atas**.

## 2026-12-30 — Judul

isi update

## 2026-12-30 — Judul

isi update

## 2026-12-30 — Judul

isi update

## 2026-12-30 — Judul

isi update

## 2026-12-27 — 1

1

## 2026-12-26 — Judul

isi update

## 2026-12-26 — tes

tes

## 2026-12-10 (lanjutan) — Menu dibuat MIRIP video TikTok · ular tangga, ludo, tetris, dino dihidupkan

Owner mengirim video menu bot lain (`vt.tiktok.com/ZStdg9fbc`) lalu bilang
*"kok masih belum mirip"*, dan menambahkan *"game center seperti Ludo dan ular
tangga dll"* — maksudnya: game yang dipensiunkan itu **disempurnakan seperti
catur**, bukan dibiarkan mati.

### Videonya dibongkar dulu, bukan ditebak
Video itu diunduh lalu diambil 8 bingkai (ffmpeg) supaya kelihatan isi
kartunya. Ternyata bot di video TIDAK mengirim gambar: kartunya **HTML di dalam
bubble** yang berisi wallpaper anime di badan kartu, grid STATUS / MODE / TOTAL
FITUR / RUNTIME, baris cuaca, jam `21:56:03` yang **berdetak sendiri**
(`:06`, `:09`) dan runtime yang ikut bertambah (`3m 54d` → `4m 0d`). Gambar PNG
tidak mungkin begitu — jam dan angkanya berubah tanpa pesan baru.

### `.menu` sekarang kartu dashboard HTML (`lib/menu-dash.js`)
* wallpaper (video Pexels/Pixabay) diambil dulu → satu bingkainya ditanam
  sebagai data-URI, diberi animasi ken-burns + kilau + partikel → terlihat
  **hidup**; kalau videonya kecil (< 1,2 MB base64) videonya sendiri ditanam
  sebagai `<video autoplay muted loop>`;
* judul bot + sapaan + grid 2×2 (Status / Mode / Total fitur / Runtime);
* baris cuaca, baris **jam berjalan** (hijau, detik berganti) + tanggal;
* runtime ikut naik dari waktu nyala bot, bukan angka statis;
* baris tips *"Main di bubble: game (.ular, .ludo, .tetris, .dino, .catur)"*;
* kaki kartu + tombol `📂 BUKA MENU` di pesan berikutnya (sudah ada).
Urutan cadangan tetap: dashboard HTML → kartu rich → kartu PNG → teks.

### Empat game dipensiunkan dihidupkan lagi sebagai HTML mini
| Perintah | Isi |
|---|---|
| `.ular` | papan 10×10, dadu diketuk pemain, bot jadi lawan, 🪜/🐍, harus tepat di 100 · `.ular dadu` untuk main lewat chat |
| `.ludo` | papan 15×15: 52 kotak lingkar + kolom rumah, 4 bidak, 6 untuk keluar markas, makan bidak lawan, kotak ★ aman, harus tepat untuk finish, 4 bidak finish = menang |
| `.tetris` | papan 10×20, 7 tetromino, tombol ◀ ▶ ⟳ ⤓, skor resmi Tetris, kecepatan naik tiap 10 baris |
| `.dino` | kanvas 320×160, ketuk untuk lompat, kaktus makin cepat, rekor tersimpan |

Nama perintah lama dilepas supaya tidak bentrok: `ludo` → `ludolama`, `ut` →
`utlama` (keduanya tetap pensiun & hidden, kodenya tidak dihapus). Alasannya
tercatat di `data/fitur-riwayat.js` dan bisa ditanya lewat `.riwayatfitur`.
Game Center sekarang: **6 game baru** (uno, catur, ular, ludo, tetris, dino).

## 2026-12-10 (lanjutan 18) — tiga fitur khas Rixx MD

Owner: *"lakukan semuanya"* setelah bandingkan dengan bot Rixx MD (@rixxcode).

**1. `.spotifylive` — cari lagu lalu langsung diputar** (`commands/spotifylive.js`)
- `.spotifylive melukis senja` → kartu album + daftar 6 lagu bernomor + siapa artisnya.
- `.spotifylive 1` → potongan 30 detik dikirim sebagai **audio** (bisa diputar di
  WhatsApp) + kartu judul/artis/album.
- Sumber: iTunes Search API (gratis, tanpa API key, `previewUrl` m4a ~990 KB).
  Hasil Spotify tetap dipakai kalau ada, digabung dan didahulukan yang punya
  potongan audio. Daftar disimpan 5 menit per chat, jadi `.spotifylive 2`
  tidak perlu cari ulang.

**2. Pack stiker pribadi** (`commands/stikerku.js`)
- `.addstik` (balas stiker/foto/video) → maks **50** per nomor, gaya Rixx.
- `.stikku` daftar pack + 3 pratinjau · `.kirimstik <n>` · `.stikreact <n>` ·
  `.hapusstik <n|all>`.
- Media yang dibalas diperiksa: kalau bukan webp sah, dikonversi dulu
  (`imageToSticker` / `videoToSticker`), jadi WhatsApp tidak menolak.
- Data: `data/stikerku/<nomor>/` (index.json + berkas .webp).

**3. `.mabar dino` — lari bareng di grup** (`commands/mabar-dino.js` + `lib/mabar-dino.js`)
- `.mabar dino` buka lobi (2–4), `.mabardino gabung`, `.mabardino gas`,
  `.lompat` untuk melompati rintangan.
- Ronde 2,5 detik: yang lompat skor +1, yang tidak nyawa −1 (mulai 3).
  Juara butuh skor 10 atau jadi satu-satunya yang bertahan. Wasit sepenuhnya
  di server (timer di `lib/mabar-dino.js`), lobi kedaluwarsa 5 menit.
- `.mabar` yang lama (cari tim ML/FF/PUBG) tetap jalan; `mabar dino` dialihkan
  ke game ini.

Uji: `node uji-rixx.js` → **11 uji LULUS** (cari lagu, putar 992 KB audio,
simpan/lihat/kirim/hapus stiker, lobi, gabung, mulai, lompat, ronde dihitung).
`node tools/cek-menu-lengkap.js` → **2.002 perintah terdaftar, 1.853 di menu**.

## 2026-12-10 (lanjutan 17) — menu fitur dicek sampai lengkap

Owner: *"tambahkan menu fitur … sampai lengkap"* (contoh: bot Rixx MD di TikTok
@rixxcode). Sebelum menambah fitur baru, saya audit dulu: **apa yang sudah ada
tapi tidak pernah muncul di menu**.

Ditemukan 3 lubang nyata:

1. **Multiplayer mati, bukan cuma tak terlihat.** `lib/game-center.js`
   mempensiunkan SEMUA perintah berkategori `game` yang tidak masuk daftar
   putih — dan `main`, `masuk`, `gas`, `lempar`, `mundur`, `multiplayer` tidak
   ada di daftar itu. Akibatnya `.main ular` dibalas *"game dipensiunkan"*,
   lobi tidak pernah bisa dibuka (padahal fitur ini baru dibuat putaran 53).
   → ditambahkan ke daftar `INFRA`; sudah diuji: lobi ular terbuka lagi.
2. **Kategori `primbon` tidak punya entri menu** → perintah `haribaik` tidak
   pernah tampil. → ditambahkan `🔮 PRIMBON & WETON`.
3. **Tidak ada jaring pengaman.** Kalau nanti ada modul baru dengan kategori
   yang belum terdaftar, fiturnya akan hilang dari menu lagi. → `commands/
   index.js` sekarang membuatkan entri kategori otomatis (`📦 NAMA KATEGORI`).

Alat barunya: `node tools/cek-menu-lengkap.js` — membandingkan registry dengan
menu: jumlah per kategori, kategori tanpa entri, total fitur.

Hasil akhir: **1.994 perintah terdaftar, 1.845 tampil di menu**, 21 kategori,
0 kategori tanpa entri. `GAME_PENSIUN=off` bisa dipakai kalau owner ingin 101
game lama ikut ditampilkan lagi.

## 2026-12-10 (lanjutan 16) — PP Pinterest + PP waifu & PP husbu

Owner: *"pp couple kok aneh … tambahkan aja Pinterest di ppcouple. Ama waifu
dan husbu"*.

**Baru: `lib/pp-pinterest.js`** — Pinterest dibaca lewat jalur resmi halamannya:
`GET pinterest.com` (ambil cookie + `csrftoken`) lalu
`POST /resource/BaseSearchResource/get/` dengan `x-csrftoken`. Endpoint GET
dibalas 403, POST berhasil (200, ±40 pin/kueri).

Yang dipakai untuk PP couple: pin **kolase dua panel** (rasio ≥ 1,7 mendatar
atau ≤ 0,62 tegak) dipotong **tepat di tengah** → dua potret 640×640 yang gaya,
latar, dan warnanya sama karena satu pin. Pinggir luar dipotong 2 % supaya
bingkai/teks tipis pin tidak ikut.

Gerbang mutu (biang "aneh" sudah ditutup satu-satu):
- foto manusia asli → tekstur > 380 & kulit > 7 % & saturasi > 0,05 = tolak;
- siluet / gambar gelap (terang < 62) → tolak, wajahnya tak kelihatan;
- panel kembar (beda < 11/255) → tolak, itu bukan sepasang;
- komposisi tidak sejajar (Δ titik berat > 0,30) atau beda terang > 82 → tolak;
- wajah dicek `potretValid` (bonus skor) + judul memuat "anime/matching".

**Perintah baru:**
- `.ppwaifu` (alias `ppcewek`, `ppgirl`, `ppwanita`) — 1 potret cewek
- `.pphusbu` (alias `ppcowo`, `ppboy`, `pppria`, `pphusbando`) — 1 potret cowok
- `.waifu` & `.husbu` sekarang **Pinterest dulu**, nekos.best jadi cadangan.
- `.ppcouple` sekarang **Pinterest dulu**, safebooru/nekos jadi cadangan.

Kumpulan hasil disimpan 10 menit (biar panggilan berikutnya cepat & tidak
mengulang gambar yang sama terus). Uji: `node uji-pp-pinterest.js` → 3 perintah
LULUS (ppcouple 2 gambar, ppwaifu 1, pphusbu 1).

## 2026-12-10 (lanjutan 15) — semua klip diukur geraknya, yang "slide" dibuang

Owner: *"banyak yg bagus kenapa yg pilih slide doang"* — benar. Klip hujan meteor
ternyata **0,0 % piksel berubah** antar frame (gambar diam + zoom halus).

Cara pilih sekarang: unduh 71 wallpaper anime HD, ukur gerak per frame
(`fps=5`, ambang 14), hanya yang **median > 10 %** dipakai:

| klip | gerak |
|---|---|
| Jiyan — jubah tertiup angin | 25,6 % |
| Gadis kereta malam hujan | 21,5 % |
| Rengoku — ayunan katana berapi | 19,8 % |
| matahari di bawah 0,1 % (dibuang) | 0,0–0,1 % |

Loop final: 3 adegan, **10,8 dtk, 1280×720 @30fps, 3,28 MB**, gerak
**rata-rata 19,7 % / minimal 15 %** sepanjang video. Daftar sumber + titik potong
disimpan di `assets/anime-klip/sumber.json`.

## 2026-12-10 (lanjutan 14) — wallpaper anime HD ASLI (bukan hasil penajaman)

Owner: *"masih keras, cari yang bagus yang HD"* — benar, versi sebelumnya
di-scale dari klip 640×480 lalu di-`unsharp`, jadi berduri.

- Sumber baru: wallpaper anime **1280×720 asli** (wallpaperwaves), dua adegan:
  gadis di bawah hujan meteor & jalan malam berbunga sakura.
- Klip disimpan di `assets/anime-klip/` (6 detik, crf 23).
- `tools/buat-wallpaper-anime.js`: **`unsharp` DIHAPUS** (itu biang "keras"),
  keluaran 1280×720 @30fps, crf 22, silang 0,6 detik → **8,4 detik, 2,6 MB**.
  Pengaturan: `WP_KLIP`, `WP_DETIK`, `WP_SILANG`, `WP_LEBAR`, `WP_TINGGI`,
  `WP_FPS`, `WP_CRF`.
- Poster 1280×720 (81 KB).
- `shaLokal()` sekarang memakai **`git rev-parse HEAD`** (bukan refs/heads/main)
  supaya URL CDN menunjuk commit yang benar-benar sudah di-push.

## 2026-12-10 (lanjutan 13) — wallpaper anime sekarang HD (1280×720)

Owner: *"jgn yg ni, yg HD lah"* — versi sebelumnya 480×270 (kelihatan lembek
di layar HP).

- `tools/buat-wallpaper-anime.js`: keluaran bawaan **1280×720 @30 fps**,
  scaling **lanczos** + `unsharp` ringan, `crf 25` → 6,5 detik **1,26 MB**.
  Bisa diatur lewat env `WP_LEBAR`, `WP_TINGGI`, `WP_FPS`, `WP_CRF`.
- Poster ikut HD (1280×720, 42 KB).
- Kartu tetap ringan karena video di-stream dari CDN, bukan ditanam.

Catatan jujur: klip sumber dari arsip sakuga ±640×480, jadi keluaran HD ini
hasil render ulang (bukan BD). Kalau owner menaruh klip 720p/1080p asli di
`assets/anime-klip/`, skrip langsung memakainya tanpa di-scale turun.

## 2026-12-10 (lanjutan 12) — wallpaper = ANIMASI ANIME ASLI (bukan slide)

Owner: *"bukan video slide"*. Benar: versi sebelumnya 6 gambar diam yang
di-zoom + silang = **slide**. Sekarang pakai **klip anime asli**.

- `assets/anime-klip/` — 4 klip animasi (sakugabooru, arsip cut anime):
  langit malam + bulan, tokoh di angkasa, ruang dalam, efek energi.
- `tools/buat-wallpaper-anime.js` dirombak: memotong tiap klip 1,8 detik,
  crop 16:9, 15 fps, sambung silang 0,25 s → **loop 6,5 detik, 181 KB**.
  Kalau folder klip kosong, skrip mengunduh sendiri dari sakugabooru.
- Poster = bingkai asli klip (9 KB).
- `urlCdn()` sekarang memakai **commit SHA** sebagai versi
  (`@9e6d7d4…`), bukan query `?v=` — jsDelivr mengabaikan query tapi
  menghormati path versi, jadi CDN langsung menyajikan berkas baru setelah push.

Bukti gerak (bukan transisi): 0,6 s → 1,2 s = **54 %**, 2,2 s → 3,4 s = **99,9 %**,
4,4 s → 5,6 s = **98 %** area berubah. Kartu tetap ringan: **36 KB**.

## 2026-12-10 (lanjutan 11) — video kartu JADI, tanpa setting apa pun

Owner: *"masih poto"* → penyebabnya cuma satu: video tidak punya alamat publik,
jadi ditanam base64 dan ditolak webview.

### Solusi: CDN repo sendiri (jsDelivr)
- `lib/media-publik.js` dapat `urlCdn()`:
  `https://cdn.jsdelivr.net/gh/<repo>@<branch>/assets/wallpaper/anime-loop.mp4`
  (repo & branch bisa diganti lewat `GITHUB_REPO` / `GITHUB_BRANCH`).
- `siapkanMedia()` langkah **3b**: kalau `PUBLIC_URL` kosong **dan** videonya
  memang `assets/wallpaper/anime-loop.mp4`, kartu memakai URL CDN itu.
- Hasil: kartu **88 KB**, `<video src="https://cdn.jsdelivr.net/…">`,
  `content-type: video/mp4`, `accept-ranges: bytes` → WhatsApp bisa stream.
- Matikan lewat `AIRICH_WALLPAPER_CDN=off` (balik ke base64) — dipakai untuk
  membuat `contoh-kartu-imbed.html` yang bisa dipratinjau tanpa internet.

### Bukti
Tiga bingkai dari kartu CDN (0,8s / 2,6s / 4,4s): Demon Slayer → Frieren →
One Piece, **66 %** dan **64 %** area berubah. Berarti benar-benar berputar.

## 2026-12-10 (lanjutan 10) — videonya dibuat lebih "kelihatan bergerak"

Owner: *"itu masih poto ah"*. Dua hal:

1. **Video loop-nya terlalu pelan** — zoom 0,09 %/frame dengan potongan 0,4 s
   praktis tak terasa gerak di layar kecil, jadi terlihat seperti foto.
   Sekarang: **6 gambar anime × 1,8 s, transisi silang 0,6 s, 20 fps,
   zoom 0,22 %/frame** → loop 7,8 s, 273 KB. Selisih bingkai 0,8 s → 2,4 s =
   **28 %** area berubah; 2,4 s → 4,2 s = **41 %**.
2. **Tombol putar cadangan** — kalau peramban menahan autoplay (mis. pratinjau
   di dalam iframe atau mode hemat daya), muncul tombol ▶ di tengah wallpaper;
   sekali ketuk langsung jalan. Tidak mengganggu kalau video sudah autoplay.

Berkas bukti yang bisa langsung diputar: `contoh-wallpaper-anime.mp4`.

## 2026-12-10 (lanjutan 9) — "kok poto?" → alamat publik belum diisi

Owner lihat kartu masih **foto**. Penyebabnya bukan kode pemutar video, tapi
**tidak ada alamat publik** di `.env`:

1. Tanpa `PUBLIC_URL`, video ditanam sebagai **base64** di dalam HTML (333 KB).
2. Webview WhatsApp menolak `<video>` data-URI → yang tampil **poster = foto**.
3. Di `.env` owner cuma ada `ARENA_BASE_URL=https://api.arena.ai/v1` — itu
   alamat API Arena, **bukan** alamat bot. Kalau dipakai, videonya 404.

### Perbaikan
- `lib/media-publik.js`: daftar alamat publik ditambah `E2B_BASE_URL` dan
  `MEDIA_URL`, dan **menolak** alamat yang jelas bukan bot (`api.arena.ai`,
  berakhiran `/v1`).
- `tools/serve-media.js`: server `/media/...` dengan dukungan **HTTP Range**
  (video bisa di-stream & di-loop, tidak perlu unduh penuh).
- `tools/cek-media.js`: **pemeriksa sekali jalan** — kalau `PUBLIC_URL` kosong
  ia bilang "kartu akan tampil FOTO" + langkah perbaikannya; kalau ada, ia
  mengunduh 1 KB pertama dan memastikan headernya benar-benar mp4.
- `lib/menu-dash.js`: memberi peringatan di konsol sekali per proses saat
  terpaksa menanam base64.

### Sesudah `PUBLIC_URL` diisi (dibuktikan di sandbox)
| | base64 (sebelum) | URL (sesudah) |
|---|---|---|
| ukuran kartu | 333 KB | **88 KB** |
| isi `<video>` | `data:video/mp4;base64,…` | `http://…/media/wallpaper.mp4` |
| status putar | poster/foto | **readyState 4 · currentTime 1,98 s · durasi 11,2 s · paused false** |
| uji dua bingkai | — | **18,3 % area berubah** (video benar-benar bergerak) |

Contoh kartu ber-URL: `contoh-menu-url.html`.

## 2026-12-10 (lanjutan 8) — FITUR BARU: game MULTIPLAYER (main bareng)

Owner: *"Tambahkan fitur game multiplayer"*. Dulu game mini cuma "kamu lawan
bot". Sekarang ada lobi dan bot jadi **wasit**.

### Perintah
| Perintah | Fungsi |
|---|---|
| `main ular` / `main ludo` | buka lobi (host otomatis ikut), 2–4 pemain |
| `masuk` | pemain lain gabung |
| `gas` (alias `mulaimulti`) | host memulai; giliran pertama diundi |
| `lempar` / `lempar <n>` | lempar dadu · ludo: pilih bidak ke-n |
| `mp papan` | kirim papan HTML — semua pion pemain kelihatan |
| `mp` / `multiplayer` | status lobi + siapa giliran |
| `mp batal`, `mundur` | bubarkan lobi / keluar |

### Mesin (`lib/arena-multi.js`)
- **Ular tangga 2–4 pemain**: dadu 1–6, 7 tangga & 8 ular, wajib **tepat di 100**.
- **Ludo 2–4 pemain**: 4 bidak, keluar pangkalan butuh **6**, jalur 52 kotak,
  8 kotak ★ aman, **bidak lawan dipulangkan** kalau didarati, dapat 6 =
  lempar lagi, menang kalau 4 bidak masuk rumah (langkah berlebih ditolak).
- Lobi **kedaluwarsa otomatis 5 menit**, host pindah otomatis kalau host keluar,
  giliran dijaga ketat (lempar di luar giliran ditolak).
- Papan HTML memakai shell arcade (chip Papan/Statistik/Cara/Ulang) sehingga
  ikut dapat seluruh fitur interaksi sebelumnya.

### Uji
`node uji-multi.js` → **SEMUA LULUS (23 uji)**: aturan lobi, giliran, tangga &
ular, tangkapan bidak ludo, aturan rumah, kemenangan, papan 100 kotak, lobi
kedaluwarsa.

Contoh: `contoh-multiplayer.txt` (transkrip 4 pemain) & `contoh-multi-ular.html`.

## 2026-12-10 (lanjutan 7) — wallpaper anime & PP couple dipotong pakai deteksi wajah

### 1. Wallpaper kartu sekarang VIDEO ANIME, bukan foto
Dulu kartu memakai satu foto yang digerakkan (ken-burns) — owner benar:
itu foto, bukan wallpaper live anime.

- Skrip baru **`tools/buat-wallpaper-anime.js`**: mencomot gambar anime dari
  `assets/anime-src/` (Demon Slayer, Frieren, Naruto, One Piece, AoT, Gojo),
  memberi gerak kamera zoom in/out bergantian, menyambungnya dengan transisi
  silang → **11,2 detik loop tanpa teks**, 480×270, ±252 KB.
- Hasil: `assets/wallpaper/anime-loop.mp4` + poster `anime-loop.jpg`.
- `lib/menu-dash.js` dapat `videoAsetAnime()`: kalau tidak ada video dari
  sumber lain, kartu **memakai video anime bawaan repo** (bukan lagi foto).
- Contoh dibuat lewat `tools/buat-contoh-kartu.js` (bisa diulang kapan saja).

### 2. PP couple: potong berdasarkan WAJAH, bukan bagi dua di tengah
Referensi (Pinterest "matching anime pfp", Hero.page): dua potret **close-up
wajah** dari satu lukisan, ukuran kepala sama, tokoh saling memandang.

Modul baru **`lib/pp-couple.js`**:
1. gambar dikecilkan (240 px) → **masker warna kulit** → *connected component*
   → kandidat kepala (kotak, bukan memanjang, ada piksel gelap = mata/alis);
2. blob lebar (dua wajah berhimpit) **dipecah dua**;
3. dipilih pasangan wajah yang **terpisah** dan **potongannya tidak tumpang
   tindih** → dijamin dua tokoh berbeda;
4. kedua potongan **skala seragam** (kepala sama besar) dan sisi kanan
   **dicerminkan** supaya saling memandang;
5. **gerbang mutu**: tiap potret dicek ulang (harus ada wajah dekat tengah).
   Gagal → coba potongan kiri/kanan → terakhir bagi dua 0,30/0,70.

`commands/animelive.js`: `potretDuo()` memakai modul ini lebih dulu, calon karya
dinaikkan jadi **12** supaya karya yang wajahnya tidak terdeteksi dilewati.

Contoh hasil: `contoh-pp-couple.png`.

**Catatan jujur:** masih berbasis heuristik warna, belum model wajah. Kalau
owner mau akurasi ~100 %, perlu detektor wajah sungguhan (±80 MB tambahan).

## 2026-12-10 (lanjutan 6) — kartu KOSONG di WhatsApp: akar masalahnya

Owner kirim tangkapan layar: kartu `.menu` di WhatsApp, **bagian atas kosong**
(cuma gradien biru-ungu), bukan wallpaper.

### Sebabnya
1. `<video>` berisi **data-URI base64** ditolak perender webview WhatsApp.
2. Penjaga media lalu menyembunyikan elemen video **beserta posternya**
   (`display:none`) setelah 2,5 detik → yang tersisa cuma lapisan gradien CSS
   `.wp-live`. Itulah kotak "kosong" yang dilihat owner.

### Perbaikan
- **Lapisan poster ganda**: `<div class="wp-poster">` (background-image) **dan**
  `<img class="wp-poster-img">`, dua-duanya berisi bingkai pertama video.
  Kalau `<video>` ditolak, poster tetap tampil — tidak pernah gradien kosong.
- Urutan lapisan: gradien (0) → poster (1) → video (2) → tirai gelap (4).
- Poster diberi gerak **ken-burns** halus, jadi tetap terasa hidup.
- Jalur `webp-animasi` sekarang juga menyimpan poster JPEG (dulu `poster: ''`).
- Kartu dipadatkan: area wallpaper 186 → **168 px** (138 px di layar ≤360 px)
  supaya ekor "BUKA MENU" tidak terpotong di pratinjau chat.

### Supaya videonya benar-benar berputar di WhatsApp
Data-URI video memang sering ditolak. Kalau bot punya alamat publik
(`lib/media-publik`), kartu otomatis memakai **URL** (jalur `url-sendiri`) dan
video streaming jalan normal — bukan base64.

Bukti render: `contoh-menu-dash.html` tanpa tag `<video>` tetap menampilkan
wallpaper kota (bukan kosong).

## 2026-12-10 (lanjutan 5) — kartu interaktif & shell game diperbaiki

Owner: *"kenapa masih kosong yang di airich tu"* + *"ambil fitur interaksi gaya
Meta AI sampai lengkap"*.

### Yang rusak & sudah dibereskan
1. **Shell game (`lib/arcade-html.js`) sempat error** karena placeholder
   `${skrip_kit}` tanpa definisi → halaman game bisa tampil kosong.
   Sekarang kit ada di berkas sendiri: **`lib/arcade-kit.js`**.
2. **Bentrok nama kelas**: kit memakai `.geser`/`.slide`, padahal biliar sudah
   punya `.geser` untuk slider kekuatan → panel bertumpuk & tampak kosong.
   Semua kelas kit diberi awalan **`.airi-`** (tab, chip, slider, slide, titik,
   stat, cara, toast).
3. **Kartu menu footer dobel** ("Tap BUKA MENU" dua kali) → sekarang hanya satu.

### Fitur interaksi (lengkap, dipakai SEMUA game)
| Fitur | Perilaku |
|---|---|
| **Chip tab** | 🎮 Papan · 📊 Statistik · 📖 Cara · 🔄 Ulang · 🔔 Getar · 📋 Salin |
| **Kartu bertingkat** | tiga panel dalam satu bubble; **usap kiri/kanan** untuk pindah, titik penanda ikut |
| **Statistik hidup** | menyedot `.info` + riwayat langkah tiap 0,9 s — **tidak pernah kosong** |
| **Cara main** | 4–5 aturan per game, ditulis per permainan (biliar/dino/ludo/monopoli/tetris/ular) |
| **Getar** | `navigator.vibrate` tiap ketukan, bisa dimatikan lewat chip |
| **Salin hasil** | menyalin status terakhir ke papan klip + toast |
| **Geser di papan** | biliar: tarik = arah + kekuatan, lepas = tembak · tetris: geser = pindah blok, usap ke bawah = jatuh |
| **Toast** | umpan balik tiap aksi |

Buka langsung ke panel: `contoh-biliar.html#statistik` atau `#cara`.

**Uji:** `uji-arcade.js`, `uji-dom-arcade.js`, `audit-semua.js` — SEMUA LULUS.

## 2026-12-10 (lanjutan 4) — papan game dirombak pakai referensi asli

Owner: *"liat dulu refrensi nya game tu"*. Referensi yang saya buka:
8 Ball Pool (Miniclip), papan Monopoly klasik, Chrome Dino, Ludo King,
ular tangga papan cetak.

| Game | Sebelum | Sesudah |
|---|---|---|
| **Biliar** | felt hijau, bingkai coklat, lubang tempelan | **felt biru-teal, bingkai maroon, penanda berlian putih** seperti 8 Ball Pool; bola mengkilap + garis bidik + stik berujung biru |
| **Monopoli** | kotak biru gelap penuh warna | **papan krem, pita warna grup** (coklat/biru/pink/oranye/merah) di tepi atas, nama + harga di tiap kotak, ikon di kotak sudut, tengah bertuliskan MONOPOLI merah |
| **Dino** | langit malam + dino balok putih | **gaya Chrome Dino**: kertas putih, T-Rex piksel bergaris tepi, awan, kaktus piksel, garis tanah + kerikil, skor `HI 00000 00000` |
| **Ludo** | papan gelap, kotak abu, markas titik-titik | **gaya Ludo King**: 4 pangkalan warna (hijau/kuning/merah/biru) + panel putih berisi 4 lubang, jalur putih bergaris, kolom rumah berwarna, segitiga tengah, bintang di kotak aman |
| **Ular tangga** | kotak pelangi + emoji 🪜🐍 | **papan pastel bernomor**, tangga digambar (dua tiang + anak tangga), ular digambar (badan melengkung + kepala + mata + lidah), kotak 100 emas |

### PP couple: satu karya dipotong dua
Dulu gambar solo si gadis dan gambar solo si pria diambil dari **karya berbeda**,
jadi gaya/latar beda → terasa "nggak pas". Sekarang satu lukisan berdua dipotong
jadi dua potret persegi (kiri & kanan) lewat `potretDuo()`; cadangan terakhir pun
memotong satu gambar, bukan memasangkan dua karakter acak.

### Kartu menu: SVG DIHAPUS
`latarSVG()` dibuang seluruhnya (0 tag `<svg>` di kartu). Wallpaper sekarang
murni video, dan kartu membawa **dua kodek**: WebM/VP9 + MP4/H.264 — peramban
pilih yang bisa diputar. Ini penting karena Chromium tanpa kodek H.264 (dan
webview lama) dulu berhenti di gambar poster sehingga terlihat "masih gambar".

**Uji:** `uji-arcade.js` LULUS · `uji-dom-arcade.js` LULUS (225 kotak + 4
pangkalan + segitiga tengah) · `uji-wallpaper-airich.js` LULUS · `audit-menu.js`,
`audit-semua.js` LULUS.

## 2026-12-10 (lanjutan 3) — "kok masih SVG / bukan wallpaper live" & meja biliar dirapikan

### Kenapa kartu masih terlihat seperti SVG
Dua kesalahan saya sendiri:
1. Langkah **MP4 ditanam** saya taruh di belakang flag `AIRICH_WALLPAPER_EMBED`,
   jadi bawaannya yang jalan justru WebP → di sebagian webview WebP beranimasi
   berhenti di frame pertama, dan yang terlihat tinggal lapisan SVG.
2. Video contoh yang saya pakai berisi wallpaper doodle WhatsApp yang gelap —
   bentuknya persis sama dengan lapisan SVG saya, jadi memang tampak "masih SVG".

Perbaikan (sekarang bawaannya **video**):
| # | Sumber | Hasil |
|---|---|---|
| 1 | `AIRICH_WALLPAPER_URL` | video pilihan owner |
| 2 | URL mp4 publik (Pexels/Pixabay) | `<video>` |
| 3 | `PUBLIC_URL` | tayang sendiri `/media/wallpaper.mp4` |
| 4 | **MP4 kecil ditanam** | video 4 dtk 420px ±80 KB → base64 ±107 KB, `<video autoplay muted loop playsinline>` |
| 5 | GIF animasi (nekos dsb.) | diunduh lalu **diubah jadi MP4** (bukan `<img>` GIF) |
| 6 | **banner anime lokal → video** | satu gambar diberi gerakan kamera (zoom+geser) 4 dtk — jaring pengaman tanpa jaringan |
| 7 | WebP animasi / gambar aset / SVG | cadangan terakhir |

Bukti: kartu contoh `contoh-menu-dash.html` memuat `<video src="data:video/mp4">`,
dan dua tangkapan layar pada 0,7 dtk vs 3,4 dtk menunjukkan **42,5 % piksel area
wallpaper berubah** — gambarnya benar-benar berjalan (bukan gambar diam).
Tinggi pita wallpaper dinaikkan 170→186 px + gradasi ke warna kartu.

### Biliar: meja digambar ulang
Keluhan "jelek" benar: dulu cuma kotak cokelat + lingkaran hitam. Sekarang:
bingkai kayu bergradasi + urat kayu + bayangan tepi, felt hijau dengan cahaya
tengah dan bayangan dalam, garis D + titik jangkar, 6 lubang dengan bibir
mengilap, penanda berlian di bantalan, stik kayu bermata biru yang memendek/
memanjang mengikuti kekuatan, bola hantu di ujung garis bidik, bola dengan
bayangan, gradasi, garis tepi, pita untuk bola strip, dan nomor di bulatan putih.
Meja diperbesar 320×180 → 360×210 dan bantalan ikut batas felt (dulu lubang
menggantung di tepi kanvas).

Bukti visual: `contoh-biliar-meja.png` (render canvas sungguhan), `contoh-biliar.html`.

**Uji:** `uji-arcade.js` SEMUA LULUS · `uji-dom-arcade.js` SEMUA LULUS ·
`uji-wallpaper-airich.js` SEMUA LULUS · `audit-menu.js`, `audit-semua.js` LULUS.

## 2026-12-10 (lanjutan 2) — Wallpaper LIVE untuk kartu menu · game biliar & monopoli

Dua permintaan owner: *"kenapa pake svg kan saya bilang pake wallpaper live/video
singkat"* dan *"Tambahkan game biliard dan monopoli"*.

### 1. Wallpaper kartu: benar-benar bergerak (bukan SVG diam)
SVG tetap ada, tapi sekarang hanya **jaring pengaman terakhir**. Urutan media:

| # | Sumber | Hasil |
|---|---|---|
| 1 | `AIRICH_WALLPAPER_URL` | video/gif pilihan owner (kartu ±13 KB) |
| 2 | URL mp4 publik dari sumber (Pexels/Pixabay) | `<video autoplay loop muted>` |
| 3 | bot punya `PUBLIC_URL` | video ditayangkan sendiri: `tmp/media/wallpaper.mp4` → `/media/wallpaper.mp4` (rute baru di `web/server.js`, mendukung Range) |
| 4 | **WebP beranimasi yang ditanam** | video singkat diputar berulang sebagai `<img>` — ±44–70 KB, tidak kena masalah autoplay |
| 5 | `AIRICH_WALLPAPER_EMBED=on` | MP4 ditanam (dipaksa) |
| 6 | gambar aset | JPEG kecil |
| 7 | SVG | hanya kalau semua di atas tidak ada |

Jadi bawaannya: **Wallpaper 3,5 detik berputar** (WebP animasi) — dan kalau
`PUBLIC_URL`/`AIRICH_WALLPAPER_URL` diisi, jadi video asli. Kartu tetap 13–96 KB.

### 2. `.biliar` — meja biliar sungguhan
Versi lama hanya menebak "sudut 1-5 & tenaga 1-5" (bot mengundi). Sekarang:
meja 320×180 dengan 6 lubang, bola putih + 2 bola padat (kamu) + 2 strip (bot)
+ bola 8, fisika **gesekan, pantulan bantalan, tumbukan elastis**, bidik dengan
mengetuk meja, kekuatan lewat penggeser, bot membidik lubang terdekat dengan
sedikit meleset. Bola 8 harus masuk terakhir; bola putih masuk = foul.

### 3. `.monopoli` — papan 20 kotak
12 jalan + 2 stasiun + START/PENJARA/PARKIR/PAJAK/2 KESEMPATAN. Uang awal
1.200; lewat START +150; sewa **30% harga** (×3 kalau satu pemilik punya ≥2
kotak segrup); PENJARA = 1 giliran; PAJAK −75; uang minus = bangkrut;
**batas 80 giliran** dengan pemenang = uang terbanyak.
Angka ini dipilih dari simulasi: dengan sewa 10% (versi pertama saya) **0 dari
300** pertandingan pernah selesai — tidak ada yang bangkrut. Setelah dinaikkan
ke 30% + batas giliran, **300/300 selesai**.

Nama lama yang bentrok dilepas: `biliar` tebak-sudut → `biliarlama` (pensiun).
Game Center sekarang **8 game baru**: uno, catur, ular, ludo, tetris, dino,
biliar, monopoli.

**Uji:** `uji-arcade.js` 34/34 (termasuk 900 langkah fisika biliar tanpa bola
keluar meja, dan 300 simulasi monopoli) · `uji-dom-arcade.js` 25/25 (DOM tiruan:
bidik+tembak biliar, 60 giliran monopoli, bot membeli properti) ·
`uji-wallpaper-airich.js` 25/25 · semua `audit-*.js` LULUS.

### "Masih kosong" — ternyata SVG-nya RUSAK (bukan soal WhatsApp)
Laporan lanjutan owner: *"masih kosong"*. Kali ini bukan dugaan — halamannya
benar-benar divalidasi: SVG wallpaper diambil dari HTML lalu **dirasterisasi**
(`sharp`). Hasilnya:

```
gagal: Input buffer has corrupt header: glib: XML parse error:
Couldn't find end of Start Tag path line 30
```

Penyebabnya sepele tapi fatal: atribut `transform` setiap kelopak sakura
disisipkan dengan `.replace('>', ...)`, sehingga tag jadi
`<path .../ transform="...">` — tanda `/` nyangkut di depan atribut. XML tidak
sah, jadi **peramban tidak menggambar apa pun** dan area wallpaper tampil kosong.
(Catatan jujur: dua putaran sebelumnya saya menyalahkan perender WhatsApp;
yang salah ternyata berkas saya sendiri.)

Perbaikan:
1. Atribut `transform` + `style="animation-delay"` ditulis langsung di template,
   jadi SVG sah. Sekarang terverifikasi bisa diparse dan menghasilkan **7.068
   warna unik** saat dirasterisasi (artinya benar-benar bergambar).
2. Latarnya dibuat lebih hidup: langit ungu-biru bergradasi, bulan besar
   bercahaya, 8 bintang, awan tipis, aurora bergerak, bintang jatuh, dua lapis
   gunung, dan 9 kelopak sakura jatuh dengan jeda berbeda.
3. Uji baru di `uji-wallpaper-airich.js`: (a) SVG harus sah, (b) hasil
   rasterisasi tidak boleh satu warna, (c) skrip kartu dijalankan di DOM tiruan
   untuk memastikan jam benar-benar terbentuk `HH:MM:SS` dan runtime terisi.

Pratinjau hasil rasterisasi SVG-nya ada di `contoh-wallpaper-kartu.png`.

**Uji:** `uji-wallpaper-airich.js` **24/24** LULUS · `audit-menu.js`,
`audit-duplikat.js`, `audit-semua.js` LULUS.

### "Kok kosong" — akar kedua: media data-URI di kartu
Setelah video diaktifkan, owner melaporkan area wallpaper **kosong**. Penyebabnya
disimpulkan dari perilaku perender WhatsApp:

* `<video>`/`<img>` berisi **base64 raksasa** (171–361 KB) sering tidak dirender;
* elemen `<video>` yang gagal decode **tetap menutupi** lapisan latar → yang
  terlihat kotak hitam/kosong, bukan wallpaper.

Perbaikannya (bukan tambal):
1. **Lapisan wallpaper SVG inline** — selalu ada di SETIAP kartu: langit malam
   bergradasi, bulan bercahaya, bintang berkelip, aurora bergerak, gunung, dan
   kelopak sakura jatuh (animasi CSS). SVG ikut dokumen → tidak butuh jaringan,
   tidak butuh base64, tidak bisa "gagal dimuat".
2. **Media jadi bonus, bukan tulang punggung.** Urutannya: `AIRICH_WALLPAPER_URL`
   (diisi owner) → URL publik dari sumber (Pexels mp4 / nekos.best gif) → gambar
   aset kecil → SVG. Video data-URI hanya kalau `AIRICH_WALLPAPER_EMBED=on`.
3. **Penjaga media (watchdog)** di halaman: kalau video/gambar tidak siap dalam
   2,5–4 detik (`readyState`/`naturalWidth`), elemennya **disembunyikan** supaya
   lapisan SVG yang tampil. Area wallpaper tidak pernah kosong.
4. Urutan lapisan dibuat tegas: SVG (0) → aurora CSS (1) → media (2) →
   kilau/partikel/tirai (3).
5. Kartu sekarang **±11–84 KB** (dulu 361 KB) karena media diambil dari URL,
   bukan ditanam base64.

Env baru: `AIRICH_WALLPAPER_URL=https://...` (wallpaper pilihan sendiri),
`AIRICH_WALLPAPER_EMBED=on` (paksa tanam video ke dalam kartu).

**Uji:** `uji-wallpaper-airich.js` 18/18 LULUS — termasuk "tanpa media: tidak ada
data-URI", prioritas URL, watchdog, urutan lapisan, `.menu` ujung-ke-ujung
11 KB dengan SVG.

### Akar masalah "kok nggak ada wallpaper live" — `bolehWallpaper` TIDAK DIEKSPOR
Waktu menelusuri keluhan *"kenapa foto bukan video"*, ketemu penyebab yang lebih
dalam: `lib/airich.js` punya `bolehWallpaper()` dan `tandaiWallpaper()`, tapi
keduanya **tidak ada di `module.exports`**. `commands/menu.js` memanggil
`libAirich.bolehWallpaper(m.chat)` → `TypeError` → ditelan `catch` → `wpMenu`
selalu `null` → kartu menu **tidak pernah** mendapat wallpaper, sejak jalur ini
dipasang. Itu sebabnya yang muncul hanya foto aset/latar CSS.

Yang diperbaiki:
1. Kedua fungsi diekspor; pemanggilnya sekarang **menulis peringatan** kalau
   gagal (tidak lagi hilang tanpa jejak).
2. `audit-menu.js` menambah butir uji: `bolehWallpaper` & `tandaiWallpaper`
   harus berupa fungsi — supaya bug ini tidak kembali diam-diam.
3. **Video jadi bawaan** (`AIRICH_WALLPAPER_VIDEO=off` untuk mematikan).
   Supaya tetap ringan, video dikompres khusus: `videoRingan()` → lebar 480,
   12 fps, ±4,5 detik, tanpa suara (`-an`), `+faststart` → dari video 989 KB
   jadi ±128 KB (171 KB setelah base64). Satu bingkai ikut dipasang sebagai
   atribut `poster`, jadi kalau HP penerima belum bisa memutar video, yang
   tampil tetap wallpaper. Ukuran kartu akhir: **±155–361 KB** (masih jauh di
   bawah batas media WhatsApp).

**Uji:** `uji-wallpaper-airich.js` 15/15 — termasuk `.menu` ujung-ke-ujung
sekarang benar-benar memuat `data:video/mp4` (bukan foto).

### Perbaikan lanjutan — "kok nggak ada wallpaper live di kartunya?"
Dilaporkan owner setelah mencoba. Dua sebab nyata, dua-duanya diperbaiki:

1. **`lib/menu-dash.js` tidak pernah menyiapkan gambar cadangan.** Dulu hanya
   `wpMenu.mp4` yang ditanam, dan kalau videonya lebih besar dari batas
   (`wp-kosong`), kartunya **kosong tanpa wallpaper sama sekali**. Sekarang ada
   `siapkanMedia()` berurutan: video kecil → satu bingkai dari video → gambar
   dari `assets/wallpaper` atau `assets/banners-anime` (dikecilkan dulu) →
   terakhir lapisan animasi CSS. Jadi wallpaper SELALU ada, termasuk di server
   tanpa ffmpeg/internet.
2. **`<video>` data-URI belum tentu diputar WhatsApp.** Karena itu bawaannya
   sekarang: **satu bingkai wallpaper + gerakan CSS** (ken-burns, kilau,
   partikel, aurora) — ringan (kartu ±55 KB, dulu bisa 220 KB) dan pasti
   tampil. Mau video asli? set `AIRICH_WALLPAPER_VIDEO=on`.
Lapisan `.wp-live` (aurora CSS) juga selalu dipasang **di bawah** media, dan
gambar/video diberi `onerror` — kalau media gagal dimuat di HP penerima, latar
animasi tetap terlihat, kartu tidak pernah kosong.

**Uji:** `/tmp/uji-wallpaper-airich.js` 12/12 (bawaan bingkai, `=on` → video,
video kebesaran → bingkai, tanpa video → aset, tanpa ffmpeg → aset, tanpa media
→ CSS, `.menu` ujung-ke-ujung 55 KB) · `audit-menu.js` LULUS.

**Uji:** `/tmp/uji-menu-dash.js` 13/13 · `/tmp/uji-arcade.js` 33/33 (termasuk
400 simulasi ludo tanpa langkah ilegal) · `/tmp/uji-dom-arcade.js` 17/17 (DOM
tiruan, tanpa browser: papan jalan, bidak diketuk, blok menumpuk, kanvas
digambar) · `audit-menu.js` LULUS (diperbarui: kartu dash + jaring cadangan) ·
`audit-semua.js`: kategori game **15 perintah, 0 masalah**.

## 2026-12-10 — Wallpaper live MASUK ke dalam kartu · Catur dihidupkan lagi · PP couple orang yang sama

Tiga permintaan owner: *"Wallpaper live dimasukin dalam airich nya"*, *"kenapa
game lama dihapus kayak catur, bukannya disempurnakan dengan html mini"*, dan
*"PP couple masih aneh karena karakternya nggak sesuai dengan pasangannya"*.

### 1. Wallpaper live sekarang DI DALAM kartu (bukan pesan video terpisah)
Dulu `.menu` mengirim video wallpaper sebagai pesan sendiri di atas kartu, jadi
terasa menempel, bukan menyatu. Sekarang wallpaper diambil lebih dulu lalu
dipasang **ke dalam kartu**:

| Jalur kartu | Cara wallpaper masuk |
|---|---|
| kartu nativeFlow (header) | **HEADER VIDEO** — video diputar berulang di dalam bubble kartu (`gifPlayback`), diunggah lewat `prepareWAMessageMedia` |
| kartu rich native | **INLINE IMAGE** di dalam kartu (`imageMetadata`, diverifikasi encode→decode protobuf) — rich response hanya bisa gambar diam |
| kartu gagal terkirim | video dikirim terpisah seperti dulu (tidak pernah dobel) |

Catatan jujur: apakah HP penerima memutar video header dengan mulus tetap
tergantung versi WhatsApp-nya —  karena itu jalur cadangan tetap disiapkan.

### 2. `.catur` dihidupkan lagi — disempurnakan dengan HTML mini
Sebelumnya catur ikut dipensiunkan (papan huruf di chat, aturan salah). Owner
benar: solusinya menyempurnakan, bukan menghapus. Sekarang:

* **`.catur`** — papan **HTML mini** yang dibuka dari kartu chat. Bidak bisa
  diketuk, langkah sah ditandai, ada batal, balik papan, dan tombol game baru.
* **`.catur e2e4`** — main lewat chat; papan dikirim sebagai **gambar PNG**
  (sorotan langkah terakhir) dan bot membalas langkahnya sendiri.
* Aturan **satu sumber**: `lib/chess.js` (skak, castling, en passant, promosi,
  stalemate, materi tidak cukup). AI-nya `lib/catur-ai.js` — minimax kedalaman 2
  (≈0,3 detik/langkah), sengaja tidak terlalu kuat supaya pemain baru tidak
  dihabisi 10 langkah.
* Perintah lama `chess` tetap pensiun, dan alias `catur` dilepas darinya supaya
  tidak bentrok. Statusnya tercatat di `data/fitur-riwayat.js` (bisa ditanya
  lewat `.riwayatfitur catur`).

### 3. `.ppcouple` — sekarang dua karakter yang memang berpasangan
Sebelumnya dua gambar acak (paling awal: satu cewek + satu **neko**). Sekarang
bot membuka karya bertema `couple` di safebooru, membaca **nama kedua
karakternya**, memastikan mana gadis & mana pria lewat tag `1girl`/`1boy` pada
postingan *solo* masing-masing, lalu mengambil potret solo keduanya.

* Hasilnya pasangan yang benar-benar canon (contoh uji: Tifa & Cloud, Winry &
  Edward, Aerith & Zack) — **namanya ditulis di caption** sebagai bukti.
* Foto profil disaring: bukan sketsa/hitam-putih/komik (`monochrome`,
  `greyscale`, `sketch`, `lineart`, `4koma`, `chibi`, …), minimal 700×700,
  bukan nyaris putih/hitam, tanpa garis putih pinggir.
* Kalau safebooru tidak bisa dihubungi, cadangannya potret gadis+pria nekos.best
  yang warnanya didekatkan. Tetap **tanpa tautan** di caption.

**Uji:** `/tmp/uji-ppcouple.js` 6/6 · `/tmp/uji-wp-kartu.js` 6/6 ·
`/tmp/uji-catur.js` 10/10 · `/tmp/uji-catur-html.js` 9/9 (DOM mini, tanpa
browser) · semua `audit-*.js` LULUS (`audit-semua`: 11 perintah game, 0 masalah).

## 2026-12-10 — `.ppcouple` tidak lagi "aneh", `.wallpaper` dikurasi, tanpa tautan

Tiga permintaan owner: *"Pp couple aneh dan jgn ditunjukkan link nya dan cari lah
wallpaper yg bagus."*

### 1. `.ppcouple` — sepasang potret yang masuk akal
Sebelumnya bot memasangkan **gambar acak**; versi paling lama bahkan
`waifu` + `neko` (satu cewek + satu kucing) — itu yang terasa aneh. Sekarang:

* **satu potret cewek (`waifu`) + satu potret cowok (`husbando`)** dari nekos.best;
* bot mengambil 2 kandidat masing-masing, lalu memilih pasangan yang **warna
  rata-ratanya paling dekat** (galat RGB terkecil) supaya serasi;
* tiap gambar **dipotong persegi 640×640 dari tengah** dan dibersihkan lebih dulu:
  - `cropdetect` membuang letterbox hitam (butuh `-loop 1` — tanpa itu cropdetect
    tidak pernah mengeluarkan hasil untuk gambar diam, itulah sebab balok hitam
    dulu tetap ada),
  - pemeriksaan 24×24 piksel membuang tepi yang rata & sangat terang/gelap
    (garis putih pinggir scan),
  - potongan yang nyaris putih/hitam ditolak, jadi tidak ada kotak kosong;
* **tanpa tautan** di caption: hanya "kiri (kamu)" / "kanan (pasangan)" dan
  `📡 Sumber: nekos` (nama saja, bukan alamat).

Percobaan yang **dibuang**: membelah satu karya jadi dua (hasilnya cuma langit
atau latar), dan memasangkan dua karya wallhaven berbeda (pencariannya longgar,
yang didapat bisa satu kolase + satu potret tunggal yang tak berhubungan).

### 2. `.wallpaper` — dikurasi, bukan hasil acak pertama
* Sumber tetap wallhaven (SFW), tapi sekarang **`sorting=toplist` setahun
  terakhir** — karya yang sudah disukai banyak orang, bukan `sorting=random`.
* Saringan: **≥2560×1440**, **lanskap** (rasio 1.5–2.7), lalu diberi
  **skor** dari resolusi + jumlah dilihat + favorit; bot memilih acak dari
  **8 teratas** supaya tidak monoton tapi tetap bagus.
* Gambar diunduh & diperiksa dulu (bukan nyaris hitam/putih, tidak rusak).
  Kalau lebih dari 2 MB dikecilkan ke lebar 2560 px (kualitas 3) — contoh:
  5 MB → 793 KB, tetap tajam.
* Caption **tanpa warna hex dan tanpa tautan**: judul tema, resolusi, jumlah
  dilihat/favorit, `📡 Sumber: wallhaven`.
* Kena `429 Too Many Attempts`? Hasil pencarian disimpan **5 menit** dan
  permintaan diulang 3× dengan jeda — bot tidak langsung menyerah.

Diuji: `/tmp/uji-ppcouple.js` (6/6) dan `/tmp/uji-wallpaper.js` (7/7),
plus seluruh `audit-*.js` LULUS.

## 2026-12-10 — `.airich` dipensiunkan → `.menu`; wallpaper live sekarang VIDEO anime

Dua permintaan owner: *"Airich hapus ganti dengan .menu"* dan *"kenapa GIF,
harusnya live wallpaper anime atau video singkat"*.

### 1. `.airich` → `.menu` (kartu rich jadi tampilan menu)
- **`.menu` sekarang mengirim KARTU RICH**: judul, sapaan (nama + jumlah fitur +
  uptime), **tabel kategori bernomor** (20 kategori), tip cara memakai, dan
  tombol 3 kategori teratas + `Read more` bila teksnya panjang.
- **Kartu gambar PNG jadi cadangan**: dipakai otomatis kalau kartu rich gagal
  atau `AIRICH_NATIVE=off` (mis. di HP yang merender rich dengan aneh).
- **`.airich` dipensiunkan** — bukan dihapus diam-diam:
  * `hidden: true` → tidak muncul di `.menu`, `.menu <kategori>`, `.changelog`,
    maupun pencarian fitur;
  * kalau tetap diketik (termasuk alias `.richcard` `.kartuai` `.aicard`), bot
    **menjelaskan** bahwa kartunya sudah pindah ke `.menu`;
  * alasannya tercatat di `data/fitur-riwayat.js` (status `digabung`) sehingga
    bisa ditanyakan lewat `.tanyamenu`/`.riwayatfitur`;
  * kode lama tetap ada di riwayat git (commit `88cf34c`).
- Balasan "balas nomor kategori" tetap jalan seperti biasa.

### 2. Wallpaper live: dari GIF → VIDEO anime pendek
Sumber GIF karakter memang terasa seperti stiker reaksi, bukan wallpaper.
Sekarang bot mencari **video anime pendek** lalu merapikannya sendiri dengan
ffmpeg: **MP4, ≤720p, ≤6 detik, 24 fps, tanpa suara, loop**.

Rantai sumber (berhenti di yang pertama berhasil):
| # | Sumber | Syarat |
|---|---|---|
| 1 | `AIRICH_WALLPAPER_VIDEO` (URL/path) | — |
| 2 | folder `assets/wallpaper/*` | owner menaruh sendiri |
| 3 | **Pexels** | `PEXELS_API_KEY` (gratis) |
| 4 | Pixabay | `PIXABAY_API_KEY` (gratis) |
| 5 | GIF nekos.best | cadangan terakhir |

Env baru: `PEXELS_API_KEY`, `PIXABAY_API_KEY`, `AIRICH_WALLPAPER_CARI`
(default `anime aesthetic loop`), `AIRICH_WALLPAPER_DETIK` (6),
`AIRICH_WALLPAPER_VIDEO`, `AIRICH_WALLPAPER_JEDA` (10 menit/chat).

Catatan: Wikimedia Commons sempat dicoba sebagai sumber tanpa API key, tapi hasil
"filetype:video anime" kebanyakan rekaman cosplay/ekspo → dibuang karena tidak
relevan (bukan karena API mati).

### Bukti uji
- `.menu` end-to-end (14 butir LULUS): kartu rich terkirim · kartu gambar tidak
  dobel · tabel 20 kategori · `.airich` menjelaskan pindahnya · `.airich`
  hilang dari daftar fitur · `AIRICH_NATIVE=off` kembali ke kartu gambar ·
  `.menu game` tetap normal.
- Pipeline video (10 butir LULUS): Pexels diuji dengan server tiruan → video
  **12 detik dipotong jadi 6,00 detik**; API key salah → jatuh ke sumber lain
  (bukan mati); `AIRICH_WALLPAPER_VIDEO` & folder `assets/wallpaper` menang
  prioritas; hasil dikirim sebagai `video` + `gifPlayback`.
- `audit-menu` LULUS (bagian 1 diperbarui: menu utama = kartu rich, plus butir
  cadangan `AIRICH_NATIVE=off`) · `audit-tag-lid` LULUS · `audit-semua` 290
  perintah: RUSAK 0 / DIAM 0 / GANTUNG 0 (relayMessage kini ikut dihitung
  sebagai balasan, jadi `.menu` tidak lagi dilaporkan "DIAM") ·
  `audit-duplikat` 37/0.
- Contoh hasil: `docs/contoh-wallpaper-live.mp4` (105 KB, hasil rantai cadangan
  tanpa API key) · `docs/contoh-payload-airich.json`.

## 2026-12-10 — AIRich ASLI aktif (gaya Meta AI) — dan ternyata TIDAK perlu ganti library

Permintaan pemilik bot: *"Lakukan"* — yaitu mengganti library WhatsApp ke fork
yang punya rich response supaya kartu AIRich persis Meta AI (tabel, blok kode,
tombol **Read more**).

**Hasil penyelidikan: fork tidak dibutuhkan sama sekali.** Library resmi
`@whiskeysockets/baileys` 7.2.2 **sudah** punya protobuf-nya. Kesimpulan lama
("harus ganti ke `@mikuhost/baileys`") berasal dari payload yang salah:

| Bagian | Tipe asli | Dulu dikirim | Hasil uji |
|---|---|---|---|
| `unifiedResponse.data` | `bytes` | **JSON mentah** | `invalid encoding` ❌ |
| `unifiedResponse.data` | `bytes` | base64 / Buffer | diterima ✅ |

Dengan bentuk yang benar, encode → decode utuh **508 byte / 4 submessage**
(TEXT 2, CODE 5, TABLE 4) dan `generateWAMessageFromContent()` menerimanya.
Jadi **risiko ke seluruh bot: nol** — tidak ada dependency yang diganti.

### Yang sekarang dipakai bot
| Berkas | Isi |
|---|---|
| `lib/wa.js` (baru) | satu pintu ke library WA: `dukunganRich()` **membuktikan** dukungan dengan encode→decode sungguhan (bukan menebak nama field), `info()` untuk status |
| `lib/wa-rich.js` (baru) | pembentuk payload Meta AI: `payloadRich`, `bangunSubmessages`, `ujiPayload`, `kirimNative`, `rapikanBytes`, `teksDariRich` |
| `lib/airich.js` | tingkat `native` sekarang mengirim `botForwardedMessage > richResponseMessage` (tabel/kode/teks + `contextInfo.isForwarded`) |

`tingkat()`: **native** (sekarang) → **kartu** nativeFlow (cadangan) → **teks**
(`AIRICH=off`). Tambah `AIRICH_NATIVE=off` untuk memaksa kartu kalau di HP
tertentu kartu asli tampil aneh — isinya sama.

Gambaran payload yang benar-benar dikirim: `docs/contoh-payload-airich.json`.
Rincian teknis + daftar fork yang ternyata palsu/dicabut: `docs/AIRICH-NATIVE.md`.

### Jebakan yang ditemukan (dan ditangani)
`generateWAMessageFromContent()` mengembalikan `unifiedResponse.data` sebagai
**string base64**. protobufjs masih menerimanya, tetapi bot menormalkannya ke
`Buffer` (`rapikanBytes()`) supaya bentuk pesan selalu kanonik — dan ada uji
`proto.Message.encode()` sebelum kirim; gagal → otomatis jatuh ke kartu
nativeFlow.

### Bukti uji
- `audit-menu` bagian **11c** (13 butir baru, semua LULUS): payload valid ·
  3 jenis submessage · `data` jadi BYTES · JSON GenAI sah · contextInfo ·
  baris tabel utuh · `.airich` lewat jalur native · `AIRICH_NATIVE=off`
  kembali ke kartu · `lib/airich` tak lagi panggil library langsung ·
  `package.json` tetap resmi (tanpa fork).
- Uji langsung tambahan: 15 butir (termasuk socket tanpa `relayMessage`
  tetap mengirim teks) — LULUS.
- `audit-tag-lid` (harness-nya diperbarui membaca `richResponseMessage`) —
  semua LULUS. `audit-menu` LULUS. `audit-semua` 290 perintah: RUSAK 0 /
  DIAM 0 / GANTUNG 0. `audit-duplikat` 37/0. `audit-profil-owner` &
  `audit-visual` LULUS.
- Fork diuji banding (opsional, tidak dipakai): `kage-baileys` 26.12.86 →
  encode/decode riche berhasil, payload bot valid di atasnya
  (`WA_LIB=kage-baileys`).

### Belum bisa dibuktikan dari sini
Tampilan akhir di HP (apakah tombol "Read more" muncul persis seperti Meta AI)
hanya bisa dilihat di WhatsApp sungguhan — karena itu jaring
`AIRICH_NATIVE=off` disediakan.

## 2026-12-10 — Menu Game bertema anime + wallpaper live di menu & AIRich

Dua permintaan pemilik bot, dikerjakan sekaligus:

1. *"pake wallpaper live anime dan html mini di terapkan menu game"*
2. *"wallpaper live untuk tampilan menu airich tampilannya"*

### 1. `.htmlmini game` — menu game versi web bertema anime

| Perintah | Isi |
|---|---|
| `.htmlmini game` (alias `.htmlmini maingame` `.htmlmini arcade`, perintah `.gameweb`) | Halaman **Menu Game**: angka jumlah game aktif, kisi (grid) kartu game yang **bisa diketuk untuk menyalin perintahnya**, info arcade/UNO, dan contoh cepat |

* Datanya nyata: daftar game diambil dari daftar putih `lib/game-center.js`
  (katalog yang sama dengan `.gamecenter`) + registry kategori `game`.
  **Alat** yang kebetulan berkategori `game` (captcha, panel, mlhero, absen…)
  **tidak** dihitung sebagai game, dan game pensiun (`hidden`) tidak muncul.
* Tema `anime` di `lib/htmlmini.js` — **wallpaper live tanpa satu pun file
  gambar**: langit aurora bergerak, bintang berkelip, bulan bercahaya, kabut
  warna, dan 12 kelopak sakura jatuh (CSS keyframes), plus kartu kaca
  (`backdrop-filter`). Menghormati `prefers-reduced-motion`.
* Bonus: kalau ada internet, foto anime dari **wallhaven** (pemandangan, SFW,
  ≥1920×1080) dipasang sebagai lapisan belakang dengan zoom lambat; gagal →
  animasi CSS tetap jalan. Matikan foto: `MINI_WALLPAPER=off`.
* `commands/game.js` (`.gamecenter`) menambahkan baris + tombol **🌐 Menu Web**
  ke `.htmlmini game`.

### 2. Wallpaper live anime di `.menu` dan `.airich`

Kenyataan teknis: **kartu WhatsApp tidak bisa memuat animasi.** Jadi wallpaper
live dikirim dengan cara yang memang hidup: **GIF anime → MP4 → dikirim sebagai
video `gifPlayback` (loop, tanpa suara)** tepat **sebelum** kartu menu/AIRich.
Dari sisi pengguna: banner anime bergerak di atas kartu.

* Sumber (diuji 2026-12-10, butuh User-Agent): `nekos.best/api/v2/<kategori>`
  — dance, happy, smile, wave, wink, thumbsup, pat, laugh, nod, hug (SFW).
  Gagal satu kategori → coba berikutnya → kalau semua gagal, **diam** dan menu
  tetap terkirim.
* GIF diunduh → dikonversi sekali dengan `ffmpeg-static` → dipakai ulang
  **20 menit** (100–150 KB per banner).
* Anti-spam & hemat kuota: jeda **10 menit per chat** (`AIRICH_WALLPAPER_JEDA`),
  hanya di **menu utama** (bukan `.menu <kategori>`), `.airich status` tidak
  mengirim wallpaper.
* Env baru: `AIRICH_WALLPAPER=on|off`, `AIRICH_WALLPAPER_JEDA=10`,
  `AIRICH_WALLPAPER_API`. Saat `AUDIT_MODE=1` otomatis mati supaya audit
  tidak memanggil internet/ffmpeg.

### Bukti uji
* `docs/contoh-menu-game.html` — halaman menu game asli hasil `.htmlmini game`.
* `docs/contoh-wallpaper-live.mp4` — banner anime hasil konversi bot
  (nekos.best/dance, 142 KB).
* Uji langsung: `.menu` → urutan pesan `video(gifPlayback) → kartu PNG`;
  `.menu game` tanpa wallpaper; `.airich` wallpaper + kartu; `.airich status`
  tanpa wallpaper; `AIRICH_WALLPAPER=off` mati; sock rusak tidak melempar
  error; cache 20 menit (panggilan kedua 0 ms).
* `audit-menu` bagian **11b** (10 butir baru, semua LULUS): helper ter-ekspor ·
  mati saat audit · tidak memanggil API saat audit · dikirim sebagai
  `gifPlayback` · GIF→MP4 lewat ffmpeg · sumber nekos.best + User-Agent ·
  jeda per chat · `AIRICH_WALLPAPER=off` berfungsi · error ditelan ·
  `.menu`/`.airich` memanggil wallpaper · `.airich status` tidak.
* Audit lain: `audit-semua` 290 perintah — RUSAK 0 / DIAM 0 / GANTUNG 0
  (20 detik) · `audit-duplikat` 37/0 · `audit-tag-lid` semua LULUS.

## 2026-12-10 — HTML Mini (mini web app di dalam WhatsApp)

Permintaan pemilik bot: *"tambahkan html mini"*. Sekarang bot bisa membuat
halaman HTML kecil dari **data internalnya sendiri** lalu membukanya lewat
tombol di WhatsApp (`nativeFlow open_webview`, tampil di dalam aplikasi).

### Perintah baru: `.htmlmini` (alias `.miniapp` `.webmini` `.htmlapp`)
| Perintah | Isi halaman |
|---|---|
| `.htmlmini` | Menu: tabel 12 kategori terbesar + 10 contoh perintah + blok "cara pakai cepat" |
| `.htmlmini fitur stiker` | Hasil pencarian fitur: tabel perintah/kategori/kegunaan + contoh usage |
| `.htmlmini statistik` | Semua kategori + jumlah perintah + kunci registry |
| `.htmlmini status` | URL publik, mode aktif, jumlah halaman tersimpan, masa berlaku |

### Cara kerjanya (`lib/htmlmini.js`)
1. Halaman dibuat **self-contained**: CSS inline, tanpa `<link>`/`<script src>`
   eksternal, tanpa gambar dari internet — aman dibuka di jaringan apa pun.
2. Disimpan sebagai `tmp/mini/<token>.html` (token acak **16 hex**, TTL
   **2 jam**, maksimal 200 halaman, auto-bersih). Ditulis ke disk supaya bisa
   dilayani dua proses sekaligus.
3. Pengiriman bertingkat seperti AIRich:
   * **native** — kalau library mendukung HTML app (`sendHtmlApp`);
   * **webview** — sekarang: tombol nativeFlow `open_webview`
     (`link.in_app_webview: true`) ke `PUBLIC_URL/mini/<token>`;
   * **teks** — kalau `PUBLIC_URL` belum diisi: bot menjelaskan cara mengisinya
     (halaman tetap dibuat, token dikirim).
4. `web/server.js` sekarang melayani `GET /mini/<token>` **sebelum Basic Auth**
   (halaman ini dibuka dari WhatsApp pengguna, bukan dashboard), status 410 bila
   token kedaluwarsa/tidak dikenal, dan tidak menerima path traversal.
5. Env baru di `.env.example`: `PUBLIC_URL`, `MINI_PORT` (default 8090),
   `MINI_SERVER=on|off`, `AIRICH=on|off`.

### Bug yang ketemu saat uji
Server mini menahan event loop → `audit-semua` **menggantung 28 menit** dan
tidak pernah selesai. Diperbaiki: `server.unref()` + tidak dijalankan saat
`AUDIT_MODE=1`.

### Audit (audit-menu bagian 11 — 14 butir, semua LULUS)
`.airich` mengirim total perintah nyata · tabel kategori · HTML mini punya
viewport · tanpa sumber eksternal · escape teks user · token 16 hex · halaman
bisa disajikan · traversal ditolak · halaman kedaluwarsa tidak dilayani ·
tanpa `PUBLIC_URL` bot memberi instruksi · `.htmlmini` mengirim tombol
`open_webview` · URL menunjuk `/mini/<token>` · `in_app_webview` aktif ·
route `/mini/` publik dipasang sebelum Basic Auth.

Contoh keluaran halaman: `docs/contoh-htmlmini.html`.
Audit lain: duplikat 37/0 · `audit-semua` RUSAK 0 / DIAM 0 / GANTUNG 0 / gagal 0.

## 2026-12-10 — AIRich (kartu balasan gaya Meta AI)

Permintaan pemilik bot: *"tambahkan airich"*. AIRich adalah format pesan rich
yang dipakai asisten AI resmi WhatsApp: judul, teks, **tabel**, **blok kode**,
tip, dan saran tombol dalam satu kartu.

**Kenyataan teknis (dicek dulu, bukan diasumsikan):** library bot
`@whiskeysockets/baileys` **7.2.2** belum punya tipe protobuf rich response
(`BotForwardedMessage`/`RichResponseMessage`/`unifiedResponse`). Jadi
`lib/airich.js` dibuat **3 tingkat otomatis**:

| Tingkat | Kapan dipakai | Bentuk kiriman |
|---|---|---|
| **native** | hanya kalau library/fork mendukung rich response | `botForwardedMessage > richResponseMessage` (AIRich asli) |
| **kartu** | sekarang (default) | `interactiveMessage` nativeFlow: header bot + badan kaya + footer + tombol; tabel & kode diformat monospace |
| **teks** | kalau `relayMessage` tidak ada / `AIRICH=off` | teks biasa |

Isi kartu **sama di ketiga tingkat**, jadi tidak ada informasi yang hilang.
Kalau nanti bot dipindah ke fork ber-rich (mis. `@mikuhost/baileys`,
`arsya-baileys`, `@vanzxy/baileys`), bot **otomatis** naik ke AIRich asli
tanpa ubah kode — sudah diuji lewat `dukungNative()`.

### Perintah baru: `.airich` (alias `.richcard` `.kartuai` `.aicard`)
* `.airich` — kartu contoh berisi **data nyata**: total perintah, jumlah
  kategori, tabel 10 kategori terbesar, blok kode contoh, tip, saran tombol.
* `.airich <teks>` — teksmu dikirim sebagai kartu rich.
* `.airich status` — tingkat yang aktif (native/kartu/teks) + alasan.
* Variabel lingkungan `AIRICH=off` memaksa mode teks.

### Ikut dipakai di kesadaran menu
Jawaban **"kamu bisa apa aja"** dan **"ada berapa fitur"** sekarang dikirim
sebagai **kartu AIRich** (tabel kategori + tip + tombol `.menu`), bukan teks
panjang. Kalau kartu gagal, otomatis kembali ke teks — isi tetap sama.

### Bug yang ketemu saat menulis ini
`this.tip = []` menimpa method `tip()` di kelas AIRich → semua perintah error
"kartu.tip is not a function". Diganti `this.tips`.

Audit: `audit-tag-lid.js` bagian 6 bertambah 4 butir (kartu rich untuk jawaban
kemampuan, pemilihan tingkat sesuai dukungan library, `AIRICH=off`, dan
`.airich` mengirim tabel nyata) — semua LULUS. Audit lain: duplikat 37/0,
menu LULUS, `.audit-semua` RUSAK 0 / DIAM 0 / GANTUNG 0 / gagal 0.

## 2026-12-10 (lanjutan) — Kesadaran menu diperbaiki sampai ke akarnya

Laporan pemilik bot: *"ini bot masih belum ada kesadaran untuk tau menu
fiturnya"*. Setelah ditelusuri, ada **tiga sebab nyata** — bukan cuma soal
kalimat yang dikenali:

1. **Jalurnya kalah cepat.** Penjawab "di-tag/dibalas" (`lib/tag-balas.js`)
   dipanggil **setelah** blok **AI agent grup** dan auto-respon. Di grup yang
   menjalankan `.aiagent on`, semua pertanyaan sudah dijawab AI lebih dulu —
   AI tidak membawa katalog bot, jadi jawabannya mengarang. Itulah yang terasa
   seperti "bot tidak tahu menunya".
2. **Pengenalan kalimat terlalu sempit.** Hanya pola statistik/riwayat/kategori/
   cara-pakai. "kamu bisa apa aja?", "menu apa aja", "ada fitur qr ga?",
   "bisa bikin stiker?", "kamu siapa" tidak dikenali → jatuh ke AI.
3. **AI tidak pernah diberi daftar fitur.** Jadi walau ditanya soal menu, AI
   menjawab dari imajinasi.

### Yang dipasang sekarang

* **`lib/sadar-chat.js`** (baru) — penjawab kesadaran menu yang dipanggil
  **paling awal** di `index.js`, sebelum auto-respon dan AI agent. Sumber
  jawabannya `lib/pengetahuan.js`, jadi instan (reaksi ⚡) dan tetap jalan
  walau AI mati. Pemicu: **di-tag**, **membalas pesan bot**, **japri**, atau
  kalimat yang menyebut bot/menu/fitur/perintah. Obrolan grup biasa tidak
  diserobot, dan **mode `.selfmode` tetap dihormati** (non-owner tidak dilayani).
* **`lib/pengetahuan.js` versi 2** — jenis pertanyaan yang dikenali sekarang:
  * `identitas` — "kamu siapa", "ini bot apa"
  * `kemampuan` — "kamu bisa apa aja", "menu apa aja", "semua fitur"
  * `statistik` — "ada berapa fitur", "jumlah kategori"
  * `kategori` — "fitur islami apa aja", "menu downloader", bahkan satu kata "islami"
  * `pakai` — "cara pakai waifu", "cara bikin qr", "gimana cara bikin qr", "apa itu brat", "perintah untuk pdf"
  * `bisa` — "bisa bikin stiker?", "ada fitur qr ga?", "punya fitur ai ga?" → kalau tidak ada: "BELUM ADA" yang jujur
  * `riwayat` — "waifu kenapa dulu dihapus"
  * `butuhkey` — "fitur apa yang butuh API key"
  * `cari` — pencarian bebas dengan **ambang keyakinan** (skor ≥250) supaya
    obrolan biasa tidak dipaksa jadi daftar fitur
  * Penjagaan sapaan: "halo apa kabar" tidak dibalas daftar fitur.
* **`katalogRingkas()`** — ringkasan katalog nyata (jumlah perintah + kategori +
  contoh) yang sekarang **ditempel ke system prompt**:
  * AI agent grup (`lib/ai-owner.systemAgent(namaGrup, persona, bot, katalog)`)
  * AI saat membalas chat (`lib/tag-balas.js`)
  Aturannya ditulis eksplisit: jawab fitur HANYA dari katalog, kalau tidak ada
  bilang belum ada, jangan mengarang.

### Bukti uji (audit-tag-lid bagian 6 — 15 butir, semua LULUS)

"kamu bisa apa aja" (tag) · "menu apa aja" (tag) · "cara bikin qr" (balas bot) ·
"ada fitur download tiktok ga" (balas bot) · "kamu siapa" (japri) ·
"ada berapa fitur" (japri) · "fitur islami apa aja" · "waifu kenapa dihapus" ·
"bisa bikin nuklir ga?" → "BELUM ADA" · obrolan grup biasa tidak diserobot ·
jeda anti-banjir · cadangan tag-balas tetap jalan · **hook dipasang sebelum AI
agent** · AI agent membawa katalog · AI tag-balas membawa katalog.

## 2026-12-10 — Bot menjawab sendiri saat di-tag / dibalas (tanpa nunggu perintah)

Pemilik bot: *"tanya menu itu gak berguna — bot respon langsung ketika dibalas
chat bot atau ditag"*. Jadi tidak perlu lagi mengetik `.tanyamenu`: cukup
**balas pesan bot** atau **tag bot** lalu tanya biasa.

**Jalur cepat baru di `lib/tag-balas.js`** (dipanggil `index.js` tiap pesan):

| Yang diketik user | Dulu | Sekarang |
|---|---|---|
| tag/reply + "fitur islami apa aja" | nunggu AI 5–45 detik | **langsung** dari `lib/pengetahuan.js`, ikon reaksi ⚡ |
| tag/reply + "cara pakai waifu" | AI nebak-nebak | kartu perintah asli (cara pakai, alias, kategori, kerabat) |
| tag/reply + "waifu kenapa dihapus" | AI tidak tahu | riwayat aslinya dari `data/fitur-riwayat.js` |
| japri + "ada berapa fitur" | bot diam (dulu harus `.tanyamenu`) | dijawab langsung |
| tag + "halo apa kabar" | AI | tetap AI (sapaan tidak dibajak jadi daftar fitur) |
| AI sedang mati + tanya fitur | hanya salam | jawaban dari data bot tetap keluar |

Detail teknis:
* Deteksi niat lewat `pengetahuan.jelaskanInten()`: statistik, kategori,
  cara pakai, riwayat, butuh-key, dan pencarian fitur.
* Jeda balasan dipecah: **1,2 detik** untuk jawaban data bot, **4 detik** untuk
  jawaban AI — supaya tidak banjir di grup tapi tetap responsif.
* Penjagaan sapaan (`halo`, `pagi`, `ping`, `tes`, `p`) supaya tidak dicocokkan
  ke `.start` lalu dibalas daftar fitur.
* Kalau ada kandidat perintah, bot tetap mengirim **panel tombol flow**
  ("LANGSUNG COBA") berisi `.help <perintah>` — tombol flow tidak dihapus.
* `.tanyamenu` tetap ada sebagai jalur manual/cadangan.

Audit baru (bagian 6 di `audit-tag-lid.js`, memakai AI yang sengaja dimatikan):
di-tag + tanya kategori ✅, balas pesan bot + "cara pakai" ✅, japri tanya
jumlah fitur ✅, sapaan tidak dibajak ✅, riwayat fitur ✅, japri "halo" tetap
diam ✅.

## 2026-12-10 (koreksi) — Fitur dipulihkan + bot sadar menu

Pemilik bot menegur: *"yang A kenapa dihapus, itu kemarin bisa berfungsi dan
API cari lah; kalau tidak ada alternatif baru baru hapus"*. Setelah diperiksa
ulang, **sumbernya tidak mati** — bot yang salah kirim permintaan.

### ♻️ Dipulihkan (5 fitur) — penyebab asli: User-Agent

`nekos.best` membalas **403 "Your request has been blocked for using a missing
or invalid User-Agent"**. Artinya API-nya hidup, hanya menolak permintaan tanpa
identitas. `lib/tools.fetchJSON` sekarang mengirim
`user-agent: eyanvers-bot/3.0` + `accept: application/json` untuk semua panggilan.

| Fitur | Sumber baru (diuji 200) | Catatan |
|---|---|---|
| `.waifu` (+`.neko`) | `nekos.best/api/v2/waifu` | cadangan `neko`, `kitsune` |
| `.husbu` | `nekos.best/api/v2/husbando` | kirim nama artist |
| `.anime` | `nekos.best/api/v2/kitsune` | cadangan waifu/neko |
| `.ppcouple` | `nekos.best/api/v2/waifu` + `husbando` | dua potret dipilih yang warnanya paling dekat (lihat entri terbaru) |
| `.wallpaper` | `wallhaven.cc/api/v1/search` | endpoint `nekos.best/wallpaper` memang **404** (tidak ada), jadi wallhaven yang dipakai: SFW, kini **toplist ≥2560×1440** dan tanpa tautan di caption |

Wajah baru: `.wallpaper anime girl` (kata kunci bebas). Caption sekarang memuat
resolusi + jumlah dilihat/favorit + **nama** sumber (tanpa tautan, tanpa kode warna). `api.waifu.pics` tetap **tidak** dipakai karena
domainnya benar-benar mati.

### 🧠 Bot sekarang SADAR menu fiturnya

* **`lib/pengetahuan.js`** — mesin "tahu diri": daftar seluruh perintah tampil,
  pencarian berbobot (nama → alias → deskripsi → kategori + kamus sinonim
  "stiker→sticker/brat/attp", "download→tiktok/ig/yt", dst), kartu penjelasan,
  statistik per kategori, dan pembaca pertanyaan bebas.
* **`.tanyamenu` dirombak** (alias `.tanyatfitur`, `.tanyabot`): sekarang
  **menjawab dari data bot sendiri lebih dulu**, AI hanya dipakai kalau data bot
  tidak menemukan apa pun. Contoh yang dijawab tanpa AI:
  * `.tanyamenu ada berapa fitur` → total + rincian per kategori
  * `.tanyamenu cara pakai waifu` → deskripsi, cara pakai, alias, kerabat
  * `.tanyamenu fitur islami apa aja` → daftar isi kategori
  * `.tanyamenu mau bikin stiker` → `.s` (alias `sticker`) + alternatif
  * `.tanyamenu waifu kenapa dihapus` → riwayat + alasan teknisnya
* **`.riwayatfitur [nama]`** (alias `.statusfitur`, `.kenapadihapus`,
  `.catatanfitur`) — 12 catatan perubahan di `data/fitur-riwayat.js`:
  apa yang dipulihkan/diperbaiki/diganti/ditolak beserta alasannya.

### 🐞 Dua bug yang ikut ketemu dan sudah diperbaiki

1. **9 kuis Populer 3 tidak muncul di menu.** Semua perintah berkategori `game`
   yang tidak ada di whitelist `lib/game-center.js` otomatis dipensiunkan
   (`hidden`), jadi `.tebaknegara`…`.mathquiz` hanya balas "game dipensiunkan".
   Kesembilannya sudah didaftarkan → sekarang tampil dan jalan.
2. **`.kucing`/`.anjing`** balas objek mentah, bukan gambar (sudah dikirim lewat
   `sock.sendMessage`).

Registry: **4.097 kunci / 1.829 perintah tampil**. Audit: duplikat 37/0,
menu LULUS, ide2 134/0, freshness lulus, `.audit-semua` RUSAK 0 · DIAM 0 ·
GANTUNG 0 · pesan gagal 0.

## 2026-12-10 — Buang fitur mati + 22 fitur ala bot populer (Populer 3)

**A. Fitur yang DIBUANG** — sumber API-nya mati dan tidak ada pengganti gratis,
jadi perintahnya cuma bisa membalas "semua sumber tidak bisa dihubungi":

| Perintah dibuang | Sumber lama | Bukti mati |
|---|---|---|
| `.waifu` (+alias `.neko`) | nekos.best + api.waifu.pics | nekos.best 403 (Cloudflare), waifu.pics tidak merespons |
| `.anime` | api.waifu.pics/sfw/waifu | sama, waifu.pics mati |
| `.husbu` | waifu.pics + nekos.best | keduanya mati → tidak pernah kirim gambar |
| `.ppcouple` | api.waifu.pics/sfw/waifu | mati, tanpa cadangan |
| `.wallpaper` | nekos.best/api/v2/wallpaper | 403 Cloudflare |

* Yang **tetap ada** karena sumbernya masih hidup dan diuji ulang:
  `.animeinfo`, `.manga` (Kitsu), `.manhwa`, `.mangasearch` (AniList/jikan cadangan),
  `.kucing` (cataas), `.anjing` (dog.ceo), `.posisiiss` (wheretheiss.at).
* **Bug diperbaiki:** `.kucing` & `.anjing` dulu membalas `[object Object]`
  karena mengirim objek media ke `m.reply`. Sekarang dikirim lewat
  `sock.sendMessage({ image })` → gambar benar-benar terkirim.

**B. 22 perintah baru — `commands/populer3.js`** (semua jalan tanpa API,
datanya ditulis di berkas, jadi tidak mungkin mati atau kena limit):

* **Kuis (9):** `.tebaknegara` (30 ibu kota), `.tebakhewan` (20), `.tebakprofesi` (15),
  `.tebakmakanan` (16 masakan Nusantara), `.tebakemoji` (15), `.tebakfilm` (19),
  `.tebakbuah` (10), `.kataacak` (18 kata + petunjuk), `.mathquiz` (soal dihitung sungguhan).
  Semua memakai mesin sesi `lib/games.js` lewat `startCustomQuiz()` → jawaban
  diketik langsung di chat, dinilai `checkAnswer()`, dapat hadiah 💰, dan
  `.nyerah`/`.stopgame` tetap berfungsi.
* **Islami (5):** `.sholatsunnah` (13 sholat: rakaat, waktu, catatan),
  `.niatpuasa` (7 jenis: Arab + Latin + arti), `.dzikirpagi` (12 wirid),
  `.dzikirpetang` (9 wirid), `.wudhu` (6 rukun + 9 sunnah).
* **Primbon (1):** `.haribaik <acara> <tanggal>` — hitung weton & neptu
  (acuan 1 Jan 1900 = Senin Pahing), lalu watak petungan Jawa + catatan
  bahwa ini tradisi, bukan ramalan pasti.
* **Cek seru (6):** `.cekhoki` `.cekpintar` `.cekmiskin` `.cekbucin` `.cekwibawa`
  `.ceklevel` — skor dari hash nama (nama sama → skor sama), dinyatakan terus terang
  sebagai seru-seruan.
* **Tools (1):** `.cekphising <url>` — analisis 11 pola phising (HTTPS, IP langsung,
  subdomain bertingkat, pemendek tautan, typosquatting merek, punycode, ekstensi
  .apk/.exe, TLD gratis, kata pancingan OTP/login/hadiah) → skor risiko 0–100.
  Offline, tanpa API, tanpa mengirim URL kamu ke pihak ketiga.

**C. Audit ikut dibereskan** (bukan fitur baru, tapi menghilangkan alarm palsu):

* `audit-semua.js` sekarang mengosongkan sesi game tiap perintah diuji — dulu
  sisa sesi `.tebaknegara` membuat `.uno` menjawab "masih ada sesi" dan dicatat
  sebagai masalah padahal bukan.
* Deteksi "pesan gagal" tidak lagi memakai kata `gagal` polos (teks aturan UNO
  yang berbunyi "gagal tangkis = ambil semua" dulu dianggap kegagalan), tapi
  frasa nyata: "gagal mengambil/memuat/menghubungi/...", "layanan tidak", "rate limit".

Registry: **4.077 kunci**, **1.817 perintah tampil**, +22 perintah + 27 alias,
**0 bentrok** nama/alias. Hasil audit: `audit-duplikat` 37 lulus/0,
`audit-menu` LULUS, `audit-freshness` lulus, `audit-ide2` 134/0,
`audit-semua` RUSAK 0 / DIAM 0 / GANTUNG 1 (`quotiv`, AI lambat — bawaan lama).


## Gelombang 7 — menu kembali ke tampilan awal: kartu + TOMBOL FLOW

Permintaan pemilik bot: *"jangan pakai gaya Zireku, balikin kayak awal
tampilan menu"*, lanjut *"mana tombol flow, ini berbeda jauh"*.

Yang dikembalikan:
- `commands/menu.js`, `commands/kustomisasi.js`, `lib/database.js`,
  `audit-menu.js` **persis** seperti sebelum gelombang 5 (commit `fe86680`):
  kartu menu (gambar) + caption pendek + **panel tombol flow nativeFlow**
  (`BUKA MENU`, `SALURAN`, tombol kategori) — bukan teks telanjang.
- **Tanpa poll**: jalur gaya Zireku tidak pernah dijalankan lagi.
- **Tanpa banner tambahan**: banner triptych/anime yang sempat dipasang
  dihapus, tidak ada lagi `bannerList` di jalur menu.
- `settings.menuStyle` yang masih bernilai `'zireku'` (sisa migrasi gelombang 5)
  **dibersihkan otomatis** jadi `'bot'` saat `.menu` dipanggil, dan nilai gaya
  di luar daftar sah diabaikan.
- `lib/menu-zireku.js`, `audit-menu-zireku.js`, `tools/pratinjau-menu.js`,
  folder `preview/` dihapus dari repo.
- `.setmenu` tetap ada untuk memilih gaya lain (`bot` / `kartu` / `live` / `teks`);
  gaya `teks` sekarang memakai `buildMenuTeksLengkap` (40 perintah per halaman).

Bukti: `audit-menu.js` **semua cek lulus** (kartu + panel BUKA MENU + SALURAN +
18 kategori beremoji), `HANYA=menu node audit-semua.js` 0 rusak/0 diam/0 gantung,
`audit-ide2` 134 lulus.

## Gelombang 6 — 66 fitur baru dari ide sendiri (waktu, uang, gizi, hitung, desain, grup, teknis)

- **66 perintah baru** di `commands/ide2.js`, semuanya dirancang sendiri — bukan
  salinan nama dari bot lain, dan **tanpa API luar** (tidak bisa mati karena kuota situs lain).
- Kelompok fitur:
  - **Waktu & produktif (11)**: `.deadline` `.selisihhari` `.pekanini` `.agendaku`
    `.tidur` `.catatanku` `.rencanaku` `.rotasi` `.juara` `.jurnal` `.syukur` —
    agenda/catatan/rencana/jurnal benar-benar tersimpan per pengguna.
  - **Uang (12)**: `.hutang` `.inflasi` `.anggaran` `.kembalian` `.ppn` `.denda`
    `.targetdana` `.bagihasil` `.uangjajan` `.dompetku` `.cicilanku` `.belanjaku`.
  - **Kesehatan (9)**: `.protein` `.lemak` `.serat` `.kafein` `.detakjantung`
    `.langkah` `.napas` `.stretching` `.ukur` (riwayat berat/badan + selisih).
  - **Hitung (10)**: `.statistika` `.peluang` `.pecahan` `.fpbkpk` `.skala`
    `.luas` `.kecepatan` `.ukurandata` `.suhu` `.urutkan`.
  - **Teks & desain (8)**: `.caesar` `.palindrom` `.singkat` `.hitungspasi`
    `.gantikata` `.gradien` `.bayangan` `.kontras` (rasio kontras WCAG).
  - **Keputusan & grup (7)**: `.spin` `.tim` `.pilihacak` `.undi` `.antrian`
    `.keputusan` `.papanperingkat`.
  - **Teknis (4)**: `.resistor` (kode warna), `.tabelperiodik` (32 unsur),
    `.ipcalc` (subnet), `.lorem`.
  - **Harian (5)**: `.palet` `.motivasihari` `.targetbaca` `.daftarbelanja` `.cekemoji`.
- **Angka sekarang**: registry **3.720 kunci / 1.756 perintah unik / 1.609 tampil di menu**;
  kategori bertambah tools 32, info 14, ekonomi 13, grup 4, fun 3. Gambar menu ikut
  naik otomatis karena angkanya dibaca dari registry.
- **Audit baru `audit-ide2.js`: 134 cek, semua lulus.** Audit ini membandingkan
  hasil hitung dengan jawaban benar, jadi menemukan **3 bug nyata** yang langsung
  diperbaiki: `.resistor` membuang warna pertama (220 Ω terbaca 2,1 Ω), pemisah
  daftar nama salah (`.spin sate bakso nasi` dianggap satu opsi), dan alias
  `.sikdustidur` yang salah ketik.
- Seluruh audit lama dijalankan ulang: `audit-ide` 61, `audit-menu-zireku` 36,
  `audit-batchlain4` 98, `audit-penegakan` 16, `audit-duplikat`, `audit-menu`,
  `audit-visual`, `audit-saluran`, `audit-fitur-lain` — semuanya bersih.
- **Audit penuh `audit-semua.js` setelah registrasi: 1.609 perintah → 0 rusak,
  0 gantung, 0 diam, 0 nomor LID bocor.** Angka menu juga sudah dicek ulang:
  `.menu` menampilkan 1.609 fitur / 20 kategori.
- Dokumen rinci (tabel 66 perintah + contoh keluaran): `LAPORAN-IDE-GELOMBANG6.md`.

## 2026-12-21 — Cek lengkap, Voice Changer 191 nama, cakupan Zireku 49%

- **Perintah cek baru**: `.ceknik` `.cekplat` `.cekhp` `.cekwa` `.cekresi` `.cekcuaca` `.cekgempa` `.cekkurs` `.cekip` `.cekusia` `.cekweton` `.cekzodiak` `.ceknpwp` `.cekbpjs` `.ceksim` `.cekbansos` `.cekpajak` `.cekpip` `.cekinsentif` `.stalkgithub` `.stalknpm` `.stalkroblox` `.stalktiktok` — semuanya data resmi/terbuka, bukan karangan. Lihat semuanya: `.cek`.
- **Voice Changer 191 nama**: `.abigail <teks>` … `.xavier <teks>` jadi voice note; `.daftarsuara` untuk daftar, `.suarainfo` untuk detail suara.
- **Nama katalog Zireku** yang dulu "tidak dikenal" sekarang jalan: `.allmenu` `.check` `.profile` `.pocket` `.gc` `.everyone` `.captcha` dan lainnya (19 alias).
- **Fitur grup baru**: `.admin`, `.groups`, `.accept`, `.requestlist`, `.mute`/`.unmute`, `.setnamegc`, `.kickall` (pakai konfirmasi).
- **Cek cakupan**: `.cekfitur` — 658/1336 nama katalog Zireku dikenali (49,3%), naik dari 33,9%. Rincian & alasan: `LAPORAN-ZIREKU-3.md`.

## 2026-12-10 — Riset API gratis + sambungkan ke bot

Permintaan pemilik bot: *"Cari api nya"* (lanjutan catatan bahwa ongkir asli,
resi real-time, harga emas & kripto butuh API).

Hasil riset lengkap ada di **`API-CATALOG.md`** (endpoint, kuota, cara daftar,
dan alasan API yang ditolak). Ringkasnya:

### Dipakai — GRATIS TANPA KEY (langsung jalan, sudah diuji)
| Perintah baru | Sumber |
|---|---|
| `.hargamas [gram]` | `api.goldprice.dev/v1/carat?currency=IDR` (spot per karat) + `logam-mulia-api.iamutaki.workers.dev` (ANTAM jual/buyback) |
| `.hargakripto [btc eth …]` | `api.coingecko.com/api/v3/simple/price` |
| `.wilayah [provinsi/kabupaten/kecamatan/desa]` | `wilayah.id` |
| `.kodepos` (diperbaiki) | cadangan `kodepos.vercel.app` — API lamanya butuh key jadi sering kosong |

Hasil uji nyata hari ini: 24K **Rp2.158.859/gram**, ANTAM jual Rp2.385.000 /
buyback Rp2.150.000, BTC **Rp921.520.894** ($49.982, +0,98%), `.kodepos
pekanbaru` → 20 hasil (28126 Jadirejo, Sukajadi).

### Dipakai kalau key diisi (gratis, daftar sendiri)
| Perintah | Butuh | Kuota gratis |
|---|---|---|
| `.ongkirasli <asal> <tujuan> <gram>` | `RAJAONGKIR_KEY` | 100 hit/hari (JNE/POS/TIKI) |
| `.cekresi <resi>` (status langsung) | `BINDERBYTE_API_KEY` | berbayar ±Rp15/cek |
| alternatif ongkir 14 kurir | `AGENWEBSITE_API_KEY` | 150 req/hari |
| kode pos + hari libur + UMP + kurs BI | `API_INDONESIA_KEY` | 3.000 kredit awal |

Kalau key kosong, bot **tidak error**: `.ongkirasli` menjelaskan cara daftar
dan mengarahkan ke `.ongkir` (hitung berat terchargeable + estimasi per kg),
`.cekresi` tetap memberi tebakan kurir + tautan pelacakan resmi.

Bukti: 6 perintah API dijalankan langsung → 0 gagal, 0 teks kotor.
Audit: duplikat 37 lulus (1.806 perintah, hunter bersih), menu lulus,
freshness 34, ide2 134, audit-semua **0 rusak / 0 diam**.
Registry: **4.035 kunci / 1.806 perintah tampil**.

## 2026-12-10 — Cek duplikat ulang + 17 fitur dari bot terkenal

Permintaan pemilik bot: *"cek lagi menu fitur yg saya miliki ada duplikat, trs
tambahkan lagi menu fitur dari internet yg bot terkenal"*.

### 1. Hasil cek duplikat
Hunter `audit-duplikat.js` bagian 7 memindai **1.802 perintah tampil** → **0
kembar fungsi**, canary tetap tertangkap (audit 37 lulus / 0 gagal).

Tapi pengecekan nama & alias ke registry menemukan **5 rancangan fitur baru yang
ternyata sudah ada** di bot ini. Semuanya **dibuang**, bukan dipaksa masuk:

| Rancangan | Ternyata sudah ada |
|---|---|
| `target` (target dana) | `nabung` — "Target tabungan + progres" |
| `habit` (kebiasaan harian) | `habit` — "Habit Tracker" |
| `agenda` | `agendaku` — agenda + hitung mundur |
| `belanja` (belanja + harga) | `daftarbelanja` |
| `sertifikat` | `piagam` |
| `anggaran` (nama) | `anggaran` (50/30/20) → milik sendiri diganti `anggaranku` |

### 2. Yang dipasang: 17 fitur khas bot populer yang belum ada

Referensi daftar fitur bot publik (GitHub): Erzambayu/WA-BOT (islami + finance),
7Sensei/bot-wa-chateverything (islami lengkap), craxid/crxbot (450+ perintah),
Fikarroyal & fznsteanly (reminder/ongkir/resi), macinn/prayer-reminder-wa-bot
(jadwal sholat & imsakiyah).

| Perintah | Fungsi |
|---|---|
| `tasbih` / `dzikir` | tasbih digital ber-target (33/99), total tersimpan |
| `puasasunnah` | jadwal puasa Senin–Kamis + Ayyamul Bidh 14 hari ke depan |
| `hijrikonversi` | konversi Masehi ↔ Hijriah dua arah (Umm al-Qura, ±1 hari) |
| `imsakiyah` / `sahur` | jam imsak–berbuka dari aladhan + hitung mundur waktu berikutnya |
| `jadwalkuliah` | CRUD jadwal kuliah mingguan (tambah/hari ini/besok/minggu/hapus) |
| `brief` | ringkasan pagi: jadwal hari ini + tugas grup + saldo dompet |
| `dompetdigital` | saldo OVO/Dana/Gopay/bank + total |
| `anggaranku` | anggaran per kategori, catat pemakaian, sisa |
| `hashtag` | 20 hashtag siap tempel dari kata kunci |
| `tulisanbesar` | teks jadi tulisan blok ASCII |
| `pbb` | hitung PBB dari NJOP (NJOPTKP 10 jt, NJKP 20/40%, tarif 0,5%) |
| `tagihanair` / `pdam` | tagihan air: m³ × tarif + abonemen + admin |
| `batubata` | kebutuhan bata ringan/merah + semen + pasir per m² |
| `tesmbti` | tes MBTI 12 soal interaktif → tipe + julukan |
| `ongkir` | berat terchargeable (volume/6000) + estimasi + tautan cek tarif resmi |
| `kodearea` | kode area telepon Indonesia, cari dua arah |
| `kodebank` | kode bank transfer (BCA 014, BRI 002, BSI 451, …), dua arah |

Bukti uji: 17 perintah dijalankan dengan contoh nyata → **0 gagal, 0 teks kotor**;
`tesmbti` diuji sampai 12 jawaban (hasil ENTP), `jadwalkuliah` diuji simpan →
tampil. Audit: duplikat 37 lulus, menu lulus, freshness 34 lulus, ide2 134 lulus,
audit-semua 0 rusak / 0 diam. Registry: **4.025 kunci / 1.802 perintah tampil**.

## 2026-12-10 — Menu Plus DIHAPUS, ganti 96 fitur unik + hunter duplikat

Pemilik bot: *"masih duplikat itu mah… audit hunter duplikat"*, lalu memilih
**buang total Menu Plus** dan minta fitur yang **unik, boleh cari referensi di
internet, sebanyak mungkin**.

### 1. Yang dibuang
`commands/menuplus.js` (17 perintah `menu*`) **dihapus seluruhnya**. Alasannya:
isinya tetap "bicara tentang katalog menu" — peta, statistik, peringkat,
daftar owner/grup/media, jelajah huruf, kuis, undian, progres. Semua itu
mengulang fungsi `.menu`, `.menulist`, `.cari`, `.fiturkategori`, `.help`,
`.duplikat`, dan `.menu1–.menu20`. Bagian 5 di `audit-menu.js` ikut dibuang
supaya tidak ada audit khusus untuk fitur yang sudah tidak ada.

### 2. Yang dipasang: 96 fitur baru, 4 modul

| Modul | Isi | Contoh |
|---|---|---|
| `commands/hitung3.js` (37) | zakat & ibadah, keuangan usaha, kebugaran, kebun sawit/karet, ikan & ternak | `zakatpenghasilan`, `cicilantabel`-pengganti, `bepunit`, `ongkirvolume`, `sphsawit`, `pupuksawit`, `produksitbs`, `pakanlele`, `benihjagung`, `latihan1rm`, `pace` |
| `commands/lokal.js` (14) | satuan tanah Melayu, jarak kota (haversine + 49 koordinat), arah kiblat, jam dunia, weton/neptu, pantun & pepatah Melayu, listrik PLN, BBM | `tanah 100 tumbak`, `jaukkota pekanbaru medan`, `kiblat pekanbaru`, `weton 1998-05-17`, `pantunmelayu`, `listriktoken`, `biayabbm` |
| `commands/dokumen.js` (25) | pembuat teks siap pakai: kwitansi/nota/invoice, surat izin/kuasa/jual/SKU, CV, lamaran, resign, berita acara, undangan, ucapan, caption jualan, bio, slogan, checklist, SOP | `notajual 2x15000`, `suratizin sakit 2`, `undanganwalimah`, `ucapanultah Budi` |
| `commands/alatgrup.js` (20) | pembagi tim, jadwal turnamen round-robin, rotasi piket, kas grup, bagi untung modal, rekap absen, hitung mundur, usia kehamilan (Naegele), umur tanaman, tarif ojek, kebutuhan cat & keramik | `bagitim 2 budi,ani`, `jadwalturnamen …`, `kehamilan 2026-03-10`, `dobelukur 60 2` |

Aturan yang dipegang:
* **Tidak ada satu pun** perintah berjenis "daftar/ringkasan/peta menu".
* Semua hitungan **offline** (tanpa API) → tidak bisa mati karena layanan luar.
* Angka dikembalikan bersama **asumsi** yang dipakai (harga emas, tarif listrik,
  dosis pupuk) sehingga pengguna tahu sumbernya.
* Nama & alias dicek dulu ke registry: **13 nama + 30 alias** yang sudah dipakai
  perintah lama DIBUANG dari modul (bukan ditabrak), jadi 0 bentrok.

### 3. Hunter duplikat yang benar-benar nyala
`audit-duplikat.js` bagian 7 sekarang membandingkan **makna**, bukan cuma nama:

* token dinormalkan pakai kamus sinonim (`bikin=buat`, `konversi=ubah`, `cek=periksa`);
* kata umum (`perintah`, `fitur`, `bot`, `untuk`…) dibuang;
* kemiripan Jaccard ≥ 0,8 **atau** deskripsi identik, dan bentuk pemakaian (jumlah
  argumen) harus sama;
* keluarga sah dibebaskan otomatis: nama dasar sama (`brat`/`brat2`), nama beda
  1–2 huruf (`halah`/`hilih`), varian gaya, arah berlawanan
  (`tobinary`/`frombinary`), kategori `suara`;
* **canary**: hunter menyuntik perintah palsu `zakatgajibaru` yang menyalin
  deskripsi `zakatpenghasilan`; kalau canary lolos berarti hunter rusak → audit gagal.

Bukti: `audit-duplikat` **37 lulus / 0 gagal** (hunter memindai 1.785 perintah
tampil, 0 kembar fungsi, canary tertangkap). Registry: **3.986 kunci / 1.785
perintah tampil**.

## 2026-12-10 — AI tidak lagi basi: data live jabatan + prioritas model terbaik

Keluhan pemilik bot: *"kok model AI jadul, kutanya wakil presiden sekarang masih
Gibran, ni ketinggalan zaman — pasang prioritas model AI yg terbaik"*.

**A. Prioritas model (kualitas dulu, bukan yang paling cepat)**
- `lib/aimodels.js`: fungsi baru **`rankArena()`** — urutan model Arena diambil
  dinamis dari `GET /v1/models` lalu diperingkat: claude opus/sonnet → gpt-5 →
  gemini pro → grok → deepseek → qwen/kimi → haiku/gpt-4 → `arena-auto`,
  dengan varian mini/lite diturunkan dan model embedding/gambar/suara dibuang.
  Diuji langsung: yang terpilih `claude-opus-5-6`, `claude-opus-5-5`,
  `claude-opus-5`, `kimi-k3p1-pro`.
- `lib/ai.js`: `arenaChat()` memakai daftar itu (`modelArenaTerbaik()`),
  `ARENA_MODEL` dari env tetap didahulukan, cache 1 jam.
- `rankGemini()` diubah: **flash terbaru dulu** (gemini-3.8-flash), lalu pro,
  lalu flash-lite di urutan terakhir — sebelumnya lite yang diutamakan.
  Varian `customtools` dibuang.
- **Bug laten diperbaiki:** huruf "mini" di dalam kata "ge**mini**" membuat model
  Gemini dianggap varian kecil dan terturun ke urutan bawah.
- **Anti-menggantung:** percobaan Gemini dibatasi 8 kali dan 45 detik total;
  model yang 429 di 3 kunci dilewati 30 menit, model yang timeout 2x dilewati
  10 menit, timeout per permintaan 25 detik (dulu 40 detik × 7 kunci).

**B. Fakta jabatan live (akar jawaban "masih Gibran")**
- `lib/fakta-live.js`: fungsi baru **`faktaJabatan()`** memakai **SPARQL Wikidata**
  pada properti **P39 (position held)** untuk `Wakil Presiden RI` (Q3543445) dan
  `Presiden RI` (Q11755916) — sebelumnya hanya **P35 (kepala negara)**, sehingga
  pertanyaan wapres tidak pernah dapat data live dan dijawab dari ingatan model.
- Hasilnya menyebut **nama petahana + tanggal mulai menjabat**, dan menangani
  kasus "sudah ditetapkan tapi belum dilantik" (menyebut pengganti DAN pejabat
  yang masih menjabat).
- Perbaikan salah negara: alias `amerika/as/us` ditambahkan dan kata negara lain
  menolak jalur Indonesia (dulu "presiden amerika" dijawab presiden Indonesia).
- Prompt sistem: aturan tegas "untuk SIAPA yang menjabat, JANGAN jawab dari
  ingatan; DATA LIVE menang atas hasil pencarian web untuk nama & tanggal".

**C. Hasil uji**
- Uji nyata `chatAI("siapa wakil presiden indonesia sekarang?")` →
  **Andi Amran Sulaiman** (menjawab benar, bukan Gibran lagi).
- `audit-freshness.js` **baru: 32 cek, semua lulus** (peringkat model, batas
  waktu, QID jabatan, anti-salah-negara, aturan prompt).
- `audit-ai-arena.js`: 59 lulus, 0 gagal (audit disesuaikan karena jejak
  permintaan pertama sekarang `GET /v1/models`).
- `audit-cariweb.js`: semua lulus.

## 2026-12-10 — Gelombang 8: 80 fitur baru (hitung lokal, tanpa API luar)

Permintaan pemilik bot: *"tambahkan fitur menu, yang kamu tambahkan sangat dikit"*.

Berkas baru: **`commands/gelombang8.js`** — **80 perintah** yang semuanya murni
hitungan/data lokal (tidak bergantung API pihak ketiga, jadi tidak bisa mati):

| Kelompok | Jumlah | Contoh |
|---|---|---|
| Konversi satuan | 16 | `kgleb` `cminch` `celre` `areal` `volumeair` `knotkm` `stonekg` `jamdetik` `dosisair` `suhuudara` `cepatlari` |
| Teks | 18 | `jumlahkata` `hurufhidup` `judulrapi` `slugteks` `hapustag` `potongteks` `bandingteks` `sensor` `capslock` `hurufacak` `balikkata` `binerteks` `hexteks` `hurufunik` |
| Uang | 12 | `pajakhitung` `tiphitung` `bagirata` `hematpersen` `hargacoret` `uangmakan` `danadarurat` `bungaflat` `bungaefektif` `depresiasi` `cuanpersen` `rugipersen` |
| Angka & bangun | 20 | `pangkatfaktor` `akarpangkat` `primacek` `segitiga` `pythagoras` `lingkaran` `balok` `kubus` `tabung` `bola` `prisma` `limasmuka` `trapesium` `jajargenjang` `belahketupat` `layanglayang` `bitwise` `morseteks` |
| Waktu & pribadi | 14 | `umurku` `mingguke` `sisahari` `tanggaljawa` `zodiakku` `ramalanhari` `nasiblintang` `pantunreceh` `tebakpilihan` `kartuterbalik` `tipspagi` `gelarku` `nilairapor` `konversinilai` `skorielts` |

- **`.menubaru`** (baru): daftar 80 fitur itu per grup, dan `.menubaru <grup>`
  untuk daftar bernomor. Modul `gelombang8` sengaja ditaruh **paling depan** di
  `commands/index.js` supaya fitur baru muncul di **halaman pertama** daftar
  kategori, bukan terkubur di halaman 12.
- **Angka sekarang**: registry **3.811 kunci / 1.688 fitur tampil di menu**, 20 kategori.
  Sebelum gelombang 8: 3.724 kunci / 1.609 tampil.
- Smoketest khusus: **80 perintah × 2 mode (tanpa argumen & dengan contoh) → 0 gagal, 0 diam**.
- `audit-duplikat` 33 lulus, `audit-menus`/`audit-menu` bersih, `audit-semua`
  **0 rusak / 0 diam / 0 gantung** (catatan: 1 pesan "gagal" berasal dari `.uno`
  yang memang menolak dijalankan di luar grup — bukan dari fitur baru).

## 2026-12-11 — Gelombang 5: menu dirombak total gaya Zireku + audit 1.543 perintah

- **Menu utama sekarang bergaya Zireku** (`lib/menu-zireku.js`): gambar menu berupa
  **screenshot chat WhatsApp asli** (bubble kategori + wallpaper doodle, dirender
  engine kanvas yang sama dengan `zireku-canvas`) dan caption kotak `╭─〔 〕` berisi
  **INFO BOT** + **DAFTAR KATEGORI 01–20** dengan jumlah perintah di kanan.
- **Navigasi 3 lapis**: POLL kategori (paling tahan di WA unofficial), tombol native,
  dan **balas angka** 1–20. Dijamin **satu poll saja** (bug dua poll bertumpuk tidak
  kembali).
- **Angka menu dibaca dari registry**, bukan hardcode: `.menu` selalu menampilkan
  jumlah fitur/kategori yang benar setelah fitur ditambah.
- Gaya lama tetap tersedia: `.setmenu bot` (kartu + teks bernomor), `.setmenu kartu`,
  `.setmenu live`, `.setmenu teks`. Instalasi lama otomatis dimigrasikan sekali ke
  gaya Zireku (`menuMigrasiZireku`), pilihan owner setelahnya tidak ditimpa.
- **Audit seluruh 1.543 perintah** dijalankan (bukan sampel 290): hasilnya menemukan
  **1 bug nyata** — `.nabung` mencetak nama target kosong dan persentase tidak valid
  kalau data target lama tidak lengkap. Sudah diperbaiki (validasi bentuk data +
  pembersihan data rusak).
- **Audit diperbaiki**: balasan berupa media (`image`/`document`/`video`/`audio`)
  tidak lagi dihitung "rusak" — sebelumnya 7 perintah sehat (groups, simpcard,
  hornycard, wallq, kucing, anjing, avatar) dituduh rusak. Soket audit juga
  dilengkapi `groupFetchAllParticipating` supaya `.groups` tidak dituduh gagal.
- Audit baru: `audit-menu-zireku.js` **36/36**.
- Dokumen: bagian **GELOMBANG 5** di `LAPORAN-FITUR-BOT-LAIN.md`, pratinjau tampilan
  di `preview/menu-zireku.html` + `preview/menu-zireku-kartu.png`.

## 2026-12-11 — Gelombang 4: 54 fitur baru + 17 ide orisinal + penegakan setelan

- **37 perintah hasil panen nama bot lain** (semua benar-benar memanggil sumber nyata):
  - *Info dunia*: `.animeinfo`/`.anime`/`.animesearch` (Kitsu), `.manga` (Kitsu), `.movie`/`.film`/`.serial` (TVMaze), `.islam`
  - *Hewan & gambar*: `.kucing` (cataas → cadangan dog.ceo), `.anjing` (dog.ceo), `.avatar` (DiceBear 5 gaya)
  - *Perkakas berkas*: `.barcode` (encoder Code128B ditulis sendiri → PNG), `.kartunama` (vCard + QR), `.readqr`/`.scan` (jsQR + sharp), `.pdf` (penulis PDF 1.4 sendiri), `.pastebin` (paste.rs), `.extract` (tautan/email/nomor), `.fullpp` (foto profil HD)
  - *Owner*: `.upsw` (status WA), `.opromote`/`.odemote`/`.okick`, `.banuser`/`.bannedlist`/`.unbanuser`, `.presence`, `.webhook`, `.slowmode`
  - *Hiburan*: `.insult` `.pickup` `.shayari` `.wink` `.cry` `.blush` `.dance` `.beg` `.simp` `.fitnah` `.pikachu` `.suitduel` (duel 2 langkah, pilihan disembunyikan) `.reactions` `.idfreefire`
- **17 fitur ide sendiri** (tidak disalin dari bot mana pun): `.favorit` `.riwayat` `.tophari` `.menuide` `.cicilan` `.diskon` `.tip` `.kalori` `.air` `.hitungnilai` `.pomodoro` `.nabung` `.uang` `.laporanuangan` `.kas` `.izin` `.diagnosa`. Daftarnya bisa dibuka dengan `.menuide`.
- **Penegakan setelan baru — `lib/penegakan.js`**: `.banuser` dan `.slowmode` dulu hanya menyimpan angka/daftar tanpa ada kode yang membacanya. Sekarang `index.js` memeriksanya sebelum perintah jalan: nomor yang dibanned diabaikan total (reaksi 🚫), slow mode **menghapus pesan** yang terlalu cepat dan membalas sisa detiknya, admin grup & owner tidak terkena. Audit khusus: `audit-penegakan.js` **16/16**.
- **Anti-duplikat tetap jalan**: 2 perintah baru (`.doa`, `.konversi`) ternyata kalah lengkap dari versi yang sudah ada, jadi otomatis digabung sebagai alias — menu tetap **0 entri ganda**.
- **Angka sekarang**: registry **3.526 kunci / 1.690 perintah unik / 1.543 tampil**, 37 kelompok duplikat, 49 nama disembunyikan.
- **Cakupan pembanding naik**: Zireku **703/1.336 = 52,6%**, README bot GitHub **13,2%** (6.545 nama), folder plugin **10,9%** (10.351 nama).
- **Audit gelombang ini**: `audit-batchlain4` **98/98**, `audit-ide` **61/61**, `audit-penegakan` **16/16**, plus audit lama semua hijau (duplikat 33, menu, fitur-lain 122, lainkit 58, batchlain 86, batchlain2 57, batchlain3 31, cek-zireku 100, semua 290 perintah → 0 rusak/0 gantung/0 diam).
- Laporan lengkap: `LAPORAN-FITUR-BOT-LAIN.md` bagian **GELOMBANG 4**.

## 2026-12-10 — Anti duplikat menu + referensi diperluas (878 repo)

- **Anti duplikat menu fitur**: `lib/dedup.js` menggabungkan perintah yang fungsinya sama tapi namanya beda (37 kelompok, **49 nama** disembunyikan, contoh `.neontext` = `.neon`, `.leave` = `.leavegroup`, `.listgroup` = `.groups`). Yang disembunyikan **tetap bisa dipakai** karena dijadikan alias. Menu sekarang memajang **1.491 fitur unik** tanpa kembaran. Laporan: `.duplikat` · `.duplikat cek` · `.duplikat semua`.
- **Referensi diperluas**: 643 → **878 repo** bot WhatsApp; README tersimpan **769**, folder plugin terbaca **270 repo** (10.351 nama unik). `.cekfitur` menampilkan tiga baris pembanding (Zireku, README, folder plugin).
- **Perintah baru**: `.time` `.device` `.vcf` (ekspor kontak grup) `.pair`/`.getcode` `.save` (simpan media ke folder bot) `.wallq` (kartu kutipan) `.weekly` (hadiah mingguan) + reaksi `.kiss` `.pat` `.poke` `.cuddle` `.bite` `.wave` `.highfive` + alias `addowner` `addprem` `delprem` `slots`.
- **Perbaikan audit**: pengecekan `tebakkimia` tidak lagi bergantung pada kata dalam soal acak (sebelumnya bisa gagal acak), dan pemilihan pemenang duplikat memakai kode `run` terpanjang + nama bersih supaya fitur yang lebih lengkap yang bertahan.
- Audit: `audit-duplikat` 33/33 · `audit-batchlain3` 31/31 · `audit-batchlain` 86/86 (stabil 3×) · audit lain hijau.

## 2026-12-10 — Panen besar bot GitHub: 3.319 perintah, Zireku 52,2%

- **Pembanding diperluas**: 643 repo bot WhatsApp dipanen → 590 README + **folder plugin 208 repo** (10.056 nama perintah). Katalog tersimpan di `data/katalog-bot-lain.json` dan `data/katalog-plugin.json`; `.cekfitur` sekarang menampilkan **tiga baris pembanding**.
- **Perintah bot lain yang sekarang jalan** (nama asli dari bot lain, diuji): `.alay` `.styletext` `.tagme` `.antibadword` `.autoreply` `.shorten` `.upload` `.fetch` `.yts` `.lirik` `.githubsearch` `.viewonce` `.tahta` `.braille` `.wasted` `.runningtext` `.enphoto360` `.ttpdark` `.ship` `.kapankah` `.fact` `.simsimi` `.character` `.hlh` `.advice` `.random` `.simpcard` `.hornycard` `.slap` `.bonk` `.kill` `.crime` `.settings` `.clear` `.plugins` `.getplugin` `.contacts` `.blocklist` `.jid` `.setbotpp` `.rename` `.buylimit` `.resetlimit` `.unregister` `.addmsg` `.getmsg` `.listmsg` `.inspectlink` `.menfess` `.definisi` `.totalpesan` `.caripesan` `.setbye` `.cmdset` `.cmdlist` `.cmddel` `.del` `.tebakkimia`.
- **Kontrol owner baru**: `.banchat`/`.unbanchat`/`.listbanchat` (tutup layanan per chat), `.sudo`/`.delsudo`/`.listsudo` (delegasi akses owner), `.broadcastgroups` (siaran ke semua grup), `.resetlimit`, `.contacts`, `.blocklist`, `.setbotpp`, `.rename`, `.getplugin`. Semua **ditegakkan di `index.js`**, bukan tombol hiasan.
- **Perintah kustom grup**: `.cmdset`/`.cmdlist`/`.cmddel` — admin bisa membuat perintah sendiri (teks/gambar) yang langsung dijalankan bot.
- **Anti badword & auto-reply grup**: `.antibadword on|tambah|hapus` (pesan berisi kata terlarang otomatis dihapus) dan `.autoreply on|tambah <kata> | <balasan>`.
- **Kuis anti-mati**: `lib/kuis-online.js` kini punya bank lokal 87 soal (15 jenis) + generator hitung cepat; `.tebakkimia` ikut memakainya.
- **Pembanding angka**: cakupan katalog Zireku naik ke **697/1336 (52,2%)**; nama dari README bot GitHub **613/4569** dan dari folder plugin **962/8294** dikenali. Rincian & alasan fitur yang tidak dibuat: `LAPORAN-FITUR-BOT-LAIN.md`.

## 2026-12-10 — Arena AI jadi lapisan AI paling depan

- Bot sekarang memakai **Arena AI** (`api.arena.ai/v1`) sebagai provider pertama sebelum Gemini, Groq, dan lainnya — satu key untuk model kelas atas.
- Kalau Arena bermasalah, bot **tidak menunggu**: saldo kosong → dimatikan 6 jam, key ditolak → 24 jam, lalu jawaban tetap keluar dari provider cadangan.
- Perintah owner baru: `.cekarena` (status), `.cekarena tes` (uji sungguhan), `.cekarena reset` (hidupkan lagi setelah saldo diisi).
- Catatan: Arena AI berbayar. Selama saldo akun masih 0, bot otomatis memakai provider lain — fitur lain tidak terpengaruh.

## 2026-12-10 — Gambar kartu UNO (tangan pemain)

- Tangan pemain sekarang dikirim sebagai **gambar kartu** di DM (bukan cuma daftar teks), lengkap dengan warna & simbol aslinya.
- 231 gambar kartu: klasik 54, FLIP sisi terang 54, FLIP sisi gelap 54 (pink/teal/oranye/ungu), No Mercy 69 (+2/+4/+6/+10, wild reverse +4, roulette, buang semua, skip semua).
- Perintah baru `.uno meja` — lihat gambar 3 kartu teratas di meja (aman di grup, tanpa membuka kartu siapa pun).
- Grup tetap tidak pernah menerima gambar tangan pemain.

## 2026-12-10 — Auto-post update & statistik saluran

- **Auto-post**: owner tinggal `.autopost on`, lalu setiap `.tambahupdate` langsung terkirim ke saluran. Matikan dengan `.autopost off`.
- **Statistik saluran**: `.statistiksaluran` menampilkan pengikut terakhir, angka hari ini, kemarin, selisih harian, puncak, dan grafik 7 hari. `.statistiksaluran cek` membaca angka terbaru langsung dari WhatsApp.
- Angka pengikut dicatat otomatis tiap hari (tanpa cron) setiap kali jumlahnya dibaca, disimpan 90 hari terakhir.
- Kalau nomor bot belum jadi admin saluran, bot menjelaskan penyebabnya — catatan update tetap tersimpan.

## 2026-12-10 — Saluran resmi & info update

- Saluran resmi bot: **EYANVERS • Eyan** — https://whatsapp.com/channel/0029VbDnk99Au3aVk9sici03
- Perintah baru `.infosaluran` — kartu saluran (nama, status, jumlah pengikut, link untuk ikut).
- Perintah baru `.changelog` — info update bot langsung di chat (`.changelog semua` untuk seluruh riwayat).
- Owner: `.postupdate` mengirim catatan update ke saluran, `.tambahupdate Judul | isi` menambah catatan baru.
- Link saluran sekarang ikut tampil di menu utama (tombol **BUKA SALURAN**) dan di kartu profil owner — tidak perlu isi `.env` lagi.

## 2026-12-10 — UNO Flip! & UNO Show 'em No Mercy

- `.uno start flip` — 112 kartu dua sisi. Kartu *flip* membalik tumpukan buang, tumpukan sisa, dan semua tangan. Sisi terang: *draw one*, *wild draw 2*; sisi gelap: *draw five*, *skip semua*, *wild draw color*.
- `.uno start nomercy` — 168 kartu: +2/+4/+6/+10, *wild reverse +4*, *roulette warna*, *buang semua*, *skip semua*, kartu 7 tukar tangan, kartu 0 serahkan tangan.
- Aturan resmi dijalankan penuh: stacking nilai (kartu tarik harus ≥ nilai terakhir), **25 kartu = gugur**, dan tarik terus sampai dapat kartu yang bisa dimainkan.
- Varian bisa digabung bot: `.uno start flip bot 2`, `.uno start nomercy bot`.

## 2026-12-10 — Game Center dirombak

- 93 game lama dipensiunkan (ludo, catur, ular tangga, poker, slot, werewolf, dll). File dan riwayatnya tetap ada di arsip — tidak dihapus.
- Yang tersisa: **UNO generasi baru** + **43 game kuis/kata/logika**.
- `.gamecenter` sekarang katalog rapi + panel tombol, tanpa poll.

## 2026-12-10 — UNO aturan resmi

- UNO ditulis ulang: kartu tangan hanya dikirim ke **DM**, grup cuma dapat rekap meja.
- Main pakai **nama kartu** (`uno p merah5`, `uno p +4 biru`, `uno d`), bukan nomor indeks.
- +4 hanya sah kalau tidak punya kartu sewarna; lupa bilang UNO = ambil 2; bot 3 tingkat kesulitan.

## Lanjutan 19 — menu Zireku dikejar sampai habis (gelombang 1–3)
Sumber target: `data/katalog-zireku.json` (35 kategori · 1.336 nama). Awalnya bot
hanya mengenali 704 nama (52,7%) → **632 nama belum ada**. Yang dikerjakan:

| modul | isi | perintah |
|---|---|---|
| `commands/zireku9.js` | alat admin grup (approveall, rejectall, setwarn, nowarn, swgc, swgcall, setintro, setleft, belum-hadir, tag-belum-hadir, absen-selesai, sesuai, resetopen, resetclose, setgczone, resetgczone, resettc, norejoin, localonly, outsider, delete, invitemeta, getch, rvo, reactch, notifyrequest) + pengaturan owner (setwm, setcover, setfavicon, setwebp, setaudio, setpromosi, setstatusurl, setverify, setlang, setlanguage, settimezone, setmodel, setinstruction, setmsg, setheader, setfooter, setmetamsg, delheader, delfooter, delmetamsg, listmetamsg, resetmetamsg, setlora, setcp, setgeminikey, setgroqkey, setgithub, setvercel, setpakasir, setmidtrans, setpayment-group, set-testimonich, setproses, setmsglist, pengaturan) + repo (addrepo, delrepo, delrepository, listrepo, listrepositori, lihatrepo, updatelink, pushrepo) + file (delfile, clearfile, editfile, uploadfile2, uploadzip) + broadcast varian (bcgc, bcgcv, bcr, bcswgc, bcprem) + premium (amprem, amprem2, amverify, amverify2, viuprem, listpremgc, order-help) + info (online, det, deluser, noprefix, multiprefix, menuvoice, plugdis, plugen) | 85 |
| `commands/zireku10.js` | stalker (stalktwitter, twstalk2, pinstalk, stalktiktokrepost, ttrepost2) · downloader (applemusic, itunes, tikmp3, doump3, douwm, pixeldrain, ytlist, ytpost, play2) · game (brankas, jebolbrankas, cryptarithm, otakcerdas, kuiz, tebakurutan, memoryemoji, cekkerang, kerangcheck, pilihkotak, putar, rusiaroulette, kasino-roulette, balapkuda, defuse, jinakkanbom, lemparbom, operbom, curi) | 26 |
| `commands/zireku11.js` | studio gambar AI: ~75 perintah `to…` (foto → gaya), 8 teks→gambar (genimg, goimg, bardimg, nanobanana, flux, venice, sora, figure), 12 alias AI teks (alya, bard, kobo, koros, meta, felo, shizuku, waguri, wanglin, editor, ai-anime, ai-pixel, ai-real), reset sesi AI (5), alat lokal (hd2, hd3, hd4, hdr, toquickvideo, vid2img), penolakan tegas (nudeify, hentai-video, faceswap) | 128 |

Hasil celah: **632 → 381 nama** (251 nama katalog sekarang dikenali) = 71,5% dari 1.336.

Sumber yang benar-benar diuji 2026-12-10 dari sandbox:
fxtwitter 200 · tikwm 200 · itunes 200 · pixeldrain 200 · pollinations txt2img 200 ·
pollinations nano-banana img2img 200 · tmpfiles upload 200.
Yang memblokir (jadi penghalang sisa menu): instagram 404 halaman login,
api.jikan.moe tidak terjangkau, api.mangadex.org bot-challenge, catbox "Invalid uploader".

Catatan penting: Pollinations gratis dibatasi **1 gambar / 45 detik per jaringan**;
perintahnya mengantre & memberi tahu apa adanya. Isi `POLLINATIONS_TOKEN` di `.env`
kalau ingin tanpa jeda.

## Lanjutan 20 — gelombang 12 & 13
**`commands/zireku12.js` (73 perintah)** — sakelar owner (antipc, autobackup,
autodownload, autojoin, autoreactsw, notifier, groupmode, ohidetag, bellapc,
menuvoice), setnamestatus/-button, setcfauth, setpg, cmdstic, botpromosi,
botpromote, createpayment, doneinvoice, crm, mail, botpromote; backup nyata
(backupplan, listbackup, clearbackup, restore-backup/restoredb, resetdb, recover,
refreshgroup, delete-gc, outall, resetcover); bind/unbind, accept-join,
listbutton, listvipgc; toko user (buyguard, buygl, vemail, buyall, guard,
localrank, seticon, ngepet); game baru (tebakberita, katabenda, flashangka,
siapaya, truth-or-dare, judol, jkt, goa, jelajahgoa, dunia-fantasy, demon,
orang-hilang, kekuatan-super, kerja-polisi, pdkt, rantaian, carimoji, barbar,
pool); menu pintas (game, group, pokemongame, buttoncopy); RPG (attack,
attack-pokemon, pool, selltrash, canceljoin).

**`commands/zireku13.js` (43 perintah)** — manga & komik lewat **MangaDex API**
(`api.mangadex.org`, tanpa key; catatan: harus tanpa UA browser). Aksi: search,
latest, popular, detail (+sampul), chapters, read (kirim sampai 5 halaman nyata
via `at-home/server`, fallback data-saver), genres. Nama mengikuti katalog:
mangadex-*, komiku-*, komikcast-*, komikindo-*, komikstation-*, mangaku-*,
mangasusuku-*, jagoanmanga-*, komik6-*, mangatoon-*, cosmictoon-*, luvyaa-*.
Judul berlisensi yang halamannya tidak disediakan server dijawab apa adanya.

**Celah katalog: 632 → 268** nama (364 nama katalog kini dikenali) = 80,0% dari
1.336 nama. Uji: `uji-rixx` 11/11, uji Zireku 9–10 69/69, uji 12 30/31,
uji 13 7/8 (satu uji chapter berlisensi = perilaku benar), `tools/cek-menu-lengkap`
2.185 perintah tampil, 22/22 kategori, 0 yatim.

## Lanjutan 21 — Zireku ditutup: alternatif dipakai, sisanya dibuang
- `commands/zireku14.js`: AniList GraphQL menggantikan otakudesu/anichin/sokuja/
  nekopoi/animecube/winbu (31 menu: cari, detail, episode, tautan streaming resmi,
  jadwal, genre, trending, ongoing, tamat). Cadangan Kitsu, cache 60 detik, coba
  ulang saat AniList membatasi. Dailymotion, bible-api, RSS CNN, t.me,
  Google Translate TTS (pengganti elevenlabs), img2video lokal, txt2imgv2.
- `commands/zireku15.js`: 150 perintah — `*skip`/`*clue` (36) memakai
  `lib/sesi-kuis.js` sehingga benar-benar melewati soal game yang aktif;
  operator server (key, provider, plugin addfitur/getfitur, ipblock/whitelist,
  PIN, lisensi generatekey/license, paket, mail, ads, fixdb/listcorrupt/fixbot,
  savemedia/sendfile, dedupbots, sql…), bot hosting (changebotnumber/owner/type,
  seturl, setads/delads, bcbot, documentation, terminate), converter (codesnap,
  jpg2png, trigger, makempls(.v2), faviconico), brat video (3 varian + varian
  email), utilitas (pinimg, pinvid, removewm, word, excel→CSV, anonymous,
  cekupdate).
- `data/katalog-zireku.json` dipangkas 77 nama yang tidak punya sumber jujur
  (dewasa/penipuan/API mati/pustaka tidak ada/panel multi-bot) — rincian di
  `data/katalog-zireku-dihapus.json`.
- Hasil akhir: **1.265/1.265 nama = 100%** (`.cekfitur`), menu **2.320 perintah**
  tampil, 23/23 kategori, 0 yatim. Uji gelombang 15: 46/47 (satu baris uji
  keliru menyebut perintah yang tidak ada).

## Lanjutan 22 — perbaikan nyata dari laporan pemilik (".addstik nggak jalan")
Akar masalahnya bukan pada penyimpanan, tapi pada **deteksi jenis pesan**:
`lib/serialize.js` mengisi `m.type` / `m.quoted.type` dengan kunci MENTAH Baileys
(`stickerMessage`, `imageMessage`, …). Perintah yang membandingkan dengan
`'sticker'` / `'image'` karena itu SELALU gagal walau pengguna sudah membalas
stiker — inilah sebab `.addstik` hanya membalas "balas stiker".

Yang diperbaiki:
1. `lib/jenis-pesan.js` (baru) — `jenisMedia`, `jenisBalasan`, `unduhMedia`,
   `cocok`. Membongkar `viewOnceMessageV2`, `ephemeralMessage`,
   `documentWithCaptionMessage`, dan menerima jenis yang sudah dinormalkan.
2. `commands/stikerku.js` — `.addstik` memakai helper itu (stiker/foto/video
   dari balasan atau pesan itu sendiri). Diuji: stiker webp asli tersimpan,
   foto dikonversi jadi webp, kirim/hapus jalan.
3. `.swgcall` (sambutan gambar), `.seticon`, `.rvo` (video sekali-lihat tidak
   lagi terkirim sebagai gambar) ikut diperbaiki.
4. `lib/gambar.js` (baru) — gambar diunduh dulu jadi Buffer sebelum dikirim
   (dipakai `zireku10` avatar Twitter, `zireku13` sampul manga, `zireku14`
   sampul anime, `animelive`). Salah satu penyebab "gambar tidak muncul" adalah
   `image: { url }` yang gagal diambil server WhatsApp.
5. `commands/spotifylive.js` ditulis ulang agar seperti referensi:
   satu kartu (sampul album + daftar bernomor) → pilih nomor → **audio 30 detik
   dengan sampul sebagai thumbnail** + keterangan singkat. Dulu kartu dikirim
   sebagai URL (sering gagal) dan audionya polos tanpa sampul.
6. Uji baru:
   - `uji-media.js` → 13 skenario media (addstik stiker/foto, stikku, kirimstik,
     hapusstik, swgcall, seticon, jpg2png, trigger, faviconico, spotifylive
     kartu + audio+thumbnail): **13/13 lulus**.
   - `tools/uji-semua-perintah.js` → menjalankan SEMUA perintah (4.550 entri,
     skenario tanpa balasan + balas stiker) dengan jaringan dimatikan untuk
     mencari perintah yang error atau diam. Hasil terakhir: 0 error nyata,
     3 "diam", 6 lambat (semua karena menunggu jaringan yang sengaja dimatikan).

## Lanjutan 23 — Spotify Live pakai AIRich + data Spotify (2026-12-26)

Keluhan pemilik: *"Spotify Live itu dipakai AIRich gitu loh, berarti nggak sesuai."*

Akar masalah: kartunya masih **teks + satu gambar** (`{ image, caption }`). Referensi
mengirim **AIRich** — kartu kaya (`botForwardedMessage > richResponseMessage >
unifiedResponse`, jatuh ke `interactiveMessage` nativeFlow bila library belum
mendukung). Sudah ada `lib/airich.js` di repo, tapi `.spotifylive` tidak memakainya.

Perbaikan:
- `lib/spotify.js` (baru): sumber data **Spotify**, tiga jalur — Web API dengan
  `SPOTIFY_ID`/`SPOTIFY_SECRET`, token anonim web player, dan halaman
  `open.spotify.com/embed/track/<id>` yang **selalu jalan tanpa key** (memberi
  judul, artis, sampul `image-cdn-*.spotifycdn.com`, dan potongan 30 detik milik
  Spotify `p.scdn.co/mp3-preview/...`).
- `commands/spotifylive.js`: kartu dikirim lewat `AIRich` — sampul sebagai header
  media di dalam kartu, daftar lagu bernomor di badan kartu, tombol nomor
  (`quick_reply`) di nativeFlow, kaki kartu "Potongan 30 detik". Bila perangkat
  tidak mendukung kartu rich, otomatis jatuh ke teks + gambar (isi sama).
- Audio: prioritas preview Spotify, `mimetype audio/mpeg`, sampul jadi
  `jpegThumbnail`.
- Dukungan baru: `.spotifylive <tautan Spotify>` → satu lagu, data & audio Spotify
  tanpa API key.
- `.env.example`: tambah `SPOTIFY_ID` / `SPOTIFY_SECRET` (opsional, untuk
  pencarian kata kunci resmi Spotify).
- `tools/spotify-cek.js`: memeriksa jalur Spotify mana yang hidup di server.
- `uji-spotify.js`: 5/5 lulus (judul Spotify, artis, audio Spotify 352 KB,
  thumbnail 16 KB).

Uji ulang setelah perubahan: `uji-media.js` 13/13, `uji-rixx.js` 11/11.

## Lanjutan 24 — stikreact: panduan + batas protokol (2026-12-26)

Pemilik bertanya: *"fitur stiker reaction gimana, panduan atau memang nggak bisa?"*

Jawaban jujur: **reaksi WhatsApp hanya menerima emoji** (`reactionMessage.text`),
jadi "stiker jadi reaksi" memang **tidak bisa** dilakukan bot mana pun. Yang bisa:

- `.stikreact <nomor>` → stiker dikirim sebagai balasan + reaksi 🔥
- `.stikreact <nomor> <emoji>` → reaksi emoji pilihan ditempel ke **pesan yang
  dibalas** (bukan ke pesan perintah), lalu stikernya dikirim

Perbaikan yang dibuat:
- `commands/stikerku.js`: `stikreact` sekarang menerima emoji pilihan, menempelkan
  reaksi ke `m.quoted.id` bila ada balasan, dan memberi panduan lengkap saat pack
  kosong atau nomor salah (dulu cuma "Nomor 1–N").
- `.stikku` menampilkan baris `Reaksi: .stikreact <nomor> [emoji]`.
- `uji-media.js`: skenario baru `stikreact` → **14/14 lulus** (reaksi 😭 terpasang,
  stiker terkirim). `uji-rixx.js` tetap 11/11.

## Lanjutan 25 — Spotify Web API mengikuti panduan resmi (2026-12-26)

Acuan: panduan Spotify untuk app tier **Personal** + spec
`open-api-schema-personal.yaml`.

Yang dibuang (tidak sesuai panduan):
- Pengikisan halaman `open.spotify.com/embed/...` untuk mengambil audio.
- Pencarian lewat API pihak ketiga (`api.siputzx.my.id`, sekarang 503).
- Audio 30 detik dari iTunes untuk `.spotifylive`.

Yang dipakai sekarang (`lib/spotify.js`):
- `GET /search?q=&type=track&market=ID&limit=1..10` dan `GET /tracks/{id}` —
  hanya endpoint yang ada di spec Personal. Tidak ada endpoint karangan.
- Client Credentials untuk data publik; `SPOTIFY_ID` + `SPOTIFY_SECRET` dibaca
  dari `.env` (placeholder sudah dibuat di `.env.example`), tidak pernah dari
  chat dan tidak pernah dikirim ke klien.
- 401 → token baru sekali lalu ulang sekali. 403 → pesan menyebut pemilik app
  bukan Premium / user di luar allowlist / scope. 429 → `reason` diperiksa:
  `QUOTA_EXCEEDED` menghentikan endpoint itu TANPA ulang otomatis, alasan lain
  menunggu `Retry-After` maksimal 2×. 400/404/5xx → pesan jelas.
- Cache: pencarian 5 menit, lagu 30 menit, maksimal 120 entri (hanya untuk
  menampilkan hasil; tidak untuk melatih model apa pun).
- Atribusi **Powered by Spotify** + tautan `open.spotify.com/track/…` di kartu.

Tier berpengaruh nyata: spec Personal **tidak punya `preview_url`**, jadi audio
30 detik memang tidak tersedia di tier itu → kartu menampilkan sampul, judul,
artis, dan tombol **Buka di Spotify** (`cta_url`). Tier Business punya
`preview_url`, jadi audio dikirim di chat. Setel `SPOTIFY_TIER=personal|business`.

Berkas baru/berubah: `lib/spotify.js` (tulis ulang), `lib/airich.js`
(tambah `aksiUrl` → tombol `cta_url`), `commands/spotifylive.js` (tulis ulang),
`commands/downloader.js` (`.spotify` ikut klien baru), `lib/tools.js`
(`spotifySearch` → Spotify API), `tools/spotify-cek.js`, `tools/stub-spotify.js`,
`uji-spotify.js`, `SPOTIFY-SETUP.md`.

Uji: `uji-spotify.js` **9/9** (kartu, audio tier Business 352 KB + thumb 16 KB,
tier Personal tanpa audio, 429 QUOTA_EXCEEDED berhenti 1 ms tanpa ulang, 403
menyebut Premium/allowlist, tanpa kunci → instruksi `.env`, tautan → `/tracks/{id}`),
`uji-media.js` 14/14, `uji-rixx.js` 11/11, `cek-menu-lengkap.js` 2.317 fitur.

### Lanjutan 25b — tier dikonfirmasi

Pemilik memastikan app-nya **tier Business** dan ingin audio 30 detik tetap ada.
Maka: `SPOTIFY_TIER=business` jadi bawaan di `.env`, dan bila `preview_url` sebuah
lagu kosong, bot mengambil potongan 30 detik dari katalog pengganti dengan catatan
jujur di keterangan ("Spotify tidak menyediakan preview untuk lagu ini").
Uji: `uji-spotify.js` 9/9, `uji-media.js` 14/14, `uji-rixx.js` 11/11.

## Lanjutan 26 — Spotify Live ala referensi (kartu + lirik) & dedup nyata

Referensi (video @rixxcode, caption "UI baru") memperlihatkan alur: buka "Cari &
Dengarkan Lagu" → cari lagu → daftar sampul → **now playing** dengan sampul besar,
judul/artis, lirik berjalan, dan tombol ⏮ ⏸ ⏭.

Yang bisa diraih tanpa mengganti library WhatsApp (keputusan pemilik: library
tidak diganti) — dan sudah dikerjakan:
- Kartu pencarian berjudul **"🎧 Cari & Dengarkan Lagu"**, sampul sebagai header,
  daftar lagu bernomor + tombol nomor.
- Saat lagu diputar: audio 30 detik + thumbnail, lalu kartu **now playing** berisi
  sampul, judul/artis/album/durasi, **8 baris lirik**, dan tombol
  **⏮ Sebelumnya / ⏭ Berikutnya / 🔁 Lagu lain** (+ Buka di Spotify).
- Lirik dari **LRCLIB** (`lib/lirik.js`, gratis tanpa API key, cache 10 menit).
- Sesi menyimpan kata kunci, jadi "🔁 Lagu lain" mengulang pencarian yang sama.

Batas jujur: tampilan di video adalah **app/mini-app di dalam chat** (ada chrome
"Carl • …" dengan tombol tutup + kolom komentar). Itu memerlukan WhatsApp App
Platform / library yang mendukung `richResponseMessage` penuh — tidak bisa dibuat
hanya dengan pesan Baileys. Yang dikirim bot sekarang adalah versi terdekat:
kartu kaya (AIRich) + audio + lirik + tombol kendali.

## Lanjutan 28 — ganti library ke fork terbaru + Meta AI lengkap

- `package.json`: `@whiskeysockets/baileys` sekarang **alias npm ke kage-baileys
  26.12.86** (kode tidak diubah sama sekali, banner fork dimatikan via
  `KAGE_SILENT=1`). Node minimal 20.
- `lib/wa.js`: tambah `dukunganReaksiStiker()` — uji encode→decode untuk melihat
  apakah `ReactionMessage` sudah menerima field stiker.
- `lib/wa-rich.js`: tambah submessage **GRID_IMAGE** (banyak gambar) dan
  **LATEX**; `lib/airich.js` dapat `.grid()` dan `.latex()`.
- `commands/spotifylive.js`: kartu pencarian sekarang **grid sampul + tabel**
  (No/Lagu/Artis/Durasi), bukan teks berbaris.
- `lib/airich.js`: lebar kolom tabel diperlebar (14 → 26–34 huruf) supaya judul
  lagu tidak terpotong "Never Gonna G…".
- Alat uji: `tools/uji-library.js` (matriks kemampuan) dan `tools/uji-airich.js`
  (8/8 lulus).
- Reaksi stiker: protobuf BELUM punya field stiker → bot belum bisa; penggantinya
  `.stikreact` (stiker sebagai balasan + reaksi emoji). Rincian di `LIBRARY.md`.

## Lanjutan 27 — bersih-bersih workspace & audit duplikat menu

- Workspace: `data/backup` (7 MB berisi 60+ snapshot db hasil uji), `tmp/*`,
  `data/stikerku`, `data/media`, `sessions` dikosongkan; `.gitignore` ditambah
  aturan `data/backup/`, `data/stikerku/`, `data/media/`, `tmp/*` supaya tidak
  menumpuk lagi. Repo turun dari 37 MB → 30 MB (isi `.git` 101 MB tetap).
- Alat baru `tools/cari-duplikat-menu.js`: mencari duplikat dengan tiga tahap —
  (1) kandidat dari nama/deskripsi mirip dalam kategori sama, (2) uji kelakuan
  dengan masukan dari kolom `contoh` masing-masing perintah (jaringan dimatikan),
  (3) hanya menyembunyikan yang sumber + deskripsi + kelakuan benar-benar sama.
  Hasil: **0 duplikat pasti**, 0 kembar versi, 4 kelompok "kelakuan sama tapi
  fitur berbeda" (encode/decode, morse/unmorse, promote/demote, varian tebak),
  74 perintah bersumber sama tapi hasilnya beda.
- `lib/dedup-nyata.js` + `data/duplikat-menu.json`: kalau alat itu nanti
  menemukan duplikat sungguhan, hasilnya diterapkan saat bot menyala (duplikat
  hilang dari menu, nama lamanya jadi alias) tanpa mengubah file perintah.
- Laporan lengkap: `LAPORAN-DUPLIKAT-MENU.md`.

---

## Lanjutan 29 — semua format interaktif dipakai di menu/fitur

1. `lib/wa-ui.js` (baru): `tombol/daftar/korsel/poll/kemampuan/siapkanMedia` + cadangan teks.
2. `commands/uikit.js` (baru) didaftarkan di `commands/index.js`; nama bentrok `kategori`
   dibuang, perintah kategorinya tetap di `commands/carifitur.js` (`fiturkategori` + alias `kategori`)
   yang sekarang mengirim **daftar ketuk**.
3. `commands/carifitur.js`: hasil cari selalu daftar ketuk (9 hasil + baris navigasi halaman).
4. `commands/menu.js`:
   - `.menu <kategori>` → kartu gambar dipakai sebagai header pesan **tombol**
     (📂 Kategori / 🔍 Cari fitur / 📄 Menu teks), fallback gambar+caption seperti dulu.
   - `.owner` → **cta_call** (telepon owner) + **quick_reply** (donasi) + **cta_url** (saluran),
     cadangan panel lama.
   - log `kartu rich gagal` tidak lagi mencetak `undefined`.
5. `commands/spotifylive.js` → korsel kartu lagu; `commands/stikerku.js` → korsel kartu stiker.
6. Uji baru `tools/uji-ui-fitur.js`: 12 lulus, 0 gagal.
7. Dokumen `PESAN-INTERAKTIF.md`: tabel format → menu pemakainya.

---

## Lanjutan 30 — pakai API tingkat tinggi library (akar "menu tidak berubah")

1. **Diagnosis**: `lib/wa-ui.js` versi lama merakit protobuf sendiri + `viewOnceMessage`
   + tanpa node `<biz>` → korsel tidak tampil, tombol jadi teks. Library punya API resmi
   (`nativeFlow`, `sections`, `cards`, `song`, `album`) yang mengurus semuanya.
2. `lib/wa-ui.js` **ditulis ulang** memakai API itu lewat `sock.sendMessage`, dengan
   rantai cadangan: nativeFlow → buttons → daftar → teks.
3. `commands/spotifylive.js`: hasil pencarian = **korsel** (caption kini memuat judul +
   artis); memutar lagu = **pesan `song`** (audio + sampul besar + judul + tautan).
4. `commands/menu.js`: panel BUKA MENU memakai `listMessage` resmi (bukan viewOnce),
   cadangan panel lama dipertahankan.
5. `commands/uikit.js`: contoh korsel memakai gambar nyata + perintah baru `.ujipesan`.
6. Perintah baru `commands/wa-baru.js`: `ujipesan`, `album`, `statusgrup`, `bisnis`.
7. Uji baru: `tools/periksa-ui.js`, `tools/uji-library-ui.js` (14/14) — memeriksa protobuf
   hasil library, bukan sekadar "tidak error". Uji lama disesuaikan ke bentuk baru.
8. Soal centang biru: read receipt bisa (`.ceklisbiru`), badge verifikasi profil mustahil
   dipasang library — dijelaskan di `PESAN-INTERAKTIF.md`.

---

## Lanjutan 31 — kartu UI Spotify sesuai video referensi (@rixxcode)

Sumber acuan: TikTok "UI baru 😋 #botwagame #spotify" (`@rixxcode`). Frame diambil
lewat /tikwm, lalu ditiru: kartu gelap bergaya mini app Spotify.

1. `lib/spotify-ui.js` (baru) — tiga layar digambar SVG→JPEG (sharp):
   `layarCari`, `layarPutar` (sampul besar + progres + kontrol + mini player),
   `layarLirik` (baris aktif disorot + chip waktu). Ikon vektor, latar blur sampul.
2. `.spotifylive` sekarang:
   - tanpa argumen → layar Cari
   - `<judul>` → layar Putar lagu teratas + daftar ketuk
   - `<nomor>` → layar Putar + audio (pesan `song`)
   - `lirik` → layar Lirik (baris aktif dari lirik sinkron LRCLIB)
   - `hasil` → daftar ketuk semua hasil
3. `lib/lirik.js`: parser lirik sinkron sekarang mengurai teks + waktu SEJAJAR
   (`uraiSinkron`), jadi sorotan baris tidak bergeser.
4. Uji baru `tools/uji-spotify-ui.js` (8/8) — memeriksa JPEG sah, bukan kanvas kosong,
   dan menulis contoh ke `contoh-ui/`.

---

## Lanjutan 32 — Spotify Live tidak cuma kartu: langsung berbunyi

Keluhan: ".spotifylive <judul> cuma ngirim foto". Betul, versi sebelumnya cuma
mengirim kartu (daftar ketuk di HP tertentu tidak dirender).

Perbaikan:
1. Kartu now playing dikirim **dengan caption** berisi daftar lagu bernomor
   (6 teratas) + cara memutar — jadi isi tetap terbaca walau tombol tak muncul.
2. Pesan tombol cepat: `▶️ Putar 1` / `📜 Lirik` / `📋 Semua hasil`.
3. **Auto-play**: lagu teratas langsung dikirim sebagai pesan `song` (audio 30 dtk
   + sampul) setelah hasil pencarian. Matikan dengan `SPOTIFY_AUTOPLAY=0`.
4. Balasan angka tanpa perintah: setelah `.spotifylive <judul>`, cukup balas `1`
   (atau `2`, `3`) → langsung diputar (index.js memeriksa sesi Spotify).
5. Logika putar dijadikan satu fungsi `putarLagu()` supaya tidak dobel.

---

## Lanjutan 33 — reaksi stiker: jawaban final + paket stiker

1. Dicek ulang ke proto terbaru (official 7.3.1 → `protococktail 3.1060740457.1`):
   `IReactionMessage` tetap hanya `key/text/groupingKey/senderTimestampMs` → reaksi
   berupa STIKER belum bisa dikirim library mana pun. Bukti di `LIBRARY.md`.
2. `commands/stikerku.js` + `.paketstiker` (baru): stiker simpanan dikirim sebagai
   `stickerPackMessage` (cover + metadata + emoji) → bisa ditambahkan ke keyboard
   stiker WhatsApp, bukan cuma dikirim satu-satu.
3. `tools/uji-stiker-pack.js` (5/5): memeriksa stickerPackMessage terbentuk,
   cover jadi tray icon, dan balasan menyebut jumlah stiker.

---

## Lanjutan 34 — "Spotify masih foto": audio didahulukan + alat diagnosa

Masalah: kartu dikirim lebih dulu, audio belakangan; kalau audio gagal, yang
terlihat di chat hanya foto. Perbaikan:

1. **Urutan diubah**: audio (pesan `song`) DIKIRIM PERTAMA, baru kartu UI, lalu
   tombol. Jadi yang pertama muncul adalah lagunya, bukan gambarnya.
2. Kalau audio tetap gagal → bot mengirim penjelasan + **tautan preview mentah**
   yang bisa dibuka sendiri, bukan diam saja.
3. **Stempel build** di caption kartu (`_build 981b9ff_`) → kalau caption itu
   tidak ada di HP, berarti bot belum menjalankan kode terbaru.
4. `.spotifylive cek` (baru) → menampilkan build, autoplay, tier Spotify,
   hasil cari + ketersediaan preview/cadangan, dan jejak format pesan terakhir
   (mana yang ditolak server).

## Lanjutan 35 — kartu hitam kosong diperbaiki + audio tanpa kunci API

**Keluhan:** kartu `.spotifylive` dianggap "cuma foto". Ternyata kartunya tetap
gambar, tapi **sampulnya tidak pernah tergambar**, jadi yang dikirim ke HP
adalah kotak hitam besar kosong (terlihat seperti foto hitam).

**Akar masalah:** `sharp()` TIDAK bisa membuka URL — libvips di server tidak
dibangun dengan dukungan curl. Semua pemakaian `sharp(sampul)` untuk sampul
Spotify/iTunes (URL https) gagal senyap di dalam `try/catch`, sehingga
`sampulTag` dan `latarBlur` kosong.

**Perbaikan:**
- `lib/spotify-ui.js` — fungsi baru `ambilGambar(src)`: unduh URL → Buffer
  (cache 10 menit, batas 12 dtk, User-Agent browser), dukung Buffer, data URI,
  dan path lokal. Dipakai di `latarBlur()`, sampul besar `layarPutar()`, dan
  `miniPlayer()`. Diekspor agar bisa dipakai modul lain.
- `lib/audio-cari.js` — `cariDaftar()` sekarang **iTunes lebih dulu**, lalu
  Deezer (iTunes menaruh artis asli di peringkat 1 untuk lagu Indonesia);
  `cariAudio()` ikut mengembalikan `judul`/`artis`.
- `commands/spotifylive.js` — bila Spotify tidak bisa dipakai (Client ID/Secret
  kosong, 403, kuota habis) pencarian otomatis pindah ke iTunes/Deezer dan
  caption menulis `_sumber: iTunes (tanpa kunci API) · Spotify: kuota habis_`;
  audio cadangan menyebut sumbernya (`iTunes`/`Deezer`/`Napster`).
- `commands/moba.js` — `.mabar mulai` **tidak lagi diblokir** hanya karena
  belum `.mlreg` (profil ML jadi opsional); lobi dikirim sebagai panel
  tap-able (Gabung / Lihat Tim / Tutup Lobi) dengan baris angka cadangan.
  `.mabar` tanpa argumen menampilkan lobi yang sedang aktif.

**Uji baru:** `tools/uji-audio-cari.js` — 11/11 (audio iTunes benar-benar
terunduh 992 KB, sampul 500×500 terunduh, kartu bersampul 120 KB vs 41 KB
tanpa sampul = bukti gambar masuk).

## Lanjutan 36 — kartu AIRich + foto karakter anime berbeda per kategori

**Permintaan owner:** *"Setiap kategori menu pake lah airich dan pake Poto
karakter anime harus berbeda seperti kategori nya"* (dan: jangan gambar hasil
generate).

**Yang dikerjakan:**
- `assets/karakter-kategori/` — **21 foto karakter anime asli** (1280×720),
  satu per kategori dan nyambung temanya: game pegang controller, ai android,
  sticker kuas & cat, tools kunci, ekonomi uang, rpg pedang, pokemon monster,
  islami berhijab, anime kimono, fun konfeti, owner mahkota, info buku,
  spesial bintang sihir, cek kaca pembesar, suara mikrofon, primbon bola
  kristal, dst. Sumber katalog anime (safebooru), **bukan hasil generate**;
  diambil lewat `tools/siapkan-karakter-kategori.js` (sekali jalan, lalu
  disimpan di repo → bot tidak butuh internet saat mengirim menu).
- `tools/siapkan-karakter-kategori.js` — pengunduh + penyusun 16:9. Gambar
  disusun **utuh** (contain) di atas latar versi blur, bukan dipotong
  `fit:cover` (dulu muka karakter terpotong). Ada penjaga anti-kembar: satu
  kategori tidak boleh memakai foto yang sama dengan kategori lain.
- `lib/karakter-kategori.js` — peta kategori → berkas, `ambil(cat)` mengembalikan
  Buffer (di-cache), cadangan `banners-anime/karakter.jpg`.
- `commands/menu.js` — fungsi baru `kirimKategoriAirich()`: setiap
  `.menu <kategori>` mengirim **kartu AIRich** (nativeFlow) yang header-nya
  FOTO karakter kategori itu, badan berisi daftar perintah bernomor, tabel
  ringkas, tip navigasi, 3 tombol, dan footer owner. Tingkat `kartu` dipaksa
  karena rich native tidak bisa memuat foto header. Kalau kartu gagal, jalur
  lama (kartu PNG) tetap dipakai — menu tidak pernah hilang.
  `bannerPath()` juga memakai foto karakter kategori, jadi banner/video
  kategori ikut berbeda.
- `lib/airich.js` — opsi baru `judulHeader` supaya judul header kartu bisa
  diisi nama kategori (dulu selalu "🤖 NAMA BOT").
- `commands/stikerku.js` — `paketstiker` dipindah dari kategori `media`
  (tidak ada di CATEGORY_META) ke `sticker`, jadi sekarang muncul di menu.

**Uji baru:** `tools/uji-karakter-menu.js` — 8/8: 21/21 kategori punya foto,
21 foto unik (MD5), ukuran 1280×720, dan `.menu game|ai|islami|suara` benar
mengirim `interactiveMessage` dengan `header.hasMediaAttachment` + foto kategori.

## Lanjutan 37 — REAKSI STIKER: dari "mustahil" jadi jalan

**Keluhan owner:** *"coba lah baileys library yg reaction stiker kalau g bisa
kenapa di video tiktok tu bisa"* — benar, memang bisa.

**Akar kesalahan diagnosis lama:** dicari field stiker di `ReactionMessage`
(4 field: key/text/groupingKey/senderTimestampMs) → tidak ada, lalu disimpulkan
mustahil. Padahal WhatsApp TIDAK memakai `ReactionMessage` untuk reaksi stiker.

**Jalur sebenarnya (WhatsApp beta 2.26.46.5):**
1. `stickerMessage` biasa (WebP diunggah normal), plus
2. `messageContextInfo.messageAssociation = { associationType: 11
   (STICKER_ANNOTATION), parentMessageKey: key pesan target }`, plus
3. node stanza `<meta message_association_type="sticker_annotation"/>` saat relay.

**Bukti di library terpasang (kage-baileys 26.12.86):**
`proto.MessageAssociation.AssociationType.STICKER_ANNOTATION = 11` ada, dan
`MessageContextInfo.messageAssociation` tersimpan saat encode→decode. Jadi
tanpa ganti library, tanpa fork, tanpa API resmi, tanpa kunci.

**Yang ditambahkan:**
- `lib/reaksi-stiker.js` — `kirim()` (upload stiker → bangun payload → relay +
  node `<meta>`), `siapkanPayload()`, `apakahReaksiStiker()` untuk pesan masuk.
  Kalau server menolak, perintah tidak diam: stiker dikirim sebagai pesan biasa
  yang mengutip target + alasan penolakan.
- `commands/stikerku.js` — `.reaksistiker [nama]` (alias `rsti`, `reaksistk`,
  `stikerreaction`): balas pesan target, stiker dipilih dari stiker yang kamu
  kirim sendiri / nama bawaan / acak. `.reaksistiker daftar` untuk pilihan.
- `assets/stiker-reaksi/` — 12 stiker WebP 512×512 buatan
  `tools/siapkan-stiker-reaksi.js` (dari gambar yang sudah ada di repo).
- `LIBRARY.md` — bagian reaksi stiker DIKOREKSI (kesimpulan "mustahil" dicabut).

**Uji:** `tools/uji-reaksi-stiker.js` — 15/15.

## Lanjutan 38 — paket FITUR WHATSAPP BETA (9 fitur) + kategori menu BETA

**Permintaan owner:** *"pakai buat fitur wa beta semua sampai lengkapi fitur
menu nya dan interaktif"*.

**`lib/wa-beta.js` — 8 jalur protokol, semuanya di-encode sungguhan saat uji:**
| Perintah | Tipe pesan | Catatan teknis |
|---|---|---|
| `.stikerbunyi` | `stickerMessage.audioMessage` | sound sticker: audio Opus ditempel di dalam stiker |
| `.stikerai` | `stickerMessage.isAiSticker` + `accessibilityLabel` | stiker bertanda AI |
| `.sekaliteks` | `viewOnceMessage > extendedTextMessage(viewOnce)` | teks hilang setelah dibuka |
| `.videoloop` | `videoMessage.gifPlayback` | video pendek auto-loop tanpa suara |
| `.gambarberkas` | `documentMessage` (image/jpeg) | mutu asli: byte utuh, tanpa kompresi WA |
| `.acara` | `eventMessage` | masuk kalender + `reminderOffsetSec` + lokasi |
| `.album` | `albumMessage` + media berurutan | 2–10 media satu bingkai |
| `.musik` | `musicMessage` | kartu lagu + `lyrics.lines`, pencarian otomatis |

Koreksi penting yang ditemukan saat kerja ini: **jangan** memanggil
`normalizeMessageContent()` sebelum `generateWAMessageFromContent` untuk tipe
pembungkus (`viewOnceMessage`, `albumMessage`) — pembungkusnya terbuka dan
relay gagal dengan galat `Cannot read properties of null (reading 'message')`.

**Yang TIDAK dikerjakan karena memang tidak mungkin (jujur, bukan dijanjikan):**
Zaps, tema chat 2027, panggilan layar (lapisan VoIP, bukan pesan), dan
`conditionalRevealMessage` (butuh `encPayload`/`encIv` berkunci server).
Semuanya ditulis apa adanya di dalam `.wabeta`.

**Menu & interaktif:**
- kategori baru `beta` di `CATEGORY_META` (`🧪 FITUR WA BETA`) + foto karakter
  sendiri (`assets/karakter-kategori/beta.jpg`) → `.menu beta` memakai kartu
  AIRich ber-header foto, daftar bernomor, dan 3 tombol.
- `.wabeta` mengirim kartu AIRich berisi tabel 9 fitur + tip + 3 tombol aksi.
- `.reaksistiker` (Lanjutan 37) ikut dipromosikan di daftar beta.

**Uji baru:** `tools/uji-wa-beta.js` — 11/11 (semua tipe pesan di-encode,
perintah terdaftar, `.wabeta` jalan, kategori beta punya foto). Total fitur: 2344.

## Lanjutan 39 — menu kategori BENAR-BENAR AIRich + panduan & uji mandiri beta

**Keluhan owner:** *"kok belum airich sih kategori menu tu"*, *"reaction stiker
gimana dah g jelas"*, *"stiker berbunyi suaranya tidak diputar"*, *"beta masih
cacat, tidak ada panduan jelas, hasil tidak berfungsi"*.

**1. Kategori menu sekarang AIRich ASLI (dan berfoto).**
Ternyata kartu AIRich native hanya bisa memuat gambar lewat URL http(s), bukan
Buffer. Karena repo bot publik, foto kategori diambil dari
`raw.githubusercontent.com/<repo>/main/assets/karakter-kategori/<kategori>.jpg`
(`lib/karakter-kategori.urlPublik()`, bisa ditimpa env `ASET_URL` / `REPO_ASET`).
`kirimKategoriAirich()` sekarang mencoba: **native rich (foto inline) → kartu
nativeFlow (foto header) → PNG**. Terbukti di uji: submessage
`3 (INLINE_IMAGE), 2 (TEXT), 2 (TEXT), 4 (TABLE)` dengan `islami.jpg`.
Kartu AIRich juga dipakai untuk SEMUA gaya menu (dulu hanya gaya `bot`); kalau
kartu berhasil, banner/video tidak dikirim lagi (tidak ada dua gambar).

**2. Stiker bersuara diperbaiki.**
`stickerMessage.audioMessage` kini membawa `seconds` + `waveform` (dari audio
asli) dan `ptt = false` — tanpa metadata itu sebagian HP menolak memutar.
Stiker **tidak lagi acak**: stiker yang kamu kirim → stiker yang kamu balas →
nama yang kamu tulis → `keren`. Balasan bot menyebut stiker & ukuran audio, dan
memberi peringatan kalau audionya bukan Opus.

**3. Reaksi stiker jelas.**
`.reaksistiker` tanpa target sekarang menampilkan langkah 1-2-3; balasan sukses
menyebut stiker yang dipakai; ada `.reaksistiker daftar` dan
`.reaksistiker panduan`.

**4. PANDUAN + UJI MANDIRI (jawaban "tidak ada panduan jelas / hasil tidak berfungsi").**
- `.wabeta panduan [fitur]` → langkah demi langkah tiap fitur.
- `.wabeta tes` → **benar-benar mengirim contoh tiap fitur ke chat** lalu
  melaporkan ✅ / ⚠️ butuh bahan / ❌ + alasan.
- `PANDUAN-BETA.md` → dokumen panduan lengkap (termasuk tabel fitur yang
  memang tidak mungkin).

**Uji:** `tools/uji-wa-beta.js` — 14/14 (termasuk `.wabeta panduan`,
`.wabeta tes` yang mengirim 11 pesan contoh, dan kategori beta berfoto).

## Lanjutan 40 — permukaan INTERAKTIF 2027 + pembersihan workspace

**Permintaan owner:** *"beta wa 2027 ambil fitur interaktifnya dan bersihkan
workspace"*.

**Yang diambil dari library (semua terbukti ter-encode, bukan karangan):**
| Perintah | Permukaan interaktif | Bukti uji |
|---|---|---|
| `.bar` | **chat bar** — baris aksi cepat, bisa diatur `.bar set .menu \| 🏠 Menu ; …` dan `.bar reset`, tersimpan per chat | A2UI terkirim → fallback tombol nativeFlow |
| `.korsel` | **carousel** — kartu geser, tiap kartu foto + tombol sendiri | `carouselMessage.cards` = 3 kartu berfoto |
| `.tombol` | **semua jenis tombol** — `quick_reply`, `cta_url`, `cta_call`, `cta_copy`, `send_location`, `single_select` | nama tombol dicek satu per satu |
| `.a2ui` | **A2UI / Bloks widget** (lapisan UI dalam chat generasi baru, `A2UI` + `root([...])` + `sendA2UIWidget`) | `interactiveMessage` terbentuk |
| `.interaktif` | hub + panduan | kartu tombol terkirim |

Catatan teknis: `A2UI` **wajib** dipanggil `root([...])` sebelum `build()/send()`
— kalau tidak, galat "Debes llamar a root([...]) antes de build()" (sempat
kejadian saat uji). Carousel butuh foto di setiap kartu (header media),
kalau tidak kartunya ditolak.

**Tetap tidak bisa (jujur):** Zaps, tema chat 2027 (warna bubble aplikasi),
panggilan layar — semua bukan tipe pesan, jadi di luar jangkauan bot.

**BERSIHKAN WORKSPACE**
- `tools/bersihkan.js` — pembersih sisa uji: `.sesi-uji/`, `tmp/mini/`,
  `*.log`, `*.bak`, `kartu-*.jpg`, `tmp.out`, `waproto.proto`, dan
  `image-search/` di luar repo. Ada mode `--kering` (dry run).
- Saat dijalankan: 0.1 MB sisa uji dihapus; aset bot TIDAK disentuh.
- `.gitignore` ditambah pola sisa uji supaya tidak masuk commit lagi.
- Riwayat git dirapikan dengan `git gc --prune=now`: `.git` 105 MB → **82 MB**.
- Berkas coretan di luar repo (kartu-cari.jpg, kartu-putar*.jpg, tmp.out,
  waproto.proto, image-search/) dihapus. Repo bot sekarang **120 MB**
  (tanpa `node_modules`).

**Uji:** `tools/uji-interaktif-2027.js` — 11/11.

## Lanjutan 41 — katalog 2026→2027 bisa dibuka dari chat

**`lib/fitur-wa.js`** (baru) — katalog **55 fitur** WhatsApp 2026 & 2027:
`{id, nama, tahun, bidang, status, perintah, catatan}` + `cari()`, `ringkas()`,
`ikonStatus()`. Status jujur: **siap 14 · sebagian 13 · tidak 28**
(2026 = 47 entri, 2027 = 8 entri). Diuji: `id` unik, tiap entri punya catatan
teknis, entri `siap` wajib punya perintah, entri `tidak` tidak menjanjikan
perintah.

**`commands/fiturwa.js`** (baru) — `.fiturwa` (ringkasan + 3 tombol),
`.fiturwa 2027`, `.fiturwa siap|sebagian|tidak`, `.fiturwa <kata>`,
`.fiturwa <id>` (detail + alasan teknis + alternatif).

**`commands/wa-baru.js`** (baru) — tiga fitur yang tadinya cuma "tercatat":

- `.kuitansi <judul> | <item> | <harga> | [jumlah]` → kartu rincian tagihan
  (`viewOnceMessage > interactiveMessage` + nativeFlow `review_and_pay`).
- `.htmlkartu <judul> | <isi>` → kartu rich HTML
  (`botForwardedMessage > richResponseMessage`).
- `.jadwalkan <waktu> <teks>` (+ `list`, `hapus <n>`) → penjadwal milik bot,
  antrean di db, kirim otomatis tiap 20 detik; parser `10m/2j/20:30/tanggal`.

**Bug yang ketemu & dibetulkan di putaran ini:**
- Payload library sudah dibungkus `viewOnceMessage`/`botForwardedMessage`.
  Dulu dibungkus lagi jadi `{interactiveMessage:{viewOnceMessage:…}}` →
  pesan terkirim **25 byte kosong**. Sekarang ada `rapikan()` yang mengenali
  pembungkus (`viewOnceMessage`, `viewOnceMessageV2`, `botForwardedMessage`,
  `interactiveMessage`, `messageContextInfo`, `albumMessage`) → hasil uji
  **877 byte** & **1120 byte**.
- `buildRichHtmlPayload(html, label, botJid, quoted, trusted)` — argumen
  pertama **HTML**, bukan judul. Urutan salah bikin kartu kosong.
- `body` kartu tagihan dibiarkan kosong → sekarang diisi `item ×jumlah`.

**`commands/ujipesan.js`** (baru) — `.ujipesan` mengirim **5 bentuk pesan
sekaligus** (tombol, daftar, korsel, poll, album) lalu melaporkan ✅/❌ per
bentuk. Ini menutup temuan `uji-ui-fitur`: perintah `.ujipesan` selama ini
dirujuk uji tapi **belum pernah ada** (1 cek merah). Sekalian
`tools/periksa-ui.js` diberi `waUploadToServer` pengganti — socket tiruan
sebelumnya tidak punya pengunggah media, jadi korsel selalu gagal di uji
(bukan karena fiturnya rusak).

**Uji:** `tools/uji-fiturwa.js` — **33/33 lulus**; `uji-ui-fitur` **14/14**
(dulu 13/1 karena `.ujipesan` hilang); `cek-menu-lengkap` **2351** fitur (katalog, filter, ikon,
registrasi 4 perintah, encode kuitansi & HTML, parser waktu, `rapikan`).

PANDUAN-BETA.md §11: tabel lengkap 2026 & 2027 + tabel "kenapa ⛔" dengan
alternatif yang jalan.

## Lanjutan 42 — kartu menu disamakan dengan referensi + katalog masuk menu

**`lib/menu-dash.js`** (kartu pembuka HTML):
- Ukuran teks dipindah dari `px` ke **`cqw`** (persen lebar kartu) + cadangan
  px, jadi proporsi sama di HP sempit/lebar. Nilai: judul 6.2cqw, sapaan
  4.7cqw, label 3.0cqw, nilai kotak 4.6cqw, isi baris 4.0cqw, jam 6.8cqw.
- Kepala kartu `168px` → **`58cqw`** (referensi), bintang & gradasi dirapikan.
- Empat kotak bisa diganti pemanggil (`o.kotak`) — dipakai `.fiturwa` supaya
  kartunya SATU KELUARGA dengan menu (kotak Siap/Sebagian/Tidak/Total).
- Jam: hanya ANGKA detik yang hijau (titik dua putih) — persis referensi.
- Judul panjang otomatis mengecil (`h1.sedang` / `h1.panjang`).
- Kaki kartu: baris info + `petunjuk` yang bisa diganti.
- Baris baru `katalog` (🧪) di kartu tips → katalog 2026–2027 terlihat dari menu.
- `halamanMenuSiap({ tanpaMedia: true })` → kartu gradasi bersih tanpa foto.

**`commands/menu.js`**:
- Wallpaper di kartu pembuka **mati secara bawaan** (`MENU_KARTU_WALLPAPER=on`
  untuk menyalakan). Dulu `siapkanMedia` selalu menempelkan gambar aset →
  HTML ±365 KB dan tampilan beda dari referensi.
- `katalog` diisi dari `lib/fitur-wa.ringkas()` (siap/sebagian/tidak).
- Panel 📂 BUKA MENU dapat bagian **"Katalog WhatsApp"** berisi baris
  `.fiturwa` (jalur listMessage maupun panel cadangan).
- Alias `.menu katalog` / `.menu fiturwa` / `.menu 2027` → kategori beta.
- Log palsu "[MENU] kartu rich gagal: [object Object]" dibuang (penanda `__lewati`).

**`commands/fiturwa.js`**: `.fiturwa` (tanpa argumen) mengirim kartu katalog
bergaya menu yang sama, lalu 3 tombol (siap/sebagian/tidak). Teks tetap jadi
cadangan kalau jalur kartu gagal.

**Alat baru**: `tools/pratinjau-menu.js` (menulis HTML asli payload ke
`../pratinjau/`), `tools/uji-menu-kartu.js` — **33/33 lulus**.

PANDUAN-BETA.md §12: tabel "apa yang diubah supaya persis", cara menyalakan
wallpaper lagi, dan cara membuka pratinjau.

## Lanjutan 43 — interaktif masuk menu, semua kartu kategori satu gaya, lobi mabar

**Kategori baru `interaktif` (🧩)** — `.interaktif`, `.bar`, `.korsel`,
`.tombol`, `.a2ui` pindah dari kategori `beta` ke kategori sendiri:
- `CATEGORY_META.interaktif` + `CATEGORY_ALIAS` + `BANNERS` + `EMOJI_KAT`.
- `lib/karakter-kategori.PETA.interaktif` → `assets/karakter-kategori/
  interaktif.jpg` (1280×720, dari pencarian gambar, bukan digambar).
- Alias `.menu bar|korsel|tombol|a2ui|chatbar|bloks|aksi` → kategori ini.
- Baris 🧩 di kartu pembuka (`halamanMenu({ interaktif })`) + baris ke-22 di
  panel 📂 BUKA MENU.

**Semua kartu kategori satu gaya** (`kirimKategoriKartu` di `commands/menu.js`):
kepala foto karakter kategori + judul + 4 kotak (Perintah/Halaman/Kategori/
Uptime) + kartu jam + daftar perintah bernomor (12 per halaman), dikirim lewat
`lib/htmlgame`. Cadangan: AIRich native → PNG `kartuMenuPro` → teks.
`PER_HAL_B` 22 → **12** supaya tinggi kartu wajar.

**Lobi mabar** (`lib/arena-multi.tutup` + `commands/multiplayer.js`):
- `.main`, `.masuk`, `.mp` sekarang mengirim **tombol**: 🤝 Masuk · ▶️ Gas ·
  🔒 Tutup Lobi (host/owner) atau 🚪 Mundur (pemain biasa).
- Perintah baru `.tutup` (alias `tutuplobi`, `tutupmp`, `bubarkan`) dengan
  pemeriksaan hak: host lobi atau owner bot; selain itu ditolak + lobi tetap.
- `tombolLobi()` memilih tombol sesuai status lobi (buka vs jalan).

**Uji:** `tools/uji-mabar.js` **23/23** (tombol lobi, hak tutup, owner,
kartu kategori berfoto, `.menu game` ikut gaya baru). `uji-karakter-menu`
diperbarui untuk jalur kartu dashboard → **8/8**. `cek-menu-lengkap`:
kategori **interaktif = 5**, TOTAL FITUR tetap **2351**.

PANDUAN-BETA.md §13–15.

## Lanjutan 44 — push + bersih-bersih akhir

- Tiga commit tertunda **sudah di-push** ke `main`: `f80cd46` (katalog 2026–2027
  + kuitansi/htmlkartu/jadwalkan/ujipesan), `07e1fd8` (kartu menu = referensi),
  `3f2f995` (interaktif masuk menu + kartu kategori satu gaya + Tutup Lobi).
- `tools/bersihkan.js` diperluas:
  * `data/backup/db-*.json` → **hanya 3 cadangan terbaru** disimpan
    (sebelumnya 36 berkas @400 KB = 14 MB sisa uji),
  * `data/simpanan/unggahan-*` dan `data/media/media-*` (sisa unggahan uji)
    ikut dibersihkan.
- Hasil: `data/` **15 MB → 1,9 MB**, `tmp/mini` kosong, repo bersih tanpa
  berkas nyasar. Aset bot (`assets/`, 23 foto kategori, stiker, klip) tidak
  disentuh.

## Lanjutan 45 — audit tombol: tombol menu berhenti "diam"

Keluhan: *"kok banyak bug setiap tekan tombol dalam menu, ada yang tidak
berfungsi"*. Diaudit semua: **486 id tombol** diperiksa, dari 887 kemunculan
di kode + 53 id hasil eksekusi nyata perintah UI.

**Akar masalah:** tap tombol dijalankan **sebelum** `serialize()` dengan `m`
tiruan (`isOwner:false`, `raw:null`, `sender` belum diterjemahkan dari `@lid`,
tanpa `games/tools/ai`, semua guard dilewati). Sekarang deteksi tap/poll hanya
mencatat aksi, lalu ditempelkan ke `m` asli dan masuk **satu jalur dispatch**
yang sama dengan perintah ketik.

Bug yang diperbaiki:
- konteks tap & poll tiruan → perintah error padahal kalau diketik normal;
- tombol ber-id angka (`3`) dicari sebagai perintah `.3` → mati;
- id tak dikenal → bot **diam**; sekarang dijawab "tombol kedaluwarsa" + jalan
  keluar;
- **8 tombol panel Ular Tangga mati** (`.ut roll/pow/status` padahal
  perintahnya `.utlama`);
- tap tombol dihitung sebagai jawaban **captcha salah** (bisa menendang
  member);
- prefix dianggap 1 karakter (`.slice(1)`) → perintah rusak untuk prefix
  multi-karakter;
- perintah kustom grup (`.cmdset`) berhenti di "kedaluwarsa";
- `.restart` mematikan proses audit (`AUDIT_MODE` kini dihormati di 2 tempat).

Berkas baru:
- `lib/tombol-router.js` — satu sumber aturan id→perintah (`ambilIdTombol`,
  `rute`, `tempelkanKeM`), dipakai `index.js` **dan** audit;
- `tools/audit-tombol.js` — audit semua tombol (`--json`, keluar kode 1 bila
  ada temuan);
- `tools/uji-tombol.js` — **39 cek** regresi tombol (7 bentuk id WA, semua
  varian rute, paritas pipeline, captcha, fallback, tombol kartu menu/katalog/
  panel game).

Hasil: **mati 0 · rusak 0** dari 486 id. Regresi: 16 skrip uji hijau,
`cek-menu-lengkap` TOTAL FITUR tetap **2351**.

Rincian lengkap: `AUDIT-TOMBOL.md`.

## Lanjutan 46 — poll dibuang, audit tombol putaran 2

Permintaan: *"jangan pakai poll, audit lagi bug hunter"*. Semua poll yang
dipakai sebagai PENGGANTI TOMBOL sudah dibuang:

- `lib/panel.js` — `sendInteractive()` tidak lagi punya langkah poll;
  `kirimSebagaiPoll()` + `kumpulkanOpsi()` **dihapus**. Urutannya kini:
  nativeFlow → tombol legacy → teks bernomor.
- `lib/chess.js` — `kirimTombolPoll()` & `kirimPollTujuan()` dihapus;
  kontrol memakai single_select `.cpick` → `.cmove`.
- `lib/boardgames.js` — `sendKontrolPoll()` (Ludo & Ular Tangga) dihapus;
  pion/power-up lewat single_select di `sendControls()`.
- `commands/maker.js` — poll → `kirimTombolAsli()` select (`.iqc`, `.qris`).
- `commands/menu.js` — poll kategori di menu utama & `.menulist` → panel
  nativeFlow (9 kategori + ➡️ Halaman 2).
- `index.js` — jalur `pollUpdateMessage` dihapus; hanya tap tombol.
- `lib/poll-tombol.js` — **dihapus**.
- Sisa poll hanya fitur `.poll` asli (voting grup), ditandai `poll-asli`.

Bukti rekaman: `.menulist` 10 tombol, `.maker` 10, `.qris` 5, Ludo/UT/Catur
mengirim select tombol — semuanya `poll = 0`.

Bug lain dari bug hunter putaran ini:
- **151 perintah tak pernah muncul di menu** (kategori `cek` 103 + `manga` 48);
  pelengkap kategori otomatis tak pernah jalan karena require melingkar.
  Sekarang `cek → tools`, `manga → anime` → **77 perintah** kembali terlihat.
- **`.sendvn` selalu error** (`require('../lib/tts')` tidak ada) → memakai
  `lib/voice-neural`.
- `bug-hunter.js` diberi 3 perbaikan supaya tidak berisik (alias dihitung,
  komentar dibuang, `id:` objek data tidak dianggap tombol) → **fase 1: 0**.

Alat & hasil: `tools/audit-tombol.js` (484 id: mati 0 · rusak 0 ·
pelanggaran poll 0), `tools/uji-tombol.js` **45/45**, 16 skrip uji lain hijau,
`cek-menu-lengkap` TOTAL FITUR tetap **2351**.

## Lanjutan 47 — bug hunter lanjutan: 2.505 perintah disapu

Alat baru `tools/sapuan-error.js`: **setiap** perintah dijalankan dengan
konteks pesan tiruan, lalu dicatat crash / diam / membalas.
Hasil: 2.505 perintah → **2.322 membalas, 0 diam, 0 crash** (183 "crash"
awalnya hanya timeout 900 ms; setelah diulang dengan batas 8 detik tinggal
`.wallpaper` yang memang butuh ~14 detik).

Bug nyata yang ditemukan & diperbaiki:

1. **`m.isAdmin` tidak pernah diisi** → 10+ perintah grup
   (`if (!m.isAdmin) return 'Khusus admin grup'`) **selalu menolak admin**.
2. **`m.mentionedJid` tidak pernah diisi** → 14 berkas kehilangan target tag.
3. **`m.sock` tidak pernah diisi** → perintah tak bisa kirim pesan susulan.
   → semuanya diisi lewat **`lib/konteks.js`** (dipakai jalur ketik & tombol;
   `groupMetadata` hanya diambil kalau perintahnya memang memakai `isAdmin`).
4. **Flag `admin` (31 perintah) & `botAdmin` (3) tidak pernah ditegakkan**:
   anggota biasa bisa memakai `.swgc`, `.setwarn`, `.nowarn`, `.approveall`,
   `.setintro`, `.swgcall`. Sekarang ditegakkan (`cekHakAdmin`).
5. **72 konflik alias** diselesaikan deterministik (skor: bukan `hidden`,
   utamakan `baru`, buang versi `…lama`, nama paling mirip alias) dan dicatat
   di `registry.__aliasKonflik`. Contoh: `.billiard` → `biliar` (bukan
   `biliarlama`), `.uptime` → `status`, `.fakta` → `fakta`.
6. **`bug-hunter.js` tidak lagi berisik**: alias dihitung, komentar dibuang,
   `id:` objek data tidak dianggap tombol, properti lintas-modul tidak
   dianggap hantu; tambah lapisan K (kunci `run({...})`) dan L (konflik alias).
   Hasil: **fase 1 = 0, fase 2 = 0 error + 1 info**.

Uji baru `tools/uji-konteks.js` **18/18**. Regresi: 17 skrip uji hijau,
`uji-tombol` 45/45, audit tombol 484 id (mati 0 · rusak 0 · poll 0),
`cek-menu-lengkap` TOTAL FITUR **2351**.

## Lanjutan 48 — semua game multiplayer dirombak ke satu konsep

Permintaan pemilik bot: *"Game nya disempurnakan, ikutin konsepnya, dan rombak
semua game multiplayer."* Konsep yang dipakai = konsep arena yang sudah ada
(bot jadi wasit, lobi grup, giliran, papan HTML, tombol maks 3 tanpa poll),
sekarang berlaku untuk **semua** game rame-rame.

**8 mesin** di `lib/arena/` (wasitnya `lib/arena-multi.js`):

| Game | Pemain | Aksi | Aturan yang ditegakkan |
|---|---|---|---|
| ular | 2–4 | `lempar` | tepat 100, ular/tangga, 6 lempar lagi |
| ludo | 2–4 | `lempar [bidak]` | jalur 52 kotak **offset 13/pemain**, keluar butuh 6, **3×6 hangus**, tangkap pion, kotak ★ aman, rumah harus tepat, 4 bidak menang |
| catur | 2 | `gerak e2e4` / `O-O` / `nyerah` | `lib/chess.js`: skak, skakmat, rokade, en passant, promosi, stalemate |
| uno | 2–4 | `mp kartu merah5` · `mp ambil` · `mp warna biru` · `mp uno` | aturan Mattel: wild +4 hanya bila tak punya warna, +2/skip/reverse (reverse 2 pemain = skip), **tanpa stacking**, **wajib UNO** (lupa +2), kartu tangan via **DM** |
| tictactoe | 2 | `mp pilih 5` | tiga sejajar, kotak terisi ditolak, papan penuh seri |
| suit | 2 | `mp pilih batu` | best of 3, pilihan rahasia, seri diulang |
| biliar | 2 | `mp tembak 45 8` | grup 1–3 vs 9–11, putih masuk = foul, bola 8 sebelum grup habis = kalah, fisika dihitung server |
| monopoli | 2–4 | `lempar` · `mp beli` · `mp lewat` | 20 kotak, gaji lewat START, sewa otomatis, penjara 1 giliran, kesempatan, bangkrut = keluar |

Perbaikan wasit yang baru: **batas giliran 180 detik** (lewat = dilewati
otomatis dan dicatat di riwayat), hak host tunggal (`gas`/`lagi`/`tutup`),
hadiah koin (menang +250 · lain +60 · seri +100) + catatan menang/kalah,
`mundur` saat game jalan -> game dinyatakan berhenti kalau sisa < minimum,
`lagi` untuk rematch dengan pemain yang sama.

Tidak ada poll di jalur mana pun; tombol maksimal 3 dan selalu ada jalan teks
(`mp kartu`, `mp pilih`, `mp tembak`, `mp beli`, `mp lewat`).

Yang **belum** dipindah dan alasannya ditulis jujur di `GAME-MULTIPLAYER.md`
bagian 4: werewolf/mafia/spy/family100/susunkata (sesi grup sendiri di
`lib/games.js`), mabar dino (balapan real-time), serta halaman HTML 1 pemain
biliar & monopoli yang tetap ada berdampingan.

Uji: `tools/uji-arena.js` **86/86**, `uji-mabar` 23/23, `uji-tombol` 45/45,
`uji-konteks` 18/18, 14 skrip uji lain hijau, audit tombol **485 id · mati 0 ·
rusak 0 · poll 0**, `cek-menu-lengkap` TOTAL FITUR **2354**.

## Lanjutan 49 — HTML mini premium (obsidian & champagne)

Permintaan: *"Bagusin lah html mini, masa ampas, kali dong pilih yang premium."*

Satu sistem desain baru **`lib/html-premium.js`** dipakai SEMUA halaman HTML
mini (dulu masing-masing punya CSS datar sendiri):

| Berkas | Cakupan |
|---|---|
| `lib/arcade-html.js` | 8 papan arena + ular/ludo/tetris/dino/biliar/monopoli solo |
| `lib/catur-html.js` | papan catur mini app |
| `lib/htmlmini.js` | semua halaman mini app fitur bot (polos & anime) |

Yang berubah: latar obsidian berlapis (mesh gradient + aurora 34s + grain SVG +
vignette), permukaan kaca dengan inner highlight, aksen **emas champagne**
(bukan biru generik), logo bercincin emas berputar, judul 16.5px/750, label
kecil tracking .14em, angka tabular, tombol 46px + cincin fokus, status dengan
titik berdenyut, animasi masuk berurutan yang menghormati
`prefers-reduced-motion`.

Papan: tangga emas & ular violet (ular), jalur kaca membulat (ludo), bingkai
kayu + garis emas (catur), meja berbingkai kayu + felt radial + bola berkilau
(biliar), 20 kartu kaca bernomor (monopoli), ubin kaca (tictactoe/suit/uno).

Bug lama yang ikut dibereskan:
* tema **polos** `htmlmini.js` tidak pernah memuat `salinMin` & `#salin-toast`
  (hanya tema anime) → mengetuk ubin "salin perintah" error;
* `catur-html.js` tanpa `theme-color` & `viewport-fit=cover` (status bar
  webview menutupi header);
* halaman mini tanpa `color-scheme: dark` (slider/scrollbar tampil terang).

Tetap 100% mandiri: tanpa font/script/gambar dari internet, semua inline
(grain memakai `data:image/svg+xml`).

Uji baru **`tools/uji-html-premium.js` — 34/34** untuk 20 halaman. Regresi:
`uji-arena` 86/86, `uji-mabar` 23/23, `uji-tombol` 45/45, `uji-konteks` 18/18,
13 skrip uji lain hijau, audit tombol **485 id · mati 0 · rusak 0 · poll 0**,
`cek-menu-lengkap` **TOTAL FITUR 2354**, `bug-hunter` fase 1 **0**.

Contoh render: `contoh-html/galeri.html` (semua halaman sekaligus).

---

## Lanjutan 50 — konsep game disamakan dengan aturan aslinya (koreksi pemilik bot)

**Permintaan:** *"Kok konsep game aneh, nggak sesuai game. Konsep jgn di ubah,
sesuai dengan referensi game-nya."*

Sebelumnya delapan mesin arena punya aturan karangan (papan monopoli 20 kotak,
biliar 3-vs-3, ular mulai kotak 0 dan bonus dadu 6, ludo kolom rumah 6, dsb).
Sekarang semuanya mengikuti aturan baku game aslinya. Rincian referensi per game
ada di **`KONSEP-GAME.md`** (tabel "sebelumnya salah → sekarang sesuai referensi").

### Yang ditulis ulang

| Berkas | Perubahan |
|---|---|
| `lib/arena/ludo.js` | ditulis ulang jadi **Ludo standar**: jalur 52, pintu masuk tiap 13, kolom rumah **5** (rumah = langkah 56), **8 kotak aman** (4 pintu + 4 bintang), bonus lemparan dari **dadu 6 / memakan bidak / sampai rumah**, 3×6 → 6 ketiga hangus, **tidak boleh mendarat di bidak sendiri** (kecuali kotak rumah), langkah masuk rumah harus tepat. Ekspor baru: `bisaJalan`, `pilihBidak`, `absolut`, `JALUR/KOLOM/SELESAI/BIDAK/AMAN/OFFSET/NAMA_WARNA` |
| `lib/arena/biliar.js` | ditulis ulang jadi **8-ball BCA**: 15 bola objek + putih, rack resmi (8 di tengah), **break** sah = ada bola masuk atau ≥4 bola menyentuh bantalan, **meja terbuka**, grup ditentukan saat bola sah pertama masuk, **foul** (putih masuk / tidak kena / bola pertama bukan grup / 8 lebih dulu) → lawan **bola di tangan**, 8 saat break dikembalikan, **8 sebelum grup habis = kalah / sesudah habis = menang** |
| `lib/arena/monopoli.js` | ditulis ulang jadi **Monopoli standar (Hasbro)**: papan **40 kotak**, 22 jalan 8 grup warna (tarif sewa resmi), 4 stasiun (25/50/100/200), 2 perusahaan (4×/10× dadu), 3 Kesempatan + 3 Dana Umum (kartu efek standar), uang awal 1500, START +200, **sewa 2×** saat grup lengkap, rumah **merata** + **hotel setelah 4**, **gadai/tebus**, **penjara** (kembar maks 3 giliran / denda 50), 3× kembar → penjara, **lelang** saat menolak beli, bangkrut = keluar |
| `lib/arena/ular.js` | mulai **kotak 1** (papan klasik), **tanpa lemparan bonus dadu 6** (itu aturan Ludo), tetap harus **tepat 100** |
| `lib/arena-multi.js` | CSS papan: lubang biliar `<s>` (radial hitam) & rumah/hotel/gadai monopoli (`em`/`s`) |
| `commands/multiplayer.js` | sub-perintah baru: **`mp taruh <x> <y>`** (biliar, bola di tangan setelah foul) dan **`mp tawar/bangun/jual/gadai/tebus/bayar`** (monopoli); teks bantuan aksi per game |
| `tools/uji-arena.js` | ditulis ulang: **117 cek** yang menunjuk aturan referensi (ular 6, ludo 13, catur 7, uno 10, tictactoe 3, suit 3, biliar 9, monopoli 25, wasit 28, dokumen 3) |
| `KONSEP-GAME.md` | **baru** — tabel referensi per game, daftar penyederhanaan yang dinyatakan jujur, daftar uji |
| `contoh-html/*.html` + `galeri.html` | dibuat ulang dengan papan baru (monopoli 40 kotak, ludo, biliar 15 bola) |

### Bug nyata yang ikut ketemu & dibetulkan

1. `sisaGrup()` di biliar menghitung bola yang **sudah tidak ada di meja** sebagai "masih ada" → bola 8 dianggap belum boleh dimasukkan. Sekarang `!!b && !b.mati`.
2. Ludo: larangan menumpuk bidak ikut memblokir kotak **RUMAH (56)**, sehingga 4 bidak tidak bisa selesai. Larangan sekarang hanya di jalur/kolom rumah.
3. Monopoli: pengocokan kartu memakai `Math.random` langsung → tidak bisa diuji. Sekarang lewat `util.kocok()` (acak bisa diganti saat uji).

### Hasil uji

```
node tools/uji-arena.js       LULUS 117 · GAGAL 0
node tools/uji-html-premium.js LULUS 34 · GAGAL 0   (20 halaman)
19 skrip uji lain              0 gagal (uji-tombol 45, uji-konteks 18, uji-mabar 23, …)
node tools/audit-tombol.js     485 id · hidup 395 · mati 0 · rusak 0 · poll 0
node tools/cek-menu-lengkap.js TOTAL FITUR = 2354
node tools/sapuan-error.js     2508 perintah · diam 0
```

Catatan jujur: pada `sapuan-error.js` perintah **`wallpaper`** kena TIMEOUT 8000 ms
karena ia **mengunduh gambar dari internet** dan sandbox uji tidak punya jaringan —
bukan crash kode (16 timeout lain hilang saat diulang dengan batas 8 dtk).

### Lanjutan 50b — hasil perburuan bug (fuzz + pemeriksaan ulang)

Dibuat alat baru **`tools/uji-fuzz-arena.js`** (37 cek): 2000 aksi acak per mesin
dengan input aneh (`null`, `"abc"`, `-999`, `1e9`, `NaN`, `Infinity`, `{}`,
`"../../etc"`, nomor bidak 99) + invarian keadaan setelah 400 langkah +
panggilan wasit dengan pemain/chat yang tidak ada.

**7 bug nyata ketemu & dibetulkan:**

1. **Monopoli crash** saat dadu negatif/aneh: `posisi` bisa jadi `-18`, lalu
   `KOTAK[-18]` = `undefined` → `Cannot read properties of undefined (reading 'nama')`.
   Sekarang semua dadu disanitasi lewat `util.DADU()` (0–6) dan posisi selalu
   di-modulo 40.
2. **Ludo**: dadu `-999` membuat bidak bernilai `-989` (di luar jalur), dan
   nomor bidak `99` masuk ke array. Sekarang dadu disanitasi & nomor bidak
   divalidasi 0–3.
3. **Ular**: dadu negatif/`NaN` bisa membuat posisi di luar papan → disanitasi.
4. **Wasit**: `arena.aksi(chat, id, null)` crash (`input.jenis` pada `null`) →
   input sekarang dijamin objek.
5. **Wasit**: `arena.papanHtml(null)` / chat tanpa lobi crash → ada penjagaan.
6. **Monopoli: aturan utang** — dulu langsung bangkrut walau masih punya tanah
   & rumah. Aturan Monopoli: pemain wajib menjual rumah / menggadaikan tanah
   dulu. Sekarang ada `state.hutang`, giliran ditahan sampai lunas, `mp lewat`
   ditolak selama uang minus, dan `mp bangkrut` untuk menyerah. Aset bangkrut
   disita **pemberi piutang** (bukan pemain acak seperti versi sebelumnya).
7. **Monopoli: kartu bebas penjara** tadinya cuma disimpan dan tidak bisa
   dipakai (fitur mati). Sekarang `mp bayar` memakai kartu lebih dulu, gratis.

Tambahan kecil: kekuatan tembakan biliar dibatasi 1–10; `mp bangkrut`
ditambahkan ke parser `commands/multiplayer.js`.

Hasil: `uji-arena` **126/126** (naik dari 117), `uji-fuzz-arena` **37/37**,
19 skrip uji lain 0 gagal, `audit-tombol` 485 id · mati 0 · rusak 0 · poll 0,
`cek-menu-lengkap` 2354, `sapuan-error` 2508 perintah · diam 0 (30 TIMEOUT
1,2 dtk = perintah yang mengunduh internet di sandbox tanpa jaringan;
dengan batas 8 dtk tinggal `wallpaper` — bukan crash kode).

**Masih menyimpang dari aturan asli (jujur, belum dikerjakan):** halaman HTML
**solo** `lib/game-monopoli.js` masih papan 20 kotak + sewa 30% (belum 40 kotak).
Biliar solo sudah dibereskan di Lanjutan 51 di bawah.


---

## Lanjutan 51 — pool (biliar) HTML mini ditulis ulang: 8-ball BCA, 15 bola

**Permintaan:** *"Balikin pool di html mini — pokoknya harus sempurna, pas sesuai
referensinya."*

Halaman `.biliar` dulu cuma **2 bola lawan 2 bola** + satu bola 8 — itu bukan
8-ball. Sekarang seluruh halaman ditulis ulang mengikuti aturan resmi
**8-Ball BCA**, dan logikanya tidak lagi ganda.

### Berkas

| Berkas | Isi |
|---|---|
| `lib/biliar-inti.js` | **baru** — satu pabrik `pabrikBiliar(KONF)` berisi fisika + aturan 8-ball. `.toString()`-nya ditanam ke halaman HTML, jadi **kode yang dijalankan di HP = kode yang diuji di Node** |
| `lib/game-biliar.js` | ditulis ulang: rack 15 bola, HUD (grup/sisa/tenaga), slider tenaga, tombol **TEMBAK** + **Meja baru**, panel **riwayat pukulan**, kontrol ketuk/geser lewat `pointerdown/move/up`, bot dengan titik hantu (ghost ball). Ekspor fisika lama (`MEJA`, `LUBANG`, `pantul`, `gesek`, `tabrakanBola`, `diLubang`) **tetap sama** karena dipakai arena server |
| `commands/arcade.js` | teks `.biliar bantuan` diganti jadi aturan 8-ball BCA (break sah, meja terbuka, foul = bola di tangan, 8 terakhir) |
| `tools/uji-biliar-inti.js` | **baru** — 44 cek: rack BCA, fisika, foul, bola di tangan, penentuan grup, 8 terlalu awal/legal, break, bot, dan pemeriksaan halaman (tombol, inline, ukuran, tag seimbang) |

### Aturan yang sekarang ditegakkan

1. **Rack resmi**: bola 1 di ujung, **8 di tengah**, dua sudut belakang satu
   padat & satu strip, putih di titik kepala.
2. **Break sah** = ada bola masuk **atau** ≥4 bola menyentuh bantalan; kalau
   tidak → foul, lawan dapat bola di tangan.
3. **Meja terbuka** setelah break; **bola 8 tidak boleh** jadi bola pertama.
4. **Grup** (padat 1–7 / strip 9–15) ditentukan oleh **bola sah pertama** yang
   masuk, bukan dikarang di awal.
5. **Foul**: putih masuk · tidak menyentuh bola · bola pertama bukan grupnya →
   lawan **bola di tangan** (taruh bola putih bebas, tidak boleh menempel bola
   lain / di lubang).
6. **Bola 8**: masuk saat break → **dikembalikan** (bukan kalah); sebelum grup
   habis → **kalah**; setelah grup habis tanpa foul → **menang**.
7. Masuk bola grup sendiri = **lanjut menembak**; masuk bola lawan = giliran
   pindah. Target sah dibekukan **sebelum** pukulan (bug: dulu bola yang baru
   masuk membuat pukulan itu sendiri dianggap foul).

### Bug yang ketemu saat menulis ulang

1. **Target sah dihitung setelah bola masuk** → memotong bola grup terakhir
   dianggap foul. Sekarang di-snapshot di `tembak()` (`sahAwal`, `grupHabisAwal`).
2. **Rack lama** menaruh dua strip di sudut belakang (13 & 15) — melanggar BCA.
   Urutan rack diperbaiki (…, 6 di sudut kiri, 15 di sudut kanan).
3. **Break** dianggap foul kalau bola pertama bukan target (padahal break itu
   pukulan terbuka) → aturan "bola pertama" sekarang dilewati saat break.
4. **Halaman lama tidak punya riwayat** dan tombol TEMBAK tidak bereaksi saat
   bola putih masuk lubang (harus taruh bola dulu) → sekarang ada status
   "BOLA DI TANGAN" + ketuk meja untuk menaruh.

### Uji

```
node tools/uji-biliar-inti.js    LULUS 44 · GAGAL 0
node tools/uji-arena.js          LULUS 126 · GAGAL 0   (fisika bersama arena tetap hijau)
node tools/uji-fuzz-arena.js     LULUS 37  · GAGAL 0
node tools/uji-html-premium.js   LULUS 34  · GAGAL 0   (halaman biliar 63 KB, seluruhnya inline)
19 skrip uji lain                0 gagal
```
Uji DOM tanpa browser (stub canvas): halaman **muat tanpa error**, break berjalan,
bola masuk, grup otomatis jadi `strip 9–15`, sisa bola berkurang, tombol
*Meja baru* mengulang meja.


---

## Lanjutan 52 — semua HTML mini disamakan dengan aturan aslinya

**Permintaan:** *"Lakukan dan yg lain html mini jg masih g sesuai."* (lanjutan dari
dino yang tidak bisa dimainkan).

### Yang ditulis ulang / diperbaiki

| Berkas | Hasil |
|---|---|
| `lib/dino-inti.js` **(baru)** | inti **Chrome Dino Runner**: lompat, tunduk (gravitasi lebih cepat + hitbox pendek), kaktus kecil/besar 1–3, **burung setelah skor 450** di 3 ketinggian, laju 6→13, skor 0,025/frame, kilat tiap 100, siang⇄malam tiap 700, game over + rekor |
| `lib/game-dino.js` | ditulis ulang: sprite T-Rex piksel (2 pose lari + pose tunduk), tombol **LOMPAT**/**TUNDUK** + ketuk/geser layar + keyboard, panel skor/HI/kecepatan/waktu, layar malam, teks panduan **jujur** (dulu menyebut chip Statistik/Ulangi yang tidak ada) |
| `lib/tetris-inti.js` **(baru)** | inti **Tetris Guideline**: 7-bag, antrean 3, hold, wall kick, ghost, lock delay 500 ms, soft +1 / hard +2, skor 100/300/500/800 × level, laju per level, block-out |
| `lib/game-tetris.js` | ditulis ulang memakai inti: antrean 3 + panel hold, tombol ⇩ Turun / 📦 Hold / ⏸ Jeda, bayangan, sentuh-geser di papan |
| `lib/game-ular.js` + `lib/arena/ular.js` | papan **kanonik Chutes and Ladders** (tangga 1→38 … 80→100; ular 16→6 … 98→78) dan **mulai di luar papan** (kotak 0), sama untuk arena & solo |
| `lib/monopoli-inti.js` **(baru)** | **satu sumber data** Monopoli: 40 kotak, 8 grup, tarif sewa resmi, 12+12 kartu, `grupLengkap()`, `hitungSewa()`. Arena `lib/arena/monopoli.js` sekarang mengambil data dari sini |
| `lib/game-monopoli.js` | ditulis ulang: papan **40 kotak** mengelilingi grid 11×11, sewa resmi (grup 2×, stasiun 25/50/100/200, perusahaan 4×/10×), 3× kembar → penjara, denda 50, rumah merata + hotel, Kesempatan/Dana Umum, START +200, aset dijual lalu bangkrut — plus tulisan jujur bahwa lelang & gadai hanya di arena |
| `lib/game-ludo.js` | tambah **3 dadu 6 = hangus**, **tidak menumpuk bidak sendiri** (juga di `langkahSah` arena-solo), ekspor `adaBidakSendiri` & `hitungEnam` |
| `commands/arcade.js` | deskripsi & teks bantuan `.ular`, `.ludo`, `.tetris`, `.dino`, `.monopoli` diperbarui (tidak ada lagi klaim "20 kotak"/"ketuk untuk lompat" saja) |
| `tools/uji-dom-mini.js` **(baru)** | menjalankan 6 halaman di DOM tiruan: muat tanpa error, semua tombol bisa diklik, 120 frame animasi |
| `tools/uji-dino-inti.js`, `uji-tetris-inti.js`, `uji-ludo-solo.js`, `uji-monopoli-solo.js` **(baru)** | 35 + 39 + 27 + 38 cek |

### Bug yang ketemu saat mengerjakan ini

1. **Dino page: `LEBAR is not defined`** — variabel kanvas tidak didefinisikan di skrip halaman → halaman **mati total** saat dibuka. Ini persis keluhan "dino nggak bisa dimainkan".
2. **Dino: rekor tidak pernah tersimpan** (kondisi `skor > rekor` sudah dipenuhi mesin sebelum ditulis) → sekarang selalu ditulis saat game over.
3. **Ludo: `Ludo.hitungEnam is not a function`** — fungsi baru hanya ada di modul, belum di objek yang ditanam ke halaman.
4. **Tetris lama**: hard drop & soft drop tidak menambah skor, dan potongan bisa muncul 5× bentuk sama berturut-turut (bukan 7-bag).
5. **Monopoli lama**: papan 20 kotak + sewa 30% harga (bukan aturan resmi), tidak ada dadu kembar/penjara/hotel.

### Gate (semua dijalankan)

```
uji-arena 128 · uji-biliar-inti 44 · uji-dino-inti 35 · uji-tetris-inti 39
uji-ludo-solo 27 · uji-monopoli-solo 38 · uji-dom-mini 18 · uji-fuzz-arena 37
uji-html-premium 34 · uji-tombol 45 · uji-konteks 18 · 14 skrip lain 0 gagal
audit-tombol: 485 id · hidup 395 · mati 0 · rusak 0 · poll 0
cek-menu-lengkap: 2354 fitur
```

---

## Lanjutan 53 — 4 game multiplayer BARU: 4 Sejajar · Tembak Kapal · Reversi · Dam 10×10

Permintaan pemilik bot: **"Tambahkan lagi game multiplayer"**. Arena (`main <game>` →
`masuk` → `gas` → `mp …`) sekarang punya **12 game** (dulu 8). Empat mesin baru ditulis
dari aturan resminya, bukan karangan.

| Mesin baru | Aturan | Perintah | Kode |
|---|---|---|---|
| 🔴 **4 Sejajar** | Connect Four (Milton Bradley/Hasbro): 7×6, gravitasi, 4 sejajar 4 arah, kolom penuh ditolak, papan penuh = seri | `mp jatuh <1-7>` | `lib/arena/connect4.js` |
| 🚢 **Tembak Kapal** | Battleship (Hasbro): 10×10 A–J × 1–10, kapal 5/4/3/3/2 = 17 petak tanpa bersentuhan, satu tembakan per giliran, tenggelam & sisa kapal dilaporkan | `mp tembak B7` | `lib/arena/battleship.js` |
| ⚫ **Reversi** | Othello: 8×8, 4 kepingan awal, wajib mengapit 8 arah, lewat otomatis, terbanyak menang | `mp pasang d3` | `lib/arena/reversi.js` |
| ⛀ **Dam 10×10** | Dam internasional (FMJD): 20 bidak, wajib tangkap + maximum capture, rantai, raja jarak jauh, promosi di baris akhir, seri 50 ply | `mp gerak c3-d4` · `mp gerak c3-e5-g7` | `lib/arena/dam.js` |

**Yang berubah di berkas lama**

| Berkas | Perubahan |
|---|---|
| `lib/arena-multi.js` | 4 mesin didaftarkan di `MESIN`; **`ALIAS_GAME`** baru (4sejajar/connectfour → connect4, kapal/tembakkapal → battleship, othello → reversi, checkers/dam10 → dam); `caraMain()` memberi contoh perintah tiap game; CSS papan premium baru (`c4papan/c4kot`, `kapalpapan/kkep/kkot`, `reversipapan/rkot`, `dampapan/damkot`) |
| `commands/multiplayer.js` | cabang aksi papan generik (`jatuh`/`tembak`/`pasang`/`gerak`), tombol aksi utama per game, teks lobi + aturan, daftar 12 game, **26 escape `\n` literal diperbaiki**, giliran mesin disamakan dengan giliran wasit, pesan "game sudah selesai" yang jelas |
| `commands/util.js` | 1 `join('\\n')` diperbaiki jadi newline asli |
| `KONSEP-GAME.md` | bagian "Game papan BERDUA yang baru (Lanjutan 53)" + tabel perintah |

**Uji (semua dijalankan, bukan klaim)**

```
uji-arena 182 · uji-fuzz-arena 49 · uji-html-premium 38 · uji-multiplayer-baru 38
uji-tombol 45 · uji-konteks 18 · uji-biliar-inti 44 · uji-ludo-solo 27
uji-monopoli-solo 38 · uji-tetris-inti 39 · uji-dino-inti 35 · uji-dom-mini 18 → 0 gagal
audit-tombol: 485 id · hidup 395 · mati 0 · rusak 0 · poll 0
cek-menu-lengkap: 2354 fitur
```

**Bug nyata yang ketemu lewat uji ini**

1. `lib/arena/dam.js`: rekursi tangkapan tidak memindahkan bidak → **rantai tangkapan tak
   pernah terdeteksi & bisa crash** (`Cannot read properties of null`).
2. `lib/arena/dam.js`: `dari` pada rantai menunjuk petak pendaratan → langkah ganda ditolak.
3. `lib/arena-multi.js`: giliran yang **dilewati karena waktu habis** tidak disinkronkan ke
   `state.giliran` mesin → pemain berikutnya ditolak "Bukan giliranmu".
4. `commands/multiplayer.js`: **26 `\n` literal** membuat teks lobi tampil "…\n\nHost:".
5. Aturan game hilang kalau kartu tombol berhasil dikirim → sekarang aturan ada di kartu lobi
   dan tombol aksi dikirim tepat setelah `gas`.

---

## Lanjutan 54 — HTML ditulis ulang (terang, anti-slop) · Dino diperbaiki · SFX

Permintaan pemilik bot: **"Dino masih error, gak ada gambar, ancur ampas"**, **"menu HTML
selain dino kurang jelas"**, lalu **"HTML ditulis ulang, jangan kayak AI slop — anti slop,
hasil lebih bagus, cerah, tata letak jelas."**

### 1. Dua bug NYATA di Dino (bukan kosmetik)

| Bug | Akibat yang dilihat pemilik bot | Perbaikan |
|---|---|---|
| `window.localStorage` diakses langsung di `baru()` | Di preview/WhatsApp iframe `sandbox="allow-scripts"`, akses itu **melempar SecurityError** → `baru()` mati → `requestAnimationFrame` tak pernah jalan → **kanvas kosong total** ("gak ada gambar") | semua akses penyimpanan lewat `simpanan` ber-`try/catch`; rekor tetap jalan bila diizinkan, game tetap jalan bila tidak |
| Posisi gambar dino memakai `D.TANAH` tetap, bukan `d.y` | **Lompat tidak kelihatan** — hitbox naik, gambarnya diam di tanah | gambar digambar dari `d.y`, bayangan mengecil saat di udara |
| `TANAH` tidak didefinisikan di skrip halaman | halaman mati sebelum menggambar (bug "LEBAR is not defined" versi baru) | `var LEBAR, TINGGI, TANAH = D.*` |

### 2. Desain ditulis ulang: terang, bersih, anti-slop

| Sebelum (dibuang) | Sekarang |
|---|---|
| latar hitam + mesh gradient + aurora bergerak | kertas terang rata `#f7f6f3` |
| grain overlay, vignette, glow, kaca gelap | permukaan putih, garis 1px, bayangan tipis |
| tombol gradien emas champagne | satu aksen oranye `#d9541f` untuk aksi utama |
| label HURUF BESAR + emoji di semua chip | kalimat biasa; emoji hanya yang berfungsi |
| 6 chip mengambang tak berkelompok | **menu berkelompok**: tab `Papan · Statistik · Cara main` (segmented) + baris `Aksi: Ulang · Getar · Salin hasil` |

Berkas yang diubah: `lib/html-premium.js` (token + kerangka), `lib/arcade-kit.js` (CSS kit),
`lib/arcade-html.js` (menu + panel), `lib/catur-html.js`, `lib/htmlmini.js`,
`lib/game-tetris.js` (papan jadi terang), `lib/game-biliar.js`, `lib/game-monopoli.js`,
`lib/game-dino.js` (tata letak HUD kartu, keterangan di bawah kanvas, tirai game over terang).

### 3. SFX Dino (WebAudio, tanpa berkas audio)

Lompat · Tunduk · tiap **100 poin** (ding dua nada) · ganti **siang⇄malam** · **tabrakan**
(derau + nada turun) · tombol **Suara: aktif/mati** (juga tombol `M`). Semua dibungkus
`try/catch` — kalau browser menolak AudioContext, game tetap jalan tanpa suara.

### 4. Kanvas lebih tajam

Kanvas 600×150 logis digambar di **2–3× devicePixelRatio** + `setTransform`, jadi tidak
buram di HP maupun desktop. Kaktus & burung kini dari sprite piksel (bukan tumpukan kotak
yang terlihat seperti tiang).

### 5. Alat uji baru (menangkap bug di atas)

| Alat | Isi |
|---|---|
| `tools/uji-dino-nyata.js` (32 cek) | canvas 2D sungguhan + **localStorage yang melempar** + AudioContext ada/tidak/ditolak, cek tidak ada NaN, dino tergambar, lompat terlihat, game over + main lagi, SFX benar-benar membunyikan nada, tombol bisu |
| `tools/uji-halaman-sandbox.js` (42 cek) | keenam halaman mini dijalankan seperti di iframe sandbox: harus **tampil** (kanvas tergambar / papan DOM terisi), tidak ada error, menu baru lengkap, tema terang |
| `tools/render-dino.js` | merender potret PNG asli (canvast) → `contoh-html/pratinjau-dino-*.png` untuk cek visual tanpa browser |
| `tools/uji-html-premium.js` (40 cek) | asersi diganti total: **terang**, satu aksen, tanpa aurora/grain/glow/gradien emas, menu berkelompok, label tanpa emoji berderet |

### Gate (semua dijalankan)

```
uji-arena 182 · uji-fuzz-arena 49 · uji-html-premium 40 · uji-dom-mini 18
uji-halaman-sandbox 42 · uji-dino-nyata 32 · uji-dino-inti 35 · uji-multiplayer-baru 38
uji-tombol 45 · uji-konteks 18 · uji-biliar-inti 44 · uji-ludo-solo 27
uji-monopoli-solo 38 · uji-tetris-inti 39 → GAGAL 0
audit-tombol: 485 id · hidup 395 · mati 0 · rusak 0 · poll 0
cek-menu-lengkap: 2354 fitur
```
