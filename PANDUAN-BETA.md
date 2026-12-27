# PANDUAN FITUR WHATSAPP BETA (bot Eyanvers)

Dokumen ini menjelaskan **cara pakai tiap fitur beta langkah demi langkah**,
apa yang harus dikirim, dan apa yang seharusnya muncul di HP.

Di dalam chat, panduan yang sama bisa dibuka kapan saja:

```
.wabeta                    → daftar + tombol
.wabeta panduan            → daftar panduan
.wabeta panduan stikerbunyi → panduan satu fitur
.wabeta tes                → UJI SEMUA FITUR (contoh dikirim ke chat)
```

---

## 0. Mulai dari sini: `.wabeta tes`

Perintah ini **mengirim contoh tiap fitur ke chat** lalu melaporkan hasilnya:

```
🧪 HASIL UJI FITUR BETA

✅ Reaksi stiker — stiker dikirim sebagai reaksi
✅ Stiker AI — stiker bertanda AI terkirim
⚠️ Stiker bersuara — butuh bahan: balas voice note lalu ketik .wabeta tes
✅ Teks sekali lihat — terkirim — buka pesannya
✅ Video loop — video diputar berulang
✅ Gambar mutu asli — 135 KB utuh
✅ Acara + kalender — cek tombol "Tambahkan ke kalender"
✅ Album — 3 media
✅ Kartu musik — kartu musik terkirim
```

Arti tandanya:
- ✅ = bot berhasil mengirim; periksa tampilannya di HP.
- ⚠️ = butuh bahan (mis. voice note untuk stiker bersuara).
- ❌ = ditolak server/gagal — alasannya ditulis di sebelahnya.

Kalau ✅ tetapi tampilannya sederhana, artinya **aplikasi WhatsApp penerima
belum mendukung fitur beta itu** — payload bot sudah benar.

---

## 1. `.reaksistiker` — reaksi pakai stiker

**Untuk:** menempelkan stiker sebagai reaksi ke pesan orang (bukan emoji).

**Langkah**
1. Tekan lama pesan yang mau di-reaksi → **Balas**.
2. Ketik `.reaksistiker` → dipakai stiker bawaan **keren** (tidak acak).
3. Mau pilih sendiri: `.reaksistiker ketawa`.
4. Lihat semua pilihan: `.reaksistiker daftar`
   (`keren, ketawa, kaget, baper, bintang, rajin, kaya, jago, imut, ngaji, nyanyi, belanja`).
5. Mau memakai **stiker milikmu**: kirim stiker sambil membalas pesan, caption `.reaksistiker`.

**Yang muncul:** stiker menempel di bawah/samping pesan target.
Kalau tidak menempel → HP belum dukung (fitur WA beta 2.26.46.5+).

Teknis: stiker dikirim sebagai `stickerMessage` + `messageContextInfo.messageAssociation`
(`associationType = 11` STICKER_ANNOTATION, `parentMessageKey` = pesan target) +
node stanza `<meta message_association_type="sticker_annotation"/>`.

---

## 2. `.stikerbunyi` — stiker bersuara

**Untuk:** stiker yang keluar suara saat ditekan.

**Langkah**
1. Balas **voice note** (paling stabil) → ketik `.stikerbunyi`.
   Hasil: stiker bawaan + suara voice note itu.
2. Mau stiker sendiri: balas **stiker** yang kamu mau sambil mengirim **voice note**
   dengan caption `.stikerbunyi`.
3. Tekan stikernya untuk memutar suara.

**Catatan penting**
- Suara wajib **Opus** (voice note WhatsApp). Kalau audionya MP3/M4A, bot tetap
  mengirim tetapi memberi peringatan: sebagian HP tidak memutar.
- Bot mengirim `stickerMessage.audioMessage` lengkap dengan `seconds` dan
  `waveform` (tanpa itu, sebagian HP tidak mau memutar) dan `ptt = false`.
- Stiker **tidak lagi acak**: urutannya stiker yang kamu kirim → stiker yang
  kamu balas → nama yang kamu tulis → `keren`.

---

## 3. `.stikerai` — stiker bertanda AI

1. Balas **gambar** atau **stiker**.
2. Ketik `.stikerai` → label bawaan "Stiker AI".
3. Mau label sendiri: `.stikerai kucing lucu`.

Teknis: `stickerMessage.isAiSticker = true` + `accessibilityLabel`.

---

## 4. `.sekaliteks` — teks sekali lihat

1. Ketik `.sekaliteks 0812xxxx nomor baruku`.
2. Penerima melihat pesan "sekali lihat"; setelah dibuka isinya hilang.
3. Kalau server menolak bentuk view-once, bot **mengirim teksnya** dengan tanda
   peringatan (tidak hilang-hilangan).

---

## 5. `.videoloop` — video auto-loop

1. Balas **video** atau **GIF**.
2. Ketik `.videoloop` (boleh caption: `.videoloop lucu banget`).
3. Video diputar berulang tanpa suara.

Teknis: `videoMessage.gifPlayback = true`.

---

## 6. `.gambarberkas` — gambar mutu asli

1. Balas **gambar**.
2. Ketik `.gambarberkas`.
3. Penerima menerima **berkas gambar** (byte utuh, tanpa kompresi WA).

Mau tetap sebagai foto biasa? Pakai kirim foto normal — kompresi WA tetap jalan.

---

## 7. `.acara` — acara + kalender

1. `.acara Mabar ML | 20:00 | Grup Eyanvers`
2. Format waktu yang diterima:
   - `20:00` → jam itu (hari ini; kalau sudah lewat, jadi besok)
   - `+90m` / `+2j` → 90 menit / 2 jam dari sekarang
   - `2026-12-31 20:00` → tanggal & jam pasti
3. Penerima menekan **Tambahkan ke kalender**. Pengingat otomatis 10 menit sebelum.

Teknis: `eventMessage` (nama, deskripsi, `startTime`/`endTime`, `reminderOffsetSec`, lokasi).

---

## 8. `.album` — album 2–10 media

1. Balas **satu foto**.
2. Ketik `.album [caption]`.
3. Bot mengirim `albumMessage` lalu media berurutan (jeda 350 ms) — foto
   pelengkap diambil dari aset bot supaya albumnya penuh.

---

## 9. `.musik` — kartu musik + lirik

1. `.musik melukis senja`
2. Bot mencari judul, artis, audio 30 detik, dan lirik → mengirim kartu musik.
3. Kartu musik masih eksperimental di WhatsApp. Mau **langsung dengar**:
   `.spotifylive melukis senja`.

---

## Yang TIDAK bisa (dan alasannya)

| Fitur | Kenapa tidak |
|---|---|
| Zaps | belum ada tipe pesan di protokol mana pun |
| Tema chat 2027 | belum ada tipe pesannya |
| Panggilan layar | itu lapisan panggilan (VoIP), bukan pesan |
| "Buka setelah dijawab" | butuh `encPayload`/`encIv` berkunci server WhatsApp |

Semua ini juga ditulis apa adanya di dalam `.wabeta`.

---

## Kalau ada yang tidak berfungsi

1. Jalankan `.wabeta tes` → lihat mana yang ❌ dan alasannya.
2. Pastikan bot baru di-restart setelah `git pull`:
   `pm2 restart eyanvers`
3. Kirim screenshot hasilnya; setiap kegagalan di sini sudah membawa alasan
   teknis (bukan "diam").

---

## 10. INTERAKTIF 2027 — `.interaktif`

Permukaan interaktif terbaru WhatsApp yang bisa dipakai bot:

```
.interaktif   → hub + panduan
.bar          → chat bar: baris tombol aksi cepat (atur: .bar set .menu | 🏠 Menu ; .wabeta | 🧪 Beta)
.bar reset    → kembalikan chat bar ke bawaan
.korsel       → kartu kategori bisa digeser, tiap kartu ada tombolnya
.korsel game ai anime   → pilih kategori sendiri
.tombol       → contoh semua jenis tombol (balas, URL, telepon, salin, lokasi)
.tombol 2     → set tombol kedua (salin, lokasi, balas)
.a2ui         → kartu A2UI (lapisan UI dalam chat generasi baru)
```

Batas WhatsApp: **maksimal 3 tombol** per pesan, korsel 2–10 kartu, dan setiap
kartu korsel **wajib** berfoto.

Belum bisa: Zaps, tema chat 2027 (warna bubble aplikasi), panggilan layar.
---

## 11. KATALOG LENGKAP 2026 → 2027 (`.fiturwa`, `.kuitansi`, `.htmlkartu`, `.jadwalkan`)

Daftar ini **dibangkitkan dari kode** (`lib/fitur-wa.js`, 55 entri), jadi tidak
mungkin berbeda dengan yang benar-benar jalan. Di chat, buka dengan:

```
.fiturwa                 ringkasan + 3 tombol (siap / sebagian / tidak)
.fiturwa 2027            hanya fitur 2027
.fiturwa siap            fitur yang benar-benar jalan
.fiturwa sebagian        jalan, tapi tampilan tergantung versi WhatsApp
.fiturwa tidak           di luar jangkauan bot + alasannya
.fiturwa tema            cari kata (tema, stiker, status, panggilan, …)
.fiturwa reaksistiker    detail satu fitur (id)
```

### Tiga perintah baru (putaran 41)

```
.kuitansi Pesanan Stiker | Paket 20 stiker | 15000 | 2
   → kartu rincian tagihan (interactiveMessage review_and_pay di dalam viewOnceMessage)
   → rincian saja, bot TIDAK menagih uang; pembayaran tetap di aplikasi/bank

.htmlkartu Judul | kalimat isi
   → kartu rich HTML (botForwardedMessage > richResponseMessage)
   → kalau tampil polos, HP penerima belum mendukung rich HTML

.jadwalkan 2j Selamat tahun baru 2027!
.jadwalkan 20:30 Rapat pagi
.jadwalkan 2027-01-01 09:00 Selamat tahun baru
.jadwalkan list            lihat antrean
.jadwalkan hapus 1         batalkan
   → penjadwal milik bot (resmi: jadwal dibuat DI APLIKASI), kirim otomatis
     selama bot hidup; antrean disimpan di db (bertahan setelah restart)
```

**Kenapa ada tiga status, bukan janji "semua bisa":**

- ✅ **siap** — perintah bot ada, encode-decode pesan sudah diuji.
- 🟡 **sebagian** — pesan terkirim utuh, tapi hasil di layar bergantung versi
  WhatsApp penerima, atau sebagian langkah tetap harus di aplikasi.
- ⛔ **tidak** — bukan soal malas: fiturnya **tidak berbentuk pesan**
  (antarmuka aplikasi, VoIP, kamera, tema bubble, batas server) atau butuh
  **kunci rahasia dari server WhatsApp** (`revealKey`, `stickerKey`).

Bidang yang tercatat: pesan, interaktif, grup, status, kamera, tema, tampilan,
akun, privasi, panggilan.

### Alat bukti di HP — `.ujipesan`

```
.ujipesan      kirim 5 bentuk sekaligus: tombol, daftar, korsel, poll, album
.ujipesan 3    satu bentuk saja (1 tombol · 2 daftar · 3 korsel · 4 poll · 5 album)
```

Bot melaporkan **✅/❌ per bentuk**. Kalau ada yang ❌ atau tampil polos, itu
batas **versi WhatsApp di HP kamu**, bukan bot mati — dan laporannya menyebut
bentuk mana persisnya. Batas WhatsApp: tombol maks 3/pesan, korsel 2–10 kartu
berfoto, album ≥ 2 media.

### Tabel lengkap

### Fitur 2026 — 47 entri

| | Fitur | Bidang | Perintah | Catatan teknis |
|---|---|---|---|---|
| ✅ | **Acara + RSVP + pengingat** | grup | `.acara` | eventMessage + reminderOffsetSec |
| ✅ | **@all mention** | grup | `.tagall` | bot menyebut semua anggota lewat mentions |
| ✅ | **Deskripsi grup berformat (bold/list/link)** | grup | `.setdesc` | bot mengirim teks berformat ke deskripsi grup |
| ✅ | **Chat bar baru (aksi cepat)** | interaktif | `.bar` | A2UI widget; fallback tombol nativeFlow |
| ✅ | **Carousel kartu geser** | interaktif | `.korsel` | carouselMessage, tiap kartu wajib berfoto |
| ✅ | **Tombol cta_call / cta_copy / send_location** | interaktif | `.tombol` | nativeFlow: quick_reply, cta_url, cta_call, cta_copy, send_location, single_select |
| ✅ | **Minta lokasi sekali ketuk** | interaktif | `.tombol` | tombol send_location |
| ✅ | **Reaksi pesan pakai stiker** | pesan | `.reaksistiker` | messageAssociation 11 (STICKER_ANNOTATION) + node <meta sticker_annotation> |
| ✅ | **Stiker bersuara (sound sticker)** | pesan | `.stikerbunyi` | stickerMessage.audioMessage + seconds/waveform |
| ✅ | **Stiker bertanda AI** | pesan | `.stikerai` | isAiSticker + accessibilityLabel |
| ✅ | **Teks sekali lihat (view once)** | pesan | `.sekaliteks` | viewOnceMessage > extendedTextMessage(viewOnce) |
| ✅ | **Video pendek auto-loop** | pesan | `.videoloop` | videoMessage.gifPlayback |
| ✅ | **Foto/video kualitas asli** | pesan | `.gambarberkas` | dokumen = byte utuh; opsi asli di editor milik aplikasi (WhatsApp Plus) |
| ✅ | **Album 2–10 media** | pesan | `.album` | albumMessage + media berurutan |
| 🟡 | **Poll: batas waktu, sembunyikan pemilih, edit 15 menit** | grup | `.poll` | bot mengirim poll; opsi lanjutan milik aplikasi |
| 🟡 | **Buat grup dari opsi poll** | grup | `.poll` | bot bisa membaca hasil poll; pembuatan grup tetap manual |
| 🟡 | **Pengingat ulang tahun kontak** | grup | `.ultah` | bot menyimpan tanggal sendiri di database |
| 🟡 | **Kartu A2UI / Bloks** | interaktif | `.a2ui` | perlu root([...]); render hanya di klien yang mendukung |
| 🟡 | **Kartu rincian tagihan (review & pay)** | interaktif | `.kuitansi` | interactiveMessage review_and_pay; pembayaran tetap di app |
| 🟡 | **Kartu rich HTML** | interaktif | `.htmlkartu` | botForwardedMessage.richResponseMessage (HTML dibatasi klien) |
| 🟡 | **Kartu musik + lirik** | pesan | `.musik` | musicMessage terkirim; render kartu tergantung versi klien |
| 🟡 | **Transkrip voice note** | pesan | `.transkrip` | bot bisa mentranskrip voice note lewat alat sendiri bila tersedia |
| 🟡 | **Reaksi stiker pada status** | status | — | statusStickerInteractionMessage butuh key status + stickerKey dari klien |
| 🟡 | **Reaksi pada postingan saluran** | status | — | butuh id server postingan saluran |
| ⛔ | **Badge WhatsApp Plus** | akun | — | milik langganan; tidak bisa dipalsukan (sudah dijelaskan ke owner) |
| ⛔ | **Banyak passkey + 2FA lebih kuat** | akun | — | pengaturan akun di aplikasi |
| ⛔ | **Backup awan WhatsApp 2 GB** | akun | — | layanan server WhatsApp |
| ⛔ | **Laporan aktivitas lewat email** | akun | — | email dari WhatsApp |
| ⛔ | **Username 6 karakter** | akun | — | dipesan lewat aplikasi |
| ⛔ | **Batas grup 1.500 anggota** | grup | — | batas server WhatsApp; bot hanya bisa menambah anggota |
| ⛔ | **Riwayat pesan untuk anggota baru** | grup | — | dijalankan server WhatsApp |
| ⛔ | **Dual camera (depan + belakang)** | kamera | — | fitur kamera aplikasi |
| ⛔ | **AI perluas foto ke 9:16** | kamera | — | butuh model Meta AI di aplikasi |
| ⛔ | **Panggilan dari WhatsApp Web** | panggilan | — | VoIP, bukan pesan |
| ⛔ | **Tamu tanpa akun di panggilan** | panggilan | — | VoIP + ruang tunggu |
| ⛔ | **Pesan "buka setelah dijawab"** | pesan | — | buildConditionalRevealMessage butuh encPayload/encIv + revealKey dari server WhatsApp |
| ⛔ | **Enkripsi pasca-kuantum** | privasi | — | lapisan kripto di library/server; tidak bisa diaktifkan bot |
| ⛔ | **Scam Alert** | privasi | — | deteksi di aplikasi |
| ⛔ | **Kontrol orang tua** | privasi | — | pengaturan akun |
| ⛔ | **Status untuk grup** | status | — | diposting dari aplikasi; tidak ada tipe pesan bot untuk status grup |
| ⛔ | **Status di saluran + like/reshare** | status | — | khusus admin saluran lewat aplikasi |
| ⛔ | **Analitik per-postingan saluran** | status | — | layar admin di aplikasi, bukan pesan |
| ⛔ | **Keyboard emoji/GIF/stiker desain baru** | tampilan | — | antarmuka aplikasi |
| ⛔ | **Navigation bar mengambang (Android)** | tampilan | — | antarmuka aplikasi |
| ⛔ | **Liquid Glass (iOS)** | tampilan | — | antarmuka aplikasi |
| ⛔ | **Kustomisasi tray reaksi** | tampilan | — | pengaturan aplikasi |
| ⛔ | **Tema chat (kategori & wallpaper)** | tema | — | warna bubble/wallpaper milik aplikasi; bot hanya bisa memberi tema kartu sendiri |

### Fitur 2027 — 8 entri

| | Fitur | Bidang | Perintah | Catatan teknis |
|---|---|---|---|---|
| 🟡 | **Tautan panggilan di Google Calendar/Outlook** | panggilan | `.acara` | bot bisa mengirim acara; tautan panggilan dibuat aplikasi |
| 🟡 | **Pesan terjadwal (10 menit–14 hari)** | pesan | `.jadwalkan` | pintasan jadwal 2.27.1.6; penjadwalan resmi dilakukan APP; bot memakai penjadwal sendiri (tetap jalan saat bot hidup) |
| 🟡 | **Animasi salju saat kirim ❄️** | tema | — | cukup kirim emoji ❄️; animasinya dijalankan aplikasi penerima (2.27.1.8) |
| ⛔ | **Zaps (foto/video instan 24 jam)** | kamera | — | belum ada tipe pesan di protokol; kamera khusus aplikasi |
| ⛔ | **Filter Zap (Retro, Prism, Kaleidoscope, …)** | kamera | — | pemrosesan gambar di aplikasi |
| ⛔ | **Screen call (tanya alasan penelepon)** | panggilan | — | lapisan panggilan (VoIP) + transkripsi on-device |
| ⛔ | **Bagikan tema ke semua peserta** | tema | — | aksi klien, bukan pesan |
| ⛔ | **Tema Tahun Baru 2027 + kolaborasi Harry Potter** | tema | — | tema di aplikasi (beta 2.26.49.9 / 26.48.10.72); tidak bisa dikirim bot |

**Ringkasan:** 55 fitur — ✅ siap **14** · 🟡 sebagian **13** · ⛔ tidak **28**

### Contoh kenapa ⛔ (yang paling sering ditanyakan)

| Fitur | Alasan teknis | Alternatif yang jalan di bot |
|---|---|---|
| Tema Tahun Baru 2027 / Harry Potter | warna bubble & wallpaper digambar aplikasi, bukan pesan | `.menu` bergaya kartu + `.korsel` (kartu berfoto) |
| Zaps | kamera khusus aplikasi, belum ada tipe pesan di protokol | `.sekaliteks` (teks sekali lihat), `.album`, `.videoloop` |
| Screen call / panggilan layar | lapisan VoIP, bukan pesan | `.jadwalkan` + `.acara` untuk janjian, `.tombol` cta_call |
| PQE (pasca-kuantum) | lapisan kripto library/server | sudah otomatis, tidak perlu perintah |
| Backup awan 2 GB, grup 1.500 | layanan/batas server WhatsApp | `.backup` lokal bot, `.setdesc`, `.tagall` |
| Keyboard & nav bar baru, badge Plus | antarmuka aplikasi / langganan | `.bar` (chat bar) & korsel sebagai pengganti rasa "baru" |
| Pesan "buka setelah dijawab" | butuh `revealKey`/`revealKeyId` dari server | `.sekaliteks` (sekali lihat) |

---

## 12. KARTU MENU = REFERENSI (26 Des) + KATALOG 2026–2027 DIGABUNG

Referensi: `uploads/Screenshot_20261226-132141.jpg`. Kartu pembuka `.menu`
sekarang mengikuti gambar itu **satu per satu**: judul bot + titik hijau,
sapaan 👋, empat kotak STATUS · MODE · TOTAL FITUR · RUNTIME, baris cuaca 📍,
kartu jam hijau ⏱ (detiknya jalan sendiri, hanya angkanya yang hijau), lalu
kartu tips 🎮.

### Yang diubah supaya "persis, tidak aneh"

| Bagian | Sebelum | Sekarang |
|---|---|---|
| Foto/wallpaper di kepala kartu | gambar aset selalu ditempel → HTML ±365 KB, tampilan beda dari referensi | **gradasi navy→ungu + bintang** (persis referensi); HTML ±11 KB. Nyalakan lagi: `MENU_KARTU_WALLPAPER=on` |
| Ukuran teks | `px` kaku (17px judul) → di HP lain kekecilan/kebesaran | **`cqw`** (persen lebar kartu) + cadangan px: judul 6.2%, sapaan 4.7%, nilai kotak 4.6%, jam 6.8% |
| Kepala kartu | 168px (terlalu pendek, judul nempel atas) | **58% lebar kartu** |
| Katalog 2026–2027 | hanya bisa lewat `.fiturwa` (user harus tahu perintahnya) | ikut tampil **di dalam kartu menu** + satu baris di panel 📂 BUKA MENU |
| Kaki kartu | teks "Tap BUKA MENU" menempel tanpa info | baris info (`by … • N kategori`) + petunjuk yang bisa diganti |
| Jam | titik dua detik ikut hijau | hanya angkanya hijau (persis referensi) |
| Judul panjang | menabrak tepi kartu | otomatis mengecil (`.sedang` / `.panjang`) |

### Katalog masuk ke menu

```
.menu                    kartu pembuka (baris 🧪 katalog ada di dalam kartu)
.menu katalog            → membuka kategori 🧪 FITUR WA BETA (isi .fiturwa)
📂 BUKA MENU             ada baris "📋 Fitur WA 2026–2027 (55)"
.fiturwa                 kartu KATALOG dengan gaya yang SAMA (kotak Siap/Sebagian/Tidak/Total)
```

Jadi tidak ada lagi dua gaya kartu yang berbeda: menu, katalog, dan kartu
kategori semuanya satu keluarga warna (navy gelap + aksen hijau).

### Lihat sendiri tanpa kirim ke WhatsApp

```
node tools/pratinjau-menu.js        → ../pratinjau/menu-pembuka.html
                                      ../pratinjau/katalog-2026-2027.html
                                      (+ versi -mentah.html = isi payload asli)
```

Berkas HTML itu **bukan tiruan**: diambil dari payload `botForwardedMessage`
yang benar-benar dikirim `.menu` / `.fiturwa` (base64-nya dibuka dulu).

**Uji:** `node tools/uji-menu-kartu.js` — 33 cek (isi kartu, urutan blok,
proporsi cqw, escape judul, kotak kustom, `.menu` mengirim kartu, baris
katalog di panel, `.menu katalog`, kartu `.fiturwa`).

---

## 13. INTERAKTIF 2027 MASUK MENU (🧩 kategori sendiri)

Dulu `.bar`, `.korsel`, `.tombol`, `.a2ui`, `.interaktif` hanya "numpang" di
kategori 🧪 FITUR WA BETA. Sekarang punya kategori sendiri dan muncul di tiga
tempat:

| Tempat | Yang terlihat |
|---|---|
| Kartu pembuka `.menu` | baris **🧩 Interaktif 2027 · `.bar` · `.korsel` · `.tombol` · `.a2ui` → `.interaktif`** |
| Panel 📂 BUKA MENU | baris **22. 🧩 INTERAKTIF 2027** (5 perintah) |
| `.menu interaktif` | kartu kategori bergaya sama (foto karakter hologram) berisi kelima perintah |

Alias yang ikut membuka kategori ini: `.menu bar`, `.menu korsel`,
`.menu tombol`, `.menu a2ui`, `.menu chatbar`, `.menu bloks`, `.menu aksi`.

Foto kategori baru: `assets/karakter-kategori/interaktif.jpg` (1280×720, gadis
anime dengan panel holografik — diambil dari pencarian, bukan digambar).

## 14. SEMUA KARTU KATEGORI = SATU GAYA

`.menu <kategori>` untuk **semua** kategori sekarang memakai kartu yang sama
dengan menu utama: kepala berisi **foto karakter kategori** (16:9), judul
kategori, sapaan, empat kotak (Perintah · Halaman · Kategori · Uptime), kartu
jam hijau yang berdetak, dan **daftar perintah bernomor** di kartu tips.

- Halaman: **12 perintah/halaman** (sebelumnya 22 di jalur teks) supaya kartu
  tidak jadi terlalu panjang; navigasi tetap ada di teks + tombol.
- Balas nomor tetap jalan (state `kategori:<cat>` disimpan sebelum kirim).
- Cadangan berlapis: kalau jalur HTML gagal → kartu AIRich native → kartu PNG
  `kartuMenuPro` → teks. Tidak ada yang hilang.

## 15. LOBI MABAR — TOMBOL + "TUTUP LOBI"

```
.main ular | .main ludo   → kartu lobi + tombol: 🤝 Masuk · ▶️ Gas · 🔒 Tutup Lobi
.masuk                    → masuk lobi, tombol muncul lagi
.tutup                    → tutup lobi (HANYA host atau owner bot)
.mundur                   → keluar sendiri
.mp                       → status + tombol
```

Aturan: **Tutup Lobi** hanya ditampilkan kepada **host** (pembuat lobi) dan
**owner bot**; pemain lain melihat 🚪 Mundur. Kalau pemain biasa mengetik
`.tutup`, bot menolak dengan alasan jelas ("hanya host atau owner") — dan lobi
tetap hidup. `mp batal` tetap ada sebagai paksa-bubar (perilaku lama).
