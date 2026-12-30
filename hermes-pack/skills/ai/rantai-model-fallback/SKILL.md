---
name: rantai-model-fallback
description: Atur rantai model AI + cadangan otomatis dan hemat kuota
version: 1.0.0
author: EYANVERS
license: MIT
metadata:
  hermes:
    tags: [AI, Fallback, Kuota, Provider, Biaya]
---

# Rantai model AI dengan cadangan otomatis

## When to Use
Saat bot menjawab kosong, kena 429/limit, jawaban lambat, atau saat menambah
provider baru (mis. Hermes, OpenRouter, Groq).

## Prerequisites
- Rantai provider terpusat di satu tempat (di repo bot: `lib/ai.js`).
- Setiap provider punya timeout sendiri dan mengembalikan `null` saat gagal
  (tidak pernah melempar exception ke pemanggil).

## Procedure
1. Susun urutan: provider terkuat/terdekat lebih dulu; provider yang sering
   kena limit ditaruh belakang.
2. Bungkus tiap provider dengan pola yang sama:
   - cek kunci/konfigurasi → kalau kosong, langsung `return null` tanpa
     panggilan jaringan (menghindari waktu tunggu sia-sia),
   - `try/catch` + timeout,
   - kembalikan `null` saat gagal, bukan throw.
3. Tambahkan pemutus (circuit breaker): saat provider menolak kunci (401/403)
   matikan 30 menit; saat jaringan mati matikan 5 menit. Log satu baris saja.
4. Batasi total waktu rantai (mis. 15 detik) lalu lanjut ke percobaan terakhir.
5. Ukur, jangan menebak: catat status HTTP, model, dan durasi tiap provider.

## Pitfalls
- Menaruh semua harapan pada satu provider gratis → bot mati saat kuota habis.
- Mode "berpikir"/reasoning untuk semua pertanyaan memakan kuota besar; pakai
  hanya untuk hitungan/logika.
- Menelan error tanpa log membuat diagnosis mustahil.
- Mengirim system prompt panjang berulang-ulang membengkakkan token; ringkas.

## Verification
- Matikan satu provider (kunci salah) → bot tetap menjawab dari cadangan.
- Ukur ulang: jawaban < 5 detik untuk pertanyaan pendek.
