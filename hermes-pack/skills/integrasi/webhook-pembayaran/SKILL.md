---
name: webhook-pembayaran
description: Terima webhook pembayaran dengan aman dan idempoten
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [Webhook, Pembayaran, Signature, Idempoten, Keamanan]
related_skills: [rahasia-aman, database-json-aman]
---
# Webhook pembayaran (aman, idempoten, bisa diulang)

## When to Use

- Menyambungkan pembayaran (QRIS/transfer/e-wallet) ke bot: status masuk, akses
  premium, atau donasi.
- Webhook diterima tapi bot tidak bereaksi, atau saldo bertambah dua kali.

## Procedure

1. **Verifikasi tanda tangan dulu, isi kemudian.** Hitung HMAC dari **body mentah**
   (sebelum `JSON.parse`), bandingkan dengan header signature. Kalau beda → tolak
   401 tanpa memproses apa pun.
2. **Balas cepat, proses belakangan.** Kirim `200` dalam hitungan detik, lalu
   kerjakan efeknya (kirim pesan, buka akses) secara asinkron. Kalau lambat, gateway
   mengulang dan Anda dapat duplikat.
3. **Idempoten**: simpan `event_id`/`invoice_id` yang sudah diproses. Ulangan dengan
   id sama → dibalas `200` tanpa efek kedua kali.
4. **Jangan percaya nominal dari body saja.** Cocokkan nominal & id pesanan dengan
   catatan Anda sendiri (database) sebelum menandai "lunas".
5. **Log ringkas tanpa rahasia**: id, status, nominal — bukan nomor kartu/token.
6. **Sediakan mode uji**: kirim payload contoh bertanda tangan ke endpoint lokal,
   pastikan jalur sukses & jalur signature salah sama-sama teruji.
7. Kalau pembayaran dikelola pihak ketiga, arahkan pengguna ke aplikasi mereka untuk
   menyelesaikan pembayaran; bot hanya menandai status.

## Pitfalls

- Mem-parse JSON lebih dulu lalu menghitung HMAC dari hasil parse → tanda tangan
  tidak akan pernah cocok.
- Menyimpan status "lunas" dua kali karena tidak ada tabel idempoten.
- Memakai `GET` untuk webhook atau menerima tanpa signature "karena malas".
- Menyimpan kunci webhook di repo → bocor; simpan di `.env`, rotasi kalau bocor.
- Mengandalkan urutan kedatangan event (`pending` lalu `paid`); urutan bisa terbalik.

## Verification

- Payload sah → 200 dan efeknya tepat satu kali.
- Payload dengan signature salah → 401, tidak ada efek samping.
- Payload yang sama dikirim 3× → saldo/akses hanya berubah sekali.
- `npm run uji:kode` tetap hijau; tidak ada kunci tercetak di log.
