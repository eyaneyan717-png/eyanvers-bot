---
name: kutip-balas-tag
description: Kutip, balas, dan tag orang dengan benar di grup
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [[, S, e, r, i, a, l, i, z, e, ,,  , R, e, p, l, y, ,,  , M, e, n, t, i, o, n, ,,  , B, u, b, b, l, e, ,,  , G, r, u, p, ]]
    related_skills: [alat-grup, pesan-interaktif]
---

# Kutipan, balasan, dan tag

## When to Use

- Bot perlu membalas pesan tertentu ("kutip") agar konteksnya jelas.
- Perlu menandai (mention) anggota di grup, atau membalas hanya ke satu orang.
- Pesan balasan muncul tanpa kutipan, atau tag tidak berbunyi.

## Procedure

1. **Balas dengan objek pesan asli**: teruskan `m` (hasil serialize, `lib/serialize.js`)
   ke `sendMessage(..., { quoted: m })`, bukan membuat objek tiruan.
2. **Mention memakai JID**: `mentions: [jid]` dan sertakan `@nomor` di teks supaya
   tampil rapi. Jangan menaruh JID mentah di teks.
3. **Bedakan jenis pesan** (`lib/jenis-pesan.js`): teks, gambar, video, audio, stiker,
   dokumen, lokasi, kontak. Ambil isi dari kunci yang benar; salah kunci = kosong.
4. **Di grup, kirim ke `m.chat`**, bukan ke `m.sender` — kalau tidak, balasan masuk
   DM dan anggota lain tidak melihatnya.
5. **Pesan sementara** (`lib/sadar-chat.js`): kalau perlu menghapus pesan setelah
   dibaca, kirim lalu hapus dengan jeda; jangan menghapus pesan orang lain.
6. **Hindari balasan ganda**: satu perintah = satu balasan (kecuali memang dua tahap).

## Pitfalls

- Memakai `m.sender` untuk grup → balasan nyasar ke DM.
- Mention `@nama` tanpa `mentions` → hanya teks, tidak ada notifikasi.
- Mengutip pesan yang sudah dihapus → gagal senyap.
- Menyimpan objek `m` besar di state game → bocor memori.
- Menganggap bubble/gelembung pesan bisa diatur bebas; yang bisa diatur terbatas.

## Verification

- Balasan di grup tampil dengan kutipan pesan asli.
- Anggota yang di-tag benar-benar mendapat notifikasi.
- `node tools/uji-tombol.js` dan `npm run uji:kode` hijau.
