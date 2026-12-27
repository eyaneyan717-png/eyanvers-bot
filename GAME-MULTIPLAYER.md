# GAME MULTIPLAYER — satu konsep, delapan game (rombakan putaran 54)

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
| 🐍 **ular** | 2–4 | `lempar` | harus tepat 100, ular/tangga, dadu 6 lempar lagi |
| 🎲 **ludo** | 2–4 | `lempar [bidak]` | jalur 52 kotak **dengan offset 13 per pemain** (papan asli), keluar pangkalan butuh 6, **3×6 = giliran hangus**, tangkap pion lawan (kotak ★ aman), kolom rumah harus tepat, 4 bidak rumah = menang |
| ♟️ **catur** | 2 | `gerak e2e4` · `O-O` · `nyerah` | memakai `lib/chess.js`: skak, skakmat, rokade, en passant, promosi, stalemate |
| 🃏 **uno** | 2–4 | `mp kartu merah5` · `mp ambil` · `mp warna biru` · `mp uno` | aturan resmi Mattel lewat `lib/uno2.js`: cocok warna/angka, **wild +4 hanya bila tak punya warna**, +2/skip/reverse (reverse 2 pemain = skip), **tanpa stacking**, **wajib bilang UNO** (lupa = +2 kartu), kartu tangan dikirim **DM** |
| ⭕ **tictactoe** | 2 | `mp pilih 5` | tiga sejajar, kotak terisi ditolak, papan penuh = seri |
| ✌️ **suit** | 2 | `mp pilih batu` | best of 3, pilihan dirahasiakan, seri diulang |
| 🎱 **biliar** | 2 | `mp tembak 45 8` | grup bola 1–3 vs 9–11, bola putih masuk = foul, bola 8 sebelum grup habis = kalah, fisika gesekan/pantulan/tumbukan dihitung server |
| 🏘️ **monopoli** | 2–4 | `lempar` · `mp beli` · `mp lewat` | papan 20 kotak, gaji lewat START, sewa otomatis, penjara 1 giliran, kesempatan, **bangkrut = keluar**, sisa 1 pemain menang |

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
mp beli / mp lewat   monopoli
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
node tools/uji-arena.js     # 86 cek: aturan tiap mesin + wasit + bebas poll
node tools/uji-mabar.js     # lobi & kartu menu (tetap hijau)
node tools/audit-tombol.js  # tidak ada tombol mati / poll
```

Cakupan `uji-arena.js`: ular (5 aturan), ludo (11), catur (7), uno (10),
tictactoe (3), suit (3), biliar (6), monopoli (9), wasit (24) — termasuk bukti
bahwa **tidak ada poll** di jalur multiplayer dan bahwa giliran yang lewat
waktu benar-benar dilewati.
