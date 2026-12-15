# GAME CENTER BARU + UNO ATURAN RESMI (des 2026)

Permintaan pemilik bot: *"UNO tuh ampas — cari referensi yang pas, ganti/hapus
UNO lama, semua Game Center kayaknya harus dicari referensi, hapus yang lama
kecuali kuis."* Ini yang dikerjakan.

## 1. Keputusan besar

| | Sebelum | Sekarang |
|---|---|---|
| Game Center | 177 perintah game (taruhan, arcade, RPG, kartu/papan lama) | **1 game baru (UNO) + 43 game kuis/kata/logika** |
| Game lama | semuanya tampil di menu | **93 game dipensiunkan** (tidak dihapus) |
| UNO | tombol/nomor indeks, aturan salah (stacking dianggap sah, +4 bebas, tanpa UNO call), bot terlalu pintar | **ditulis ulang**: aturan resmi Mattel, main lewat DM pakai *nama kartu*, bot 3 tingkat |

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

## 4. Yang benar-benar diuji (bukan klaim)

```
AUDIT_MODE=1 node audit-uno-baru.js     -> 89 cek, SEMUA LULUS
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

- Uang/hadiah pemenang & leaderboard UNO (perlu keputusan: berapa koin).
- Tantangan (challenge) Wild +4 manual — sekarang bot **menolak** +4 ilegal,
  jadi tantangan tidak diperlukan; kalau mau versi "boleh curang tapi bisa
  ditantang", itu perlu ditambahkan.
- Pengingat giliran otomatis (DM) kalau pemain diam terlalu lama.
- Menulis ulang game kartu/papan lain (catur, ludo, ular tangga) dengan
  referensi aturan resmi — sekarang statusnya pensiun.
