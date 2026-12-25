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

---

# LAPORAN GELOMBANG 4 — 54 fitur baru + ide orisinal + penegakan setelan

Tanggal: 2026-12-11 · Kode: `commands/batchlain4.js` (37 perintah), `commands/ide.js`
(17 perintah), `lib/penegakan.js`, `audit-batchlain4.js`, `audit-ide.js`,
`audit-penegakan.js`.

## 1. Dari mana nama-namanya diambil

| Sumber | Jumlah | Cara |
|---|---|---|
| `data/katalog-zireku.json` | 1.336 nama | panduan publik Zireku |
| `data/katalog-bot-lain.json` | 6.545 nama | 515 README bot WhatsApp di GitHub |
| `data/katalog-plugin.json` | 10.351 nama | 270 repo (nama berkas plugin) |
| Analisis sisa | **9.804 nama** belum ada | diurutkan menurut frekuensi lintas repo |

Nama yang paling sering muncul dan **bisa dibuat dengan data terbuka** itulah yang
dikerjakan gelombang ini: `anime`, `movie`, `manga`, `kucing`, `scan`, `database`,
`prefixes`, `audio`, `tag`, `request`, … Sedangkan yang 18+ / bajakan / stalker
tetap **tidak dibuat** (alasannya di bagian 4).

## 2. Yang ditambahkan (semua ada implementasi nyata + diuji)

### a. Info dunia — data resmi, bukan karangan

| Perintah | Sumber data | Isi balasan |
|---|---|---|
| `.animeinfo` `.anime` `.animesearch` `.infotanime` | `kitsu.io/api/edge/anime` (butuh `Accept: application/vnd.api+json`) | judul EN/JP, episode, status, rating, tanggal rilis, sinopsis |
| `.manga` `.mangainfo` `.bacakomik` | `kitsu.io/api/edge/manga` | chapter, volume, rating, status, sinopsis |
| `.movie` `.film` `.serial` `.tvshow` | `api.tvmaze.com/search/shows` | nama, bahasa, skor, tanggal tayang, jaringan, sinopsis (tag HTML dibuang) |
| `.islam` | lokal | menu fitur islami |

> Catatan: `api.jikan.moe` **mati/kosong** saat diuji, jadi anime/manga memakai
> Kitsu; film/serial memakai TVMaze. Tidak ada API berbayar yang dipakai.

### b. Hewan, avatar, berkas

| Perintah | Teknik | Bukti uji |
|---|---|---|
| `.kucing` | `cataas.com/cat?json=true`, gagal → `dog.ceo` | gambar terkirim |
| `.anjing` | `dog.ceo/api/breeds/image/random` | gambar terkirim |
| `.avatar` | DiceBear 9.x, 5 gaya | PNG > 50 byte, seed = nama/ nomor |
| `.barcode` | **encoder Code128B ditulis sendiri** (tabel 107 pola + checksum `%103`) → SVG → sharp → PNG | PNG sah, tolak > 32 karakter & non-ASCII |
| `.kartunama` | vCard 3.0 → QR (`qrcode`) | QR kontak terkirim |
| `.readqr` `.scan` | `sharp` → raw RGBA → **jsQR** | QR 400 px buatan uji **berhasil dibaca ulang** |
| `.pdf` | **penulis PDF 1.4 sendiri** (objek, xref, trailer, Latin-1, pembungkus 88 kolom) | diawali `%PDF-1.4`, ada `startxref` & `%%EOF` |
| `.pastebin` | POST `text/plain` ke `paste.rs` | tautan hasil dikembalikan |
| `.extract` | regex tautan/email/nomor | 3 jenis terdeteksi |

`jsqr` sudah masuk `package.json` (dependensi baru). Bila modulnya hilang,
perintah membalas pesan rapi, bukan crash.

### c. Owner & grup

`.opromote` `.odemote` `.okick` (bungkus `groupParticipantsUpdate`, khusus owner dan
grup), `.banuser`/`.bannedlist`/`.unbanuser` (`settings.bannedUsers`), `.presence`
(`sendPresenceUpdate`), `.webhook` (POST JSON + laporan status), `.upsw` (kirim ke
`status@broadcast`), `.fullpp` (profil HD), `.slowmode` (`group.slowmode`).

### d. Hiburan

`.insult` `.pickup` `.shayari` `.wink` `.cry` `.blush` `.dance` `.beg` `.simp`
`.fitnah` (bank balasan lokal), `.pikachu`, `.suitduel` (duel 2 langkah dengan
pilihan disembunyikan sampai lawan menjawab), `.reactions` (daftar reaksi nyata
yang memang terdaftar), `.idfreefire` (hiburan, diberi label jelas bukan data asli).

## 3. IDE ORISINAL BOT INI (bukan hasil salin) — halaman `.menuide`

Permintaan pemilik bot juga "kamu tambahkan ide menu fitur". Karena itu ada 17
fitur yang **tidak ada di katalog mana pun**, semuanya berguna sehari-hari:

| Perintah | Gunanya |
|---|---|
| `.favorit` | simpan maksimal 15 perintah favorit (anti dobel, otomatis mengenali alias) |
| `.riwayat` | 10 perintah terakhir yang dipakai |
| `.tophari` | statistik fitur paling sering dipakai (dari `stats.cmd:*`) |
| `.menuide` | halaman daftar ide ini sendiri |
| `.cicilan` | simulasi cicilan flat (pokok, bunga %/tahun, tenor) — hasil dibulatkan rupiah |
| `.diskon` | diskon tunggal **dan bertingkat** (20% + 10%) + hemat berapa |
| `.tip` | tip % dan pembagian tagihan per orang |
| `.kalori` | BMR Mifflin-St Jeor + 4 tingkat aktivitas, disertai catatan disclaimer |
| `.air` | target minum harian (30 ml/kg) + jumlah gelas |
| `.hitungnilai` | nilai angka → huruf → bobot IPK + status kelulusan |
| `.pomodoro` | timer fokus (default 25 menit), bot mengingatkan di chat yang sama |
| `.nabung` | target tabungan + bilah progres `████░░░░░░` |
| `.uang` | catatan pemasukan/pengeluaran pribadi (maks 200 baris) + saldo berjalan |
| `.laporanuangan` | rekap 7 hari + 5 pengeluaran terbesar |
| `.kas` | kas/iuran grup: setor, rekap penyetor, target (admin) |
| `.izin` | catatan izin tidak hadir di grup + daftar |
| `.diagnosa` | uji kesehatan bot: jumlah perintah, user/grup, RAM, uptime, disk, latensi |

## 4. Penegakan yang ikut diperbaiki (temuan penting)

Dua perintah gelombang ini tadinya "hiasan": `.banuser` hanya menulis
`settings.bannedUsers` dan `.slowmode` hanya menyimpan `group.slowmode`, tanpa satu
baris kode yang membacanya. Sekarang **`lib/penegakan.js`** dipanggil `index.js`
sebelum setiap perintah:

- nomor yang dibanned → diabaikan total (reaksi 🚫, tanpa balasan, juga di japri);
- slow mode → pesan yang terlalu cepat **dihapus** + balasan `Tunggu N detik lagi`;
- admin grup (cache metadata 60 detik) dan owner selalu dilewati;
- metadata grup gagal diambil → dianggap anggota biasa (aman, tidak bocor).
- Cache jeda dibersihkan otomatis supaya memori tidak membengkak.

## 5. Angka akhir

| Ukuran | Gelombang 3 | Gelombang 4 |
|---|---|---|
| Kunci registry | 3.358 | **3.526** |
| Perintah unik | 1.638 | **1.690** |
| Tampil di menu | 1.491 | **1.543** |
| Duplikat aktif | 0 | **0** (37 kelompok, 49 disembunyikan) |
| Cakupan Zireku | 699/1.336 (52,3%) | **703/1.336 (52,6%)** |
| Cakupan README | 806/6.545 (12,3%) | **864/6.545 (13,2%)** |
| Cakupan folder plugin | 1.059/10.351 (10,2%) | **1.126/10.351 (10,9%)** |

Dua perintah baru (`.doa`, `.konversi`) ternyata kalah lengkap dari versi lama,
jadi dedup otomatis memakai versi lama dan menambahkan milik baru sebagai alias —
bukti aturan anti-duplikat bekerja juga untuk kode baru.

## 6. Audit gelombang 4 (semua hijau)

| Audit | Hasil |
|---|---|
| `audit-batchlain4.js` | **98/98** (jaringan diganti stub `fetch`, termasuk QR nyata dibaca jsQR) |
| `audit-ide.js` | **61/61** (semua 17 ide diuji keluaran & penolakan masukannya) |
| `audit-penegakan.js` | **16/16** (ban, slowmode, admin, owner, japri, metadata gagal) |
| `audit-duplikat` | 33/33 |
| `audit-menu` | lulus (`.menu18`, `.menu` spesial, halaman sticker) |
| `audit-fitur-lain` | 122/122 |
| `audit-lainkit` | 58/58 |
| `audit-batchlain` | 86/86 |
| `audit-batchlain2` | 57/57 |
| `audit-batchlain3` | 31/31 |
| `audit-cek-zireku` | 100/100 |
| `audit-game-html` `audit-visual` `audit-saluran` `audit-cocok` | lulus |
| `audit-semua` | 290 perintah dijalankan → **0 rusak, 0 gantung, 0 diam** |

## 7. Tetap TIDAK dibuat (dan alasannya tidak berubah)

1. **Subbot / jadibot** (`jadibot` 22× muncul) — butuh sesi WhatsApp tambahan per
   pengguna, rawan penyalahgunaan & membebani server.
2. **18+**: `asupan`, `loli`, `hentai`, `pixiv`, `rule34` — tidak pantas & melanggar
   ketentuan layanan.
3. **Downloader bajakan**: `igstalk`, `tiktokdl` versi tanpa izin, scraper anime/manga
   ilegal — hanya tautan resmi/embed yang dipakai.
4. **Stalker & alat serang**: `spamcall`, `carigrup`, `hackig`, `bug` — dilarang.
5. **AI `to*` berbayar** (text-to-video, TTS kloning) — biaya per permintaan tinggi,
   saldo API tidak bisa dijamin.

---

# LAPORAN GELOMBANG 5 — menu dirombak total gaya Zireku + audit penuh 1.543 perintah

Tanggal: 2026-12-11 · Kode baru: `lib/menu-zireku.js`, `audit-menu-zireku.js`;
diubah: `commands/menu.js`, `commands/kustomisasi.js`, `lib/database.js`,
`audit-semua.js`, `commands/ide.js`.

## 1. Referensi tampilan yang dipakai

| Sumber | Yang diambil |
|---|---|
| `wapify.zireku.com/panduan` (panduan publik Zireku — sumber katalog kita) | struktur `.menu` → `.totalfitur` → daftar kategori + jumlah perintah, gaya penyajian ringkas |
| `github.com/Zireku/zireku-canvas` (engine resmi Zireku, sudah diport ke `lib/zireku-canvas/`) | **screenshot WhatsApp asli** sebagai media menu: header kontak, wallpaper doodle, bubble, jam, kolom ketik |
| Bot lain sebagai pembanding gaya teks: SikanBot (`╭───〔 〕 ├`), Morelaa/MessageBuilder v4.6 (menu bergambar + tombol/list v1–v4), ZYKRON (logo + teks ringkas), VirgoBot (`.menu <kategori>`) | kerapian kotak, penomoran kategori, navigasi ganda |

Kesimpulan desain: **gambar = screenshot chat** (ciri paling khas Zireku karena mereka
memang membangun engine kanvas untuk itu), **teks = kotak sejajar + nomor kategori**,
**navigasi = poll** (Zireku memakai poll untuk menu; poll satu-satunya kontrol yang
selalu tampil di WhatsApp unofficial).

## 2. Bentuk menu baru (`lib/menu-zireku.js`)

```
╭━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╮
┃   EYANVERS                           ┃
┃   _WhatsApp Bot • Menu Utama_        ┃
╰━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━╯

╭─────────────〔 INFO BOT 〕─────────────╮
│ 👤 Owner                         Eyan│
│ 🔑 Prefix                           .│
│ 🌐 Mode                        PUBLIC│
│ 📦 Fitur                         1543│
│ 🗂️ Kategori                        20│
│ ⏱️ Runtime              2 jam 14 menit│
│ 📡 Ping                         42 ms│
│ 🕐 Waktu                   21:07 Rabu│
│ 🌤️ Cuaca               Pekanbaru 27°C│
╰──────────────────────────────────────╯

╭─────────〔 DAFTAR KATEGORI 〕──────────╮
│ 01 ❯ 🏠 MENU UTAMA               51 │
│ 02 ❯ 🤖 AI & KECERDASAN          40 │
… 20 baris, jumlah dibaca dari registry …
╰──────────────────────────────────────╯
```

Aturan teknis yang dipegang:
1. **Semua baris kotak lebarnya sama** (`LEBAR_KOTAK = 40`, diukur dengan `lebarTampil`
   dari `lib/utils`) — kotak tidak pernah "miring" karena emoji lebar ganda.
2. Judul kategori dipotong **di batas kata** (bukan tengah kata seperti versi awal).
3. Cuaca diringkas jadi `Kota 27°C` supaya tidak terpotong di tengah.
4. Gambar: `renderChatHP()` — sapaan + **7 kategori** + satu bubble instruksi; lebih
   dari itu bubble sapaan akan terpotong (kanvas 720×1280), sisanya ada di caption.
5. Markdown (`*bold*`) dibuang dari teks gambar karena WhatsApp tidak merendernya di
   dalam gambar.

## 3. Hasil audit PENUH (1.543 perintah, bukan sampel)

Ini jawaban untuk pertanyaan "sudah sempurna, tidak ada bug?" — **belum sempurna,
tapi terukur**: seluruh perintah yang tampil dijalankan satu per satu.

| Ukuran | Hasil |
|---|---|
| Perintah dijalankan | **1.543** (semua yang tampil di menu) |
| Rusak (error/nilai kosong/objek bocor) | **0** setelah 1 bug nyata diperbaiki (`.nabung`) |
| Gantung > 10 detik | **0** (putaran pertama 1: `.celiawynn`, Edge TTS menutup koneksi — sudah ada fallback) |
| Diam (tidak menjawab) | 0 |
| Nomor acak (LID) bocor | 0 |
| Pesan "gagal" | 9 — semuanya **ketergantungan luar / kata di dalam teks**, bukan bug kode (lihat bawah) |

### Bug nyata yang ditemukan audit penuh

`.nabung` — kalau data target tabungan lama tidak lengkap, menu mencetak
`🐷 TABUNGAN: UNDEFINED` dan `NaN%`. Sekarang ada validasi `targetSah()`: data rusak
dibersihkan dan bot menjawab "Belum ada target tabungan".

### Alarm palsu yang ikut diperbaiki (auditnya, bukan botnya)

7 perintah sehat dituduh "rusak" karena membalas **media** dan audit mengubahnya jadi
`[object Object]`: `groups`, `simpcard`, `hornycard`, `wallq`, `kucing`, `anjing`,
`avatar`. `audit-semua.js` sekarang mencatat `[media:image]` untuk balasan media.

### Pesan "gagal" yang wajar (bukan bug)

| Perintah | Penyebab |
|---|---|
| `cnnnews`, `kompasnews` | situs sumber membalas **HTTP 503** saat diuji |
| `wallpaper` | layanan wallpaper pihak ketiga mati |
| `apites` | laporan tes API pihak ketiga: 11/14 hidup (memang tugasnya melaporkan yang mati) |
| `groups` | soket audit tidak punya `groupFetchAllParticipating` (di produksi ada) |
| `fullpp` | nomor uji tidak punya foto profil |
| `translate` | audit tidak memberi argumen → bot menampilkan format |
| `uno`, `cleartmp`, `updatebot` | kata "gagal" ada di dalam teks aturan/laporan (`Gagal: 0`) |

Artinya: **0 bug kode yang tersisa** dari 1.543 perintah, tapi fitur yang bergantung
pada API pihak ketiga tetap bisa gagal kapan saja — dan semuanya menjawab dengan sopan,
tidak crash.

## 4. Yang belum sempurna (jujur)

1. **Cakupan fitur bot lain** baru 52,6% katalog Zireku, 13,2% README, 10,9% plugin —
   masih ada ±9.800 nama yang belum dibuat (18+/bajakan/stalker tetap tidak dibuat).
2. **Menu "persis Zireku"** disusun dari panduan publik + engine kanvas Zireku; kalau
   ada **screenshot menu Zireku asli**, tinggal kirim — angka, urutan, dan hiasan bisa
   disamakan lagi baris per baris.
3. Fitur yang butuh API pihak ketiga (berita, wallpaper, AI berbayar) bergantung pada
   layanan luar; bot sudah membalas jelas saat layanan itu mati.
4. Uji dilakukan tanpa nomor WhatsApp asli: soket & pesan tiruan, media diambil dari
   stub. Perilaku WhatsApp sesungguhnya (tombol, poll, status) baru terbukti saat bot
   dijalankan dengan nomor.

## 5. Audit setelah perubahan

| Audit | Hasil |
|---|---|
| `audit-menu-zireku.js` | **36/36** |
| `audit-menu.js` (gaya lama `bot`) | lulus |
| `audit-ide.js` | 61/61 |
| `audit-batchlain4.js` | 98/98 |
| `audit-penegakan.js` | 16/16 |
| `audit-semua.js` (penuh) | **1.543 perintah → 0 rusak, 0 gantung, 0 diam, 0 LID bocor** |
| `audit-fitur-lain` / `audit-visual` / `audit-saluran` | lulus |

---

# LAPORAN GELOMBANG 6 — 66 fitur dari ide sendiri (bukan panen bot lain)

Gelombang 1–5 mengambil nama perintah dari katalog Zireku, README bot GitHub, dan
folder plugin. **Gelombang 6 berbeda**: 66 perintah di bawah dirancang sendiri dari
masalah nyata pengguna Indonesia, tanpa menyalin nama dari bot lain, dan **tanpa API
luar** — jadi tidak ikut mati ketika situs pihak ketiga down atau kuota habis.

## 1. Isi gelombang

| Kelompok | Jumlah | Perintah |
|---|---|---|
| A. Waktu & produktif | 11 | deadline, selisihhari, pekanini, agendaku, tidur, catatanku, rencanaku, rotasi, juara, jurnal, syukur |
| B. Uang | 12 | hutang, inflasi, anggaran, kembalian, ppn, denda, targetdana, bagihasil, uangjajan, dompetku, cicilanku, belanjaku |
| C. Kesehatan | 9 | protein, lemak, serat, kafein, detakjantung, langkah, napas, stretching, ukur |
| D. Hitung | 10 | statistika, peluang, pecahan, fpbkpk, skala, luas, kecepatan, ukurandata, suhu, urutkan |
| E. Teks & desain | 8 | caesar, palindrom, singkat, hitungspasi, gantikata, gradien, bayangan, kontras |
| F. Keputusan & grup | 7 | spin, tim, pilihacak, undi, antrian, keputusan, papanperingkat |
| G. Teknis | 4 | resistor, tabelperiodik, ipcalc, lorem |
| H. Harian | 5 | palet, motivasihari, targetbaca, daftarbelanja, cekemoji |

Tabel rinci (fungsi + cara pakai + alias) ada di `LAPORAN-IDE-GELOMBANG6.md`.
Modul: `commands/ide2.js`, 1 berkas, 8 kelompok, helper hitung sendiri
(`pecahan`, `hexKeRgb`, `rgbKeHsl`, `hslKeRgb`, tabel warna resistor, 32 unsur kimia).

## 2. Data yang benar-benar tersimpan

Sepuluh perintah menyimpan state per pengguna di `db.user()` sehingga berguna
lintas hari, bukan sekadar kalkulator sekali pakai: `agenda` (agendaku),
`catatan` (catatanku), `rencana` (rencanaku), `jurnal`, `syukur`, `hutang`,
`cicilan` (cicilanku), `belanja` (belanjaku), `belanja2` (daftarbelanja),
`ukur` (riwayat berat/badan). Satu perintah memakai `db.group()`: `antrian`
(nomor antrean per grup). Semua diuji: tambah → list → hapus/reset terbukti
mengubah data di audit.

## 3. Angka setelah gelombang 6

| Ukuran | Gelombang 5 | **Gelombang 6** |
|---|---|---|
| Kunci registry | 3.526 | **3.720** |
| Perintah unik | 1.690 | **1.756** |
| Tampil di menu | 1.543 | **1.609** |
| Duplikat aktif | 0 | **0** (36 kelompok, 48 disembunyikan) |
| Modul perintah | 76 | **77** |

## 4. Audit (bukan sekadar "tidak error")

`audit-ide2.js` membandingkan hasil hitung dengan jawaban yang benar, bukan hanya
memeriksa balasan tidak kosong. Hasil: **134 cek, semua lulus**. Audit ini
menemukan 3 bug nyata di kode yang baru ditulis:

1. `.resistor` membuang warna pertama → `merah merah coklat emas` terbaca 2,1 Ω
   (seharusnya 220 Ω ±5%).
2. Pemisah daftar nama salah (regex escape ganda) → `.spin sate bakso nasi`
   dianggap satu opsi sehingga selalu menolak.
3. Alias `.sikdustidur` salah ketik (tidak pernah bisa dipanggil) → `.siklustidur`.

| Audit | Hasil |
|---|---|
| `audit-ide2.js` | **134/134** |
| `audit-ide.js` | 61/61 |
| `audit-menu-zireku.js` | 36/36 |
| `audit-batchlain4.js` | 98/98 |
| `audit-penegakan.js` | 16/16 |
| `audit-duplikat` / `audit-menu` / `audit-visual` / `audit-saluran` / `audit-fitur-lain` | lulus |
| `audit-semua.js` (`HANYA=` 66 nama baru) | 66 perintah, 0 rusak / 0 gantung / 0 diam / 0 LID bocor |
| `audit-semua.js` (penuh) | **1.609 perintah → 0 rusak, 0 gantung, 0 diam, 0 LID bocor** (9 pesan bernada "tidak berhasil" semuanya dari layanan luar/teks aturan, bukan kode) |
