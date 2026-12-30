# Stiker bersuara (sound sticker) — `.stcaudio` & `.saudio`

## 1. Kenapa dulu "audionya malah jadi stiker biasa"

WhatsApp baru merilis **sound sticker** pada **10 Des 2026**. Sebelum itu tidak ada
format resmi, jadi bot menyusun sendiri bytes protobuf-nya:

```
Message.audioStickerMessage (134)
  └─ message (1) = Message
       └─ stickerMessage (26) = StickerMessage
            └─ audioMessage (26) = AudioMessage     <-- "sisipan" manual
```

Field 134/26 ditulis tangan lalu audio diunggah sendiri. Hasilnya selalu sama:
**stiker tampil, suara tidak pernah keluar** — field di luar skema dibuang
WhatsApp, dan hash/enkripsi media buatan sendiri tidak lolos verifikasi server.
Itulah sebabnya yang kamu terima cuma stiker biasa.

## 2. Cara yang benar (sekarang)

Baileys **7.2.2** sudah mendukungnya secara resmi:

```js
await sock.sendMessage(jid, { sticker: webp, sound: ogg });
```

Library yang menyiapkan `StickerMessage.audioMessage` lalu membungkusnya ke
`Message.audioStickerMessage` persis seperti WhatsApp Web. **Satu pesan**, bukan
stiker + audio terpisah.

## 2a. Dua cara pakai

### Cara A — stiker milikmu diberi suara (dua langkah)

Ini yang paling sering dimaksud "stiker bersuara": **stiker kamu tidak diubah**,
hanya ditambahi audio.

```
1) kirim / reply STIKER   + caption .stcaudio   -> bot menyimpan stikernya
                                                  (TIDAK membuat stiker baru)
2) kirim / reply AUDIO     + caption .stcaudio   -> audio DITEMPELKAN ke stiker itu
```

Simpanan stiker per pengirim, kedaluwarsa 10 menit. Bisa juga lewat `.saudio`
di langkah 1 maupun 2 — dua-duanya perintah yang sama-sama bisa menempelkan suara.

### Cara B — audio saja, bot bikin visualizer

Kalau yang dikirim audio **tanpa** ada stiker yang menunggu, bot membuat
sampul visualizer (EYΛNVERS + waveform) lalu menempelkan suaranya.

Alur internal kedua cara:

| Langkah | Yang terjadi |
|---|---|
| 1 | audio/voice note ditulis ke file sementara |
| 2 | dibuat visualizer MP4 512×512 (sampul EYΛNVERS + waveform bergerak) |
| 3 | MP4 → **WebP animasi 512px** (`tools.videoToSticker`) = visual stiker |
| 4 | audio → **Ogg/Opus** (`ffmpeg -c:a libopus`, 48 kbps, mono) |
| 5 | `sock.sendMessage({ sticker, sound })` → sound sticker terkirim |

`.saudio` memakai jalur yang sama, sumber audionya diambil dari video yang kamu
kirim/dibalas.

## 3. Batas dari WhatsApp (bukan batas bot)

| Aturan | Nilai | Sumber |
|---|---|---|
| Ukuran suara | maks **1 MB** | `MAX_STICKER_AUDIO_BYTES` (WhatsApp Web) |
| Durasi suara | maks **30 detik** | `sound_sticker_max_sound_duration_ms` |
| Durasi yang dipakai bot | **10 detik** (dipotong di 10 dtk) | keputusan pemilik bot |
| Format | **Ogg/Opus** atau **MP4/M4A** — **MP3 ditolak** | `detectSoundMimetype` |
| Tujuan | tidak bisa ke channel/status/bot | `canCarryStickerSound` |

Stiker bersuara selalu **bisu saat diterima**; penerima mengetuk ikon 🔊 di
stiker. Bot sendiri tidak bisa memaksa autoplay — itu perilaku WhatsApp.

## 4. Kalau server belum update

Bot mendeteksi kemampuan library saat start (`SOUND_STICKER_DIDUKUNG`):

- **Mendukung** → satu pesan: `stiker + suara`.
- **Belum** → bot **tidak** mengirim stiker bisu; dikirim **stiker + voice note**
  berpasangan, dan balasannya menyuruh update:
  `npm i @whiskeysockets/baileys@7.2.2` lalu restart.

Deploy:

```bash
cd ~/eyanvers-bot
npm i @whiskeysockets/baileys@7.2.2
# restart bot (pm2 restart / systemctl restart / railway redeploy)
```

## 5. Cara pakai

```
reply stiker              →  .stcaudio     (stiker disimpan, belum dibuat apa-apa)
reply audio/voice note    →  .stcaudio     (audio ditempelkan ke stiker tadi)
reply audio tanpa stiker  →  .stcaudio     (bot buat visualizer + suara)
kirim video bersuara      →  .saudio       (video -> stiker animasi + suaranya)
```

Balasan sukses menyebut durasi + ukuran audio, dan mengingatkan untuk mengetuk
ikon 🔊 di stiker. Batas potong: **10 detik**, maksimal **1 MB**.

## 6. Bukti uji

```bash
AUDIT_MODE=1 node audit-stcaudio.js
```

Seksi **4. SOUND STICKER: SUARA NEMPEL DI STIKER** memeriksa tanpa jaringan
(upload palsu):

- Baileys terpasang mendukung (`7.2.2`), `StickerMessage.audioMessage` dan
  `Message.audioStickerMessage` ada di skema
- pesan yang dihasilkan benar-benar berbentuk
  `audioStickerMessage → message → stickerMessage → audioMessage`
- audio memakai `audio/ogg; codecs=opus`, durasi terisi, punya `url` + `mediaKey`
- `kirimStikerAudio()` mengirim **1 pesan** berisi `sticker` + `sound`
- MP3 ditolak sebagai suara stiker

Seksi **2b. TANAM SUARA KE STIKER**: stiker disimpan dulu (tidak dibuatkan stiker
baru), audio berikutnya ditempelkan ke stiker itu dengan batas 10 detik, stiker
dihapus dari simpanan setelah dipakai, dan audio berikutnya kembali ke jalur
visualizer.

Gambar sampul stiker: `../preview/stcaudio-sampul.png`.
