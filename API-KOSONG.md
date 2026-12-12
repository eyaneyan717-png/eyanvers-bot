# 🔑 Daftar API — Mana Kosong & Tempat Daftar GRATIS

Status per **12 Desember 2026** (jalankan `.apistatus` di bot untuk cek ulang)

## ✅ SUDAH TERPASANG (4/7)

| API | Env | Kegunaan | Status |
|---|---|---|---|
| **Google Gemini** | `GEMINI_API_KEY` | AI chat #3 | 🟢 hidup (9.8s) |
| **Groq** | `GROQ_API_KEY` | AI chat #1 + Whisper (dengar VN) | 🟢 hidup (117ms ⚡) |
| **OpenRouter** | `OPENROUTER_API_KEY` | AI chat #2 (deepseek) | 🟢 hidup (515ms) |
| **EXTRA** | `EXTRA_API_KEY` | cadangan | 🟢 ada |

## ⚠️ KOSONG — ISI INI (3)

### 1. `NEXORACLE_API_KEY` — ✅ KEY SUDAH TERPASANG (perlu VERIFIKASI)

> **Status saat ini:** key `3120b7...8e77` sudah di `.env` dan **valid**,
> tapi server menjawab `"Please Verify Your Account First"` (HTTP 403).
>
> **Langkah selanjutnya:**
> 1. Login **https://api.nexoracle.com**
> 2. Klik **avatar di kanan atas** → **Profile**
> 3. Cari tombol **Verify** / ikuti instruksi (biasanya verifikasi email —
>    cek **inbox & folder spam**)
> 4. Setelah verified → `.igstalk` & `.twstalk` langsung jalan
>
> Cek status kapan saja: **`.apistatus`** → cari 🟡/🟢 di baris NexOracle
>
> ⚠️ **Terms NexOracle #3:** *"Sharing Your API Key Is Strictly Prohibited"* —
> key bisa di-ban jika dibagikan/dipakai banyak IP. Untuk bot publik,
> gunakan **RAPIDAPI_KEY** sebagai pengganti.

### 1b. Detail `NEXORACLE_API_KEY`
- **Halaman daftar:** **https://api.nexoracle.com/signup**
- **Paket:** Free Forever — **100 request/HARI**, $0
- **WAJIB REGISTER** (email + password) — tanpa akun, `apikey=free` DITOLAK
  (`Apikey 'free' Doesn't Exist or Invalid`)
- **Cara:**
  1. Buka https://api.nexoracle.com/signup
  2. Isi email + password → Register (gratis)
  3. Login → **Dashboard** → salin **API Key**
  4. `.env`: `NEXORACLE_API_KEY=keymu`
- **Endpoint yang dipakai bot** (path benar sudah kucek di dokumentasi mereka):
  - Stalk IG: `https://api.nexoracle.com/stalking/insta-user?apikey=KEY&user=USERNAME`
  - Stalk X : `https://api.nexoracle.com/stalking/twitter-user?apikey=KEY&user=USERNAME`
- **Kalau kosong:** stalk IG/TW pakai API publik (sering down)

### 2. `RAPIDAPI_KEY`  ← **PALING PENTING**
- **Daftar gratis:** https://rapidapi.com (email/Google, $0)
- **Kuota gratis:** 500 request/bulan per API (plan **Basic $0**)
- **Cara:**
  1. Daftar di https://rapidapi.com
  2. Cari **"Instagram Scraper API2"** → Subscribe → pilih **Basic (FREE)**
  3. Cari **"Instagram Downloader ... Videos Stories"** → Subscribe **Basic (FREE)**
  4. Tab **Endpoints** → salin **`X-RapidAPI-Key`** dari header
  5. `.env`: `RAPIDAPI_KEY=keymu`
- **Kalau kosong:** stalk & download IG tidak stabil

### ⚠️ Soal `instagram-dm-bot.p.rapidapi.com`

**Itu BOT PENGIRIM DM, BUKAN API STALK.**

| | `instagram-dm-bot` | Yang bot butuhkan |
|---|---|---|
| Fungsi | Kirim DM otomatis | Ambil info profil |
| Butuh | **Akun IG kamu (username+password)** | API key saja |
| Risiko | ⚠️ Akun bisa dibatasi Meta | Aman |
| Bisa stalk? | ❌ Tidak | ✅ Ya |

Jadi **jangan** dipakai untuk `.igstalk`. Pakai **RapidAPI (Instagram Scraper API2)**
atau **NexOracle** di atas.

### 3. `GITHUB_TOKEN`
- **Daftar gratis:** https://github.com/settings/tokens
- **Kuota:** 5.000 req/jam (tanpa token cuma 60 req/jam)
- **Cara:** Generate new token (classic) → centang `read:user` → salin `ghp_...`
- **Kalau kosong:** `.ghstalk` tetap jalan tapi cepat kena limit

## 🟢 API PUBLIK — TANPA KEY SAMA SEKALI (13/14 hidup)

| API | Kegunaan | Status |
|---|---|---|
| SiputZX API (197 endpoint) | primbon, brat, berita, anime | 🟢 742ms |
| Wikidata | data pejabat live | 🟢 |
| Wikipedia ID | wiki, konteks AI | 🟢 |
| GitHub API | ghstalk | 🟢 |
| npm registry | npmstalk | 🟢 |
| wttr.in | cuaca | 🟢 |
| open.er-api | kurs, konversi uang | 🟢 |
| tikwm | download TikTok | 🟢 |
| Google Translate TTS | voice note | 🟢 |
| Google Translate | translate | 🟢 |
| flagcdn | bendera | 🟢 |
| ip-api | ipinfo | 🟢 |
| ocr.space | ocr | 🟢 |
| waifu.pics | waifu/husbu | 🔴 (ada fallback lokal) |

## 📋 Cara Isi

Buka file `.env` di server, tambahkan:

```env
NEXORACLE_API_KEY=nilai_dari_nexoracle
RAPIDAPI_KEY=nilai_dari_rapidapi
GITHUB_TOKEN=ghp_xxxxxxxx
```

Simpan → restart bot → cek lagi dengan `.apistatus`

## 🔧 Ganti URL API

Semua endpoint ada di **`lib/api.js`** — satu file. Kalau ada API mati,
ganti di situ saja, tidak perlu edit command satu-satu.
