# GAME MULTIPLAYER — satu konsep, delapan game (aturan asli, putaran 56)

> **Putaran 56 — koreksi pemilik bot:** *"Kok konsep game aneh, nggak sesuai game.
> Konsep jangan diubah — ikuti referensi game-nya."* Semua peraturan di bawah
> sekarang mengikuti aturan baku game aslinya. Aturan karangan (papan monopoli
> 20 kotak, biliar 3-vs-3, ular mulai kotak 0 + bonus dadu 6, ludo kolom rumah 6)
> sudah dibuang. Rincian referensi + hal yang sengaja disederhanakan:
> **`KONSEP-GAME.md`**.

Permintaan pemilik bot: *"Game nya disempurnakan, ikutin konsepnya, dan rombak
semua game multiplayer."*

## 1. Konsep yang dipakai (dan sekarang berlaku untuk SEMUA game)

| Butir konsep | Artinya di bot |
|---|---|
| Bot = **wasit** | dadu, kartu, fisika, sewa, giliran, dan pemenang dihitung di server — bukan di HP pemain |
| **Lobi grup** | `main <game>` → `masuk` → `gas` (host) → aksi pemain |
| **Giliran jelas** | hanya pemain yang berhak bisa aksi; pemain lain ditolak dengan nama giliran |
| **Batas waktu** | tiap giliran 180 detik; lewat = dilewati otomatis & dicatat |
| **Papan** | `mp papan` mengirim kartu HTML berisi keadaan papan untuk semua pemain |
| **Tombol** | maksimal 3 per kartu, **tanpa poll** (permintaan pemilik bot), selalu ada jalan teks |
| **Penghargaan** | menang +250 koin, pemain lain +60, seri +100; menang/kalah dicatat di profil |
| **Jujur** | kalau sesuatu tidak bisa, bot bilang apa adanya (lihat bagian 4) |

## 2. Delapan game yang dirombak

Semua mesin ada di `lib/arena/`, wasitnya `lib/arena-multi.js`, tampilannya
`commands/multiplayer.js`.

| Game | Pemain | Aksi | Aturan yang ditegakkan |
|---|---|---|---|
| 🐍 **ular** | 2–4 | `lempar` | papan klasik **1–100, mulai kotak 1**, satu lemparan satu langkah (**tanpa bonus dadu 6** — itu aturan Ludo), ular/tangga, **harus tepat 100** |
| 🎲 **ludo** | 2–4 | `lempar [bidak]` | **Ludo standar**: jalur 52 kotak dengan pintu masuk tiap 13, keluar pangkalan butuh 6, **bonus lemparan** dari dadu 6 / memakan bidak / bidak sampai rumah, **3×6 = 6 ketiga hangus**, **8 kotak aman** (4 pintu + 4 bintang), **tidak boleh mendarat di bidak sendiri**, kolom rumah **5** kotak & harus tepat, 4 bidak rumah = menang |
| ♟️ **catur** | 2 | `gerak e2e4` · `O-O` · `nyerah` | memakai `lib/chess.js`: skak, skakmat, rokade, en passant, promosi, stalemate |
| 🃏 **uno** | 2–4 | `mp kartu merah5` · `mp ambil` · `mp warna biru` · `mp uno` | aturan resmi Mattel lewat `lib/uno2.js`: cocok warna/angka, **wild +4 hanya bila tak punya warna**, +2/skip/reverse (reverse 2 pemain = skip), **tanpa stacking**, **wajib bilang UNO** (lupa = +2 kartu), kartu tangan dikirim **DM** |
| ⭕ **tictactoe** | 2 | `mp pilih 5` | tiga sejajar, kotak terisi ditolak, papan penuh = seri |
| ✌️ **suit** | 2 | `mp pilih batu` | best of 3, pilihan dirahasiakan, seri diulang |
| 🎱 **biliar** | 2 | `mp tembak 45 8` · `mp taruh 60 90` | **8-ball BCA**: 15 bola objek (padat 1–7 / strip 9–15) + bola 8 di tengah rack; **break** sah = ada bola masuk atau ≥4 bola menyentuh bantalan; **meja terbuka**; grup ditentukan saat bola sah pertama masuk; **foul** (putih masuk / tidak kena / bola pertama bukan grup / 8 lebih dulu) → lawan **bola di tangan**; 8 saat break dikembalikan; **8 sebelum grup habis = kalah, sesudah habis = menang**; fisika server |
| 🏘️ **monopoli** | 2–4 | `lempar` · `mp beli` · `mp lewat` · `mp tawar 70` · `mp bangun 6` · `mp jual 6` · `mp gadai 6` · `mp tebus 6` · `mp bayar` | **Monopoli standar Hasbro**: papan **40 kotak** (22 jalan / 4 stasiun / 2 perusahaan / 3 kesempatan / 3 dana umum / 2 pajak), uang awal **1500**, lewat START **+200**, **sewa 2×** saat grup warna lengkap, stasiun **25/50/100/200**, perusahaan **4×/10× dadu**, rumah **merata** & **hotel setelah 4 rumah**, **gadai** (½ harga, sewa mati, tebus +10%), **penjara** (kembar maks 3 giliran / denda **50**), **3× kembar → penjara**, menolak beli → **lelang**, **bangkrut = keluar**, sisa 1 menang |

## 3. Perintah

```
main ular | main ludo | main catur | main uno | main tictactoe | main suit | main biliar | main monopoli
masuk            gabung lobi
gas              host memulai (giliran diundi)
lempar [2]       ular / ludo / monopoli
gerak e2e4       catur (gerak O-O · nyerah)
mp kartu merah5  uno (mp ambil · mp warna biru · mp uno)
mp pilih 5       tictactoe / suit
mp tembak 45 8   biliar
mp taruh 60 90  biliar: taruh bola putih setelah foul (bola di tangan)
mp beli / mp lewat / mp tawar 70 / mp bangun 6 / mp jual 6 / mp gadai 6 / mp tebus 6 / mp bayar   monopoli
mp papan         papan HTML
mp               status + tombol
mp lewati        lewati giliran sendiri
lagi             main ulang dengan pemain yang sama
tutup / mundur   tutup lobi (host/owner) / keluar
```

## 4. Yang BELUM masuk arena (dinyatakan jujur)

| Fitur | Status | Alasan |
|---|---|---|
| **Werewolf / Mafia / Spy / Family 100 / Susun Kata** | tetap di `lib/games.js` (sesi grup sendiri) | game sosial berbasis peran/rahasia yang sudah jalan; memindahkannya ke arena butuh fase malam–siang terpisah dan belum dikerjakan di putaran ini |
| **Mabar Dino** (`lib/mabar-dino.js`) | tetap terpisah | game balapan **real-time** (bukan giliran), konsep giliran arena tidak cocok |
| **Biliar versi HTML 1 pemain** (`lib/game-biliar.js`) | tetap ada sebagai halaman HTML | sekarang **ada dua**: halaman HTML (lawan bot, dimainkan di HP) dan **arena 2 pemain** (wasit bot). Fisika dipakai bersama |
| **Monopoli versi HTML 1 pemain** | tetap ada | sama seperti biliar: arena sekarang punya versi 2–4 pemain |
| **UNO standalone** (`.uno start`, DM) | tetap ada | jalur lama untuk 10 pemain & 3 varian (klasik/FLIP/No Mercy). Arena memakai varian klasik 2–4 pemain dengan wasit grup |

## 5. Uji

```
node tools/uji-arena.js     # 117 cek: aturan tiap mesin (sesuai referensi) + wasit + bebas poll
node tools/uji-mabar.js     # lobi & kartu menu (tetap hijau)
node tools/audit-tombol.js  # tidak ada tombol mati / poll
```

Cakupan `uji-arena.js` (117 cek): ular (6), ludo (13), catur (7), uno (10),
tictactoe (3), suit (3), biliar (9), monopoli (25), wasit (28), dokumen konsep (3)
— termasuk bukti bahwa **tidak ada poll** di jalur multiplayer, bahwa giliran
yang lewat waktu benar-benar dilewati, dan bahwa setiap game bisa dijalankan
lewat wasit arena.

Aturan yang SENGAJA disederhanakan (dinyatakan jujur, lihat `KONSEP-GAME.md`):
biliar tanpa *call shot* & tanpa jump/massé (fisika 2D), monopoli melelang
dengan penawaran terbuka satu putaran di chat.
