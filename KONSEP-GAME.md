# KONSEP GAME — mengikuti referensi game aslinya (putaran 56)

Permintaan pemilik bot: *"Kok konsep game aneh, nggak sesuai game. Jangan
diubah — konsepnya ikuti referensi game-nya."*

Jadi setiap game di arena sekarang mengikuti aturan baku game tersebut. Tidak
ada lagi aturan karangan sendiri. Tabel di bawah menyebut aturan mana yang
dipakai, apa yang sebelumnya **salah**, dan apa yang sekarang berlaku.

| Game | Referensi | Sebelumnya (salah) | Sekarang (sesuai referensi) |
|---|---|---|---|
| **Ular Tangga** | papan klasik 1–100 | mulai dari kotak 0 (luar papan) + dadu 6 dapat lempar lagi | mulai **kotak 1**, satu lemparan satu langkah (**tidak ada bonus 6** — itu aturan Ludo), harus **tepat 100** |
| **Ludo** | Ludo standar: jalur 52, pintu masuk tiap 13, kolom rumah 5, 8 kotak aman | kolom rumah 6 kotak; makan bidak & sampai rumah **tidak** memberi bonus; bidak sendiri boleh ditumpuk | kolom rumah **5** (rumah di langkah ke-56); **bonus lemparan** dari dadu 6, dari **memakan** bidak, dan dari **sampai rumah**; 3×6 → 6 ketiga hangus; tidak boleh mendarat di bidak sendiri; 8 kotak aman (4 pintu + 4 bintang) |
| **Catur** | FIDE (lewat `lib/chess.js`) | — | skak, skakmat, rokade, en passant, promosi, stalemate, materi tidak cukup |
| **UNO** | aturan resmi **Mattel** (lewat `lib/uno2.js`) | — | cocok warna/angka; **wild +4 hanya bila tak punya warna aktif**; +2/skip/reverse menghukum pemain berikutnya; reverse 2 pemain = skip; **tanpa stacking**; **wajib bilang UNO** (lupa +2 kartu); kartu pembuka kartu angka; tangan habis = menang |
| **TicTacToe** | permainan papan 3×3 | — | tiga sejajar menang, kotak terisi ditolak, papan penuh seri |
| **Suit** | batu-gunting-kertas | — | pilihan dirahasiakan, best of 3, seri diulang |
| **Biliar** | **BCA 8-Ball** | 3 bola lawan 3 bola + bola 8 (bukan 8-ball) — **halaman SOLO juga** memakai 2-vs-2 | **15 bola objek + bola putih**: padat 1–7 vs strip 9–15 + bola 8; **break** sah bila ada bola masuk atau ≥4 bola menyentuh bantalan; **meja terbuka** setelah break; grup ditentukan saat bola pertama masuk sah; **foul** (putih masuk, tidak kena bola, bola pertama bukan grupnya, bola 8 disentuh lebih dulu) → lawan **bola di tangan**; bola 8 masuk saat break **dikembalikan** (bukan kalah); bola 8 sebelum grup habis = **kalah**, setelah habis = **menang** |
| **Monopoli** | **Monopoli standar (Hasbro)** | papan karangan 20 kotak | **papan 40 kotak**: 22 jalan (8 grup warna), 4 stasiun, 2 perusahaan, 3 Kesempatan, 3 Dana Umum, 2 pajak, penjara, bebas parkir, masuk penjara; uang awal **1500**, lewat START **+200**; **sewa 2×** kalau grup warna lengkap; stasiun **25/50/100/200**; perusahaan **4×/10× dadu**; rumah **harus merata**, **hotel setelah 4 rumah**; **gadai** (½ harga, sewa mati, tebus +10%); **penjara** (dadu kembar maks 3 giliran atau denda **50**); **3× dadu kembar → penjara**; menolak membeli → **lelang**; bangkrut = keluar, sisa satu menang |

## Perintah aksi (menyesuaikan game)

| Game | Aksi |
|---|---|
| ular · ludo | `lempar` · `lempar 2` (pilih bidak) |
| catur | `gerak e2e4` · `gerak O-O` · `nyerah` |
| uno | `mp kartu merah5` · `mp ambil` · `mp warna biru` · `mp uno` |
| tictactoe | `mp pilih 5` |
| suit | `mp pilih batu\|gunting\|kertas` |
| biliar | `mp tembak <sudut> <kekuatan>` · `mp taruh <x> <y>` (setelah foul / bola di tangan) |
| monopoli | `lempar` · `mp beli` · `mp lewat` · `mp tawar <nominal>` · `mp bangun <kotak>` · `mp jual <kotak>` · `mp gadai <kotak>` · `mp tebus <kotak>` · `mp bayar` (denda penjara) |

## Yang SENGAJA disederhanakan (dinyatakan jujur)

| Hal | Alasan |
|---|---|
| **Biliar: tidak ada panggilan lubang (call shot)** | Fisika dihitung server dengan sudut & kekuatan; memanggil lubang akan menyulitkan pemain karena hasil pantulan tidak bisa diprediksi persis. Aturan BCA menganjurkan call shot, jadi ini **penyederhanaan**, bukan aturan resmi. |
| **Biliar: bola melompat (jump) & massé tidak ada** | Model fisika 2D sederhana (gesekan, pantulan, tumbukan). |
| **Biliar: bola yang sah masuk tapi putih juga masuk = foul** | Sudah sesuai BCA: foul membuat lawan dapat bola di tangan. |
| **Monopoli: lelang memakai penawaran terbuka di chat** | Monopoli asli melelang dengan penawaran bergiliran; di chat dipakai satu putaran penawaran terbuka (siapa menawar tertinggi dan yang lain lewat). Hasilnya sama: harga pasar, bukan harga tetap. |
| **Monopoli: tidak ada kartu "menikah"/pinjaman rumah** | Bukan bagian dari aturan standar Hasbro. |
| **Ular tangga: tidak ada varian "dadu 6 lempar lagi"** | Itu aturan Ludo; versi ini memakai aturan klasik satu langkah per lemparan. |
| **UNO: satu varian di arena (klasik 2–4 pemain)** | Varian FLIP! & Show 'em NO MERCY tetap tersedia di jalur lama `.uno start flip` / `.uno start nomercy` (10 pemain, lewat DM). |

## Uji yang menjaga aturan ini

`tools/uji-arena.js` — **114 cek**, semuanya mengacu ke aturan di tabel atas:

* ular: mulai kotak 1, tanpa bonus 6, tangga 2→23, ular 29→9, tepat 100
* ludo: jalur 52 & kolom 5, 8 kotak aman, bonus dari 6/makan/rumah, 3×6 hangus,
  tidak menumpuk bidak sendiri, langkah tepat ke rumah, 4 bidak menang
* catur: e2e4, langkah ilegal, skakmat (fool's mate), rokade, menyerah
* uno: 108 kartu, pembuka kartu angka, wild +4, penalti UNO, tangan habis
* tictactoe & suit: menang, seri, kotak terisi, best of 3
* biliar (arena & HTML solo): 16 bola, rack resmi (1 ujung, 8 tengah, sudut padat+strip),
  break sah, meja terbuka, foul → bola di tangan, taruh bola, 8 terlalu awal = kalah,
  8 setelah grup habis = menang, 8 saat break dikembalikan
* monopoli: 40 kotak, 22 jalan/4 stasiun/2 perusahaan, sewa 2×, tarif rumah,
  stasiun 25/50/100/200, perusahaan 4×/10×, rumah merata + hotel, gadai & tebus,
  penjara (kembar & 3× gagal), 3× kembar → penjara, lelang, bangkrut


## HTML mini SOLO — juga disamakan dengan referensi (Lanjutan 52)

Halaman solo (`commands/arcade.js`) dulu masih versi sederhana. Sekarang semuanya
memakai aturan game aslinya, dan logikanya satu sumber dengan uji Node.

| Game | Sebelumnya | Sekarang | Uji |
|---|---|---|---|
| 🐍 **Ular Tangga** | papan karangan, mulai kotak 1 | **papan kanonik Milton Bradley "Chutes and Ladders"** (tangga 1→38, 4→14, 9→31, 21→42, 28→84, 36→44, 51→67, 71→91, 80→100; ular 16→6 … 98→78) dan **mulai di luar papan** (kotak 0), harus tepat 100 | `uji-arena` |
| 🎲 **Ludo** | tanpa aturan 3×6, bidak sendiri boleh menumpuk | **3 dadu 6 = 6 ketiga hangus**, **tidak menumpuk bidak sendiri**, bonus lemparan dari 6/makan/sampai rumah, kolom rumah 5 & harus tepat | `uji-ludo-solo` 27 |
| 🧱 **Tetris** | potongan acak, putar gagal di tepi, tanpa hold/lock delay, hard drop tak dihitung | **7-bag randomizer**, antrean **3**, **hold**, **wall kick**, **ghost**, **lock delay 500 ms**, **soft +1 / hard +2 per sel**, skor 100/300/500/800 × level, game over block-out | `uji-tetris-inti` 39 |
| 🦖 **Dino** | hanya lompat, tanpa tunduk/burung, panduan menyebut fitur yang tidak ada | **Chrome Dino Runner**: lompat + **tunduk** (hitbox lebih pendek), kaktus kecil/besar (1–3) + **burung pterodaktil setelah 450** di 3 ketinggian, laju 6→13, skor 0,025/frame, **kilat tiap 100**, **siang ⇄ malam tiap 700**, rekor tersimpan | `uji-dino-inti` 35 |
| 🎱 **Biliar** | 2 bola lawan 2 bola | **8-ball BCA 15 bola** (lihat Lanjutan 51) | `uji-biliar-inti` 44 |
| 🏘️ **Monopoli** | papan karangan **20 kotak**, sewa 30% harga | **papan standar 40 kotak** dengan **tarif sewa resmi Hasbro**, data & fungsi sewa **sama dengan arena** (`lib/monopoli-inti.js`): grup 2×, stasiun 25/50/100/200, perusahaan 4×/10× dadu, 3× kembar = penjara, denda 50, rumah merata + hotel, 3 Kesempatan & 3 Dana Umum, bangkrut = kalah | `uji-monopoli-solo` 38 |

**Penyederhanaan yang dinyatakan jujur di halaman (bukan disembunyikan):**

| Hal | Status |
|---|---|
| Monopoli solo: **lelang properti & gadai** belum ada | tertulis di halaman: "Lelang properti & gadai belum ada di versi mini — tersedia di arena `main monopoli`" |
| Biliar: tanpa *call shot* & tanpa jump/massé | fisika 2D; tertulis di `KONSEP-GAME.md` |
| Dino: tanpa suara & tanpa tombol restart di kanvas | tombol restart ada di bawah kanvas + ketuk LOMPAT untuk mengulang |

**Alat uji baru:** `tools/uji-dom-mini.js` menjalankan **keenam halaman** di DOM
tiruan (tanpa browser): halaman harus muat tanpa error, semua tombol utama bisa
diklik, dan 120 frame animasi berjalan tanpa melempar. Ini menangkap bug nyata
seperti `LEBAR is not defined` dan `Ludo.hitungEnam is not a function` yang tidak
terlihat dari uji teks.
