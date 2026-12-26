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
