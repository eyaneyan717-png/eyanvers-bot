---
name: unduh-media-wa
description: Ambil media dari pesan masuk dengan aman dan hemat
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, M, e, d, i, a, ,,  , U, n, d, u, h, ,,  , B, u, f, f, e, r, ,,  , B, a, t, a, s, ,,  , H, a, k,  , C, i, p, t, a, ]]
    related_skills: [stiker-klip-wa, rahasia-aman]
---

# Unduh media dari WhatsApp

## When to Use

- Pengguna membalas gambar/video/dokumen lalu minta diproses (stiker, klip, ringkasan).
- Butuh media dari tautan (Instagram/TikTok/YouTube) untuk dikirim balik.
- Media besar gagal diunduh atau bot kehabisan RAM.

## Procedure

1. **Gunakan jalur yang sudah ada**: `lib/unduh-media.js` (`ambilBuffer`) untuk
   mengubah pesan/tautan menjadi buffer, dan `lib/media-publik.js` untuk berkas
   yang disajikan ke halaman web.
2. **Batasi ukuran lebih dulu.** Periksa `fileLength` sebelum mengunduh; kalau
   melebihi batas (WA menolak berkas besar), berhenti dan beri tahu pengguna.
3. **Streaming bila mungkin**, jangan menampung video besar utuh di RAM. Di Node,
   hindari `Buffer.concat` berulang untuk berkas puluhan MB.
4. **Verifikasi jenis berkas** dari mimetype + beberapa byte awal, bukan dari nama
   berkas. Nama bisa menipu.
5. **Simpan sementara, hapus setelah dipakai.** Jangan menumpuk berkas di `tmp/`
   atau `assets/` — itu yang membuat repo dan disk membengkak.
6. **Hormati hak cipta**: kirim ulang potongan pendek, sebut sumber, jangan menjual
   ulang karya orang.

## Pitfalls

- Mengunduh video 200 MB hanya untuk membuat stiker 512 px.
- Menyimpan nama berkas dari pengguna langsung ke disk → path traversal
  (`../../.env`). Selalu pakai nama acak.
- Lupa menghapus berkas sementara → disk penuh setelah beberapa hari.
- Menganggap unduhan berhasil karena tidak ada error; cek panjang buffer > 0.
- Mengirim tautan mentah ke WhatsApp dan berharap jadi media.

## Verification

- Uji dengan gambar kecil, video sedang, dan berkas kebesaran: dua pertama berhasil,
  yang ketiga ditolak dengan pesan jelas.
- `tmp/` kosong lagi setelah proses selesai.
- RAM tidak naik terus setelah 10 unduhan berturut-turut.
