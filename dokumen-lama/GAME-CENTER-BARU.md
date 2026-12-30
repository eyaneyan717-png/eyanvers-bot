# GAME CENTER BARU + UNO ATURAN RESMI + VARIAN FLIP & NO MERCY (des 2026)

Permintaan pemilik bot: *"UNO tuh ampas — cari referensi yang pas, ganti/hapus
UNO lama, semua Game Center kayaknya harus dicari referensi, hapus yang lama
kecuali kuis."* Ini yang dikerjakan.

## 1. Keputusan besar

| | Sebelum | Sekarang |
|---|---|---|
| Game Center | 177 perintah game (taruhan, arcade, RPG, kartu/papan lama) | **1 game baru (UNO) + 43 game kuis/kata/logika** |
| Game lama | semuanya tampil di menu | **93 game dipensiunkan** (tidak dihapus) |
| UNO | tombol/nomor indeks, aturan salah (stacking dianggap sah, +4 bebas, tanpa UNO call), bot terlalu pintar | **ditulis ulang**: aturan resmi Mattel, main lewat DM pakai *nama kartu*, bot 3 tingkat |
| Varian UNO | tidak ada | **3 varian**: klasik 108 kartu, **FLIP!** 112 kartu dua sisi, **Show 'em NO MERCY** 168 kartu |

Game yang dipensiunkan **tidak dihapus**: file + riwayat git tetap ada, hanya
`hidden = true` (hilang dari menu/katalog) dan `pensiun = true` (kalau masih
diketik, bot menjawab penjelasan + menawarkan pengganti). Daftar lengkapnya:
`arsip-game-lama/DAFTAR.md`. Dokumen & audit UNO lama:
`arsip-game-lama/UNO-CATATAN-lama.md`, `arsip-game-lama/audit-uno-lama.js`.

Cara menghidupkan satu game lagi: tambahkan namanya ke `DIPAKAI` di
`lib/game-center.js` (atau ke `KUIS`/`BARU`).

## 2. Referensi yang dipakai

- **Aturan resmi Mattel** (instruction sheet 2001/2009/2023/2025):
  - cocokkan **warna** atau **angka/simbol**; Wild selalu boleh
  - **Wild +4 hanya sah** kalau tangan tidak punya kartu berwarna aktif
  - **+2 / Skip / Reverse** = pemain berikutnya ambil & kehilangan giliran
  - **Reverse dengan 2 pemain = Skip**
  - **tidak ada stacking** (house rule) — kartu pembuka harus kartu angka
  - sisa 1 kartu **wajib bilang UNO**, kalau tidak kena 2 kartu
  - tumpukan habis → tumpukan buang dikocok ulang
  Sumber: [fundexgames](https://www.fundexgames.com/uno-wild-card-rules-explained/),
  [justwebworld](https://justwebworld.com/uno-rules/),
  [gamesrulesexplained](https://gamesrulesexplained.com/uno/cards/),
  [Mattel PDF](https://service.mattel.com/instruction_sheets/10020-SN70_G1_4XN_IS_Uno.pdf)
- **wuno-bot** (bot WA UNO populer): main di DM, kartu ditulis dengan nama
  (`red0`, `wilddraw4 blue`), perintah pendek (`p`, `d`, `cards`).
  Sumber: [reacto11mecha/wuno-bot](https://github.com/reacto11mecha/wuno-bot)
- **Bot UNO Telegram** (devilop239): lobby setting (tangan 7, draw stack
  dengan tantangan), mode Classic/Fast, rematch.
  Sumber: [devilop239/uno-webappp](https://github.com/devilop239/uno-webappp)

## 3. Cara main UNO baru

**Di grup** (lobby & informasi):

```
.uno start              buka lobby
.uno join               teman gabung
.uno mulai              host membagikan kartu (7 per pemain)
.uno start bot          langsung lawan 1 bot (normal)
.uno start bot 2 easy   2 bot, tingkat mudah (easy | normal | master)
.uno status             keadaan meja (tanpa membuka kartu siapa pun)
.uno stack on|off       house rule stacking (default OFF = aturan resmi)
.uno stop               host/owner menghentikan game
```

**Di DM bot** (kartu & aksi — rahasia):

```
.uno kartu              lihat kartu tangan
.uno p merah5           mainkan kartu merah 5
.uno p biru +2          mainkan +2 biru
.uno p hijau skip       mainkan skip hijau
.uno p balik kuning     mainkan reverse kuning
.uno p wild             mainkan wild, lalu .uno warna biru
.uno p +4 biru          wild +4 sekaligus pilih warna
.uno p merah5 uno       sekalian bilang UNO
.uno d                  ambil 1 kartu
.uno lewati             lewati giliran (setelah ambil)
```

Kartu **tidak pernah** dikirim ke grup — grup hanya menerima jalannya
permainan (kartu pembuka, siapa main apa, warna aktif, sisa kartu semua
pemain, giliran, dan siapa menang).

## 3b. Varian: UNO FLIP! & Show 'em NO MERCY

Pilih varian saat membuat lobby (boleh digabung dengan bot):

```
.uno start                 -> klasik 108 kartu
.uno start flip            -> UNO FLIP! 112 kartu (Terang / Gelap)
.uno start nomercy         -> UNO Show 'em NO MERCY 168 kartu
.uno start flip bot 2      -> FLIP lawan 2 bot
.uno start nomercy bot     -> No Mercy lawan 1 bot
```

### FLIP (instruction sheet UNO FLIP!)

| | Sisi TERANG | Sisi GELAP |
|---|---|---|
| warna | merah / kuning / hijau / biru | **pink / teal / oranye / ungu** |
| angka | 1-9 (2×) | 1-9 (2×) |
| tarik | **Draw One** (2×/warna) | **Draw Five** (2×/warna) |
| lewati | Skip (2×/warna) | **Skip Everyone** (2×/warna) |
| balik | Reverse (2×/warna) | Reverse (2×/warna) |
| khusus | **Flip** (2×/warna), Wild 4×, **Wild Draw Two** 4× | Flip (2×/warna), Wild 4×, **Wild Draw Color** 4× |

- **Kartu FLIP membalik SEMUA kartu**: tumpukan buang, tumpukan sisa, dan
  seluruh kartu di tangan semua pemain (kartu yang baru dimainkan tetap jadi
  kartu teratas). Warna aktif tidak berubah.
- **Wild Draw Two / Wild Draw Color hanya sah** kalau tangan tidak punya kartu
  berwarna aktif (sama seperti aturan +4). Bot langsung menolak yang ilegal,
  jadi tidak perlu challenge manual.
- **Wild Draw Color**: pemain berikutnya menarik **terus** sampai dapat warna
  yang dipilih (kartu wild tidak dihitung), lalu kehilangan giliran.
- **Draw Five** hanya ada di sisi gelap; **Draw One** menggantikan +2.
- Nama kartu ikut sisi: saat sisi gelap, warna ditampilkan sebagai
  **pink / teal / oranye / ungu** (merah→pink, hijau→teal, kuning→oranye,
  biru→ungu). Pemain boleh mengetik nama warna gelap itu, misalnya
  `uno p pink draw five` atau `uno p teal skip semua` — hasilnya sama.

### Show 'em NO MERCY (168 kartu, 2-6 pemain)

Isi dek per warna (30): 0 (1×), 1-9 (2×), Skip (2×), Reverse (2×), **+2** (2×),
**+4** (2×), **Buang Semua** (2×), **Skip Semua** (1×). Ditambah 48 kartu wild:
**Wild** 8×, **Wild Reverse +4** 12×, **Wild +6** 12×, **Wild +10** 8×,
**Wild Color Roulette** 8×.

| Aturan | Perilaku di bot |
|---|---|
| **Stacking** | kartu tarik baru harus **≥ nilai kartu tarik terakhir** (`+2 ← +2/+4/+6/+10`, `+4 ← +4/+6/+10`, `+6 ← +6/+10`, `+10 ← +10`). Kartu **wild tarik** (Wild Reverse +4 / +6 / +10) boleh menumpuk di atas apa pun. Gagal menangkis = ambil **seluruh akumulasi**. |
| **Mercy** | tangan mencapai **25 kartu = gugur** (dikeluarkan dari meja, tercatat di rekap). Pemenang = tangan habis **atau** lawan habis semua. |
| **7** | wajib tukar tangan. Tanpa argumen: otomatis dengan pemain yang kartunya paling sedikit. Bisa pilih: `uno p merah7 lawan 2`. |
| **0** | semua pemain menyerahkan tangan ke pemain berikutnya **searah putaran**. |
| **Buang Semua** | membuang semua kartu sewarna dari tangan sekaligus. |
| **Skip Semua** | semua pemain lain dilewati, pemain yang sama main lagi. |
| **Tarik** | kalau tidak punya kartu cocok: menarik **terus sampai dapat** kartu yang bisa dimainkan, lalu kartu itu **wajib** dimainkan. |
| **Roulette warna** | pemain berikutnya memilih warna, lalu menarik terus sampai dapat warna itu. |

Contoh ketikan (semua di DM):

```
uno p merah +2          uno p merah +4         uno p wild +6 hijau
uno p wild +10 biru     uno p roulette warna   uno p buang semua merah
uno p hijau skip semua  uno p merah draw one   uno p hijau draw five
uno p wild draw 2       uno p wild draw color biru
uno p merah7 lawan 2    uno d                  uno kartu
```

Catatan penulisan kartu: **`+4 biru`** = wild +4 warna biru (klasik), sedangkan
**`merah +4`** = +4 berwarna merah (No Mercy). Posisi warnanya yang menentukan.

### Gambar varian

Tiga gambar asli (bukan hasil AI) ada di `assets/games/`:

| Varian | File | Isi gambar |
|---|---|---|
| klasik | `uno-klasik.jpg` | foto kartu UNO klasik + tumpukan dek |
| FLIP! | `uno-flip.jpg` | poster resmi "Flip to the Dark Side" (sisi terang & gelap) |
| No Mercy | `uno-nomercy.jpg` | foto kartu +2/+4/wild reverse +4/+6/+10 + kotak dek |

- Banner otomatis dikirim saat lobby/permainan dibuat: `.uno start`,
  `.uno start flip`, `.uno start nomercy` (termasuk varian `bot`).
- `.uno varian` mengirim **ketiga gambar** sekaligus + ringkasan cara mulai.
- Kalau file gambar hilang atau gagal diunggah, bot **tetap** membuat lobby dan
  mengirim teks — tidak error, tidak diam.
- Sumber & catatan lisensi tiap gambar: `assets/games/SUMBER-GAMBAR.md`.

### Gambar kartu (tangan pemain)

Selain banner varian, **setiap kartu punya gambar sendiri** — jadi kartu tangan
dikirim sebagai gambar, bukan cuma daftar teks:

- 231 gambar di `assets/kartu/`, semuanya **digambar dari kode** (SVG → PNG
  lewat `sharp`), bukan hasil AI: angka 7 ya 7, kartu +10 ya +10.
  - `classic/` 54 kartu (0-9, skip, balik, +2 per warna + wild & wild +4)
  - `flip-terang/` 54 kartu (draw one, flip, wild draw 2 …)
  - `flip-gelap/` 54 kartu (warna pink/teal/oranye/ungu, draw five, skip semua,
    wild draw color) — kode hasil balik, sama persis dengan yang dipakai mesin
  - `nomercy/` 69 kartu (+2/+4/+6/+10, wild reverse +4, roulette warna,
    buang semua, skip semua)
- Ukuran 220×330 px, ±4 KB per kartu; total folder ±1,1 MB.
- `lib/kartu-gambar.js` menyusun **montase** (5 kartu per baris) memakai `sharp`
  yang memang sudah jadi dependensi bot.
- DM: setiap update tangan (`uno kartu`, setelah main kartu, setelah ambil)
  dikirim sebagai **gambar tangan + caption daftar kartu**.
- Grup: **tidak pernah** menerima gambar tangan (tetap rahasia). Yang ada di
  grup hanya `uno meja` — gambar 3 kartu teratas di meja + rekap.
- Kalau `sharp`/aset hilang, bot otomatis kembali ke teks biasa (tidak error).
- Mau gambar baru/ganti desain: `node scripts/buat-kartu.js` (sekali jalan).

## 4. Yang benar-benar diuji (bukan klaim)

```
AUDIT_MODE=1 node audit-uno-baru.js     -> 89 cek, SEMUA LULUS
AUDIT_MODE=1 node audit-uno-varian.js   -> 75 cek, SEMUA LULUS
AUDIT_MODE=1 node audit-uno-gambar.js   -> 44 cek, SEMUA LULUS (banner varian)
AUDIT_MODE=1 node audit-uno-kartu.js    -> 36 cek, SEMUA LULUS (231 kartu + tangan)
```

Cakupannya:

1. **Dek**: 108 kartu, 1× angka 0 per warna, 2× angka 1-9, 8× skip/balik/+2,
   4 wild, 4 wild +4.
2. **Penerjemah ketikan**: `merah5`, `red5`, `5 merah`, `biru +2`, `+4 biru`,
   `hijau skip`, `merahskip`, `balik kuning`, `wild +4 hijau`, `r7`,
   `kartu merah 7` → kode kartu benar; **bolak-balik 108/108 kartu** bisa
   ditulis lalu dibaca lagi sama persis (bug lama: kartu aksi gagal).
3. **Aturan**: cocok warna/angka; wild selalu boleh; **+4 ditolak** kalau
   masih punya kartu sewarna; +4 sah kalau hanya punya angka sama beda warna.
4. **Kartu pembuka**: 25 game berturut-turut selalu kartu angka.
5. **Efek**: +2 → lawan ambil tepat 2 & kehilangan giliran; skip; balik 2
   pemain = skip; balik 3 pemain membalik arah (giliran ke pemain terakhir).
6. **Wild**: kartu belum masuk meja & warna belum ditentukan sebelum dipilih;
   setelah pilih warna, warna aktif & isi meja benar; grup diberi tahu.
7. **UNO call**: lupa bilang UNO → **langsung ambil 2**; kalau bilang → aman.
8. **Stacking**: default mati (+2 atas +2 tidak menumpuk +4, korban memang
   sudah kehilangan giliran); kalau `stack on`, +2 ditangkis +2 → tumpukan +4
   dan yang tidak menangkis mengambil semuanya.
9. **Ambil**: kartu tidak cocok → giliran pindah; kartu cocok → giliran tetap
   & boleh langsung dimainkan; tumpukan habis → buang dikocok ulang.
   Kartu yang diambil **tidak dibocorkan ke grup**, hanya ke DM pemain.
10. **Menang**: tangan habis → selesai, grup diberi tahu, tidak bisa main lagi.
11. **DM/GRUP**: grup tidak pernah menerima daftar kartu siapa pun.
12. **Bot**: master menyimpan wild/+4; easy tidak pernah memilih kartu ilegal;
    dua bot bisa menyelesaikan permainan (46 langkah, ada pemenang).
13. **Game Center**: 93 game lama pensiun, kuis tetap hidup, `.uno` = versi
    baru, pesan pensiun menawarkan pengganti, katalog bersih dari game lama.
14. **Command**: `.uno start` / `join` / `mulai` / `stop` (host saja), aksi
    kartu di grup ditolak & diarahkan ke DM, `.uno kartu` di DM, `start bot 2
    easy` membuat 2 bot mudah.

### Yang diuji khusus varian (`audit-uno-varian.js`, 75 cek)

1. **Dek FLIP 112**: tidak ada angka 0, tidak ada +2/+4 berwarna; Draw One,
   Skip, Reverse, Flip masing-masing 8; Wild 4 & Wild Draw Two 4.
2. **Peta sisi**: `RD1→RD5`, `GS→GK`, `W2→WDC`, dan **balik dua kali kembali
   ke asal untuk semua 112 kartu**.
3. **Dek NO MERCY 168**: 30 kartu per warna (0 satu, 1-9 dua, +2/+4/Buang
   Semua dua, Skip Semua satu) + 48 wild (8/12/12/8/8).
4. **Nama kartu**: **seluruh 112 + 168 kartu** bisa ditulis lalu dibaca lagi
   sama persis; 12 ketikan baru (`merah draw one`, `wild +6`, `merah +4`,
   `buang semua merah`, …) diterjemahkan ke kode yang benar.
5. **FLIP membalik semuanya**: sisi jadi GELAP, tumpukan buang, tumpukan sisa,
   dan tangan lawan ikut dibalik; warna aktif tetap; sisi bisa dibalik lagi.
6. **Efek FLIP**: Draw One → lawan ambil 1 & lewat; Draw Five → ambil 5;
   Skip Everyone → pemain yang sama main lagi; Wild Draw Two ditolak kalau
   masih punya warna aktif, sah kalau tidak (lawan ambil 2); Wild Draw Color
   membuat lawan menarik sampai dapat warna pilihan.
7. **No Mercy stacking**: `+2 → +2` jadi total +4; `+2 → +4` boleh (jadi +6);
   `+4 → +2` ditolak; `wild +6` di atas `+2` boleh (wild tarik bebas);
   `+4` di atas `wild +10` ditolak; yang gagal menangkis mengambil **semua**.
8. **Mercy**: pemain 25 kartu gugur (permainan lanjut, tercatat di rekap);
   kalau lawan terakhir gugur, pemain yang tersisa menang.
9. **Kartu 0 / 7 / Buang Semua**: tangan berpindah searah, tukar tangan dengan
   lawan pilihan (`lawan 2`), semua kartu sewarna terbuang.
10. **Tarik sampai bisa main**: menarik beberapa kartu sampai dapat yang cocok,
    giliran tetap, kartu hasil tarik bisa dimainkan.
11. **Roulette warna**: lawan menarik sampai dapat warna pilihan.
12. **Command**: `.uno start flip`, `.uno start nomercy`, `.uno start nomercy
    bot 2` (langsung jalan dengan 2 bot), dan panduan memuat FLIP + NO MERCY.

Uji main penuh bot-vs-bot (3 varian × 3 kali, 4 bot): **semua selesai** —
klasik 22-88 langkah, FLIP 39-60 langkah, No Mercy 21-47 langkah
(selalu berakhir lewat aturan mercy).

## 5. Hal kecil yang ikut diperbaiki

- `+4` bukan lagi "kartu bebas" — dicek ke tangan pemain, bukan cuma ke meja.
- Bot **selalu** bilang UNO saat kartunya tinggal 1 (dulu kena penalti terus
  sehingga permainan bot-vs-bot tidak pernah selesai).
- Ada jaring pengaman: kalau aksi bot ditolak karena alasan apa pun, bot ambil
  kartu lalu lewati — game tidak bisa macet selamanya.
- Properti pemain diseragamkan (`nama`), dulu campur `name` sehingga pesan grup
  bisa menulis "giliran *undefined*".
- `.stopgame` sekarang ikut menghentikan sesi UNO baru.

## 6. Belum dikerjakan (usul langkah berikutnya)

- Challenge Wild +4 / Wild Draw Two manual (versi "boleh curang tapi bisa
  ditantang") — sekarang bot menolak yang ilegal, jadi belum perlu.
- Skor poin varian (FLIP: draw color 60, wild draw 2 50; No Mercy: skor 1000)
  belum dihitung — baru "menang/kalah".

- Uang/hadiah pemenang & leaderboard UNO (perlu keputusan: berapa koin).
- Tantangan (challenge) Wild +4 manual — sekarang bot **menolak** +4 ilegal,
  jadi tantangan tidak diperlukan; kalau mau versi "boleh curang tapi bisa
  ditantang", itu perlu ditambahkan.
- Pengingat giliran otomatis (DM) kalau pemain diam terlalu lama.
- Menulis ulang game kartu/papan lain (catur, ludo, ular tangga) dengan
  referensi aturan resmi — sekarang statusnya pensiun.
