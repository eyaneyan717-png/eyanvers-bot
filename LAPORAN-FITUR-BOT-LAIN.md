# LAPORAN — Fitur dari Bot WhatsApp di GitHub

**Tanggal:** 10 Desember 2026
**Permintaan:** _"Cari bot wa di github sebanyak mungkin dll ambil fiturnya semuanya sampai lengkapi"_
**Status:** selesai untuk semua fitur yang bisa dibuat secara sah & teruji — hasil lengkap di bawah.

---

## 1. Cara mengumpulkan pembandingnya

| Tahap | Alat | Hasil |
|---|---|---|
| Cari repo bot WhatsApp | GitHub Search API (17 kueri: `wabot`, `baileys bot`, `whatsapp-bot`, dsb.) | **449 repo** |
| Ambil README | `harvest/panen.py` + unduhan paralel | **397 README** tersimpan di `harvest/readme/` |
| Ekstraksi nama perintah | pola `` `.perintah` ``, blok `| command |`, daftar fitur | **108 README** menghasilkan nama, **1.139 nama unik** |
| Pembanding kedua | katalog Zireku (`.cekfitur` sudah ada) | **1.336 nama** |

Hasil ekstraksi disimpan di **`data/katalog-bot-lain.json`** (`{repo: [nama, ...]}`) supaya bisa diperiksa ulang kapan saja, bukan cuma sekali pakai.

> Catatan kejujuran data: 289 README lain hanya berisi cara instalasi/logo sehingga tidak menghasilkan nama perintah. Angka 1.139 sudah dibersihkan dari noise; tetap ada sisa nama generik (`data`, `text`, `test`) yang bukan fitur sungguhan.

---

## 2. Yang ditambahkan (kode baru, bukan daftar kosong)

| Modul | Kategori | Isi |
|---|---|---|
| `commands/tekskit.js` | `tools` | ±90 perintah teks/sandi/hitung/jaringan: `slugify`, `camelcase`, `snakecase`, `kebabcase`, `titlecase`, `clap`, `spongebob`, `strikethrough`, `smallcaps`, `fullwidth`, `ascii`, `palindrome`, `anagram`, `charcount`, `vowels`, `consonants`, `textstats`, `sortlines`, `deduptext`, `roman`, `fromroman`, `leapyear`, `fibo`, `primecheck`, `factorize`, `percentage`, `bmimini`, `md5`, `sha1`, `sha256`, `sha512`, `ripemd`, `uuid`, `aesenc`/`aesdec`, `base64e`/`base64d`, `binary`, `morse`, `reverse`, `wordcount`, `hash`, `password`, `apicheck`, dll. |
| `commands/grupkit.js` | `grup` | 18 alat grup (`grouplink`, `revokelink`, `inviteinfo`, `members`, `membercount`, `exportmembers`, `tagadmins`, `groupdesc`, `groupicon`, `groupcreate`, `leavegroup`, `joingroup`, `note`, `todo`, `listanti`, `setpromote`, `setdemote`, …) + **23 anti-fitur** + penegakannya di `index.js` |
| `commands/medkit.js` | `tools` | `img2png`, `img2jpg`, `img2webp`, `imageinfo`, `mediainfo`, `vtoimg`, `videotovn`, `audio2mp3`, `qr` (sharp/ffmpeg/qrcode) |
| `commands/carifitur.js` | `utama` | `carifitur` (cari + filter `#kategori` + halaman + awalan `^`), `fiturkategori`, `infofitur` |
| `commands/lainkit.js` | `tools`/`utama`/`grup`/`game` | `setvar` `getvar` `delvar` `listvar` `enable` `disable` `fiturmati` `hello` `source` `metrics` `countstats` `privacy` `donation` `groupbackup` `grouprestore` `whois` `feedback` `bacasaran` `say` `rps` + 13 alias lintas modul |

### Anti-fitur yang benar-benar ditegakkan (`index.js`)
`antilinktt` `antilinkig` `antilinkfb` `antilinkytch` `antilinkcapcut` `antilinkch` `antilinkdaget` `antilinkall` `antiforward` `antiporn` `antivideo` `antiphoto` `antivoicechat` `antiobrolansuara` `antitagsw` `antitagadmin` `antiswgc` `antivirtex` `anticall` `automute` `autounmute` `autopromote` `autodemote`

Perilaku: admin grup dilewati (kecuali `tipe:ptt`); pelanggaran → pesan dihapus + teguran mention; bila `automute` aktif → grup ditutup lalu dibuka lagi setelah 5 menit (bila `autounmute`). `anticall` memakai listener `sock.ev.on('call')` + `rejectCall`. `autopromote`/`autodemote` jalan di event `group-participants.update`.

---

## 3. Angka akhir

| Ukuran | Sebelum sesi ini | Sesudah |
|---|---|---|
| Nama perintah terdaftar | 2.798 | **3.072** |
| Cakupan katalog Zireku | 658/1.336 (49,3%) | **679/1.336 (50,8%)** |
| Cakupan nama dari README GitHub | — | **359/1.139 (31,5%)** |
| Audit baru | — | `audit-fitur-lain.js` **122/122**, `audit-lainkit.js` **58/58** |

Sisa nama GitHub yang belum dikenali mayoritas **bukan fitur**: kata generik (`video`, `image`, `data`, `text`, `test`, `enable`, `sa`, `vv`), nama berkas (`wwebjs_auth`), atau nama perintah internal repo (`pvxg`, `cvpvx`, `blr`).

---

## 4. Fitur yang SENGAJA tidak dibuat (beserta alasan)

| Kelompok | Jumlah | Alasan |
|---|---|---|
| AI generatif `to*` (toanime, tohijab, tocartoon, …) + 9 nama model | 113 + 9 | butuh API berbayar/pihak ketiga; bot sudah punya jalur AI sendiri (`arenaai`, `ai`, `cekgambar`) |
| Manga & komik | 48 | sumber dibalik Cloudflare + masalah hak cipta distribusi |
| Anime & wibu | 31 | idem (scraper ilegal) |
| Hosting subbot / token / payment / terminate | 77 + 12 | menjual/menyewakan bot orang lain, butuh infrastruktur & izin |
| Struk transfer palsu, "asupan", CCTV/Netflix palsu | 31 + 8 + 6 | ilegal / menyesatkan |
| CCTV publik & pelacakan nomor | 4 | melanggar privasi |

Semuanya tetap **tidak** dibuat walaupun muncul di README bot lain.

---

## 5. Perbaikan tak terduga yang ikut dikerjakan

1. **Kuis tidak lagi mati saat internet bot bermasalah.** `lib/kuis-online.js` sekarang punya **bank lokal** (77 soal untuk 14 jenis kuis + generator soal hitung cepat). Kalau API publik mati/lambat, soal tetap keluar — sebelumnya perintah seperti `.tebaktebakan` hanya membalas "sumber soal sedang tidak bisa dihubungi".
2. **Game Center**: arcade HTML dijadikan tombol pertama + dijelaskan di katalog, plus keterangan label "Diteruskan". `audit-game-html.js` yang tadinya 6 gagal (sejak sebelum sesi ini) sekarang **lulus semua**.
3. **Bug nomor uji 5 digit** ketahuan saat audit: regex `\d{6,}` memang benar, tapi data uji audit memakai `62811` (5 digit) sehingga `exportmembers`/`setpromote` tampak gagal. Data uji diperbaiki, bukan kodenya — kode produksi tidak diubah hanya demi audit.

---

## 6. Audit yang dijalankan (semua hijau)

`audit-fitur-lain` 122 · `audit-lainkit` 58 · `audit-cek-zireku` 100 · `audit-menu` 52 · `audit-visual` 47 · `audit-saluran` 88 · `audit-papan` 34 · `audit-stcaudio` 42 · `audit-profil-owner` 39 · `audit-owner-bot` 39 · `audit-uno-kartu` 36 · `audit-uno-baru` 89 · `audit-uno-varian` 75 · `audit-uno-gambar` 44 · `audit-game-html` 60 · `audit-tag-game` (lulus setelah bank soal lokal) · `audit-identitas` · `audit-bubble` · `audit-cariweb` · `audit-addpesan` · `audit-tag-lid` · `audit-ai-arena` 59 · `audit-cocok` (266 perintah diperiksa, 0 tidak cocok) · `audit-semua` (290 perintah dijalankan: 0 rusak, 0 gantung, 0 diam).

---

## 7. Cara memakai

```
.cekitur          → cakupan vs katalog Zireku + pembanding bot GitHub
.carifitur qr     → cari perintah (bisa #tools, ^suara, halaman 2)
.fiturkategori    → jumlah perintah per kategori
.listanti         → status 23 anti-fitur di grup ini
.grupkit          → daftar alat grup
.medkit           → daftar konversi media
.metrics          → uptime, RAM, jumlah perintah, user, grup
```

Semua perintah baru punya `desc` + `usage`, jadi otomatis muncul di `.menu`, `.allmenu`, `.carifitur`, dan saran salah-ketik.


---

# LAPORAN GELOMBANG 2 — panen lebih dalam (590 README + 208 folder plugin)

**Tanggal:** 10 Desember 2026 · **Pemicu:** _"Masih kurang lengkapin tu dari bot wa lain"_

## 1. Sumber baru yang dipanen

| Tahap | Cara | Hasil |
|---|---|---|
| Repo bot WhatsApp | GitHub Search API (22 kueri baru: `wabot indonesia`, `bot wa termux`, `whatsapp bot plugin cjs`, dst.) | **643 repo** (dari 449) |
| README | `raw.githubusercontent.com` paralel 12 koneksi | **590 README** (dari 397) |
| **Folder plugin/commands** | jsDelivr data API (`data.jsdelivr.com/.../flat`) — tanpa kena batas GitHub | **208 repo**, isi `plugins/**` terbaca |
| Nama dari nama berkas plugin | `plugins/grup/antilink.js` → `antilink` | 20.869 entri |
| Nama dari isi berkas | 1.600 berkas `plugins/*.js` dipindai (`name:`, `command: [...]`, `case '...'`) | +783 nama |

Katalog disimpan: `data/katalog-bot-lain.json` (391 repo, 4.569 nama bersih) dan
`data/katalog-plugin.json` (208 repo, 8.294 nama bersih). Penyaringan membuang nama
infrastruktur (`session_id`, `dockerfile`, `gemini_api_key`, `_antilink`, `owner-exec`, …)
supaya angka cakupan tidak menipu.

## 2. Yang ditambahkan gelombang ini

| Modul | Isi |
|---|---|
| `commands/batchlain.js` | 32 perintah: `banchat` `unbanchat` `listbanchat` `sudo` `delsudo` `listsudo` `broadcastgroups` `upload` `fetch` `githubsearch` `viewonce` `yts` `lirik` `tahta` `braille` `wasted` `runningtext` `ship` `kapankah` `fact` `simsimi` `character` `totalpesan` `caripesan` `setbye` `menfess` `definisi` `cmdset` `cmdlist` `cmddel` `del` `tebakkimia` + 10 tambahan (`enphoto360` `ttpdark` `hlh` `buylimit` `resetlimit` `unregister` `addmsg` `getmsg` `listmsg` `inspectlink`) |
| `commands/batchlain2.js` | 29 perintah: `alay` `styletext` `tagme` `antibadword` `autoreply` `shorten` `advice` `random` `jid` `plugins` `getplugin` `contacts` `blocklist` `clear` `settings` `setbotpp` `rename` `simpcard` `hornycard` `slap` `bonk` `kill` `crime` + alias `invite` `feature(s)` `system` `variable` `stickermeme` `surah` `screenshot` `fish` `resetprefix` `setprefixbot` |
| `lib/unduh-media.js` | pintu tunggal unduh media (bisa di-stub saat audit) |
| `lib/kuis-online.js` | bank lokal 87 soal/15 jenis + generator hitung cepat (kuis tidak pernah mati) |
| `index.js` | penegakan `sudo`, `banchat`, `cmdset` (perintah kustom), `antibadword`, `autoreply` |
| `commands/cekfitur.js` | baris pembanding **ketiga** (folder plugin) |

## 3. Angka

| Ukuran | Awal sesi | Gelombang 1 | **Gelombang 2** |
|---|---|---|---|
| Nama perintah terdaftar | 2.798 | 3.072 | **3.319** |
| Cakupan katalog Zireku | 49,3% | 50,8% | **52,2% (697/1336)** |
| Nama README GitHub dikenali | 31,5%* | 31,5%* | **613/4.569 (13,4%)** |
| Nama folder plugin dikenali | — | — | **962/8.294 (11,6%)** |

\* Persentase gelombang 1 memakai katalog kecil (1.139 nama). Setelah panen diperluas,
penyebutnya 4× lebih besar (4.569), jadi **persen turun walau jumlah nyata naik**
(359 → 613 nama). Ini disengaja: lebih jujur daripada menyembunyikan sisa yang belum ada.

## 4. Audit gelombang 2 (semua hijau)

`audit-batchlain` **85/85** · `audit-batchlain2` **57/57** · `audit-lainkit` 58 · `audit-fitur-lain` 122 ·
`audit-cek-zireku` 100 · `audit-menu` 52 · `audit-game-html` 60 · `audit-saluran` 88 · `audit-tag-game` (lulus) ·
`audit-visual` 47 · `audit-cocok` 266 perintah 0 tak cocok · `audit-semua` 290 perintah: 0 rusak, 0 gantung, 0 diam.

## 5. Tetap tidak dibuat (alasan)

| Kelompok | Contoh nama | Alasan |
|---|---|---|
| Subbot / jadibot | `jadibot`, `listjadibot`, `stopjadibot`, `broadcastjadibot`, `token` | bot harus menjalankan sesi WA kedua atas nama orang lain — risiko penyalahgunaan & butuh izin |
| Asupan / loli / hentai / cosplay 18+ | `asupan`, `loli`, `hentai`, `pixiv`, `randomloli` | konten dewasa, dilarang di WhatsApp |
| Scraper anime/manga | `nekonime`, `neonime`, `wibu`, `layarkaca` | hak cipta + Cloudflare |
| AI generatif `to*` berbayar | `toanime`, `tohijab`, `tofigure` | butuh API berbayar; bot sudah punya jalur AI sendiri |
| Pelacakan & alat hack | `hack`, `spamcall`, `igstalk`, `carigrup` | melanggar privasi/toS; tanpa API resmi |
| Text-to-speech kloning | `voicechanger` custom, `smule` | butuh model/API pihak ketiga (bot punya Voice Changer 191 nama sendiri) |

## 6. Catatan teknis

- Banyak nama dari folder plugin berformat `folder-berkas` (`group-info`, `sticker-wm`) — itu **nama berkas**, bukan perintah. Semua varian pentingnya tetap didaftarkan sebagai alias (`group-info` → `groupinfo`, `sticker-wm` → `stickerwm`).
- Audit memakai DB nyata, jadi pengujian memakai kata/nomor unik per jalan agar tidak bentrok dengan sisa uji sebelumnya.
- Media diuji lewat stub `lib/unduh-media` (tanpa jaringan); unggah/github/youtube hanya diuji sampai tahap panduan atau pesan gagal yang sopan.


---

# LAPORAN GELOMBANG 3 — anti duplikat menu + referensi 878 repo

**Tanggal:** 10 Desember 2026 · **Pemicu:** _"Cari referensi bot lain dan anti duplikat menu fitur nya"_

## 1. Referensi diperluas

| Sumber | Sebelum | Sesudah |
|---|---|---|
| Repo bot WhatsApp | 643 | **878** |
| README tersimpan | 590 | **769** (515 berisi nama perintah) |
| Repo dengan folder `plugins/` terbaca | 208 | **270** |
| Nama unik dari README | 4.569 | **6.545** |
| Nama unik dari folder plugin | 8.294 | **10.351** |

Kueri baru: `bot whatsapp bahasa indonesia`, `bot wa rpg`, `wa bot sticker maker`, `whatsapp bot menu`,
`bot whatsapp jadibot`, `whatsapp bot premium`, `whatsapp bot primbon`, `whatsapp bot cek resi`, dll.
(GitHub Search tanpa token dibatasi ±60 permintaan/jam, jadi panen berhenti sendiri saat limit.)

## 2. Anti duplikat menu — cara kerjanya (`lib/dedup.js`)

Masalahnya nyata: satu fitur bisa masuk lewat tiga jalur berbeda (katalog Zireku, README bot, folder plugin),
lalu muncul dua kali di menu dengan nama lain.

Aturan penggabungan (sengaja **konservatif** — hanya yang benar-benar kembar):

1. **Deskripsi identik** setelah dinormalkan (mis. `neon` vs `neontext`).
2. **Nama hanya beda akhiran** `text/maker/gambar/pic/img/foto/v2` **dan** kategori sama **dan** deskripsi mirip ≥ 0,6.

Yang **tidak** dipakai sebagai bukti (karena bisa salah gabung, sudah dicoba lalu dibatalkan):
`usage` sama (bikin `neon`, `3d`, `logo` ikut tergabung), potongan kode `run` identik (bikin `brat2`/`brat3`
tergabung padahal gayanya beda), dan pemotongan akhiran angka (bikin `menu1`/`menu12` tergabung).

Pemilihan pemenang: bukan hidden → nama "bersih" (tanpa akhiran) → paling banyak alias → kode `run` terpanjang
→ nama lebih pendek. Contoh efeknya: `.leave` (khusus owner) **kalah** dari `.leavegroup` (punya cek admin +
pesan) sehingga versi yang lebih lengkap yang bertahan.

Hasil: **37 kelompok**, **49 nama disembunyikan**, semua tetap bisa dipakai lewat alias.

| Angka | Nilai |
|---|---|
| Nama perintah terdaftar | 3.358 |
| Fitur unik (objek) | 1.638 |
| **Tampil di menu** | **1.491** |
| Disembunyikan (duplikat/retired) | 147 |
| Duplikat aktif di menu | **0** |

Perintah laporan: `.duplikat` (ringkasan), `.duplikat cek` (harus bersih), `.duplikat semua` (semua pasangan).

## 3. Fitur baru gelombang ini

`commands/batchlain3.js`: `.time` `.device` `.vcf` `.pair` `.getcode` `.save` `.wallq` `.weekly`
`.kiss` `.pat` `.poke` `.cuddle` `.bite` `.wave` `.highfive` + alias `addowner` `addprem` `delprem` `slots`.

## 4. Audit

`audit-duplikat` **33/33** (termasuk uji bahwa fitur BEDA tidak ikut tergabung: `menu1≠menu12`, `brat≠brat2`,
`neon≠3d`) · `audit-batchlain3` **31/31** · `audit-batchlain` **86/86** (diulang 3× stabil) ·
`audit-menu` 52 · `audit-fitur-lain` 122 · `audit-cek-zireku` 100 · `audit-saluran` 88 · `audit-cocok` 0 tak cocok ·
`audit-semua` 290 perintah: 0 rusak, 0 gantung, 0 diam.
