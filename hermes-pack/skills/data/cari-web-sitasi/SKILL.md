---
name: cari-web-sitasi
description: Cari info terbaru di web dan sebut sumbernya dengan benar
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [CariWeb, Berita, Sumber, Sitasi, Halusinasi]
related_skills: [persona-owner-bot, rantai-model-fallback]
---
# Cari web + sitasi (lib/cari-web.js)

## When to Use

- Pertanyaan menyangkut hal yang berubah cepat: berita, jadwal, harga, skor, cuaca.
- Bot sebaiknya mencari dulu daripada menjawab dari ingatan model.
- Jawaban perlu menyebut sumber supaya bisa dipercaya.

## Procedure

1. **Tentukan dulu perlu cari atau tidak.** Modul sudah punya `butuhCari`,
   `POLA_BUTUH_CARI`, dan `POLA_EKSEPSI` — pakai itu. Sapaan, matematika, dan
   obrolan ringan tidak perlu mencari.
2. **Cari lewat fungsi yang tersedia**: `cariWeb`, `googleNews`, `bingNews`,
   `braveWeb`, `wikiRingkas`, `parseRss`.
3. **Ringkas konteks sebelum masuk ke model** (`konteksCariWeb`) — jangan menempelkan
   HTML mentah; ambil judul, potongan, tanggal, dan URL.
4. **Sebutkan sumber** di jawaban (nama situs + tanggal) dan **jangan mengarang
   kutipan**. Kalau hasil kosong, katakan tidak ditemukan.
5. **Perhatikan hasil lawas**: buang berita tanpa tanggal jelas, utamakan yang terbaru.
6. **Hemat**: satu pencarian cukup untuk satu topik; jangan mencari 4 kali untuk
   pertanyaan yang sama.
7. Kalau semua sumber gagal (jaringan/kuota), jawab jujur "pencarian sedang tidak
   tersedia" + jawaban umum yang aman.

## Pitfalls

- Menjawab dari ingatan lalu menambahkan "menurut sumber" tanpa benar-benar mencari.
- Menempelkan seluruh hasil pencarian ke prompt → mahal dan jawaban melenceng.
- Menyebut URL yang tidak pernah dikunjungi (halusinasi tautan).
- Memakai satu penyedia saja lalu menyimpulkan "tidak ada berita".
- Mencari untuk pertanyaan pribadi ("nama saya siapa") yang jawabannya ada di data.

## Verification

- Tanya berita hari ini → jawaban menyebut sumber + tanggal, bukan karangan.
- Tanya hal yang pasti tidak ada → bot bilang tidak ditemukan.
- Matikan jaringan → bot menjawab jujur tanpa crash.
- `npm run uji:kode` hijau; tidak ada kunci API tercetak.
