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
