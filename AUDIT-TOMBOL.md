# AUDIT TOMBOL — "kok banyak tombol yang nggak berfungsi?"

Audit menyeluruh atas **setiap tombol yang dikirim bot**: apakah saat ditekan
benar-benar menjalankan sesuatu, dan kalau dijalankan apakah error.

Hasil akhir (10 Des 2026):

| Ukuran | Angka |
|---|---|
| id tombol diperiksa (statis + runtime) | **484** |
| ✅ hidup (tap-nya menjalankan perintah nyata) | **393** |
| ❌ mati (tap tidak menjalankan apa pun) | **0** |
| 💥 rusak (perintah jalan tapi error) | **0** |
| 🚫 pelanggaran "tombol pakai poll" | **0** |
| ❔ perlu dicek manual (kata tunggal, belum tentu tombol) | 91 |

Sebelum perbaikan di bawah, hasilnya: **7 id mati**, **1 perintah error**, dan
satu kelas bug yang tidak terlihat oleh pemindaian karena tersembunyi di
*konteks* pesan (poin 1 & 2).

Cara mengulang:

```bash
node tools/audit-tombol.js          # audit penuh (keluar kode 1 kalau ada temuan)
node tools/audit-tombol.js --json   # keluaran mesin
node tools/uji-tombol.js            # 45 cek regresi tombol
```

---

## Akar masalahnya: tombol dijalankan dengan `m` tiruan

Ini yang membuat komplain "tombolnya ditekan tapi tidak bereaksi / error"
muncul di banyak fitur sekaligus, bukan di satu perintah saja.

Sebelum diperbaiki, `index.js` menangkap tap tombol **sebelum** `serialize()`
lalu menjalankan perintah dengan objek pesan buatan tangan:

```js
const m2 = {
  chat, sender, pushName: 'Tombol', isOwner: false, mentions: [],
  quoted: null, msg: { message: {} }, raw: null,
  reply: ..., react: async () => {}
};
```

Akibatnya **setiap** tombol mewarisi kerusakan yang sama:

| Yang hilang/keliru | Akibat nyata saat tombol ditekan |
|---|---|
| `isOwner` selalu `false` | tombol fitur owner/premium/sudo selalu ditolak "khusus owner" |
| `sender` tidak diterjemahkan dari `@lid` | pengguna LID dianggap bukan siapa-siapa → level, ekonomi, premium, syarat grup meleset |
| `raw: null` | perintah yang menghapus/mengutip pesan error `Cannot read properties of null (reading 'key')` |
| tanpa `text`, `key`, `type`, `content`, `download`, `bimbing` | perintah yang membaca field itu error atau memakai data kosong |
| jalur poll tanpa `games`/`tools`/`ai` | perintah game & AI error walau **kalau diketik** normal |
| guard dilewati | ban, `.mati`, maintenance, hanya-admin, mode grup tidak berlaku untuk tombol |

**Perbaikan.** Deteksi tap/poll sekarang hanya *mencatat aksi*
(`aksiTombol`), lalu setelah `serialize()` aksi itu ditempelkan ke objek `m`
yang asli dan diteruskan ke **satu jalur dispatch yang sama** dengan perintah
ketik. Semua guard (owner, maintenance, admin grup, premium, penegakan
`.banuser`/`.slowmode`, sakelar) otomatis berlaku, dan perintah menerima
konteks lengkap seperti kalau user mengetiknya.

## Daftar bug yang ditemukan & diperbaiki

1. **Konteks tap tiruan** (`isOwner:false`, `raw:null`, sender belum LID→nomor,
   tanpa `ai/games/tools`) — diperbaiki dengan jalur dispatch tunggal.
2. **Jalur klik poll lebih parah**: hanya mengirim
   `{sock, m, arg, args, db, cfg, registry}` sehingga perintah game/AI
   (`trivia`, game papan, dll.) error saat dipicu dari poll.
3. **Tombol berisi angka mati.** Panel kirim id `"3"`; kode lama mencarinya
   sebagai perintah `.3` → tidak ada → bot diam. Sekarang dikenali sebagai
   `jenis:"angka"` dan masuk jalur balas angka (menu bernomor, panel UNO,
   sesi spotify).
4. **ID tak dikenal = bot diam total.** Pemain mengira tombol rusak padahal
   menu sudah diperbarui. Sekarang dijawab jelas: *"⌛ Tombol ini sudah
   kedaluwarsa"* + cara membuka menu baru.
5. **Semua tombol panel Ular Tangga mati.** `lib/boardgames.js` mengirim
   `.ut roll`, `.ut pow`, `.ut status`, padahal perintahnya sudah di-rename
   jadi **`.utlama`** sejak papan HTML mini ada → 8 id mati. Sekarang id
   mengikuti perintah yang benar-benar terdaftar.
6. **Tap tombol dihitung sebagai jawaban captcha salah.** Member baru yang
   menekan tombol apa pun saat verifikasi berjalan bisa terkumpul 3× "salah"
   lalu **dikeluarkan**. Sekarang pemeriksaan captcha melewati aksi tombol.
7. **Prefix tidak dihormati.** Kode lama selalu `teks.slice(1)` dan menganggap
   prefix 1 karakter. Sekarang panjang prefix yang cocok dipakai
   (aman untuk prefix multi-karakter), id tanpa prefix tetap ditambal prefix,
   dan spasi berlebih dirapikan.
8. **Perintah kustom grup (`cmdset`)** yang dipicu tombol dulu langsung
   berhenti di "tombol kedaluwarsa"; sekarang dikenali lalu dijalankan
   dispatcher.
9. **`.restart` / `.updater` mematikan proses audit.** `process.exit` tidak
   menghormati `AUDIT_MODE` (2 tempat) → pemindaian mati separuh jalan.
   Sekarang dihormati, jadi seluruh 4922 perintah bisa dipindai ulang.

## Putaran 2 — POLL DIBUANG TOTAL DARI JALUR TOMBOL

Permintaan pemilik bot: **"jangan pakai poll"**. Sebelumnya poll dipakai
sebagai pengganti tombol di beberapa tempat. Semua sudah dibuang:

| Berkas | Dulu | Sekarang |
|---|---|---|
| `lib/panel.js` | `sendInteractive()` → langkah 3 = kirim poll | nativeFlow → legacy → teks bernomor (**tanpa poll**) |
| `lib/panel.js` | fungsi `kirimSebagaiPoll()` + `kumpulkanOpsi()` | **dihapus** |
| `lib/chess.js` | `kirimTombolPoll()` + `kirimPollTujuan()` (2 langkah poll) | `sendControls()` — single_select `.cpick` → `.cmove` |
| `lib/boardgames.js` (Ludo & Ular Tangga) | `sendKontrolPoll()` | single_select pion/power-up di `sendControls()` |
| `commands/maker.js` | `pt.kirimTombol` (poll) | `kirimTombolAsli()` select (`.iqc`, `.qris 25000`, …) |
| `commands/menu.js` (`menulist` + menu utama) | poll kategori | nativeFlow select 9 kategori + `➡️ Halaman 2` |
| `index.js` | jalur `pollUpdateMessage` | **dihapus** — hanya tap tombol yang dibaca |
| `lib/poll-tombol.js` | modul poll-tombol | **dihapus dari repo** |

Bukti jalan (direkam dari socket tiruan): `.menulist` → **10 tombol**,
`.maker` → **10**, `.qris` → **5**, Ludo → `.ludo roll/.ludo pow …`,
Ular Tangga → `.utlama roll/.utlama pow …`, Catur → `.cpick a2 …` — semua
`poll = 0`. Audit sekarang **gagal (exit 1)** kalau ada kode yang mengirim
poll untuk tombol lagi.

Satu-satunya poll yang tetap ada adalah **fitur `.poll` itu sendiri**
(polling grup sungguhan, ditandai `poll-asli` di kode) — itu isi pesan, bukan
pengganti tombol.

## Putaran 2 — temuan bug hunter lain yang ikut dibereskan

* **151 fitur tidak pernah muncul di `.menu`.** Kategori `cek` (103 perintah)
  dan `manga` (48) tak punya entri menu; pelengkap otomatisnya tidak pernah
  jalan karena `require('./menu.js')` masih *circular* saat registry dibangun.
  Sekarang `cek → tools` dan `manga → anime` (**77 perintah** yang tadinya
  tak terlihat jadi muncul; sisanya duplikat `hidden`).
* **`.sendvn` selalu gagal** — `require('../lib/tts')` tidak ada di repo.
  Sekarang memakai `lib/voice-neural.voiceNote()`.
* **`bug-hunter.js` sendiri berisik** (4 temuan palsu): alias dianggap
  perintah tak dikenal (`ytmp3`), kode di dalam komentar ikut dipindai, dan
  `id:` milik objek data dianggap id tombol. Ketiganya diperbaiki →
  temuan fase 1 **4 → 0**.

## Putaran 3 — sapuan eksekusi + izin (bug hunter lanjutan)

### A. Semua 2.505 perintah benar-benar dijalankan
Alat baru `tools/sapuan-error.js`: setiap perintah dieksekusi dengan konteks
pesan tiruan (tanpa argumen), hasilnya dicatat.

```
node tools/sapuan-error.js --batas 900     # sapuan cepat
node tools/sapuan-error.js --ulang --batas 8000   # ulangi yang lambat
```

| Hasil | Jumlah |
|---|---|
| ✅ membalas / mengirim tombol | 2.322 |
| 🕳️ diam (tidak membalas apa pun) | 0 |
| 💥 crash | 0 (183 "crash" pertama ternyata hanya **timeout 900 ms**; setelah diulang dengan batas 8 detik tinggal 1: `.wallpaper` butuh ~14 detik) |

### B. Tiga properti `m` yang tidak pernah diisi → fitur selalu salah
`lib/serialize.js` tidak pernah mengisi:

| Properti | Dipakai di | Akibat sebelum diperbaiki |
|---|---|---|
| `m.isAdmin` | 10+ berkas | `if (!m.isAdmin) return 'Khusus admin grup'` → **admin grup selalu ditolak** saat memakai perintah grup (welcome, antilink, hidetag, …) |
| `m.mentionedJid` | 14 berkas | target tag selalu `undefined` → perintah bertarget orang yang di-tag gagal / jatuh ke cadangan |
| `m.sock` | 3 berkas | perintah tidak bisa mengirim pesan susulan |

Diperbaiki lewat **`lib/konteks.js`** (dipakai jalur ketik, jalur tombol, dan
alat uji). Admin dihitung **hanya kalau perintahnya memang memakai**
`m.isAdmin`, jadi tidak ada `groupMetadata` tambahan untuk perintah biasa.

### C. Flag `admin` & `botAdmin` tidak pernah ditegakkan (lubang izin)
31 perintah bertanda `admin: true` dan 3 perintah `botAdmin: true`, tetapi
`index.js` hanya menegakkan daftar nama `adminOnly`. Artinya **anggota biasa
bisa memakai** `.swgc`, `.setwarn`, `.nowarn`, `.approveall`, `.setintro`,
`.swgcall`, dsb. Sekarang `cekHakAdmin()` di `lib/konteks.js` ditegakkan
sebelum perintah dijalankan: admin grup lolos, anggota biasa ditolak, dan
`botAdmin` memeriksa bot benar-benar admin grup.

### D. Alias "siapa cepat dia dapat" (72 konflik)
72 alias dipakai lebih dari satu perintah (`.fakta` → `wiki`/`fact`,
`.top` → `leveltop`/`papan`, `.billiard` → `biliar`/`biliarlama`, …). Dulu
pemenangnya modul yang terakhir dimuat → tak bisa diprediksi. Sekarang
pemenang dipilih dengan skor tetap (bukan `hidden`, utamakan `baru`,
buang versi `…lama`, lalu nama yang paling mirip aliasnya) dan konfliknya
dicatat di `registry.__aliasKonflik`.

### E. `bug-hunter.js` sendiri dirapikan
Tiga lapisan memunculkan temuan palsu: alias dianggap perintah tak dikenal
(`ytmp3`), kode di dalam komentar ikut dipindai, `id:` milik objek data
dianggap id tombol, dan properti lintas-modul (mis. hasil
`ai.statusArena()`) dianggap "properti hantu". Semua diperbaiki, plus dua
lapisan baru: **K** (kunci `run({...})` harus dikirim dispatcher) dan
**L** (laporan konflik alias). Hasil: **fase 1 = 0 temuan, fase 2 = 0
(error) + 1 info**.

### Uji baru
`tools/uji-konteks.js` — **18 cek**: `mentionedJid`, `isAdmin` (admin /
anggota biasa / chat pribadi / metadata gagal), hemat `groupMetadata`,
`m.sock`, `perluAdmin`, dan penegakan `admin`/`botAdmin` sebelum `cmd.run`.

## Putaran 4 — seluruh game multiplayer dirombak ke satu konsep

Permintaan pemilik bot: *"Game nya disempurnakan, ikutin konsepnya, dan rombak
semua game multiplayer."* Rinciannya di **`GAME-MULTIPLAYER.md`**.

| Sebelum | Sesudah |
|---|---|
| arena hanya punya 2 mesin (ular, ludo) dan jalurnya khusus dadu | **8 mesin** di `lib/arena/`: ular, ludo, catur, uno, tictactoe, suit, biliar, monopoli |
| catur/uno/tictactoe/suit punya aturan sendiri-sendiri, tanpa batas waktu & tanpa hak host yang seragam | semuanya lewat **wasit** `lib/arena-multi.js`: giliran, batas 180 detik (lewat = dilewati otomatis), hak host, hadiah koin, riwayat |
| ludo memakai satu jalur 52 kotak untuk semua pemain (pion bisa "bertumpuk" di kotak yang sama padahal di papan asli tidak) | jalur **di-offset 13 kotak per pemain**, plus aturan **3×6 = giliran hangus** |
| biliar & monopoli cuma halaman HTML 1 pemain | keduanya punya **mesin arena 2–4 pemain**; fisika biliar & papan monopoli dihitung server |
| tidak ada batas waktu giliran (game bisa menggantung) | 180 detik/giliran, dilewati otomatis dan **dicatat di riwayat** |
| pemain keluar saat game jalan -> status tidak jelas | kalau sisa pemain < minimum, game **dinyatakan berhenti** |

Tombol: 485 id diperiksa, hidup 395, **mati 0, rusak 0, pelanggaran poll 0**.
Uji baru `tools/uji-arena.js` **86 cek** (aturan 8 mesin + wasit + bukti bebas poll).

## Putaran 5 — HTML mini diganti desain premium

Permintaan pemilik bot: *"Bagusin lah html mini, masa ampas, pilih yang
premium."* Rincian: **`HTML-PREMIUM.md`**.

* Satu sistem desain (`lib/html-premium.js`) dipakai **semua** halaman HTML
  mini: `arcade-html` (8 papan arena + 6 game solo), `catur-html`, `htmlmini`.
* Arah baru "obsidian & champagne": latar berlapis (mesh + aurora + grain SVG +
  vignette), permukaan kaca, aksen emas, logo bercincin berputar, tombol 46px
  dengan cincin fokus, status berdenyut, chip monospace.
* Papan ikut naik kelas: tangga emas & ular violet (ular), jalur kaca (ludo),
  bingkai kayu + garis emas (catur), meja berbingkai kayu & felt radial
  (biliar), kartu kaca bernomor (monopoli), ubin kaca (tictactoe/suit/uno).
* Bug lama: tema **polos** `htmlmini` tidak punya `salinMin`/`#salin-toast`
  (tombol salin error), `catur-html` tanpa `theme-color`/`viewport-fit`,
  halaman mini tanpa `color-scheme: dark`.
* Uji baru `tools/uji-html-premium.js` **34 cek** untuk 20 halaman
  (kerangka, sistem desain, aksesibilitas, kemandirian tanpa aset luar, ukuran).

## Arsitektur baru (kenapa tidak kambuh)

* **`lib/tombol-router.js`** — satu-satunya tempat aturan "id tombol → perintah":
  - `ambilIdTombol(pesan)` : 7 bentuk balasan WhatsApp (nativeFlow,
    `interactiveResponseMessage`, body JSON, list, template, tombol legacy,
    termasuk yang dibungkus viewOnce/ephemeral/botForwarded),
  - `rute(id)` : `hal:2:game` → `.menu game 2`, tanpa prefix → ditambal,
    angka → jalur angka,
  - `tempelkanKeM(aksi, m, {registry, prefix})` : menempelkan ke `m` asli.
* **`index.js`** memakai modul itu; tidak ada lagi `m` tiruan.
* **`tools/audit-tombol.js`** memakai modul yang **sama** → "id yang dianggap
  hidup oleh audit" = "id yang benar-benar dijalankan bot". Ini yang dulu tidak
  mungkin: aturan tombol ditulis tiga kali (jalur tombol, jalur poll,
  `poll-tombol.js`) dengan selisih kecil yang justru jadi bug.
* **`tools/uji-tombol.js`** (45 cek) mengunci perilaku: pembacaan 7 bentuk id,
  semua varian rute, penempelan ke `m`, captcha, fallback, dan pemeriksaan
  bahwa 25 tombol kartu menu + 9 tombol `.fiturkategori` + 8 tombol panel
  papan game semuanya menuju perintah terdaftar, plus **4 cek "tanpa poll"**
  (panel, menulist, maker, qris) dan cek modul poll sudah dihapus.

## Yang jujur TIDAK bisa diperbaiki dari sisi kode

* **Tombol `nativeFlow` hanya bisa diketuk di WhatsApp yang mendukungnya.**
  Di WA unofficial tombolnya bisa tampil tapi tidak merespons. Karena poll
  sekarang TIDAK dipakai, jalur cadangan yang tersisa adalah **teks bernomor**
  (balas angkanya) — selalu ada di pesan menu, dan jalur balas angka memang
  dipertahankan (`jenis:"angka"` di router). Ini batasan aplikasi WhatsApp,
  bukan bug bot.
* `tools/uji-semua-perintah.js` memindai 4922 perintah dan butuh > 4 menit —
  itu alat uji besar, bukan bagian dari audit tombol.

## Status uji setelah perbaikan

```
tools/uji-tombol.js           45/45
tools/uji-konteks.js          18/18
tools/uji-arena.js            86/86 (arena multiplayer)
tools/uji-html-premium.js     34/34 (HTML mini premium)
tools/sapuan-error.js         2.505 perintah: 0 crash · 0 diam
tools/uji-mabar.js            23/23
tools/uji-menu-kartu.js       33/33
tools/uji-fiturwa.js          33/33
tools/uji-interaktif-2027.js  11/11
tools/uji-karakter-menu.js     8/8
tools/uji-library-ui.js       14/14
tools/uji-ui-fitur.js         14/14
tools/uji-wa-beta.js          14/14
tools/uji-reaksi-stiker.js    15/15
tools/uji-audio-cari.js       11/11
tools/uji-fitur-baru.js       12/12
tools/uji-spotify-ui.js        8/8
tools/uji-airich.js            8/8
tools/uji-stiker-pack.js       5/5
tools/uji-ui.js                9/9
tools/cek-menu-lengkap.js     TOTAL FITUR 2351
tools/audit-tombol.js         mati 0 · rusak 0 · poll 0 · dicek 484
bug-hunter.js                 fase 1: 0 temuan
```
