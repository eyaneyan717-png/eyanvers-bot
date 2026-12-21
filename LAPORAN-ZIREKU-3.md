# LAPORAN ZIREKU 3 — fitur yang kurang, yang sudah dilengkapi, dan yang sengaja tidak

Tanggal: 2026-12-10/21 · Sumber pembanding: **panduan publik Zireku**
(`wapify.zireku.com/panduan`) — **1342 nama perintah / 28 kategori**, dibaca
langsung dari halaman itu lalu disimpan apa adanya di
`data/katalog-zireku.json` (supaya bisa diperiksa ulang oleh siapa pun).

Cek hasilnya kapan saja dari WhatsApp: **`.cekfitur`**, **`.cekfitur <kategori>`**,
**`.cekfitur semua`**.

---

## 1. Ringkas: sebelum vs sesudah

| Ukuran | Sebelum sesi ini | Sesudah |
|---|---|---|
| Nama katalog Zireku yang dikenali bot | 453 / 1336 (33,9%) | **658 / 1336 (49,3%)** |
| Voice Changer | 11 / 191 | **191 / 191 (100%)** |
| Perintah terdaftar di bot | 2479 | **2798** |
| Kategori menu | 18 | **20** (tambah CEK & VOICE CHANGER, nomor lama tidak bergeser) |

Angka "nama dikenali" selalu lebih kecil dari "perintah bot" karena bot ini
punya ~1460 perintah yang **tidak ada** di katalog Zireku (game baru, UNO,
kartu gambar, saluran, dsb).

---

## 2. Yang DITAMBAHKAN pada sesi ini (semuanya nyata, teruji)

### a. Voice Changer — 191 nama (100%)
`commands/suara.js` + `lib/voice-neural.js`
- 191 perintah: `.abigail <teks>`, `.cedric <teks>`, … `.xavier <teks>`.
- Mesin: **Edge TTS** (Microsoft Neural, gratis, tanpa key) → ffmpeg → opus/PTT.
- Tiap nama dipetakan **deterministik** lewat hash nama ke palet 14 suara
  (id/en/ja/es/fil) + pitch −24…+40 Hz + rate −16…+20 %, jadi `.abigail`
  selalu sama dan berbeda dari `.adrian`.
- Pengelola: `.suara`, `.daftarsuara [halaman]`, `.suarainfo [nama]`, `.suararandom`.
- Jujur: **bukan kloning suara** selebriti/seiyuu (layanan itu berbayar/mati).
- Diuji nyata: VN 15 KB `audio/ogg; codecs=opus`, ±3,9 detik proses.

### b. Modul CEK — 25 perintah (permintaan "tambahkan cek")
`commands/cek.js`, semua memakai data resmi/terbuka atau tabel lokal:

| Perintah | Sumber data |
|---|---|
| `.ceknik` / `.cekktp` | aturan NIK + **wilayah.id** (provinsi & kabupaten) |
| `.cekplat` `.cekendaraan` `.cekstnk` `.cekpolda` | tabel kode plat Korlantas |
| `.cekhp` `.cekoperator` `.ceknomor` | tabel prefix operator |
| `.cekwa` (`wastalk`) | `onWhatsApp` milik WhatsApp sendiri |
| `.cekresi` | tebakan kurir berprioritas + tautan resmi tiap kurir |
| `.cekcuaca` | **open-meteo** (geocoding + prakiraan 3 hari) |
| `.cekgempa` | **data.bmkg.go.id** (gempa terakhir) |
| `.cekkurs` | **open.er-api.com** |
| `.cekip` / `.myip` | **ip-api.com** |
| `.cekusia` `.cekweton` `.cekzodiak` | hitungan sendiri (usia, pasaran Jawa + neptu, zodiak) |
| `.ceknpwp` `.cekbpjs` `.ceksim` | validasi format + tautan resmi |
| `.cekbansos` `.cekpajak` `.cekpip` `.cekinsentif` | panduan langkah + tautan `.go.id` (data negara tidak dikarang) |
| `.stalkgithub` | api.github.com |
| `.stalknpm` | registry.npmjs.org + api.npmjs.org |
| `.stalkroblox` | users.roblox.com |
| `.stalktiktok` | tikwm.com (kalau diblokir → menjawab jujur, tidak mengarang) |
| `.cek` | daftar semua perintah cek |

Contoh hasil nyata saat diuji (bukan contoh karangan):
`.ceknik 1471010101900001` → Riau · **Kota Pekanbaru** · 01-01-1990 · 36 tahun · Laki-laki.
`.cekgempa` → gempa BMKG terakhir (M3.8, 5 km, 30 km timur Morowali).
`.cekcuaca Pekanbaru` → 24,5 °C mendung + prakiraan 3 hari.

### c. Alias nama katalog Zireku (19 nama) + 5 fitur grup baru
`commands/nama-zireku.js`
- Alias: `.allmenu` `.check` `.profile` `.pocket` `.gc` `.everyone` `.h`
  `.imnotrobot` `.captcha` `.botstat` `.register` `.reg` `.unreg` `.saving`
  `.withdraw` `.imnotrobot` dll → diteruskan ke perintah yang sudah ada, tanpa
  menduplikasi kode.
- Perintah baru yang memang belum ada: `.admin` (daftar admin grup),
  `.groups` (daftar grup bot, owner), `.accept` (terima join request),
  `.requestlist` (daftar permintaan join), `.mute`/`.unmute`/`.restrict`
  (tutup–buka grup), `.setnamegc` (ganti nama grup), `.kickall` (butuh
  konfirmasi `KONFIRMASI`).
- Alias hanya didaftarkan kalau perintah tujuan **terbukti ada**; kalau tidak,
  alias tidak dibuat (lebih baik "tidak dikenal" daripada menjawab palsu).

### d. Pelaporan: `.cekfitur`
`commands/cekfitur.js` — persen cakupan per kategori, rincian nama yang belum
ada, dan bisa dibuka per kategori.

### e. Audit
`audit-cek-zireku.js` — **100 pemeriksaan, semua lulus** (fetch tiruan +
`voiceNote` tiruan, tanpa internet).

---

## 3. Yang BELUM ada dan alasannya (jujur)

Sisa 678 nama. Dikelompokkan menurut **penyebab**, bukan menurut "malas":

| Kelompok | Jumlah ± | Contoh | Kenapa belum |
|---|---|---|---|
| AI generatif `toX…`, `txt2imgv2`, `img2img`, `faceswap`, `enlarger` | 113 | `towedding`, `toanimev2`, `nanobanana` | Butuh API gambar generatif **berbayar** (key kosong). Filter lokal `sharp` yang ada sekarang hanya mengubah warna/cahaya — kalau dipaksakan, hasilnya bukan "orang jadi anime" dan itu menipu pengguna. |
| Model AI palsu | 9 | `bard`, `gemini`, `deepseek`, `copilot`, `dalle` | Sudah diputuskan owner di REQ-84: nama model sebagai perintah **dihapus**; AI hanya lewat `.ai` (arena→gemini→groq→…). |
| Scraper manga/anime | 48 + 31 | `komikcast-*`, `otakudesu-*`, `anichin-*` | Situsnya memblokir permintaan server (Cloudflare) dan kontennya berhak cipta. `.anime`, `.komik` versi bot ini tetap jalan. |
| Platform multi-tenant | 77 + 12 | `addprovider`, `backup-subbot`, `whitelistip`, `setmidtrans`, `changepbnumber` | Itu fitur **penjual hosting** (jual bot, token per instance, payment gateway). Bot ini milik sendiri, bukan layanan sewa — tidak ada subbot/tenant yang perlu dikelola. |
| Anti-fitur varian grup | 42 | `antilinktt`, `antilinkig`, `antiforward`, `antivirtex`, `antitagsw` | Bisa ditambah, tetapi butuh pengait di handler pesan (bukan perintah mandiri). Rencana batch berikutnya — sudah tercatat di bawah. |
| Game tambahan | 40 | `balapkuda`, `blackjack`, `catur`, `werewolf`, `wordle` | Sebagian sudah ada dengan nama lain (`.catur`, `.slot`, `.kerang`). Sisanya perlu ditulis satu per satu + audit sendiri. |
| Downloader situs | 19 | `applemusic`, `terabox`, `pixeldrain`, `videy`, `capcut` | Butuh scraper yang berubah-ubah; sudah ada 14 nama yang jalan (TikTok, IG, YouTube, Spotify…). |
| Stalker tertutup | 15 | `stalkig`, `stalktwitter`, `mlstalk`, `pinstalk` | IG/X/Mobile Legends memblokir tanpa API berbayar. |
| Asupan hiburan | 8 | `bocil`, `ukhty`, `santuy` | Konten softcore/orang. **Sengaja tidak dibuat.** |
| Fake receipt/struk | 31 | `fakeml`, `fakegopay`, `fakeff`, `fakebankjago` | Alat pemalsuan bukti pembayaran — melanggar hukum & bisa dipakai menipu. **Sengaja tidak dibuat.** |
| Informasi & server sisanya | 52 | `cecctv`, `darkweb`, `netflix-token` | Font CCTV palsu/akun Netflix bajakan = konten ilegal. **Sengaja tidak dibuat.** |

---

## 4. Rencana batch berikutnya (kalau owner mau lanjut)

1. **Anti-fitur grup lengkap** (42 nama): `antilinktt/ig/fb/ytch/capcut/ch`,
   `antiforward`, `antivirtex`, `antitagsw`, `antitagadmin`, `antiswgc`,
   `antivoicechat`, `antiobrolansuara`, `antiphoto/video/sticker` — satu
   middleware di `index.js`, sakelar per grup di `lib/database.js`.
2. **Game tambahan** (40): blackjack, catur 2 pemain online, werewolf,
   wordle, monopoli, hangman — pola sama seperti `.uno` (sesi + gambar kode).
3. **Downloader** (19): terabox, pixeldrain, videy, applemusic, capcut.
4. **AI generatif `toX`**: baru bisa setelah ada key API gambar berbayar
   (mis. Pollinations Pro/Replicate/Ideogram) — tinggal colok ke `.txt2img`.

---

## 5. Catatan soal TikTok @zireku.com

Profil **tiktok.com/@zireku.com** tidak bisa dibaca otomatis: TikTok membalas
halaman CAPTCHA/Cloudflare untuk permintaan non-browser (dicoba lewat fetch
langsung dan proxy teks, keduanya kosong). Jadi isinya tidak saya klaim.
Yang dipakai sebagai pembanding adalah **katalog web Zireku** (lebih lengkap
dan bisa diperiksa ulang: 1342 perintah, 28 kategori).

Sebagai gantinya, bot sekarang punya `.stalktiktok <username>` — kalau TikTok
mengizinkan, datanya keluar; kalau diblokir, bot bilang terus terang.
