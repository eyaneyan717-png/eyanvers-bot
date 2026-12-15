# UNO — mesin baru (mode bot + perbaikan bug)

## Kenapa ditulis ulang

| Masalah lama | Akibat | Sekarang |
|---|---|---|
| Tidak ada mode lawan bot | UNO tidak bisa dimainkan sendirian — harus mengumpulkan 2+ orang | `uno start bot` (1 bot), `uno start bot 2`, `uno start bot 3`, boleh ditambah `flip`/`nomercy` dan `pro`/`mudah` |
| Wild tanpa memilih warna menjalankan `discard.pop()` lalu menyisipkan kartu kembali ke tangan | **Kartu meja hilang** dan kartu di tangan **dobel** | Kartu baru dikeluarkan setelah warna dipilih; meja & tangan tidak berubah sebelum itu |
| Tumpukan ambil habis | Game mati di tengah dengan pesan "Kartu habis!" | Kartu buangan dikocok ulang otomatis (kartu meja tetap di tempatnya) |
| Kartu pembuka wild bisa keluar, bahkan efeknya tidak dihitung | Awal permainan kacau | Pembuka wajib angka & bukan wild; kartu kembar tidak ikut terbuang |
| `+2` di mode klasik tidak melewati giliran korban | Korban bisa main dua kali | Korban mengambil lalu gilirannya dilewati |
| Bot tidak pernah jalan setelah pemain manusia melangkah | Giliran menggantung | `jadwalkanBot()` dipanggil setiap kali giliran berpindah |
| `uno warna` menyimpan teks 'biru' sebagai warna | Warna aktif jadi string salah | Warna dinormalisasi ke kode `B/G/R/Y` (terima 'biru' atau 'B') |

## Perintah

```
uno start bot            lawan 1 bot (langsung mulai)
uno start bot 2 pro      lawan 2 bot, tingkat pro
uno start bot flip       varian flip melawan bot
uno start                lobby multiplayer
uno join / uno mulai     gabung & mulai
uno play 3               main kartu nomor 3
uno play wild merah      main wild + pilih warna
uno draw / uno pass      ambil / lewat
uno hand                 kirim ulang kartu ke DM
uno status               lihat meja
uno help                 aturan lengkap
```

## Audit

`AUDIT_MODE=1 node audit-uno.js` — 30+ pemeriksaan:
dek klasik 108 kartu, 7 kartu awal, pembuka bukan wild, cocok warna/angka,
skip, +2 ke korban, wild tanpa warna (bug lama), kocok ulang tumpukan,
game lawan bot selesai otomatis, stacking & eliminasi no mercy, flip membalik
kartu lawan.

Batas kejujuran: audit berjalan tanpa WhatsApp, jadi tampilan kartu di DM dan
tombol/panel tidak ikut teruji — itu tetap perlu dicek di HP.

## Perbaikan lanjutan — kartu tidak dibagi di DM (des 2026)

| Bug | Penyebab | Perbaikan |
|---|---|---|
| `.uno` / `.uno start` di chat pribadi berhenti di "LOBBY", kartu tidak pernah dibagi | lobby butuh pemain kedua, di DM tidak ada yang bisa `uno join` | di DM langsung dibuat meja lawan bot dan `begin()` dipanggil |
| `.uno join` di DM tidak berguna | pemain yang sama sudah terdaftar / lobby kosong | di DM `join` menambahkan bot lalu mulai |
| **`.uno mulai` di grup tidak memulai game** (padahal itu yang tertulis di pesan lobby) | `mulai` ikut tertangkap cabang "buat game baru", jadi hanya membalas "LOBBY SUDAH DIBUKA" | `mulai/go/gas/begin` ditangani lebih dulu, sebelum cabang buat-game |
| Kartu tidak sampai kalau jid pemain berbentuk `@lid` | `sendMessage(p.jid)` gagal untuk LID | kirim ke chat DM dulu, lalu jid tanpa akhiran perangkat, baru fallback |

Cara cepat main: `.uno start bot` (langsung), atau di DM cukup `.uno`.

## Perbaikan lanjutan — grup tidak bercerita & wild langsung dapat warna (des 2026)

| Keluhan | Penyebab sebenarnya | Perbaikan |
|---|---|---|
| "di grup **tidak ada informasi** saat permainan UNO jalan" | (1) efek dikirim **sebelum** baris "X memainkan ..." sehingga grup melihat "💥 kena +6" tanpa konteks; (2) gambar tangan bisa terkirim 2x; (3) kalau giliran tertahan di pemain manusia, bot **diam selamanya** — tidak ada satu pun pesan baru | satu pesan per langkah berisi `X memainkan <kartu>` + efek + `🎴 Meja` + `🎯 Giliran` + sisa kartu semua pemain; gambar tangan hanya untuk pemain yang sedang giliran & tidak dobel; bot menegur maks 2x (`⏳ Masih menunggu giliran …`) lalu berhenti |
| "wild UNO **langsung ada warna**, harusnya pemain yang tentukan" | hanya kartu **WF (wild flip)** yang dikecualikan dari blok pilihan warna (`&& !adalahFlip`), jadi warnanya dipaksa `FLIP_PAIR[warna lama]`. Wild lain (W/W4/WD6/WD10) sebenarnya sudah benar | semua kode wild (`W`, `W4`, `WF`, `WD6`, `WD10`) → `pendingWild` + pilihan warna (tombol/angka, bukan poll); `currentColor` tidak berubah & kartu belum masuk meja sebelum warna dipilih; selama menunggu, main kartu lain / draw / pass ditolak |
| bot main wild | bot selalu memilih `R`, dan `pendingWild` milik bot tidak pernah dibersihkan (bisa mengunci giliran) | bot memilih warna terbanyak di tangannya; `pendingWild` hanya dipasang untuk pemain manusia |
| kartu "6" tampil **+6** | kode mesin `Y6`/`R2` dipakai untuk angka **sekaligus** kartu serang, jadi angka 2/5/6 benar-benar menempel kartu ke lawan | kartu serang selalu berawalan `D`: `RD2`, `GD5`, `YD6`, `BD10`, `W4`; angka 2/5/6 tetap angka dan `drawValue` angka = 0 |
| no mercy tidak pernah selesai | kalau tumpukan habis & tidak ada kartu bisa dimainkan, bot "mengambil 0 kartu" berulang | game ditutup otomatis, pemenang = pemegang kartu paling sedikit |

### Kartu tangan: DM, bukan grup

Setelah sempat dipaksa tampil di grup (supaya tidak "hilang" saat DM gagal),
aturan sekarang:

| Keadaan | Kemana kartu dikirim |
|---|---|
| default (`uno privasi dm`) | **DM** masing-masing pemain; grup hanya dapat 1 baris "kartu dibagikan lewat DM" |
| DM gagal semua (nomor `@lid` / privasi ketat) | **grup**, dengan awalan `⚠️ DM gagal — kartu terpaksa dikirim di grup` (kartu tidak boleh hilang) |
| `uno privasi grup` | grup (sengaja diperlihatkan) |
| game berjalan di DM | DM itu sendiri |

Perintah tetap: `uno start bot [2]`, `uno start` / `uno join` / `uno mulai`,
`uno play <n>`, `uno play wild merah`, `uno warna <warna>`, `uno draw`,
`uno pass`, `uno hand`, `uno status`, `uno privasi grup|dm`, `stopgame`.

## Tombol giliran + info kartu keluar (des 2026)

### Tombol giliran + daftar bernomor — TANPA POLL

Poll dihapus total dari UNO (permintaan pemilik bot: anti poll). Sekarang setiap
giliran mengirim **satu pesan interaktif nativeFlow** (`sendInteractive` dengan
`{ tanpaPoll: true }`, jadi tidak ada poll yang ikut terkirim) yang berisi:

1. judul `🎴 UNO — giliran <nama>`
2. daftar **bernomor** `1️⃣ … 9️⃣` berisi aksi yang sah
3. hint `_Balas angkanya (mis. *1*) atau ketik perintahnya._`
4. tombol quick-reply dengan id perintah `.uno ...`

| Baris bernomor / tombol | Perintah yang dijalankan |
|---|---|
| `1️⃣ 🔴7 — kartu 4` (maks 5 kartu yang bisa dimainkan) | `.uno play 4` |
| `📥 Ambil kartu` / `📥 Ambil +6` | `.uno draw` |
| `⏭️ Lewati` | `.uno pass` |
| `🖐 Kartu saya (DM)` | `.uno hand` |
| `🎴 Meja (gambar)` | `.uno meja` |

Pilihan warna wild (W / W4 / WD6 / WD10) juga tanpa poll: 4 tombol
`🔴 merah` `🟡 kuning` `🟢 hijau` `🔵 biru` dengan nomor 1️⃣–4️⃣ →
`.uno warna <warna>`.

Cara memilih, dua-duanya jalan:

- **ketuk tombol** — id tombol dibaca `lib/panel.js` lalu dijalankan sebagai pengirimnya
- **balas angkanya** (`1`, `2`, `3`, …) — `lib/uno.js` menyimpan peta angka per chat
  (`simpanPanelUno`), dan `index.js` memeriksa `adaPanelUno(chat)` **sebelum** jalur
  angka menu, lalu mengisi `m.command/m.args` lewat `pilihAngkaUno(chat, angka)`

Aturan supaya tidak spam / tidak salah:

- panel hanya dikirim kalau giliran ada di **pemain manusia** (bot tidak butuh tombol)
- tidak dikirim ulang untuk giliran + isi tangan yang sama (`_panelKunci`)
- peta angka berumur **15 menit** (`PANEL_MS`) dan sekali pakai — panel baru
  mengganti panel lama, angka di luar daftar diabaikan (`null`)
- kalau pengiriman panel gagal, otomatis jatuh ke teks bernomor biasa
- batas 9 nomor per panel (1️⃣–9️⃣): **maks 5 kartu** + Ambil + Lewati + Kartu saya + Meja = 9
  (dulu 6 kartu membuat "Meja" terpotong)

Bukti: `node audit-uno.js` seksi 11 (20 cek) — tidak ada objek `poll` sama sekali
di seluruh keluaran UNO, tombol `.uno ...` lengkap, balas angka 1 → `uno play`,
angka pada baris "Ambil kartu" → `uno draw`, angka 9 → `null`, giliran bot tanpa
panel, wild → 4 tombol warna + angka 3 → `uno warna hijau`, `uno meja` → gambar.

### Rekap meja di tiap langkah (des 2026)

Permintaan pemilik bot: **setiap pesan langkah di grup wajib membawa rekap
meja**, bukan cuma potongan info. `lib/uno.js` sekarang punya `rekapText()`
yang dipakai `turnText()`, pesan pembuka, dan pesan `draw`/`pass`:

```
📋 *REKAP MEJA*
🎴 Kartu teratas: 🟢8 — warna aktif: 🟢 *hijau*
📦 Tumpukan: 87 kartu • kartu keluar di meja: 6
🎯 Giliran: *Eyan*
👥 ➡️ 👤 Eyan 6 kartu • ▫️ 🤖 Eyan-Bot 5 kartu • 🔥UNO! kalau sisa 1
```

- `➡️` = pemain yang sedang giliran, `▫️` = lainnya, `🤖` bot / `👤` manusia
- warna wild yang belum dipilih tetap ditulis `🌈 *belum dipilih*` (tidak menipu)
- kalau ada tumpukan +n yang menunggu, baris peringatan ditaruh **di atas** rekap
- sesudah `draw` giliran belum pindah, jadi ditambah baris
  `🎯 Giliran masih *Eyan* — N kartu bisa dimainkan.` sebelum rekap
- rekap juga muncul di `uno status` / `uno meja` karena keduanya memakai `turnText()`

Bukti: `node audit-uno.js` seksi 10 — 8 cek rekap (judul, kartu teratas + warna
aktif, tumpukan + kartu keluar, jumlah kartu **semua** pemain, penanda giliran,
rekap ikut di `draw`, di `pass`, dan di pesan pembuka).

### Info kartu yang dikeluarkan

Setiap langkah di grup sekarang membawa baris eksplisit:

```
👤 Eyan memainkan 🔴5
🗂️ Kartu dikeluarkan: 🔴5 • sisa tangan Eyan 6 kartu • total di meja 2

🎴 Meja: 🔴5 — warna aktif: 🔴 merah
🎯 Giliran: *Rina*

▫️ 👤 Eyan: 6 kartu
➡️ 👤 Rina: 7 kartu

📜 Riwayat kartu keluar: 🔴1 ← *🔴5*
```

`uno meja` mengirim **gambar** meja (4 kartu terakhir yang dikeluarkan, kartu
teratas dibingkai biru) + caption jumlah kartu keluar — jadi pemain baru yang
baru masuk bisa langsung melihat keadaan meja.

### Bug angka 4

Kunci simbol `4` dipakai untuk wild +4, sehingga kartu **angka 4** (mis. hijau 4)
tercetak `+4` — di teks maupun di gambar kartu. Sekarang `4` dihapus dari peta
simbol (`SIMBOL` di `lib/uno.js`, `UNO_SIMBOL`/`UNO_NAMA` di `lib/kartu.js`);
wild +4 ditangani cabang wild sendiri.
