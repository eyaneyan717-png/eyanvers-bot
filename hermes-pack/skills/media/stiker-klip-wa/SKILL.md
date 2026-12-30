---
name: stiker-klip-wa
description: Buat stiker & klip WhatsApp (ffmpeg/sharp) dengan aman
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Stiker, Video, ffmpeg, sharp, WhatsApp, Media]
---

# Stiker & klip WhatsApp

## When to Use
Saat pengguna minta gambar/video dijadikan stiker atau klip pendek, atau stiker
gagal dikirim karena ukuran/format.

## Prerequisites
- `ffmpeg-static` dan `sharp` (sudah ada di repo bot).
- Berkas sumber ada di disk lokal (bukan URL yang butuh login).

## Procedure
1. Normalisasi gambar: sisi terpanjang 512 px, WebP kualitas ~80, latar
   transparan bila perlu.
   `sharp(in).resize(512, 512, { fit: 'inside' }).webp({ quality: 80 }).toFile(out)`
2. Untuk video → stiker animasi: durasi ≤ 6 detik, 512×512, 15 fps, tanpa audio.
   `ffmpeg -i in.mp4 -t 6 -vf "fps=15,scale=512:512:force_original_aspect_ratio=decrease" -an -loop 0 out.webp`
3. Untuk stiker bersuara: pisahkan audio, kirim sebagai dua berkas (stiker +
   audio) — WhatsApp tidak mendukung satu stiker berisi suara.
4. Periksa hasil sebelum kirim: ukuran berkas < 1 MB (stiker), < 16 MB (video),
   dan buka sekali dengan `ffprobe`/`sharp` untuk memastikan tidak korup.
5. Kirim lewat bot: `sock.sendMessage(jid, { sticker: fs.readFileSync(out) })`.

## Pitfalls
- Durasi > 6 detik atau fps > 15 → WhatsApp menolak diam-diam.
- Audio tertinggal di WebP animasi → gagal render di sebagian HP.
- Memakai URL pihak ketiga untuk mengunduh media bisa kena blokir/rate limit;
  kalau perlu jaringan, beri timeout dan fallback.
- Membersihkan folder temp wajib: media sisa menumpuk dan memenuhi disk.

## Verification
- `ffprobe` menunjukkan `width=512 height=512` dan durasi ≤ 6 s.
- Ukuran berkas di bawah batas; stiker tampil di HP pengguna.
