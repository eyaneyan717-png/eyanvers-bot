# API-CATALOG — API yang dipakai bot ini

Hasil riset 26 Desember 2026. Semua endpoint di bawah **sudah diuji langsung**
dari server bot (curl), bukan sekadar dikutip dari dokumentasi.

## 1. Dipakai & TANPA API KEY (langsung jalan)

| API | Endpoint | Dipakai di | Kuota |
|---|---|---|---|
| Harga emas spot | `https://api.goldprice.dev/v1/carat?currency=IDR` | `.hargamas` | 10/menit · 100/jam per IP |
| Harga ANTAM jual/buyback | `https://logam-mulia-api.iamutaki.workers.dev/api/prices/anekalogam` | `.hargamas` | open source, tanpa batas resmi |
| Kripto | `https://api.coingecko.com/api/v3/simple/price` | `.hargakripto` | ±30 panggilan/menit |
| Kode pos | `https://kodepos.vercel.app/search/?q=` | `.kodepos` (cadangan) | tanpa batas resmi |
| Wilayah administrasi | `https://wilayah.id/api/{provinces,regencies,districts,villages}` | `.wilayah` | tanpa batas resmi |
| Kurs dunia | `https://open.er-api.com/v6/latest/USD` | cadangan `.cekkurs` | harian |
| Cuaca | `https://geocoding-api.open-meteo.com` + `api.open-meteo.com` | `.cekcuaca` | gratis |
| Jadwal sholat | `https://api.aladhan.com/v1/timingsByCity` | `.jadwalsholat`, `.imsakiyah` | gratis |
| Gempa BMKG | `https://data.bmkg.go.id/...` | `.cekgempa` | gratis |

Contoh hasil uji nyata:

```
.hargamas 1        → 24K Rp2.158.859/gram · 22K Rp1.978.954 · ANTAM jual Rp2.385.000 / buyback Rp2.150.000
.hargakripto btc   → BITCOIN Rp921.520.894 | $49.982 🟢 +0,98%
.kodepos pekanbaru → 20 hasil, mis. 28126 Jadirejo (Sukajadi)
.wilayah provinsi  → 38 provinsi (11 Aceh …)
```

## 2. GRATIS tapi perlu daftar (key) — isi di `.env` kalau mau

| API | Kuota gratis | Dipakai di | Daftar |
|---|---|---|---|
| **RajaOngkir Starter** (Komerce) | **100 hit/hari** — kurir JNE, POS, TIKI | `.ongkirasli` | https://rajaongkir.com |
| **AgenWebsite Rate API** | **150 request/hari**, 14 kurir (JNE, J&T, SiCepat, POS, AnterAja, TIKI, Paxel, GoSend, RPX, Lion, SAP, SPX, J&T Cargo, Lalamove) | alternatif `.ongkirasli` | https://www.agenwebsite.com/api-cek-ongkir-gratis/ |
| **api.co.id** | 1.000 call/bulan | ongkir + resi | https://api.co.id |
| **API Indonesia** (apiindonesia.id) | 3.000 kredit saat daftar (Rp2/request sukses) — wilayah, kode pos, hari libur, UMP, kurs BI, NIK/NPWP, BMKG | cadangan `.kodepos`, `.wilayah`, kurs BI | https://dashboard.apiindonesia.id/register |
| **BinderByte** | berbayar ±Rp15/cek (trial terbatas) | `.cekresi` (status langsung) | https://binderbyte.com |
| **Biteship** | tanpa biaya langganan, Rp5/request rates | alternatif ongkir | https://biteship.com |
| **goldprice.dev Free** | 5.000/bulan (tanpa key pun bisa) | `.hargamas` | https://goldprice.dev |

Cara isi (satu baris per key, lalu restart bot):

```env
RAJAONGKIR_KEY=keymu
AGENWEBSITE_API_KEY=keymu
BINDERBYTE_API_KEY=keymu
API_INDONESIA_KEY=aip_live_xxx
```

Kalau key kosong, bot **tidak error** — perintahnya memberi tahu cara daftar
dan tetap menawarkan versi tanpa key (`.ongkir` untuk hitung berat
terchargeable + estimasi tarif per kg, `.cekresi` untuk tebak kurir + tautan
resmi).

## 3. Yang TIDAK dipakai (dan alasannya)

| API | Alasan |
|---|---|
| RajaOngkir lama `api.rajaongkir.com` | sudah dipensiunkan, diganti `rajaongkir.komerce.id` |
| JNE / J&T / KiriminAja / Shipper resmi | butuh akun merchant & kontrak, tidak untuk bot umum |
| GoldAPI.io, metalpriceapi | wajib key berbayar untuk IDR |
| Emas API ID (`emas.maulanar.my.id`) | butuh `X-API-Key`, free hanya 60 hit/bulan → terlalu kecil |
| API kode pos berbasis key (BinderByte wilayah, Nusantara) | sudah ada yang gratis tanpa key |

## 4. Catatan teknis

* Semua panggilan di `commands/apiid.js` memakai `tools.fetchJSON` dengan
  timeout 9–10 detik + `try/catch`, jadi API luar yang mati **tidak** membuat
  bot berhenti (audit `.audit-semua` tetap 0 rusak / 0 diam).
* Endpoint gratis bisa kena rate-limit (HTTP 429). Bot membalas pesan ramah,
  bukan error mentah.
* Jangan pernah menaruh key di file yang di-commit. `.env` sudah di-gitignore;
  `config.js` hanya membaca `process.env`.

## 5. Fitur yang DIBUANG karena sumbernya mati

Diuji ulang 2026-12-10 dengan `curl` + menjalankan perintahnya langsung.
Kalau sumbernya mati **dan** tidak ada alternatif gratis, perintah dibuang —
bukan dibiarkan membalas "layanan tidak bisa dihubungi".

| Perintah | Sumber | Status uji | Keputusan |
|---|---|---|---|
| `.waifu` `.neko` | nekos.best, api.waifu.pics | 403 Cloudflare / tidak merespons | dibuang (`commands/fun.js`) |
| `.anime` | api.waifu.pics/sfw/waifu | tidak merespons | dibuang (`commands/fun.js`) |
| `.husbu` | waifu.pics, nekos.best | keduanya mati | dibuang (`commands/batch4.js`) |
| `.ppcouple` | api.waifu.pics/sfw/waifu | tidak merespons | dibuang (`commands/batch5.js`) |
| `.wallpaper` | nekos.best/api/v2/wallpaper | 403 | dibuang (`commands/plus7.js`) |
| `.kucing` `.anjing` | cataas.com, dog.ceo | 200 | **diperbaiki** (bug `[object Object]`) |
| `.animeinfo` `.manga` | kitsu.io | 200 | tetap |
| `.manhwa` `.mangasearch` | jikan + cadangan AniList | data keluar | tetap |

Pengganti berbasis data lokal (tidak butuh API sama sekali) ada di
`commands/populer3.js` — 22 perintah kuis/islami/primbon/cek seru yang
isinya ditulis di berkas sehingga tidak mungkin kena rate-limit.

## 6. KOREKSI PENTING: nekos.best bukan mati, cuma butuh User-Agent

Uji 2026-12-10:

| Permintaan | Hasil |
|---|---|
| `curl` tanpa header | **403** "Your request has been blocked for using a missing or invalid User-Agent" |
| `curl` dengan `User-Agent: eyanvers-bot/3.0` | **200** JSON berisi `url`, `artist_name`, `source_url` |
| `nekos.best/api/v2/wallpaper` (UA benar) | **404** "This route doesn't exist" → endpoint memang tidak ada |

Perbaikan permanen: `lib/tools.fetchJSON` mengirim
`user-agent: eyanvers-bot/3.0 (+repo)` dan `accept: application/json` untuk
**semua** panggilan API. Efeknya bukan hanya untuk nekos.best — API lain yang
ketat soal UA juga ikut lancar.

Endpoint gambar yang dipakai sekarang:

| Endpoint | Kegunaan | Status |
|---|---|---|
| `nekos.best/api/v2/waifu` \| `neko` \| `kitsune` | `.waifu` `.anime` `.ppcouple` | 200 |
| `nekos.best/api/v2/husbando` | `.husbu` | 200 |
| `wallhaven.cc/api/v1/search?purity=100&atleast=1920x1080&sorting=random` | `.wallpaper` | 200 |
| `api.waifu.pics/sfw/*` | — | **mati permanen**, jangan dipakai |

Hikmah yang dicatat: **403 ≠ mati**. Sebelum menyimpulkan sebuah API mati,
uji ulang dengan User-Agent, `Accept`, dan endpoint final (bukan root).
